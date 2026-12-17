<script setup>
import { ref, computed, watch } from 'vue'
import { useChain, MILL_LAB } from '../stores/chain'
import { t } from '../lib/i18n'
import { buzz, missions } from '../lib/ui'

// Sample intake and test entry for one lab. Used by the lab node console and by the Mutu phone app.
const props = defineProps({ lab: { type: String, required: true } })
const emit = defineEmits(['signed'])
const c = useChain()

const queue = computed(() => c.lotIds.filter((id) => MILL_LAB[c.ownerOf(id)] === props.lab && !c.attestOf(id)))
const lot = ref('')
watch(queue, (q) => { if (!q.includes(lot.value)) lot.value = q[0] || '' }, { immediate: true })
const moisture = ref(4.8)
const afla = ref(2)
const sample = ref('')
watch(lot, (id) => { sample.value = id ? 'S-' + id.slice(4, 8) + '-' + Math.floor(Math.random() * 90 + 10) : '' }, { immediate: true })
const verdict = computed(() => (moisture.value <= 8 && afla.value <= 10 ? 'pass' : 'retest'))
function sign() {
  if (!lot.value) return
  c.attest(lot.value, { moisture: +moisture.value, aflatoxinPpb: +afla.value, result: verdict.value, sample: sample.value })
  buzz(25)
  missions.value.attest = true
  emit('signed', lot.value)
}
</script>

<template>
  <p class="small muted">{{ t('ln.queue') }}: {{ queue.length }}</p>
  <p v-if="!lot" class="muted">{{ t('nodes.empty') }}</p>
  <form v-else class="col" @submit.prevent="sign">
    <label class="small" for="ll">{{ t('trip.lot') }}</label>
    <select id="ll" v-model="lot"><option v-for="id in queue" :key="id" :value="id">{{ id }}</option></select>
    <label class="small" for="ls">{{ t('ln.sample') }}</label>
    <input id="ls" v-model="sample" class="inp wideinp" />
    <label class="small" for="lm">{{ t('ln.moisture') }}</label>
    <input id="lm" v-model.number="moisture" type="number" step="0.1" min="0" class="inp wideinp" />
    <label class="small" for="la">{{ t('ln.afla') }}</label>
    <input id="la" v-model.number="afla" type="number" step="0.5" min="0" class="inp wideinp" />
    <p class="small muted">{{ t('ln.limit') }}</p>
    <div class="row"><b>{{ t('ln.result') }}:</b> <span class="badge" :class="verdict === 'pass' ? 'ok' : 'bad'">{{ t('ln.' + verdict) }}</span></div>
    <button class="primary" type="submit">🧪 {{ t('ln.sign') }}</button>
  </form>
</template>
