<script setup>
import { ref, computed } from 'vue'
import { useChain, ACTORS, PUBKEYS, nodeOfActor } from '../stores/chain'
import { hash, canonical, short } from '../lib/crypto'
import { verifyProof } from '../lib/merkle'
import { stages, money, nutsOfKg } from '../lib/pricing'
import { t } from '../lib/i18n'

const c = useChain()
const tab = ref('summary')
const cur = ref('USD')
const drill = ref({ region: '', farmer: '', lot: '' })
const tableId = ref('lots')
const blockSel = ref(null)
const rowSel = ref(null)

const REGIONS = ['village', 'village2', 'village3', 'village4']
const regionOf = (actor) => nodeOfActor(actor)
const mk = (n) => '#' + n

// ---- Lots, derived once from the events (no signature checks here: that is the Verifier's job) ----
const lots = computed(() => c.lotIds.filter((id) => !c.lots[id][0].attack).map((id) => {
  const evs = c.lots[id]
  const first = evs[0]
  const hv = evs.find((e) => e.type === 'HARVEST')
  const owner = c.ownerOf(id)
  const dataBad = evs.some((e) => hash(canonical(e.data)) !== e.dataHash)
  const anchored = evs.every((e) => e.status === 'ANCHORED')
  return {
    id, coop: first.from, farmer: first.to, region: regionOf(first.to), kg: hv?.kg ?? 0, owner, stage: ACTORS[owner]?.role ?? '',
    plotBlock: first.block, area: first.data.area_ha, events: evs.length,
    issues: evs.filter((e) => e.type === 'ISSUE').length, high: evs.filter((e) => e.type === 'ISSUE' && e.data.severity === 'high').length,
    status: dataBad || evs.some((e) => e.status === 'REJECTED') ? 'ALERT' : anchored ? 'VERIFIED' : 'PENDING', delivered: ACTORS[owner]?.role === 'Port'
  }
}))
const forged = computed(() => c.s.events.filter((e) => e.attack).length)
const totalKg = computed(() => lots.value.reduce((a, l) => a + l.kg, 0))
const nutsAll = computed(() => nutsOfKg(totalKg.value))
const kpis = computed(() => {
  const real = c.s.blocks.filter((b) => b.count)
  return [
    ['lots', lots.value.length], ['delivered', lots.value.filter((l) => l.delivered).length], ['kg', Math.round(totalKg.value).toLocaleString()],
    ['records', c.summary.anchored], ['blocks', c.height], ['perblock', real.length ? (real.reduce((a, b) => a + b.count, 0) / real.length).toFixed(1) : '0'],
    ['issues', c.s.events.filter((e) => e.type === 'ISSUE').length], ['forged', forged.value]
  ]
})

// ---- Charts ----
const byRole = computed(() => {
  const order = ['Farmer', 'Collector', 'Processor', 'Warehouse', 'Carrier', 'Port']
  return order.map((r) => ({ k: r, n: lots.value.filter((l) => l.stage === r).length }))
})
const maxRole = computed(() => Math.max(1, ...byRole.value.map((x) => x.n)))
const byRegion = computed(() => REGIONS.map((r) => {
  const ls = lots.value.filter((l) => l.region === r)
  return { k: r, kg: ls.reduce((a, l) => a + l.kg, 0), lots: ls.length, issues: ls.reduce((a, l) => a + l.issues, 0) }
}))
const maxRegion = computed(() => Math.max(1, ...byRegion.value.map((x) => x.kg)))
const issueList = computed(() => c.s.events.filter((e) => e.type === 'ISSUE'))
const byIssue = computed(() => {
  const m = {}
  for (const e of issueList.value) { const k = e.data.code; (m[k] ??= { k, n: 0, high: 0 }).n++; if (e.data.severity === 'high') m[k].high++ }
  return Object.values(m).sort((a, b) => b.n - a.n)
})
const spark = computed(() => {
  const bs = c.s.blocks.slice(-40)
  const mx = Math.max(1, ...bs.map((b) => b.count))
  return bs.map((b, i) => ({ x: i * 12, h: (b.count / mx) * 56, n: b.count, height: b.height }))
})
const value = computed(() => ({
  farm: nutsAll.value * stages[0].price, buyer: nutsAll.value * stages.at(-1).price,
  premium: nutsAll.value * stages.at(-1).price * 0.02
}))

// ---- Drill down: region -> farmer -> lot -> records ----
const drFarmers = computed(() => {
  const m = {}
  for (const l of lots.value.filter((x) => x.region === drill.value.region)) { const f = (m[l.farmer] ??= { id: l.farmer, lots: 0, kg: 0, issues: 0 }); f.lots++; f.kg += l.kg; f.issues += l.issues }
  return Object.values(m).sort((a, b) => b.kg - a.kg)
})
const drLots = computed(() => lots.value.filter((l) => l.farmer === drill.value.farmer))
const drEvents = computed(() => (drill.value.lot ? c.lots[drill.value.lot] || [] : []))
const pick = (k, v) => {
  if (k === 'region') drill.value = { region: v, farmer: '', lot: '' }
  else if (k === 'farmer') drill.value = { ...drill.value, farmer: v, lot: '' }
  else drill.value = { ...drill.value, lot: v }
}
const up = (n) => { const d = drill.value; if (n === 0) drill.value = { region: '', farmer: '', lot: '' }; if (n === 1) drill.value = { region: d.region, farmer: '', lot: '' }; if (n === 2) drill.value = { ...d, lot: '' } }

// ---- Data stores: every row points to the block that holds its hash ----
const storeFor = (e) => (e.status === 'PHONE' ? 'sqlite' : ['ATTEST', 'TELEMETRY', 'ISSUE'].includes(e.type) || e.step === 'Ship' || e.step === 'Export' ? 'mongo' : 'postgres')
const real = computed(() => c.s.events.filter((e) => !e.attack))
const evRow = (e, extra) => ({ key: e.id, e, block: e.block, lot: e.lotId, ...extra })
const TABLES = computed(() => {
  const E = real.value
  return [
    { id: 'participants', store: 'postgres', cols: ['id', 'role', 'region', 'pub'], rows: Object.entries(ACTORS).map(([id, a]) => ({ key: id, block: 0, id, role: a.role, region: t('node.' + regionOf(id)), pub: short(PUBKEYS[id], 14) })) },
    { id: 'lots', store: 'postgres', cols: ['lot', 'farmer', 'region', 'kg', 'status'], rows: E.filter((e) => e.type === 'PLOT').map((e) => { const l = lots.value.find((x) => x.id === e.lotId); return evRow(e, { lot: e.lotId, farmer: e.to, region: t('node.' + regionOf(e.to)), kg: l?.kg ?? 0, status: l?.status ?? '' }) }) },
    { id: 'custody', store: 'postgres', cols: ['lot', 'step', 'from', 'to', 'kg', 'time'], rows: E.filter((e) => e.type === 'HANDOVER' || e.type === 'HARVEST').map((e) => evRow(e, { step: t('step.' + e.step), from: e.from, to: e.to, kg: e.kg, time: e.ts.slice(11, 19) })) },
    { id: 'inspections', store: 'postgres', cols: ['lot', 'by', 'palms', 'pest', 'disease'], rows: E.filter((e) => e.type === 'INSPECT').map((e) => evRow(e, { by: e.from, palms: e.data.palmsSampled, pest: e.data.pest, disease: e.data.diseaseScorePct + '%' })) },
    { id: 'lab', store: 'mongo', cols: ['lot', 'lab', 'moisture', 'aflatoxin', 'result'], rows: E.filter((e) => e.type === 'ATTEST').map((e) => evRow(e, { lab: e.from, moisture: e.data.moisture + '%', aflatoxin: e.data.aflatoxinPpb + ' ppb', result: e.data.result })) },
    { id: 'shipping', store: 'mongo', cols: ['lot', 'step', 'from', 'to', 'doc'], rows: E.filter((e) => e.type === 'HANDOVER' && (e.step === 'Ship' || e.step === 'Export')).map((e) => evRow(e, { step: t('step.' + e.step), from: e.from, to: e.to, doc: e.data.container || e.data.route })) },
    { id: 'telemetry', store: 'mongo', cols: ['lot', 'gateway', 'readings', 'maxTemp', 'lastpos'], rows: E.filter((e) => e.type === 'TELEMETRY').map((e) => evRow(e, { gateway: e.data.gateway, readings: e.data.count, maxTemp: e.data.maxTempC + ' C', lastpos: e.data.lastLat + ', ' + e.data.lastLng })) },
    { id: 'issues', store: 'mongo', cols: ['lot', 'code', 'severity', 'detail'], rows: E.filter((e) => e.type === 'ISSUE').map((e) => evRow(e, { code: t('issue.' + e.data.code), severity: t('sev.' + e.data.severity), detail: e.data.detail })) },
    { id: 'outbox', store: 'sqlite', cols: ['lot', 'step', 'from', 'time'], rows: E.filter((e) => e.status === 'PHONE').map((e) => evRow(e, { step: t('step.' + e.step), from: e.from, time: e.ts.slice(11, 19) })) }
  ]
})
const table = computed(() => TABLES.value.find((x) => x.id === tableId.value) || TABLES.value[0])
const shown = computed(() => [...table.value.rows].reverse().slice(0, 60))
const blockOf = (h) => c.s.blocks.find((b) => b.height === h)

// Does the stored row still match what the chain remembers?
function rowCheck(row) {
  const e = row.e
  if (!e) return row.block === 0 ? true : null
  const rec = c.s.records[e.id]
  if (!rec) return null
  return hash(canonical(e.data)) === rec.dataHash
}
function openBlock(h, row) { blockSel.value = h; rowSel.value = row || null }
const blk = computed(() => (blockSel.value != null ? blockOf(blockSel.value) : null))
const blkRows = computed(() => (blk.value ? TABLES.value.flatMap((tb) => (tb.id === 'participants' ? [] : tb.rows.filter((r) => r.block === blk.value.height).map((r) => ({ ...r, store: tb.store, table: tb.id })))) : []))
const proofOk = computed(() => {
  const e = rowSel.value?.e
  return e && blk.value && e.proof ? verifyProof(e.id, e.proof, blk.value.root) : null
})
const colLabel = (k) => t('ins.col.' + k)
const storeBadge = { postgres: 'ANCHORED', mongo: 'HUB', sqlite: 'PHONE' }
</script>

<template>
  <div class="grid">
    <div class="card dark">
      <div class="kicker" style="color:#9fd3da">{{ t('ins.kicker') }}</div>
      <h1 style="color:#fff">{{ t('ins.title') }}</h1>
      <p>{{ t('ins.lead') }}</p>
      <div class="row">
        <button :class="{ primary: tab === 'summary' }" @click="tab = 'summary'">📊 {{ t('ins.tab.summary') }}</button>
        <button :class="{ primary: tab === 'tables' }" @click="tab = 'tables'">🗄 {{ t('ins.tab.tables') }}</button>
      </div>
    </div>

    <!-- ===== Summary and drill-down ===== -->
    <template v-if="tab === 'summary'">
      <div class="card">
        <div class="kpis">
          <div v-for="k in kpis" :key="k[0]" class="kpi"><div class="stat">{{ k[1] }}</div><div class="small muted">{{ t('ins.k.' + k[0]) }}</div></div>
        </div>
      </div>

      <div class="grid g2">
        <div class="card">
          <h2>{{ t('ins.stage') }}</h2>
          <div v-for="r in byRole" :key="r.k" class="hbar"><span class="lbl">{{ t('role.' + r.k) }}</span><i :style="{ width: (r.n / maxRole) * 100 + '%' }"></i><b>{{ r.n }}</b></div>
          <p class="small muted">{{ t('ins.stageNote') }}</p>
        </div>
        <div class="card">
          <h2>{{ t('ins.blocksChart') }}</h2>
          <svg viewBox="0 0 480 70" class="spark"><rect v-for="b in spark" :key="b.height" :x="b.x" :y="64 - b.h" width="9" :height="Math.max(2, b.h)" :class="{ empty: !b.n }" @click="openBlock(b.height); tab = 'tables'"><title>#{{ b.height }}: {{ b.n }}</title></rect></svg>
          <p class="small muted">{{ t('ins.blocksNote') }}</p>
        </div>
      </div>

      <div class="grid g2">
        <div class="card">
          <h2>{{ t('ins.issuesChart') }}</h2>
          <p v-if="!byIssue.length" class="small muted">{{ t('auto.noissue') }}</p>
          <div v-for="i in byIssue" :key="i.k" class="hbar"><span class="lbl">{{ t('issue.' + i.k) }}</span><i class="warn" :style="{ width: (i.n / byIssue[0].n) * 100 + '%' }"></i><b>{{ i.n }}</b><small v-if="i.high" style="color:var(--red)"> {{ i.high }}×{{ t('sev.high') }}</small></div>
        </div>
        <div class="card">
          <div class="row" style="justify-content:space-between"><h2>💱 {{ t('ins.value') }}</h2>
            <div class="row"><button :class="{ primary: cur === 'USD' }" @click="cur = 'USD'">USD</button><button :class="{ primary: cur === 'EUR' }" @click="cur = 'EUR'">EUR</button></div></div>
          <table class="res">
            <tr><td>{{ t('ins.nuts') }}</td><td>{{ nutsAll.toLocaleString() }}</td></tr>
            <tr><td>{{ t('ins.atFarm') }}</td><td>{{ money(value.farm, cur, 0) }}</td></tr>
            <tr><td>{{ t('ins.atBuyer') }}</td><td>{{ money(value.buyer, cur, 0) }}</td></tr>
            <tr><td>{{ t('ins.premium') }}</td><td>{{ money(value.premium, cur, 0) }}</td></tr>
          </table>
          <p class="small muted">{{ t('fair.assume') }}</p>
        </div>
      </div>

      <div class="card">
        <h2>🔎 {{ t('ins.drill') }}</h2>
        <div class="crumb">
          <a @click="up(0)">{{ t('ins.all') }}</a>
          <template v-if="drill.region"> › <a @click="up(1)">{{ t('node.' + drill.region) }}</a></template>
          <template v-if="drill.farmer"> › <a @click="up(2)">{{ t('actor.' + drill.farmer) }}</a></template>
          <template v-if="drill.lot"> › <b class="mono">{{ drill.lot }}</b></template>
        </div>

        <table v-if="!drill.region">
          <tr><th>{{ colLabel('region') }}</th><th>{{ colLabel('lots') }}</th><th>kg</th><th></th><th>{{ t('ins.k.issues') }}</th></tr>
          <tr v-for="r in byRegion" :key="r.k" class="click" @click="pick('region', r.k)"><td><b>{{ t('node.' + r.k) }}</b></td><td>{{ r.lots }}</td><td>{{ Math.round(r.kg).toLocaleString() }}</td><td style="width:35%"><div class="hbar"><i :style="{ width: (r.kg / maxRegion) * 100 + '%' }"></i></div></td><td>{{ r.issues }}</td></tr>
        </table>

        <table v-else-if="!drill.farmer">
          <tr><th>{{ colLabel('farmer') }}</th><th>{{ colLabel('lots') }}</th><th>kg</th><th>{{ t('ins.k.issues') }}</th></tr>
          <tr v-for="f in drFarmers" :key="f.id" class="click" @click="pick('farmer', f.id)"><td><b>{{ t('actor.' + f.id) }}</b> <span class="mono small">{{ f.id }}</span></td><td>{{ f.lots }}</td><td>{{ Math.round(f.kg).toLocaleString() }}</td><td>{{ f.issues }}</td></tr>
        </table>

        <table v-else-if="!drill.lot">
          <tr><th>Lot</th><th>{{ colLabel('holder') }}</th><th>kg</th><th>{{ t('ins.k.records') }}</th><th>{{ t('ins.k.issues') }}</th><th>Status</th></tr>
          <tr v-for="l in drLots" :key="l.id" class="click" @click="pick('lot', l.id)"><td class="mono">{{ l.id }}</td><td>{{ t('role.' + l.stage) }}</td><td>{{ l.kg }}</td><td>{{ l.events }}</td><td>{{ l.issues }}</td><td><span class="badge" :class="l.status">{{ t('verdict.' + l.status) }}</span></td></tr>
        </table>

        <div v-else>
          <table>
            <tr><th>#</th><th>{{ colLabel('step') }}</th><th>{{ colLabel('store') }}</th><th>{{ colLabel('from') }} → {{ colLabel('to') }}</th><th>{{ colLabel('block') }}</th></tr>
            <tr v-for="(e, i) in drEvents" :key="e.id">
              <td>{{ i + 1 }}</td><td>{{ t('step.' + e.step) }}</td><td><span class="badge" :class="storeBadge[storeFor(e)]">{{ t('store.' + storeFor(e)) }}</span></td><td class="small">{{ e.from }} → {{ e.to }}</td>
              <td><button v-if="e.block != null" class="link" @click="openBlock(e.block, { e }); tab = 'tables'">{{ mk(e.block) }}</button><span v-else class="muted">—</span></td>
            </tr>
          </table>
          <router-link :to="`/v/${drill.lot}`"><button>{{ t('fa.openPassport') }}</button></router-link>
        </div>
      </div>
    </template>

    <!-- ===== Data stores with block links ===== -->
    <template v-else>
      <div class="card">
        <h2>{{ t('ins.stores') }}</h2>
        <p class="small muted">{{ t('ins.storesNote') }}</p>
        <div class="row">
          <button v-for="tb in TABLES" :key="tb.id" :class="{ primary: tb.id === tableId }" @click="tableId = tb.id">
            <span class="badge" :class="storeBadge[tb.store]" style="margin-right:4px">{{ t('store.' + tb.store) }}</span>{{ t('ins.t.' + tb.id) }} ({{ tb.rows.length }})
          </button>
        </div>
      </div>

      <div class="card" style="overflow-x:auto">
        <h2>{{ t('ins.t.' + table.id) }} <span class="badge" :class="storeBadge[table.store]">{{ t('store.' + table.store) }}</span></h2>
        <p class="small muted">{{ t('ins.td.' + table.id) }}</p>
        <table>
          <tr><th v-for="k in table.cols" :key="k">{{ colLabel(k) }}</th><th>{{ colLabel('block') }}</th><th>{{ colLabel('check') }}</th></tr>
          <tr v-if="!shown.length"><td :colspan="table.cols.length + 2" class="muted">{{ t('ins.empty') }}</td></tr>
          <tr v-for="r in shown" :key="r.key" :class="{ sel: rowSel && rowSel.key === r.key }">
            <td v-for="k in table.cols" :key="k" :class="{ mono: k === 'lot' || k === 'pub' || k === 'id', small: k === 'detail' }">{{ k === 'lot' ? r.lot : r[k] }}</td>
            <td><button v-if="r.block != null" class="link" @click="openBlock(r.block, r)">{{ mk(r.block) }}</button><span v-else class="muted">{{ t('ins.notyet') }}</span></td>
            <td :class="rowCheck(r) === true ? 'yes' : rowCheck(r) === false ? 'no' : 'muted'">{{ rowCheck(r) === true ? '✔' : rowCheck(r) === false ? '✘ ' + t('ins.changed') : '…' }}</td>
          </tr>
        </table>
        <p class="small muted">{{ t('ins.rowNote') }}</p>
      </div>

      <div v-if="blk" class="card">
        <div class="row" style="justify-content:space-between"><h2>⛓ {{ t('ins.block') }} #{{ blk.height }}</h2><button class="link" @click="blockSel = null; rowSel = null">✕</button></div>
        <table class="kv">
          <tr><td>{{ t('led.hash') }}</td><td class="mono">{{ short(blk.hash, 20) }}</td></tr>
          <tr><td>{{ t('led.prev') }}</td><td class="mono">{{ short(blk.prev, 20) }}</td></tr>
          <tr><td>{{ t('led.root') }}</td><td class="mono">{{ short(blk.root, 20) }}</td></tr>
          <tr><td>{{ t('led.seals') }}</td><td>{{ blk.seals.length }}/{{ blk.n }}</td></tr>
          <tr><td>{{ t('ins.txs') }}</td><td>{{ blk.txList.map((x) => x.node + ' #' + x.nonce + ' (' + x.n + ')').join(', ') || '—' }}</td></tr>
          <tr><td>{{ t('led.intact') }}</td><td :class="c.blockValid(blk) ? 'yes' : 'no'">{{ c.blockValid(blk) ? '✔' : '✘' }}</td></tr>
          <tr v-if="rowSel && rowSel.e"><td>{{ t('ins.proof') }}</td><td :class="proofOk ? 'yes' : 'no'">{{ proofOk ? '✔ ' + t('ins.proofOk') : '✘' }} <span class="small muted">({{ rowSel.e.proof?.length }} {{ t('ins.hashes') }})</span></td></tr>
        </table>
        <h3 style="margin-top:10px">{{ t('ins.blockRows', { n: blkRows.length }) }}</h3>
        <div v-for="r in blkRows" :key="r.key" class="small" style="margin:3px 0"><span class="badge" :class="storeBadge[r.store]">{{ t('store.' + r.store) }}</span> {{ t('ins.t.' + r.table) }} · <span class="mono">{{ r.lot }}</span></div>
        <p v-if="!blkRows.length" class="small muted">{{ t('ins.emptyBlock') }}</p>
      </div>
    </template>
  </div>
</template>

<style scoped>
.kpis { display: grid; grid-template-columns: repeat(auto-fit, minmax(120px, 1fr)); gap: 12px; } .kpi { background: #f3f0e6; border-radius: 10px; padding: 10px; text-align: center; }
.hbar { display: flex; align-items: center; gap: 8px; margin: 5px 0; } .hbar .lbl { width: 120px; font-size: .85rem; } .hbar i { display: block; height: 14px; background: var(--teal); border-radius: 4px; min-width: 2px; } .hbar i.warn { background: #c8962a; }
.spark { width: 100%; } .spark rect { fill: var(--teal); cursor: pointer; } .spark rect.empty { fill: #cfd6d6; }
.crumb { margin: 6px 0 10px; } .crumb a { color: var(--teal); cursor: pointer; text-decoration: underline; }
.click { cursor: pointer; } .click:hover td { background: var(--mint); } tr.sel td { background: #fff3c4; }
.res td:last-child { text-align: right; font-weight: 700; } .kv td:first-child { color: var(--muted); width: 130px; }
</style>
