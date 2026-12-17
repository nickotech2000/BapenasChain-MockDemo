<script setup>
import { ref, onMounted } from 'vue'
import { t } from '../lib/i18n'
import { useChain } from '../stores/chain'
import { tourOn, tourStep } from '../lib/ui'
import { user } from '../lib/auth'
import Toolbar from '../components/Toolbar.vue'
const c = useChain()

// Install prompt (Chrome/Edge/Android): the demo is a PWA and keeps working offline once opened.
const installEvt = ref(null)
onMounted(() => {
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installEvt.value = e })
})
async function install() {
  installEvt.value.prompt()
  installEvt.value = null
}
</script>

<template>
  <div class="portal">
    <header class="phead">
      <div class="brand"><span class="logo"><i></i><i></i></span> Merah Putih Chain</div>
      <Toolbar :links="false" />
    </header>

    <section class="hero">
      <div class="kicker" style="color:#9fd3da">{{ t('dash.kicker') }}</div>
      <h1>{{ t('dash.title') }}</h1>
      <p>{{ t('portal.lead') }}</p>
      <div class="row">
        <button class="primary big" @click="tourStep = 0; tourOn = true">▶ {{ t('tour.start') }}</button>
        <router-link to="/story"><button class="big">{{ t('nav.story') }}</button></router-link>
        <router-link to="/value"><button class="big">{{ t('nav.value') }}</button></router-link>
        <router-link to="/journey"><button class="dark" style="border-color:#fff">{{ t('portal.guided') }}</button></router-link>
        <router-link to="/scan"><button class="dark" style="border-color:#fff">📷 {{ t('nav.scan') }}</button></router-link>
        <router-link v-if="!user" to="/login"><button class="dark" style="border-color:#fff">{{ t('nav.login') }}</button></router-link>
        <button v-if="installEvt" class="dark" style="border-color:#fff" @click="install">⬇ {{ t('portal.install') }}</button>
      </div>
    </section>

    <section class="apps">
      <router-link to="/phone" class="appcard">
        <div class="ic">📱</div>
        <h2>{{ t('portal.field.t') }}</h2>
        <p>{{ t('portal.field.d') }}</p>
        <span class="go">{{ t('portal.open') }} →</span>
      </router-link>
      <router-link to="/overview" class="appcard">
        <div class="ic">🖥️</div>
        <h2>{{ t('portal.console.t') }}</h2>
        <p>{{ t('portal.console.d') }}</p>
        <span class="go">{{ t('portal.open') }} →</span>
      </router-link>
      <router-link :to="`/v/${c.lotIds.filter((id) => !c.lots[id][0].attack).at(-1) || ''}`" class="appcard">
        <div class="ic">🧾</div>
        <h2>{{ t('portal.passport.t') }}</h2>
        <p>{{ t('portal.passport.d') }}</p>
        <span class="go">{{ t('portal.open') }} →</span>
      </router-link>
    </section>

    <p class="pfoot small muted">{{ t('portal.offline') }}</p>
  </div>
</template>
