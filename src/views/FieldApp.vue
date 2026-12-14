<script setup>
import { ref, computed, watch } from 'vue'
import QRCode from 'qrcode'
import { useChain, ACTORS, NEXT_STEP, PUBKEYS, nodeOfActor } from '../stores/chain'
import { verify, short } from '../lib/crypto'
import { me } from '../lib/session'
import { t, logText } from '../lib/i18n'
import Toolbar from '../components/Toolbar.vue'

const c = useChain()
const tab = ref('lots')
const kg = ref(1850)
const busy = ref(false)
const people = computed(() => Object.fromEntries(Object.entries(ACTORS).filter(([, a]) => a.role !== 'Vehicle')))
const role = computed(() => ACTORS[me.value]?.role)
const node = computed(() => nodeOfActor(me.value))

// Lots this party can act on, depending on its role.
const myLots = computed(() => {
  if (!me.value) return []
  return c.lotIds.filter((id) => {
    const evs = c.lots[id]
    if (role.value === 'Coop') return evs[0].from === me.value
    if (role.value === 'Lab') return c.ownerOf(id) === 'MILL-03' && !c.attestOf(id)
    if (role.value === 'Buyer') return evs.every((e) => e.status === 'ANCHORED') && c.ownerOf(id) === 'PORT-01'
    return c.ownerOf(id) === me.value
  })
})
const incoming = computed(() => c.s.offers.filter((o) => o.to === me.value))
const outgoing = (id) => c.s.offers.find((o) => o.lotId === id)
const history = computed(() => c.s.events.filter((e) => e.from === me.value || e.to === me.value).slice().reverse())
const waitingSync = computed(() => c.s.events.filter((e) => e.status === 'PHONE').length)
const online = computed(() => c.s.link !== 'none')
const tripOf = (id) => c.rt.trips[id]

const qrs = ref({})
watch(() => c.s.offers.map((o) => o.id).join(), async () => {
  for (const o of c.s.offers) qrs.value[o.id] = await QRCode.toDataURL(`mpc://handover/${o.id.slice(0, 20)}?lot=${o.lotId}`, { margin: 1, width: 150 })
}, { immediate: true })

const isPlotOnly = (id) => c.lastEvent(id).type === 'PLOT'
const sigOk = (o) => verify(o.sigFrom, o.id, PUBKEYS[o.from])
const logout = () => { me.value = ''; tab.value = 'lots' }
const login = (id) => { me.value = id; tab.value = role.value === 'Buyer' ? 'lots' : incoming.value.length ? 'receive' : 'lots' }

function sync() {
  busy.value = true
  setTimeout(() => { c.syncHub(node.value); busy.value = false }, 600)
}
async function relay() {
  busy.value = true
  await c.sendBatch()
  busy.value = false
}
</script>

<template>
  <div class="phonewrap">
    <div class="appshell">
      <!-- Sign in -->
      <template v-if="!me">
        <div class="login">
          <div class="brand dark"><span class="logo"><i></i><i></i></span> Merah Putih Chain</div>
          <h2>{{ t('fa.login.title') }}</h2>
          <p class="small muted">{{ t('fa.login.sub') }}</p>
          <div class="people">
            <button v-for="(a, id) in people" :key="id" class="person" @click="login(id)">
              <span class="av">{{ id.slice(0, 2) }}</span>
              <span><b>{{ t('actor.' + id) }}</b><small>{{ t('role.' + a.role) }} · {{ id }}</small></span>
            </button>
          </div>
          <p class="small muted">🔒 {{ t('fa.login.secure') }}</p>
          <router-link to="/" class="small">← {{ t('con.portal') }}</router-link>
        </div>
      </template>

      <!-- Signed in -->
      <template v-else>
        <header class="apphead">
          <div>
            <b>{{ t('actor.' + me) }}</b>
            <div class="small">{{ t('role.' + role) }} · <span class="mono">{{ me }}</span></div>
          </div>
          <div class="pills">
            <span class="pill" :class="online ? 'on' : 'off'">{{ online ? t('fa.online') : t('fa.offline') }}</span>
            <span v-if="waitingSync" class="pill warn">{{ waitingSync }} ⟳</span>
          </div>
        </header>

        <div class="appbody">
          <!-- Lots -->
          <template v-if="tab === 'lots'">
            <button v-if="role === 'Coop'" class="primary wide" @click="c.registerPlot(me)">+ {{ t('fa.registerPlot') }}</button>
            <div v-if="!myLots.length" class="empty">
              <div class="big">📦</div>{{ t('fa.lots.empty.' + (role === 'Buyer' ? 'buyer' : role === 'Lab' ? 'lab' : 'any')) }}
            </div>
            <div v-for="id in myLots" :key="id" class="lotcard">
              <div class="row" style="justify-content:space-between">
                <b class="mono">{{ id }}</b>
                <span class="badge" :class="c.lastEvent(id).status">{{ t('st.' + c.lastEvent(id).status) }}</span>
              </div>
              <div class="small muted">{{ t('step.' + c.lastEvent(id).step) }} · {{ c.lastEvent(id).kg || '—' }} kg</div>

              <!-- Coop: waiting for the farmer -->
              <p v-if="role === 'Coop'" class="small">{{ isPlotOnly(id) ? t('fa.awaitHarvest') : t('fa.plotDone') }}</p>

              <!-- Farmer: record harvest -->
              <div v-else-if="role === 'Farmer' && isPlotOnly(id)" class="row">
                <input v-model.number="kg" type="number" min="1" class="inp" /> kg
                <button class="primary" @click="c.harvest(id, kg)">{{ t('fa.recordHarvest') }}</button>
              </div>

              <!-- Lab: attest -->
              <button v-else-if="role === 'Lab'" class="primary wide" @click="c.attest(id)">🧪 {{ t('fa.attestBtn') }}</button>

              <!-- Buyer / Port end of chain -->
              <template v-else-if="role === 'Buyer' || role === 'Port'">
                <p class="small">{{ t('fa.custodyDone') }}</p>
                <router-link :to="`/v/${id}`"><button class="wide">{{ t('fa.openPassport') }}</button></router-link>
              </template>

              <!-- Everyone else: offer the handover -->
              <template v-else-if="NEXT_STEP[me]">
                <div v-if="role === 'Carrier' && c.s.owners[id] === me" class="trip">
                  <button v-if="!tripOf(id)" class="wide" @click="c.startTrip(id)">🚚 {{ t('fa.trip.start') }}</button>
                  <div v-else class="small">🚚 {{ t('fa.trip.running', { i: tripOf(id).i, n: 30, p: tripOf(id).pending.length }) }}</div>
                </div>
                <div v-if="outgoing(id)" class="offer">
                  <img :src="qrs[outgoing(id).id]" width="150" height="150" alt="QR" />
                  <div class="small">{{ t('fa.waitingReceiver', { to: outgoing(id).to }) }}</div>
                  <button class="link" @click="c.declineOffer(outgoing(id).id)">{{ t('fa.cancel') }}</button>
                </div>
                <button v-else class="primary wide" @click="c.offerHandover(id)">{{ t('fa.handoverTo', { to: NEXT_STEP[me].to }) }}</button>
              </template>
            </div>
          </template>

          <!-- Receive -->
          <template v-if="tab === 'receive'">
            <div v-if="!incoming.length" class="empty"><div class="big">📡</div>{{ t('fa.rx.empty') }}</div>
            <div v-for="o in incoming" :key="o.id" class="lotcard">
              <b>{{ t('fa.rx.from') }} {{ o.from }}</b>
              <table class="kvt">
                <tr><td>Lot</td><td class="mono">{{ o.lotId }}</td></tr>
                <tr><td>{{ t('hub.step') }}</td><td>{{ t('step.' + o.step) }}</td></tr>
                <tr v-for="(v, k) in o.data" :key="k"><td>{{ k }}</td><td class="mono">{{ typeof v === 'object' ? '…' : v }}</td></tr>
                <tr><td>GPS</td><td class="mono">{{ o.lat }}, {{ o.lng }}</td></tr>
              </table>
              <div class="small" :class="sigOk(o) ? 'yes' : 'no'">{{ sigOk(o) ? '✔ ' + t('fa.rx.sigok') : '✘ ' + t('fa.rx.sigbad') }}</div>
              <div class="row" style="margin-top:8px">
                <button class="primary" :disabled="!sigOk(o)" @click="c.acceptOffer(o.id); tab = 'outbox'">{{ t('fa.rx.accept') }}</button>
                <button @click="c.declineOffer(o.id)">{{ t('fa.rx.decline') }}</button>
              </div>
            </div>
            <p class="small muted">{{ t('fa.rx.hint') }}</p>
          </template>

          <!-- Outbox -->
          <template v-if="tab === 'outbox'">
            <div class="lotcard">
              <b>{{ t('fa.ob.sync') }}</b>
              <p class="small muted">{{ t('fa.ob.note', { node: t('node.' + node) }) }}</p>
              <div class="row">
                <button class="primary" :disabled="busy || !waitingSync" @click="sync">{{ busy ? '…' : t('fa.ob.syncBtn', { node: t('node.' + node) }) }}</button>
                <button :disabled="busy || !c.summary.hub" @click="relay">{{ t('fa.ob.relay') }}</button>
              </div>
              <p v-if="!online" class="small" style="color:var(--warn)">{{ t('hub.nolink') }}</p>
            </div>
            <div v-if="!history.length" class="empty"><div class="big">📤</div>{{ t('fa.ob.empty') }}</div>
            <div v-for="e in history" :key="e.id" class="lotcard slim">
              <div class="row" style="justify-content:space-between">
                <span><b>{{ t('step.' + e.step) }}</b> <span class="mono small">{{ e.lotId }}</span></span>
                <span class="badge" :class="e.status">{{ t('st.' + e.status) }}</span>
              </div>
              <div class="small muted">{{ e.from }} → {{ e.to }} · <span class="mono">{{ short(e.id, 10) }}</span></div>
            </div>
          </template>

          <!-- Me -->
          <template v-if="tab === 'me'">
            <div class="lotcard">
              <table class="kvt">
                <tr><td>{{ t('dash.id') }}</td><td class="mono">{{ me }}</td></tr>
                <tr><td>{{ t('dash.role') }}</td><td>{{ t('role.' + role) }}</td></tr>
                <tr><td>{{ t('fa.me.key') }}</td><td class="mono">{{ short(PUBKEYS[me], 22) }}</td></tr>
                <tr><td>{{ t('fa.me.store') }}</td><td>{{ t('fa.me.storeVal') }}</td></tr>
                <tr><td>{{ t('fa.me.node') }}</td><td>{{ t('node.' + node) }}</td></tr>
              </table>
            </div>
            <div class="lotcard"><Toolbar />
              <label class="small" style="display:flex;gap:6px;align-items:center"><input v-model="c.rt.range" type="checkbox" /> {{ t('fa.me.range') }}</label>
              <div class="small muted">{{ t('fa.me.rangeHint') }}</div>
            </div>
            <div class="lotcard">
              <b>{{ t('dash.activity') }}</b>
              <div class="log"><div v-for="(l, i) in c.s.log.slice(0, 8)" :key="i" :class="l.kind">{{ logText(l) }}</div></div>
            </div>
            <button class="wide" @click="logout">{{ t('fa.me.logout') }}</button>
            <router-link to="/" class="small">← {{ t('con.portal') }}</router-link>
          </template>
        </div>

        <nav class="tabbar">
          <button :class="{ on: tab === 'lots' }" @click="tab = 'lots'"><span>📦</span>{{ t('fa.tab.lots') }}</button>
          <button :class="{ on: tab === 'receive' }" @click="tab = 'receive'"><span>📡</span>{{ t('fa.tab.receive') }}<b v-if="incoming.length">{{ incoming.length }}</b></button>
          <button :class="{ on: tab === 'outbox' }" @click="tab = 'outbox'"><span>📤</span>{{ t('fa.tab.outbox') }}<b v-if="waitingSync">{{ waitingSync }}</b></button>
          <button :class="{ on: tab === 'me' }" @click="tab = 'me'"><span>👤</span>{{ t('fa.tab.me') }}</button>
        </nav>
      </template>
    </div>
  </div>
</template>
