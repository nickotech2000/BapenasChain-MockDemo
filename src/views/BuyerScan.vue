<script setup>
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { useChain } from '../stores/chain'
import { t } from '../lib/i18n'
import Scanner from '../components/Scanner.vue'
import Toolbar from '../components/Toolbar.vue'

const c = useChain()
const router = useRouter()
const scanning = ref(false)
const bad = ref(false)
const pick = ref('')
const lots = computed(() => c.lotIds.filter((id) => !c.lots[id][0].attack))

// Accepts a passport link (…/#/v/MPC-0001-CP-26) or a bare lot id. Anything else is refused.
function onResult(text) {
  scanning.value = false
  const id = text ? (text.match(/MPC-\d{4}-CP-\d{2}/) || [])[0] : pick.value || lots.value.at(-1)
  if (!id || !c.lots[id]) { bad.value = true; return }
  bad.value = false
  router.push(`/v/${id}`)
}
</script>

<template>
  <div class="trackpage">
    <header class="phead noprint">
      <router-link to="/" class="brand"><span class="logo"><i></i><i></i></span> Merah Putih Chain</router-link>
      <Toolbar :links="false" />
    </header>
    <main class="logincard card">
      <h1>{{ t('scan.title') }}</h1>
      <p class="muted">{{ t('scan.lead') }}</p>
      <div v-if="scanning" class="scanhost"><Scanner @result="onResult" @close="scanning = false" /></div>
      <div v-else class="col">
        <button class="primary big" @click="scanning = true">📷 {{ t('scan.start') }}</button>
        <label for="sl" class="small muted">{{ t('scan.pick') }}</label>
        <div class="row">
          <select id="sl" v-model="pick"><option value="">—</option><option v-for="id in lots" :key="id" :value="id">{{ id }}</option></select>
          <button :disabled="!lots.length" @click="onResult('')">{{ t('scan.open') }}</button>
        </div>
        <p v-if="bad" class="small no" role="alert">{{ t('scan.bad') }}</p>
      </div>
    </main>
  </div>
</template>
