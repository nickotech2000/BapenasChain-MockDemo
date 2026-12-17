<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import { useRouter } from 'vue-router'
import { useChain, ACTORS } from '../stores/chain'
import { t, logText } from '../lib/i18n'

const c = useChain()
const router = useRouter()
const q = ref('')
const open = ref(false)
const drawer = ref(false)
const input = ref(null)
const seen = ref(0)

const PAGES = [
  ['/story', 'nav.story'], ['/value', 'nav.value'], ['/insights', 'nav.insights'], ['/overview', 'nav.overview'], ['/live', 'nav.live'],
  ['/map', 'nav.map'], ['/feed', 'nav.feed'], ['/journey', 'nav.journey'], ['/hub', 'nav.hub'], ['/ledger', 'nav.ledger'],
  ['/privacy', 'nav.privacy'], ['/data', 'nav.data'], ['/verify', 'nav.verify'], ['/recommend', 'nav.recommend'], ['/api', 'nav.api']
]
const results = computed(() => {
  const s = q.value.trim().toLowerCase()
  if (!s) return []
  const lots = c.lotIds.filter((id) => id.toLowerCase().includes(s)).slice(0, 5).map((id) => ({ k: 'lot', label: id, to: `/v/${id}` }))
  const actors = Object.entries(ACTORS)
    .filter(([id, a]) => a.role !== 'Vehicle' && (id.toLowerCase().includes(s) || t('actor.' + id).toLowerCase().includes(s)))
    .slice(0, 5).map(([id]) => ({ k: 'actor', label: `${id} · ${t('actor.' + id)}`, to: `/map?actor=${id}` }))
  const pages = PAGES.filter(([, key]) => t(key).toLowerCase().includes(s)).slice(0, 4).map(([to, key]) => ({ k: 'page', label: t(key), to }))
  return [...lots, ...actors, ...pages]
})
const closeSoon = () => setTimeout(() => { open.value = false }, 150)
function go(r) { q.value = ''; open.value = false; router.push(r.to) }
const unread = computed(() => Math.max(0, c.s.log.length - seen.value))
const toggleDrawer = () => { drawer.value = !drawer.value; if (drawer.value) seen.value = c.s.log.length }

const onKey = (e) => {
  const typing = ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); input.value?.focus() }
  else if (e.key === '/' && !typing) { e.preventDefault(); input.value?.focus() }
  else if (e.key === 'Escape') { open.value = false; drawer.value = false }
}
onMounted(() => window.addEventListener('keydown', onKey))
onBeforeUnmount(() => window.removeEventListener('keydown', onKey))
</script>

<template>
  <div class="gsearch noprint">
    <div class="sbox">
      <input ref="input" v-model="q" type="search" :placeholder="t('ui.search')" :aria-label="t('ui.search')"
        @focus="open = true" @blur="closeSoon" @keydown.enter="results[0] && go(results[0])" />
      <div v-if="open && q" class="sres" role="listbox">
        <div v-if="!results.length" class="small muted" style="padding:8px">{{ t('ui.search.none') }}</div>
        <button v-for="(r, i) in results" :key="i" class="sitem" role="option" @mousedown.prevent="go(r)">
          <span class="chip">{{ t('ui.search.' + r.k + 's') }}</span> {{ r.label }}
        </button>
      </div>
    </div>
    <button class="bell" :aria-label="t('ui.activity')" @click="toggleDrawer">🔔<b v-if="unread && !drawer">{{ Math.min(unread, 99) }}</b></button>
    <Transition name="rise">
      <aside v-if="drawer" class="drawer card" role="dialog" :aria-label="t('ui.activity')">
        <div class="row" style="justify-content:space-between"><h3 style="margin:0">{{ t('ui.activity') }}</h3><button class="link" @click="drawer = false">{{ t('ui.close') }}</button></div>
        <div v-if="!c.s.log.length" class="small muted">{{ t('ui.activity.empty') }}</div>
        <div class="log" style="max-height:60vh"><div v-for="(l, i) in c.s.log.slice(0, 30)" :key="i" :class="l.kind"><span class="muted">{{ l.t }}</span> {{ logText(l) }}</div></div>
      </aside>
    </Transition>
  </div>
</template>
