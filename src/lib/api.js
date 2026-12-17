import { reactive } from 'vue'
import { useChain } from '../stores/chain'
import { apiFlaky } from './ui'

// A small in-page REST layer in front of the store, so the apps talk to "a backend" the way real apps do:
// paths, verbs, status codes, latency and the odd 503. Calls are logged for the API explorer and the presenter panel.
// (It is not a network call, so it will not show in the browser's Network tab.)
export const apiLog = reactive([])
let seq = 0

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const lotView = (c, id) => {
  const evs = c.lots[id]
  if (!evs) return null
  const last = c.lastEvent(id)
  return { id, owner: c.ownerOf(id), step: last.step, status: last.status, kg: last.kg, events: evs.length }
}
const NOT_FOUND = [404, { error: 'lot_not_found' }]

const ROUTES = [
  ['GET', /^\/api\/lots$/, (c) => c.lotIds.map((id) => lotView(c, id))],
  ['GET', /^\/api\/lots\/([\w-]+)$/, (c, m) => lotView(c, m[1]) || NOT_FOUND],
  ['GET', /^\/api\/lots\/([\w-]+)\/verify$/, (c, m) => {
    const r = c.verifyLot(m[1])
    return r ? { lotId: r.lotId, status: r.status, records: r.rows.length, anchored: r.rows.filter((x) => x.anchored).length } : NOT_FOUND
  }],
  ['GET', /^\/api\/blocks$/, (c) => ({ height: c.height, validators: c.nVal, live: c.liveCount, quorum: c.quorum, quorumOk: c.quorumOk })],
  ['GET', /^\/api\/queue$/, (c) => c.summary],
  ['POST', /^\/api\/plots$/, (c, _m, b) => [201, { lotId: c.registerPlot(b.coop, undefined, b.gps, b.extra) }]],
  ['POST', /^\/api\/lots\/([\w-]+)\/harvest$/, (c, m, b) => {
    if (!c.lots[m[1]]) return NOT_FOUND
    if (!(b.kg > 0)) return [422, { error: 'kg_must_be_positive' }]
    c.harvest(m[1], b.kg, b.photoHash)
    return [201, lotView(c, m[1])]
  }]
]

const isStatusPair = (r) => Array.isArray(r) && r.length === 2 && typeof r[0] === 'number' && !Array.isArray(r[1])

export async function api(method, path, body) {
  const started = performance.now()
  const entry = reactive({ n: ++seq, method, path, status: 0, ms: 0, at: new Date().toLocaleTimeString() })
  apiLog.unshift(entry)
  if (apiLog.length > 40) apiLog.pop()
  await sleep(70 + Math.random() * 230)
  let status = 200
  let data
  if (apiFlaky.value && Math.random() < 0.35) {
    status = 503
    data = { error: 'service_unavailable', retryAfterSec: 2 }
  } else {
    const hit = ROUTES.find(([m, re]) => m === method && re.test(path))
    if (!hit) { status = 404; data = { error: 'no_such_route' } }
    else {
      const r = hit[2](useChain(), path.match(hit[1]), body || {})
      if (isStatusPair(r)) [status, data] = r
      else data = r
    }
  }
  entry.status = status
  entry.ms = Math.round(performance.now() - started)
  const res = { ok: status < 400, status, data, ms: entry.ms }
  if (!res.ok) throw Object.assign(new Error(data.error || 'error'), res)
  return res
}
