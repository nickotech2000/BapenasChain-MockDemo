<script setup>
import { t } from '../lib/i18n'
import { useChain } from '../stores/chain'
import Toolbar from '../components/Toolbar.vue'
const c = useChain()
</script>

<template>
  <div class="console">
    <aside class="side">
      <router-link to="/" class="brand"><span class="logo"><i></i><i></i></span> Merah Putih Chain</router-link>
      <div class="role">{{ t('con.title') }}</div>
      <nav class="vnav">
        <router-link to="/story">{{ t('nav.story') }}</router-link>
        <router-link to="/value">{{ t('nav.value') }}</router-link>
        <router-link to="/insights">{{ t('nav.insights') }}</router-link>
        <router-link to="/overview">{{ t('nav.overview') }}</router-link>
        <router-link to="/live">{{ t('nav.live') }}<i class="dotlive"></i></router-link>
        <router-link to="/feed">{{ t('nav.feed') }}</router-link>
        <router-link to="/journey">{{ t('nav.journey') }}</router-link>
        <router-link to="/hub">{{ t('nav.hub') }}<b v-if="c.summary.hub">{{ c.summary.hub }}</b></router-link>
        <router-link to="/ledger">{{ t('nav.ledger') }}</router-link>
        <router-link to="/privacy">{{ t('nav.privacy') }}</router-link>
        <router-link to="/data">{{ t('nav.data') }}</router-link>
        <router-link to="/verify">{{ t('nav.verify') }}</router-link>
        <router-link to="/recommend">{{ t('nav.recommend') }}</router-link>
      </nav>
      <div class="sidefoot">
        <router-link to="/app">📱 {{ t('con.openField') }}</router-link>
        <router-link :to="`/v/${c.lotIds.at(-1) || ''}`">🧾 {{ t('con.openPassport') }}</router-link>
        <router-link to="/">← {{ t('con.portal') }}</router-link>
      </div>
    </aside>
    <section class="content">
      <header class="topbar">
        <span class="muted small">{{ t('app.banner') }}</span>
        <Toolbar />
      </header>
      <main class="inner"><router-view /></main>
    </section>
  </div>
</template>
