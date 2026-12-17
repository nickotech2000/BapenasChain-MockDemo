<script setup>
import { ref, computed, watch } from 'vue'
import { useChain } from '../stores/chain'
import { t } from '../lib/i18n'
import { user } from '../lib/auth'
import { snapshot, COLLECTIONS, checkCopy, queryChain, queryMongo, buildSql, querySql, tamperSql, sqlEvents, toCsv } from '../lib/dataStores'

const c = useChain()
const KEY = 'mpc-demo-dreq'
const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || '[]') } catch { return [] } }
const requests = ref(load())
watch(requests, (v) => { try { localStorage.setItem(KEY, JSON.stringify(v)) } catch { /* storage blocked */ } }, { deep: true })

const source = ref('sql')
const collection = ref('events')
const query = ref('')
const purpose = ref('')
const canApprove = computed(() => ['admin', 'bappenas', 'government'].includes(user.value?.role))
const who = computed(() => (user.value ? t('auth.name.' + user.value.role) : '—'))

const PRESETS = {
  chain: [
    ['events', '{ "region": "riau", "status": "ANCHORED" }'],
    ['events', '{ "step": "Attest" }'],
    ['blocks', '{}']
  ],
  sql: [
    [null, "SELECT region, COUNT(*) AS lots, SUM(kg) AS kg FROM lots GROUP BY region"],
    [null, "SELECT lot_id, step, from_actor, to_actor, status FROM events WHERE region = 'riau' ORDER BY ts DESC LIMIT 20"],
    [null, "SELECT l.lot_id, l.farmer, MAX(t.max_temp_c) AS max_temp FROM lots l JOIN telemetry t USING (lot_id) GROUP BY l.lot_id"]
  ],
  mongo: [
    ['lots', '{ "region": "riau", "kg": { "$gt": 500 } }'],
    ['events', '[{ "$match": { "status": "ANCHORED" } }, { "$group": { "_id": "$step", "n": { "$sum": 1 } } }, { "$sort": { "n": -1 } }]'],
    ['actors', '{ "role": { "$in": ["Port", "Lab"] } }']
  ]
}
function preset(p) { if (p[0]) collection.value = p[0]; query.value = p[1] }
watch(source, () => { preset(PRESETS[source.value][0]) }, { immediate: true })

// ---- Copies of the ledger: built from the chain on first use and on re-sync ----
const snap = ref(null)
const sqlDb = ref(null)
const loadingDb = ref(false)
const altered = ref(false)
async function sync() {
  snap.value = snapshot(c)
  altered.value = false
  if (sqlDb.value) { sqlDb.value.close(); sqlDb.value = null }
}
async function ensureSql() {
  if (sqlDb.value) return
  loadingDb.value = true
  try { sqlDb.value = await buildSql(snap.value) } finally { loadingDb.value = false }
}
const docs = computed(() => snap.value ? { events: JSON.parse(JSON.stringify(snap.value.events)), lots: snap.value.lots, telemetry: snap.value.telemetry, actors: snap.value.actors } : null)
// The Mongo copy is a separate, editable array so it can be tampered with independently of the SQL copy.
const mongoDocs = ref(null)
async function ensure() {
  if (!snap.value) await sync()
  if (!mongoDocs.value) mongoDocs.value = docs.value
}

// ---- Run ----
const rows = ref([])
const error = ref('')
const running = ref(false)
const ranWith = ref(null)
async function run(req) {
  error.value = ''
  running.value = true
  try {
    await ensure()
    if (req.source === 'sql') await ensureSql()
    if (req.source === 'chain') rows.value = queryChain(c, req.collection, JSON.parse(req.query), snap.value)
    else if (req.source === 'mongo') rows.value = queryMongo(mongoDocs.value, req.collection, req.query)
    else rows.value = querySql(sqlDb.value, req.query)
    ranWith.value = req
    integrity.value = checkSource(req.source)
  } catch (e) { rows.value = []; error.value = t('dr.err', { m: e.message }) } finally { running.value = false }
}
const cols = computed(() => [...new Set(rows.value.slice(0, 50).flatMap((r) => Object.keys(r)))])
const cell = (v) => (v !== null && typeof v === 'object' ? JSON.stringify(v) : v)

// ---- Integrity of the copy used by the last request ----
const integrity = ref(null)
function checkSource(src) {
  if (src === 'chain') return null
  if (src === 'mongo') return checkCopy(c, mongoDocs.value.events)
  return checkCopy(c, sqlEvents(sqlDb.value))
}
function tamperCopy() {
  const ev = snap.value.events.find((e) => c.s.records[e.event_id] && Object.values(e.data).some((v) => typeof v === 'number'))
  if (!ev) return
  const key = Object.keys(ev.data).find((k) => typeof ev.data[k] === 'number')
  const data = { ...ev.data, [key]: Math.round(ev.data[key] * 1.4 * 10) / 10 }
  if (source.value === 'mongo') { const d = mongoDocs.value.events.find((x) => x.event_id === ev.event_id); d.data = data }
  else tamperSql(sqlDb.value, ev.event_id, data)
  altered.value = true
  integrity.value = checkSource(source.value)
}
async function resync() {
  await sync()
  mongoDocs.value = docs.value
  if (ranWith.value?.source === 'sql') await ensureSql()
  integrity.value = ranWith.value ? checkSource(ranWith.value.source) : null
}

// ---- Requests with an approval step ----
function submit() {
  if (!purpose.value.trim() || !query.value.trim()) return
  requests.value.unshift({ id: Date.now(), by: who.value, purpose: purpose.value.trim(), source: source.value, collection: collection.value, query: query.value, status: 'pending', at: new Date().toLocaleString(), decidedBy: '' })
  purpose.value = ''
}
function decide(r, status) { r.status = status; r.decidedBy = who.value }

// ---- Export ----
function download(name, text, type) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([text], { type }))
  a.download = name
  a.click()
  URL.revokeObjectURL(a.href)
}
const exportJson = () => download('request.json', JSON.stringify(rows.value, null, 2), 'application/json')
const exportCsv = () => download('request.csv', toCsv(rows.value), 'text/csv')
</script>

<template>
  <div class="grid g2">
    <section class="card">
      <h1>{{ t('dr.title') }}</h1>
      <p class="small muted">{{ t('dr.lead') }}</p>
      <div class="row">
        <label for="dsrc" class="small">{{ t('dr.source') }}</label>
        <select id="dsrc" v-model="source">
          <option value="chain">{{ t('dr.src.chain') }}</option><option value="sql">{{ t('dr.src.sql') }}</option><option value="mongo">{{ t('dr.src.mongo') }}</option>
        </select>
        <select v-if="source !== 'sql'" v-model="collection" :aria-label="t('dr.source')">
          <option v-for="k in (source === 'chain' ? ['events', 'blocks'] : COLLECTIONS)" :key="k" :value="k">{{ k }}</option>
        </select>
      </div>
      <div class="row" style="margin:8px 0">
        <span class="small muted">{{ t('dr.preset') }}:</span>
        <button v-for="(p, i) in PRESETS[source]" :key="i" class="small" @click="preset(p)">{{ i + 1 }}</button>
      </div>
      <label for="dq" class="small">{{ t('dr.query') }}</label>
      <textarea id="dq" v-model="query" class="inp qbox" rows="5" spellcheck="false"></textarea>
      <p class="small muted">{{ source === 'chain' ? t('dr.chain.note') : t('dr.tables') }}</p>
      <label for="dp" class="small">{{ t('dr.purpose') }}</label>
      <input id="dp" v-model="purpose" class="inp wideinp" />
      <div class="row" style="margin-top:8px">
        <button class="primary" :disabled="!purpose.trim()" @click="submit">{{ t('dr.request') }}</button>
        <span class="small muted">{{ t('dr.who') }}: {{ who }}</span>
      </div>
    </section>

    <section class="card">
      <h3>{{ t('dr.requests') }}</h3>
      <p v-if="!canApprove" class="small muted">{{ t('dr.needApprover') }}</p>
      <p v-if="!requests.length" class="small muted">—</p>
      <table v-else>
        <tr><th>{{ t('dr.source') }}</th><th>{{ t('dr.purpose') }}</th><th></th><th></th></tr>
        <tr v-for="r in requests.slice(0, 8)" :key="r.id">
          <td>{{ r.source }}<div class="small muted">{{ r.by }}</div></td>
          <td>{{ r.purpose }}<div class="mono small muted qprev" :title="r.query">{{ r.query }}</div></td>
          <td><span class="badge" :class="r.status === 'approved' ? 'ok' : r.status === 'rejected' ? 'bad' : 'PHONE'">{{ t('dr.status.' + r.status) }}</span></td>
          <td class="row">
            <template v-if="r.status === 'pending' && canApprove"><button class="primary" @click="decide(r, 'approved')">{{ t('dr.approve') }}</button><button @click="decide(r, 'rejected')">{{ t('dr.reject') }}</button></template>
            <button v-if="r.status === 'approved'" :disabled="running" @click="run(r)">▶ {{ t('dr.run') }}</button>
          </td>
        </tr>
      </table>
    </section>

    <section class="card" style="grid-column: 1 / -1">
      <div class="row" style="justify-content:space-between">
        <h3 style="margin:0">{{ t('dr.result') }} <span v-if="ranWith" class="small muted">· {{ t('dr.rows', { n: rows.length }) }}</span></h3>
        <span class="row noprint"><button :disabled="!rows.length" @click="exportJson">{{ t('dr.json') }}</button><button :disabled="!rows.length" @click="exportCsv">{{ t('dr.csv') }}</button></span>
      </div>
      <p v-if="loadingDb || running" class="small muted">{{ t('dr.loading') }}</p>
      <p v-if="error" class="small no" role="alert">{{ error }}</p>
      <div v-if="rows.length" class="tablewrap">
        <table>
          <tr><th v-for="k in cols" :key="k">{{ k }}</th></tr>
          <tr v-for="(r, i) in rows.slice(0, 50)" :key="i">
            <td v-for="k in cols" :key="k" class="mono">
              <template v-if="k === 'verified'"><span :class="r[k] ? 'yes' : 'no'">{{ r[k] ? '✔ ' + t('dr.verified') : '✘' }}</span></template>
              <template v-else>{{ cell(r[k]) }}</template>
            </td>
          </tr>
        </table>
      </div>

      <div v-if="ranWith && ranWith.source !== 'chain'" class="integrity" :class="integrity && integrity.bad.length ? 'badbox' : 'okbox'">
        <b>{{ t('dr.integrity') }}</b>
        <div v-if="integrity" class="small">
          {{ t('dr.checked', { n: integrity.checked }) }} · <span :class="integrity.bad.length ? 'no' : 'yes'">{{ integrity.bad.length ? integrity.bad.length + ' ' + t('dr.mismatch') : t('dr.match') }}</span>
          <ul v-if="integrity.bad.length" class="small"><li v-for="b in integrity.bad.slice(0, 5)" :key="b.event_id" class="mono">{{ b.lot_id }} · {{ b.step }} · {{ b.event_id.slice(0, 12) }}…</li></ul>
        </div>
        <p v-if="altered" class="small no">{{ t('dr.dbAltered') }}</p>
        <div class="row noprint"><button @click="tamperCopy">🕵 {{ t('dr.tamperDb') }}</button><button @click="resync">⟳ {{ t('dr.resync') }}</button></div>
      </div>
    </section>
  </div>
</template>
