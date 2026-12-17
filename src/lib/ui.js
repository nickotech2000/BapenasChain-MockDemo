import { ref, watch } from 'vue'

// Per-viewer UI preferences. Everything is wrapped in try/catch: storage can be blocked (private windows, previews).
const read = (k, d) => { try { return localStorage.getItem('mpc-demo-' + k) ?? d } catch { return d } }
const write = (k, v) => { try { localStorage.setItem('mpc-demo-' + k, v) } catch { /* ignore */ } }

export const theme = ref(read('theme', 'auto')) // auto | light | dark
export const hood = ref(read('hood', '0') === '1') // "under the hood": show hashes and signatures next to actions
export const viewRole = ref(read('vrole', 'admin')) // which console role is being shown
export const apiFlaky = ref(false) // presenter switch: the fake API sometimes answers 503
export const presenter = ref(false)
export const tourOn = ref(false)
export const tourStep = ref(0)

watch(hood, (v) => write('hood', v ? '1' : '0'))
watch(viewRole, (v) => write('vrole', v))
watch(theme, (v) => { write('theme', v); applyTheme() })

export function applyTheme() {
  const dark = theme.value === 'dark' || (theme.value === 'auto' && window.matchMedia?.('(prefers-color-scheme: dark)').matches)
  document.documentElement.dataset.theme = dark ? 'dark' : 'light'
}
export const cycleTheme = () => { theme.value = { auto: 'dark', dark: 'light', light: 'auto' }[theme.value] }

// Short vibration on phones that support it (a "native app" cue on sign, sync and receive).
export const buzz = (pattern = 15) => { try { navigator.vibrate?.(pattern) } catch { /* ignore */ } }

export function gps() {
  return new Promise((resolve) => {
    if (!navigator.geolocation) return resolve(null)
    navigator.geolocation.getCurrentPosition(
      (p) => resolve({ lat: p.coords.latitude, lng: p.coords.longitude, acc: Math.round(p.coords.accuracy) }),
      () => resolve(null),
      { enableHighAccuracy: true, timeout: 6000, maximumAge: 30000 }
    )
  })
}

// A photo taken in the phone tools that the next harvest record will reference by hash.
export const pendingPhoto = ref(null)

// Demo missions: ticked when the person really does the step in an app (not when the autopilot does it).
export const missions = ref({ signin: false, plot: false, harvest: false, offer: false, accept: false, sync: false, scan: false })
export const showMissions = ref(false)
// Two phones side by side on /phone, so a handover can be shown from both ends.
export const dualPhone = ref(false)

// Bumped to replay the first-run walkthrough of the app on screen.
export const coachReplay = ref(0)
