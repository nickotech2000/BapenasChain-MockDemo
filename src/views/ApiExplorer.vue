<script setup>
import { ref } from 'vue'
import { t } from '../lib/i18n'
import { api, apiLog } from '../lib/api'
import { apiFlaky } from '../lib/ui'
import { useChain } from '../stores/chain'

const c = useChain()
const method = ref('GET')
const path = ref('/api/lots')
const body = ref('')
const out = ref('')
const busy = ref(false)
const status = ref(0)

const PRESETS = [
  ['GET', '/api/lots'], ['GET', '/api/blocks'], ['GET', '/api/queue'], ['GET', '/api/lots/:lot/verify'],
  ['POST', '/api/plots', '{ "coop": "COOP-05" }']
]
function pick([m, p, b]) {
  method.value = m
  path.value = p.replace(':lot', c.lotIds.at(-1) || 'MPC-0001-CP-26')
  body.value = b || ''
}
async function send() {
  busy.value = true
  let payload
  try { payload = body.value ? JSON.parse(body.value) : undefined } catch { out.value = '{ "error": "invalid_json_body" }'; status.value = 400; busy.value = false; return }
  try {
    const r = await api(method.value, path.value, payload)
    status.value = r.status
    out.value = JSON.stringify(r.data, null, 2)
  } catch (e) {
    status.value = e.status || 500
    out.value = JSON.stringify(e.data || { error: e.message }, null, 2)
  }
  busy.value = false
}
</script>

<template>
  <div class="grid g2">
    <div class="card">
      <h2>{{ t('ui.api.title') }}</h2>
      <p class="small muted">{{ t('ui.api.lead') }}</p>
      <div class="row" style="margin-bottom:8px">
        <button v-for="p in PRESETS" :key="p[1]" class="small" @click="pick(p)">{{ p[0] }} {{ p[1].replace('/api', '') }}</button>
      </div>
      <div class="row">
        <select v-model="method" aria-label="Method"><option>GET</option><option>POST</option></select>
        <input v-model="path" class="inp" style="flex:1;width:auto" aria-label="Path" @keydown.enter="send" />
        <button class="primary" :disabled="busy" @click="send">{{ busy ? '…' : t('ui.api.send') }}</button>
      </div>
      <textarea v-if="method === 'POST'" v-model="body" class="inp" rows="3" style="width:100%;margin-top:8px" placeholder="{ }" aria-label="Body"></textarea>
      <label class="small" style="display:block;margin-top:8px"><input v-model="apiFlaky" type="checkbox" /> {{ t('ui.api.flaky') }}</label>
      <div v-if="status" class="small" style="margin-top:8px"><span class="badge" :class="status < 400 ? 'ok' : 'bad'">{{ status }}</span></div>
      <pre class="code">{{ out }}</pre>
    </div>
    <div class="card">
      <h3>{{ t('ui.api.log') }}</h3>
      <table>
        <tr><th>#</th><th></th><th>Path</th><th>Status</th><th>ms</th></tr>
        <tr v-for="r in apiLog" :key="r.n"><td>{{ r.n }}</td><td><b>{{ r.method }}</b></td><td class="mono">{{ r.path }}</td><td><span class="badge" :class="r.status >= 400 ? 'bad' : 'ok'">{{ r.status || '…' }}</span></td><td>{{ r.ms }}</td></tr>
      </table>
    </div>
  </div>
</template>
