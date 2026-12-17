<script setup>
import { ref, computed } from 'vue'
import { useChain } from '../../stores/chain'
import { t } from '../../lib/i18n'
import LabNode from '../node/LabNode.vue'

// The laboratory: sample intake and signed results, plus its own quality figures.
const c = useChain()
const lab = ref('LAB-02')
const mine = computed(() => c.s.events.filter((e) => e.type === 'ATTEST' && e.from === lab.value))
const pass = computed(() => mine.value.filter((e) => e.data.result === 'pass').length)
const avgM = computed(() => (mine.value.length ? (mine.value.reduce((a, e) => a + (e.data.moisture ?? e.data.moisturePct ?? 0), 0) / mine.value.length).toFixed(1) : '—'))
</script>

<template>
  <div class="row noprint" style="margin:10px 0">
    <label class="small muted" for="lsel">{{ t('nodes.device') }}</label>
    <select id="lsel" v-model="lab"><option value="LAB-02">{{ t('actor.LAB-02') }}</option><option value="LAB-05">{{ t('actor.LAB-05') }}</option></select>
  </div>
  <div class="grid g3" style="margin-bottom:12px">
    <div class="card"><div class="small muted">{{ t('org.lab.tests') }}</div><div class="stat">{{ mine.length }}</div></div>
    <div class="card"><div class="small muted">{{ t('org.lab.pass') }}</div><div class="stat">{{ mine.length ? Math.round((pass / mine.length) * 100) : 0 }}%</div></div>
    <div class="card"><div class="small muted">{{ t('org.lab.moisture') }}</div><div class="stat">{{ avgM }}</div></div>
  </div>
  <div class="devframe"><div class="devbar"><b>{{ t('nodes.lab') }} · {{ t('actor.' + lab) }}</b></div><div class="devbody"><LabNode :key="lab" :device="lab" /></div></div>
</template>
