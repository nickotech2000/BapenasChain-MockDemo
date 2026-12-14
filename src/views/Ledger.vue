<script setup>
import { computed } from 'vue'
import { useChain, PUBKEYS, ACTORS, faultsOf } from '../stores/chain'
import { short } from '../lib/crypto'
import { t } from '../lib/i18n'
const c = useChain()
const valName = (v, i) => (i < 4 ? t('val.' + i) : v.name)
const blocks = computed(() => [...c.s.blocks].reverse().slice(0, 30))
</script>

<template>
  <div class="grid">
    <div class="card">
      <div class="row" style="justify-content:space-between">
        <h2>{{ t('led.validators', { n: c.nVal, q: c.quorum, f: faultsOf(c.nVal) }) }}</h2>
        <button :disabled="c.nVal >= 7" @click="c.admitValidator()">{{ t('led.admit') }}</button>
      </div>
      <div class="grid g3">
        <div v-for="(v, i) in c.s.validators" :key="v.name" class="val" :class="{ down: !v.up }">
          <b>{{ t('led.validator') }} {{ i + 1 }}</b><div class="small">{{ valName(v, i) }}</div>
          <span class="badge" :class="v.founder ? 'ANCHORED' : 'HUB'">{{ v.founder ? t('led.founder') : t('led.joined') }}</span>
          <div class="small">{{ v.up ? t('led.online') : t('led.down') }} · <span class="mono">{{ short(v.pub, 8) }}</span></div>
          <button class="link" @click="c.toggleValidator(i)">{{ v.up ? t('led.takedown') : t('led.bringup') }}</button>
        </div>
      </div>
      <p class="small" :style="{ color: c.quorumOk ? 'var(--ok)' : 'var(--red)' }">{{ c.quorumOk ? t('led.quorumOk', { f: faultsOf(c.nVal) }) : t('led.quorumLost') }}</p>
      <p class="small muted">{{ t('led.govnote') }}</p>
    </div>

    <div class="card">
      <h2>{{ t('led.blocks') }}</h2>
      <table>
        <tr><th>#</th><th>{{ t('led.proposer') }}</th><th>{{ t('led.events') }}</th><th>{{ t('led.root') }}</th><th>{{ t('led.hash') }} / {{ t('led.prev') }}</th><th>{{ t('led.seals') }}</th><th>{{ t('led.intact') }}</th><th></th></tr>
        <tr v-if="!blocks.length"><td colspan="8" class="muted">{{ t('led.noBlocks') }}</td></tr>
        <tr v-for="b in blocks" :key="b.height">
          <td>{{ b.height }}</td><td class="small">{{ valName(c.s.validators[b.proposer], b.proposer) }}</td><td>{{ b.count }}</td>
          <td class="mono">{{ short(b.root, 10) }}</td><td class="mono">{{ short(b.hash, 8) }} ← {{ short(b.prev, 8) }}</td>
          <td>{{ b.seals.length }}/{{ b.n }}</td>
          <td :class="c.blockValid(b) ? 'yes' : 'no'">{{ c.blockValid(b) ? '✔' : '✘' }}</td>
          <td><button v-if="b.height > 0" class="link" :title="t('led.forgeHint')" @click="c.tamperBlock(b.height)">{{ t('led.forge') }}</button></td>
        </tr>
      </table>
      <p class="small muted">{{ t('led.blockNote') }}</p>
    </div>

    <div class="grid g2">
      <div class="card">
        <h2>{{ t('led.contracts') }}</h2>
        <h3>{{ t('led.owners') }}</h3>
        <table>
          <tr><th>Lot</th><th>{{ t('led.owner') }}</th></tr>
          <tr v-if="!Object.keys(c.s.owners).length"><td colspan="2" class="muted">{{ t('led.empty') }}</td></tr>
          <tr v-for="(o, lot) in c.s.owners" :key="lot"><td class="mono">{{ lot }}</td><td>{{ o }}</td></tr>
        </table>
        <h3 style="margin-top:12px">{{ t('led.attest') }}</h3>
        <table>
          <tr><th>Lot</th><th>{{ t('led.lab') }}</th><th>{{ t('led.datahash') }}</th></tr>
          <tr v-if="!c.s.attestations.length"><td colspan="3" class="muted">{{ t('led.empty') }}</td></tr>
          <tr v-for="a in c.s.attestations" :key="a.eventId"><td class="mono">{{ a.lotId }}</td><td>{{ a.lab }}</td><td class="mono">{{ short(a.dataHash, 12) }}</td></tr>
        </table>
      </div>
      <div class="card">
        <h2>{{ t('led.keys') }}</h2>
        <table>
          <tr v-for="(k, id) in PUBKEYS" :key="id"><td>{{ id }}</td><td class="small">{{ t('role.' + ACTORS[id].role) }}</td><td class="mono">{{ short(k, 18) }}</td></tr>
        </table>
        <p class="small muted">{{ t('led.onchainonly') }}</p>
      </div>
    </div>
  </div>
</template>
