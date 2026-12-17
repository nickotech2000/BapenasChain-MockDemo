<script setup>
import { t } from '../lib/i18n'
import { ORGS } from '../lib/orgs'
</script>

<template>
  <div>
    <h1>{{ t('org.title') }}</h1>
    <p class="muted">{{ t('org.lead') }}</p>
    <div class="grid g3">
      <router-link v-for="o in ORGS" :key="o.id" :to="`/org/${o.id}`" class="appcard" :style="{ borderTop: '4px solid ' + o.color }">
        <div class="ic">{{ o.icon }}</div>
        <h2>{{ t('org.' + o.id + '.name') }}</h2>
        <p>{{ t('org.' + o.id + '.tag') }}</p>
        <span class="go">{{ t('nodes.open') }} →</span>
      </router-link>
    </div>
  </div>
</template>
