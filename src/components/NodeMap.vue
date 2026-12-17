<script setup>
import { computed } from 'vue'
import { useChain, NODE_DEFS } from '../stores/chain'
import { t } from '../lib/i18n'

const c = useChain()
// Real-world places for the demo nodes (North Sulawesi and Talaud islands). Schematic equirectangular projection.
const GEO = {
  village: [1.33, 124.84], village2: [1.12, 124.62], village3: [3.95, 126.8], transport: [1.49, 124.9],
  lab: [1.47, 124.84], lab2: [1.44, 125.19], partnerA: [1.3, 124.9], partnerB: [1.44, 125.14], partnerC: [1.55, 124.78]
}
const W = 640, H = 420, LAT = [0.8, 4.2], LNG = [124.3, 127.1]
const xy = (id) => [((GEO[id][1] - LNG[0]) / (LNG[1] - LNG[0])) * W, H - ((GEO[id][0] - LAT[0]) / (LAT[1] - LAT[0])) * H]
const HUB = [W - 70, 50]
const RELAY = { village: 'partnerA', village2: 'partnerA', village3: 'partnerC', transport: 'partnerB', lab: 'partnerA', lab2: 'partnerB' }
const now = computed(() => c.rt.now)
const MAPPED = NODE_DEFS.filter((d) => GEO[d.id]) // Riau's village node is on the supply map, not on this Sulawesi schematic
const dots = computed(() => MAPPED.map((d) => {
  const [x, y] = xy(d.id)
  const state = c.rt.bad[d.id] ? 'bad' : c.s.nodeDown[d.id] ? 'down' : 'up'
  const hot = c.rt.feed.some((f) => f.node === d.id && now.value - f.ts < 1500)
  return { id: d.id, x, y, state, hot, tier: d.tier, n: c.rt.feedN[d.id] ?? 0 }
}))
const lines = computed(() => MAPPED.map((d) => {
  const [x, y] = xy(d.id)
  const r = RELAY[d.id]
  const [x2, y2] = r ? xy(r) : HUB
  return { id: d.id, x, y, x2, y2 }
}).concat(['partnerA', 'partnerB', 'partnerC'].map((p) => { const [x, y] = xy(p); return { id: 'h' + p, x, y, x2: HUB[0], y2: HUB[1] } })))
</script>

<template>
  <div>
    <h2>🗺 {{ t('map.title') }}</h2>
    <p class="small muted">{{ t('map.note') }}</p>
    <svg :viewBox="`0 0 ${W} ${H}`" class="map">
      <rect :width="W" :height="H" rx="12" fill="#dfeef2" />
      <line v-for="l in lines" :key="l.id" :x1="l.x" :y1="l.y" :x2="l.x2" :y2="l.y2" stroke="#8aa" stroke-dasharray="4 4" />
      <rect :x="HUB[0] - 52" :y="HUB[1] - 26" width="104" height="52" rx="8" fill="#10264a" />
      <text :x="HUB[0]" :y="HUB[1] - 4" text-anchor="middle" fill="#fff" font-size="11">{{ t('map.main') }}</text>
      <text :x="HUB[0]" :y="HUB[1] + 12" text-anchor="middle" fill="#9fd3da" font-size="10">#{{ c.height }} · {{ c.liveCount }}/{{ c.nVal }}</text>
      <g v-for="d in dots" :key="d.id" class="dot" @click="c.toggleNode(d.id)">
        <circle v-if="d.hot" :cx="d.x" :cy="d.y" r="16" fill="none" stroke="#1f8a70" stroke-width="2" class="pulse" />
        <circle :cx="d.x" :cy="d.y" r="9" :fill="d.state === 'up' ? '#1f8a70' : d.state === 'bad' ? '#c0392b' : '#888'" stroke="#fff" stroke-width="2" />
        <text :x="d.x" :y="d.y - 14" text-anchor="middle" font-size="10" fill="#10264a">{{ t('node.' + d.id) }}</text>
        <text :x="d.x" :y="d.y + 24" text-anchor="middle" font-size="9" fill="#456">{{ d.state === 'up' ? d.n + ' ' + t('feed.collected') : t('map.' + d.state) }}</text>
      </g>
    </svg>
  </div>
</template>

<style scoped>
.map { width: 100%; max-height: 460px; } .dot { cursor: pointer; } .pulse { animation: p 1.2s ease-out infinite; transform-box: fill-box; transform-origin: center; }
@keyframes p { from { transform: scale(.6); opacity: 1 } to { transform: scale(1.5); opacity: 0 } }
</style>
