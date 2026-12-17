<script setup>
import { t } from '../../lib/i18n'
import { short } from '../../lib/crypto'

// Everything signed on or for this phone, with plain words for where each record is on its way to the chain.
defineProps({ d: { type: Object, required: true } })
</script>

<template>
  <div class="lotcard">
    <b>{{ t('fa.ob.sync') }}</b>
    <p class="small muted">{{ t('fa.ob.note', { node: t('node.' + d.node) }) }}</p>
    <div class="row">
      <button class="primary" :disabled="d.busy || !d.waitingSync" @click="d.sync()">{{ d.busy ? '…' : t('fa.ob.syncBtn', { node: t('node.' + d.node) }) }}</button>
      <button :disabled="d.busy" @click="d.relay()">{{ t('fa.ob.relay') }}</button>
    </div>
    <p v-if="!d.online" class="small" style="color:var(--warn)">{{ t('hub.nolink') }}</p>
  </div>

  <div class="lotcard legend">
    <b class="small">{{ t('ob.legend') }}</b>
    <div class="small"><span class="badge PHONE">{{ t('st2.PHONE') }}</span> {{ t('ob.l.phone') }}</div>
    <div class="small"><span class="badge HUB">{{ t('st2.HUB') }}</span> {{ t('ob.l.hub') }}</div>
    <div class="small"><span class="badge ANCHORED">{{ t('st2.ANCHORED') }}</span> {{ t('ob.l.chain') }}</div>
  </div>

  <div v-if="!d.history.length" class="empty"><div class="big">📤</div>{{ t('fa.ob.empty') }}</div>
  <div v-for="e in d.history" :key="e.id" class="lotcard slim">
    <div class="row" style="justify-content:space-between">
      <span><b>{{ t('step.' + e.step) }}</b> <span class="mono small">{{ e.lotId }}</span></span>
      <span class="badge" :class="e.status">{{ t('st2.' + e.status) }}</span>
    </div>
    <div class="small muted">{{ t('actor.' + e.from) }} → {{ t('actor.' + e.to) }} · <span class="mono">{{ short(e.id, 10) }}</span></div>
  </div>
</template>
