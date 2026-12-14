<script setup>
import { ref, computed, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useChain, NODES } from '../stores/chain'
import { short } from '../lib/crypto'
import { t } from '../lib/i18n'
const c = useChain()
const route = useRoute()
const lot = ref(route.params.lot || c.lotIds.at(-1) || '')
watch(() => route.params.lot, (v) => { if (v) lot.value = v })
const report = computed(() => (lot.value ? c.verifyLot(lot.value) : null))
const tick = (v) => (v === null ? '—' : v ? '✔' : '✘')
const cls = (v) => (v === null ? '' : v ? 'yes' : 'no')
const cols = ['hashOk', 'dataOk', 'sigFromOk', 'sigToOk', 'linkOk', 'onchainOk', 'proofOk', 'blockOk']
</script>

<template>
  <div class="grid">
    <div class="card row">
      <b>{{ t('ver.lot') }}</b>
      <select v-model="lot"><option v-for="id in c.lotIds" :key="id" :value="id">{{ id }}</option></select>
      <span class="small muted">{{ t('ver.offline') }}</span>
    </div>

    <div v-if="!report" class="card muted">{{ t('ver.nolots') }}</div>
    <template v-else>
      <div class="verdict" :class="report.status">{{ t('verdict.' + report.status) }}
        <div style="font:.9rem 'Segoe UI';margin-top:2px">{{ t('verdict.' + report.status + '.msg') }}</div></div>

      <div class="card" style="overflow-x:auto">
        <h2>{{ t('ver.chain', { lot: report.lotId }) }}</h2>
        <table>
          <tr>
            <th>{{ t('hub.step') }}</th><th>{{ t('field.fromto') }}</th><th>kg</th>
            <th v-for="k in cols" :key="k" :title="t('ver.h.' + k + '.tip')">{{ t('ver.h.' + k) }}</th><th></th>
          </tr>
          <tr v-for="r in report.rows" :key="r.e.id">
            <td>{{ t('step.' + r.e.step) }}</td><td class="small">{{ r.e.from }} → {{ r.e.to }}</td><td>{{ r.e.kg || '—' }}</td>
            <td v-for="k in cols" :key="k" :class="cls(r[k])">{{ tick(r[k]) }}</td>
            <td><button class="link" :title="t('ver.tamperHint')" @click="c.tamper(r.e.id)">{{ t('ver.tamper') }}</button></td>
          </tr>
        </table>
        <p class="small muted">{{ t('ver.legend') }}</p>
        <p class="small muted">{{ t('ver.note') }}</p>
        <router-link :to="`/data/${report.lotId}`">{{ t('ver.seeData') }}</router-link>
      </div>

      <div class="card">
        <h2>{{ t('ver.paths') }}</h2>
        <div v-for="r in report.rows" :key="r.e.id" class="row small" style="margin-bottom:6px">
          <b style="min-width:90px">{{ t('step.' + r.e.step) }}</b>
          <span v-for="(n, i) in r.e.route" :key="i" class="chip">{{ t('node.' + n.k) }} <small>T{{ NODES[n.k].tier }}</small></span>
          <span v-if="r.block" class="muted">· {{ t('ver.block', { h: r.block.height }) }} {{ short(r.block.root, 6) }}</span>
        </div>
      </div>
    </template>
  </div>
</template>

<style scoped>
.chip { background: var(--mint); color: #0b5560; border-radius: 99px; padding: 1px 9px; font-weight: 600; }
.chip small { color: var(--red); }
th { white-space: nowrap; }
</style>
