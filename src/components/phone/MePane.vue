<script setup>
import { t, logText } from '../../lib/i18n'
import { short } from '../../lib/crypto'
import { useChain, PUBKEYS } from '../../stores/chain'
import { hood, coachReplay, showMissions } from '../../lib/ui'
import Toolbar from '../Toolbar.vue'

defineProps({ d: { type: Object, required: true } })
const c = useChain()
</script>

<template>
  <div class="lotcard">
    <table class="kvt">
      <tr><td>{{ t('dash.id') }}</td><td class="mono">{{ d.me }}</td></tr>
      <tr><td>{{ t('dash.role') }}</td><td>{{ t('role.' + d.role) }}</td></tr>
      <tr><td>{{ t('fa.me.key') }}</td><td class="mono">{{ short(PUBKEYS[d.me], 22) }}</td></tr>
      <tr><td>{{ t('fa.me.store') }}</td><td>{{ t('fa.me.storeVal') }}</td></tr>
      <tr><td>{{ t('fa.me.node') }}</td><td>{{ t('node.' + d.node) }}</td></tr>
    </table>
    <p class="small muted">{{ t('me.key') }}</p>
  </div>
  <div class="lotcard">
    <Toolbar />
    <label class="small" style="display:flex;gap:6px;align-items:center"><input v-model="hood" type="checkbox" /> {{ t('ui.hood') }}</label>
    <div class="small muted">{{ t('ui.hoodHint') }}</div>
    <label class="small" style="display:flex;gap:6px;align-items:center"><input v-model="c.rt.range" type="checkbox" /> {{ t('fa.me.range') }}</label>
    <div class="small muted">{{ t('fa.me.rangeHint') }}</div>
  </div>
  <div class="lotcard">
    <div class="row">
      <button @click="coachReplay++">❓ {{ t('me.replay') }}</button>
      <button @click="showMissions = true">🎯 {{ t('ms.title') }}</button>
    </div>
  </div>
  <div class="lotcard">
    <b>{{ t('dash.activity') }}</b>
    <div class="log"><div v-for="(l, i) in c.s.log.slice(0, 8)" :key="i" :class="l.kind">{{ logText(l) }}</div></div>
  </div>
  <div class="row"><button class="wide" style="flex:1" @click="d.lock()">🔒 {{ t('ui.lock') }}</button><button class="wide" style="flex:1" @click="d.logout()">{{ t('fa.me.logout') }}</button></div>
</template>
