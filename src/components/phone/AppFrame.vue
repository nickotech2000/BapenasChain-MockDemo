<script setup>
import { ref, watch } from 'vue'
import { t } from '../../lib/i18n'
import { ACTORS } from '../../stores/chain'
import PersonaLogin from './PersonaLogin.vue'
import Scanner from '../Scanner.vue'
import Coach from './Coach.vue'

// The common body of every stakeholder app: sign-in, PIN lock, header, offline banner, notices,
// the animated tab content, the tab bar, the QR scanner and the first-run coach marks.
const props = defineProps({
  d: { type: Object, required: true }, // from useDeviceApp (made reactive)
  tabs: { type: Array, required: true }, // [{ id, icon, label, badge }]
  modelValue: { type: String, required: true },
  pull: { type: String, default: '' }, // the tab where pulling down syncs
  scanHandler: { type: Function, default: null } // what to do with a scanned QR; defaults to matching a handover offer
})
const emit = defineEmits(['update:modelValue'])
const pub = props.d.cfg.public

const dir = ref('fwd')
watch(() => props.modelValue, (n, o) => { dir.value = props.tabs.findIndex((x) => x.id === n) >= props.tabs.findIndex((x) => x.id === o) ? 'fwd' : 'back' })

// Pull down at the top of the synced tab to sync, like a mail app.
const body = ref(null)
const pulled = ref(0)
let y0 = null
const ts = (e) => { y0 = props.pull && props.modelValue === props.pull && body.value?.scrollTop === 0 ? e.touches[0].clientY : null }
const tm = (e) => { if (y0 !== null) pulled.value = Math.max(0, Math.min(90, (e.touches[0].clientY - y0) / 2)) }
const te = () => { if (pulled.value > 45 && !props.d.busy && props.d.waitingSync) props.d.sync(); pulled.value = 0; y0 = null }
</script>

<template>
  <div class="appscreen" :style="{ '--app': d.cfg.color }">
    <!-- PIN lock -->
    <div v-if="!pub && d.me && d.locked" class="login lock">
      <div class="av big">{{ d.cfg.icon }}</div>
      <h2>{{ t('ui.pin.title') }}</h2>
      <p class="small muted">{{ t('actor.' + d.me) }} · {{ t('ui.pin.sub') }}</p>
      <div class="pindots" :class="{ bad: d.pinBad }" :aria-label="'PIN ' + d.pin.length + '/4'"><i v-for="n in 4" :key="n" :class="{ on: d.pin.length >= n }"></i></div>
      <p v-if="d.pinBad" class="small no" role="alert">{{ t('ui.pin.bad') }}</p>
      <div class="keypad">
        <button v-for="k in ['1', '2', '3', '4', '5', '6', '7', '8', '9']" :key="k" @click="d.key(k)">{{ k }}</button>
        <button class="ghost" :aria-label="t('ui.pin.bio')" :title="t('ui.pin.bio')" @click="d.unlock()">👆</button>
        <button @click="d.key('0')">0</button>
        <button class="ghost" aria-label="Backspace" @click="d.backspace()">⌫</button>
      </div>
      <button class="link" @click="d.logout()">{{ t('ui.pin.back') }}</button>
    </div>

    <!-- Sign in as a person -->
    <PersonaLogin v-else-if="!pub && !d.me" :app="d.cfg.id" @pick="d.login" />

    <!-- The app -->
    <template v-else>
      <header class="apphead">
        <div>
          <b>{{ pub ? t('app.' + d.cfg.id + '.name') : t('actor.' + d.me) }}</b>
          <div class="small">{{ pub ? t('app.pindai.tag') : t('role.' + d.role) + ' · ' + d.me }}</div>
        </div>
        <div class="pills">
          <button class="pill pillbtn" :class="d.online ? 'on' : 'off'" :title="t('ui.net.toggle')" :aria-label="t('ui.net.toggle')" @click="d.toggleNet()">{{ d.online ? t('fa.online') : t('fa.offline') }}</button>
          <span v-if="d.waitingSync" class="pill warn" :title="t('of.waiting', { n: d.waitingSync })">{{ d.waitingSync }} ⟳</span>
        </div>
      </header>
      <div v-if="!d.online" class="netbar" role="status">
        <span>✈ {{ t('ui.net.off', { n: d.waitingSync }) }}</span>
        <button class="link" @click="d.toggleNet()">{{ t('ui.net.on') }}</button>
      </div>
      <div v-if="d.notice" class="snack" role="status">{{ d.notice }}</div>

      <div ref="body" class="appbody" @touchstart.passive="ts" @touchmove.passive="tm" @touchend="te">
        <div v-if="pulled" class="ptr" :style="{ height: pulled + 'px' }">{{ pulled > 45 ? t('ui.release') : t('ui.pull') }}</div>
        <Transition :name="'slide-' + dir" mode="out-in">
          <div :key="modelValue" class="tabpane"><slot :tab="modelValue" /></div>
        </Transition>
      </div>

      <nav class="tabbar" :style="{ gridTemplateColumns: `repeat(${tabs.length}, 1fr)` }">
        <button v-for="x in tabs" :key="x.id" :class="{ on: modelValue === x.id }" @click="emit('update:modelValue', x.id)">
          <span>{{ x.icon }}</span>{{ x.label }}<b v-if="x.badge">{{ x.badge }}</b>
        </button>
      </nav>
    </template>

    <Scanner v-if="d.scanning" @result="(x) => (scanHandler ? scanHandler(x) : d.onScan(x))" @close="d.scanning = false" />
    <Coach v-if="pub || (d.me && !d.locked)" :app="d.cfg.id" :dev="d.devId" />
  </div>
</template>
