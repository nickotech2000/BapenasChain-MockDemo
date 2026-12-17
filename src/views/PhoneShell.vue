<script setup>
import { computed, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { t } from '../lib/i18n'
import { missions, showMissions, dualPhone } from '../lib/ui'
import PhoneFrame from '../components/phone/PhoneFrame.vue'
import Toolbar from '../components/Toolbar.vue'

// The demo phone(s). `/phone` shows the home screen; `/phone/<app>` opens an app directly.
const route = useRoute()
const router = useRouter()
const start = computed(() => String(route.params.app || ''))
const done = computed(() => Object.values(missions.value).filter(Boolean).length)
const MISSIONS = [
  ['signin', 'tani'], ['plot', 'tani'], ['harvest', 'tani'], ['offer', 'tani'], ['accept', 'pengumpul'], ['sync', 'tani'], ['scan', 'pindai']
]
// Keep the address bar in step with the first phone's open app.
const onOpened = (id) => router.replace(id ? `/phone/${id}` : '/phone')
watch(dualPhone, () => {})
</script>

<template>
  <div class="phonepage">
    <header class="phead noprint">
      <router-link to="/" class="brand"><span class="logo"><i></i><i></i></span> Merah Putih Chain</router-link>
      <div class="row">
        <label class="small" style="color:#b9c7e0"><input v-model="dualPhone" type="checkbox" /> {{ t('ph.dual') }}</label>
        <button class="dark small" style="border-color:#fff" @click="showMissions = !showMissions">🎯 {{ t('ms.title') }} {{ done }}/{{ MISSIONS.length }}</button>
        <Toolbar :links="false" />
      </div>
    </header>

    <div class="phonestage">
      <aside v-if="showMissions" class="missions card noprint" aria-label="Missions">
        <div class="row" style="justify-content:space-between"><h3 style="margin:0">🎯 {{ t('ms.title') }}</h3><button class="link" @click="showMissions = false">{{ t('ui.close') }}</button></div>
        <p class="small muted">{{ t('ms.lead') }}</p>
        <ol class="mlist">
          <li v-for="[k, app] in MISSIONS" :key="k" :class="{ done: missions[k] }">
            <span class="tick">{{ missions[k] ? '✓' : '' }}</span>
            <span><b>{{ t('ms.' + k) }}</b><span class="small muted"> · {{ t('app.' + app + '.name') }}</span><br /><span class="small">{{ t('ms.' + k + '.d') }}</span></span>
          </li>
        </ol>
        <p class="small muted">{{ t('ms.pin') }}</p>
      </aside>

      <PhoneFrame dev="A" :start="start" :label="dualPhone ? t('ph.phoneA') : ''" @opened="onOpened" />
      <PhoneFrame v-if="dualPhone" dev="B" :label="t('ph.phoneB')" />
    </div>
    <p class="small muted" style="text-align:center">{{ t('ph.hint') }}</p>
  </div>
</template>
