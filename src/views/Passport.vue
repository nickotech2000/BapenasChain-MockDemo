<script setup>
import { ref, computed, watch, defineAsyncComponent } from 'vue'
import { useRoute } from 'vue-router'
import QRCode from 'qrcode'
import { useChain, ACTORS } from '../stores/chain'
import { short } from '../lib/crypto'
import { t } from '../lib/i18n'
import { hood } from '../lib/ui'
import { lotPath } from '../lib/lotpath'
import FairShare from '../components/FairShare.vue'
import Toolbar from '../components/Toolbar.vue'

const LotMap = defineAsyncComponent(() => import('../components/LotMap.vue'))
const c = useChain()
const route = useRoute()
const lot = ref(route.params.lot || c.lotIds.filter((id) => !c.lots[id][0].attack).at(-1) || '')
watch(() => route.params.lot, (v) => { if (v) lot.value = v })
const report = computed(() => (lot.value ? c.verifyLot(lot.value) : null))

const flags = ['hashOk', 'dataOk', 'sigFromOk', 'sigToOk', 'linkOk', 'onchainOk', 'proofOk', 'blockOk']
const checks = computed(() => {
  let ok = 0, all = 0
  for (const r of report.value?.rows || []) for (const f of flags) if (r[f] !== null) { all++; if (r[f]) ok++ }
  return { ok, all }
})
const custody = computed(() => (report.value?.rows || []).filter((r) => r.e.type !== 'ATTEST' || true))
const first = computed(() => report.value?.rows[0]?.e)
const harvest = computed(() => report.value?.rows.find((r) => r.e.type === 'HARVEST')?.e)
const lab = computed(() => report.value?.rows.find((r) => r.e.type === 'ATTEST')?.e)
const lastMove = computed(() => [...(report.value?.rows || [])].reverse().find((r) => !['ATTEST', 'TELEMETRY', 'INSPECT', 'ISSUE'].includes(r.e.type))?.e)
const issues = computed(() => (report.value?.rows || []).filter((r) => r.e.type === 'ISSUE'))
const inspections = computed(() => (report.value?.rows || []).filter((r) => r.e.type === 'INSPECT'))
const tele = computed(() => (report.value?.rows || []).filter((r) => r.e.type === 'TELEMETRY'))
const teleMax = computed(() => Math.max(0, ...tele.value.map((r) => r.e.data.maxTempC)))
const teleRead = computed(() => tele.value.reduce((a, r) => a + r.e.data.count, 0))
const timeline = computed(() => (report.value?.rows || []).filter((r) => r.e.type !== 'TELEMETRY'))

const path = computed(() => (lot.value ? lotPath(c, lot.value) : null))
const pos = computed(() => (path.value ? path.value.at(path.value.f) : null))
const done = computed(() => (path.value ? [...path.value.planned.slice(0, pos.value.leg + 1).map((p) => [p.lat, p.lng]), [pos.value.lat, pos.value.lng]] : []))
const sat = ref(false)
const qr = ref('')
watch(lot, async (v) => {
  qr.value = v ? await QRCode.toDataURL(`${location.origin}/#/v/${v}`, { margin: 1, width: 130 }) : ''
}, { immediate: true })
const when = (iso) => new Date(iso).toLocaleString()

// Illustrative score built only from data on the chain (not an official standard).
const score = computed(() => {
  if (!report.value) return { total: 0, parts: [] }
  const parts = [
    [t('ui.score.s1'), report.value.status === 'VERIFIED', 40],
    [t('ui.score.s2'), !!lab.value && /pass|ok|lulus/i.test(String(lab.value.data.result)), 20],
    [t('ui.score.s3'), !issues.value.some((r) => r.e.data.severity === 'high'), 15],
    [t('ui.score.s4'), /no clearing/i.test(String(first.value?.data.practices || '')), 15],
    [t('ui.score.s5'), !tele.value.length || teleMax.value <= 32, 10]
  ]
  return { parts, total: parts.reduce((a, [, ok, w]) => a + (ok ? w : 0), 0) }
})

const print = () => window.print()
const copied = ref(false)
async function share() {
  const url = `${location.origin}/#/v/${lot.value}`
  try {
    if (navigator.share) await navigator.share({ title: t('pp.title') + ' ' + lot.value, url })
    else { await navigator.clipboard.writeText(url); copied.value = true; setTimeout(() => { copied.value = false }, 2000) }
  } catch { /* the person closed the share sheet */ }
}
function csv() {
  const head = ['lotId', 'type', 'step', 'from', 'to', 'kg', 'lat', 'lng', 'ts', 'status', 'block', 'eventId', 'dataHash']
  const q = (v) => '"' + String(v ?? '').replace(/"/g, '""') + '"'
  const lines = [head.join(',')].concat((report.value?.rows || []).map((r) => [r.e.lotId, r.e.type, r.e.step, r.e.from, r.e.to, r.e.kg, r.e.lat, r.e.lng, r.e.ts, r.e.status, r.e.block ?? '', r.e.id, r.e.dataHash].map(q).join(',')))
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([lines.join('\n')], { type: 'text/csv' }))
  a.download = `${lot.value}.csv`
  a.click()
  URL.revokeObjectURL(a.href)
}
</script>

<template>
  <div class="pass">
    <header class="phead noprint">
      <router-link to="/" class="brand"><span class="logo"><i></i><i></i></span> Merah Putih Chain</router-link>
      <Toolbar :links="false" />
    </header>

    <div v-if="!report" class="card" style="margin:16px">
      <h2>{{ t('pp.title') }}</h2>
      <p class="muted">{{ t('ver.nolots') }}</p>
      <select v-if="c.lotIds.length" v-model="lot"><option v-for="id in c.lotIds" :key="id" :value="id">{{ id }}</option></select>
    </div>

    <template v-else>
      <div class="certhead printonly">
        <h1>{{ t('ui.cert') }}</h1>
        <p class="small">{{ t('ui.cert.note') }}</p>
      </div>
      <section class="ppstatus" :class="report.status">
        <div class="seal">{{ report.status === 'VERIFIED' ? '✔' : report.status === 'ALERT' ? '✘' : '…' }}</div>
        <div>
          <h1>{{ t('pp.' + report.status + '.h') }}</h1>
          <p>{{ t('pp.' + report.status + '.p') }}</p>
        </div>
      </section>

      <div class="ppbody">
        <section class="card">
          <div class="row" style="justify-content:space-between;align-items:flex-start">
            <div>
              <div class="kicker">{{ t('pp.title') }}</div>
              <h2 class="mono" style="margin:0">{{ lot }}</h2>
            </div>
            <img v-if="qr" :src="qr" width="90" height="90" alt="QR" />
          </div>
          <div class="row noprint" style="margin:8px 0">
            <button @click="share">🔗 {{ copied ? t('ui.share.ok') : t('ui.share') }}</button>
            <button @click="csv">⬇ {{ t('ui.csv') }}</button>
            <button @click="print()">🖨 {{ t('ui.print') }}</button>
          </div>
          <select v-if="c.lotIds.length > 1" v-model="lot" class="noprint"><option v-for="id in c.lotIds" :key="id" :value="id">{{ id }}</option></select>
          <table class="kvt">
            <tr><td>{{ t('pp.product') }}</td><td>{{ t('pp.copra') }}</td></tr>
            <tr><td>{{ t('pp.origin') }}</td><td>{{ first?.data.plotId }} · {{ first?.data.area_ha }} ha · {{ t('actor.' + first?.from) }}</td></tr>
            <tr v-if="harvest"><td>{{ t('pp.weight') }}</td><td>{{ harvest.data.kg }} kg ({{ harvest.data.harvestDate }})</td></tr>
            <tr v-if="first"><td>{{ t('pp.eudr') }}</td><td>{{ first.data.practices }}</td></tr>
            <tr v-if="lab"><td>{{ t('pp.lab') }}</td><td>{{ t('pp.labval', { m: lab.data.moisture, a: lab.data.aflatoxinPpb }) }} · {{ lab.data.result }}</td></tr>
            <tr v-if="lastMove"><td>{{ t('pp.holder') }}</td><td>{{ t('actor.' + lastMove.to) }}</td></tr>
          </table>
        </section>

        <section v-if="issues.length || inspections.length" class="card">
          <h2>{{ t('pp.issues') }}</h2>
          <p class="small muted">{{ t('pp.issuesNote') }}</p>
          <div v-for="r in inspections" :key="r.e.id" class="small">🌴 {{ t('step.Inspect') }}: {{ t('auto.insp', { n: r.e.data.palmsSampled, p: r.e.data.pest, d: r.e.data.diseaseScorePct }) }} · {{ r.anchored ? '🔗 #' + r.block.height : '⏳' }}</div>
          <div v-for="r in issues" :key="r.e.id" class="small" style="margin-top:6px"><span class="badge" :class="r.e.data.severity === 'high' ? 'ALERT' : r.e.data.severity === 'med' ? 'HUB' : 'PHONE'">{{ t('sev.' + r.e.data.severity) }}</span> <b>{{ t('issue.' + r.e.data.code) }}</b> · {{ r.e.data.detail }} · {{ r.anchored ? '🔗 #' + r.block.height : '⏳' }}</div>
        </section>

        <section class="card">
          <h2>{{ t('ui.score') }}</h2>
          <div class="scorebox">
            <div class="ring" :style="{ '--p': score.total }"><b>{{ score.total }}</b></div>
            <ul class="small scorelist">
              <li v-for="[label, ok] in score.parts" :key="label" :class="ok ? 'yes' : 'no'">{{ ok ? '✔' : '✘' }} {{ label }}</li>
            </ul>
          </div>
          <p class="small muted">{{ t('ui.score.note') }}</p>
        </section>

        <section v-if="path" class="card noprint">
          <div class="row" style="justify-content:space-between">
            <h2 style="margin:0">{{ t('pp.where') }}</h2>
            <span class="row"><button @click="sat = !sat">{{ sat ? '🗺 ' + t('trip.street') : '🛰 ' + t('trip.satellite') }}</button><router-link :to="`/trip/${lot}`"><button class="primary">{{ t('pp.track') }}</button></router-link></span>
          </div>
          <p class="small muted">{{ t(path.state === 'arrived' ? 'trip.arrived' : path.state === 'farm' ? 'trip.atFarm' : 'trip.in') }} · {{ t('actor.' + path.owner) }}</p>
          <LotMap :planned="path.planned" :done="done" :pos="{ lat: pos.lat, lng: pos.lng }" :origin="path.origin" :satellite="sat" height="300px" />
        </section>

        <section class="card"><FairShare :kg="harvest?.kg || 0" /></section>

        <section class="card">
          <h2>{{ t('pp.journey') }}</h2>
          <ol class="timeline">
            <li v-for="r in timeline" :key="r.e.id" :class="{ ok: r.anchored, warn: !r.anchored }">
              <b>{{ t('step.' + r.e.step) }}</b>
              <span class="small muted"> · {{ t('actor.' + (r.e.type === 'HANDOVER' ? r.e.to : r.e.from)) }}</span>
              <div class="small muted">{{ when(r.e.ts) }} · {{ r.e.lat }}, {{ r.e.lng }}</div>
              <div class="small">{{ r.anchored ? '🔗 ' + t('pp.anchored', { h: r.block.height }) : '⏳ ' + t('pp.notanchored') }}</div>
              <div v-if="hood" class="mono muted hoodline">id {{ short(r.e.id, 16) }} · data {{ short(r.e.dataHash, 12) }} · sig {{ short(r.e.sigFrom, 12) }}</div>
            </li>
            <li v-if="tele.length" :class="{ ok: tele.every((r) => r.anchored), warn: !tele.every((r) => r.anchored) }">
              <b>{{ t('step.Telemetry') }}</b>
              <div class="small">{{ t('pp.telemetry', { n: teleRead, b: tele.length, t: teleMax }) }}</div>
              <div class="small">{{ tele.every((r) => r.anchored) ? '🔗 ' + t('pp.teleAnchored', { n: tele.length }) : '⏳ ' + t('pp.notanchored') }}</div>
            </li>
          </ol>
        </section>

        <section class="card">
          <h2>{{ t('pp.checks') }}</h2>
          <div class="meter"><div :style="{ width: checks.all ? (checks.ok / checks.all) * 100 + '%' : '0%' }" :class="report.status"></div></div>
          <p class="small">{{ t('pp.checksN', { ok: checks.ok, all: checks.all }) }}</p>
          <p class="small muted">{{ t('pp.how') }}</p>
          <router-link :to="`/verify/${lot}`" class="small">{{ t('pp.tech') }} →</router-link>
        </section>
      </div>
    </template>
  </div>
</template>
