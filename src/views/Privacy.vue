<script setup>
import { ref, computed } from 'vue'
import { useChain } from '../stores/chain'
import { hash, canonical, short } from '../lib/crypto'
import { t } from '../lib/i18n'

const c = useChain()
const lot = ref(c.lotIds.find((id) => c.attestOf(id)) || c.lotIds.at(-1) || '')
const viewer = ref('public')
const VIEWERS = { public: null, validator: null, farmer: 'FARMER-77', mill: 'MILL-03', lab: 'LAB-02', buyer: 'BUYER-08' }
const who = computed(() => VIEWERS[viewer.value])

const pente = computed(() => c.s.priv.find((p) => p.lotId === lot.value))
const noto = computed(() => c.s.noto.find((n) => n.lotId === lot.value))
const zeto = computed(() => c.s.zeto.find((z) => z.lotId === lot.value))
const hasLab = computed(() => !!c.attestOf(lot.value))

// Who can read what. Everyone sees the hashes on the chain; only listed parties see the content.
const ACCESS = {
  custody: () => true, // custody metadata is shared among members (hashes publicly)
  origin: (w) => !!w || false,
  lab: (w) => ['LAB-02', 'MILL-03', 'BUYER-08'].includes(w),
  terms: (w) => ['MILL-03', 'BUYER-08'].includes(w),
  token: (w) => ['MILL-03', 'LAB-02', 'BUYER-08'].includes(w),
  pay: (w) => ['MILL-03', 'FARMER-77'].includes(w),
  nik: (w) => w === 'FARMER-77'
}
const items = ['custody', 'origin', 'lab', 'terms', 'token', 'pay', 'nik']
const cols = ['public', 'validator', 'farmer', 'mill', 'lab', 'buyer']
const can = (item, col) => (item === 'custody' ? col !== 'public' ? true : false : ACCESS[item](VIEWERS[col]))
const canView = (item) => can(item, viewer.value)
const payOk = computed(() => zeto.value && hash(canonical({ to: zeto.value.to, amount: zeto.value.amount, salt: zeto.value.salt })) === zeto.value.commit)
const fmt = (n) => new Intl.NumberFormat().format(n)
</script>

<template>
  <div class="grid">
    <div class="card dark">
      <div class="kicker" style="color:#9fd3da">Paladin</div>
      <h1 style="color:#fff">{{ t('priv.title') }}</h1>
      <p>{{ t('priv.lead') }}</p>
      <div class="row">
        <b>{{ t('priv.lot') }}</b>
        <select v-model="lot"><option v-for="id in c.lotIds" :key="id" :value="id">{{ id }}</option></select>
        <b style="margin-left:12px">{{ t('priv.viewer') }}</b>
        <select v-model="viewer"><option v-for="k in cols" :key="k" :value="k">{{ t('priv.v.' + k) }}</option></select>
      </div>
    </div>

    <div v-if="!c.lotIds.length" class="card muted">{{ t('ver.nolots') }}</div>
    <template v-else>
      <div class="card" style="overflow-x:auto">
        <h2>{{ t('priv.m.title') }}</h2>
        <table class="mx">
          <tr><th>{{ t('priv.m.item') }}</th><th v-for="k in cols" :key="k" :class="{ cur: k === viewer }">{{ t('priv.v.' + k) }}</th></tr>
          <tr v-for="it in items" :key="it">
            <td>{{ t('priv.i.' + it) }}</td>
            <td v-for="k in cols" :key="k" :class="[can(it, k) ? 'yes' : 'muted', { cur: k === viewer }]">{{ can(it, k) ? '✔ ' + t('priv.m.open') : '🔒 ' + t('priv.m.hash') }}</td>
          </tr>
        </table>
      </div>

      <div class="grid g3">
        <!-- Pente -->
        <div class="card">
          <div class="kicker">PENTE</div>
          <h3>{{ t('priv.pente.t') }}</h3>
          <p class="small muted">{{ t('priv.pente.d') }}</p>
          <button class="primary wide" :disabled="!!pente" @click="c.shareTerms(lot)">{{ t('priv.btn.pente') }}</button>
          <div v-if="pente" class="box">
            <div class="small">{{ t('priv.c.onchain') }}</div>
            <div class="mono">{{ t('priv.commit') }}: {{ short(pente.marker, 22) }}</div>
            <div class="small" style="margin-top:6px">{{ t('priv.c.offchain') }}</div>
            <table v-if="canView('terms')" class="kv"><tr v-for="(v, k) in pente.terms" :key="k"><td>{{ k }}</td><td>{{ v }}</td></tr></table>
            <div v-else class="denied">{{ t('priv.hidden') }}</div>
          </div>
          <p v-else class="small muted">{{ t('priv.none') }}</p>
        </div>

        <!-- Noto -->
        <div class="card">
          <div class="kicker">NOTO</div>
          <h3>{{ t('priv.noto.t') }}</h3>
          <p class="small muted">{{ t('priv.noto.d') }}</p>
          <p v-if="!hasLab" class="small" style="color:var(--warn)">{{ t('priv.need.lab') }}</p>
          <div class="row">
            <button class="primary" :disabled="!hasLab || !!noto" @click="c.mintNoto(lot)">{{ t('priv.btn.noto') }}</button>
            <button :disabled="!noto || noto.holder === 'BUYER-08'" @click="c.transferNoto(lot)">{{ t('priv.btn.noto2') }}</button>
          </div>
          <div v-if="noto" class="box">
            <div class="small">{{ t('priv.c.onchain') }}</div>
            <div class="mono">{{ t('priv.commit') }}: {{ short(noto.commit, 22) }}</div>
            <div class="small" style="margin-top:6px">{{ t('priv.c.offchain') }}</div>
            <table v-if="canView('token')" class="kv">
              <tr><td>{{ t('priv.holder') }}</td><td>{{ noto.holder }}</td></tr><tr><td>{{ t('priv.notary') }}</td><td>{{ noto.notary }}</td></tr>
              <tr v-for="(h, i) in noto.history" :key="i"><td>#{{ i + 1 }}</td><td>{{ h.from || '—' }} → {{ h.to }} · {{ h.sigs.length }} ✔</td></tr>
            </table>
            <div v-else class="denied">{{ t('priv.hidden') }}</div>
          </div>
          <p v-else class="small muted">{{ t('priv.none') }}</p>
        </div>

        <!-- Zeto -->
        <div class="card">
          <div class="kicker">ZETO</div>
          <h3>{{ t('priv.zeto.t') }}</h3>
          <p class="small muted">{{ t('priv.zeto.d') }}</p>
          <button class="primary wide" :disabled="!!zeto" @click="c.payFarmer(lot)">{{ t('priv.btn.zeto') }}</button>
          <div v-if="zeto" class="box">
            <div class="small">{{ t('priv.c.onchain') }}</div>
            <div class="mono">{{ t('priv.commit') }}: {{ short(zeto.commit, 22) }}</div>
            <div class="mono">{{ t('priv.nullifier') }}: {{ short(zeto.nullifier, 18) }}</div>
            <div class="mono">{{ t('priv.proof') }}: {{ short(zeto.proof, 18) }}</div>
            <div class="small" style="margin-top:6px">{{ t('priv.c.offchain') }}</div>
            <div v-if="canView('pay')"><b>{{ t('priv.amount') }}: IDR {{ fmt(zeto.amount) }}</b>
              <div class="small yes">{{ payOk ? '✔ ' + t('priv.checkcommit') : '' }}</div></div>
            <div v-else class="denied">{{ t('priv.hidden') }}</div>
          </div>
          <p v-else class="small muted">{{ t('priv.none') }}</p>
        </div>
      </div>
      <p class="small muted">{{ t('priv.simulated') }}</p>
    </template>
  </div>
</template>

<style scoped>
.mx td, .mx th { text-align: center; } .mx td:first-child, .mx th:first-child { text-align: left; }
.cur { background: var(--mint); } .mx th.cur { background: var(--teal); }
.box { margin-top: 10px; background: #f3f0e6; border-radius: 10px; padding: 10px; } .box .mono { margin: 2px 0; }
.kv td { padding: 3px 6px; border-bottom: 1px dashed var(--line); } .kv td:first-child { color: var(--muted); width: 90px; }
.denied { background: #fbe3e6; color: #9c0b22; border-radius: 8px; padding: 8px; font-weight: 600; }
</style>
