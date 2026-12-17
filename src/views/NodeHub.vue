<script setup>
import { t } from '../lib/i18n'
const KINDS = [['village', '🏡'], ['transport', '🚚'], ['lab', '🧪'], ['warehouse', '🏭'], ['port', '⚓']]
</script>

<template>
  <div>
    <h1>{{ t('nodes.title') }}</h1>
    <p class="muted">{{ t('nodes.lead') }}</p>
    <div class="grid g3">
      <router-link v-for="[k, ic] in KINDS" :key="k" :to="`/nodes/${k}`" class="appcard">
        <div class="ic">{{ ic }}</div>
        <h2>{{ t('nodes.' + k) }}</h2>
        <p>{{ t('nodes.' + k + '.d') }}</p>
        <span class="go">{{ t('nodes.open') }} →</span>
      </router-link>
    </div>
  </div>
</template>
