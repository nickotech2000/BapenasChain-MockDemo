import { Query, Aggregator } from 'mingo'
import { hash, canonical } from './crypto'
import { ACTORS, regionOfActor, nodeOfActor } from '../stores/chain'

// Three ways to read the same ledger, on request:
//  - chain: the events themselves, each row re-verified (signatures, hashes, Merkle proof, block seal)
//  - sql:   an in-browser SQLite database (real SQL) mirrored from the anchored records
//  - mongo: document collections queried with MongoDB operators (via mingo), mirrored the same way
// The mirrors are search indexes. Their integrity is checked by hashing each copy and comparing with the hash anchored on chain.

const clone = (x) => JSON.parse(JSON.stringify(x))

export function snapshot(c) {
  const events = c.s.events.filter((e) => !e.attack).map((e) => ({
    event_id: e.id, lot_id: e.lotId, type: e.type, step: e.step, from_actor: e.from, to_actor: e.to,
    region: regionOfActor(e.to), kg: e.kg, lat: e.lat, lng: e.lng, ts: e.ts,
    status: e.status, block: e.block ?? null, data_hash: e.dataHash, data: clone(e.data)
  }))
  const lots = c.lotIds.filter((id) => !c.lots[id][0].attack).map((id) => {
    const evs = c.lots[id]
    const first = evs[0]
    const hv = evs.find((e) => e.type === 'HARVEST')
    return {
      lot_id: id, region: regionOfActor(first.to), coop: first.from, farmer: first.to, plot_id: first.data.plotId, area_ha: first.data.area_ha,
      kg: hv?.kg ?? 0, owner: c.ownerOf(id), stage: ACTORS[c.ownerOf(id)]?.role ?? '', events: evs.length,
      anchored: evs.every((e) => e.status === 'ANCHORED') ? 1 : 0, issues: evs.filter((e) => e.type === 'ISSUE').length
    }
  })
  const telemetry = events.filter((e) => e.type === 'TELEMETRY').map((e) => ({
    event_id: e.event_id, lot_id: e.lot_id, region: e.region, from_reading: e.data.fromReading, to_reading: e.data.toReading, count: e.data.count,
    max_temp_c: e.data.maxTempC, avg_temp_c: e.data.avgTempC, last_lat: e.data.lastLat, last_lng: e.data.lastLng
  }))
  const actors = Object.entries(ACTORS).map(([id, a]) => ({ actor_id: id, role: a.role, region: regionOfActor(id), lat: a.lat, lng: a.lng, node: nodeOfActor(id) }))
  return { events, lots, telemetry, actors }
}

export const COLLECTIONS = ['events', 'lots', 'telemetry', 'actors']

// ---- Integrity: compare each copy with the data hash anchored on chain ----
export function checkCopy(c, events) {
  let checked = 0
  const bad = []
  for (const row of events) {
    const rec = c.s.records[row.event_id]
    if (!rec) continue // not anchored yet: nothing to compare with
    checked++
    const data = typeof row.data === 'string' ? JSON.parse(row.data) : row.data
    if (hash(canonical(data)) !== rec.dataHash) bad.push({ event_id: row.event_id, lot_id: row.lot_id, step: row.step })
  }
  return { checked, bad }
}

// ---- Chain source: events with full re-verification ----
export function queryChain(c, collection, filter, snap) {
  if (collection === 'blocks') {
    const rows = c.s.blocks.map((b) => ({ height: b.height, time: b.time, count: b.count ?? 0, root: b.root, sealed: c.blockValid(b) }))
    return new Query(filter).find(rows).all()
  }
  const rows = new Query(filter).find(snap.events).all().slice(0, 200)
  const reports = {}
  return rows.map((r) => {
    const rep = (reports[r.lot_id] ??= c.verifyLot(r.lot_id))
    const v = rep?.rows.find((x) => x.e.id === r.event_id)
    const ok = !!v && v.hashOk && v.dataOk && v.sigFromOk && v.sigToOk && v.linkOk && v.onchainOk !== false && v.proofOk !== false && v.blockOk !== false
    return { ...r, data: undefined, verified: ok, anchored: !!v?.anchored }
  })
}

// ---- Mongo-style source ----
export function queryMongo(docs, collection, text) {
  const q = JSON.parse(text)
  const coll = docs[collection]
  if (!coll) throw new Error('unknown collection ' + collection)
  if (Array.isArray(q)) return new Aggregator(q).run(coll)
  return new Query(q).find(coll).all()
}

// ---- SQL source (SQLite compiled to WebAssembly, loaded on first use) ----
let SQL = null
async function engine() {
  if (SQL) return SQL
  const [{ default: init }, { default: wasm }] = await Promise.all([import('sql.js/dist/sql-wasm-browser.js'), import('sql.js/dist/sql-wasm-browser.wasm?url')])
  SQL = await init({ locateFile: () => wasm })
  return SQL
}
function createTable(db, name, rows) {
  if (!rows.length) return
  const cols = Object.keys(rows[0])
  db.run(`CREATE TABLE ${name} (${cols.map((k) => `"${k}"`).join(',')})`)
  const st = db.prepare(`INSERT INTO ${name} VALUES (${cols.map(() => '?').join(',')})`)
  for (const r of rows) st.run(cols.map((k) => (r[k] !== null && typeof r[k] === 'object' ? JSON.stringify(r[k]) : r[k])))
  st.free()
}
export async function buildSql(snap) {
  const S = await engine()
  const db = new S.Database()
  for (const name of COLLECTIONS) createTable(db, name, snap[name])
  db.run('PRAGMA query_only = 1') // requests can read, never write
  return db
}
export function querySql(db, text) {
  const q = text.trim().replace(/;+\s*$/, '')
  if (!/^(select|with)\b/i.test(q) || q.includes(';')) throw new Error('only a single SELECT statement is allowed')
  const res = db.exec(q)
  if (!res.length) return []
  const { columns, values } = res[0]
  return values.map((v) => Object.fromEntries(columns.map((k, i) => [k, v[i]])))
}
// The "rogue DBA": an edit made directly in the database copy, bypassing the chain. Needs write access, so it reopens writes briefly.
export function tamperSql(db, eventId, data) {
  db.run('PRAGMA query_only = 0')
  db.run('UPDATE events SET data = ? WHERE event_id = ?', [JSON.stringify(data), eventId])
  db.run('PRAGMA query_only = 1')
}
export function sqlEvents(db) {
  return querySql(db, 'SELECT event_id, lot_id, step, data FROM events')
}

export function toCsv(rows) {
  if (!rows.length) return ''
  const cols = [...new Set(rows.flatMap((r) => Object.keys(r)))]
  const q = (v) => '"' + String(v !== null && typeof v === 'object' ? JSON.stringify(v) : v ?? '').replace(/"/g, '""') + '"'
  return [cols.join(','), ...rows.map((r) => cols.map((k) => q(r[k])).join(','))].join('\n')
}
