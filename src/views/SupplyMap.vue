<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue'
import { useRoute } from 'vue-router'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { useChain, ACTORS, regionOfActor } from '../stores/chain'
import { TILES, ROUTES, NODE_LATLNG, REGION_VIEW, ndviGrid, ndviColor } from '../lib/geo'
import { t } from '../lib/i18n'

const c = useChain()
const route = useRoute()
const el = ref(null)
const lot = ref('')
const region = ref('sulut')
let map = null
let ctl = null
let routeLayer = null
const groups = {}
const markers = {}

const COLORS = { Coop: '#0f7b88', Farmer: '#1a8a4a', Collector: '#c27c0e', Processor: '#1d4177', Lab: '#7a3fb0', Warehouse: '#6a7488', Carrier: '#c8102e', Port: '#10264a', Buyer: '#10264a', Inspector: '#d06f00' }
const visible = Object.entries(ACTORS).filter(([, a]) => a.role !== 'Vehicle')
const lotsShown = computed(() => c.lotIds.filter((id) => !c.lots[id][0].attack))

function build() {
  for (const g of Object.values(groups)) g.clearLayers()
  for (const [id, a] of visible) {
    const m = L.circleMarker([a.lat, a.lng], { radius: 7, color: '#fff', weight: 2, fillColor: COLORS[a.role] || '#555', fillOpacity: 0.95 })
      .bindPopup(`<b>${t('actor.' + id)}</b><br>${t('role.' + a.role)} · ${id}`)
    m.addTo(groups.parties)
    markers[id] = m
  }
  for (const [id, ll] of Object.entries(NODE_LATLNG)) {
    L.marker(ll, { icon: L.divIcon({ className: 'node-pin', html: '<span>▲</span>', iconSize: [20, 20] }) }).bindPopup(`<b>${t('node.' + id)}</b>`).addTo(groups.nodes)
  }
  for (const r of Object.values(ROUTES)) L.polyline(r.pts.map((p) => [p.lat, p.lng]), { color: '#c8102e', weight: 3, dashArray: '8 6' }).bindTooltip(r.name).addTo(groups.routes)
  for (const id of lotsShown.value) {
    const first = c.lots[id][0]
    const pl = first.data?.plotId
    const a = ACTORS[first.to]
    L.circle([a.lat, a.lng], { radius: 120, color: '#1a8a4a', weight: 1, fillOpacity: 0.25 }).bindTooltip(`${id} · ${pl || ''}`).addTo(groups.plots)
  }
  // Simulated plant health around the first farmer of each region (illustrative, not satellite analytics).
  for (const f of ['FARMER-77', 'FARMER-81']) {
    for (const cell of ndviGrid(ACTORS[f].lat, ACTORS[f].lng, f, 8, 0.0012)) L.rectangle(cell.b, { stroke: false, fillColor: ndviColor(cell.v), fillOpacity: 0.55 }).bindTooltip('NDVI ' + cell.v).addTo(groups.ndvi)
  }
}
function drawRoute() {
  routeLayer?.remove()
  routeLayer = null
  if (!lot.value || !c.lots[lot.value]) return
  const pts = []
  for (const e of c.lots[lot.value]) {
    if (['TELEMETRY', 'INSPECT', 'ISSUE'].includes(e.type)) continue
    const p = [e.lat, e.lng]
    const prev = pts.at(-1)
    if (!prev || prev[0] !== p[0] || prev[1] !== p[1]) pts.push(p)
  }
  routeLayer = L.layerGroup().addTo(map)
  if (pts.length > 1) { L.polyline(pts, { color: '#1d4177', weight: 5 }).addTo(routeLayer); map.fitBounds(pts, { padding: [40, 40], maxZoom: 12 }) }
  else if (pts.length) map.setView(pts[0], 11)
}
function goRegion() { const v = REGION_VIEW[region.value]; map.setView(v.center, v.zoom) }

onMounted(() => {
  map = L.map(el.value).setView(REGION_VIEW.sulut.center, REGION_VIEW.sulut.zoom)
  const street = L.tileLayer(TILES.street.url, { maxZoom: 18, attribution: TILES.street.attr }).addTo(map)
  const sat = L.tileLayer(TILES.satellite.url, { maxZoom: 18, attribution: TILES.satellite.attr })
  for (const k of ['parties', 'nodes', 'routes', 'plots', 'ndvi']) groups[k] = L.layerGroup()
  groups.parties.addTo(map); groups.routes.addTo(map)
  ctl = L.control.layers({ [t('map.street')]: street, [t('map.satellite')]: sat },
    { [t('map.parties')]: groups.parties, [t('map.nodes')]: groups.nodes, [t('map.routes')]: groups.routes, [t('map.plots')]: groups.plots, [t('map.ndvi')]: groups.ndvi }).addTo(map)
  build()
  const a = route.query.actor
  if (a && markers[a]) { region.value = regionOfActor(a); map.setView(markers[a].getLatLng(), 11); markers[a].openPopup() }
})
onBeforeUnmount(() => { map?.remove(); map = null })
watch(lot, () => map && drawRoute())
watch(region, () => map && goRegion())
watch(() => lotsShown.value.length, () => map && build())
</script>

<template>
  <div class="card">
    <h2>{{ t('ui.map.title') }}</h2>
    <div class="row" style="margin-bottom:8px">
      <label for="mreg" class="small">{{ t('map.region') }}</label>
      <select id="mreg" v-model="region"><option value="sulut">{{ t('region.sulut') }}</option><option value="riau">{{ t('region.riau') }}</option></select>
      <label for="mlot" class="small">{{ t('ui.map.lot') }}</label>
      <select id="mlot" v-model="lot">
        <option value="">{{ t('ui.map.none') }}</option>
        <option v-for="id in lotsShown" :key="id" :value="id">{{ id }}</option>
      </select>
    </div>
    <div ref="el" class="leaflet-host" role="application" :aria-label="t('ui.map.title')"></div>
    <p class="small muted">{{ t('ui.map.offline') }}</p>
  </div>
</template>
