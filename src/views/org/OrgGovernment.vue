<script setup>
import { computed, ref } from 'vue'
import { useChain, regionOfActor, CANDIDATES } from '../../stores/chain'
import { t } from '../../lib/i18n'

// The government view (Bappenas and the ministry): are the lots clean, who needs attention, and the votes it holds as a validator.
const c = useChain()
const msg = ref('')
const lots = computed(() => c.lotIds.filter((id) => !c.lots[id][0].attack))
const region = (id) => regionOfActor(c.lots[id][0].to)
const issues = computed(() => c.s.events.filter((e) => e.type === 'ISSUE'))
const high = computed(() => issues.value.filter((e) => e.data.severity === 'high'))
const forged = computed(() => c.s.events.filter((e) => e.attack).length)
const noClear = computed(() => lots.value.filter((id) => /no clearing/i.test(String(c.lots[id][0].data.practices || ''))).length)
const eudr = computed(() => (lots.value.length ? Math.round((noClear.value / lots.value.length) * 100) : 0))
const verified = computed(() => lots.value.filter((id) => c.verifyLot(id)?.status === 'VERIFIED').length)
const byRegion = computed(() => ['sulut', 'riau'].map((r) => {
  const ids = lots.value.filter((id) => region(id) === r)
  return {
    r, lots: ids.length,
    kg: ids.reduce((a, id) => a + (c.lots[id].find((e) => e.type === 'HARVEST')?.kg ?? 0), 0),
    issues: issues.value.filter((e) => region(e.lotId) === r).length
  }
}))
const pending = computed(() => { try { return JSON.parse(localStorage.getItem('mpc-demo-dreq') || '[]').filter((x) => x.status === 'pending').length } catch { return 0 } })
const nextCand = computed(() => CANDIDATES.find((x) => !c.s.validators.some((v) => v.name === x)))
function vote() { msg.value = c.admitValidator() ? t('val.admitted') : t('val.refused') }
</script>

<template>
  <div class="grid g3" style="margin:12px 0">
    <div class="card"><div class="small muted">{{ t('gov.lots') }}</div><div class="stat">{{ lots.length }}</div><div class="small">{{ t('gov.verified', { n: verified }) }}</div></div>
    <div class="card"><div class="small muted">{{ t('gov.eudr') }}</div><div class="stat">{{ eudr }}%</div><div class="small muted">{{ t('gov.eudrHelp') }}</div></div>
    <div class="card"><div class="small muted">{{ t('gov.high') }}</div><div class="stat" :style="{ color: high.length ? 'var(--red)' : 'var(--ok)' }">{{ high.length }}</div><div class="small">{{ t('gov.forged', { n: forged }) }}</div></div>
  </div>
  <div class="grid g2">
    <section class="card">
      <h3>{{ t('gov.byRegion') }}</h3>
      <table>
        <tr><th>{{ t('nodes.region') }}</th><th>{{ t('gov.lots') }}</th><th>kg</th><th>{{ t('gov.issues') }}</th></tr>
        <tr v-for="x in byRegion" :key="x.r"><td>{{ t('region.' + x.r) }}</td><td>{{ x.lots }}</td><td>{{ x.kg.toLocaleString() }}</td><td>{{ x.issues }}</td></tr>
      </table>
    </section>
    <section class="card">
      <h3>{{ t('gov.requests') }}</h3>
      <p class="small">{{ t('gov.pending', { n: pending }) }}</p>
      <router-link to="/data-request"><button class="primary">{{ t('nav.dr') }} →</button></router-link>
      <h3 style="margin-top:14px">{{ t('val.gov') }}</h3>
      <p class="small muted">{{ t('val.govHelp') }}</p>
      <div class="row"><button :disabled="!nextCand" @click="vote">🗳 {{ t('val.admit', { n: nextCand || '—' }) }}</button><span class="small">{{ msg }}</span></div>
    </section>
    <section class="card" style="grid-column: 1 / -1">
      <h3>{{ t('gov.attention') }}</h3>
      <p v-if="!issues.length" class="small muted">{{ t('nodes.empty') }}</p>
      <table v-else>
        <tr><th>Lot</th><th>{{ t('nodes.region') }}</th><th></th><th>{{ t('gov.issue') }}</th><th></th></tr>
        <tr v-for="e in issues.slice(-8).reverse()" :key="e.id">
          <td class="mono">{{ e.lotId }}</td><td>{{ t('region.' + region(e.lotId)) }}</td>
          <td><span class="badge" :class="e.data.severity === 'high' ? 'ALERT' : e.data.severity === 'med' ? 'HUB' : 'PHONE'">{{ t('sev.' + e.data.severity) }}</span></td>
          <td>{{ t('issue.' + e.data.code) }} · <span class="small muted">{{ e.data.detail }}</span></td>
          <td><router-link :to="`/v/${e.lotId}`" class="small">{{ t('pn.passport') }}</router-link></td>
        </tr>
      </table>
    </section>
  </div>
</template>
