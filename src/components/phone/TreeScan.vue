<script setup>
import { ref, computed, nextTick } from 'vue'
import { t } from '../../lib/i18n'
import { hash } from '../../lib/crypto'
import { seeded } from '../../lib/geo'
import { buzz } from '../../lib/ui'

// Photograph the palms (or use a sample) and get a simulated detection: boxes per palm with a health class.
// The image is real; the "AI" is a deterministic stand-in keyed on the image, so the same photo gives the same answer.
const props = defineProps({ lots: { type: Array, default: () => [] } })
const emit = defineEmits(['record'])

const canvas = ref(null)
const img = ref(null)
const imgHash = ref('')
const result = ref(null)
const lot = ref('')
const saved = ref(false)

function drawSample() {
  const c = canvas.value, g = c.getContext('2d')
  c.width = 320; c.height = 240
  const sky = g.createLinearGradient(0, 0, 0, 240); sky.addColorStop(0, '#bfe3f2'); sky.addColorStop(1, '#eaf6df'); g.fillStyle = sky; g.fillRect(0, 0, 320, 240)
  g.fillStyle = '#5b8f3a'; g.fillRect(0, 170, 320, 70)
  for (let i = 0; i < 9; i++) {
    const x = 20 + i * 34 + (i % 2) * 8, y = 70 + (i % 3) * 18
    g.fillStyle = '#7a5a3a'; g.fillRect(x - 2, y, 5, 110 - (i % 3) * 18)
    g.fillStyle = '#2f7a34'
    for (let k = 0; k < 6; k++) { g.beginPath(); g.ellipse(x, y, 20, 6, (k * Math.PI) / 3, 0, Math.PI * 2); g.fill() }
  }
}
async function useSample() {
  img.value = 'sample'; result.value = null; saved.value = false
  await nextTick()
  drawSample()
  imgHash.value = hash('sample-palms').slice(0, 16)
}
function onFile(ev) {
  const f = ev.target.files?.[0]
  if (!f) return
  const rd = new FileReader()
  rd.onload = async () => {
    img.value = 'photo'; result.value = null; saved.value = false
    await nextTick()
    const im = new Image()
    im.onload = () => {
      const c = canvas.value
      c.width = 320; c.height = Math.round((im.height / im.width) * 320)
      c.getContext('2d').drawImage(im, 0, 0, c.width, c.height)
    }
    im.src = rd.result
    imgHash.value = hash(String(rd.result)).slice(0, 16)
  }
  rd.readAsDataURL(f)
}

function analyze() {
  const c = canvas.value, g = c.getContext('2d')
  const key = imgHash.value
  const n = 6 + Math.floor(seeded(key, 1) * 9)
  const boxes = []
  for (let i = 0; i < n; i++) {
    const w = 34 + seeded(key, i * 3) * 30, h = 44 + seeded(key, i * 3 + 1) * 40
    const x = seeded(key, i * 5 + 2) * (c.width - w), y = seeded(key, i * 5 + 3) * (c.height - h)
    const r = seeded(key, i * 7 + 4)
    boxes.push({ x, y, w, h, k: r < 0.7 ? 'health' : r < 0.87 ? 'pest' : 'disease' })
  }
  const col = { health: '#1a8a4a', pest: '#e6a100', disease: '#c8102e' }
  g.lineWidth = 2; g.font = '11px sans-serif'
  for (const b of boxes) { g.strokeStyle = col[b.k]; g.strokeRect(b.x, b.y, b.w, b.h); g.fillStyle = col[b.k]; g.fillText(b.k, b.x + 2, b.y + 11) }
  const count = (k) => boxes.filter((b) => b.k === k).length
  result.value = { palms: n, health: count('health'), pest: count('pest'), disease: count('disease') }
  buzz(15)
}
const ready = computed(() => !!img.value)
function record() {
  const r = result.value
  emit('record', {
    lotId: lot.value || props.lots[0],
    obs: {
      palmsSampled: r.palms, diseaseScorePct: Math.round((r.disease / r.palms) * 100),
      pest: r.pest ? 'suspected pest (AI sim)' : 'none', leafHealth: r.disease ? 'yellowing' : r.pest ? 'fair' : 'good', photoHash: imgHash.value
    }
  })
  saved.value = true
}
</script>

<template>
  <div class="col">
    <p class="small muted">{{ t('pt.scan.lead') }}</p>
    <div class="row">
      <label class="photobtn">📷 {{ t('pt.scan.camera') }}<input type="file" accept="image/*" capture="environment" hidden @change="onFile" /></label>
      <button @click="useSample">{{ t('pt.scan.sample') }}</button>
    </div>
    <canvas v-show="ready" ref="canvas" class="scancanvas" :aria-label="t('pt.scan')"></canvas>
    <button v-if="ready && !result" class="primary" @click="analyze">🔍 {{ t('pt.scan.analyze') }} {{ t('pt.scan.sim') }}</button>
    <div v-if="result" class="lotcard">
      <table class="kvt">
        <tr><td>{{ t('pt.scan.palms') }}</td><td>{{ result.palms }}</td></tr>
        <tr><td>{{ t('pt.scan.health') }}</td><td class="yes">{{ result.health }}</td></tr>
        <tr><td>{{ t('pt.scan.pest') }}</td><td style="color:var(--warn)">{{ result.pest }}</td></tr>
        <tr><td>{{ t('pt.scan.disease') }}</td><td class="no">{{ result.disease }}</td></tr>
        <tr><td>{{ t('pt.photo.hash') }}</td><td class="mono">{{ imgHash }}</td></tr>
      </table>
      <p v-if="!lots.length" class="small muted">{{ t('pt.scan.nolot') }}</p>
      <template v-else>
        <select v-if="lots.length > 1" v-model="lot" :aria-label="'Lot'"><option v-for="id in lots" :key="id" :value="id">{{ id }}</option></select>
        <button class="primary wide" :disabled="saved" @click="record">{{ saved ? '✔ ' + t('pt.scan.saved') : t('pt.scan.record') }}</button>
      </template>
    </div>
  </div>
</template>
