<script setup>
import { ref, computed, watch, defineAsyncComponent, reactive } from 'vue'
import QRCode from 'qrcode'
import { useChain, ACTORS, NEXT_STEP, CARRIERS_OF, regionOfActor } from '../../../stores/chain'
import { short, hash } from '../../../lib/crypto'
import { useDeviceApp } from '../../../lib/deviceApp'
import { t } from '../../../lib/i18n'
import { hood, buzz, gps, pendingPhoto, missions } from '../../../lib/ui'
import AppFrame from '../AppFrame.vue'
import InboxPane from '../InboxPane.vue'
import OutboxPane from '../OutboxPane.vue'
import MePane from '../MePane.vue'
import JourneySteps from '../JourneySteps.vue'
import PhotoGps from '../PhotoGps.vue'
// Map-based tools load Leaflet only when opened.
const TreeScan = defineAsyncComponent(() => import('../TreeScan.vue'))
const SatView = defineAsyncComponent(() => import('../SatView.vue'))
const PlotWalk = defineAsyncComponent(() => import('../PlotWalk.vue'))

// Tani (farmer, cooperative) and Pengumpul (collector, mill, warehouse): the apps that move custody of a lot.
const props = defineProps({ appId: { type: String, required: true }, dev: { type: String, default: 'A' } })
const c = useChain()
const d = reactive(useDeviceApp(props.appId, props.dev))
const tab = ref('today')
const tool = ref('')
const kg = ref(1850)
const carrier = ref('')
const fix = ref(null)
const gpsState = ref('')
const photos = ref({})

const role = computed(() => d.role)
// Lots this person works on: a cooperative follows the plots it registered, everyone else the lots in their hands.
const mine = computed(() => (role.value === 'Coop'
  ? c.lotIds.filter((id) => c.lots[id][0].from === d.me && !c.lots[id][0].attack).reverse()
  : d.held))
const outgoing = (id) => c.s.offers.find((o) => o.lotId === id)
const isPlotOnly = (id) => c.lastEvent(id).type === 'PLOT'
const carriers = computed(() => CARRIERS_OF[d.me] || [])
watch(carriers, (v) => { if (!v.includes(carrier.value)) carrier.value = v[0] || '' }, { immediate: true })
const lastOf = (id) => c.lastEvent(id)

const qrs = ref({})
watch(() => c.s.offers.map((o) => o.id).join(), async () => {
  for (const o of c.s.offers) qrs.value[o.id] = await QRCode.toDataURL(`mpc://handover/${o.id.slice(0, 20)}?lot=${o.lotId}`, { margin: 1, width: 150 })
}, { immediate: true })

// ---- What to do next, in words a person can follow ----
const next = computed(() => {
  const lot = mine.value[0]
  if (role.value === 'Coop') return lot ? { k: 'coop.wait', tab: 'lots' } : { k: 'coop.register', tab: 'lots' }
  if (d.incoming.length) return { k: 'accept', tab: 'inbox' }
  if (!lot) return { k: role.value === 'Farmer' ? 'farmer.none' : 'wait.in', tab: 'lots' }
  if (role.value === 'Farmer' && isPlotOnly(lot)) return { k: 'farmer.harvest', tab: 'lots' }
  if (role.value === 'Processor' && !c.attestOf(lot)) return { k: 'mill.lab', tab: 'lots' }
  return outgoing(lot) ? { k: 'showqr', tab: 'lots' } : { k: 'handover', tab: 'lots' }
})
const focus = computed(() => mine.value[0] || '')

// ---- Actions ----
async function useGps() { gpsState.value = 'wait'; fix.value = await gps(); gpsState.value = fix.value ? 'ok' : 'none' }
async function registerPlot() {
  const r = await d.call('POST', '/api/plots', { coop: d.me, gps: fix.value })
  if (r) { buzz(25); missions.value.plot = true; d.say(t('na.done.plot')) }
}
function onPhoto(id, ev) {
  const f = ev.target.files?.[0]
  if (!f) return
  const rd = new FileReader()
  rd.onload = () => { photos.value[id] = { url: rd.result, hash: hash(String(rd.result)).slice(0, 16) } }
  rd.readAsDataURL(f)
}
async function recordHarvest(id) {
  const r = await d.call('POST', `/api/lots/${id}/harvest`, { kg: kg.value, photoHash: photos.value[id]?.hash ?? pendingPhoto.value?.hash })
  if (r) { buzz(25); missions.value.harvest = true; d.say(t('na.done.harvest')) }
}
function offer(id) {
  const o = c.offerHandover(id, role.value === 'Warehouse' ? carrier.value : null)
  if (o) { buzz(20); missions.value.offer = true; d.say(t('na.done.offer')) }
}
const inspectable = computed(() => c.lotIds.filter((id) => {
  const first = c.lots[id][0]
  if (first.attack || ACTORS[c.ownerOf(id)]?.role !== 'Farmer') return false
  return role.value === 'Farmer' ? c.ownerOf(id) === d.me : first.from === d.me
}))
function recordInspection({ lotId, obs }) { if (c.inspect(lotId, undefined, obs)) { buzz(25); d.say(t('pt.scan.saved')) } }
async function useBoundary(b) {
  const r = await d.call('POST', '/api/plots', { coop: d.me, gps: b.gps, extra: b.extra })
  if (r) { buzz(25); tool.value = ''; tab.value = 'lots'; missions.value.plot = true }
}
const home = computed(() => ({ lat: ACTORS[d.me]?.lat ?? 1.2, lng: ACTORS[d.me]?.lng ?? 124.8 }))
const tabs = computed(() => [
  { id: 'today', icon: '🏠', label: t('tab.today') },
  { id: 'lots', icon: '📦', label: t('fa.tab.lots'), badge: mine.value.length || '' },
  { id: 'inbox', icon: '📡', label: t('fa.tab.receive'), badge: d.incoming.length || '' },
  { id: 'outbox', icon: '📤', label: t('fa.tab.outbox'), badge: d.waitingSync || '' },
  { id: 'me', icon: '👤', label: t('fa.tab.me') }
])
const hasTools = computed(() => ['Coop', 'Farmer'].includes(role.value))
</script>

<template>
  <AppFrame v-model="tab" :d="d" :tabs="tabs" pull="outbox">
    <!-- Today: who I am, what to do next, where my lot is -->
    <template v-if="tab === 'today'">
      <div class="hero2">
        <div class="av big">{{ d.cfg.icon }}</div>
        <div><b>{{ t('actor.' + d.me) }}</b><div class="small">{{ t('job.' + role) }}</div></div>
      </div>
      <div class="todaycard">
        <div class="kicker">{{ t('today.next') }}</div>
        <h3>{{ t('na.' + next.k + '.t') }}</h3>
        <p class="small">{{ t('na.' + next.k + '.d') }}</p>
        <button class="primary wide" @click="tab = next.tab">{{ t('na.go') }}</button>
      </div>
      <div v-if="focus" class="lotcard">
        <div class="row" style="justify-content:space-between"><b class="mono">{{ focus }}</b><span class="badge" :class="lastOf(focus).status">{{ t('st2.' + lastOf(focus).status) }}</span></div>
        <JourneySteps :lot="focus" />
        <p class="small muted">{{ t('today.where', { step: t('step.' + lastOf(focus).step) }) }}</p>
      </div>
      <div v-if="hasTools" class="lotcard">
        <b>{{ t('today.tools') }}</b>
        <p class="small muted">{{ t('today.toolsD') }}</p>
        <div class="toolgrid">
          <button @click="tool = 'scan'; tab = 'tools'"><span>🌴</span>{{ t('pt.scan') }}</button>
          <button @click="tool = 'sat'; tab = 'tools'"><span>🛰️</span>{{ t('pt.sat') }}</button>
          <button v-if="role === 'Coop'" @click="tool = 'walk'; tab = 'tools'"><span>🥾</span>{{ t('pt.walk') }}</button>
          <button @click="tool = 'photo'; tab = 'tools'"><span>📷</span>{{ t('pt.photo') }}</button>
        </div>
      </div>
      <div class="lotcard">
        <b>{{ t('today.why') }}</b>
        <p class="small">{{ t('today.whyD') }}</p>
      </div>
    </template>

    <!-- My lots -->
    <template v-else-if="tab === 'lots'">
      <div v-if="role === 'Coop'" class="lotcard">
        <p class="small muted">{{ t('tani.coop.help') }}</p>
        <div class="row">
          <button @click="useGps">📍 {{ t('ui.gps') }}</button>
          <span class="small" :class="gpsState === 'none' ? 'no' : 'muted'">
            <template v-if="gpsState === 'wait'">{{ t('ui.gps.wait') }}</template>
            <template v-else-if="gpsState === 'ok'">{{ t('ui.gps.fix', { lat: fix.lat.toFixed(4), lng: fix.lng.toFixed(4), acc: fix.acc }) }}</template>
            <template v-else-if="gpsState === 'none'">{{ t('ui.gps.none') }}</template>
          </span>
        </div>
        <button class="primary wide" :disabled="d.busy" @click="registerPlot">{{ d.busy ? t('ui.saving') : '+ ' + t('fa.registerPlot') }}</button>
      </div>
      <div v-if="!mine.length" class="empty"><div class="big">📦</div>{{ t('lots.empty.' + role) }}</div>
      <div v-for="id in mine" :key="id" class="lotcard">
        <div class="row" style="justify-content:space-between">
          <b class="mono">{{ id }}</b>
          <span class="badge" :class="lastOf(id).status">{{ t('st2.' + lastOf(id).status) }}</span>
        </div>
        <div class="small muted">{{ t('step.' + lastOf(id).step) }} · {{ lastOf(id).kg || '—' }} kg</div>
        <JourneySteps :lot="id" />
        <div v-if="hood" class="mono muted hoodline">id {{ short(lastOf(id).id, 14) }} · data {{ short(lastOf(id).dataHash, 10) }} · sig {{ short(lastOf(id).sigFrom, 10) }}<template v-if="lastOf(id).block != null"> · #{{ lastOf(id).block }}</template></div>

        <p v-if="role === 'Coop'" class="small">{{ isPlotOnly(id) ? t('fa.awaitHarvest') : t('fa.plotDone') }}</p>

        <div v-else-if="role === 'Farmer' && isPlotOnly(id)" class="col">
          <p class="small muted">{{ t('tani.harvest.help') }}</p>
          <div class="row">
            <label class="photobtn">📷 {{ t('ui.photo') }}<input type="file" accept="image/*" capture="environment" hidden @change="onPhoto(id, $event)" /></label>
            <img v-if="photos[id]" :src="photos[id].url" class="thumb" alt="" />
            <span v-if="photos[id]" class="mono small">{{ t('ui.photo.hash') }} {{ photos[id].hash }}</span>
          </div>
          <div class="row">
            <input v-model.number="kg" type="number" min="1" class="inp" aria-label="kg" /> kg
            <button class="primary" :disabled="d.busy" @click="recordHarvest(id)">{{ d.busy ? t('ui.saving') : t('fa.recordHarvest') }}</button>
          </div>
        </div>

        <template v-else-if="NEXT_STEP[d.me] || role === 'Warehouse'">
          <p v-if="role === 'Processor' && !c.attestOf(id)" class="small">{{ t('na.mill.lab.d') }}</p>
          <template v-else>
            <div v-if="outgoing(id)" class="offer">
              <img :src="qrs[outgoing(id).id]" width="150" height="150" alt="QR" />
              <div class="small">{{ t('fa.waitingReceiver', { to: t('actor.' + outgoing(id).to) }) }}</div>
              <p class="small muted">{{ t('lots.qrHelp') }}</p>
              <button class="link" @click="c.declineOffer(outgoing(id).id)">{{ t('fa.cancel') }}</button>
            </div>
            <template v-else>
              <select v-if="role === 'Warehouse'" v-model="carrier" :aria-label="t('wn.carrier')"><option v-for="k in carriers" :key="k" :value="k">{{ t('actor.' + k) }}</option></select>
              <button class="primary wide" @click="offer(id)">{{ t('fa.handoverTo', { to: t('actor.' + (role === 'Warehouse' ? carrier : NEXT_STEP[d.me].to)) }) }}</button>
              <p class="small muted">{{ t('lots.offerHelp') }}</p>
            </template>
          </template>
        </template>
      </div>
    </template>

    <InboxPane v-else-if="tab === 'inbox'" :d="d" @accepted="tab = 'outbox'" />
    <OutboxPane v-else-if="tab === 'outbox'" :d="d" />
    <MePane v-else-if="tab === 'me'" :d="d" />

    <!-- Tools (Tani) -->
    <template v-else-if="tab === 'tools'">
      <button class="link" style="align-self:flex-start" @click="tab = 'today'; tool = ''">← {{ t('tab.today') }}</button>
      <TreeScan v-if="tool === 'scan'" :lots="inspectable" @record="recordInspection" />
      <SatView v-else-if="tool === 'sat'" :lat="home.lat" :lng="home.lng" :id="d.me" />
      <PlotWalk v-else-if="tool === 'walk'" :lat="home.lat" :lng="home.lng" @use="useBoundary" />
      <PhotoGps v-else />
    </template>
  </AppFrame>
</template>
