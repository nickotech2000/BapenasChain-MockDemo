<script setup>
import { computed } from 'vue'
import { useChain, NODES } from '../stores/chain'
import { short } from '../lib/crypto'
import { t } from '../lib/i18n'
const c = useChain()
const queue = computed(() => c.s.events.filter((e) => e.status === 'HUB'))
const done = computed(() => c.s.events.filter((e) => e.status === 'ANCHORED' || e.status === 'REJECTED'))
const saved = computed(() => (c.s.stats.naive ? Math.round((1 - c.s.stats.bytes / c.s.stats.naive) * 100) : 0))
</script>

<template>
  <div class="grid">
    <div class="grid g3">
      <div class="card"><div class="kicker">{{ t('hub.link') }}</div><div class="stat" style="font-size:1.3rem">{{ t('link.' + c.s.link) }}</div>
        <div class="small muted">{{ t('hub.linkHint') }}</div></div>
      <div class="card"><div class="kicker">{{ t('hub.queue') }}</div><div class="stat">{{ queue.length }}</div>{{ t('hub.waiting') }}</div>
      <div class="card"><div class="kicker">{{ t('hub.sent') }}</div><div class="stat">{{ c.s.stats.bytes }} B</div>
        <div class="small">{{ t('hub.vs', { naive: c.s.stats.naive, pct: saved, cost: c.s.stats.cost.toFixed(4) }) }}</div></div>
    </div>

    <div class="card">
      <div class="row" style="justify-content:space-between">
        <h2>{{ t('hub.queueTitle') }}</h2>
        <div class="row">
          <button @click="c.syncHub('village')">{{ t('hub.pull') }}</button>
          <button class="primary" :disabled="!queue.length" @click="c.sendBatch()">{{ t('hub.send') }}</button>
        </div>
      </div>
      <p class="small muted">{{ t('hub.nearest') }}</p>
      <p v-if="c.s.link === 'none'" class="small" style="color:var(--warn)">{{ t('hub.nolink') }}</p>
      <table>
        <tr><th>{{ t('hub.lot') }}</th><th>{{ t('hub.step') }}</th><th>kg</th><th>{{ t('hub.node') }}</th><th>{{ t('hub.hash') }}</th><th></th></tr>
        <tr v-if="!queue.length"><td colspan="6" class="muted">{{ t('hub.empty') }}</td></tr>
        <tr v-for="e in queue" :key="e.id">
          <td class="mono">{{ e.lotId }}</td><td>{{ t('step.' + e.step) }}</td><td>{{ e.kg || '—' }}</td>
          <td class="small">{{ t('node.' + e.node) }} (T{{ NODES[e.node].tier }})</td><td class="mono">{{ short(e.id, 14) }}</td>
          <td><button class="link" :title="t('hub.tamperHint')" @click="c.tamper(e.id)">{{ t('hub.tamper') }}</button></td>
        </tr>
      </table>
    </div>

    <div class="card">
      <h2>{{ t('hub.settled') }}</h2>
      <table>
        <tr><th>{{ t('hub.lot') }}</th><th>{{ t('hub.step') }}</th><th>{{ t('hub.status') }}</th><th>{{ t('hub.block') }}</th><th>{{ t('hub.proof') }}</th><th>{{ t('hub.receipt') }}</th></tr>
        <tr v-for="e in done" :key="e.id">
          <td class="mono">{{ e.lotId }}</td><td>{{ t('step.' + e.step) }}</td>
          <td><span class="badge" :class="e.status">{{ t('st.' + e.status) }}</span> <span class="small muted">{{ e.reason ? t('reason.' + e.reason) : '' }}</span></td>
          <td>{{ e.block ? '#' + e.block : '—' }}</td><td>{{ e.proof ? t('hub.nodes', { n: e.proof.length }) : '—' }}</td>
          <td>{{ e.receipt ? '✔' : '—' }}</td>
        </tr>
      </table>
    </div>
  </div>
</template>
