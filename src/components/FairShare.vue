<script setup>
import { ref, computed } from 'vue'
import { t } from '../lib/i18n'
import { stages, money, nutsOfKg, NUTS_PER_CONTAINER } from '../lib/pricing'

const props = defineProps({ kg: { type: Number, default: 0 } })
const cur = ref('USD')
const nuts = computed(() => (props.kg ? nutsOfKg(props.kg) : NUTS_PER_CONTAINER))
// Each step keeps the price difference minus the haul cost it paid. The farmer keeps the farm-gate price.
const segs = computed(() => {
  const s = stages
  const out = [{ k: 'farm', v: s[0].price }]
  for (let i = 1; i < s.length; i++) out.push({ k: s[i].k, v: Math.max(0, s[i].price - s[i - 1].price) })
  const total = s.at(-1).price
  return out.map((o) => ({ ...o, pct: (o.v / total) * 100 }))
})
const total = computed(() => stages.at(-1).price)
const farmPct = computed(() => (stages[0].price / total.value) * 100)
const premium = computed(() => total.value * 0.02)
const withPct = computed(() => ((stages[0].price + premium.value * 0.5) / (total.value + premium.value)) * 100)
const COLORS = ['#1f8a70', '#c8962a', '#3b6ea8', '#8a5fa8', '#c0392b', '#7a7a7a']
</script>

<template>
  <div>
    <div class="row" style="justify-content:space-between">
      <h2 style="margin:0">💱 {{ t('fair.title') }}</h2>
      <div class="row"><button :class="{ primary: cur === 'USD' }" @click="cur = 'USD'">USD</button><button :class="{ primary: cur === 'EUR' }" @click="cur = 'EUR'">EUR</button></div>
    </div>
    <p class="small muted">{{ t('fair.note', { n: nuts.toLocaleString(), v: money(total * nuts, cur, 0) }) }}</p>
    <div class="bar"><span v-for="(s, i) in segs" :key="s.k" :style="{ width: s.pct + '%', background: COLORS[i] }" :title="t('price.s.' + s.k)">{{ s.pct > 9 ? Math.round(s.pct) + '%' : '' }}</span></div>
    <div class="legend"><span v-for="(s, i) in segs" :key="s.k"><i :style="{ background: COLORS[i] }"></i>{{ t('price.s.' + s.k) }} {{ money(s.v * nuts, cur, 0) }}</span></div>
    <p class="fshare"><b>{{ t('fair.farmer') }}: {{ Math.round(farmPct) }}%</b> → <b class="up">{{ Math.round(withPct) }}%</b> {{ t('fair.with') }}</p>
    <p class="small muted">{{ t('fair.assume') }}</p>
  </div>
</template>

<style scoped>
.bar { display: flex; height: 34px; border-radius: 8px; overflow: hidden; margin: 8px 0; } .bar span { color: #fff; font-weight: 700; display: grid; place-items: center; font-size: .85rem; }
.legend { display: flex; flex-wrap: wrap; gap: 6px 14px; font-size: .8rem; } .legend i { display: inline-block; width: 10px; height: 10px; border-radius: 2px; margin-right: 4px; }
.fshare { font-size: 1.05rem; } .up { color: #0f6a37; }
</style>
