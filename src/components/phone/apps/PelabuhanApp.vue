<script setup>
import { ref, computed, reactive } from 'vue'
import { useChain } from '../../../stores/chain'
import { useDeviceApp } from '../../../lib/deviceApp'
import { t } from '../../../lib/i18n'
import { buzz } from '../../../lib/ui'
import AppFrame from '../AppFrame.vue'
import InboxPane from '../InboxPane.vue'
import OutboxPane from '../OutboxPane.vue'
import MePane from '../MePane.vue'
import JourneySteps from '../JourneySteps.vue'

// Pelabuhan ("port"): the port officer receives the load from the carrier and records the customs paperwork.
const props = defineProps({ dev: { type: String, default: 'A' } })
const c = useChain()
const d = reactive(useDeviceApp('pelabuhan', props.dev))
const tab = ref('arrivals')

const arrivals = computed(() => c.lotIds.filter((id) => !c.lots[id][0].attack && c.ownerOf(id) === d.me).reverse())
const exp = (id) => [...c.lots[id]].reverse().find((e) => e.step === 'Export')
const settled = (id) => c.lots[id].every((e) => e.status === 'ANCHORED')
const flagged = ref({})
function sealProblem(id) {
  c.reportIssue(id, { code: 'sealBroken', sev: 'high' })
  flagged.value[id] = true
  buzz(30)
  d.say(t('pel.flagged'))
}
const tabs = computed(() => [
  { id: 'arrivals', icon: '🛳️', label: t('pel.tab.arrivals'), badge: arrivals.value.length || '' },
  { id: 'inbox', icon: '📡', label: t('fa.tab.receive'), badge: d.incoming.length || '' },
  { id: 'outbox', icon: '📤', label: t('fa.tab.outbox'), badge: d.waitingSync || '' },
  { id: 'me', icon: '👤', label: t('fa.tab.me') }
])
</script>

<template>
  <AppFrame v-model="tab" :d="d" :tabs="tabs" pull="outbox">
    <template v-if="tab === 'arrivals'">
      <div class="todaycard">
        <div class="kicker">{{ t('today.next') }}</div>
        <h3>{{ t('pel.na.' + (d.incoming.length ? 'accept' : arrivals.length ? 'check' : 'wait') + '.t') }}</h3>
        <p class="small">{{ t('pel.na.' + (d.incoming.length ? 'accept' : arrivals.length ? 'check' : 'wait') + '.d') }}</p>
        <button v-if="d.incoming.length" class="primary wide" @click="tab = 'inbox'">{{ t('na.go') }}</button>
      </div>
      <div v-if="!arrivals.length" class="empty"><div class="big">🛳️</div>{{ t('nodes.empty') }}</div>
      <div v-for="id in arrivals" :key="id" class="lotcard">
        <div class="row" style="justify-content:space-between"><b class="mono">{{ id }}</b><span class="badge" :class="settled(id) ? 'ANCHORED' : 'PHONE'">{{ settled(id) ? t('st2.ANCHORED') : t('st2.PHONE') }}</span></div>
        <JourneySteps :lot="id" />
        <table class="kvt">
          <tr><td>kg</td><td>{{ c.lastEvent(id).kg }}</td></tr>
          <tr><td>{{ t('pn.container') }}</td><td class="mono">{{ exp(id)?.data.container || '—' }}</td></tr>
          <tr><td>{{ t('pn.customs') }}</td><td class="mono">{{ exp(id)?.data.customsRef || '—' }}</td></tr>
          <tr><td>{{ t('wn.seal') }}</td><td class="mono">{{ exp(id)?.data.seal || '—' }}</td></tr>
        </table>
        <div class="row">
          <router-link :to="`/v/${id}`"><button>{{ t('pn.passport') }}</button></router-link>
          <router-link :to="`/trip/${id}`"><button>{{ t('pn.trip') }}</button></router-link>
          <button :disabled="flagged[id]" @click="sealProblem(id)">⚠ {{ t('pel.seal') }}</button>
        </div>
        <p class="small muted">{{ t('pel.sealHelp') }}</p>
      </div>
    </template>
    <InboxPane v-else-if="tab === 'inbox'" :d="d" @accepted="tab = 'arrivals'" />
    <OutboxPane v-else-if="tab === 'outbox'" :d="d" />
    <MePane v-else :d="d" />
  </AppFrame>
</template>
