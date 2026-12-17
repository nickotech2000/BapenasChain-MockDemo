<script setup>
import { computed } from 'vue'
import { useChain, ACTORS } from '../../stores/chain'
import { t } from '../../lib/i18n'

const props = defineProps({ device: { type: String, required: true } }) // port id
const c = useChain()

const arrivals = computed(() => c.lotIds.filter((id) => c.ownerOf(id) === props.device))
const exp = (id) => [...(c.lots[id] || [])].reverse().find((e) => e.step === 'Export')
const settled = (id) => c.lots[id].every((e) => e.status === 'ANCHORED')
</script>

<template>
  <section class="devcard">
    <h3>{{ t('pn.arrivals') }} ({{ arrivals.length }}) · {{ t('actor.' + device) }}</h3>
    <p v-if="!arrivals.length" class="muted">{{ t('nodes.empty') }}</p>
    <table v-else>
      <tr><th>Lot</th><th>kg</th><th>{{ t('pn.container') }}</th><th>{{ t('pn.customs') }}</th><th></th><th></th></tr>
      <tr v-for="id in arrivals.slice().reverse()" :key="id">
        <td class="mono">{{ id }}</td>
        <td>{{ c.lastEvent(id).kg }}</td>
        <td class="mono">{{ exp(id)?.data.container || '—' }}</td>
        <td class="mono">{{ exp(id)?.data.customsRef || '—' }}</td>
        <td><span class="badge" :class="settled(id) ? 'ANCHORED' : 'PHONE'">{{ settled(id) ? t('st.ANCHORED') : t('st.PHONE') }}</span></td>
        <td class="row">
          <router-link :to="`/v/${id}`"><button>{{ t('pn.passport') }}</button></router-link>
          <router-link :to="`/trip/${id}`"><button>{{ t('pn.trip') }}</button></router-link>
        </td>
      </tr>
    </table>
    <p class="small muted">{{ ACTORS[device].lat }}, {{ ACTORS[device].lng }}</p>
  </section>
</template>
