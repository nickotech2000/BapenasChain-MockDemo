<script setup>
import { ref, computed, defineAsyncComponent, reactive } from 'vue'
import { useChain } from '../../../stores/chain'
import { lotPath } from '../../../lib/lotpath'
import { useDeviceApp } from '../../../lib/deviceApp'
import { t } from '../../../lib/i18n'
import { buzz } from '../../../lib/ui'
import AppFrame from '../AppFrame.vue'
const LotMap = defineAsyncComponent(() => import('../../LotMap.vue'))

// Pindai ("scan"): for buyers, auditors and anyone holding a package. No account: scan the QR, see where it comes from
// and whether the records still check out. Everything is re-checked on the phone.
const props = defineProps({ dev: { type: String, default: 'A' } })
const c = useChain()
const d = reactive(useDeviceApp('pindai', props.dev))
const tab = ref('scan')
const KEY = 'mpc-demo-scans-' + props.dev
let init = []
try { init = JSON.parse(localStorage.getItem(KEY) || '[]') } catch { /* ignore */ }
const history = ref(init)
const lot = ref('')
const pick = ref('')
const bad = ref(false)
const lots = computed(() => c.lotIds.filter((id) => !c.lots[id][0].attack))

function open(id) {
  if (!id || !c.lots[id]) { bad.value = true; buzz([40, 40]); return }
  bad.value = false
  lot.value = id
  history.value = [id, ...history.value.filter((x) => x !== id)].slice(0, 8)
  try { localStorage.setItem(KEY, JSON.stringify(history.value)) } catch { /* ignore */ }
  buzz(30)
}
function onScan(text) {
  d.scanning = false
  open(text ? (text.match(/MPC-\d{4}-CP-\d{2}/) || [])[0] : pick.value || lots.value.at(-1))
}

const report = computed(() => (lot.value ? c.verifyLot(lot.value) : null))
const path = computed(() => (lot.value ? lotPath(c, lot.value) : null))
const pos = computed(() => (path.value ? path.value.at(path.value.f) : null))
const done = computed(() => (path.value ? [...path.value.planned.slice(0, pos.value.leg + 1).map((p) => [p.lat, p.lng]), [pos.value.lat, pos.value.lng]] : []))
const first = computed(() => c.lots[lot.value]?.[0])
const harvest = computed(() => c.lots[lot.value]?.find((e) => e.type === 'HARVEST'))
const lab = computed(() => c.attestOf(lot.value))
const tabs = computed(() => [
  { id: 'scan', icon: '📷', label: t('pin.tab.scan') },
  { id: 'history', icon: '🕘', label: t('pin.tab.history') },
  { id: 'me', icon: '⚙️', label: t('pin.tab.about') }
])
</script>

<template>
  <AppFrame v-model="tab" :d="d" :tabs="tabs" :scan-handler="onScan">
    <template v-if="tab === 'scan'">
      <div class="todaycard">
        <div class="kicker">{{ t('today.next') }}</div>
        <h3>{{ t('pin.na.t') }}</h3>
        <p class="small">{{ t('pin.na.d') }}</p>
        <button class="primary wide" @click="d.scanning = true">📷 {{ t('scan.start') }}</button>
        <div class="row">
          <select v-model="pick" :aria-label="t('scan.pick')"><option value="">{{ t('scan.pick') }}</option><option v-for="id in lots" :key="id" :value="id">{{ id }}</option></select>
          <button @click="onScan('')">{{ t('ui.scan.sim') }}</button>
        </div>
        <p v-if="bad" class="small no" role="alert">{{ t('scan.bad') }}</p>
      </div>

      <template v-if="report">
        <div class="verdictcard" :class="report.status">
          <div class="seal">{{ report.status === 'VERIFIED' ? '✔' : report.status === 'ALERT' ? '✘' : '…' }}</div>
          <div><b>{{ t('pp.' + report.status + '.h') }}</b><div class="small">{{ t('pp.' + report.status + '.p') }}</div></div>
        </div>
        <div class="lotcard">
          <b class="mono">{{ lot }}</b>
          <table class="kvt">
            <tr><td>{{ t('pp.origin') }}</td><td>{{ first?.data.plotId }} · {{ t('actor.' + first?.from) }}</td></tr>
            <tr v-if="harvest"><td>{{ t('pp.weight') }}</td><td>{{ harvest.data.kg }} kg</td></tr>
            <tr v-if="lab"><td>{{ t('pp.lab') }}</td><td>{{ lab.data.result }}</td></tr>
            <tr v-if="path"><td>{{ t('pp.holder') }}</td><td>{{ t('actor.' + path.owner) }}</td></tr>
          </table>
          <LotMap v-if="path" :planned="path.planned" :done="done" :pos="{ lat: pos.lat, lng: pos.lng }" :origin="path.origin" height="200px" />
          <div class="row">
            <router-link :to="`/v/${lot}`"><button>{{ t('scan.open') }}</button></router-link>
            <router-link :to="`/trip/${lot}`"><button>{{ t('pp.track') }}</button></router-link>
          </div>
        </div>
      </template>
    </template>

    <template v-else-if="tab === 'history'">
      <div v-if="!history.length" class="empty"><div class="big">🕘</div>{{ t('pin.empty') }}</div>
      <button v-for="id in history" :key="id" class="lotcard histbtn" @click="open(id); tab = 'scan'"><b class="mono">{{ id }}</b></button>
    </template>

    <template v-else>
      <div class="lotcard"><b>{{ t('app.pindai.name') }}</b><p class="small">{{ t('pin.about') }}</p></div>
    </template>
  </AppFrame>
</template>
