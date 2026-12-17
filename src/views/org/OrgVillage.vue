<script setup>
import { ref, computed, watch } from 'vue'
import { useChain, nodeOfActor, ACTORS, regionOfActor } from '../../stores/chain'
import { t } from '../../lib/i18n'
import VillageNode from '../node/VillageNode.vue'

// The village node: what the village head or node operator sees. Records signed on villagers' phones arrive here first.
const c = useChain()
const region = ref('sulut')
const DEVICES = { sulut: ['village', 'village2', 'village3'], riau: ['village4'] }
const device = ref('village')
watch(region, (r) => { device.value = DEVICES[r][0] }, { immediate: true })

const lotsHere = computed(() => c.lotIds.filter((id) => !c.lots[id][0].attack && nodeOfActor(c.lots[id][0].to) === device.value))
const kg = computed(() => lotsHere.value.reduce((a, id) => a + (c.lots[id].find((e) => e.type === 'HARVEST')?.kg ?? 0), 0))
const farmers = computed(() => Object.entries(ACTORS).filter(([id, a]) => a.role === 'Farmer' && nodeOfActor(id) === device.value).length)
</script>

<template>
  <div class="row noprint" style="margin:10px 0">
    <label class="small muted" for="vreg">{{ t('nodes.region') }}</label>
    <select id="vreg" v-model="region"><option value="sulut">{{ t('region.sulut') }}</option><option value="riau">{{ t('region.riau') }}</option></select>
    <label class="small muted" for="vdev">{{ t('nodes.device') }}</label>
    <select id="vdev" v-model="device"><option v-for="d in DEVICES[region]" :key="d" :value="d">{{ t('node.' + d) }}</option></select>
  </div>
  <div class="grid g3" style="margin-bottom:12px">
    <div class="card"><div class="small muted">{{ t('org.village.lots') }}</div><div class="stat">{{ lotsHere.length }}</div></div>
    <div class="card"><div class="small muted">{{ t('org.village.kg') }}</div><div class="stat">{{ kg.toLocaleString() }}</div></div>
    <div class="card"><div class="small muted">{{ t('org.village.farmers') }}</div><div class="stat">{{ farmers }}</div></div>
  </div>
  <div class="devframe"><div class="devbar"><b>{{ t('nodes.village') }} · {{ t('node.' + device) }}</b></div><div class="devbody"><VillageNode :key="device" :device="device" /></div></div>
</template>
