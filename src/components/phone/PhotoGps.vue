<script setup>
import { ref } from 'vue'
import { t } from '../../lib/i18n'
import { hash } from '../../lib/crypto'
import { gps, pendingPhoto, buzz } from '../../lib/ui'

// A photo stamped with GPS and time. Its hash is what a record would carry; the picture itself stays on the phone.
const shot = ref(null)
async function onFile(ev) {
  const f = ev.target.files?.[0]
  if (!f) return
  const fix = await gps()
  const rd = new FileReader()
  rd.onload = () => {
    const h = hash(String(rd.result) + (fix ? fix.lat + ',' + fix.lng : '')).slice(0, 16)
    shot.value = { url: rd.result, hash: h, fix, at: new Date().toLocaleString() }
    pendingPhoto.value = { hash: h }
    buzz(20)
  }
  rd.readAsDataURL(f)
}
</script>

<template>
  <div class="col">
    <p class="small muted">{{ t('pt.photo.meta') }}</p>
    <label class="photobtn">📷 {{ t('pt.photo.take') }}<input type="file" accept="image/*" capture="environment" hidden @change="onFile" /></label>
    <div v-if="shot" class="lotcard">
      <img :src="shot.url" class="shotimg" alt="" />
      <table class="kvt">
        <tr><td>GPS</td><td class="mono">{{ shot.fix ? shot.fix.lat.toFixed(5) + ', ' + shot.fix.lng.toFixed(5) + ' (±' + shot.fix.acc + ' m)' : t('ui.gps.none') }}</td></tr>
        <tr><td>{{ t('pt.photo.time') }}</td><td>{{ shot.at }}</td></tr>
        <tr><td>{{ t('pt.photo.hash') }}</td><td class="mono">{{ shot.hash }}</td></tr>
      </table>
      <p class="small muted">{{ t('ui.photo.hint') }}</p>
    </div>
  </div>
</template>
