<script setup>
import { t } from '../lib/i18n'
defineProps({ active: { type: Array, default: () => [] } })
const tiers = [6, 5, 4, 3, 2, 1]
</script>

<template>
  <div class="tiers">
    <div v-for="n in tiers" :key="n" class="tier" :class="{ on: active.includes(n) }">
      <span class="tn">{{ t('tier.word') }} {{ n }}</span>
      <span class="tname"><b>{{ t(`tier.${n}.n`) }}</b><small>{{ t(`tier.${n}.d`) }}</small></span>
      <span class="tbadge">{{ t(`tier.${n}.s`) }}</span>
    </div>
  </div>
</template>

<style scoped>
.tiers { display: grid; gap: 6px; }
.tier { display: grid; grid-template-columns: 62px 1fr auto; gap: 10px; align-items: center; background: #fff; border: 1px solid var(--line); border-radius: 8px; padding: 7px 10px; opacity: .65; }
.tier.on { opacity: 1; border-color: var(--teal); background: var(--mint); box-shadow: 0 0 0 2px #0f7b8833; }
.tn { font: 700 .72rem Consolas, monospace; color: var(--red); text-transform: uppercase; }
.tname { display: flex; flex-direction: column; line-height: 1.25; }
.tname b { color: var(--navy); font-size: .88rem; } .tname small { color: var(--muted); font-size: .75rem; }
.tbadge { font: .7rem Consolas, monospace; color: var(--navy); background: #e7ebf3; padding: 2px 7px; border-radius: 6px; text-align: right; }
@media (max-width: 560px) { .tier { grid-template-columns: 1fr; } .tbadge { text-align: left; } }
</style>
