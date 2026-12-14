<script setup>
import { useChain, LINKS } from '../stores/chain'
import { t, lang, setLang } from '../lib/i18n'
defineProps({ links: { type: Boolean, default: true } })
const c = useChain()
</script>

<template>
  <div class="tools">
    <template v-if="links">
      <label for="lnk">{{ t('nav.backhaul') }}</label>
      <select id="lnk" :value="c.s.link" @change="c.setLink($event.target.value)">
        <option v-for="k in Object.keys(LINKS)" :key="k" :value="k">{{ t('link.' + k) }}</option>
      </select>
    </template>
    <select :value="lang" aria-label="Language" @change="setLang($event.target.value)">
      <option value="id">ID</option>
      <option value="en">EN</option>
    </select>
  </div>
</template>
