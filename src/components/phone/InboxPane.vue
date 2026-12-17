<script setup>
import { t } from '../../lib/i18n'
import { buzz } from '../../lib/ui'
import { useChain } from '../../stores/chain'

// Handover offers addressed to this person. The sender's signature is checked on arrival; accepting counter-signs.
defineProps({ d: { type: Object, required: true } })
const emit = defineEmits(['accepted'])
const c = useChain()
</script>

<template>
  <p class="small muted">{{ t('ib.what') }}</p>
  <button class="wide scanbtn" @click="d.scanning = true">📷 {{ t('ui.scan') }}</button>
  <div v-if="!d.incoming.length" class="empty"><div class="big">📡</div>{{ t('fa.rx.empty') }}<br /><span class="small">{{ t('ib.emptyHow') }}</span></div>
  <div v-for="o in d.incoming" :key="o.id" class="lotcard" :class="{ hot: d.hot === o.id }">
    <b>{{ t('fa.rx.from') }} {{ t('actor.' + o.from) }}</b>
    <table class="kvt">
      <tr><td>Lot</td><td class="mono">{{ o.lotId }}</td></tr>
      <tr><td>{{ t('hub.step') }}</td><td>{{ t('step.' + o.step) }}</td></tr>
      <tr v-for="(v, k) in o.data" :key="k"><td>{{ k }}</td><td class="mono">{{ typeof v === 'object' ? '…' : v }}</td></tr>
      <tr><td>GPS</td><td class="mono">{{ o.lat }}, {{ o.lng }}</td></tr>
    </table>
    <div class="small" :class="d.sigOk(o) ? 'yes' : 'no'">{{ d.sigOk(o) ? '✔ ' + t('fa.rx.sigok') : '✘ ' + t('fa.rx.sigbad') }}</div>
    <p class="small muted">{{ t('ib.accept') }}</p>
    <div class="row">
      <button class="primary" :disabled="!d.sigOk(o)" @click="d.accept(o); emit('accepted')">{{ t('fa.rx.accept') }}</button>
      <button @click="c.declineOffer(o.id); buzz(10)">{{ t('fa.rx.decline') }}</button>
    </div>
  </div>
</template>
