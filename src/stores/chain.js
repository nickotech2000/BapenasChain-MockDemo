import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { hash, canonical, keyFromSeed, sign, verify } from '../lib/crypto'
import { buildTree, proofFor, verifyProof } from '../lib/merkle'
import { ROUTES, ROUTE_OF_CARRIER, along } from '../lib/geo'

// Parties registered in the ParticipantRegistry (slide 10). Roles drive contract rules.
export const ACTORS = {
  'COOP-05': { role: 'Coop', lat: 1.2, lng: 124.8 },
  'FARMER-77': { role: 'Farmer', lat: 1.2, lng: 124.8 },
  'COLL-14': { role: 'Collector', lat: 1.28, lng: 124.86 },
  'MILL-03': { role: 'Processor', lat: 1.47, lng: 124.84 },
  'LAB-02': { role: 'Lab', lat: 1.47, lng: 124.84 },
  'WH-09': { role: 'Warehouse', lat: 1.45, lng: 124.9 },
  'CARR-21': { role: 'Carrier', lat: 1.46, lng: 125.0 },
  'GW-21': { role: 'Vehicle', lat: 1.46, lng: 125.0 }, // vehicle gateway of CARR-21 (GPS + temperature)
  'PORT-01': { role: 'Port', lat: 1.44, lng: 125.19 },
  'BUYER-08': { role: 'Buyer', lat: 1.44, lng: 125.19 },
  // Two more villages, so records arrive from several places at once (Minahasa Selatan, and Talaud island with satellite IoT only)
  'COOP-11': { role: 'Coop', lat: 1.05, lng: 124.6 },
  'FARMER-31': { role: 'Farmer', lat: 1.05, lng: 124.6 },
  'COLL-22': { role: 'Collector', lat: 1.1, lng: 124.65 },
  'COOP-08': { role: 'Coop', lat: 3.98, lng: 126.8 },
  'FARMER-52': { role: 'Farmer', lat: 3.98, lng: 126.8 },
  'COLL-37': { role: 'Collector', lat: 3.9, lng: 126.75 },
  // More farmers in the same three areas
  'FARMER-12': { role: 'Farmer', lat: 1.21, lng: 124.81 }, 'FARMER-18': { role: 'Farmer', lat: 1.19, lng: 124.79 },
  'FARMER-35': { role: 'Farmer', lat: 1.06, lng: 124.61 }, 'FARMER-41': { role: 'Farmer', lat: 1.04, lng: 124.58 },
  'FARMER-60': { role: 'Farmer', lat: 3.99, lng: 126.82 }, 'FARMER-66': { role: 'Farmer', lat: 3.97, lng: 126.78 },
  // More carriers, each with its own vehicle gateway
  'CARR-22': { role: 'Carrier', lat: 1.46, lng: 125.0 }, 'GW-22': { role: 'Vehicle', lat: 1.46, lng: 125.0 },
  'CARR-33': { role: 'Carrier', lat: 1.46, lng: 125.0 }, 'GW-33': { role: 'Vehicle', lat: 1.46, lng: 125.0 },
  // Extension officers who inspect the palms
  'INSP-04': { role: 'Inspector', lat: 1.3, lng: 124.85 }, 'INSP-09': { role: 'Inspector', lat: 1.08, lng: 124.63 }, 'INSP-12': { role: 'Inspector', lat: 3.95, lng: 126.78 },
  // Riau (Indragiri Hilir): a second region with its own village node, mill, lab, warehouse, river barge and port. Coordinates are illustrative.
  'COOP-21': { role: 'Coop', lat: -0.43, lng: 103.0, region: 'riau' },
  'FARMER-81': { role: 'Farmer', lat: -0.43, lng: 103.0, region: 'riau' }, 'FARMER-84': { role: 'Farmer', lat: -0.44, lng: 102.98, region: 'riau' }, 'FARMER-87': { role: 'Farmer', lat: -0.42, lng: 103.02, region: 'riau' },
  'COLL-41': { role: 'Collector', lat: -0.38, lng: 103.08, region: 'riau' },
  'MILL-07': { role: 'Processor', lat: -0.33, lng: 103.15, region: 'riau' },
  'LAB-05': { role: 'Lab', lat: -0.33, lng: 103.15, region: 'riau' },
  'WH-12': { role: 'Warehouse', lat: -0.32, lng: 103.16, region: 'riau' },
  'CARR-41': { role: 'Carrier', lat: -0.32, lng: 103.16, region: 'riau' }, 'GW-41': { role: 'Vehicle', lat: -0.32, lng: 103.16, region: 'riau' },
  'PORT-04': { role: 'Port', lat: -0.17, lng: 103.43, region: 'riau' },
  'BUYER-12': { role: 'Buyer', lat: -0.17, lng: 103.43, region: 'riau' },
  'INSP-15': { role: 'Inspector', lat: -0.41, lng: 103.02, region: 'riau' }
}
export const regionOfActor = (id) => ACTORS[id]?.region || 'sulut'
// Each mill has its own lab; each warehouse its own carriers; each carrier a vehicle gateway.
export const MILL_LAB = { 'MILL-03': 'LAB-02', 'MILL-07': 'LAB-05' }
export const CARRIERS_OF = { 'WH-09': ['CARR-21', 'CARR-22', 'CARR-33'], 'WH-12': ['CARR-41'] }
export const FARMER_OF = { 'COOP-05': 'FARMER-77', 'COOP-11': 'FARMER-31', 'COOP-08': 'FARMER-52', 'COOP-21': 'FARMER-81' }
const HOME = { 'COOP-05': 'village', 'FARMER-77': 'village', 'COLL-14': 'village', 'COOP-11': 'village2', 'FARMER-31': 'village2', 'COLL-22': 'village2', 'COOP-08': 'village3', 'FARMER-52': 'village3', 'COLL-37': 'village3', 'COOP-21': 'village4', 'COLL-41': 'village4', 'MILL-07': 'partnerA', 'LAB-05': 'lab', 'WH-12': 'partnerC', 'CARR-41': 'transport', 'GW-41': 'transport', 'PORT-04': 'partnerB', 'BUYER-12': 'partnerB' }
const ROLE_NODE = { Inspector: 'village', Coop: 'village', Farmer: 'village', Collector: 'village', Processor: 'partnerA', Lab: 'lab', Warehouse: 'partnerC', Carrier: 'transport', Vehicle: 'transport', Port: 'partnerB', Buyer: 'partnerB' }
const FARMERS = [['FARMER-77', 'COOP-05'], ['FARMER-12', 'COOP-05'], ['FARMER-18', 'COOP-05'], ['FARMER-31', 'COOP-11'], ['FARMER-35', 'COOP-11'], ['FARMER-41', 'COOP-11'], ['FARMER-52', 'COOP-08'], ['FARMER-60', 'COOP-08'], ['FARMER-66', 'COOP-08'], ['FARMER-81', 'COOP-21'], ['FARMER-84', 'COOP-21'], ['FARMER-87', 'COOP-21']]
const COLLECTOR_OF = { 'COOP-05': 'COLL-14', 'COOP-11': 'COLL-22', 'COOP-08': 'COLL-37', 'COOP-21': 'COLL-41' }
const INSPECTOR_OF = { 'COOP-05': 'INSP-04', 'COOP-11': 'INSP-09', 'COOP-08': 'INSP-12', 'COOP-21': 'INSP-15' }
const GW_OF = { 'CARR-21': 'GW-21', 'CARR-22': 'GW-22', 'CARR-33': 'GW-33', 'CARR-41': 'GW-41' }
for (const [f, coop] of FARMERS) HOME[f] = HOME[coop]
for (const [coop, i] of Object.entries(INSPECTOR_OF)) HOME[i] = HOME[coop]
// The node each party's device reaches first ("nearest node first").
export const nodeOfActor = (id) => HOME[id] ?? ROLE_NODE[ACTORS[id].role]
// Custody chain after harvest (slide 13): Collect, Process, Store, Ship, Export.
export const NEXT_STEP = {
  'FARMER-77': { to: 'COLL-14', step: 'Collect' },
  'COLL-14': { to: 'MILL-03', step: 'Process' },
  'FARMER-31': { to: 'COLL-22', step: 'Collect' },
  'COLL-22': { to: 'MILL-03', step: 'Process' },
  'FARMER-52': { to: 'COLL-37', step: 'Collect' },
  'COLL-37': { to: 'MILL-03', step: 'Process' },
  'MILL-03': { to: 'WH-09', step: 'Store' },
  'WH-09': { to: 'CARR-21', step: 'Ship' },
  'CARR-21': { to: 'PORT-01', step: 'Export' }
}
for (const [f, coop] of FARMERS) NEXT_STEP[f] = { to: COLLECTOR_OF[coop], step: 'Collect' }
NEXT_STEP['CARR-22'] = { to: 'PORT-01', step: 'Export' }
NEXT_STEP['CARR-33'] = { to: 'PORT-01', step: 'Export' }
// Riau chain: farmer -> collector -> mill -> warehouse -> river barge -> Kuala Enok port
NEXT_STEP['COLL-41'] = { to: 'MILL-07', step: 'Process' }
NEXT_STEP['MILL-07'] = { to: 'WH-12', step: 'Store' }
NEXT_STEP['WH-12'] = { to: 'CARR-41', step: 'Ship' }
NEXT_STEP['CARR-41'] = { to: 'PORT-04', step: 'Export' }
export const LINKS = { none: { perKB: 0 }, cellular: { perKB: 0.0001 }, leo: { perKB: 0.002 }, iot: { perKB: 0.02 }, fibre: { perKB: 0 } }
// One-way delay of the backhaul to the main nodes, in ms (illustrative). 'none' never delivers.
export const LATENCY = { cellular: 900, leo: 2500, iot: 5000, fibre: 300 }
export const PHONE_HOP_MS = 700 // Wi-Fi / LoRa from a phone to its nearest node
export const BLOCK_MS = 10000 // QBFT block period: slower than the 2 s of slide 24 so each block carries more records
export const BATCH_MS = 7000 // a node waits this long to gather records into one relay transaction
// The network: 13 nodes besides the phones (slide 19). fixedLink = the only backhaul that site has.
export const NODE_DEFS = [
  { id: 'village', tier: 4 }, { id: 'village2', tier: 4 }, { id: 'village3', tier: 4, fixedLink: 'iot' }, { id: 'village4', tier: 4 },
  { id: 'transport', tier: 5 },
  { id: 'lab', tier: 3 }, { id: 'lab2', tier: 3, observer: true },
  { id: 'partnerA', tier: 2 }, { id: 'partnerB', tier: 2 }, { id: 'partnerC', tier: 2 }
]
export const NODES = {
  ...Object.fromEntries(NODE_DEFS.map((d) => [d.id, { tier: d.tier }])),
  phone: { tier: 6 }, relay: { tier: 2 }, main: { tier: 1 }, receipt: { tier: 4 }
}
const RELAY_OF = { village: 'partnerA', village2: 'partnerA', village3: 'partnerC', village4: 'partnerB', transport: 'partnerB', lab: 'partnerA' }
export const CANDIDATES = ['Customs authority', 'Quarantine authority', 'Industry body']
const START_VALIDATORS = [
  { name: 'Cartenz Technology', founder: true },
  { name: 'Bappenas', founder: true },
  { name: 'Ministry or agency', founder: false },
  { name: 'BUMN or private firm', founder: false }
]

const KEYS = Object.fromEntries(Object.keys(ACTORS).map((id) => [id, keyFromSeed(id)]))
export const PUBKEYS = Object.fromEntries(Object.entries(KEYS).map(([id, k]) => [id, k.pub]))
// Relay wallets of the edge/partner nodes. They sign the transactions they submit (slide 14: "a relay node handles gas and nonce").
const RELAYS = NODE_DEFS.filter((d) => !d.observer).map((d) => d.id)
const NODE_KEYS = Object.fromEntries(RELAYS.map((k) => [k, keyFromSeed('node:' + k)]))
export const NODE_PUBS = Object.fromEntries(Object.entries(NODE_KEYS).map(([k, v]) => [k, v.pub]))
const vkey = (name) => keyFromSeed('validator:' + name)
const mkValidator = (v) => ({ ...v, up: true, pub: vkey(v.name).pub })

export const quorumOf = (n) => Math.ceil((2 * n) / 3)
export const faultsOf = (n) => Math.floor((n - 1) / 3)

const eventBody = (e) => ({ type: e.type, lotId: e.lotId, from: e.from, to: e.to, kg: e.kg, lat: e.lat, lng: e.lng, ts: e.ts, step: e.step, prev: e.prev, dataHash: e.dataHash })
const eventId = (e) => hash(canonical(eventBody(e)))
const dataHashOf = (d) => hash(canonical(d))
const compactBytes = (n) => 32 + n * 160 // illustrative compact binary record: ids, weight, time, two 64-byte signatures
const naiveBytes = (evs) => evs.reduce((s, e) => s + JSON.stringify(e).length, 0)
const blockHash = (b) => hash(b.prev + b.root + b.height + b.txs.join(','))
const txMsg = (tx) => hash(canonical({ node: tx.node, nonce: tx.nonce, root: tx.root }))
const backup = new Map()
const ZERO = '0'.repeat(64)
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

function genesis(validators) {
  const b = { height: 0, time: new Date().toISOString(), proposer: 0, root: hash('genesis'), txs: [], txList: [], eventIds: [], count: 0, prev: ZERO, n: validators.length, bytes: 0, link: 'none', cost: 0, seals: [] }
  b.hash = blockHash(b)
  return b
}

const fresh = () => {
  const validators = START_VALIDATORS.map(mkValidator)
  return {
    events: [],
    offers: [], // handovers signed by the sender, waiting for the receiver to counter-sign
    mempool: [], // relay transactions submitted to the main nodes and not yet in a block
    blocks: [genesis(validators)],
    owners: {},
    records: {}, // on-chain: eventId -> { dataHash, block }  (Besu keeps hashes only)
    attestations: [], // AttestationRegistry
    markers: [], // Paladin (Pente) state commitments on chain
    priv: [], // Paladin private state (off-chain, members' Paladin nodes only)
    nodeDown: {}, // nodes switched off in the demo
    noto: [], // Paladin Noto: notarised lot tokens (off-chain detail)
    zeto: [], // Paladin Zeto: private payments (off-chain detail)
    sent: {}, // next nonce each relay will use
    expected: {}, // next nonce the chain accepts from each relay
    link: 'none',
    validators,
    counter: 0,
    stats: { bytes: 0, naive: 0, cost: 0 },
    log: []
  }
}

// Trip route between the warehouse and the port. Coverage gaps make the vehicle queue its readings.
export const TRIP_STEPS = 30
const COVERAGE = (i) => !(i >= 10 && i < 19)

export const useChain = defineStore('chain', () => {
  // The chain lives only while the program runs: every start begins again at genesis, nothing is read from disk.
  const s = ref(fresh())
  // Runtime state of the live network. Never persisted: it restarts with the website.
  const rt = ref({ started: Date.now(), now: Date.now(), roundStart: Date.now(), round: 0, phase: 'idle', stalled: false, auto: true, range: true, packets: [], trips: {}, heads: {}, ticking: false, chaos: true, chaosAt: Date.now() + 15000, chaosN: 0, autopilot: true, apAt: 0, apLots: [], apStats: { lots: 0, inspections: 0, issues: 0, tampers: 0, attacks: 0 }, running: false, heal: [], bad: {}, feed: [], feedN: {}, feedTotal: 0, feedAt: 0 })

  // Log entries keep a message key + raw params so they re-translate when the language changes.
  const say = (key, params = {}, kind = 'info') => {
    s.value.log.unshift({ t: new Date().toLocaleTimeString(), key, params, kind })
    s.value.log = s.value.log.slice(0, 60)
  }

  const SIDE = new Set(['ATTEST', 'INSPECT', 'ISSUE'])
  const lots = computed(() => {
    const m = {}
    for (const e of s.value.events) (m[e.lotId] ??= []).push(e)
    return m
  })
  const lotIds = computed(() => Object.keys(lots.value))
  const byStatus = (st) => s.value.events.filter((e) => e.status === st)
  const nVal = computed(() => s.value.validators.length)
  const quorum = computed(() => quorumOf(nVal.value))
  const liveCount = computed(() => s.value.validators.filter((v) => v.up).length)
  const quorumOk = computed(() => liveCount.value >= quorum.value)
  const height = computed(() => s.value.blocks.at(-1).height)

  // Custody-chain views ignore telemetry, which hangs off the chain without moving custody.
  const lastEvent = (lotId) => (lots.value[lotId] || []).filter((e) => e.type !== 'TELEMETRY').at(-1)
  function ownerOf(lotId) {
    const l = (lots.value[lotId] || []).filter((e) => !SIDE.has(e.type) && e.type !== 'TELEMETRY')
    return l.at(-1)?.to
  }
  const attestOf = (lotId) => (lots.value[lotId] || []).find((e) => e.type === 'ATTEST')

  function draft(type, lotId, from, to, step, data) {
    // Telemetry hangs off the last custody step, so it never waits for a side record (inspection, issue) that may sit behind it in the same relay queue.
    const prev = type === 'TELEMETRY' ? (lots.value[lotId] || []).filter((x) => !SIDE.has(x.type) && x.type !== 'TELEMETRY').at(-1)?.id ?? null : lastEvent(lotId)?.id ?? null
    const a = ACTORS[to]
    const e = {
      type, lotId, from, to, step, prev, data,
      kg: data.kg ?? 0, lat: a.lat, lng: a.lng, ts: new Date().toISOString(), dataHash: dataHashOf(data)
    }
    e.id = eventId(e)
    e.sigFrom = sign(e.id, KEYS[from].priv)
    return e
  }
  function finalize(e, signTo) {
    e.sigTo = signTo ? sign(e.id, KEYS[e.to].priv) : null
    e.status = 'PHONE'
    e.t0 = Date.now()
    e.route = [{ k: e.type === 'ATTEST' ? 'lab' : e.type === 'TELEMETRY' ? 'transport' : 'phone' }]
    s.value.events.push(e)
    return e
  }
  const make = (type, lotId, from, to, step, data, signTo) => finalize(draft(type, lotId, from, to, step, data), signTo)

  function registerPlot(coop = 'COOP-05', farmer = FARMER_OF[coop], gps = null, extra = null) {
    s.value.counter++
    const g = gps ? { lat: +gps.lat.toFixed(4), lng: +gps.lng.toFixed(4) } : { lat: ACTORS[coop].lat, lng: ACTORS[coop].lng }
    const pt = (dy, dx) => `${+(g.lat + dy).toFixed(4)},${+(g.lng + dx).toFixed(4)}`
    const lotId = `MPC-${String(s.value.counter).padStart(4, '0')}-CP-26`
    make('PLOT', lotId, coop, farmer, 'Plot', {
      plotId: 'PLOT-' + String(s.value.counter).padStart(3, '0'), area_ha: extra?.area_ha ?? 1.4, group: coop,
      boundary: extra?.boundary ?? `gnss:${pt(0.0001, -0.0001)};${pt(0.0004, 0.0003)};${pt(-0.0001, 0.0004)}`, practices: 'shade-grown, no clearing since 2020'
    }, false)
    say('log.plot', { lot: lotId, coop })
    return lotId
  }

  function harvest(lotId, kg = 1850, photoHash = null) {
    const farmer = lots.value[lotId][0].to
    make('HARVEST', lotId, farmer, farmer, 'Harvest', {
      kg, harvestDate: new Date().toISOString().slice(0, 10), product: 'Copra',
      farmerNik: 'enc:' + hash('NIK-' + farmer).slice(0, 24), photoHash: photoHash || hash('photo-' + lotId).slice(0, 16)
    }, false)
    say('log.harvest', { lot: lotId, kg, farmer })
  }

  function stepData(step, kg, lotId, to = '') {
    switch (step) {
      case 'Collect': return { kg, grade: 'A', paymentIDR: kg * 6500, scale: 'BLE-SCALE-3' }
      case 'Process': return { kg, batch: 'B-' + lotId.slice(4, 8), yieldPct: 62, line: 'dryer-2' }
      case 'Store': return { kg, intake: to + '/bay-4', seal: 'SEAL-' + hash(lotId).slice(0, 6), conditions: 'dry, 26C' }
      case 'Ship': return { kg, route: ROUTES[ROUTE_OF_CARRIER[to]]?.name || 'road', seal: 'SEAL-' + hash(lotId).slice(0, 6), gateway: GW_OF[to] || 'GW-21' }
      default: return { kg, container: 'MSKU' + hash(lotId).slice(0, 7).toUpperCase(), seal: 'SEAL-' + hash(lotId).slice(0, 6), customsRef: 'PEB-' + hash(lotId).slice(8, 14) }
    }
  }

  // Step 1 of a handover: the current holder builds and signs the record, then shows it (QR / BLE) to the receiver.
  function offerHandover(lotId, carrier = null) {
    const from = ownerOf(lotId)
    const next = carrier && ACTORS[from]?.role === 'Warehouse' ? { to: carrier, step: 'Ship' } : NEXT_STEP[from]
    if (!next || s.value.offers.some((o) => o.lotId === lotId)) return null
    const kg = [...(lots.value[lotId] || [])].reverse().find((x) => x.kg)?.kg ?? 0
    const data = stepData(next.step, kg, lotId, next.to)
    if (next.step === 'Ship') data.gateway = GW_OF[next.to] ?? 'GW-21'
    const o = draft('HANDOVER', lotId, from, next.to, next.step, data)
    s.value.offers.push(o)
    say('log.offer', { lot: lotId, from, to: next.to })
    return o
  }
  // Step 2: the receiver checks what is offered and counter-signs. Both signatures are now on the record.
  function acceptOffer(id) {
    const i = s.value.offers.findIndex((o) => o.id === id)
    if (i < 0) return null
    const [o] = s.value.offers.splice(i, 1)
    finalize(o, true)
    if (rt.value.trips[o.lotId]) rt.value.trips[o.lotId].done = true // the lot reached its next holder: trip over
    say('log.handover', { lot: o.lotId, from: o.from, to: o.to, step: o.step })
    return o
  }
  const declineOffer = (id) => { s.value.offers = s.value.offers.filter((o) => o.id !== id) }
  function handover(lotId) {
    const o = offerHandover(lotId)
    return o ? acceptOffer(o.id) : null
  }

  // Tree inspection by an extension officer: recorded on the lot before harvest, custody does not move.
  function inspect(lotId, by, obs = null) {
    const farmer = ownerOf(lotId)
    if (ACTORS[farmer]?.role !== 'Farmer') return null
    const coop = lots.value[lotId][0].from
    const who = by ?? INSPECTOR_OF[coop]
    const palms = obs?.palmsSampled ?? rnd(18, 60)
    const e = make('INSPECT', lotId, who, farmer, 'Inspect', {
      palmsSampled: palms, nutsPerPalm: rnd(28, 72), leafHealth: obs?.leafHealth ?? pick(['good', 'good', 'good', 'fair', 'yellowing']),
      pest: obs?.pest ?? pick(['none', 'none', 'none', 'rhinoceros beetle', 'leaf miner']), diseaseScorePct: obs?.diseaseScorePct ?? rnd(0, 14), canopyOk: Math.random() > 0.15,
      photoHash: obs?.photoHash ?? hash('tree-' + lotId + palms + Math.random()).slice(0, 16)
    }, false)
    rt.value.apStats.inspections++
    say('log.inspect', { lot: lotId, by: who, n: palms })
    return e
  }
  // Problems that are found along the way. They are recorded on the chain for everybody, they are not hidden.
  const ISSUES = {
    Farmer: [['pest', 'INSP', 'med'], ['lowYield', 'INSP', 'low']],
    Collector: [['weightGap', null, 'med'], ['lateDelivery', null, 'low']],
    Processor: [['moisture', 'LAB-02', 'high'], ['weightGap', 'LAB-02', 'med']],
    Warehouse: [['humidity', null, 'med'], ['weightGap', null, 'low']],
    Carrier: [['tempExcursion', 'GW', 'high'], ['routeDeviation', 'GW', 'med'], ['lateDelivery', null, 'low']],
    Port: [['sealBroken', null, 'high'], ['lateDelivery', null, 'low']]
  }
  // `forced` = { code, sev, who } lets a device app raise a specific issue (a gateway rule, a driver's incident report).
  function reportIssue(lotId, forced = null) {
    const holder = ownerOf(lotId)
    const opts = ISSUES[ACTORS[holder]?.role]
    if (!opts && !forced) return null
    const [code, who, sev] = forced ? [forced.code, forced.who ?? null, forced.sev] : pick(opts)
    const coop = lots.value[lotId][0].from
    const from = who === 'INSP' ? INSPECTOR_OF[coop] : who === 'GW' ? GW_OF[holder] ?? holder : who === 'LAB-02' ? MILL_LAB[holder] ?? who : who ?? holder
    const e = make('ISSUE', lotId, from, holder, 'Issue', { code, severity: sev, detail: issueDetail(code), resolved: false, openedBy: from }, false)
    rt.value.apStats.issues++
    say('log.issue', { lot: lotId, code, sev }, sev === 'high' ? 'bad' : 'warn')
    return e
  }
  const issueDetail = (code) => ({
    pest: 'Beetle damage on ' + rnd(4, 22) + '% of sampled palms', lowYield: 'Nut count ' + rnd(10, 30) + '% below the area average',
    weightGap: 'Weight ' + rnd(2, 9) + '% lower than the previous step', lateDelivery: 'Arrived ' + rnd(3, 30) + ' hours late',
    moisture: 'Moisture ' + rnd(8.2, 11.5, 1) + '% (limit 8%)', humidity: 'Bay humidity ' + rnd(78, 90) + '% for ' + rnd(2, 9) + ' h',
    tempExcursion: 'Cargo reached ' + rnd(35, 41, 1) + ' C for ' + rnd(10, 50) + ' min', routeDeviation: 'Vehicle left the route by ' + rnd(2, 14, 1) + ' km',
    sealBroken: 'Container seal number did not match the papers'
  })[code]

  // Tier 3: the lab signs an attestation about the processed lot. Custody does not move.
  function attest(lotId, tests = null) {
    const mill = ownerOf(lotId)
    const lab = MILL_LAB[mill]
    if (!lab || attestOf(lotId)) return null
    // `tests` lets a lab node app enter its own readings; the autopilot uses the usual passing values.
    const e = make('ATTEST', lotId, lab, mill, 'Attest', {
      moisture: tests?.moisture ?? 4.8, aflatoxinPpb: tests?.aflatoxinPpb ?? 2, result: tests?.result ?? 'pass', reportPdfHash: hash('report-' + lotId).slice(0, 16),
      ...(tests?.sample ? { sample: tests.sample } : {})
    }, false)
    say('log.attest', { lot: lotId })
    return e
  }

  // ---- Transport: phone -> nearest node ----
  const isUp = (id) => !s.value.nodeDown[id] && !rt.value.bad[id]
  const effectiveLink = (id) => (s.value.link === 'none' ? 'none' : NODE_DEFS.find((d) => d.id === id)?.fixedLink ?? s.value.link)
  const relayOf = (id) => { const r = RELAY_OF[id]; return r && isUp(r) ? r : ['partnerA', 'partnerB', 'partnerC'].find(isUp) }
  // If the nearest node is down, a phone tries the next partner node instead ("then upward").
  const fallbackOf = (id) => (isUp(id) ? id : ['partnerA', 'partnerB', 'partnerC'].find((x) => x !== id && isUp(x)) ?? null)
  const nodeForEvent = (e) => {
    if (e.type === 'ATTEST') return 'lab'
    if (e.type === 'TELEMETRY') return 'transport'
    if (e.type === 'HANDOVER') return nodeOfActor(e.to)
    return nodeOfActor(e.from)
  }
  function packet(from, to, label, dur, delay = 0, kind = 'data') {
    const now = Date.now()
    rt.value.packets.push({ id: now + Math.random(), from, to, label, t0: now + delay, dur, kind })
  }

  // Nearest node first: the node verifies both signatures, stores the record and queues it.
  function syncEvents(list, node) {
    let n = 0
    for (const e of list) {
      const wanted = node ?? nodeForEvent(e)
      const target = fallbackOf(wanted)
      if (!target) continue
      if (target !== wanted) say('log.fallback', { node: wanted, to: target }, 'warn')
      const ok = verify(e.sigFrom, e.id, PUBKEYS[e.from]) && (e.type !== 'HANDOVER' || verify(e.sigTo, e.id, PUBKEYS[e.to]))
      e.status = ok ? 'HUB' : 'REJECTED'
      if (!ok) { e.reason = 'hubsig'; say('log.rejected', { lot: e.lotId, step: e.step, reason: 'hubsig' }, 'bad') }
      e.node = target
      e.hubAt = Date.now()
      if (e.route.at(-1).k !== target) e.route.push({ k: target })
      packet('ph:' + target, target, e.step, PHONE_HOP_MS)
      n++
    }
    return n
  }
  function syncHub(node = 'village') {
    const n = syncEvents(byStatus('PHONE'), node)
    say(n ? 'log.synced' : 'log.nosync', { n, node }, n ? 'ok' : 'info')
    return n
  }

  // ---- Relay transactions: node -> main nodes ----
  // Build one relay transaction per node, signed by that node's relay wallet, and put it in flight to the mempool.
  // `link` overrides the node's own backhaul (the vehicle gateway always uses cellular).
  function submit(events, link, quiet = false) {
    const byNode = {}
    for (const e of events) (byNode[e.node] ??= []).push(e)
    const txs = []
    for (const [node, evs] of Object.entries(byNode)) {
      const lk = link ?? effectiveLink(node)
      if (lk === 'none' || (!link && !isUp(node))) continue // node is offline or has no link: its queue waits
      const leaves = evs.map((e) => e.id)
      const { root } = buildTree(leaves)
      const nonce = s.value.sent[node] ?? 0
      s.value.sent[node] = nonce + 1
      const tx = { node, nonce, eventIds: leaves, root, link: lk, submittedAt: Date.now(), arrivesAt: Date.now() + LATENCY[lk] }
      tx.sig = sign(txMsg(tx), NODE_KEYS[node].priv)
      tx.id = hash(tx.sig).slice(0, 16)
      tx.bytes = compactBytes(evs.length)
      tx.naive = naiveBytes(evs)
      tx.cost = (tx.bytes / 1024) * LINKS[lk].perKB
      for (const e of evs) { e.status = 'MEMPOOL'; e.tx = tx.id }
      s.value.mempool.push(tx)
      s.value.stats.bytes += tx.bytes
      s.value.stats.naive += tx.naive
      s.value.stats.cost += tx.cost
      const lat = LATENCY[lk]
      const rel = NODES[node].tier > 2 ? relayOf(node) : null
      if (rel) { packet(node, rel, 'tx', lat * 0.45, 0, 'tx'); packet(rel, 'main', 'tx', lat * 0.55, lat * 0.45, 'tx') }
      else packet(node, 'main', 'tx', lat, 0, 'tx')
      if (!quiet) say('log.sending', { n: evs.length, link: lk, bytes: tx.bytes, naive: tx.naive, node })
      txs.push(tx)
    }
    return txs
  }

  // Manual "send batch": submit everything queued at the nodes now and wait until a block includes it.
  async function sendBatch() {
    if (s.value.link === 'none') { say('log.nolink', {}, 'warn'); return { ok: false, why: 'no-link' } }
    const pending = byStatus('HUB')
    if (!pending.length) { say('log.empty'); return { ok: false, why: 'empty' } }
    if (!quorumOk.value) { say('log.noquorum', { q: quorum.value, n: nVal.value }, 'warn'); return { ok: false, why: 'quorum' } }
    const txs = submit(pending, null)
    if (!txs.length) return { ok: false, why: 'no-node' }
    const ids = new Set(txs.map((t) => t.id))
    for (let i = 0; i < 450; i++) {
      await sleep(100)
      if (![...ids].some((id) => s.value.mempool.some((t) => t.id === id))) return { ok: true, block: s.value.blocks.at(-1) }
    }
    return { ok: false, why: 'timeout' }
  }

  // Smart-contract rules (simplified ParticipantRegistry / LotRegistry / CustodyLedger / AttestationRegistry).
  function contractAccepts(e) {
    if (!verify(e.sigFrom, e.id, PUBKEYS[e.from])) return 'sigFrom'
    const holder = s.value.owners[e.lotId]
    if (e.type === 'PLOT') return holder ? 'exists' : null
    if (!holder) return 'nolot'
    if (e.type === 'ATTEST') return ACTORS[e.from].role === 'Lab' ? null : 'notlab'
    if (e.type === 'INSPECT') return ACTORS[e.from].role === 'Inspector' ? null : 'notinsp'
    if (e.type === 'ISSUE') return null // any registered party may report a problem; it is recorded for everyone
    if (e.type === 'TELEMETRY') return ACTORS[e.from].role === 'Vehicle' && holder === e.to ? null : 'owner'
    if (e.type === 'HANDOVER' && !verify(e.sigTo, e.id, PUBKEYS[e.to])) return 'sigTo'
    return holder === e.from ? null : 'owner'
  }

  const evById = (id) => s.value.events.find((x) => x.id === id)
  const reject = (e, reason) => {
    e.status = 'REJECTED'
    e.reason = reason
    say('log.rejected', { lot: e.lotId, step: e.step, reason }, 'bad')
  }

  // Main nodes: validate every relay transaction that has arrived, then the QBFT validators seal a block.
  function produceBlock() {
    const now = Date.now()
    const arrived = s.value.mempool.filter((t) => t.arrivesAt <= now).sort((a, b) => a.arrivesAt - b.arrivesAt)
    if (!quorumOk.value) {
      if (!rt.value.stalled) say('log.stalled', { q: quorum.value, n: nVal.value, live: liveCount.value }, 'warn')
      rt.value.stalled = true
      return
    }
    rt.value.stalled = false

    const included = []
    const applied = new Set() // events accepted earlier in this same block
    for (const tx of arrived) {
      const evs = tx.eventIds.map(evById)
      const drop = () => { s.value.mempool = s.value.mempool.filter((t) => t.id !== tx.id) }
      if (!verify(tx.sig, txMsg(tx), NODE_PUBS[tx.node])) { evs.forEach((e) => reject(e, 'relaysig')); drop(); continue }
      const exp = s.value.expected[tx.node] ?? 0
      if (tx.nonce < exp) { evs.forEach((e) => reject(e, 'nonce')); drop(); continue }
      if (tx.nonce > exp) { tx.wait = 'nonce'; continue } // an earlier transaction from this relay has not arrived yet
      const inTx = new Set(tx.eventIds)
      const parentOf = (e) => e.prev && !inTx.has(e.prev) ? e.prev : null
      if (evs.some((e) => parentOf(e) && evById(parentOf(e))?.status === 'REJECTED')) { evs.forEach((e) => reject(e, 'parent')); drop(); s.value.expected[tx.node] = exp + 1; continue }
      if (evs.some((e) => parentOf(e) && !s.value.records[parentOf(e)] && !applied.has(parentOf(e)))) { tx.wait = 'parent'; continue } // parent record not on chain yet
      tx.wait = undefined
      const ok = []
      for (const e of evs) {
        const err = eventId(e) !== e.id ? 'hash' : contractAccepts(e)
        if (err) { reject(e, err); continue }
        if (e.type === 'ATTEST') s.value.attestations.push({ lotId: e.lotId, eventId: e.id, lab: e.from, dataHash: e.dataHash })
        else if (e.type !== 'TELEMETRY' && !SIDE.has(e.type)) s.value.owners[e.lotId] = e.to
        applied.add(e.id)
        ok.push(e)
      }
      s.value.expected[tx.node] = exp + 1
      included.push({ tx, ok })
    }
    const blockNo = s.value.blocks.length
    const live = s.value.validators.map((v, i) => ({ ...v, i })).filter((v) => v.up)
    const proposer = live[blockNo % live.length]
    const { root, layers } = included.length ? buildTree(included.map((x) => x.tx.root)) : { root: hash('empty:' + s.value.blocks.at(-1).hash), layers: [] }
    const txList = included.map((x) => ({ id: x.tx.id, node: x.tx.node, nonce: x.tx.nonce, sig: x.tx.sig, root: x.tx.root, n: x.tx.eventIds.length, ok: x.ok.length, link: x.tx.link }))
    const eventIds = []
    included.forEach((x, ti) => {
      const { layers: bl } = buildTree(x.tx.eventIds)
      for (const e of x.ok) {
        e.status = 'ANCHORED'
        e.block = blockNo
        e.proof = proofFor(bl, x.tx.eventIds.indexOf(e.id)).concat(proofFor(layers, ti))
        s.value.records[e.id] = { dataHash: e.dataHash, block: blockNo }
        if (NODES[e.node].tier > 2) e.route.push({ k: relayOf(e.node) ?? 'partnerA' })
        e.route.push({ k: 'main' }, { k: 'receipt' })
        e.receipt = true
        eventIds.push(e.id)
        packet('main', e.node, 'receipt', 700, 0, 'receipt')
      }
    })
    const done = new Set(included.map((x) => x.tx.id))
    s.value.mempool = s.value.mempool.filter((t) => !done.has(t.id))

    const prev = s.value.blocks.at(-1).hash
    const block = {
      height: blockNo, time: new Date().toISOString(), proposer: proposer.i, root, txs: txList.map((t) => t.id), txList, eventIds,
      count: eventIds.length, prev, n: nVal.value, bytes: included.reduce((a, x) => a + x.tx.bytes, 0), link: included[0]?.tx.link ?? 'none', cost: included.reduce((a, x) => a + x.tx.cost, 0)
    }
    block.hash = blockHash(block)
    // Commit seals: every live validator signs the block hash with its own key (QBFT needs ceil(2n/3)).
    block.seals = live.map((v) => ({ v: v.i, sig: sign(block.hash, v.rogue ? vkey('rogue:' + v.name).priv : vkey(v.name).priv) }))
    s.value.blocks.push(block)
    backup.set(block.height, JSON.parse(JSON.stringify(block))) // what the honest peers hold
    if (block.seals.some((q) => !verify(q.sig, block.hash, s.value.validators[q.v].pub))) noticeRogue(block)
    for (const x of included) say('log.txvalid', { node: x.tx.node, nonce: x.tx.nonce, n: x.ok.length, total: x.tx.eventIds.length }, x.ok.length === x.tx.eventIds.length ? 'info' : 'warn')
    if (eventIds.length) say('log.block', { h: blockNo, val: proposer.i, n: eventIds.length, seals: block.seals.length, root: root.slice(0, 10) + '…' }, 'ok')
  }

  function blockValid(b) {
    if (blockHash(b) !== b.hash) return false
    if (b.height === 0) return true
    const i = s.value.blocks.findIndex((x) => x.height === b.height)
    if (b.prev !== s.value.blocks[i - 1]?.hash) return false
    const good = b.seals.filter((x) => verify(x.sig, b.hash, s.value.validators[x.v]?.pub)).length
    return good >= quorumOf(b.n)
  }

  // ---- Live transport: the vehicle gateway streams signed GPS/temperature readings ----
  function startTrip(lotId) {
    const carrier = ownerOf(lotId)
    if (rt.value.trips[lotId] || !GW_OF[carrier] || !s.value.owners[lotId]) return false
    rt.value.trips[lotId] = { carrier, i: 0, readings: [], pending: [], anchored: 0, last: Date.now(), done: false, batches: 0, relay: false, alerts: [] }
    say('log.tripstart', { lot: lotId })
    return true
  }
  // Simulated cooling failure on the vehicle: readings run hot until it is switched off.
  function setHeat(lotId, on) {
    const tr = rt.value.trips[lotId]
    if (tr) tr.heat = on
  }
  function setRelay(lotId, on) {
    const tr = rt.value.trips[lotId]
    if (!tr || tr.relay === on) return
    tr.relay = on
    say(on ? 'log.relayOn' : 'log.relayOff', { lot: lotId }, on ? 'ok' : 'warn')
  }
  function tripTick(lotId, tr, now) {
    if (now - tr.last < 1000) return
    tr.last = now
    if (tr.i < TRIP_STEPS && !tr.done) {
      tr.i++
      const f = tr.i / TRIP_STEPS
      const pos = along(ROUTES[ROUTE_OF_CARRIER[tr.carrier]], f)
      const cov = COVERAGE(tr.i)
      const r = {
        i: tr.i, lat: pos.lat, lng: pos.lng, tempC: +(28.5 + Math.sin(tr.i / 3) * 1.4 + (tr.heat ? 8 : 0)).toFixed(1), cov,
        // the driver's phone can carry the data through a cellular gap (Bluetooth from the gateway, then the phone's own connection)
        via: cov ? 'cellular' : tr.relay ? 'phone' : 'none',
        humidity: Math.round(62 + Math.sin(tr.i / 4) * 8), battery: Math.max(8, Math.round(96 - tr.i * 0.45)), shockG: +(0.05 + Math.abs(Math.sin(tr.i * 1.7)) * 0.25).toFixed(2)
      }
      r.sig = sign(hash(canonical({ lotId, i: r.i, lat: r.lat, lng: r.lng, tempC: r.tempC })), KEYS[GW_OF[tr.carrier]].priv).slice(0, 16)
      tr.readings.push(r)
      tr.pending.push(r)
    }
    const covered = COVERAGE(tr.i) || tr.relay
    const finished = tr.i >= TRIP_STEPS
    if (tr.pending.length && covered && (tr.pending.length >= 5 || finished)) {
      const rs = tr.pending.splice(0)
      const temps = rs.map((x) => x.tempC)
      const e = make('TELEMETRY', lotId, GW_OF[tr.carrier], tr.carrier, 'Telemetry', {
        gateway: GW_OF[tr.carrier], fromReading: rs[0].i, toReading: rs.at(-1).i, count: rs.length,
        maxTempC: Math.max(...temps), avgTempC: +(temps.reduce((a, c) => a + c, 0) / temps.length).toFixed(2),
        readingsRoot: buildTree(rs.map((x) => hash(canonical(x)))).root, lastLat: rs.at(-1).lat, lastLng: rs.at(-1).lng
      }, false)
      syncEvents([e], 'transport')
      submit([e], 'cellular', true)
      tr.batches++
      say('log.telemetry', { lot: lotId, n: rs.length, from: rs[0].i, to: rs.at(-1).i }, 'info')
    }
    if (finished && !tr.pending.length) tr.done = true
    if (!covered && tr.i === 10) say('log.nocoverage', { lot: lotId }, 'warn')
  }

  // ---- The network clock: starts with the website and drives every automatic step ----
  let timer = null
  function tick() {
    const now = Date.now()
    const r = rt.value
    r.now = now
    r.packets = r.packets.filter((p) => now < p.t0 + p.dur + 400)
    const el = now - r.roundStart
    r.phase = !quorumOk.value ? 'idle' : el < BLOCK_MS * 0.25 ? 'propose' : el < BLOCK_MS * 0.5 ? 'prepare' : el < BLOCK_MS * 0.75 ? 'commit' : 'seal'
    if (el >= BLOCK_MS) { r.round++; r.roundStart = now; produceBlock() }
    if (r.auto) {
      const aged = (t0, ms) => now - t0 >= ms
      if (r.range) {
        const ready = byStatus('PHONE').filter((e) => aged(e.t0, 700))
        if (ready.length) syncEvents(ready)
      }
      // Each node gathers records for a short window, then sends them as one relay transaction (bigger batches, fewer fees).
      const hubs = byStatus('HUB')
      const ripe = new Set(hubs.filter((e) => aged(e.hubAt ?? 0, BATCH_MS)).map((e) => e.node))
      const due = hubs.filter((e) => ripe.has(e.node))
      if (due.length) submit(due, null)
    }
    for (const [lotId, tr] of Object.entries(r.trips)) tripTick(lotId, tr, now)
    headsTick(now)
    feedTick(now)
    healTick(now)
    autopilotTick(now)
    chaosTick(now)
  }



  // ---- Autopilot: the whole supply chain runs by itself, as if the network works well ----
  const AUTO_MS = 1200
  const settled = (id) => (lots.value[id] || []).every((e) => e.status === 'ANCHORED')
  const finished = (id) => ACTORS[ownerOf(id)]?.role === 'Port' && settled(id)
  const broken = (id) => (lots.value[id] || []).some((e) => e.status === 'REJECTED')
  function spawnLot() {
    const [farmer, coop] = pick(FARMERS)
    const lot = registerPlot(coop, farmer)
    if (Math.random() < 0.85) inspect(lot)
    harvest(lot, rnd(300, 2400))
    rt.value.apLots.push(lot)
    rt.value.apStats.lots++
  }
  function advance(id) {
    const owner = ownerOf(id)
    const role = ACTORS[owner]?.role
    if (role === 'Processor') { if (!attestOf(id)) attest(id); else handover(id) }
    else if (role === 'Warehouse') { const o = offerHandover(id, pick(CARRIERS_OF[owner])); if (o) acceptOffer(o.id) }
    else if (role === 'Carrier') {
      const tr = rt.value.trips[id]
      if (!tr) startTrip(id)
      else if (tr.done && !tr.pending.length) handover(id)
    } else if (role === 'Farmer' || role === 'Collector') handover(id)
  }
  // A record in a node database is edited after it was anchored. The hash on the chain exposes it; peers restore the original.
  function tamperRecord(id) {
    const e = (lots.value[id] || []).find((x) => x.status === 'ANCHORED' && !x._orig && ['HARVEST', 'HANDOVER'].includes(x.type))
    if (!e) return
    e._orig = JSON.parse(JSON.stringify(e.data))
    tamper(e.id)
    addHeal('record', e.id, { lot: id, height: e.block })
    rt.value.apStats.tampers++
  }
  // A forged record: the signature does not match the sender. The nearest node refuses it before it reaches the chain.
  function forge() {
    const [farmer, coop] = pick(FARMERS)
    const lot = registerPlot(coop, farmer)
    const e = lots.value[lot][0]
    e.sigFrom = sign(e.id, KEYS['BUYER-08'].priv)
    e.attack = true
    rt.value.apStats.attacks++
    say('log.attack', { lot, coop }, 'bad')
  }
  function autopilotTick(now) {
    const r = rt.value
    if (!r.autopilot || now - r.apAt < AUTO_MS || !quorumOk.value) return
    r.apAt = now
    const live = r.apLots.filter((id) => !finished(id) && !broken(id))
    if (live.length < 14 && Math.random() < 0.4) spawnLot()
    const ready = live.filter(settled).sort(() => Math.random() - 0.5).slice(0, 3)
    for (const id of ready) advance(id)
    const act = live.filter(settled)
    if (act.length && Math.random() < 0.25) { const id = pick(act); if (ACTORS[ownerOf(id)]?.role === 'Farmer' && Math.random() < 0.6) inspect(id); else reportIssue(id) }
    if (Math.random() < 0.1) { const done = r.apLots.filter((id) => settled(id) && !broken(id)); if (done.length) tamperRecord(pick(done)) }
    if (Math.random() < 0.06) forge()
  }

  // ---- Mock devices: what phones, sensors and gateways send to their nearest node ----
  const FEED_KINDS = [
    { k: 'tree', node: 'village', actor: 'FARMER-77' }, { k: 'tree', node: 'village2', actor: 'FARMER-31' }, { k: 'tree', node: 'village3', actor: 'FARMER-52' },
    { k: 'harvest', node: 'village', actor: 'FARMER-77' }, { k: 'harvest', node: 'village2', actor: 'FARMER-31' }, { k: 'harvest', node: 'village3', actor: 'FARMER-52' },
    { k: 'weigh', node: 'partnerA', actor: 'COLL-14' }, { k: 'dry', node: 'partnerA', actor: 'MILL-03' }, { k: 'lab', node: 'lab', actor: 'LAB-02' }, { k: 'lab', node: 'lab2', actor: 'LAB-02' },
    { k: 'store', node: 'partnerC', actor: 'WH-09' }, { k: 'truck', node: 'transport', actor: 'GW-21' }, { k: 'truck', node: 'transport', actor: 'GW-21' }, { k: 'port', node: 'partnerB', actor: 'PORT-01' }
  ]
  let feedSeq = 0
  const rnd = (a, b, d = 0) => +(a + Math.random() * (b - a)).toFixed(d)
  const pick = (a) => a[Math.floor(Math.random() * a.length)]
  function feedData(k) {
    if (k === 'tree') return { palm: 'PLM-' + rnd(100, 999), nutsOnTree: rnd(25, 70), leafHealth: pick(['good', 'good', 'good', 'fair', 'yellowing']), pest: pick(['none', 'none', 'none', 'rhinoceros beetle', 'leaf miner']), heightM: rnd(9, 22, 1) }
    if (k === 'harvest') return { nuts: rnd(180, 900), kg: rnd(110, 540), matureShare: rnd(82, 98) + '%', gps: [rnd(1.2, 1.55, 4), rnd(124.7, 125.2, 4)] }
    if (k === 'weigh') return { sacks: rnd(8, 40), kg: rnd(400, 2400), scale: 'BLE-SC-' + rnd(1, 9), tareKg: rnd(1, 3, 1) }
    if (k === 'dry') return { batch: 'DRY-' + rnd(100, 999), moisturePct: rnd(5.5, 9.5, 1), smokeDry: pick(['no', 'no', 'yes']), tempC: rnd(55, 70) }
    if (k === 'lab') return { sample: 'S-' + rnd(1000, 9999), moisturePct: rnd(5, 8, 1), aflatoxinPpb: rnd(0, 6, 1), ffaPct: rnd(0.4, 1.4, 2), result: pick(['pass', 'pass', 'pass', 'pass', 'retest']) }
    if (k === 'store') return { bay: 'B-' + rnd(1, 12), humidityPct: rnd(55, 74), tempC: rnd(26, 31, 1), pestTrap: pick(['clear', 'clear', 'clear', '1 weevil']) }
    if (k === 'truck') return { plate: 'DB ' + rnd(1000, 9999) + ' XX', lat: rnd(1.2, 1.5, 4), lng: rnd(124.8, 125.2, 4), tempC: rnd(27, 32, 1), speedKmh: rnd(0, 70), doorSeal: pick(['closed', 'closed', 'closed', 'closed', 'opened 2 min']) }
    return { container: 'MSKU-' + rnd(100000, 999999), sealNo: 'SL-' + rnd(10000, 99999), gate: pick(['in', 'in', 'out']), weighBridgeKg: rnd(18000, 24000) }
  }
  // A reading is signed by the device key and hashed. The node keeps it; only a digest would go on the chain with the next batch.
  function feedTick(now) {
    const r = rt.value
    if (now - r.feedAt < 900) return
    r.feedAt = now
    const def = pick(FEED_KINDS)
    if (!isUp(def.node)) return
    const data = feedData(def.k)
    const rec = { n: ++feedSeq, t: new Date().toLocaleTimeString(), kind: def.k, node: def.node, actor: def.actor, data, ts: Date.now() }
    rec.hash = hash(canonical(data))
    rec.sig = sign(rec.hash, KEYS[def.actor].priv).slice(0, 20)
    r.feed.unshift(rec)
    if (r.feed.length > 120) r.feed.length = 120
    r.feedN[def.node] = (r.feedN[def.node] ?? 0) + 1
    r.feedTotal++
  }

  // Chaos mode: every few seconds something breaks (a node goes dark, a node or validator is tampered, a block is forged).
  // Only one validator at a time, so quorum survives and the network can heal.
  function chaosTick(now) {
    const r = rt.value
    for (const [id, until] of Object.entries(r.chaosDown ?? {})) if (now >= until) { delete r.chaosDown[id]; if (s.value.nodeDown[id]) toggleNode(id) }
    if (!r.chaos || now - r.chaosAt < 20000) return
    r.chaosAt = now
    r.chaosN++
    const roll = Math.random()
    const nodeId = pick(NODE_DEFS).id
    if (roll < 0.3 && isUp(nodeId)) { r.chaosDown ??= {}; r.chaosDown[nodeId] = now + 7000; toggleNode(nodeId) }
    else if (roll < 0.6) tamperNode(nodeId)
    else if (roll < 0.8 && liveCount.value === nVal.value && !s.value.validators.some((v) => v.rogue)) tamperValidator(Math.floor(Math.random() * nVal.value))
    else if (height.value > 0) tamperBlock(height.value)
  }

  // ---- Self-healing: tamper with a node, a validator or a block and watch the network detect and repair it ----
  // stage: tampered -> detected (peers disagree / a seal fails) -> healed
  const HEAL_DETECT = 1800, HEAL_FIX = 3200
  let healSeq = 0
  function addHeal(kind, ref, extra = {}) {
    const h = { id: ++healSeq, kind, ref, stage: 'tampered', t0: Date.now(), ...extra }
    rt.value.heal.unshift(h)
    if (rt.value.heal.length > 8) rt.value.heal.length = 8
    return h
  }
  const activeHeal = (kind, ref) => rt.value.heal.find((h) => h.kind === kind && h.ref === ref && h.stage !== 'healed')
  function tamperNode(id) {
    if (activeHeal('node', id) || !NODES[id]) return
    const top = s.value.blocks.at(-1).height
    rt.value.bad[id] = true
    addHeal('node', id, { height: top, forged: hash('forged-copy:' + id + top) })
    say('log.tampernode', { node: id, h: top }, 'bad')
  }
  function tamperValidator(i) {
    const v = s.value.validators[i]
    if (!v || v.rogue || activeHeal('validator', i)) return
    v.rogue = true
    addHeal('validator', i, { name: v.name })
    say('log.tamperval', { val: i + 1, name: v.name }, 'bad')
  }
  function noticeRogue(block) {
    for (const q of block.seals) {
      if (!s.value.validators[q.v]?.rogue) continue
      const h = activeHeal('validator', q.v)
      if (h && h.stage === 'tampered') { h.stage = 'detected'; h.tDetect = Date.now(); say('log.detect', { what: 'V' + (q.v + 1), h: block.height }, 'warn') }
    }
  }
  function healTick(now) {
    for (const h of rt.value.heal) {
      if (h.stage === 'tampered' && now - h.t0 >= HEAL_DETECT && h.kind !== 'validator') {
        h.stage = 'detected'; h.tDetect = now
        say('log.detect', { what: h.kind === 'block' ? '#' + h.ref : h.kind === 'record' ? h.lot : h.ref, h: h.height ?? h.ref }, 'warn')
      }
      if (h.stage === 'detected' && now - h.tDetect >= HEAL_FIX) {
        h.stage = 'healed'; h.tHeal = now
        if (h.kind === 'node') delete rt.value.bad[h.ref]
        else if (h.kind === 'validator') { const v = s.value.validators[h.ref]; if (v) v.rogue = false }
        else if (h.kind === 'record') { const e = s.value.events.find((z) => z.id === h.ref); if (e?._orig) { e.data = e._orig; delete e._orig } }
        else if (h.kind === 'block') {
          const i = s.value.blocks.findIndex((b) => b.height === h.ref)
          const good = backup.get(h.ref)
          if (i >= 0 && good) s.value.blocks[i] = JSON.parse(JSON.stringify(good))
        }
        say('log.healed', { what: h.kind === 'validator' ? 'V' + (h.ref + 1) : h.kind === 'block' ? '#' + h.ref : h.kind === 'record' ? h.lot : h.ref, secs: ((now - h.t0) / 1000).toFixed(1) }, 'ok')
      }
    }
  }

  // Every node follows the chain head after its own delay; a node that is down or cut off falls behind and catches up later.
  function headDelay(id) {
    const d = NODE_DEFS.find((x) => x.id === id)
    if (!d) return 0
    if (d.tier === 2) return 300
    if (d.tier === 3) return 600
    const lk = effectiveLink(id)
    return lk === 'none' ? Infinity : LATENCY[lk]
  }
  function headsTick(now) {
    const h = rt.value.heads
    const top = s.value.blocks.at(-1).height
    for (const d of NODE_DEFS) {
      const cur = h[d.id] ?? top
      const nb = s.value.blocks[cur + 1]
      h[d.id] = nb && isUp(d.id) && now - Date.parse(nb.time) >= headDelay(d.id) ? cur + 1 : Math.min(cur, top)
    }
    s.value.validators.forEach((v, i) => {
      const cur = h['v' + i] ?? top
      const nb = s.value.blocks[cur + 1]
      h['v' + i] = nb && v.up && !v.rogue ? cur + 1 : Math.min(cur, top)
    })
  }
  function toggleNode(id) {
    s.value.nodeDown[id] = !s.value.nodeDown[id]
    say(s.value.nodeDown[id] ? 'log.nodedown' : 'log.nodeup', { node: id }, s.value.nodeDown[id] ? 'warn' : 'ok')
  }
  // Three villages at once: one lot per cooperative, harvested and handed to the collector in parallel.
  function runMultiVillage() {
    if (s.value.link === 'none') setLink('fibre')
    for (const [coop, kg] of [['COOP-05', 1850], ['COOP-11', 1320], ['COOP-08', 640]]) {
      const lot = registerPlot(coop)
      harvest(lot, kg)
      handover(lot)
    }
  }
  // The chain only runs while the program runs. Stop freezes it (no new blocks); restart begins again at genesis.
  function resume() {
    if (timer) return
    rt.value.running = true
    rt.value.roundStart = Date.now()
    timer = setInterval(tick, 100)
    say('log.chainstart', { h: height.value }, 'ok')
  }
  function stop() {
    if (!timer) return
    clearInterval(timer)
    timer = null
    rt.value.running = false
    rt.value.packets = []
    say('log.chainstop', { h: height.value }, 'warn')
  }
  function start() {
    if (timer) return
    s.value = fresh()
    backup.clear()
    Object.assign(rt.value, { trips: {}, packets: [], heal: [], bad: {}, feed: [], feedN: {}, feedTotal: 0, heads: {}, round: 0, stalled: false, started: Date.now(), apLots: [], apAt: Date.now() + 1500, chaosAt: Date.now() + 15000, apStats: { lots: 0, inspections: 0, issues: 0, tampers: 0, attacks: 0 } })
    s.value.link = 'cellular'
    for (const d of NODE_DEFS) rt.value.heads[d.id] = 0
    s.value.validators.forEach((_, i) => { rt.value.heads['v' + i] = 0 })
    backup.set(0, JSON.parse(JSON.stringify(s.value.blocks[0])))
    resume()
  }
  function restart() { stop(); start() }

  function setLink(l) {
    s.value.link = l
    say(l === 'none' ? 'log.linkdown' : 'log.linkup', { link: l }, l === 'none' ? 'warn' : 'ok')
  }
  function toggleValidator(i) {
    const v = s.value.validators[i]
    v.up = !v.up
    say(v.up ? 'log.valup' : 'log.valdown', { val: i, name: v.name }, v.up ? 'ok' : 'warn')
  }
  // Governance contract: existing validators vote; passes with the current quorum.
  function admitValidator() {
    const name = CANDIDATES.find((c) => !s.value.validators.some((v) => v.name === c))
    if (!name || nVal.value >= 11) return false
    const yes = liveCount.value
    if (yes < quorum.value) { say('log.votefail', { name, yes, q: quorum.value }, 'bad'); return false }
    s.value.validators.push(mkValidator({ name, founder: false }))
    say('log.voteok', { name, yes, q: quorum.value, n: nVal.value }, 'ok')
    return true
  }
  // Demo: someone edits the off-chain record in a node database. The signed hash and the on-chain hash expose it.
  function tamper(id) {
    const e = s.value.events.find((x) => x.id === id)
    const key = e && Object.keys(e.data).find((k) => typeof e.data[k] === 'number')
    if (!key) return
    e.data[key] = Math.round(e.data[key] * 1.4 * 10) / 10
    say('log.tamper', { lot: e.lotId, step: e.step, field: key, value: e.data[key] }, 'bad')
  }
  function tamperBlock(h) {
    const b = s.value.blocks.find((x) => x.height === h)
    if (!b || h === 0) return
    if (activeHeal('block', h)) return
    b.root = hash('forged-root')
    addHeal('block', h)
    say('log.tamperblock', { h }, 'bad')
  }
  // Paladin (Pente privacy group): private B2B terms. The members endorse the private state transition with their own
  // keys; the base ledger (Besu) records only the group id and a commitment to the new state. Terms stay on the members' nodes.
  // The mill, lab and buyer that belong to a lot's region (the private-state functions below used fixed Sulawesi parties).
  function partiesOf(lotId) {
    const evs = lots.value[lotId] || []
    const mill = evs.find((e) => e.step === 'Process')?.to ?? (regionOfActor(evs[0]?.to) === 'riau' ? 'MILL-07' : 'MILL-03')
    return { mill, lab: MILL_LAB[mill], buyer: regionOfActor(mill) === 'riau' ? 'BUYER-12' : 'BUYER-08', port: regionOfActor(mill) === 'riau' ? 'Kuala Enok' : 'Bitung' }
  }
  function shareTerms(lotId) {
    if (s.value.priv.some((p) => p.lotId === lotId)) return
    const P = partiesOf(lotId)
    const members = [P.mill, P.buyer]
    const terms = { seller: P.mill, buyer: P.buyer, priceUSDperTon: 1180, incoterm: 'FOB ' + P.port }
    const salt = hash('salt-' + lotId + s.value.priv.length).slice(0, 16)
    const groupId = hash('pente:' + members.join('|')).slice(0, 16)
    const commitment = hash(canonical(terms) + salt)
    const endorsements = members.map((m) => ({ by: m, sig: sign(hash(groupId + commitment), KEYS[m].priv) }))
    s.value.priv.push({ lotId, group: members, terms, salt, groupId, domain: 'Pente', marker: commitment, endorsements })
    s.value.markers.push({ domain: 'Pente', lotId, marker: commitment, members: members.length, groupId })
    say('log.paladin', { lot: lotId })
  }
  // Paladin Noto: a notarised token that says "this lot is certified". The holder and the notary (lab) both sign every
  // move; Besu sees only a commitment. Only the parties to a move can read it.
  function mintNoto(lotId) {
    if (!attestOf(lotId) || s.value.noto.some((n) => n.lotId === lotId)) return null
    const salt = hash('noto-salt-' + lotId).slice(0, 16)
    const P = partiesOf(lotId)
    const holder = P.mill, notary = P.lab
    const commit = hash(canonical({ lotId, holder, salt }))
    const sigs = [holder, notary].map((by) => ({ by, sig: sign(commit, KEYS[by].priv) }))
    s.value.noto.push({ lotId, notary, holder, salt, commit, history: [{ from: null, to: holder, commit, sigs }] })
    s.value.markers.push({ domain: 'Noto', lotId, marker: commit, members: 2 })
    say('log.noto', { lot: lotId })
    return commit
  }
  function transferNoto(lotId, to = partiesOf(lotId).buyer) {
    const t = s.value.noto.find((n) => n.lotId === lotId)
    if (!t || t.holder === to) return null
    const salt = hash('noto-salt-' + lotId + to).slice(0, 16)
    const commit = hash(canonical({ lotId, holder: to, salt }))
    const sigs = [t.holder, t.notary, to].map((by) => ({ by, sig: sign(commit, KEYS[by].priv) }))
    t.history.push({ from: t.holder, to, commit, sigs })
    t.holder = to; t.salt = salt; t.commit = commit
    s.value.markers.push({ domain: 'Noto', lotId, marker: commit, members: 3 })
    say('log.notoMove', { lot: lotId, to })
    return commit
  }
  // Paladin Zeto: a private payment to the farmer. Besu stores a commitment, a nullifier (so it cannot be spent twice)
  // and a proof hash; the amount is known only to payer and payee. The proof here is simulated; the hashes are real.
  function payFarmer(lotId) {
    if (s.value.zeto.some((z) => z.lotId === lotId)) return null
    const evs = lots.value[lotId]
    const farmer = evs?.[0]?.to
    if (!farmer) return null
    const kg = evs.find((e) => e.type === 'HARVEST')?.kg ?? 0
    const amount = Math.round(kg * 7100)
    const salt = hash('zeto-salt-' + lotId).slice(0, 16)
    const commit = hash(canonical({ to: farmer, amount, salt }))
    const nullifier = hash('nullifier:' + lotId + salt).slice(0, 24)
    const proof = hash('proof:' + commit + nullifier).slice(0, 24)
    s.value.zeto.push({ lotId, from: partiesOf(lotId).mill, to: farmer, amount, salt, commit, nullifier, proof, sig: sign(commit, KEYS[partiesOf(lotId).mill].priv) })
    s.value.markers.push({ domain: 'Zeto', lotId, marker: commit, nullifier, proof, members: 2 })
    say('log.zeto', { lot: lotId, farmer })
    return commit
  }
  function reset() {
    s.value = fresh()
    backup.clear()
    backup.set(0, JSON.parse(JSON.stringify(s.value.blocks[0])))
    Object.assign(rt.value, { trips: {}, packets: [], heal: [], bad: {}, apLots: [], roundStart: Date.now() })
    for (const k of Object.keys(rt.value.heads)) rt.value.heads[k] = 0
    say('log.reset')
  }

  // Offline check: signatures, hashes, custody continuity, on-chain data hash, Merkle proof and block seals.
  function verifyLot(lotId) {
    const evs = lots.value[lotId]
    if (!evs?.length) return null
    let owner = null
    let prevId = null
    const rows = evs.map((e) => {
      const hashOk = eventId(e) === e.id
      const dataOk = dataHashOf(e.data) === e.dataHash
      const sigFromOk = verify(e.sigFrom, e.id, PUBKEYS[e.from])
      const sigToOk = e.type === 'HANDOVER' ? verify(e.sigTo, e.id, PUBKEYS[e.to]) : true
      let linkOk
      if (e.type === 'TELEMETRY') linkOk = evs.some((x) => x.id === e.prev) && owner === e.to
      else {
        linkOk = prevId === null ? e.type === 'PLOT' : e.prev === prevId && (SIDE.has(e.type) || e.from === owner)
        if (!SIDE.has(e.type)) owner = e.to
        prevId = e.id
      }
      const rec = s.value.records[e.id]
      const block = e.block != null ? s.value.blocks.find((b) => b.height === e.block) : null
      const anchored = !!block && !!rec && e.status === 'ANCHORED'
      return {
        e, hashOk, dataOk, sigFromOk, sigToOk, linkOk, anchored, block, rec,
        onchainOk: anchored ? rec.dataHash === dataHashOf(e.data) : null,
        proofOk: anchored ? verifyProof(e.id, e.proof, block.root) : null,
        blockOk: anchored ? blockValid(block) : null
      }
    })
    const flags = ['hashOk', 'dataOk', 'sigFromOk', 'sigToOk', 'linkOk']
    const bad = rows.some((r) => flags.some((f) => !r[f]) || r.onchainOk === false || r.proofOk === false || r.blockOk === false || r.e.status === 'REJECTED')
    const pending = rows.some((r) => !r.anchored)
    return { lotId, rows, status: bad ? 'ALERT' : pending ? 'PENDING' : 'VERIFIED' }
  }

  const summary = computed(() => ({
    phone: byStatus('PHONE').length,
    hub: byStatus('HUB').length,
    mempool: byStatus('MEMPOOL').length,
    anchored: byStatus('ANCHORED').length,
    rejected: byStatus('REJECTED').length
  }))

  return {
    s, rt, lots, lotIds, summary, quorum, quorumOk, nVal, liveCount, height, ownerOf, lastEvent, attestOf,
    registerPlot, harvest, handover, inspect, reportIssue, toggleNode, runMultiVillage, mintNoto, transferNoto, payFarmer, isUp, effectiveLink, relayOf, offerHandover, acceptOffer, declineOffer, attest, syncHub, syncEvents, sendBatch, setLink,
    toggleValidator, admitValidator, partiesOf, setRelay, setHeat, tamper, tamperBlock, shareTerms, startTrip, start, stop, resume, restart, tamperNode, tamperValidator, reset, verifyLot, blockValid, say
  }
})
