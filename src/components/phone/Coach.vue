<script setup>
import { ref, watch } from 'vue'
import { t } from '../../lib/i18n'
import { coachReplay } from '../../lib/ui'

// A short first-run walkthrough per app. It is remembered per phone and app, and can be replayed from the Me tab.
const props = defineProps({ app: { type: String, required: true }, dev: { type: String, default: 'A' } })
const KEY = `mpc-demo-coach-${props.dev}-${props.app}`
let seen = false
try { seen = localStorage.getItem(KEY) === '1' } catch { /* ignore */ }
const open = ref(!seen)
const step = ref(1)
const N = 3
function close() { open.value = false; step.value = 1; try { localStorage.setItem(KEY, '1') } catch { /* ignore */ } }
watch(coachReplay, () => { step.value = 1; open.value = true })
</script>

<template>
  <div v-if="open" class="coach" role="dialog" :aria-label="t('coach.title')">
    <div class="coachcard">
      <div class="small muted">{{ step }} / {{ N }}</div>
      <h3>{{ t('coach.' + app + '.' + step + '.t') }}</h3>
      <p>{{ t('coach.' + app + '.' + step + '.d') }}</p>
      <div class="row" style="justify-content:space-between">
        <button class="link" @click="close">{{ t('tour.skip') }}</button>
        <button class="primary" @click="step < N ? step++ : close()">{{ step < N ? t('tour.next') : t('coach.go') }}</button>
      </div>
    </div>
  </div>
</template>
