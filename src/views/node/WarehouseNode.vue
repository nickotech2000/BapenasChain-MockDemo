<script setup>
import { ref, computed } from 'vue'
import { useChain, CARRIERS_OF } from '../../stores/chain'
import { t } from '../../lib/i18n'
import { buzz } from '../../lib/ui'

const props = defineProps({ device: { type: String, required: true } }) // warehouse id
const c = useChain()

const stock = computed(() => c.lotIds.filter((id) => c.ownerOf(id) === props.device))
const carriers = computed(() => CARRIERS_OF[props.device] || [])
const carrier = ref(carriers.value[0] || '')
const checked = ref({})
const sealOf = (id) => [...(c.lots[id] || [])].reverse().find((e) => e.data?.seal)?.data.seal || '—'
const pending = (id) => c.s.offers.find((o) => o.lotId === id)

// Two-party handover on one screen: the warehouse signs the offer, the carrier's device counter-signs.
function dispatch(id) {
  const o = c.offerHandover(id, carrier.value)
  if (o) { c.acceptOffer(o.id); buzz(25) }
}
</script>

<template>
  <section class="devcard">
    <h3>{{ t('wn.stock') }} ({{ stock.length }})</h3>
    <p v-if="!stock.length" class="muted">{{ t('nodes.empty') }}</p>
    <table v-else>
      <tr><th>Lot</th><th>kg</th><th>{{ t('wn.seal') }}</th><th></th><th></th></tr>
      <tr v-for="id in stock" :key="id">
        <td class="mono">{{ id }}</td>
        <td>{{ c.lastEvent(id).kg }}</td>
        <td class="mono">{{ sealOf(id) }} <span v-if="checked[id]" class="yes">✔</span></td>
        <td><button @click="checked[id] = true">{{ t('wn.check') }}</button></td>
        <td>
          <span v-if="pending(id)" class="small muted">⏳</span>
          <span v-else class="row">
            <select v-model="carrier" :aria-label="t('wn.carrier')"><option v-for="k in carriers" :key="k" :value="k">{{ t('actor.' + k) }}</option></select>
            <button class="primary" @click="dispatch(id)">{{ t('wn.dispatch') }}</button>
          </span>
        </td>
      </tr>
    </table>
  </section>
</template>
