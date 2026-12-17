<script setup>
import { ref, computed } from 'vue'
import { useChain, ACTORS, nodeOfActor } from '../../stores/chain'
import { t } from '../../lib/i18n'
import { short } from '../../lib/crypto'

const props = defineProps({ device: { type: String, required: true } })
const c = useChain()
const busy = ref(false)

const up = computed(() => c.isUp(props.device))
const link = computed(() => c.effectiveLink(props.device))
const relay = computed(() => c.relayOf(props.device))
const phones = computed(() => Object.entries(ACTORS).filter(([id, a]) => a.role !== 'Vehicle' && nodeOfActor(id) === props.device).map(([id, a]) => ({ id, role: a.role })))
const homed = (e) => nodeOfActor(e.from) === props.device || nodeOfActor(e.to) === props.device
const queue = computed(() => c.s.events.filter((e) => homed(e) && (e.status === 'PHONE' || e.status === 'HUB')))
const sent = computed(() => c.s.events.filter((e) => homed(e) && (e.status === 'MEMPOOL' || e.status === 'ANCHORED')).length)
const kb = computed(() => ((queue.value.length + sent.value) * 1.4).toFixed(1))

async function pull() { busy.value = true; c.syncHub(props.device); busy.value = false }
async function send() { busy.value = true; await c.sendBatch(); busy.value = false }
</script>

<template>
  <div class="grid g2">
    <section class="devcard">
      <h3>{{ t('node.' + device) }}
        <span class="badge" :class="up ? 'ok' : 'bad'">{{ up ? t('vn.up') : t('vn.down') }}</span>
      </h3>
      <table class="kvt">
        <tr><td>{{ t('vn.link') }}</td><td>{{ t('link.' + link) }}</td></tr>
        <tr><td>{{ t('vn.relay') }}</td><td>{{ relay ? t('node.' + relay) : '—' }}</td></tr>
        <tr><td>{{ t('vn.records') }}</td><td>{{ queue.length }} · {{ t('vn.sent') }} {{ sent }}</td></tr>
        <tr><td>{{ t('vn.storage') }}</td><td>{{ kb }} KB</td></tr>
      </table>
      <div class="row" style="margin-top:8px">
        <button :disabled="busy" @click="pull">⇣ {{ t('vn.pull') }}</button>
        <button class="primary" :disabled="busy || !c.summary.hub" @click="send">⇡ {{ t('vn.send') }}</button>
        <button @click="c.toggleNode(device)">⏻ {{ t('vn.toggle') }}</button>
      </div>
      <p v-if="link === 'none'" class="small" style="color:var(--warn)">{{ t('hub.nolink') }}</p>
    </section>

    <section class="devcard">
      <h3>{{ t('vn.queue') }}</h3>
      <p v-if="!queue.length" class="small muted">{{ t('vn.noqueue') }}</p>
      <table v-else>
        <tr><th>Lot</th><th>{{ t('hub.step') }}</th><th></th><th>ID</th></tr>
        <tr v-for="e in queue.slice(-8).reverse()" :key="e.id">
          <td class="mono">{{ e.lotId }}</td><td>{{ t('step.' + e.step) }}</td>
          <td><span class="badge" :class="e.status">{{ t('st.' + e.status) }}</span></td><td class="mono">{{ short(e.id, 8) }}</td>
        </tr>
      </table>
    </section>

    <section class="devcard" style="grid-column: 1 / -1">
      <h3>{{ t('vn.devices') }} ({{ phones.length }})</h3>
      <div class="row">
        <span v-for="p in phones" :key="p.id" class="chip">{{ p.id }} · {{ t('role.' + p.role) }}</span>
      </div>
    </section>
  </div>
</template>
