import { ref, watch } from 'vue'
import { ACTORS, regionOfActor } from '../stores/chain'

// The stakeholder apps on the demo phone. Each has its own icon, colour, people (roles) and screens.
// Roles that work in the field are grouped by job, so a person only ever sees the app for their job.
export const APPS = {
  tani: { id: 'tani', icon: '🌴', color: '#1a8a4a', roles: ['Coop', 'Farmer'] },
  pengumpul: { id: 'pengumpul', icon: '🧺', color: '#c27c0e', roles: ['Collector', 'Processor', 'Warehouse'] },
  mutu: { id: 'mutu', icon: '🔬', color: '#7a3fb0', roles: ['Inspector', 'Lab'] },
  angkut: { id: 'angkut', icon: '🚚', color: '#c8102e', roles: ['Carrier'] },
  pelabuhan: { id: 'pelabuhan', icon: '⚓', color: '#1d4177', roles: ['Port'] },
  pindai: { id: 'pindai', icon: '📷', color: '#0f7b88', roles: [], public: true }
}
export const APP_IDS = Object.keys(APPS)

export const ROLE_ICON = { Coop: '🤝', Farmer: '🧑‍🌾', Collector: '🧺', Processor: '🏭', Lab: '🔬', Warehouse: '📦', Carrier: '🚚', Port: '⚓', Buyer: '🛒', Inspector: '🔎' }

// People who can sign in to an app: every registered party with one of the app's roles.
export function personasOf(app) {
  return Object.entries(ACTORS)
    .filter(([, a]) => APPS[app].roles.includes(a.role))
    .map(([id, a]) => ({ id, role: a.role, region: regionOfActor(id), icon: ROLE_ICON[a.role] || '👤' }))
}

// One signed-in person per (phone, app), remembered so a reload keeps the phone unlocked. Two phones can run side by side.
const sessions = {}
export function session(dev, app) {
  const key = `mpc-demo-me-${dev}-${app}`
  if (!sessions[key]) {
    let init = ''
    try { init = localStorage.getItem(key) || '' } catch { /* storage blocked */ }
    const me = ref(init)
    watch(me, (v) => { try { localStorage.setItem(key, v) } catch { /* ignore */ } })
    sessions[key] = { me, locked: ref(false), pin: ref(''), pinBad: ref(false) }
  }
  return sessions[key]
}
