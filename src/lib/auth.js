import { ref, computed } from 'vue'
import { hash } from './crypto'
import { viewRole } from './ui'

// Demo-grade sign-in for the website console. Accounts and the password live in this file, so it protects nothing:
// it exists to show role-based access. A real pilot would use SSO (OIDC) with server-side sessions.
// The field app has its own device PIN and signing keys, and the public passport and buyer scanner need no sign-in.
export const ACCOUNTS = [
  { username: 'admin', role: 'admin' },
  { username: 'bappenas', role: 'bappenas' },
  { username: 'auditor', role: 'auditor' },
  { username: 'operator', role: 'operator' },
  { username: 'buyer', role: 'buyer' },
  { username: 'cartenz', role: 'cartenz' },
  { username: 'gov', role: 'government' },
  { username: 'soe', role: 'soe' },
  { username: 'village', role: 'village' },
  { username: 'lab', role: 'lab' }
]
const PASS_HASH = hash('mpc-demo:demo123')
const KEY = 'mpc-demo-user'
const LAST = 'mpc-demo-lastlogin'
const IDLE_MS = 30 * 60 * 1000

const read = (k) => { try { return localStorage.getItem(k) } catch { return null } }
const write = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v) } catch { /* storage blocked */ } }

function load() {
  try {
    const s = JSON.parse(read(KEY) || 'null')
    if (s && ACCOUNTS.some((a) => a.username === s.u) && Date.now() - s.at < IDLE_MS) return s
  } catch { /* ignore */ }
  return null
}
const session = ref(load())
export const user = computed(() => (session.value ? ACCOUNTS.find((a) => a.username === session.value.u) : null))
export const lastLogin = ref(read(LAST) || '')
if (session.value) viewRole.value = user.value.role
export const idleLoggedOut = ref(false)

export function login(username, password) {
  const acc = ACCOUNTS.find((a) => a.username === String(username).trim().toLowerCase())
  if (!acc || hash('mpc-demo:' + password) !== PASS_HASH) return false
  const prev = read(LAST)
  lastLogin.value = prev ? new Date(Number(prev)).toLocaleString() : ''
  write(LAST, String(Date.now()))
  session.value = { u: acc.username, at: Date.now() }
  write(KEY, JSON.stringify(session.value))
  viewRole.value = acc.role
  idleLoggedOut.value = false
  return true
}
export function logout(idle = false) {
  session.value = null
  write(KEY, null)
  idleLoggedOut.value = idle
}

// Sliding inactivity timeout: any input counts as activity.
let lastTouch = 0
function touch() {
  const now = Date.now()
  if (!session.value || now - lastTouch < 15000) return
  lastTouch = now
  session.value.at = now
  write(KEY, JSON.stringify(session.value))
}
export function watchIdle() {
  for (const ev of ['click', 'keydown', 'touchstart']) window.addEventListener(ev, touch, { passive: true })
  setInterval(() => { if (session.value && Date.now() - session.value.at > IDLE_MS) logout(true) }, 30000)
}
