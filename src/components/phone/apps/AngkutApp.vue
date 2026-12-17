<script setup>
import { ref, computed, watch, defineAsyncComponent, reactive } from 'vue'
import QRCode from 'qrcode'
import { useChain, NEXT_STEP, TRIP_STEPS } from '../../../stores/chain'
import { ROUTES, ROUTE_OF_CARRIER } from '../../../lib/geo'
import { useDeviceApp } from '../../../lib/deviceApp'
import { paired, doorOf, setDoor, alertsOf, FIRMWARE } from '../../../lib/gateway'
import { t } from '../../../lib/i18n'
import { buzz } from '../../../lib/ui'
import AppFrame from '../AppFrame.vue'
import InboxPane from '../InboxPane.vue'
import OutboxPane from '../OutboxPane.vue'
import MePane from '../MePane.vue'
import JourneySteps from '../JourneySteps.vue'
const LotMap = defineAsyncComponent(() => import('../../LotMap.vue'))

// Angkut ("haul"): the driver's phone. It pairs with the vehicle's IoT gateway, runs the trip checklist and the trip,
// reports incidents, and hands the load to the port. The driver signs what the driver does; the gateway signs what it measures.
const props = defineProps({ dev: { type: String, default: 'A' } })
const c = useChain()
const d = reactive(useDeviceApp('angkut', props.dev))
const tab = ref('trip')

const route = computed(() => ROUTES[ROUTE_OF_CARRIER[d.me]])
const lot = computed(() => d.held[0] || '')
const trip = computed(() => (lot.value ? c.rt.trips[lot.value] : null))
const readings = computed(() => trip.value?.readings || [])
const last = computed(() => readings.value.at(-1))
const gw = computed(() => 'GW-' + String(d.me).slice(5))
const isPaired = computed(() => !!paired[d.me])
const door = computed(() => doorOf(lot.value))
const alerts = computed(() => alertsOf(readings.value, door.value))
const anchored = computed(() => !!lot.value && !!c.s.owners[lot.value])
const progress = computed(() => (trip.value ? Math.min(1, trip.value.i / TRIP_STEPS) : 0))
const done = computed(() => !!trip.value?.done && !trip.value.pending.length)
const etaMin = computed(() => (trip.value && route.value ? Math.round(((1 - progress.value) * routeKm()) / route.value.kmh * 60) : 0))
function routeKm() {
  const p = route.value.pts
  let km = 0
  for (let i = 1; i < p.length; i++) km += Math.hypot((p[i].lat - p[i - 1].lat) * 111, (p[i].lng - p[i - 1].lng) * 111)
  return km
}
const nextStop = computed(() => route.value.pts[Math.min(route.value.pts.length - 1, Math.floor(progress.value * (route.value.pts.length - 1)) + 1)].n)

// ---- Pairing (simulated Bluetooth) ----
const pairing = ref(false)
function pair() {
  pairing.value = true
  buzz(10)
  setTimeout(() => { paired[d.me] = true; pairing.value = false; buzz([20, 30, 20]); d.say(t('ang.paired', { gw: gw.value })) }, 2200)
}
function unpair() { paired[d.me] = false; if (trip.value) c.setRelay(lot.value, false) }
const relayOn = computed({
  get: () => !!trip.value?.relay,
  set: (v) => { if (trip.value) c.setRelay(lot.value, v) }
})

// ---- Load checklist, then the trip ----
const checks = ref({})
const okAll = computed(() => ['qr', 'seal', 'weight'].every((k) => checks.value[lot.value + k]))
const tick = (k) => { checks.value[lot.value + k] = !checks.value[lot.value + k] }
function startTrip() {
  if (c.startTrip(lot.value)) { buzz(25); d.say(t('ang.started')) }
}

// ---- Incidents the driver reports (signed by the driver, shown on the passport) ----
const INCIDENTS = [['lateDelivery', 'low', '⏱'], ['routeDeviation', 'med', '↪'], ['tempExcursion', 'high', '🌡']]
function report([code, sev]) {
  if (!lot.value) return
  c.reportIssue(lot.value, { code, sev })
  buzz(30)
  d.say(t('ang.reported'))
}

// ---- Handover to the port ----
const qr = ref('')
const offer = computed(() => c.s.offers.find((o) => o.lotId === lot.value))
watch(offer, async (o) => { qr.value = o ? await QRCode.toDataURL(`mpc://handover/${o.id.slice(0, 20)}?lot=${o.lotId}`, { margin: 1, width: 150 }) : '' }, { immediate: true })
function handToPort() { const o = c.offerHandover(lot.value); if (o) buzz(20) }
const acceptAsPort = () => { if (offer.value) c.acceptOffer(offer.value.id) } // demo shortcut when only one phone is open

const tabs = computed(() => [
  { id: 'trip', icon: '🚚', label: t('ang.tab.trip') },
  { id: 'gw', icon: '📟', label: t('ang.tab.gw'), badge: alerts.value.length || '' },
  { id: 'inbox', icon: '📡', label: t('fa.tab.receive'), badge: d.incoming.length || '' },
  { id: 'outbox', icon: '📤', label: t('fa.tab.outbox'), badge: d.waitingSync || '' },
  { id: 'me', icon: '👤', label: t('fa.tab.me') }
])
const next = computed(() => {
  if (d.incoming.length) return 'accept'
  if (!lot.value) return 'none'
  if (!trip.value) return anchored.value ? (okAll.value ? 'start' : 'check') : 'wait'
  if (done.value) return 'port'
  return 'drive'
})
</script>

<template>
  <AppFrame v-model="tab" :d="d" :tabs="tabs" pull="outbox">
    <!-- Trip -->
    <template v-if="tab === 'trip'">
      <div class="todaycard">
        <div class="kicker">{{ t('today.next') }}</div>
        <h3>{{ t('ang.na.' + next + '.t') }}</h3>
        <p class="small">{{ t('ang.na.' + next + '.d') }}</p>
        <button v-if="next === 'accept'" class="primary wide" @click="tab = 'inbox'">{{ t('na.go') }}</button>
      </div>

      <div v-if="lot" class="lotcard">
        <div class="row" style="justify-content:space-between"><b class="mono">{{ lot }}</b><span class="badge" :class="c.lastEvent(lot).status">{{ t('st2.' + c.lastEvent(lot).status) }}</span></div>
        <JourneySteps :lot="lot" />
      </div>

      <!-- before the trip: checklist -->
      <div v-if="lot && !trip" class="lotcard">
        <b>{{ t('ang.check.title') }}</b>
        <label class="small chk"><input type="checkbox" :checked="checks[lot + 'qr']" @change="tick('qr')" /> {{ t('ang.check.qr') }}</label>
        <label class="small chk"><input type="checkbox" :checked="checks[lot + 'seal']" @change="tick('seal')" /> {{ t('ang.check.seal') }}</label>
        <label class="small chk"><input type="checkbox" :checked="checks[lot + 'weight']" @change="tick('weight')" /> {{ t('ang.check.weight') }}</label>
        <button class="primary wide" :disabled="!okAll || !anchored" @click="startTrip">▶ {{ t('tn.start') }}</button>
        <p v-if="!anchored" class="small muted">{{ t('tn.wait') }}</p>
      </div>

      <!-- during the trip -->
      <div v-if="trip" class="lotcard">
        <div class="row" style="justify-content:space-between"><b>{{ route.name }}</b><span class="small muted">{{ t('trip.mode.' + route.mode) }}</span></div>
        <div class="meter"><div :style="{ width: progress * 100 + '%' }" class="VERIFIED"></div></div>
        <p class="small">{{ t('ang.next', { stop: nextStop, min: etaMin }) }}</p>
        <LotMap v-if="last" :planned="route.pts" :done="readings.map((r) => [r.lat, r.lng])" :pos="{ lat: last.lat, lng: last.lng }" height="190px" />
        <div class="small">{{ t('ang.via') }}: <b>{{ t('ang.via.' + (last ? last.via : 'idle')) }}</b></div>
        <b class="small">{{ t('ang.incident') }}</b>
        <div class="row">
          <button v-for="i in INCIDENTS" :key="i[0]" @click="report(i)">{{ i[2] }} {{ t('issue.' + i[0]) }}</button>
        </div>
      </div>

      <!-- arrival -->
      <div v-if="lot && done" class="lotcard">
        <b>{{ t('ang.port.title') }}</b>
        <div v-if="offer" class="offer">
          <img :src="qr" width="150" height="150" alt="QR" />
          <div class="small">{{ t('fa.waitingReceiver', { to: t('actor.' + offer.to) }) }}</div>
          <button class="link" @click="acceptAsPort">{{ t('ang.shortcut') }}</button>
        </div>
        <button v-else-if="NEXT_STEP[d.me]" class="primary wide" @click="handToPort">{{ t('fa.handoverTo', { to: t('actor.' + NEXT_STEP[d.me].to) }) }}</button>
      </div>
    </template>

    <!-- Gateway: pairing and the connection relay -->
    <template v-else-if="tab === 'gw'">
      <div class="lotcard">
        <div class="row" style="justify-content:space-between"><b>📟 {{ t('actor.' + gw) }}</b><span class="badge" :class="isPaired ? 'ok' : 'PHONE'">{{ isPaired ? t('ang.gw.paired') : t('ang.gw.unpaired') }}</span></div>
        <p class="small muted">{{ t('ang.gw.what') }}</p>
        <button v-if="!isPaired" class="primary wide" :disabled="pairing" @click="pair">{{ pairing ? t('ang.gw.pairing') : '🔗 ' + t('ang.gw.pair') }}</button>
        <template v-else>
          <table class="kvt">
            <tr><td>{{ t('tn.temp') }}</td><td>{{ last ? last.tempC + ' °C' : '—' }}</td></tr>
            <tr><td>{{ t('gw.humidity') }}</td><td>{{ last ? last.humidity + ' %' : '—' }}</td></tr>
            <tr><td>{{ t('gw.battery') }}</td><td>{{ last ? last.battery + ' %' : '—' }}</td></tr>
            <tr><td>{{ t('tn.seal') }}</td><td>
              <span :class="door === 'open' ? 'no' : 'yes'">{{ door === 'open' ? t('tn.sealOpen') : t('tn.sealOk') }}</span>
            </td></tr>
            <tr><td>{{ t('gw.fw') }}</td><td class="mono">{{ FIRMWARE }}</td></tr>
          </table>
          <label class="small chk"><input v-model="relayOn" type="checkbox" :disabled="!trip" /> {{ t('ang.relay') }}</label>
          <p class="small muted">{{ t('ang.relay.help') }}</p>
          <div class="row"><button v-if="lot" @click="setDoor(lot, door === 'open' ? 'closed' : 'open')">🚪 {{ t('tn.openDoor') }}</button><button class="link" @click="unpair">{{ t('ang.gw.unpair') }}</button></div>
        </template>
      </div>
      <div v-for="a in alerts" :key="a.k" class="lotcard alertcard">⚠ <b>{{ t('gw.alert.' + a.k) }}</b> <span v-if="a.v !== undefined" class="small">({{ a.v }})</span></div>
    </template>

    <InboxPane v-else-if="tab === 'inbox'" :d="d" @accepted="tab = 'trip'" />
    <OutboxPane v-else-if="tab === 'outbox'" :d="d" />
    <MePane v-else :d="d" />
  </AppFrame>
</template>
