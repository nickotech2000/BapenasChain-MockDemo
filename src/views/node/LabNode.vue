<script setup>
import { computed } from 'vue'
import { useChain } from '../../stores/chain'
import { t } from '../../lib/i18n'
import LabForm from '../../components/LabForm.vue'

const props = defineProps({ device: { type: String, required: true } }) // lab id
const c = useChain()
const recent = computed(() => c.s.events.filter((e) => e.type === 'ATTEST' && e.from === props.device).slice(-5).reverse())
</script>

<template>
  <div class="grid g2">
    <section class="devcard">
      <h3>{{ t('ln.title') }}</h3>
      <LabForm :lab="device" />
    </section>
    <section class="devcard">
      <h3>{{ t('ln.done') }}</h3>
      <p v-if="!recent.length" class="small muted">{{ t('nodes.empty') }}</p>
      <table v-else>
        <tr><th>Lot</th><th>%</th><th>ppb</th><th>{{ t('ln.result') }}</th><th></th></tr>
        <tr v-for="e in recent" :key="e.id">
          <td class="mono">{{ e.lotId }}</td><td>{{ e.data.moisture ?? e.data.moisturePct }}</td><td>{{ e.data.aflatoxinPpb }}</td>
          <td>{{ e.data.result }}</td><td><span class="badge" :class="e.status">{{ t('st2.' + e.status) }}</span></td>
        </tr>
      </table>
    </section>
  </div>
</template>
