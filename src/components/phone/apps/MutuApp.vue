<script setup>
import { ref, computed, defineAsyncComponent, reactive } from 'vue'
import { useChain, ACTORS, regionOfActor } from '../../../stores/chain'
import { useDeviceApp } from '../../../lib/deviceApp'
import { t } from '../../../lib/i18n'
import { buzz } from '../../../lib/ui'
import AppFrame from '../AppFrame.vue'
import OutboxPane from '../OutboxPane.vue'
import MePane from '../MePane.vue'
import LabForm from '../../LabForm.vue'
const TreeScan = defineAsyncComponent(() => import('../TreeScan.vue'))

// Mutu ("quality"): the extension officer inspects palms, the lab technician tests samples. Both sign what they find.
const props = defineProps({ dev: { type: String, default: 'A' } })
const c = useChain()
const d = reactive(useDeviceApp('mutu', props.dev))
const tab = ref('work')
const isLab = computed(() => d.role === 'Lab')

// An officer sees the plots of their region that are still with a farmer.
const plots = computed(() => c.lotIds.filter((id) => {
  const first = c.lots[id][0]
  return !first.attack && ACTORS[c.ownerOf(id)]?.role === 'Farmer' && regionOfActor(first.to) === regionOfActor(d.me)
}).reverse())
const inspections = computed(() => c.s.events.filter((e) => e.type === 'INSPECT' && e.from === d.me).slice(-5).reverse())
const attestations = computed(() => c.s.events.filter((e) => e.type === 'ATTEST' && e.from === d.me).slice(-5).reverse())
function recordInspection({ lotId, obs }) { if (c.inspect(lotId, d.me, obs)) { buzz(25); d.say(t('pt.scan.saved')) } }
const tabs = computed(() => [
  { id: 'work', icon: isLab.value ? '🧪' : '🌴', label: isLab.value ? t('mu.tab.lab') : t('mu.tab.scan') },
  { id: 'outbox', icon: '📤', label: t('fa.tab.outbox'), badge: d.waitingSync || '' },
  { id: 'me', icon: '👤', label: t('fa.tab.me') }
])
</script>

<template>
  <AppFrame v-model="tab" :d="d" :tabs="tabs" pull="outbox">
    <template v-if="tab === 'work'">
      <div class="todaycard">
        <div class="kicker">{{ t('today.next') }}</div>
        <h3>{{ t(isLab ? 'mu.lab.t' : 'mu.insp.t') }}</h3>
        <p class="small">{{ t(isLab ? 'mu.lab.d' : 'mu.insp.d') }}</p>
      </div>
      <div v-if="isLab" class="lotcard"><LabForm :lab="d.me" @signed="d.say(t('mu.signed'))" /></div>
      <template v-else>
        <div class="lotcard"><TreeScan :lots="plots" @record="recordInspection" /></div>
      </template>
      <div v-if="!isLab && inspections.length" class="lotcard">
        <b>{{ t('mu.history') }}</b>
        <div v-for="e in inspections" :key="e.id" class="small">🌴 {{ e.lotId }} · {{ e.data.palmsSampled }} · <span class="badge" :class="e.status">{{ t('st2.' + e.status) }}</span></div>
      </div>
      <div v-if="isLab && attestations.length" class="lotcard">
        <b>{{ t('ln.done') }}</b>
        <div v-for="e in attestations" :key="e.id" class="small">🧪 {{ e.lotId }} · {{ e.data.result }} · <span class="badge" :class="e.status">{{ t('st2.' + e.status) }}</span></div>
      </div>
    </template>
    <OutboxPane v-else-if="tab === 'outbox'" :d="d" />
    <MePane v-else :d="d" />
  </AppFrame>
</template>
