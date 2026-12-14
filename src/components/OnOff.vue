<script setup>
import { computed } from 'vue'
import { useChain, quorumOf } from '../stores/chain'
import { hash, canonical, short } from '../lib/crypto'
import { storeOf } from '../lib/trust'
import { t } from '../lib/i18n'

const props = defineProps({ e: { type: Object, required: true } })
const c = useChain()

const rec = computed(() => c.s.records[props.e.id])
const block = computed(() => (props.e.block ? c.s.blocks.find((b) => b.height === props.e.block) : null))
const now = computed(() => hash(canonical(props.e.data)))
const state = computed(() => {
  if (!rec.value) return 'pending'
  return rec.value.dataHash === now.value ? 'ok' : 'bad'
})
const fmt = (v) => (typeof v === 'object' ? JSON.stringify(v) : String(v))
</script>

<template>
  <div class="cmp">
    <div class="side off">
      <div class="kicker">{{ t('oo.off') }}</div>
      <span class="badge HUB">{{ t('store.' + storeOf(e)) }}</span>
      <table class="kv">
        <tr v-for="(v, k) in e.data" :key="k"><td>{{ k }}</td><td class="mono">{{ fmt(v) }}</td></tr>
      </table>
      <div class="small muted">{{ t('oo.recomputed') }}</div>
      <div class="mono">{{ short(now, 24) }}</div>
    </div>
    <div class="arrow" :class="state">{{ state === 'ok' ? '=' : state === 'bad' ? '≠' : '…' }}</div>
    <div class="side on">
      <div class="kicker">{{ t('oo.on') }}</div>
      <template v-if="rec">
        <table class="kv">
          <tr><td>{{ t('oo.event') }}</td><td class="mono">{{ short(e.id, 20) }}</td></tr>
          <tr><td>{{ t('oo.stored') }}</td><td class="mono">{{ short(rec.dataHash, 24) }}</td></tr>
          <tr><td>{{ t('oo.block') }}</td><td>#{{ rec.block }} · {{ block ? t('oo.seals', { n: block.seals.length, q: quorumOf(block.n) }) : '' }}</td></tr>
          <tr><td>{{ t('oo.root') }}</td><td class="mono">{{ block ? short(block.root, 20) : '' }}</td></tr>
          <tr><td>{{ t('oo.owner') }}</td><td>{{ c.s.owners[e.lotId] }}</td></tr>
        </table>
        <div class="small muted">{{ t('oo.only') }}</div>
      </template>
      <div v-else class="muted small">{{ t('oo.notyet') }}</div>
    </div>
    <div class="verdictline" :class="state">{{ t('oo.' + state) }}</div>
  </div>
</template>

<style scoped>
.cmp { display: grid; grid-template-columns: 1fr 40px 1fr; gap: 8px; align-items: stretch; }
.side { background: #fff; border: 1px solid var(--line); border-radius: 10px; padding: 12px; min-width: 0; }
.side.on { background: var(--navy); color: #fff; border: 0; } .side.on .kicker { color: #9fd3da; } .side.on .muted { color: #9fb0cf; }
.side.on .kv td:first-child { color: #9fb0cf; }
.arrow { align-self: center; text-align: center; font: 700 1.6rem Georgia, serif; color: var(--muted); }
.arrow.ok { color: var(--ok); } .arrow.bad { color: var(--red); }
.kv { margin: 6px 0; } .kv td { padding: 3px 6px; border-bottom: 1px dashed #0002; vertical-align: top; }
.kv td:first-child { color: var(--muted); white-space: nowrap; width: 1%; }
.verdictline { grid-column: 1 / -1; text-align: center; font-weight: 700; padding: 7px; border-radius: 8px; }
.verdictline.ok { background: #d5f0df; color: #0f6a37; } .verdictline.bad { background: #fbd9de; color: #9c0b22; } .verdictline.pending { background: #fde7c4; color: #7a4a00; }
@media (max-width: 700px) { .cmp { grid-template-columns: 1fr; } .arrow { transform: rotate(90deg); } }
</style>
