<script setup>
import { ref, computed, watch } from 'vue'
import { useRoute } from 'vue-router'
import { t } from '../lib/i18n'
import { useChain } from '../stores/chain'
import { useRouter } from 'vue-router'
import { theme, cycleTheme, viewRole } from '../lib/ui'
import { user, logout, lastLogin } from '../lib/auth'
import Toolbar from '../components/Toolbar.vue'
import GlobalSearch from '../components/GlobalSearch.vue'

const c = useChain()
const route = useRoute()
const router = useRouter()
// Only an administrator may preview other roles; everyone else sees exactly their own role.
const role = computed(() => (user.value?.role === 'admin' ? viewRole.value : user.value?.role || 'buyer'))
function signOut() { logout(); router.push('/login') }

// Menu entries and which console roles may see them (admin sees everything).
const NAV = [
  ['/story', 'nav.story', 'bappenas'], ['/value', 'nav.value', 'bappenas'], ['/insights', 'nav.insights', 'bappenas'],
  ['/org', 'nav.org', 'cartenz government soe village lab bappenas operator'], ['/overview', 'nav.overview', 'bappenas auditor operator'], ['/live', 'nav.live', 'bappenas operator'],
  ['/map', 'nav.map', 'bappenas auditor operator buyer'], ['/feed', 'nav.feed', 'operator'], ['/journey', 'nav.journey', 'bappenas'],
  ['/hub', 'nav.hub', 'operator'], ['/ledger', 'nav.ledger', 'auditor operator'], ['/privacy', 'nav.privacy', 'bappenas'],
  ['/data', 'nav.data', 'auditor'], ['/data-request', 'nav.dr', 'auditor bappenas'], ['/nodes', 'nav.nodes', 'operator'], ['/verify', 'nav.verify', 'auditor buyer'], ['/recommend', 'nav.recommend', 'bappenas'], ['/api', 'nav.api', 'operator']
]
const ROLES = ['admin', 'bappenas', 'auditor', 'operator', 'buyer', 'cartenz', 'government', 'soe', 'village', 'lab']
// Organisation accounts also see the pages of the closest general role, plus their own console.
const ALIAS = { cartenz: 'operator', government: 'bappenas', soe: 'bappenas', village: 'operator', lab: 'operator' }
const allowed = (roles) => role.value === 'admin' || roles.split(' ').some((r) => r === role.value || r === ALIAS[role.value])
const menu = computed(() => NAV.filter(([, , r]) => allowed(r)))
const blocked = computed(() => {
  const hit = NAV.find(([p]) => route.path === p || route.path.startsWith(p + '/'))
  return !!hit && !allowed(hit[2])
})
const themeIcon = computed(() => ({ auto: '🌓', dark: '🌙', light: '☀️' })[theme.value])

// A short skeleton on every page change, the way real dashboards load their data.
const loading = ref(false)
let skel = null
watch(() => route.path, () => {
  loading.value = true
  clearTimeout(skel)
  skel = setTimeout(() => { loading.value = false }, 220)
})
</script>

<template>
  <div class="console">
    <aside class="side noprint">
      <router-link to="/" class="brand"><span class="logo"><i></i><i></i></span> Merah Putih Chain</router-link>
      <div class="role">{{ t('con.title') }}</div>
      <nav class="vnav" aria-label="Console">
        <router-link v-for="[p, k] in menu" :key="p" :to="p">
          {{ t(k) }}<i v-if="p === '/live'" class="dotlive"></i><b v-if="p === '/hub' && c.summary.hub">{{ c.summary.hub }}</b>
        </router-link>
      </nav>
      <div class="sidefoot">
        <router-link to="/phone">📱 {{ t('con.openField') }}</router-link>
        <router-link to="/trip">🚚 {{ t('nav.trip') }}</router-link>
        <router-link to="/scan">📷 {{ t('nav.scan') }}</router-link>
        <router-link :to="`/v/${c.lotIds.at(-1) || ''}`">🧾 {{ t('con.openPassport') }}</router-link>
        <router-link to="/">← {{ t('con.portal') }}</router-link>
      </div>
    </aside>
    <section class="content">
      <header class="topbar noprint">
        <GlobalSearch />
        <div class="row">
          <template v-if="user?.role === 'admin'">
            <label class="small muted" for="vrole">{{ t('ui.role') }}</label>
            <select id="vrole" v-model="viewRole"><option v-for="r in ROLES" :key="r" :value="r">{{ t('ui.role.' + r) }}</option></select>
          </template>
          <span v-if="user" class="userchip" :title="lastLogin ? t('auth.last', { t: lastLogin }) : ''">
            <span class="av">{{ user.username.slice(0, 2).toUpperCase() }}</span>
            <span><b>{{ t('auth.name.' + user.role) }}</b></span>
            <button class="small" @click="signOut">{{ t('auth.logout') }}</button>
          </span>
          <button class="iconbtn" :title="t('ui.theme') + ': ' + t('ui.theme.' + theme)" :aria-label="t('ui.theme')" @click="cycleTheme">{{ themeIcon }}</button>
          <Toolbar />
        </div>
      </header>
      <div class="banner noprint">{{ t('app.banner') }}</div>
      <main class="inner">
        <div v-if="loading" class="skeleton" aria-busy="true"><i></i><i></i><i></i></div>
        <div v-else-if="blocked" class="card">
          <h2>🔒</h2>
          <p>{{ t('ui.role.denied', { r: t('ui.role.' + role) }) }}</p>
          <button v-if="user?.role === 'admin'" class="primary" @click="viewRole = 'admin'">{{ t('ui.role.switch') }}</button>
        </div>
        <router-view v-else />
      </main>
    </section>
  </div>
</template>
