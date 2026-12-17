<script setup>
import { ref, computed, watch, onBeforeUnmount, defineAsyncComponent } from 'vue'
import { useRoute } from 'vue-router'
import { useChain, ACTORS } from '../stores/chain'
import { lotPath } from '../lib/lotpath'
import { t } from '../lib/i18n'
import Toolbar from '../components/Toolbar.vue'

const LotMap = defineAsyncComponent(() => import('../components/LotMap.vue'))
const c = useChain()
const route = useRoute()

const lot = ref(route.params.lot || c.lotIds.filter((id) => !c.lots[id][0].attack).at(-1) || '')
watch(() => route.params.lot, (v) => { if (v) lot.value = v })
const path = computed(() => (lot.value ? lotPath(c, lot.value) : null))
const satellite = ref(false)

// Playback: a slider over the whole farm-to-port path. "Live" follows the lot's real position on the chain.
const live = ref(true)
const g = ref(0)
const playing = ref(false)
const speed = ref(1)
let timer = null
const fNow = computed(() => (live.value ? path.value?.f ?? 0 : g.value))
watch(live, (v) => { if (!v && path.value) g.value = path.value.f })
function toggle() {
  if (playing.value) { clearInterval(timer); playing.value = false; return }
  live.value = false
  if (g.value >= 1) g.value = 0
  playing.value = true
  timer = setInterval(() => {
    g.value = Math.min(1, g.value + 0.004 * speed.value)
    if (g.value >= 1) { clearInterval(timer); playing.value = false }
  }, 100)
}
onBeforeUnmount(() => clearInterval(timer))

const here = computed(() => (path.value ? path.value.at(fNow.value) : null))
const done = computed(() => {
  if (!path.value) return []
  const pts = path.value.planned
  const h = here.value
  return [...pts.slice(0, h.leg + 1).map((p) => [p.lat, p.lng]), [h.lat, h.lng]]
})
const status = computed(() => (fNow.value >= 0.999 ? 'trip.arrived' : fNow.value <= 0.001 ? 'trip.atFarm' : 'trip.in'))
const kmh = computed(() => path.value?.route.kmh || 40)
const etaH = computed(() => {
  if (!path.value) return 0
  const rem = Math.max(0, path.value.total - here.value.km)
  return rem / kmh.value
})
const etaText = computed(() => {
  const h = etaH.value
  if (h <= 0) return '—'
  const d = new Date(Date.now() + h * 3600 * 1000)
  return `${Math.floor(h)} h ${Math.round((h % 1) * 60)} min · ${d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
})
const legName = computed(() => {
  if (!path.value) return ''
  const p = path.value.planned
  const i = Math.min(here.value.leg, p.length - 2)
  const nm = (x) => (x.id ? t('actor.' + x.id) : x.n)
  return `${nm(p[i])} → ${nm(p[i + 1])}`
})
const first = computed(() => c.lots[lot.value]?.[0])
const harvest = computed(() => c.lots[lot.value]?.find((e) => e.type === 'HARVEST'))
const lab = computed(() => c.attestOf(lot.value))
const tele = computed(() => (c.lots[lot.value] || []).filter((e) => e.type === 'TELEMETRY'))
const maxTemp = computed(() => Math.max(0, ...tele.value.map((e) => e.data.maxTempC)))
const nm = (p) => (p.id ? t('actor.' + p.id) : p.n)
const lotsShown = computed(() => c.lotIds.filter((id) => !c.lots[id][0].attack))
</script>

<template>
  <div class="trackpage">
    <header class="phead noprint">
      <router-link to="/" class="brand"><span class="logo"><i></i><i></i></span> Merah Putih Chain</router-link>
      <Toolbar :links="false" />
    </header>
    <div class="ppbody wide">
      <section class="card">
        <div class="kicker">{{ t('trip.where') }}</div>
        <h1>{{ t('trip.title') }}</h1>
        <div class="row">
          <label for="tl">{{ t('trip.lot') }}</label>
          <select id="tl" v-model="lot"><option v-for="id in lotsShown" :key="id" :value="id">{{ id }}</option></select>
          <router-link v-if="lot" :to="`/v/${lot}`" class="small">{{ t('scan.open') }} →</router-link>
        </div>
        <p v-if="!path" class="muted">{{ t('ver.nolots') }}</p>
      </section>

      <template v-if="path">
        <section class="card">
          <div class="row" style="justify-content:space-between">
            <h2 style="margin:0">{{ t(status) }}</h2>
            <span class="badge" :class="status === 'trip.arrived' ? 'ok' : 'HUB'">{{ t('trip.mode.' + path.route.mode) }} · {{ path.route.name }}</span>
          </div>
          <p class="small">{{ legName }} · {{ t('trip.km', { a: here.km.toFixed(1), b: path.total.toFixed(1) }) }} · ETA {{ etaText }}</p>
          <div class="meter"><div :style="{ width: fNow * 100 + '%' }" class="VERIFIED"></div></div>
          <div class="row noprint" style="margin-top:8px">
            <label class="small"><input v-model="live" type="checkbox" /> Live</label>
            <button @click="toggle">{{ playing ? '⏸ ' + t('trip.pause') : '▶ ' + t('trip.play') }}</button>
            <input v-model.number="g" type="range" min="0" max="1" step="0.001" style="flex:1;min-width:120px" :aria-label="t('trip.play')" @input="live = false" />
            <label class="small">{{ t('trip.speed') }} <select v-model.number="speed"><option :value="1">1×</option><option :value="3">3×</option><option :value="8">8×</option></select></label>
            <button @click="satellite = !satellite">{{ satellite ? '🗺 ' + t('trip.street') : '🛰 ' + t('trip.satellite') }}</button>
          </div>
          <LotMap :planned="path.planned" :done="done" :pos="{ lat: here.lat, lng: here.lng }" :origin="path.origin" :satellite="satellite" height="420px" />
        </section>

        <div class="grid g2">
          <section class="card">
            <h3>{{ t('trip.planned') }}</h3>
            <ol class="timeline">
              <li v-for="(p, i) in path.planned" :key="i" :class="{ ok: i <= here.leg }">
                <b>{{ nm(p) }}</b>
                <div v-if="p.id" class="small muted">{{ t('role.' + ACTORS[p.id].role) }}</div>
              </li>
            </ol>
          </section>
          <section class="card">
            <h3>{{ t('pp.title') }}</h3>
            <table class="kvt">
              <tr><td>{{ t('pp.origin') }}</td><td>{{ first?.data.plotId }} · {{ first?.data.area_ha }} ha · {{ t('actor.' + first?.from) }}</td></tr>
              <tr v-if="harvest"><td>{{ t('pp.weight') }}</td><td>{{ harvest.data.kg }} kg</td></tr>
              <tr v-if="lab"><td>{{ t('pp.lab') }}</td><td>{{ lab.data.result }}</td></tr>
              <tr v-if="tele.length"><td>{{ t('tn.temp') }}</td><td>max {{ maxTemp }} °C</td></tr>
              <tr><td>{{ t('pp.holder') }}</td><td>{{ t('actor.' + path.owner) }}</td></tr>
            </table>
            <h3 style="margin-top:12px">{{ t('trip.ev.stop') }}</h3>
            <ul class="small evlist">
              <li v-for="(e, i) in path.events" :key="i" :class="{ past: e.f <= fNow }">{{ e.f <= fNow ? '✔' : '○' }} {{ t(e.text) }}<span v-if="e.name"> · {{ e.name }}</span></li>
            </ul>
          </section>
        </div>
      </template>
    </div>
  </div>
</template>
