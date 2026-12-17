<script setup>
import { computed } from 'vue'
import { useChain, NODE_DEFS, ACTORS, PUBKEYS, regionOfActor } from '../../stores/chain'
import { t, logText } from '../../lib/i18n'
import { short } from '../../lib/crypto'

// Cartenz Technology runs the platform: the nodes, the registry of participants, releases and alerts.
const c = useChain()
const tx = computed(() => c.s.blocks.reduce((a, b) => a + (b.count || 0), 0))
const up = computed(() => NODE_DEFS.filter((d) => c.isUp(d.id)).length)
const lag = (id) => c.height - (c.rt.heads[id] ?? c.height)
const registry = computed(() => {
  const m = {}
  for (const [id, a] of Object.entries(ACTORS)) {
    if (a.role === 'Vehicle') continue
    const k = a.role + '|' + regionOfActor(id)
    m[k] = (m[k] || 0) + 1
  }
  return Object.entries(m).map(([k, n]) => { const [role, region] = k.split('|'); return { role, region, n } }).sort((a, b) => a.role.localeCompare(b.role))
})
const sample = computed(() => Object.keys(ACTORS).filter((id) => ACTORS[id].role !== 'Vehicle').slice(0, 10))
const alerts = computed(() => c.s.log.filter((l) => l.kind === 'warn' || l.kind === 'bad').slice(0, 6))
const RELEASES = [['QBFT gateway', '1.8.2', 'live'], ['Relay service', '2.1.0', 'live'], ['Field app bundle', '3.0.0', 'rolling'], ['Gateway firmware', '2.4.1', 'staged']]
</script>

<template>
  <div class="grid g3" style="margin:12px 0">
    <div class="card"><div class="small muted">{{ t('cz.height') }}</div><div class="stat">#{{ c.height }}</div></div>
    <div class="card"><div class="small muted">{{ t('cz.tx') }}</div><div class="stat">{{ tx }}</div></div>
    <div class="card"><div class="small muted">{{ t('cz.nodes') }}</div><div class="stat">{{ up }}/{{ NODE_DEFS.length }}</div></div>
  </div>

  <div class="grid g2">
    <section class="card">
      <h3>{{ t('cz.nodesTitle') }}</h3>
      <table>
        <tr><th>{{ t('nodes.device') }}</th><th>{{ t('vn.link') }}</th><th></th><th></th></tr>
        <tr v-for="d in NODE_DEFS" :key="d.id">
          <td>{{ t('node.' + d.id) }}</td><td class="small">{{ t('link.' + c.effectiveLink(d.id)) }}</td>
          <td><span class="badge" :class="c.isUp(d.id) ? 'ok' : 'bad'">{{ c.isUp(d.id) ? t('vn.up') : t('vn.down') }}</span><span v-if="lag(d.id) > 0" class="no small"> −{{ lag(d.id) }}</span></td>
          <td><button class="small" @click="c.toggleNode(d.id)">⏻</button></td>
        </tr>
      </table>
    </section>
    <section class="card">
      <h3>{{ t('cz.registry') }}</h3>
      <p class="small muted">{{ t('cz.registryHelp') }}</p>
      <table>
        <tr><th>{{ t('dash.role') }}</th><th>{{ t('nodes.region') }}</th><th>#</th></tr>
        <tr v-for="r in registry" :key="r.role + r.region"><td>{{ t('role.' + r.role) }}</td><td>{{ t('region.' + r.region) }}</td><td>{{ r.n }}</td></tr>
      </table>
      <div class="small muted" style="margin-top:6px">{{ t('cz.keys') }}</div>
      <div v-for="id in sample" :key="id" class="mono small">{{ id }} · {{ short(PUBKEYS[id], 22) }}</div>
    </section>
    <section class="card">
      <h3>{{ t('cz.releases') }}</h3>
      <table>
        <tr v-for="r in RELEASES" :key="r[0]"><td>{{ r[0] }}</td><td class="mono">{{ r[1] }}</td><td><span class="badge" :class="r[2] === 'live' ? 'ok' : 'PHONE'">{{ r[2] }}</span></td></tr>
      </table>
      <p class="small muted">{{ t('cz.releasesNote') }}</p>
    </section>
    <section class="card">
      <h3>{{ t('cz.alerts') }}</h3>
      <p v-if="!alerts.length" class="small muted">{{ t('ui.activity.empty') }}</p>
      <div class="log"><div v-for="(l, i) in alerts" :key="i" :class="l.kind"><span class="muted">{{ l.t }}</span> {{ logText(l) }}</div></div>
    </section>
  </div>
</template>
