<script setup>
import { ref, watch, onMounted } from 'vue'
import { useChain } from './stores/chain'
import { t, lang, setLang, logText } from './lib/i18n'
import Tour from './components/Tour.vue'
import Presenter from './components/Presenter.vue'
const c = useChain()
setLang(lang.value)
onMounted(() => c.start()) // the chain starts with the website

// Global toasts: every new activity entry pops up briefly, like a real app's notifications.
const toasts = ref([])
let n = 0
watch(() => c.s.log[0], (l, old) => {
  if (!l || l === old || l.kind === 'info') return
  const id = ++n
  toasts.value.push({ id, kind: l.kind, text: logText(l) })
  setTimeout(() => { toasts.value = toasts.value.filter((x) => x.id !== id) }, 4200)
})
</script>

<template>
  <router-view />
  <div class="demoribbon noprint" aria-hidden="true">DEMO</div>
  <Tour />
  <Presenter />
  <div class="toasts" aria-live="polite">
    <div v-for="x in toasts" :key="x.id" class="toast" :class="x.kind">{{ x.text }}</div>
  </div>
</template>
