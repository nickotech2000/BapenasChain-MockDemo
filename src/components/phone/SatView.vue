<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { TILES, ndviGrid, ndviColor } from '../../lib/geo'
import { gps } from '../../lib/ui'
import { t } from '../../lib/i18n'

const props = defineProps({ lat: { type: Number, required: true }, lng: { type: Number, required: true }, id: { type: String, default: 'plot' } })
const el = ref(null)
let map = null

onMounted(async () => {
  let lat = props.lat, lng = props.lng
  map = L.map(el.value, { zoomControl: true }).setView([lat, lng], 17)
  L.tileLayer(TILES.satellite.url, { maxZoom: 19, attribution: TILES.satellite.attr }).addTo(map)
  const layer = L.layerGroup().addTo(map)
  const draw = () => {
    layer.clearLayers()
    for (const c of ndviGrid(lat, lng, props.id, 8, 0.0004)) L.rectangle(c.b, { stroke: false, fillColor: ndviColor(c.v), fillOpacity: 0.5 }).bindTooltip('NDVI ' + c.v).addTo(layer)
    L.circleMarker([lat, lng], { radius: 6, color: '#fff', weight: 2, fillColor: '#2f8fff', fillOpacity: 1 }).addTo(layer)
  }
  draw()
  const fix = await gps() // centre on the phone's real position when it is available
  if (fix && map) { lat = fix.lat; lng = fix.lng; map.setView([lat, lng], 17); draw() }
})
onBeforeUnmount(() => { map?.remove(); map = null })
</script>

<template>
  <div class="col">
    <p class="small muted">{{ t('pt.sat.lead') }}</p>
    <div ref="el" class="leaflet-host" style="height:300px" role="application" :aria-label="t('pt.sat')"></div>
    <div class="row small">
      <b>{{ t('pt.sat.ndvi') }}</b>
      <span class="ndvibar"></span>
      <span class="muted">{{ t('pt.sat.legend') }}</span>
    </div>
  </div>
</template>
