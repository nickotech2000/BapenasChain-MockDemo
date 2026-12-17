<script setup>
import { ref, computed, watch, defineAsyncComponent } from 'vue'
import { useChain } from '../../stores/chain'
import { ROUTES, ROUTE_OF_CARRIER } from '../../lib/geo'
import { doors, paired, raised, alertsOf, FIRMWARE } from '../../lib/gateway'
import { t } from '../../lib/i18n'

// The vehicle's IoT gateway as an operator sees it: sensors, uplink path, rule alerts, health and fault injection.
// It has no user of its own: it signs readings with its device key. The driver's phone (Angkut app) pairs with it.
const LotMap = defineAsyncComponent(() => import('../../components/LotMap.vue'))
const props = defineProps({ device: { type: String, required: true } }) // a carrier id, e.g. CARR-41
const c = useChain()

const route = computed(() => ROUTES[ROUTE_OF_CARRIER[props.device]])
const gw = computed(() => 'GW-' + props.device.slice(5))
const mine = computed(() => c.lotIds.filter((id) => c.ownerOf(id) === props.device))
const lot = ref('')
watch(mine, (m) => { if (!m.includes(lot.value)) lot.value = m[0] || '' }, { immediate: true })
const startable = computed(() => !!lot.value && !!c.s.owners[lot.value])
const trip = computed(() => (lot.value ? c.rt.trips[lot.value] : null))
const readings = computed(() => trip.value?.readings || [])
const last = computed(() => readings.value.at(-1))
const door = computed(() => doors[lot.value] || 'closed')
const alerts = computed(() => alertsOf(readings.value, door.value))
const via = computed(() => last.value?.via || 'idle')

function spark(key, lo, hi) {
  const r = readings.value.slice(-30)
  if (r.length < 2) return ''
  return r.map((x, i) => `${(i / (r.length - 1)) * 240},${60 - ((x[key] - lo) / (hi - lo)) * 56}`).join(' ')
}
const tempLine = computed(() => spark('tempC', 24, 42))
const planned = computed(() => route.value.pts)
const pos = computed(() => (last.value ? { lat: last.value.lat, lng: last.value.lng } : { lat: route.value.pts[0].lat, lng: route.value.pts[0].lng }))
const done = computed(() => readings.value.map((r) => [r.lat, r.lng]))

// Turn a rule alert into a signed issue record on the chain (once per alert type).
const canRaise = (a) => a.code && !raised[lot.value + ':' + a.code]
function raise(a) {
  c.reportIssue(lot.value, { code: a.code, sev: a.sev, who: 'GW' })
  raised[lot.value + ':' + a.code] = true
}
const heat = computed({ get: () => !!trip.value?.heat, set: (v) => c.setHeat(lot.value, v) })
const openDoor = () => { doors[lot.value] = door.value === 'open' ? 'closed' : 'open' }
</script>

<template>
  <div class="grid g2">
    <section class="devcard">
      <h3>📟 {{ t('tn.title') }} <span class="mono small">{{ gw }} · fw {{ FIRMWARE }}</span></h3>
      <p v-if="!lot" class="small muted">{{ t('tn.none') }}</p>
      <div class="col">
        <div v-if="lot" class="row">
          <label class="small" for="tlot">{{ t('trip.lot') }}</label>
          <select id="tlot" v-model="lot"><option v-for="id in mine" :key="id" :value="id">{{ id }}</option></select>
          <button v-if="!trip" class="primary" :disabled="!startable" @click="c.startTrip(lot)">🚚 {{ t('tn.start') }}</button>
        </div>
        <p v-if="lot && !trip && !startable" class="small muted">{{ t('tn.wait') }}</p>

        <div class="gauges">
          <div><div class="small muted">{{ t('tn.temp') }}</div><b class="stat" :style="{ color: last && last.tempC > 35 ? 'var(--red)' : '' }">{{ last ? last.tempC : '—' }}°</b></div>
          <div><div class="small muted">{{ t('gw.humidity') }}</div><b class="stat">{{ last ? last.humidity : '—' }}%</b></div>
          <div><div class="small muted">{{ t('gw.battery') }}</div><b class="stat" :style="{ color: last && last.battery < 20 ? 'var(--red)' : '' }">{{ last ? last.battery : '—' }}%</b></div>
          <div><div class="small muted">{{ t('gw.shock') }}</div><b>{{ last ? last.shockG + ' g' : '—' }}</b></div>
          <div><div class="small muted">{{ t('tn.seal') }}</div><b :class="door === 'open' ? 'no' : 'yes'">{{ door === 'open' ? t('tn.sealOpen') : t('tn.sealOk') }}</b></div>
          <div><div class="small muted">{{ t('tn.speed') }}</div><b>{{ trip && !trip.done ? route.kmh : 0 }} km/h</b></div>
        </div>
        <svg v-if="tempLine" viewBox="0 0 240 60" class="spark" role="img" :aria-label="t('tn.temp')"><line x1="0" x2="240" :y1="60 - ((35 - 24) / 18) * 56" :y2="60 - ((35 - 24) / 18) * 56" stroke="#c8102e55" stroke-dasharray="4 4" /><polyline :points="tempLine" fill="none" stroke="#c8102e" stroke-width="2" /></svg>

        <h4 style="margin:10px 0 4px">{{ t('gw.uplink') }}</h4>
        <svg viewBox="0 0 420 70" class="uplink" role="img" :aria-label="t('gw.uplink')">
          <g class="ubox"><rect x="4" y="18" width="84" height="34" rx="8" /><text x="46" y="40">📟 {{ gw }}</text></g>
          <g class="ubox" :class="{ off: !paired[device] }"><rect x="168" y="2" width="84" height="30" rx="8" /><text x="210" y="22">📱 {{ t('gw.phone') }}</text></g>
          <g class="ubox"><rect x="332" y="18" width="84" height="34" rx="8" /><text x="374" y="40">🏭 {{ t('nodes.transport') }}</text></g>
          <path d="M88 35 L332 35" class="uline" :class="{ on: via === 'cellular' }" />
          <path d="M88 30 L168 20 M252 20 L332 30" class="uline" :class="{ on: via === 'phone' }" />
          <text x="210" y="62" class="ulabel">{{ t('gw.via.' + via) }}</text>
        </svg>
        <p class="small muted">{{ t('gw.uplinkHelp') }}</p>

        <h4 style="margin:10px 0 4px">{{ t('gw.rules') }}</h4>
        <p v-if="!alerts.length" class="small yes">✔ {{ t('gw.allOk') }}</p>
        <div v-for="a in alerts" :key="a.k" class="small alertrow">
          ⚠ <b>{{ t('gw.alert.' + a.k) }}</b><span v-if="a.v !== undefined"> ({{ a.v }})</span>
          <button v-if="canRaise(a)" class="small" @click="raise(a)">⛓ {{ t('gw.raise') }}</button>
          <span v-else-if="a.code" class="small muted">✔ {{ t('gw.raised') }}</span>
        </div>

        <h4 style="margin:10px 0 4px">{{ t('gw.faults') }}</h4>
        <div class="row">
          <button :disabled="!lot" @click="openDoor">🚪 {{ t('tn.openDoor') }}</button>
          <label class="small"><input v-model="heat" type="checkbox" :disabled="!trip" /> 🌡 {{ t('gw.heat') }}</label>
        </div>
        <p class="small muted">{{ t('tn.pending') }}: {{ trip?.pending.length ?? 0 }} · {{ t('gw.paired') }}: {{ paired[device] ? '✔' : '—' }} · {{ route.name }}</p>
      </div>
    </section>
    <section class="devcard">
      <LotMap :planned="planned" :done="done" :pos="pos" height="360px" />
      <h4 style="margin:10px 0 4px">{{ t('tn.readings') }}</h4>
      <table v-if="readings.length">
        <tr><th>#</th><th>GPS</th><th>°C</th><th>%</th><th>via</th></tr>
        <tr v-for="r in readings.slice(-5).reverse()" :key="r.i"><td>{{ r.i }}</td><td class="mono">{{ r.lat }}, {{ r.lng }}</td><td>{{ r.tempC }}</td><td>{{ r.battery }}</td><td>{{ r.via === 'cellular' ? '📶' : r.via === 'phone' ? '📱' : '⏳' }}</td></tr>
      </table>
    </section>
  </div>
</template>
