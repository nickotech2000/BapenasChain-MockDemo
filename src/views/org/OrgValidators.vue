<script setup>
import { computed, ref } from 'vue'
import { useChain, CANDIDATES } from '../../stores/chain'
import { t } from '../../lib/i18n'
import { short } from '../../lib/crypto'

// The validator organisations seal blocks together (QBFT). Two thirds must agree, and admitting a new validator is a vote.
const c = useChain()
const msg = ref('')
const name = (v, i) => (i < 4 ? t('val.' + i) : v.name)
const head = (i) => c.rt.heads['v' + i] ?? c.height
const blocks = computed(() => c.s.blocks.slice(-8).reverse())
const nextCand = computed(() => CANDIDATES.find((x) => !c.s.validators.some((v) => v.name === x)))
function admit() { msg.value = c.admitValidator() ? t('val.admitted') : t('val.refused') }
</script>

<template>
  <div class="grid g3" style="margin:12px 0">
    <div class="card"><div class="small muted">{{ t('val.n') }}</div><div class="stat">{{ c.nVal }}</div></div>
    <div class="card"><div class="small muted">{{ t('val.live') }}</div><div class="stat">{{ c.liveCount }}</div></div>
    <div class="card"><div class="small muted">{{ t('val.quorum') }}</div><div class="stat" :style="{ color: c.quorumOk ? 'var(--ok)' : 'var(--red)' }">{{ c.quorum }}</div><div class="small">{{ c.quorumOk ? t('val.quorumOk') : t('val.quorumLost') }}</div></div>
  </div>

  <div class="grid g2">
    <section v-for="(v, i) in c.s.validators" :key="i" class="card" :class="{ valdown: !v.up }">
      <div class="row" style="justify-content:space-between">
        <h3 style="margin:0">{{ name(v, i) }}</h3>
        <span class="badge" :class="v.up ? 'ok' : 'bad'">{{ v.up ? t('vn.up') : t('vn.down') }}</span>
      </div>
      <table class="kvt">
        <tr><td>{{ t('val.role') }}</td><td>{{ v.founder ? t('val.founder') : t('val.member') }}</td></tr>
        <tr><td>{{ t('val.head') }}</td><td>#{{ head(i) }} <span v-if="c.height - head(i) > 0" class="no">(−{{ c.height - head(i) }})</span></td></tr>
        <tr><td>{{ t('fa.me.key') }}</td><td class="mono">{{ short(v.pub, 18) }}</td></tr>
      </table>
      <div class="row">
        <button @click="c.toggleValidator(i)">⏻ {{ v.up ? t('val.stop') : t('val.start') }}</button>
        <button @click="c.tamperValidator(i)">🕵 {{ t('val.rogue') }}</button>
      </div>
    </section>
  </div>

  <section class="card" style="margin-top:12px">
    <h3>{{ t('val.gov') }}</h3>
    <p class="small muted">{{ t('val.govHelp') }}</p>
    <div class="row">
      <button class="primary" :disabled="!nextCand" @click="admit">🗳 {{ t('val.admit', { n: nextCand || '—' }) }}</button>
      <span class="small">{{ msg }}</span>
    </div>
  </section>

  <section class="card" style="margin-top:12px">
    <h3>{{ t('val.blocks') }}</h3>
    <table>
      <tr><th>#</th><th>{{ t('val.sealedBy') }}</th><th>{{ t('val.tx') }}</th><th>root</th><th></th></tr>
      <tr v-for="b in blocks" :key="b.height">
        <td>{{ b.height }}</td><td>{{ c.s.validators[b.proposer] ? name(c.s.validators[b.proposer], b.proposer) : '—' }}</td><td>{{ b.count }}</td>
        <td class="mono">{{ short(b.root, 12) }}</td><td><span :class="c.blockValid(b) ? 'yes' : 'no'">{{ c.blockValid(b) ? '✔' : '✘' }}</span></td>
      </tr>
    </table>
  </section>
</template>
