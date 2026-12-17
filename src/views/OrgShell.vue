<script setup>
import { computed, defineAsyncComponent } from 'vue'
import { useRoute } from 'vue-router'
import { t } from '../lib/i18n'
import { ORGS } from '../lib/orgs'

// One console per organisation: its own colour, name and screens. All of them read and write the same chain.
const route = useRoute()
const org = computed(() => ORGS.find((o) => o.id === route.params.org) || ORGS[0])
const PAGES = {
  village: defineAsyncComponent(() => import('./org/OrgVillage.vue')),
  lab: defineAsyncComponent(() => import('./org/OrgLab.vue')),
  validators: defineAsyncComponent(() => import('./org/OrgValidators.vue')),
  cartenz: defineAsyncComponent(() => import('./org/OrgCartenz.vue')),
  government: defineAsyncComponent(() => import('./org/OrgGovernment.vue')),
  soe: defineAsyncComponent(() => import('./org/OrgSoe.vue'))
}
</script>

<template>
  <div class="orgshell" :style="{ '--org': org.color }">
    <header class="orgbanner">
      <span class="orgicon">{{ org.icon }}</span>
      <div>
        <div class="kicker" style="color:#fff9">{{ t('org.console') }}</div>
        <h1 style="color:#fff;margin:0">{{ t('org.' + org.id + '.name') }}</h1>
        <div class="small">{{ t('org.' + org.id + '.tag') }}</div>
      </div>
      <router-link to="/org" class="small orgback">← {{ t('org.title') }}</router-link>
    </header>
    <component :is="PAGES[org.id]" :key="org.id" />
  </div>
</template>
