<script setup>
import { computed } from 'vue'
import { useChain, ACTORS, regionOfActor } from '../../stores/chain'
import { t } from '../../lib/i18n'

// The state-owned enterprise as buyer and processor of record: lots ready for offtake, private contract terms,
// an ownership token, and payment to the farmer. Private details are visible only to the parties (Paladin).
const c = useChain()
const ready = computed(() => c.lotIds.filter((id) => !c.lots[id][0].attack && ACTORS[c.ownerOf(id)]?.role === 'Port').reverse())
const region = (id) => regionOfActor(c.lots[id][0].to)
const kgOf = (id) => c.lots[id].find((e) => e.type === 'HARVEST')?.kg ?? 0
const terms = (id) => c.s.priv.find((p) => p.lotId === id)
const token = (id) => c.s.noto.find((n) => n.lotId === id)
const paid = (id) => c.s.zeto.find((z) => z.lotId === id)
const totalPaid = computed(() => c.s.zeto.reduce((a, z) => a + z.amount, 0))
const fmt = (n) => n.toLocaleString('id-ID')
</script>

<template>
  <div class="grid g3" style="margin:12px 0">
    <div class="card"><div class="small muted">{{ t('soe.ready') }}</div><div class="stat">{{ ready.length }}</div></div>
    <div class="card"><div class="small muted">{{ t('soe.contracts') }}</div><div class="stat">{{ c.s.priv.length }}</div></div>
    <div class="card"><div class="small muted">{{ t('soe.paid') }}</div><div class="stat" style="font-size:1.3rem">Rp {{ fmt(totalPaid) }}</div></div>
  </div>
  <section class="card">
    <h3>{{ t('soe.lots') }}</h3>
    <p class="small muted">{{ t('soe.help') }}</p>
    <p v-if="!ready.length" class="small muted">{{ t('nodes.empty') }}</p>
    <table v-else>
      <tr><th>Lot</th><th>{{ t('nodes.region') }}</th><th>kg</th><th>{{ t('soe.terms') }}</th><th>{{ t('soe.token') }}</th><th>{{ t('soe.pay') }}</th></tr>
      <tr v-for="id in ready" :key="id">
        <td class="mono">{{ id }}</td><td>{{ t('region.' + region(id)) }}</td><td>{{ kgOf(id) }}</td>
        <td>
          <span v-if="terms(id)" class="small">🔒 ${{ terms(id).terms.priceUSDperTon }}/t · {{ terms(id).terms.incoterm }}</span>
          <button v-else @click="c.shareTerms(id)">{{ t('soe.share') }}</button>
        </td>
        <td>
          <span v-if="token(id)" class="small yes">✔ {{ t('actor.' + token(id).holder) }}</span>
          <button v-else :disabled="!c.attestOf(id)" @click="c.mintNoto(id)">{{ t('soe.mint') }}</button>
        </td>
        <td>
          <span v-if="paid(id)" class="small yes">✔ Rp {{ fmt(paid(id).amount) }}</span>
          <button v-else class="primary" @click="c.payFarmer(id)">{{ t('soe.payBtn') }}</button>
        </td>
      </tr>
    </table>
    <p class="small muted">{{ t('soe.privacy') }}</p>
  </section>
</template>
