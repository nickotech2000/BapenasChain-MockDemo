<script setup>
import { ref, computed } from 'vue'
import { useChain, NODE_DEFS } from '../stores/chain'
import { t } from '../lib/i18n'
import { short } from '../lib/crypto'

const c = useChain()
const kind = ref('all')
const node = ref('all')
const kinds = ['tree', 'harvest', 'weigh', 'dry', 'lab', 'store', 'truck', 'port']
const ICON = { tree: '🌴', harvest: '🥥', weigh: '⚖️', dry: '☀️', lab: '🔬', store: '🏚️', truck: '🚚', port: '🚢' }
const rows = computed(() => c.rt.feed.filter((r) => (kind.value === 'all' || r.kind === kind.value) && (node.value === 'all' || r.node === node.value)).slice(0, 30))
const evs = computed(() => c.s.events.filter((e) => e.type !== 'TELEMETRY').slice(-14).reverse())
const issues = computed(() => c.s.events.filter((e) => e.type === 'ISSUE').slice(-8).reverse())
const line = (d) => Object.entries(d).map(([k, v]) => `${k}: ${v}`).join(' · ')
</script>

<template>
  <div class="grid">
    <div class="card dark">
      <h1 style="color:#fff">{{ t('feed.title') }}</h1>
      <p>{{ t('feed.lead') }}</p>
      <div class="row">
        <b>{{ c.rt.feedTotal }}</b> {{ t('feed.total') }}
        <select v-model="kind"><option value="all">{{ t('feed.allkinds') }}</option><option v-for="k in kinds" :key="k" :value="k">{{ ICON[k] }} {{ t('feed.k.' + k) }}</option></select>
        <select v-model="node"><option value="all">{{ t('feed.allnodes') }}</option><option v-for="d in NODE_DEFS" :key="d.id" :value="d.id">{{ t('node.' + d.id) }}</option></select>
      </div>
    </div>

    <div class="card">
      <h2>🤖 {{ t('auto.title') }}</h2>
      <p class="small muted">{{ t('auto.lead') }}</p>
      <div class="grid g3">
        <div class="pn"><div class="stat" style="font-size:1.4rem">{{ c.rt.apStats.lots }}</div>{{ t('auto.lots') }}</div>
        <div class="pn"><div class="stat" style="font-size:1.4rem">{{ c.rt.apStats.inspections }}</div>{{ t('auto.insp.n') }}</div>
        <div class="pn"><div class="stat" style="font-size:1.4rem">{{ c.rt.apStats.issues }}</div>{{ t('auto.issues') }}</div>
        <div class="pn"><div class="stat" style="font-size:1.4rem">{{ c.rt.apStats.tampers }}</div>{{ t('auto.tampers') }}</div>
        <div class="pn"><div class="stat" style="font-size:1.4rem">{{ c.rt.apStats.attacks }}</div>{{ t('auto.attacks') }}</div>
        <div class="pn"><div class="stat" style="font-size:1.4rem">{{ c.summary.anchored }}</div>{{ t('auto.anchored') }}</div>
      </div>
      <label class="sw" style="margin-top:8px"><input v-model="c.rt.autopilot" type="checkbox" /> {{ t('auto.on') }}</label>
    </div>

    <div class="card">
      <h2>{{ t('auto.events') }}</h2>
      <table>
        <tr><th>Lot</th><th>{{ t('feed.kind') }}</th><th>{{ t('hub.step') }}</th><th>{{ t('feed.device') }}</th><th>Status</th></tr>
        <tr v-for="e in evs" :key="e.id"><td class="mono small">{{ e.lotId }}</td><td class="small">{{ e.type }}</td><td>{{ t('step.' + e.step) }}</td><td class="small">{{ e.from }}</td>
          <td><span class="badge" :class="e.status">{{ t('st.' + e.status) }}</span> <span v-if="e.block != null" class="small">#{{ e.block }}</span> <span v-if="e.attack" class="small" style="color:var(--red)">{{ t('auto.forged') }}</span></td></tr>
      </table>
      <h3 style="margin-top:12px">⚠ {{ t('auto.issueList') }}</h3>
      <div v-if="!issues.length" class="small muted">{{ t('auto.noissue') }}</div>
      <div v-for="e in issues" :key="e.id" class="small" style="margin:4px 0"><span class="badge" :class="e.data.severity === 'high' ? 'ALERT' : e.data.severity === 'med' ? 'HUB' : 'PHONE'">{{ t('sev.' + e.data.severity) }}</span> <b>{{ t('issue.' + e.data.code) }}</b> · <span class="mono">{{ e.lotId }}</span> · {{ e.data.detail }} <span v-if="e.block != null">🔗 #{{ e.block }}</span></div>
    </div>

    <div class="card">
      <h2>{{ t('feed.pernode') }}</h2>
      <div class="grid g3">
        <div v-for="d in NODE_DEFS" :key="d.id" class="pn" :class="{ off: !c.isUp(d.id) }">
          <b>{{ t('node.' + d.id) }}</b><div class="stat" style="font-size:1.4rem">{{ c.rt.feedN[d.id] ?? 0 }}</div><div class="small muted">{{ t('feed.collected') }}</div>
        </div>
      </div>
    </div>

    <div class="card">
      <h2>{{ t('feed.live') }}</h2>
      <p v-if="!c.rt.running" class="small" style="color:var(--red)">{{ t('chain.stoppedmsg') }}</p>
      <table>
        <tr><th>#</th><th>{{ t('feed.time') }}</th><th>{{ t('feed.kind') }}</th><th>{{ t('feed.node') }}</th><th>{{ t('feed.device') }}</th><th>{{ t('feed.reading') }}</th><th>{{ t('feed.sig') }}</th></tr>
        <tr v-if="!rows.length"><td colspan="7" class="muted">{{ t('feed.empty') }}</td></tr>
        <tr v-for="r in rows" :key="r.n">
          <td>{{ r.n }}</td><td class="small">{{ r.t }}</td><td>{{ ICON[r.kind] }} {{ t('feed.k.' + r.kind) }}</td><td class="small">{{ t('node.' + r.node) }}</td>
          <td class="small">{{ r.actor }}</td><td class="small">{{ line(r.data) }}</td><td class="mono">{{ short(r.sig, 10) }}</td>
        </tr>
      </table>
      <p class="small muted">{{ t('feed.note') }}</p>
    </div>
  </div>
</template>

<style scoped>
.pn { background: #f3f0e6; border-radius: 10px; padding: 10px; } .pn.off { opacity: .45; }
</style>
