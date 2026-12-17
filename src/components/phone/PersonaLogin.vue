<script setup>
import { computed } from 'vue'
import { t } from '../../lib/i18n'
import { personasOf } from '../../lib/apps'

// Sign in as a person, not as a code: every card says who they are, where, and what their job is in this app.
const props = defineProps({ app: { type: String, required: true } })
const emit = defineEmits(['pick'])
const groups = computed(() => {
  const list = personasOf(props.app)
  return ['sulut', 'riau'].map((r) => ({ r, items: list.filter((p) => p.region === r) })).filter((g) => g.items.length)
})
</script>

<template>
  <div class="login persona">
    <h2>{{ t('app.' + app + '.name') }}</h2>
    <p class="small">{{ t('app.' + app + '.tag') }}</p>
    <p class="small muted">{{ t('pl.pick') }}</p>
    <template v-for="g in groups" :key="g.r">
      <div class="kicker">{{ t('region.' + g.r) }}</div>
      <div class="people">
        <button v-for="p in g.items" :key="p.id" class="person" @click="emit('pick', p.id)">
          <span class="av">{{ p.icon }}</span>
          <span><b>{{ t('actor.' + p.id) }}</b><small>{{ t('role.' + p.role) }} · {{ t('job.' + p.role) }}</small></span>
        </button>
      </div>
    </template>
    <p class="small muted">🔒 {{ t('fa.login.secure') }}</p>
  </div>
</template>
