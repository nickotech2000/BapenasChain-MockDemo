<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import { useChain } from '../stores/chain'
import { t } from '../lib/i18n'
import { presenter, apiFlaky, hood, tourOn, tourStep } from '../lib/ui'
import { apiLog } from '../lib/api'

const c = useChain()
const prevLink = ref('cellular')
const offline = computed(() => c.s.link === 'none')

function net() {
  if (offline.value) c.setLink(prevLink.value || 'cellular')
  else { prevLink.value = c.s.link; c.setLink('none') }
}
function tamper() {
  const ev = c.s.events.filter((e) => e.status === 'ANCHORED' && typeof e.data === 'object' && Object.values(e.data).some((v) => typeof v === 'number')).at(-1)
  if (ev) c.tamper(ev.id)
}
const tour = () => { tourStep.value = 0; tourOn.value = true; presenter.value = false }
const restart = () => { c.restart() }

const onKey = (e) => { if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'p') { e.preventDefault(); presenter.value = !presenter.value } }
onMounted(() => {
  window.addEventListener('keydown', onKey)
  if (/[?&]presenter=1\b/.test(location.search + location.hash)) presenter.value = true
})
onBeforeUnmount(() => window.removeEventListener('keydown', onKey))
</script>

<template>
  <div class="presenter noprint">
    <button class="pfab" :aria-label="t('ui.pres')" :title="t('ui.pres.hint')" @click="presenter = !presenter">🎤</button>
    <Transition name="rise">
      <div v-if="presenter" class="ppanel card">
        <div class="row" style="justify-content:space-between"><b>{{ t('ui.pres') }}</b><span class="small muted">{{ t('ui.pres.hint') }}</span></div>
        <button class="wide" @click="net">{{ offline ? '📶' : '✈️' }} {{ t('ui.pres.net') }}</button>
        <button class="wide" @click="tamper">🧪 {{ t('ui.pres.tamper') }}</button>
        <button class="wide" @click="c.toggleValidator(1)">🛑 {{ t('ui.pres.val') }}</button>
        <label class="small"><input v-model="c.rt.autopilot" type="checkbox" /> {{ t('ui.pres.auto') }}</label>
        <label class="small"><input v-model="c.rt.chaos" type="checkbox" /> {{ t('ui.pres.chaos') }}</label>
        <label class="small"><input v-model="apiFlaky" type="checkbox" /> {{ t('ui.api.flaky') }}</label>
        <label class="small"><input v-model="hood" type="checkbox" /> {{ t('ui.hood') }}</label>
        <div class="row">
          <button class="primary" @click="tour">▶ {{ t('ui.pres.tour') }}</button>
          <button @click="restart">↺ {{ t('ui.pres.restart') }}</button>
        </div>
        <div class="small muted">{{ t('ui.pres.api') }}</div>
        <div class="apilog">
          <div v-for="r in apiLog.slice(0, 6)" :key="r.n" :class="r.status >= 400 ? 'bad' : 'ok'">
            <b>{{ r.method }}</b> {{ r.path }} <span>{{ r.status || '…' }} · {{ r.ms }} ms</span>
          </div>
        </div>
      </div>
    </Transition>
  </div>
</template>
