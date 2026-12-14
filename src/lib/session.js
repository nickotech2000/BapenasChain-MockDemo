import { ref, watch } from 'vue'

// Who is signed in on the field app. Persisted so a reload keeps the "device" unlocked.
const KEY = 'mpc-demo-me'
let initial = ''
try { initial = localStorage.getItem(KEY) || '' } catch { /* ignore */ }
export const me = ref(initial)
watch(me, (v) => { try { localStorage.setItem(KEY, v) } catch { /* ignore */ } })
