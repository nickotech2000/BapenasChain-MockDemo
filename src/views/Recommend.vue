<script setup>
import { computed } from 'vue'
import { useChain, NODE_DEFS, faultsOf } from '../stores/chain'
import { t } from '../lib/i18n'

const c = useChain()
const RELAY_OF = { village: 'partnerA', village2: 'partnerA', village3: 'partnerC', transport: 'partnerB', lab: 'partnerA' }
const PRIO = ['now', 'now', 'next', 'next', 'next', 'now', 'now', 'later', 'next', 'now']

// Observations are computed from the network that is running in this browser right now.
const obs = computed(() => {
  const out = []
  const n = c.nVal, q = c.quorum
  out.push({ k: 'val', p: { n, q, f: faultsOf(n), m: c.liveCount - q } })
  const founders = c.s.validators.filter((v) => v.founder).length
  out.push({ k: 'founder', p: { p: Math.round((founders / n) * 100) } })
  const load = {}
  for (const r of Object.values(RELAY_OF)) load[r] = (load[r] || 0) + 1
  const [node, k] = Object.entries(load).sort((x, y) => y[1] - x[1])[0]
  out.push({ k: 'relay', p: { node: t('node.' + node), k } })
  const byLink = {}
  for (const b of c.s.blocks) if (b.count) { const e = (byLink[b.link] ??= { c: 0, n: 0 }); e.c += b.cost; e.n += b.count }
  const worst = Object.entries(byLink).sort((x, y) => y[1].c / y[1].n - x[1].c / x[1].n)[0]
  if (worst) out.push({ k: 'link', p: { link: t('link.' + worst[0]), c: (worst[1].c / worst[1].n).toFixed(5) } })
  const waiting = c.s.events.filter((e) => e.status === 'HUB' || e.status === 'MEMPOOL')
  const oldest = waiting.length ? Math.round((Date.now() - Math.min(...waiting.map((e) => e.hubAt ?? e.t0))) / 1000) : 0
  out.push({ k: 'queue', p: { n: waiting.length, s: oldest } })
  const down = NODE_DEFS.filter((d) => !c.isUp(d.id)).length + c.s.validators.filter((v) => !v.up).length
  const behind = NODE_DEFS.filter((d) => c.height - (c.rt.heads[d.id] ?? c.height) > 0).length
  out.push({ k: 'down', p: { n: down, m: behind } })
  return out
})
const hasData = computed(() => c.s.events.length > 0)
</script>

<template>
  <div class="grid">
    <div class="card dark">
      <h1 style="color:#fff">{{ t('rec.title') }}</h1>
      <p>{{ t('rec.lead') }}</p>
    </div>

    <div class="card">
      <h2>{{ t('rec.obs') }}</h2>
      <ul class="obs">
        <li v-for="o in obs" :key="o.k">{{ t('rec.o.' + o.k, o.p) }}</li>
        <li v-if="!hasData" class="muted">{{ t('rec.o.none') }}</li>
      </ul>
      <router-link to="/live"><button>{{ t('nav.live') }}</button></router-link>
    </div>

    <div class="card">
      <h2>{{ t('rec.list') }}</h2>
      <div v-for="i in 10" :key="i" class="rec">
        <span class="badge" :class="PRIO[i - 1] === 'now' ? 'ALERT' : PRIO[i - 1] === 'next' ? 'PHONE' : 'HUB'">{{ t('rec.p.' + PRIO[i - 1]) }}</span>
        <div><b>{{ t(`rec.r${i}.t`) }}</b><p class="small">{{ t(`rec.r${i}.b`) }}</p></div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.obs li { margin: 6px 0; } .rec { display: flex; gap: 12px; padding: 10px 0; border-bottom: 1px dashed var(--line); } .rec .badge { height: fit-content; white-space: nowrap; } .rec p { margin: 2px 0 0; }
</style>
