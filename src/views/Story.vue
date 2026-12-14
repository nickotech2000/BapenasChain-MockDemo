<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import { useChain } from '../stores/chain'
import { t } from '../lib/i18n'
import { storyStep as step, storyLot as lot } from '../lib/journey'

const c = useChain()
const busy = ref(false)
const faked = ref(false)
let prevAuto = true
onMounted(() => { prevAuto = c.rt.auto; c.rt.auto = false })
onBeforeUnmount(() => { c.rt.auto = prevAuto })

const icons = ['👨‍🌾', '🤝', '🏛️', '🛰️', '🏭', '📱']
const total = 6
const done = computed(() => step.value >= total)
const verdict = computed(() => (lot.value ? c.verifyLot(lot.value)?.status : null))

// Each step runs the real simulation underneath; the page only explains it in plain words.
async function run() {
  busy.value = true
  try {
    const n = step.value + 1
    if (n === 1) { lot.value = c.registerPlot(); c.harvest(lot.value, 1850) }
    else if (n === 2) c.handover(lot.value)
    else if (n === 3) { c.setLink('none'); c.syncHub('village') }
    else if (n === 4) { c.setLink('leo'); await c.sendBatch() }
    else if (n === 5) {
      c.setLink('fibre')
      c.handover(lot.value); c.syncHub('partnerA')
      c.attest(lot.value); c.syncHub('lab')
      c.handover(lot.value); c.syncHub('partnerC')
      c.handover(lot.value); c.syncHub('transport')
      c.handover(lot.value); c.syncHub('partnerB')
      await c.sendBatch()
    }
    step.value = n
  } finally { busy.value = false }
}
function fake() {
  const e = c.lots[lot.value]?.find((x) => x.step === 'Collect')
  if (e) { c.tamper(e.id); faked.value = true }
}
function restart() {
  c.reset()
  lot.value = ''
  step.value = 0
  faked.value = false
}
</script>

<template>
  <div class="story">
    <div class="sthead">
      <h1>{{ t('story.title') }}</h1>
      <p>{{ t('story.lead') }}</p>
      <div class="dots"><span v-for="i in total" :key="i" :class="{ on: i <= step, now: i === step + 1 }">{{ i }}</span></div>
    </div>

    <div v-if="!done" class="stcard">
      <div class="big">{{ icons[step] }}</div>
      <div class="kicker">{{ t('story.step', { n: step + 1, m: total }) }}</div>
      <h2>{{ t(`story.s${step + 1}.t`) }}</h2>
      <h4>{{ t('story.what') }}</h4>
      <p class="lg">{{ t(`story.s${step + 1}.w`) }}</p>
      <h4>{{ t('story.why') }}</h4>
      <p class="lg why">{{ t(`story.s${step + 1}.y`) }}</p>
      <button class="primary huge" :disabled="busy" @click="run">{{ busy ? '…' : t('story.btn') }}</button>
    </div>

    <div v-else class="stcard">
      <div class="big">{{ icons[5] }}</div>
      <h2>{{ t('story.s6.t') }}</h2>
      <p class="lg">{{ t('story.s6.w') }}</p>
      <div class="bigverdict" :class="verdict">{{ verdict === 'VERIFIED' ? t('story.real') : verdict === 'ALERT' ? t('story.fakeDone') : t('verdict.PENDING.msg') }}</div>
      <p v-if="faked" class="lg">{{ t('story.fakeHow') }}</p>
      <p v-else class="lg why">{{ t('story.s6.y') }}</p>
      <div class="row" style="justify-content:center">
        <button v-if="!faked" class="huge" @click="fake">🕵️ {{ t('story.fake') }}</button>
        <router-link :to="`/v/${lot}`"><button class="huge">{{ t('fa.openPassport') }}</button></router-link>
      </div>
      <div class="row" style="justify-content:center;margin-top:14px">
        <router-link to="/value"><button class="primary huge">{{ t('story.valueBtn') }}</button></router-link>
        <router-link to="/live"><button>{{ t('story.techBtn') }}</button></router-link>
        <button @click="restart">{{ t('story.restart') }}</button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.story { max-width: 760px; margin: 0 auto; } .sthead { text-align: center; margin-bottom: 14px; } .sthead h1 { font-size: 2rem; }
.dots { display: flex; gap: 8px; justify-content: center; } .dots span { width: 34px; height: 34px; border-radius: 50%; background: #e0dccf; display: grid; place-items: center; font-weight: 700; }
.dots span.on { background: var(--teal); color: #fff; } .dots span.now { background: var(--red); color: #fff; }
.stcard { background: #fff; border: 1px solid var(--line); border-radius: 18px; padding: 28px; text-align: center; box-shadow: 0 8px 24px #10264a12; }
.big { font-size: 4rem; } .stcard h2 { font-size: 1.7rem; } .stcard h4 { margin: 14px 0 2px; color: var(--teal); text-transform: uppercase; letter-spacing: .08em; font-size: .75rem; }
.lg { font-size: 1.2rem; line-height: 1.55; max-width: 600px; margin: 4px auto; } .why { color: var(--navy); font-weight: 600; }
.huge { font-size: 1.2rem; padding: 14px 28px; border-radius: 12px; margin-top: 18px; }
.bigverdict { font: 700 1.5rem Georgia, serif; color: #fff; padding: 18px; border-radius: 14px; margin: 16px 0; background: var(--warn); }
.bigverdict.VERIFIED { background: var(--ok); } .bigverdict.ALERT { background: var(--red); }
</style>
