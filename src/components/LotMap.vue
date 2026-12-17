<script setup>
import { ref, onMounted, onBeforeUnmount, watch } from 'vue'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { TILES, ndviGrid, ndviColor } from '../lib/geo'
import { t } from '../lib/i18n'

// One map for a lot: planned path (dashed), path already travelled (solid), the current position, and the origin plot
// with an optional simulated plant-health layer. Street and satellite base maps need internet; the overlays do not.
const props = defineProps({
  planned: { type: Array, default: () => [] }, // [{lat,lng,n}]
  done: { type: Array, default: () => [] }, // [[lat,lng]]
  pos: { type: Object, default: null },
  origin: { type: Object, default: null }, // {lat,lng,id}
  satellite: { type: Boolean, default: false },
  height: { type: String, default: '380px' }
})
const el = ref(null)
let map = null, street = null, sat = null, layer = null, ctl = null, ndvi = null

function draw() {
  layer?.clearLayers()
  ndvi?.clearLayers()
  if (props.planned.length > 1) L.polyline(props.planned.map((p) => [p.lat, p.lng]), { color: '#6a7488', weight: 3, dashArray: '6 8' }).addTo(layer)
  for (const p of props.planned) if (p.n) L.circleMarker([p.lat, p.lng], { radius: 4, color: '#fff', weight: 1, fillColor: '#10264a', fillOpacity: 1 }).bindTooltip(p.n).addTo(layer)
  if (props.done.length > 1) L.polyline(props.done, { color: '#c8102e', weight: 5 }).addTo(layer)
  if (props.origin) {
    L.circleMarker([props.origin.lat, props.origin.lng], { radius: 8, color: '#fff', weight: 2, fillColor: '#1a8a4a', fillOpacity: 1 }).bindTooltip(t('trip.origin') + ' ' + (props.origin.id || '')).addTo(layer)
    for (const c of ndviGrid(props.origin.lat, props.origin.lng, props.origin.id || 'plot')) L.rectangle(c.b, { stroke: false, fillColor: ndviColor(c.v), fillOpacity: 0.55 }).bindTooltip(`NDVI ${c.v}`).addTo(ndvi)
  }
  if (props.pos) L.marker([props.pos.lat, props.pos.lng], { icon: L.divIcon({ className: 'vehicle-pin', html: '<span>●</span>', iconSize: [22, 22] }) }).bindTooltip(t('trip.now')).addTo(layer)
}
function fit() {
  const pts = [...props.planned.map((p) => [p.lat, p.lng]), ...(props.pos ? [[props.pos.lat, props.pos.lng]] : [])]
  if (pts.length > 1) map.fitBounds(pts, { padding: [30, 30], maxZoom: 12 })
  else if (props.origin) map.setView([props.origin.lat, props.origin.lng], 15)
}
function setBase() {
  if (props.satellite) { street.remove(); sat.addTo(map) } else { sat.remove(); street.addTo(map) }
}
onMounted(() => {
  map = L.map(el.value, { zoomControl: true })
  street = L.tileLayer(TILES.street.url, { maxZoom: 18, attribution: TILES.street.attr })
  sat = L.tileLayer(TILES.satellite.url, { maxZoom: 18, attribution: TILES.satellite.attr })
  layer = L.layerGroup().addTo(map)
  ndvi = L.layerGroup()
  street.addTo(map)
  ctl = L.control.layers({ [t('map.street')]: street, [t('map.satellite')]: sat }, { [t('map.ndvi')]: ndvi }, { collapsed: true }).addTo(map)
  if (props.satellite) { street.remove(); sat.addTo(map) }
  draw(); fit()
})
onBeforeUnmount(() => { map?.remove(); map = null })
watch(() => [props.planned, props.done, props.pos, props.origin], () => { if (map) draw() }, { deep: true })
watch(() => props.planned.length + ':' + props.origin?.id, () => { if (map) fit() })
watch(() => props.satellite, () => { if (map) setBase() })
</script>

<template>
  <div ref="el" class="leaflet-host" :style="{ height }" role="application" :aria-label="t('pp.where')"></div>
</template>
