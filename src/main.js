import './lib/boot' // must stay first: clears stale saved state before other modules read it
import { createApp } from 'vue'
import { createPinia } from 'pinia'
import { createRouter, createWebHashHistory } from 'vue-router'
import App from './App.vue'
import Portal from './views/Portal.vue'
import PhoneShell from './views/PhoneShell.vue'
import Passport from './views/Passport.vue'
import ConsoleLayout from './views/ConsoleLayout.vue'
import Dashboard from './views/Dashboard.vue'
import Journey from './views/Journey.vue'
import Live from './views/Live.vue'
import Hub from './views/Hub.vue'
import Ledger from './views/Ledger.vue'
import Data from './views/Data.vue'
import Verifier from './views/Verifier.vue'
import Privacy from './views/Privacy.vue'
import Story from './views/Story.vue'
import Value from './views/Value.vue'
import Recommend from './views/Recommend.vue'
import Feed from './views/Feed.vue'
import Insights from './views/Insights.vue'
import ApiExplorer from './views/ApiExplorer.vue'
import Login from './views/Login.vue'
import BuyerScan from './views/BuyerScan.vue'
import TripTracker from './views/TripTracker.vue'
import NodeHub from './views/NodeHub.vue'
import NodeApp from './views/NodeApp.vue'
import DataRequest from './views/DataRequest.vue'
import OrgHub from './views/OrgHub.vue'
import OrgShell from './views/OrgShell.vue'
import { user, watchIdle } from './lib/auth'
import { applyTheme } from './lib/ui'
import { trackView } from './lib/analytics'
import './style.css'

applyTheme()

// Three apps, as in the proposal: field app (phones), node console (village/partner/main nodes),
// and a public verifier (buyers, port, auditors). The portal just links to them.
const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    { path: '/', component: Portal },
    { path: '/phone/:app?', component: PhoneShell },
    { path: '/app', redirect: '/phone/tani' }, // the old field-app address
    { path: '/v/:lot?', component: Passport },
    { path: '/login', component: Login },
    { path: '/scan', component: BuyerScan },
    { path: '/trip/:lot?', component: TripTracker },
    {
      // Layout only: the children carry absolute paths. A path of '' here would also match '/' and hide the portal.
      path: '/console',
      component: ConsoleLayout,
      meta: { auth: true }, // everything in the console needs a signed-in account
      children: [
        { path: '/overview', component: Dashboard },
        { path: '/journey', component: Journey },
        { path: '/story', component: Story },
        { path: '/value', component: Value },
        { path: '/live', component: Live },
        { path: '/privacy', component: Privacy },
        { path: '/recommend', component: Recommend },
        { path: '/feed', component: Feed },
        { path: '/insights', component: Insights },
        { path: '/map', component: () => import('./views/SupplyMap.vue') },
        { path: '/api', component: ApiExplorer },
        { path: '/org', component: OrgHub },
        { path: '/org/:org', component: OrgShell },
        { path: '/nodes', component: NodeHub },
        { path: '/nodes/:kind', component: NodeApp },
        { path: '/data-request', component: DataRequest },
        { path: '/hub', component: Hub },
        { path: '/ledger', component: Ledger },
        { path: '/data/:lot?', component: Data },
        { path: '/verify/:lot?', component: Verifier }
      ]
    }
  ]
})

router.beforeEach((to) => {
  if (to.matched.some((r) => r.meta.auth) && !user.value) return { path: '/login', query: { next: to.fullPath } }
})
watchIdle()
router.afterEach((to) => trackView(to.path.replace(/^\/v\/.+/, '/v/:lot')))

createApp(App).use(createPinia()).use(router).mount('#app')

// Offline-capable PWA (production build only, so dev hot reload is not cached).
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}))
}
