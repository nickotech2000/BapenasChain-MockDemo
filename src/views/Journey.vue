<script setup>
import { computed, ref, onMounted, onBeforeUnmount } from 'vue'
import { useRouter } from 'vue-router'
import { useChain, NODES } from '../stores/chain'
import { t, logText } from '../lib/i18n'
import { stage, lot } from '../lib/journey'
import TierStack from '../components/TierStack.vue'
import OnOff from '../components/OnOff.vue'

const c = useChain()
const router = useRouter()
const busy = ref(false)
let prevAuto = true
onMounted(() => { prevAuto = c.rt.auto; c.rt.auto = false }) // each stage drives the network by hand
onBeforeUnmount(() => { c.rt.auto = prevAuto })

// loc = map node, tiers = which of the six tiers are involved, link = how data moves in this stage.
// Every stage after the first sends records to the nearest node first, then upward (slide 7).
const send = async (link) => { c.setLink(link); await c.sendBatch() }
const stages = [
  { loc: 0, tiers: [6], link: 'none', act: () => { lot.value = c.registerPlot() } },
  { loc: 0, tiers: [6], link: 'none', act: () => c.harvest(lot.value, 1850) },
  { loc: 0, tiers: [6], link: 'bt', act: () => c.handover(lot.value) },
  { loc: 1, tiers: [6, 4], link: 'wifi', act: () => { c.setLink('none'); c.syncHub('village') } },
  { loc: 1, tiers: [4, 2, 1], link: 'leo', act: () => send('leo') },
  { loc: 2, tiers: [2, 1], link: 'fibre', act: async () => { c.handover(lot.value); c.syncHub('partnerA'); await send('fibre') } },
  { loc: 2, tiers: [3, 1], link: 'fibre', act: async () => { c.attest(lot.value); c.syncHub('lab'); await send('fibre') } },
  { loc: 3, tiers: [2, 1], link: 'fibre', act: async () => { c.handover(lot.value); c.syncHub('partnerC'); await send('fibre') } },
  { loc: 4, tiers: [5, 2, 1], link: 'cellular', act: async () => { c.handover(lot.value); c.syncHub('transport'); await send('cellular') } },
  { loc: 5, tiers: [2, 1], link: 'fibre', act: async () => { c.handover(lot.value); c.syncHub('partnerB'); await send('fibre') } },
  { loc: 5, tiers: [1, 2, 3, 4, 5, 6], link: 'none', act: () => router.push(`/verify/${lot.value}`) }
]
const last = stages.length - 1
const cur = computed(() => stages[Math.min(stage.value, last)])

async function go() {
  busy.value = true
  try {
    await cur.value.act()
    if (stage.value < last) stage.value++
  } finally { busy.value = false }
}
function restart() {
  c.reset()
  lot.value = ''
  stage.value = 0
}

// Schematic map, not to scale: six places along the route.
const nodes = [{ x: 60, y: 150 }, { x: 205, y: 70 }, { x: 350, y: 140 }, { x: 495, y: 70 }, { x: 640, y: 140 }, { x: 750, y: 70 }]
const route = nodes.map((n) => `${n.x},${n.y}`).join(' ')
const done = computed(() => nodes.slice(0, cur.value.loc + 1).map((n) => `${n.x},${n.y}`).join(' '))
const marker = computed(() => nodes[cur.value.loc])
const lastEv = computed(() => (lot.value ? c.lastEvent(lot.value) : null))
const finished = computed(() => lot.value && stage.value >= last && c.verifyLot(lot.value)?.status === 'VERIFIED')
</script>

<template>
  <div class="grid">
    <div class="card">
      <div class="kicker">{{ t('nav.journey') }}</div>
      <h1>{{ t('j.title') }}</h1>
      <p class="muted">{{ t('j.lead') }}</p>

      <svg viewBox="0 0 810 220" class="map" role="img" :aria-label="t('j.title')">
        <polyline :points="route" fill="none" stroke="#d6cfbf" stroke-width="6" stroke-linejoin="round" stroke-dasharray="2 10" stroke-linecap="round" />
        <polyline :points="done" fill="none" stroke="#0f7b88" stroke-width="6" stroke-linejoin="round" stroke-linecap="round" />
        <g v-for="(n, i) in nodes" :key="i">
          <circle :cx="n.x" :cy="n.y" r="13" :fill="i <= cur.loc ? '#0f7b88' : '#fff'" stroke="#10264a" stroke-width="3" />
          <text :x="n.x" :y="n.y + 38" text-anchor="middle" class="maplabel">{{ t('loc.' + i) }}</text>
        </g>
        <circle :cx="marker.x" :cy="marker.y" r="9" fill="#c8102e" />
        <text x="60" y="108" text-anchor="middle" class="mapnote">✕ {{ t('link.none') }}</text>
      </svg>
    </div>

    <div class="grid g2">
      <div class="card">
        <div class="kicker">{{ t('j.stage', { n: stage + 1, m: stages.length }) }}</div>
        <h2>{{ t(`j.s${stage}.t`) }}</h2>
        <table class="kv">
          <tr><td>{{ t('j.who') }}</td><td>{{ t(`j.s${stage}.w`) }}</td></tr>
          <tr><td>{{ t('j.where') }}</td><td>{{ t('loc.' + cur.loc) }}</td></tr>
          <tr><td>{{ t('j.link') }}</td><td>{{ t('link.' + cur.link) }}</td></tr>
          <tr><td>{{ t('j.rec') }}</td><td>{{ t(`j.s${stage}.r`) }}</td></tr>
        </table>
        <div class="row" style="margin-top:12px">
          <button class="primary" :disabled="busy" @click="go">{{ stage === last ? t('j.openVer') : t('j.do') }}</button>
          <button @click="restart">{{ t('j.restart') }}</button>
        </div>
        <p v-if="finished" class="yes">{{ t('j.done') }}</p>
        <div class="steps">
          <span v-for="(s, i) in stages" :key="i" class="dot" :class="{ on: i < stage, now: i === stage }"></span>
        </div>
        <div class="log" style="margin-top:10px;max-height:140px">
          <div v-for="(l, i) in c.s.log.slice(0, 5)" :key="i" :class="l.kind">{{ logText(l) }}</div>
        </div>
      </div>

      <div class="card">
        <h2>{{ t('j.tiers') }}</h2>
        <TierStack :active="cur.tiers" />
      </div>
    </div>

    <div class="card" v-if="lastEv">
      <h2>{{ t('j.trust') }}</h2>
      <div class="row small" style="margin-bottom:8px">
        <b class="mono">{{ lastEv.lotId }}</b> · {{ t('step.' + lastEv.step) }} · {{ t('j.path') }}:
        <span v-for="(r, i) in lastEv.route" :key="i" class="chip">{{ t('node.' + r.k) }} <small>T{{ NODES[r.k].tier }}</small></span>
      </div>
      <OnOff :e="lastEv" />
    </div>
  </div>
</template>

<style scoped>
.map { width: 100%; height: auto; margin-top: 8px; }
.maplabel { font-size: 12px; fill: #10264a; font-weight: 600; }
.mapnote { font-size: 12px; fill: #c8102e; }
.kv td { padding: 4px 6px; border-bottom: 1px dashed var(--line); vertical-align: top; }
.kv td:first-child { color: var(--muted); width: 110px; }
.steps { display: flex; gap: 6px; margin-top: 12px; flex-wrap: wrap; }
.dot { width: 14px; height: 14px; border-radius: 50%; background: #e0dccf; }
.dot.on { background: var(--teal); } .dot.now { background: var(--red); }
.chip { background: var(--mint); color: #0b5560; border-radius: 99px; padding: 1px 9px; font-weight: 600; }
.chip small { color: var(--red); }
</style>
