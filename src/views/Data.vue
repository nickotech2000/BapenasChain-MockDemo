<script setup>
import { ref, computed, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useChain, ACTORS, PUBKEYS } from '../stores/chain'
import { short, hash, verify } from '../lib/crypto'
import { t } from '../lib/i18n'
import OnOff from '../components/OnOff.vue'

const c = useChain()
const route = useRoute()
const lot = ref(route.params.lot || c.lotIds.at(-1) || '')
watch(() => route.params.lot, (v) => { if (v) lot.value = v })
const events = computed(() => c.lots[lot.value] || [])
const pick = ref(0)
const sel = computed(() => events.value[Math.min(pick.value, events.value.length - 1)])
const report = computed(() => (lot.value ? c.verifyLot(lot.value) : null))

// Paladin (Pente privacy group): private B2B terms. Anyone can see the on-chain marker; only group members can read the terms.
const viewer = ref('BUYER-08')
const priv = computed(() => c.s.priv.find((p) => p.lotId === lot.value))
const marker = computed(() => c.s.markers.find((m) => m.lotId === lot.value))
const endorseOk = (en) => priv.value && verify(en.sig, hash(priv.value.groupId + priv.value.marker), PUBKEYS[en.by])
const canRead = computed(() => priv.value?.group.includes(viewer.value))
</script>

<template>
  <div class="grid">
    <div class="card dark">
      <div class="kicker" style="color:#9fd3da">{{ t('data.kicker') }}</div>
      <h1 style="color:#fff">{{ t('data.title') }}</h1>
      <p>{{ t('data.lead') }}</p>
      <div class="row">
        <b>{{ t('ver.lot') }}</b>
        <select v-model="lot" @change="pick = 0"><option v-for="id in c.lotIds" :key="id" :value="id">{{ id }}</option></select>
        <span v-if="report" class="badge" :class="report.status">{{ t('verdict.' + report.status) }}</span>
      </div>
    </div>

    <div v-if="!events.length" class="card muted">{{ t('ver.nolots') }}</div>
    <template v-else>
      <div class="card">
        <h2>{{ t('data.records') }}</h2>
        <table>
          <tr><th>{{ t('hub.step') }}</th><th>{{ t('data.store') }}</th><th>{{ t('data.sha') }}</th><th>{{ t('data.onchain') }}</th><th>{{ t('data.match') }}</th><th></th></tr>
          <tr v-for="(r, i) in report.rows" :key="r.e.id" :class="{ sel: i === pick }">
            <td>{{ t('step.' + r.e.step) }}</td>
            <td class="small">{{ t('store.' + (r.e.status === 'PHONE' ? 'sqlite' : (r.e.type === 'ATTEST' || r.e.step === 'Ship' || r.e.step === 'Export') ? 'mongo' : 'postgres')) }}</td>
            <td class="mono">{{ short(r.e.dataHash, 12) }}</td>
            <td class="mono">{{ r.rec ? short(r.rec.dataHash, 12) : '—' }}</td>
            <td :class="r.onchainOk === null ? '' : r.onchainOk ? 'yes' : 'no'">{{ r.onchainOk === null ? t('data.pending') : r.onchainOk ? '✔' : '✘' }}</td>
            <td><button class="link" @click="pick = i">{{ t('data.inspect') }}</button> <button class="link" @click="c.tamper(r.e.id)">{{ t('hub.tamper') }}</button></td>
          </tr>
        </table>
        <p class="small muted">{{ t('data.rule') }}</p>
      </div>

      <div class="card" v-if="sel">
        <h2>{{ t('data.inspecting', { step: t('step.' + sel.step) }) }}</h2>
        <OnOff :e="sel" />
      </div>

      <div class="grid g2">
        <div class="card">
          <h2>{{ t('data.private') }}</h2>
          <p class="small muted">{{ t('data.privateLead') }}</p>
          <button :disabled="!!priv" @click="c.shareTerms(lot)">{{ t('data.share') }}</button>
          <div v-if="priv" style="margin-top:10px">
            <div class="small">{{ t('data.marker') }}: <span class="mono">{{ short(marker.marker, 24) }}</span> · {{ t('data.members', { n: marker.members }) }}</div>
            <table class="kv">
              <tr><td>{{ t('data.group') }}</td><td class="mono">{{ priv.domain }} · {{ priv.groupId }}</td></tr>
              <tr v-for="en in priv.endorsements" :key="en.by"><td>{{ t('data.endorse') }}</td><td>{{ en.by }} <span :class="endorseOk(en) ? 'yes' : 'no'">{{ endorseOk(en) ? '✔' : '✘' }}</span> <span class="mono small">{{ short(en.sig, 14) }}</span></td></tr>
            </table>
            <div class="row" style="margin:8px 0">
              <label>{{ t('data.viewas') }}</label>
              <select v-model="viewer"><option v-for="(a, id) in ACTORS" :key="id" :value="id">{{ id }}</option></select>
            </div>
            <table v-if="canRead" class="kv"><tr v-for="(v, k) in priv.terms" :key="k"><td>{{ k }}</td><td>{{ v }}</td></tr></table>
            <div v-else class="denied">{{ t('data.denied') }}</div>
          </div>
        </div>
        <div class="card">
          <h2>{{ t('data.pii') }}</h2>
          <p class="small">{{ t('data.piiLead') }}</p>
          <table class="kv">
            <tr><td>{{ t('data.dbvalue') }}</td><td class="mono">{{ events[1]?.data.farmerNik || '—' }}</td></tr>
            <tr><td>{{ t('data.chainvalue') }}</td><td class="mono">{{ events[1] ? short(events[1].dataHash, 24) : '—' }}</td></tr>
          </table>
          <p class="small muted">{{ t('data.piiNote') }}</p>
        </div>
      </div>
    </template>
  </div>
</template>

<style scoped>
tr.sel td { background: var(--mint); }
.kv td { padding: 4px 6px; border-bottom: 1px dashed var(--line); } .kv td:first-child { color: var(--muted); width: 130px; }
.denied { background: #fbe3e6; color: #9c0b22; border-radius: 8px; padding: 10px; font-weight: 600; }
</style>
