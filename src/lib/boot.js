// Runs before the app mounts. Stale demo state must never break a live pitch:
// `?reset=1` (or `#/...?reset=1`) wipes the saved device state, and a version bump does the same after an update.
const VERSION = '3'
const PREFIX = 'mpc-demo-'

function boot() {
  try {
    const wantReset = /[?&]reset=1\b/.test(location.search + location.hash)
    const stale = localStorage.getItem(PREFIX + 'ver') !== VERSION
    if (wantReset || stale) {
      const keep = localStorage.getItem(PREFIX + 'lang')
      for (const k of Object.keys(localStorage)) if (k.startsWith(PREFIX)) localStorage.removeItem(k)
      if (keep) localStorage.setItem(PREFIX + 'lang', keep)
      localStorage.setItem(PREFIX + 'ver', VERSION)
      if (wantReset) {
        const url = new URL(location.href)
        url.searchParams.delete('reset')
        url.hash = url.hash.replace(/[?&]reset=1\b/, '')
        history.replaceState(null, '', url)
      }
    }
  } catch { /* storage unavailable: the demo still works, it just keeps nothing */ }
}

// Runs on import. main.js imports this first, so it executes before session.js and i18n.js read their saved values.
boot()
