<script setup>
import { computed, watch, nextTick, onMounted, onBeforeUnmount } from 'vue'
import { useRouter } from 'vue-router'
import { t } from '../lib/i18n'
import { tourOn, tourStep } from '../lib/ui'
import { useChain } from '../stores/chain'
import { user, login } from '../lib/auth'
import { ref } from 'vue'

const router = useRouter()
const c = useChain()

// Each step opens a page and (optionally) pulses one element on it.
const lastLot = () => c.lotIds.filter((id) => !c.lots[id][0].attack).at(-1) || ''
const STEPS = [
  { to: () => '/' },
  { to: () => '/story' },
  { to: () => '/phone', sel: '.phoneframe' },
  { to: () => '/live' },
  { to: () => '/overview' },
  { to: () => '/map' },
  { to: () => `/v/${lastLot()}`, sel: '.ppstatus' },
  { to: () => '/value' }
]
const last = STEPS.length - 1
const step = computed(() => tourStep.value + 1)

let cleanup = null
function highlight(sel) {
  cleanup?.()
  if (!sel) return
  setTimeout(() => {
    const el = document.querySelector(sel)
    if (!el) return
    el.classList.add('tour-hl')
    cleanup = () => el.classList.remove('tour-hl')
  }, 350)
}
// The tour visits console pages. A visitor who is not signed in gets the public demo Bappenas account, and the card says so.
const autoSigned = ref(false)
async function go() {
  const st = STEPS[tourStep.value]
  if (!st) return
  if (!user.value && login('bappenas', 'demo123')) autoSigned.value = true
  await router.push(st.to())
  await nextTick()
  highlight(st.sel)
}
const next = () => { if (tourStep.value >= last) close(); else tourStep.value++ }
const back = () => { if (tourStep.value > 0) tourStep.value-- }
function close() { tourOn.value = false; cleanup?.(); cleanup = null }

watch([tourOn, tourStep], () => { if (tourOn.value) go() })
const onKey = (e) => {
  if (!tourOn.value) return
  if (e.key === 'Escape') close()
  else if (e.key === 'ArrowRight') next()
  else if (e.key === 'ArrowLeft') back()
}
onMounted(() => window.addEventListener('keydown', onKey))
onBeforeUnmount(() => { window.removeEventListener('keydown', onKey); cleanup?.() })
</script>

<template>
  <Transition name="rise">
    <aside v-if="tourOn" class="tour" role="dialog" aria-live="polite" :aria-label="t('tour.start')">
      <div class="small muted">{{ step }} / {{ STEPS.length }}</div>
      <h3>{{ t('tour.' + step + '.t') }}</h3>
      <p>{{ t('tour.' + step + '.d') }}</p>
      <p v-if="autoSigned" class="small muted">{{ t('tour.auto') }}</p>
      <div class="dots"><i v-for="(_, i) in STEPS" :key="i" :class="{ on: i === tourStep }"></i></div>
      <div class="row" style="justify-content:space-between">
        <button class="link" @click="close">{{ t('tour.skip') }}</button>
        <span class="row">
          <button :disabled="tourStep === 0" @click="back">{{ t('tour.back') }}</button>
          <button class="primary" @click="next">{{ tourStep === last ? t('tour.done') : t('tour.next') }}</button>
        </span>
      </div>
    </aside>
  </Transition>
</template>
