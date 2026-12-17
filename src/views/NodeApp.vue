<script setup>
import { ref, computed, watch } from 'vue'
import { useRoute } from 'vue-router'
import { t } from '../lib/i18n'
import { useChain } from '../stores/chain'
import VillageNode from './node/VillageNode.vue'
import TransportNode from './node/TransportNode.vue'
import LabNode from './node/LabNode.vue'
import WarehouseNode from './node/WarehouseNode.vue'
import PortNode from './node/PortNode.vue'

const c = useChain()
const route = useRoute()
const kind = computed(() => route.params.kind || 'village')
const region = ref('sulut')

// Devices of each kind, per region.
const DEVICES = {
  village: { sulut: ['village', 'village2', 'village3'], riau: ['village4'] },
  transport: { sulut: ['CARR-21', 'CARR-22', 'CARR-33'], riau: ['CARR-41'] },
  lab: { sulut: ['LAB-02'], riau: ['LAB-05'] },
  warehouse: { sulut: ['WH-09'], riau: ['WH-12'] },
  port: { sulut: ['PORT-01'], riau: ['PORT-04'] }
}
const COMP = { village: VillageNode, transport: TransportNode, lab: LabNode, warehouse: WarehouseNode, port: PortNode }
const list = computed(() => DEVICES[kind.value]?.[region.value] || [])
const device = ref('')
watch([kind, region], () => { device.value = list.value[0] || '' }, { immediate: true })
const label = (id) => (id.startsWith('village') ? t('node.' + id) : t('actor.' + id))
const link = computed(() => c.s.link)
const clock = computed(() => new Date(c.rt.now).toLocaleTimeString())
</script>

<template>
  <div>
    <div class="row noprint" style="margin-bottom:10px">
      <router-link to="/nodes" class="small">← {{ t('nodes.title') }}</router-link>
      <label class="small muted" for="nreg">{{ t('nodes.region') }}</label>
      <select id="nreg" v-model="region"><option value="sulut">{{ t('region.sulut') }}</option><option value="riau">{{ t('region.riau') }}</option></select>
      <label class="small muted" for="ndev">{{ t('nodes.device') }}</label>
      <select id="ndev" v-model="device"><option v-for="d in list" :key="d" :value="d">{{ label(d) }}</option></select>
    </div>
    <div class="devframe">
      <div class="devbar">
        <b>{{ t('nodes.' + kind) }} · {{ label(device) }}</b>
        <span class="small">{{ t('link.' + link) }} · {{ clock }}</span>
      </div>
      <div class="devbody">
        <component :is="COMP[kind]" v-if="device" :key="device" :device="device" />
      </div>
    </div>
  </div>
</template>
