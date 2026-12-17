// Privacy-friendly page-view counter. Nothing leaves the browser unless VITE_ANALYTICS_URL is set at build time,
// in which case one small JSON beacon per page view is posted there (no cookies, no personal data).
const KEY = 'mpc-demo-views'

export function trackView(path) {
  try {
    const m = JSON.parse(localStorage.getItem(KEY) || '{}')
    m[path] = (m[path] || 0) + 1
    localStorage.setItem(KEY, JSON.stringify(m))
  } catch { /* ignore */ }
  const url = import.meta.env.VITE_ANALYTICS_URL
  if (url && navigator.sendBeacon) navigator.sendBeacon(url, JSON.stringify({ path, ts: Date.now() }))
}
