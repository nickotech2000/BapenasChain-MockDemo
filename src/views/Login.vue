<script setup>
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { t } from '../lib/i18n'
import { ACCOUNTS, login, idleLoggedOut, user } from '../lib/auth'
import { HOME_OF_ROLE } from '../lib/orgs'
import Toolbar from '../components/Toolbar.vue'

const route = useRoute()
const router = useRouter()
const username = ref('')
const password = ref('')
const bad = ref(false)

function submit() {
  if (!login(username.value, password.value)) { bad.value = true; return }
  const next = typeof route.query.next === 'string' && route.query.next.startsWith('/') ? route.query.next : HOME_OF_ROLE[user.value?.role] || '/overview'
  router.replace(next)
}
const fill = (a) => { username.value = a.username; password.value = 'demo123'; bad.value = false }
</script>

<template>
  <div class="loginpage">
    <header class="phead noprint">
      <router-link to="/" class="brand"><span class="logo"><i></i><i></i></span> Merah Putih Chain</router-link>
      <Toolbar :links="false" />
    </header>
    <main class="logincard card">
      <h1>{{ t('auth.title') }}</h1>
      <p class="small muted">{{ t('auth.sub') }}</p>
      <p v-if="route.query.next && !idleLoggedOut" class="small" role="status">{{ t('auth.need') }}</p>
      <p v-if="idleLoggedOut" class="small" role="status">{{ t('auth.idle') }}</p>
      <form class="col" @submit.prevent="submit">
        <label for="lu">{{ t('auth.user') }}</label>
        <input id="lu" v-model="username" class="inp wideinp" autocomplete="username" autocapitalize="off" required />
        <label for="lp">{{ t('auth.pass') }}</label>
        <input id="lp" v-model="password" type="password" class="inp wideinp" autocomplete="current-password" required />
        <p v-if="bad" class="small no" role="alert">{{ t('auth.bad') }}</p>
        <button class="primary" type="submit">{{ t('auth.signin') }}</button>
      </form>
      <h3 style="margin-top:18px">{{ t('auth.accounts') }}</h3>
      <div class="accts">
        <button v-for="a in ACCOUNTS" :key="a.username" type="button" class="acct" @click="fill(a)">
          <b>{{ t('auth.name.' + a.role) }}</b>
          <small>{{ a.username }} · {{ t('auth.role.' + a.role) }}</small>
        </button>
      </div>
      <p class="small muted">{{ t('auth.public') }}</p>
    </main>
  </div>
</template>
