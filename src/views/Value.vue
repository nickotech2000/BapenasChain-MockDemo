<script setup>
import { ref, reactive, computed } from 'vue'
import { t } from '../lib/i18n'
import FairShare from '../components/FairShare.vue'
import { stages, NUTS_PER_TONNE, NUTS_PER_CONTAINER, KG_PER_NUT, EUR_PER_USD, money } from '../lib/pricing'

// Illustrative assumptions only. The user can change every number.
const a = reactive({ shipments: 1200, price: 25000, premium: 2, days: 3, daycost: 150, dispute: 1.5, loss: 10, fee: 15, fixed: 60000 })
const fmt = (n) => '$' + new Intl.NumberFormat().format(Math.round(n))
const out = computed(() => {
  const prem = a.shipments * a.price * (a.premium / 100)
  const delay = a.shipments * a.days * a.daycost
  const fraud = a.shipments * (a.dispute / 100) * a.price * (a.loss / 100) * 0.5
  const total = prem + delay + fraud
  const running = a.fixed + a.shipments * a.fee
  return { prem, delay, fraud, total, running, net: total - running }
})
const cur = ref('USD')
const st = stages
const nuts = ref(10000)
const rows = computed(() => st.map((s, i) => ({ ...s, gain: i ? s.price - st[i - 1].price - st[i - 1].haul : 0 })))
const fx = (n) => new Intl.NumberFormat().format(Math.round(n))
const fields = [
  ['shipments', 'calc.shipments', 50], ['price', 'calc.price', 500], ['premium', 'calc.premium', 0.5], ['days', 'calc.days', 0.5], ['daycost', 'calc.daycost', 10],
  ['dispute', 'calc.dispute', 0.1], ['loss', 'calc.loss', 1], ['fee', 'calc.fee', 1], ['fixed', 'calc.fixed', 5000]
]
</script>

<template>
  <div class="grid">
    <div class="card dark">
      <h1 style="color:#fff">{{ t('value.title') }}</h1>
      <p style="font-size:1.1rem">{{ t('value.cta') }}</p>
      <p class="small" style="color:#9fb0cf">{{ t('value.lead') }}</p>
    </div>

    <div class="card">
      <table class="cmpt">
        <tr><th></th><th>{{ t('value.today') }}</th><th>{{ t('value.with') }}</th></tr>
        <tr v-for="i in 5" :key="i"><td><b>{{ t(`value.r${i}.k`) }}</b></td><td class="bad">✘ {{ t(`value.r${i}.a`) }}</td><td class="good">✔ {{ t(`value.r${i}.b`) }}</td></tr>
      </table>
    </div>

    <div class="card">
      <h2>{{ t('value.calc') }}</h2>
      <p class="small muted">{{ t('value.calcNote') }}</p>
      <div class="grid g3">
        <label v-for="f in fields" :key="f[0]" class="fld">{{ t(f[1]) }}
          <input v-model.number="a[f[0]]" type="number" :step="f[2]" min="0" />
        </label>
      </div>
      <table class="res">
        <tr><td>{{ t('calc.prem') }}</td><td>{{ fmt(out.prem) }}</td></tr>
        <tr><td>{{ t('calc.delay') }}</td><td>{{ fmt(out.delay) }}</td></tr>
        <tr><td>{{ t('calc.fraud') }}</td><td>{{ fmt(out.fraud) }}</td></tr>
        <tr class="sum"><td>{{ t('calc.total') }}</td><td>{{ fmt(out.total) }}</td></tr>
        <tr><td>{{ t('calc.running') }}</td><td>− {{ fmt(out.running) }}</td></tr>
        <tr class="net" :class="{ neg: out.net < 0 }"><td>{{ t('calc.net') }}</td><td>{{ fmt(out.net) }}</td></tr>
      </table>
    </div>

    <div class="card">
      <div class="row" style="justify-content:space-between">
        <h2>🥥 {{ t('price.title') }}</h2>
        <div class="row"><button :class="{ primary: cur === 'USD' }" @click="cur = 'USD'">USD $</button><button :class="{ primary: cur === 'EUR' }" @click="cur = 'EUR'">EUR €</button></div>
      </div>
      <p class="small muted">{{ t('price.note', { nt: fx(NUTS_PER_TONNE), nc: fx(NUTS_PER_CONTAINER), kg: KG_PER_NUT, fx: EUR_PER_USD }) }}</p>
      <div style="overflow-x:auto"><table>
        <tr><th>{{ t('price.step') }}</th><th>{{ t('price.perNut') }}</th><th>{{ t('price.haul') }}</th><th>{{ t('price.perTon') }}</th><th>{{ t('price.bulk', { n: fx(nuts) }) }}</th><th>{{ t('price.perCont') }}</th></tr>
        <tr v-for="r in rows" :key="r.k">
          <td><b>{{ t('price.s.' + r.k) }}</b></td>
          <td><input v-model.number="r.price" type="number" step="0.005" min="0" class="mini" /> <small>{{ money(r.price, cur) }}</small></td>
          <td>{{ r.haul ? money(r.haul, cur) : '—' }}</td>
          <td>{{ money(r.price * NUTS_PER_TONNE, cur, 0) }}</td>
          <td>{{ money(r.price * nuts, cur, 0) }}</td>
          <td>{{ money(r.price * NUTS_PER_CONTAINER, cur, 0) }}</td>
        </tr>
      </table></div>
      <label class="fld" style="max-width:240px;margin-top:8px">{{ t('price.nuts') }}<input v-model.number="nuts" type="number" step="1000" min="0" /></label>
      <p class="small">{{ t('price.trace', { a: money(st[5].price * NUTS_PER_CONTAINER * 0.02, cur, 0) }) }}</p>
    </div>

    <div class="card"><FairShare /></div>

    <div class="card">
      <h2>{{ t('value.who') }}</h2>
      <table>
        <tr><th>{{ t('value.col.who') }}</th><th>{{ t('value.col.runs') }}</th><th>{{ t('value.col.gain') }}</th></tr>
        <tr v-for="i in 6" :key="i"><td><b>{{ t(`value.w${i}.n`) }}</b></td><td>{{ t(`value.w${i}.r`) }}</td><td>{{ t(`value.w${i}.g`) }}</td></tr>
      </table>
      <div class="row" style="margin-top:12px">
        <router-link to="/story"><button>{{ t('nav.story') }}</button></router-link>
        <router-link to="/recommend"><button class="primary">{{ t('nav.recommend') }}</button></router-link>
      </div>
    </div>
  </div>
</template>

<style scoped>
.mini { width: 78px; padding: 4px; border: 1px solid var(--line); border-radius: 6px; font: inherit; }
.cmpt td, .cmpt th { padding: 10px; font-size: 1rem; } .bad { color: #9c0b22; } .good { color: #0f6a37; font-weight: 600; }
.fld { display: flex; flex-direction: column; gap: 4px; font-size: .85rem; color: var(--muted); } .fld input { padding: 8px; border: 1px solid var(--line); border-radius: 8px; font: inherit; }
.res { margin-top: 14px; font-size: 1rem; } .res td:last-child { text-align: right; font-weight: 700; }
.res .sum td { border-top: 2px solid var(--navy); } .res .net td { background: #d5f0df; color: #0f6a37; font-size: 1.2rem; } .res .net.neg td { background: #fbd9de; color: #9c0b22; }
</style>
