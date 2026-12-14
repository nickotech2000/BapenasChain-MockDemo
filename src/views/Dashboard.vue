<script setup>
import { ref, computed } from 'vue'
import { useChain, ACTORS } from '../stores/chain'
import { t, logText } from '../lib/i18n'
import TierStack from '../components/TierStack.vue'
const c = useChain()
const running = ref(false)
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

const steps = ['Plot', 'Harvest', 'Collect', 'Process', 'Store', 'Ship', 'Export']
const cur = computed(() => {
  const id = c.lotIds.at(-1)
  return id ? c.s.events.filter((e) => e.lotId === id).map((e) => e.step) : []
})

// Scripted story: a handover deep in the forest, no signal, later settled over satellite, then on to the port.
async function runDemo() {
  running.value = true
  const prevAuto = c.rt.auto
  c.rt.auto = false
  c.reset()
  const lot = c.registerPlot(); c.harvest(lot, 1850); await sleep(900)
  c.handover(lot); await sleep(900)
  c.syncHub('village'); await sleep(900)
  c.setLink('none'); await c.sendBatch(); await sleep(1200)
  c.setLink('leo'); await c.sendBatch(); await sleep(900)
  c.setLink('fibre')
  c.handover(lot); c.syncHub('partnerA'); await c.sendBatch(); await sleep(600)
  c.attest(lot); c.syncHub('lab'); await c.sendBatch(); await sleep(600)
  c.handover(lot); c.syncHub('partnerC'); await c.sendBatch(); await sleep(600)
  c.setLink('cellular'); c.handover(lot); c.syncHub('transport'); await c.sendBatch(); await sleep(600)
  c.setLink('fibre'); c.handover(lot); c.syncHub('partnerB'); await c.sendBatch(); await sleep(500)
  c.rt.auto = prevAuto
  running.value = false
}
</script>

<template>
  <div class="grid">
    <div class="card dark">
      <div class="kicker" style="color:#9fd3da">{{ t('dash.kicker') }}</div>
      <h1 style="color:#fff">{{ t('dash.title') }}</h1>
      <p>{{ t('dash.lead') }}</p>
      <div class="row">
        <router-link to="/journey"><button class="primary">{{ t('dash.journey') }}</button></router-link>
        <button class="dark" style="border-color:#fff" :disabled="running" @click="runDemo">{{ running ? t('dash.running') : t('dash.run') }}</button>
        <router-link :to="`/data/${c.lotIds.at(-1) || ''}`"><button class="dark" style="border-color:#fff">{{ t('dash.openData') }}</button></router-link>
        <button style="color:#fff;background:none;border-color:#fff8" @click="c.reset()">{{ t('dash.reset') }}</button>
      </div>
    </div>

    <div class="card">
      <div class="kicker">{{ t('dash.latest') }}</div>
      <div class="flow">
        <div v-for="st in steps" :key="st" class="step" :class="{ done: cur.includes(st) }"><b>{{ t('step.' + st) }}</b>{{ cur.includes(st) ? t('dash.signed') : t('dash.pending') }}</div>
      </div>
    </div>

    <div class="grid g3">
      <div class="card"><div class="stat">{{ c.summary.phone }}</div>{{ t('dash.phoneOnly') }}</div>
      <div class="card"><div class="stat">{{ c.summary.hub }}</div>{{ t('dash.queued') }}</div>
      <div class="card"><div class="stat">{{ c.summary.anchored }}</div>{{ t('dash.anchored', { n: c.s.blocks.length }) }}</div>
    </div>

    <div class="grid g2">
      <div class="card">
        <h2>{{ t('dash.tiers') }}</h2>
        <TierStack :active="[1, 2, 3, 4, 5, 6]" />
      </div>
      <div class="grid" style="align-content:start">
        <div class="card">
          <h2>{{ t('dash.activity') }}</h2>
          <div class="log">
            <div v-if="!c.s.log.length" class="muted">{{ t('dash.none') }}</div>
            <div v-for="(l, i) in c.s.log" :key="i" :class="l.kind"><span class="muted">{{ l.t }}</span> {{ logText(l) }}</div>
          </div>
        </div>
        <div class="card">
          <h2>{{ t('dash.who') }}</h2>
          <table>
            <tr><th>{{ t('dash.id') }}</th><th>{{ t('dash.role') }}</th><th>{{ t('dash.runs') }}</th></tr>
            <tr v-for="(a, id) in ACTORS" :key="id"><td class="mono">{{ id }}</td><td>{{ t('role.' + a.role) }}</td><td>{{ t('actor.' + id) }}</td></tr>
          </table>
          <p class="small muted">{{ t('dash.note') }}</p>
        </div>
      </div>
    </div>
  </div>
</template>
