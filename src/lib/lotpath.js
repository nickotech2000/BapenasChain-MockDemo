import { ACTORS, NEXT_STEP, regionOfActor, TRIP_STEPS } from '../stores/chain'
import { ROUTES, alongPts, hav, seeded } from './geo'

// The whole planned path of one lot, farm to port, and how far along it the lot is now.
// Stage points come from the parties of the lot's region; the carrier leg follows the region's route waypoints.
export function lotPath(c, lotId) {
  const evs = c.lots[lotId]
  if (!evs?.length) return null
  const first = evs[0]
  const farmer = first.to
  const region = regionOfActor(farmer)
  const route = ROUTES[region]
  const chain = [farmer]
  for (let a = NEXT_STEP[farmer]; a && chain.length < 6; a = NEXT_STEP[a.to]) { if (ACTORS[a.to].role === 'Carrier') break; chain.push(a.to) }
  const stagePts = chain.map((id) => ({ id, lat: ACTORS[id].lat, lng: ACTORS[id].lng, n: id }))
  const planned = [...stagePts, ...route.pts.slice(1).map((p) => ({ ...p, id: null }))]
  const whIndex = stagePts.length - 1 // the warehouse: where the carrier leg starts
  const port = route.pts.at(-1)

  // Distance bookkeeping
  const cum = [0]
  for (let i = 1; i < planned.length; i++) cum.push(cum[i - 1] + hav(planned[i - 1], planned[i]))
  const total = cum.at(-1)
  const carrierKm = total - cum[whIndex]

  // Where is the lot now?
  const owner = c.ownerOf(lotId)
  const role = ACTORS[owner]?.role
  const trip = c.rt.trips[lotId]
  const tele = evs.filter((e) => e.type === 'TELEMETRY')
  let km, state
  if (role === 'Port') { km = total; state = 'arrived' }
  else if (trip || tele.length) {
    const i = trip ? trip.i : Math.max(...tele.map((e) => e.data.toReading))
    km = cum[whIndex] + carrierKm * Math.min(1, i / TRIP_STEPS)
    state = i >= TRIP_STEPS ? 'arrived' : 'transit'
  } else {
    const idx = chain.indexOf(owner)
    km = cum[idx >= 0 ? idx : whIndex]
    state = idx <= 0 ? 'farm' : 'moving'
  }
  const f = total ? km / total : 0

  // Events along the carrier leg, deterministic per lot: checkpoints, a cellular gap, one brief door opening.
  const events = []
  route.pts.forEach((p, i) => {
    const at = (cum[whIndex] + (routeKm(route, i))) / total
    if (i > 0 && i < route.pts.length - 1) events.push({ f: at, k: 'stop', text: 'trip.ev.stop', name: p.n })
    if (p.note) { events.push({ f: at, k: 'gap', text: 'trip.ev.gap', name: p.n }); events.push({ f: Math.min(1, at + 0.04), k: 'back', text: 'trip.ev.back', name: route.pts[i + 1]?.n || '' }) }
  })
  events.push({ f: (cum[whIndex] + carrierKm * (0.3 + seeded(lotId, 9) * 0.4)) / total, k: 'door', text: 'trip.ev.door', name: '' })
  events.sort((a, b) => a.f - b.f)

  return {
    region, route, planned, whIndex, total, carrierKm, f, state, owner, events,
    origin: { lat: ACTORS[farmer].lat, lng: ACTORS[farmer].lng, id: first.data?.plotId || lotId },
    port, at: (g) => alongPts(planned, g)
  }
}
function routeKm(route, i) {
  let d = 0
  for (let k = 1; k <= i; k++) d += hav(route.pts[k - 1], route.pts[k])
  return d
}
