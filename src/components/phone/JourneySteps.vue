<script setup>
import { computed } from 'vue'
import { useChain } from '../../stores/chain'
import { t } from '../../lib/i18n'

// Where a lot is on its way from plot to port: done steps are green, the next one is highlighted.
const props = defineProps({ lot: { type: String, required: true } })
const c = useChain()
const ORDER = ['Plot', 'Harvest', 'Collect', 'Process', 'Attest', 'Store', 'Ship', 'Export']
const steps = computed(() => {
  const have = new Set((c.lots[props.lot] || []).map((e) => e.step))
  const nextIdx = ORDER.findIndex((s) => !have.has(s))
  return ORDER.map((s, i) => ({ s, done: have.has(s), now: i === nextIdx }))
})
</script>

<template>
  <ol class="jsteps" :aria-label="t('js.title')">
    <li v-for="x in steps" :key="x.s" :class="{ done: x.done, now: x.now }">
      <i>{{ x.done ? '✓' : '' }}</i><span>{{ t('step.' + x.s) }}</span>
    </li>
  </ol>
</template>
