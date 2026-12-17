<script setup>
import { ref, computed, watch, defineAsyncComponent } from 'vue'
import { useChain } from '../../stores/chain'
import { APPS, APP_IDS } from '../../lib/apps'
import { t, logText } from '../../lib/i18n'
import { buzz } from '../../lib/ui'

// One phone: status bar, a home screen of stakeholder apps, the open app, and a home button.
// Each app is loaded only when opened.
const props = defineProps({ dev: { type: String, default: 'A' }, start: { type: String, default: '' }, label: { type: String, default: '' } })
const emit = defineEmits(['opened'])
const c = useChain()
const COMP = {
  tani: defineAsyncComponent(() => import('./apps/StakeholderApp.vue')),
  pengumpul: defineAsyncComponent(() => import('./apps/StakeholderApp.vue')),
  mutu: defineAsyncComponent(() => import('./apps/MutuApp.vue')),
  angkut: defineAsyncComponent(() => import('./apps/AngkutApp.vue')),
  pelabuhan: defineAsyncComponent(() => import('./apps/PelabuhanApp.vue')),
  pindai: defineAsyncComponent(() => import('./apps/PindaiApp.vue'))
}
const current = ref(APPS[props.start] ? props.start : '')
// Follow the address bar when it changes inside the app (a link to /phone/angkut, the tour, search).
watch(() => props.start, (v) => { current.value = APPS[v] ? v : '' })
function open(id) { current.value = id; buzz(10); emit('opened', id) }
function home() { current.value = ''; emit('opened', '') }

const clock = computed(() => new Date(c.rt.now).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }))
const online = computed(() => c.s.link !== 'none')
const notes = computed(() => c.s.log.filter((l) => l.kind !== 'info').slice(0, 3))
defineExpose({ open, home })
</script>

<template>
  <div class="phonecol">
    <div v-if="label" class="phonelabel">{{ label }}</div>
    <div class="phoneframe" :data-dev="dev">
      <div class="pstatus">
        <span>{{ clock }}</span>
        <span class="pnotch"></span>
        <span>{{ online ? '📶' : '✈' }} 🔋</span>
      </div>
      <div class="pscreen">
        <div v-if="!current" class="homescreen">
          <div class="hclock">{{ clock }}</div>
          <div class="hdate small">{{ t('ph.tag') }}</div>
          <div class="appgrid">
            <button v-for="id in APP_IDS" :key="id" class="appicon" :data-app="id" :aria-label="t('app.' + id + '.name')" @click="open(id)">
              <span class="ico" :style="{ background: APPS[id].color }">{{ APPS[id].icon }}</span>
              <span class="lbl">{{ t('app.' + id + '.name') }}</span>
            </button>
          </div>
          <div class="notes">
            <div v-for="(l, i) in notes" :key="i" class="note" :class="l.kind">{{ logText(l) }}</div>
          </div>
        </div>
        <component :is="COMP[current]" v-else :key="dev + current" :app-id="current" :dev="dev" />
      </div>
      <button class="phomebar" :aria-label="t('ph.home')" :title="t('ph.home')" @click="home"><i></i></button>
    </div>
  </div>
</template>
