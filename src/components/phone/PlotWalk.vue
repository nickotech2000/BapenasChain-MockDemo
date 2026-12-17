<script setup>
import { ref, computed, onMounted, onBeforeUnmount, watch } from 'vue'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { TILES } from '../../lib/geo'
import { gps, buzz } from '../../lib/ui'
import { t } from '../../lib/i18n'

// Walk the boundary of a plot: each tap stores the phone's GPS fix (or, with no GPS, a point near the start).
const props = defineProps({ lat: { type: Number, required: true }, lng: { type: Number, required: true } })
const emit = defineEmits(['use'])
const el = ref(null)
const pts = ref([])
let map = null, layer = null, centre = { lat: props.lat, lng: props.lng }

// Area by the shoelace formula on a local flat projection (fine at plot scale).
const area = computed(() => {
  if (pts.value.length < 3) return 0
  const k = 111320, lat0 = centre.lat * (Math.PI / 180)
  const xy = pts.value.map((p) => [(p.lng - centre.lng) * k * Math.cos(lat0), (p.lat - centre.lat) * k])
  let a = 0
  for (let i = 0; i < xy.length; i++) { const [x1, y1] = xy[i], [x2, y2] = xy[(i + 1) % xy.length]; a += x1 * y2 - x2 * y1 }
  return +(Math.abs(a) / 2 / 10000).toFixed(2)
})
function draw() {
  layer.clearLayers()
  const ll = pts.value.map((p) => [p.lat, p.lng])
  if (ll.length >= 3) L.polygon(ll, { color: '#c8102e', weight: 2, fillOpacity: 0.25 }).addTo(layer)
  else if (ll.length === 2) L.polyline(ll, { color: '#c8102e' }).addTo(layer)
  for (const p of ll) L.circleMarker(p, { radius: 5, color: '#fff', weight: 2, fillColor: '#c8102e', fillOpacity: 1 }).addTo(layer)
}
async function add() {
  const fix = await gps()
  const n = pts.value.length
  // With a real fix use it; otherwise step around a small square so the demo works on a desktop.
  const p = fix ? { lat: fix.lat, lng: fix.lng } : { lat: centre.lat + [0, 0.0006, 0.0006, 0][n % 4] * 0.9 + n * 0.00001, lng: centre.lng + [0, 0, 0.0007, 0.0007][n % 4] }
  if (fix && !n) centre = { lat: fix.lat, lng: fix.lng }
  pts.value.push(p)
  buzz(10)
}
async function demo() {
  pts.value = []
  for (let i = 0; i < 4; i++) pts.value.push({ lat: centre.lat + [0, 0.0006, 0.0006, 0][i], lng: centre.lng + [0, 0, 0.0007, 0.0007][i] })
}
const clear = () => { pts.value = [] }
function use() {
  const g = pts.value
  emit('use', { gps: { lat: centre.lat, lng: centre.lng }, extra: { area_ha: area.value, boundary: 'gnss:' + g.map((p) => `${p.lat.toFixed(5)},${p.lng.toFixed(5)}`).join(';') } })
}
onMounted(() => {
  map = L.map(el.value).setView([centre.lat, centre.lng], 17)
  L.tileLayer(TILES.satellite.url, { maxZoom: 19, attribution: TILES.satellite.attr }).addTo(map)
  layer = L.layerGroup().addTo(map)
})
onBeforeUnmount(() => { map?.remove(); map = null })
watch(pts, () => { if (layer) { draw(); if (pts.value.length) map.fitBounds(pts.value.map((p) => [p.lat, p.lng]), { padding: [30, 30], maxZoom: 18 }) } }, { deep: true })
</script>

<template>
  <div class="col">
    <p class="small muted">{{ t('pt.walk.lead') }}</p>
    <div ref="el" class="leaflet-host" style="height:260px" role="application" :aria-label="t('pt.walk')"></div>
    <div class="row">
      <button class="primary" @click="add">📍 {{ t('pt.walk.add') }}</button>
      <button @click="demo">{{ t('pt.walk.demo') }}</button>
      <button @click="clear">{{ t('pt.walk.clear') }}</button>
    </div>
    <p class="small">{{ t('pt.walk.points', { n: pts.length }) }} · {{ t('pt.walk.area', { a: area }) }}</p>
    <button class="primary wide" :disabled="pts.length < 3" @click="use">{{ t('pt.walk.use') }}</button>
  </div>
</template>
