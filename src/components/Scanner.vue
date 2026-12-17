<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue'
import { t } from '../lib/i18n'

const emit = defineEmits(['result', 'close'])
const video = ref(null)
const supported = ref(true)
let stream = null
let timer = null
let done = false

onMounted(async () => {
  if (!('BarcodeDetector' in window) || !navigator.mediaDevices?.getUserMedia) { supported.value = false; return }
  try {
    const detector = new window.BarcodeDetector({ formats: ['qr_code'] })
    stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } })
    video.value.srcObject = stream
    await video.value.play()
    timer = setInterval(async () => {
      if (done) return
      try {
        const codes = await detector.detect(video.value)
        if (codes.length) { done = true; emit('result', codes[0].rawValue) }
      } catch { /* a frame that cannot be read is skipped */ }
    }, 350)
  } catch { supported.value = false }
})
onBeforeUnmount(() => {
  clearInterval(timer)
  stream?.getTracks().forEach((x) => x.stop())
})
</script>

<template>
  <div class="scanner" role="dialog" aria-modal="true" :aria-label="t('ui.scan')">
    <div class="scanbox">
      <video v-show="supported" ref="video" playsinline muted></video>
      <div v-if="supported" class="reticle"></div>
      <p v-else class="small" style="color:#fff;padding:16px;text-align:center">{{ t('ui.scan.nocam') }}</p>
    </div>
    <p v-if="supported" class="small" style="color:#fff">{{ t('ui.scan.hint') }}</p>
    <div class="row">
      <button class="primary" @click="emit('result', '')">{{ t('ui.scan.sim') }}</button>
      <button @click="emit('close')">{{ t('ui.close') }}</button>
    </div>
  </div>
</template>
