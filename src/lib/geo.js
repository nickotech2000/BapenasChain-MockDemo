// Places and routes for the two demo regions. All coordinates are illustrative (not surveyed) and every route is simulated.

export const REGION_LIST = ['sulut', 'riau']
export const REGION_VIEW = {
  sulut: { center: [1.6, 125.0], zoom: 8 },
  riau: { center: [-0.3, 103.2], zoom: 10 }
}

// Where each network node sits (for the supply map).
export const NODE_LATLNG = {
  village: [1.33, 124.84], village2: [1.12, 124.62], village3: [3.95, 126.8], transport: [1.49, 124.9],
  lab: [1.47, 124.84], lab2: [1.44, 125.19], partnerA: [1.3, 124.9], partnerB: [1.44, 125.14], partnerC: [1.55, 124.78],
  village4: [-0.42, 103.01]
}

// Carrier routes, warehouse to port. Each stop has a name and an optional event that happens there.
// mode: truck | barge. `kmh` is the cruising speed used by the playback and the ETA.
export const ROUTES = {
  sulut: {
    id: 'sulut', name: 'Bitung road', mode: 'truck', kmh: 48,
    pts: [
      { n: 'Gudang Bitung', lat: 1.45, lng: 124.9 },
      { n: 'Kema', lat: 1.4, lng: 124.99, note: 'cellular gap' },
      { n: 'Likupang junction', lat: 1.42, lng: 125.06 },
      { n: 'Bitung toll gate', lat: 1.43, lng: 125.13 },
      { n: 'Pelabuhan Bitung', lat: 1.44, lng: 125.19 }
    ]
  },
  riau: {
    id: 'riau', name: 'Sungai Indragiri', mode: 'barge', kmh: 14,
    pts: [
      { n: 'Gudang Tembilahan', lat: -0.32, lng: 103.16 },
      { n: 'Sungai Luar', lat: -0.3, lng: 103.23, note: 'cellular gap' },
      { n: 'Concong', lat: -0.26, lng: 103.31 },
      { n: 'Muara Indragiri', lat: -0.21, lng: 103.38 },
      { n: 'Pelabuhan Kuala Enok', lat: -0.17, lng: 103.43 }
    ]
  }
}
export const ROUTE_OF_CARRIER = { 'CARR-21': 'sulut', 'CARR-22': 'sulut', 'CARR-33': 'sulut', 'CARR-41': 'riau' }

export const hav = (a, b) => {
  const R = 6371, d = Math.PI / 180
  const dLat = (b.lat - a.lat) * d, dLng = (b.lng - a.lng) * d
  const x = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * d) * Math.cos(b.lat * d) * Math.sin(dLng / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(x))
}

// Cumulative distance (km) along a route, and the position/leg at a fraction f of the whole way.
export function routeInfo(route) {
  const cum = [0]
  for (let i = 1; i < route.pts.length; i++) cum.push(cum[i - 1] + hav(route.pts[i - 1], route.pts[i]))
  return { cum, km: cum.at(-1) }
}
export function along(route, f) {
  const { cum, km } = routeInfo(route)
  const d = Math.max(0, Math.min(1, f)) * km
  let i = 1
  while (i < cum.length - 1 && cum[i] < d) i++
  const a = route.pts[i - 1], b = route.pts[i]
  const u = cum[i] === cum[i - 1] ? 0 : (d - cum[i - 1]) / (cum[i] - cum[i - 1])
  return {
    lat: +(a.lat + (b.lat - a.lat) * u).toFixed(5), lng: +(a.lng + (b.lng - a.lng) * u).toFixed(5),
    leg: i - 1, next: b.n, prev: a.n, km: +d.toFixed(1), totalKm: +km.toFixed(1),
    heading: Math.round((Math.atan2(b.lng - a.lng, b.lat - a.lat) * 180) / Math.PI + 360) % 360
  }
}

// Deterministic pseudo-random number in [0,1) from a string, so simulated imagery and events are stable per plot or lot.
export function seeded(str, n = 0) {
  let h = 2166136261 ^ n
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) }
  h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13
  return ((h >>> 0) % 100000) / 100000
}

// Simulated vegetation index (NDVI-like, 0..1) for a grid around a point. Not real satellite analytics.
export function ndviGrid(lat, lng, seed, n = 8, step = 0.0006) {
  const cells = []
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      const base = 0.62 + 0.18 * Math.sin((r + seeded(seed, 1) * 6) / 2) * Math.cos((c + seeded(seed, 2) * 6) / 2)
      const v = Math.max(0.15, Math.min(0.95, base + (seeded(seed, r * 31 + c) - 0.5) * 0.25))
      cells.push({ v: +v.toFixed(2), b: [[lat + (r - n / 2) * step, lng + (c - n / 2) * step], [lat + (r - n / 2 + 1) * step, lng + (c - n / 2 + 1) * step]] })
    }
  }
  return cells
}
export const ndviColor = (v) => (v < 0.35 ? '#c8102e' : v < 0.5 ? '#e6a100' : v < 0.65 ? '#b5c935' : '#1a8a4a')

export const TILES = {
  street: { url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png', attr: '© OpenStreetMap' },
  satellite: { url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', attr: 'Tiles © Esri, Maxar, Earthstar Geographics' }
}

// Same as `along`, for any list of {lat,lng} points (the whole farm-to-port path of one lot).
export function alongPts(pts, f) {
  const cum = [0]
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + hav(pts[i - 1], pts[i]))
  const km = cum.at(-1) || 0.0001
  const d = Math.max(0, Math.min(1, f)) * km
  let i = 1
  while (i < cum.length - 1 && cum[i] < d) i++
  const a = pts[i - 1], b = pts[i]
  const u = cum[i] === cum[i - 1] ? 0 : (d - cum[i - 1]) / (cum[i] - cum[i - 1])
  return { lat: a.lat + (b.lat - a.lat) * u, lng: a.lng + (b.lng - a.lng) * u, leg: i - 1, km: d, totalKm: km, cum }
}
