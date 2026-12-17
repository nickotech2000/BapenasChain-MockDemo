<script setup>
import { computed, ref } from 'vue'
import { useChain, NODE_PUBS, NODE_DEFS, BLOCK_MS } from '../stores/chain'
import { hash, canonical, verify, short } from '../lib/crypto'
import { t, logText } from '../lib/i18n'
import NodeMap from '../components/NodeMap.vue'

const c = useChain()
const lotSel = ref('')
const tNode = ref('village')
const tVal = ref(1)

// Schematic topology (not to scale). Packets travel along straight lines between these points.
const P = {
  village: [190, 70], village2: [190, 170], village3: [190, 270], village4: [190, 470], transport: [190, 390],
  partnerA: [440, 70], partnerB: [440, 170], partnerC: [440, 270], lab: [440, 360], lab2: [440, 440],
  main: [815, 250]
}
for (const id of NODE_DEFS.map((d) => d.id)) P['ph:' + id] = [P[id][0] - 128, P[id][1]]
const vpos = (i) => [740 + (i % 2) * 150, 150 + Math.floor(i / 2) * 82]
const edges = [['village', 'partnerA'], ['village2', 'partnerA'], ['village3', 'partnerC'], ['transport', 'partnerB'], ['village4', 'partnerB'], ['lab', 'partnerA'], ['partnerA', 'main'], ['partnerB', 'main'], ['partnerC', 'main'], ['lab2', 'main']]
const now = computed(() => c.rt.now)
const live = computed(() => c.rt.packets.filter((p) => P[p.from] && P[p.to] && now.value >= p.t0 && now.value < p.t0 + p.dur + 250).map((p) => {
  const f = Math.min(1, (now.value - p.t0) / p.dur)
  const [x1, y1] = P[p.from], [x2, y2] = P[p.to]
  return { id: p.id, kind: p.kind, x: x1 + (x2 - x1) * f, y: y1 + (y2 - y1) * f }
}))
const top = computed(() => c.height)
const head = (id) => c.rt.heads[id] ?? top.value
const nodes = computed(() => NODE_DEFS.map((d) => ({
  ...d, up: c.isUp(d.id), link: c.effectiveLink(d.id), head: head(d.id), lag: top.value - head(d.id),
  queue: c.s.events.filter((e) => e.node === d.id && e.status === 'HUB').length, sent: c.s.sent[d.id] ?? 0
})))
const validators = computed(() => c.s.validators.map((v, i) => ({ ...v, i, head: head('v' + i), lag: top.value - head('v' + i) })))

const roundPct = computed(() => Math.min(100, ((now.value - c.rt.roundStart) / BLOCK_MS) * 100))
const mempool = computed(() => c.s.mempool.map((tx) => {
  const eta = Math.max(0, (tx.arrivesAt - now.value) / 1000)
  const state = eta > 0 ? 'inflight' : tx.wait ? 'wait.' + tx.wait : c.quorumOk ? 'ready' : 'stalled'
  return { tx, eta, state }
}))
const blocks = computed(() => [...c.s.blocks].reverse().slice(0, 5))
const txMsg = (x) => hash(canonical({ node: x.node, nonce: x.nonce, root: x.root }))
const relayOk = (x) => verify(x.sig, txMsg(x), NODE_PUBS[x.node])

// Live shipment: the vehicle gateway streams signed readings while the lot is with the carrier.
const carrierLots = computed(() => c.lotIds.filter((id) => c.ownerOf(id) === 'CARR-21' && c.s.owners[id] === 'CARR-21'))
const tripLot = computed(() => Object.keys(c.rt.trips).at(-1) || '')
const trip = computed(() => c.rt.trips[tripLot.value])
const readings = computed(() => (trip.value ? trip.value.readings.slice(-5).reverse() : []))
const telemetryEvents = computed(() => c.s.events.filter((e) => e.type === 'TELEMETRY' && e.lotId === tripLot.value))
const pos = computed(() => ({ x: 40 + (trip.value ? trip.value.i / 30 : 0) * 520, y: 40 }))
</script>

<template>
  <div class="grid">
    <div class="card dark">
      <div class="kicker" style="color:#9fd3da">{{ t('live.kicker') }}</div>
      <h1 style="color:#fff">{{ t('live.title') }}</h1>
      <p>{{ t('live.lead') }}</p>
      <div class="row livebar">
        <span class="stat2"><b>#{{ c.height }}</b><small>{{ t('live.height') }}</small></span>
        <span class="stat2"><b>{{ c.rt.round }}</b><small>{{ t('live.round') }}</small></span>
        <span class="stat2"><b>{{ c.liveCount }}/{{ c.nVal }}</b><small>{{ t('live.validators') }}</small></span>
        <span class="stat2"><b>{{ nodes.length + c.nVal }}</b><small>{{ t('live.nodes') }}</small></span>
        <span class="stat2"><b>{{ c.s.mempool.length }}</b><small>{{ t('live.mempool') }}</small></span>
        <span class="stat2"><b>{{ t('live.phase.' + c.rt.phase) }}</b><small>QBFT</small></span>
      </div>
      <div class="roundbar"><div :style="{ width: roundPct + '%' }"></div></div>
      <div class="row" style="margin-top:10px">
        <label class="sw"><input v-model="c.rt.auto" type="checkbox" /> {{ t('live.auto') }}</label>
        <label class="sw"><input v-model="c.rt.range" type="checkbox" /> {{ t('live.range') }}</label>
        <button class="primary" @click="c.runMultiVillage()">{{ t('live.multi') }}</button>
        <button v-if="c.rt.running" class="dark" style="border-color:#fff" @click="c.stop()">⏹ {{ t('chain.stop') }}</button>
        <button v-else class="primary" @click="c.resume()">▶ {{ t('chain.resume') }}</button>
        <label class="sw"><input v-model="c.rt.chaos" type="checkbox" /> 🌪 {{ t('chaos.label') }}</label>
        <button class="dark" style="border-color:#fff" @click="c.restart()">↺ {{ t('chain.restart') }}</button>
      </div>
      <p v-if="!c.rt.running" class="stallnote">⏹ {{ t('chain.stoppedmsg') }}</p>
      <p class="small" style="color:#9fb0cf">{{ t('live.multiHint') }}</p>
      <p v-if="c.rt.stalled" class="stallnote">⚠ {{ t('live.stalled') }}</p>
    </div>

    <div class="card"><NodeMap /></div>

    <div class="card">
      <h2>🛡 {{ t('heal.title') }}</h2>
      <p class="small muted">{{ t('heal.lead') }}</p>
      <p v-if="c.rt.chaos" class="small" style="color:var(--red)">🌪 {{ t('chaos.on', { n: c.rt.chaosN }) }}</p>
      <div class="row">
        <select v-model="tNode"><option v-for="d in nodes" :key="d.id" :value="d.id">{{ t('node.' + d.id) }}</option></select>
        <button @click="c.tamperNode(tNode)">{{ t('heal.btn.node') }}</button>
        <select v-model.number="tVal"><option v-for="v in validators" :key="v.i" :value="v.i">V{{ v.i + 1 }}</option></select>
        <button @click="c.tamperValidator(tVal)">{{ t('heal.btn.val') }}</button>
        <button @click="c.tamperBlock(c.height)" :disabled="c.height < 1">{{ t('heal.btn.block') }}</button>
      </div>
      <div v-for="h in c.rt.heal" :key="h.id" class="healrow">
        <div class="row" style="justify-content:space-between">
          <b>{{ t('heal.k.' + h.kind) }} {{ h.kind === 'validator' ? 'V' + (h.ref + 1) : h.kind === 'block' ? '#' + h.ref : h.kind === 'record' ? h.lot : t('node.' + h.ref) }}</b>
          <span class="badge" :class="h.stage === 'healed' ? 'ANCHORED' : h.stage === 'detected' ? 'HUB' : 'ALERT'">{{ t('heal.s.' + h.stage) }}</span>
        </div>
        <div class="steps"><span :class="{ on: true }">① {{ t('heal.s.tampered') }}</span><span :class="{ on: h.stage !== 'tampered' }">② {{ t('heal.s.detected') }}</span><span :class="{ on: h.stage === 'healed' }">③ {{ t('heal.s.healed') }}</span></div>
        <p class="small">{{ t('heal.how.' + h.kind) }}</p>
        <p class="small rec">💡 {{ t('heal.rec.' + h.kind) }}</p>
      </div>
      <p v-if="!c.rt.heal.length" class="small muted">{{ t('heal.none') }}</p>
    </div>


    <div class="card">
      <h2>{{ t('live.topo') }}</h2>
      <p class="small muted">{{ t('live.nodesLead') }}</p>
      <svg viewBox="0 0 960 500" class="topo" role="img" :aria-label="t('live.topo')">
        <line v-for="(e, i) in edges" :key="i" :x1="P[e[0]][0]" :y1="P[e[0]][1]" :x2="P[e[1]][0]" :y2="P[e[1]][1]" class="edge" />
        <rect x="690" y="100" width="260" height="330" rx="14" class="mainbox" />
        <text x="820" y="124" text-anchor="middle" class="nodetxt">{{ t('live.main') }}</text>
        <g v-for="n in nodes" :key="n.id" class="node" @click="c.toggleNode(n.id)">
          <text :x="P['ph:' + n.id][0]" :y="P['ph:' + n.id][1] + 6" text-anchor="middle" class="phone">📱</text>
          <rect :x="P[n.id][0] - 62" :y="P[n.id][1] - 22" width="124" height="44" rx="9" :class="['nodebox', { off: !n.up }]" />
          <text :x="P[n.id][0]" :y="P[n.id][1] - 4" text-anchor="middle" class="nodetxt">{{ t('node.' + n.id) }}</text>
          <text :x="P[n.id][0]" :y="P[n.id][1] + 12" text-anchor="middle" class="nodesub" :class="{ lagging: n.lag > 0 || !n.up }">T{{ n.tier }} · #{{ n.head }}{{ n.up ? '' : ' ✕' }}</text>
        </g>
        <g v-for="v in validators" :key="'v' + v.i" class="node" @click="c.toggleValidator(v.i)">
          <rect :x="vpos(v.i)[0] - 62" :y="vpos(v.i)[1] - 22" width="124" height="44" rx="9" :class="['nodebox', 'val', { off: !v.up }]" />
          <text :x="vpos(v.i)[0]" :y="vpos(v.i)[1] - 4" text-anchor="middle" class="nodetxt">{{ v.i < 4 ? t('val.' + v.i) : v.name }}</text>
          <text :x="vpos(v.i)[0]" :y="vpos(v.i)[1] + 12" text-anchor="middle" class="nodesub" :class="{ lagging: v.lag > 0 || !v.up }">{{ v.founder ? '★ ' : '' }}T1 · #{{ v.head }}{{ v.up ? '' : ' ✕' }}</text>
        </g>
        <circle v-for="p in live" :key="p.id" :cx="p.x" :cy="p.y" r="6" :class="'pk ' + p.kind" />
      </svg>
      <div class="legend small">
        <span><i class="pk data"></i>{{ t('live.l.data') }}</span><span><i class="pk tx"></i>{{ t('live.l.tx') }}</span><span><i class="pk receipt"></i>{{ t('live.l.receipt') }}</span>
      </div>
    </div>

    <div class="card" style="overflow-x:auto">
      <h2>{{ t('live.nodes') }}</h2>
      <table>
        <tr><th>{{ t('live.col.node') }}</th><th>{{ t('live.col.tier') }}</th><th>{{ t('live.col.status') }}</th><th>{{ t('live.col.link') }}</th><th>{{ t('live.col.queue') }}</th><th>{{ t('live.col.sent') }}</th><th>{{ t('live.col.head') }}</th><th>{{ t('live.col.lag') }}</th><th></th></tr>
        <tr v-for="v in validators" :key="'v' + v.i">
          <td>{{ v.i < 4 ? t('val.' + v.i) : v.name }} <span class="small muted">{{ t('live.validatorRow') }}{{ v.founder ? ' ★' : '' }}</span></td><td>T1</td>
          <td :class="v.up ? 'yes' : 'no'">{{ v.up ? t('live.up') : t('live.down') }}</td><td>—</td><td>—</td><td>—</td><td>#{{ v.head }}</td><td>{{ v.lag }}</td>
          <td><button class="link" @click="c.toggleValidator(v.i)">{{ t('live.switch') }}</button></td>
        </tr>
        <tr v-for="n in nodes" :key="n.id">
          <td>{{ t('node.' + n.id) }}<span v-if="n.observer" class="small muted"> (observer)</span></td><td>T{{ n.tier }}</td>
          <td :class="n.up ? 'yes' : 'no'">{{ n.up ? t('live.up') : t('live.down') }}</td><td>{{ t('link.' + n.link) }}</td>
          <td>{{ n.queue }}</td><td>{{ n.sent }}</td><td>#{{ n.head }}</td><td :class="n.lag ? 'no' : ''">{{ n.lag }}</td>
          <td><button class="link" @click="c.toggleNode(n.id)">{{ t('live.switch') }}</button></td>
        </tr>
      </table>
    </div>

    <div class="grid g2">
      <div class="card">
        <h2>{{ t('live.mempool') }}</h2>
        <p class="small muted">{{ t('live.mempoolNote') }}</p>
        <table>
          <tr><th>{{ t('hub.node') }}</th><th>nonce</th><th>{{ t('led.events') }}</th><th>{{ t('hub.status') }}</th></tr>
          <tr v-if="!mempool.length"><td colspan="4" class="muted">{{ t('live.mempoolEmpty') }}</td></tr>
          <tr v-for="m in mempool" :key="m.tx.id">
            <td class="small">{{ t('node.' + m.tx.node) }}</td><td>{{ m.tx.nonce }}</td><td>{{ m.tx.eventIds.length }}</td>
            <td><span class="badge" :class="m.state === 'ready' ? 'ANCHORED' : m.state.startsWith('wait') || m.state === 'stalled' ? 'PHONE' : 'HUB'">
              {{ m.state === 'inflight' ? t('live.tx.inflight', { s: m.eta.toFixed(1) }) : t('live.tx.' + m.state) }}</span></td>
          </tr>
        </table>
        <h2 style="margin-top:14px">{{ t('dash.activity') }}</h2>
        <div class="log"><div v-for="(l, i) in c.s.log.slice(0, 12)" :key="i" :class="l.kind"><span class="muted">{{ l.t }}</span> {{ logText(l) }}</div></div>
      </div>

      <div class="card">
        <h2>{{ t('live.blocks') }}</h2>
        <div v-for="b in blocks" :key="b.height" class="blk">
          <div class="row" style="justify-content:space-between">
            <b>#{{ b.height }}</b>
            <span class="small mono">{{ short(b.hash, 10) }}</span>
            <span class="small">{{ b.seals.length }} {{ t('led.seals').toLowerCase() }}</span>
            <span :class="c.blockValid(b) ? 'yes' : 'no'">{{ c.blockValid(b) ? '✔' : '✘' }}</span>
          </div>
          <div v-if="b.height === 0" class="small muted">{{ t('live.genesis') }}</div>
          <div v-for="x in b.txList" :key="x.id" class="small txline">
            {{ t('node.' + x.node) }} · nonce {{ x.nonce }} · <span :class="relayOk(x) ? 'yes' : 'no'">{{ t('live.relaysig') }} {{ relayOk(x) ? '✔' : '✘' }}</span>
            · {{ t('live.validated', { ok: x.ok, n: x.n }) }}
          </div>
        </div>
      </div>
    </div>

    <div class="card">
      <h2>{{ t('live.trip.title') }}</h2>
      <p class="small muted">{{ t('live.trip.lead') }}</p>
      <div class="row">
        <select v-model="lotSel"><option value="">{{ t('live.trip.pick') }}</option><option v-for="id in carrierLots" :key="id" :value="id">{{ id }}</option></select>
        <button class="primary" :disabled="!lotSel || !!c.rt.trips[lotSel]" @click="c.startTrip(lotSel)">{{ t('live.trip.start') }}</button>
        <span v-if="!carrierLots.length" class="small muted">{{ t('live.trip.none') }}</span>
      </div>
      <div v-if="trip" style="margin-top:12px">
        <svg viewBox="0 0 600 84" class="route">
          <line x1="40" y1="40" x2="560" y2="40" class="rline" />
          <line x1="226" y1="40" x2="394" y2="40" class="rgap" />
          <text x="310" y="26" text-anchor="middle" class="rtxt">{{ t('live.trip.gap') }}</text>
          <text x="40" y="72" class="rtxt">WH-09</text><text x="560" y="72" text-anchor="end" class="rtxt">PORT-01</text>
          <circle :cx="pos.x" :cy="pos.y" r="9" class="truck" />
        </svg>
        <div class="row small">
          <b class="mono">{{ tripLot }}</b>
          <span>{{ t('live.trip.progress', { i: trip.i, n: 30 }) }}</span>
          <span class="badge" :class="trip.pending.length ? 'PHONE' : 'ANCHORED'">{{ t('live.trip.pending', { n: trip.pending.length }) }}</span>
          <span class="badge ANCHORED">{{ t('live.trip.anchored', { a: telemetryEvents.filter((e) => e.status === 'ANCHORED').length, n: telemetryEvents.length }) }}</span>
          <span v-if="trip.done" class="yes">{{ t('live.trip.done') }}</span>
        </div>
        <table style="margin-top:8px">
          <tr><th>#</th><th>GPS</th><th>°C</th><th>{{ t('live.trip.cov') }}</th><th>{{ t('ver.h.sigFromOk') }}</th></tr>
          <tr v-for="r in readings" :key="r.i"><td>{{ r.i }}</td><td class="mono">{{ r.lat }}, {{ r.lng }}</td><td>{{ r.tempC }}</td>
            <td :class="r.cov ? 'yes' : 'no'">{{ r.cov ? '▮▮▮' : '✕' }}</td><td class="mono">{{ r.sig }}</td></tr>
        </table>
      </div>
    </div>
  </div>
</template>

<style scoped>
.healrow { border-top: 1px dashed var(--line); margin-top: 10px; padding-top: 8px; } .steps { display: flex; gap: 8px; flex-wrap: wrap; margin: 6px 0; } .steps span { background: #e0dccf; border-radius: 99px; padding: 3px 10px; font-size: .8rem; } .steps span.on { background: var(--teal); color: #fff; } .rec { background: #e8f4ee; border-radius: 8px; padding: 6px 10px; }
.livebar { gap: 22px; margin-top: 8px; } .stat2 { display: flex; flex-direction: column; } .stat2 b { font: 700 1.5rem Georgia, serif; color: #fff; } .stat2 small { color: #9fb0cf; }
.roundbar { height: 6px; background: #ffffff25; border-radius: 99px; margin-top: 10px; overflow: hidden; } .roundbar div { height: 100%; background: #9fd3da; transition: width .1s linear; }
.sw { color: #fff; display: flex; gap: 6px; align-items: center; cursor: pointer; } .stallnote { color: #ffd37a; font-weight: 600; }
.topo { width: 100%; height: auto; } .edge { stroke: #cfc8b6; stroke-width: 2; stroke-dasharray: 4 5; }
.mainbox { fill: #10264a0d; stroke: #10264a; stroke-width: 2; stroke-dasharray: 6 4; }
.node { cursor: pointer; } .nodebox { fill: #fff; stroke: #10264a; stroke-width: 2; } .nodebox.val { fill: var(--mint); stroke: #0f7b88; } .nodebox.off { fill: #fbe3e6; stroke: #c8102e; }
.nodetxt { font: 600 11.5px 'Segoe UI', sans-serif; fill: #10264a; } .nodesub { font: 10.5px Consolas, monospace; fill: #6a7488; } .nodesub.lagging { fill: #c8102e; font-weight: 700; } .phone { font-size: 17px; }
.pk { fill: #0f7b88; } .pk.tx { fill: #c8102e; } .pk.receipt { fill: #1a8a4a; } .pk.data { fill: #0f7b88; }
.legend { display: flex; gap: 16px; flex-wrap: wrap; } .legend i { display: inline-block; width: 10px; height: 10px; border-radius: 50%; margin-right: 5px; }
.legend i.data { background: #0f7b88; } .legend i.tx { background: #c8102e; } .legend i.receipt { background: #1a8a4a; }
.blk { border-bottom: 1px dashed var(--line); padding: 7px 0; } .txline { padding-left: 12px; color: var(--muted); }
.route { width: 100%; height: auto; } .rline { stroke: #0f7b88; stroke-width: 5; stroke-linecap: round; } .rgap { stroke: #c8102e; stroke-width: 5; stroke-dasharray: 3 8; stroke-linecap: round; }
.rtxt { font: 600 11px 'Segoe UI', sans-serif; fill: #6a7488; } .truck { fill: #c8102e; stroke: #fff; stroke-width: 3; transition: cx .4s linear; }
</style>
