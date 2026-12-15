import { createApp } from 'vue'
import { createPinia } from 'pinia'
import { createRouter, createWebHashHistory } from 'vue-router'
import App from './App.vue'
import Portal from './views/Portal.vue'
import FieldApp from './views/FieldApp.vue'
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
import './style.css'

// Three apps, as in the proposal: field app (phones), node console (village/partner/main nodes),
// and a public verifier (buyers, port, auditors). The portal just links to them.
const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    { path: '/', component: Portal },
    { path: '/app', component: FieldApp },
    { path: '/v/:lot?', component: Passport },
    {
      path: '',
      component: ConsoleLayout,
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
        { path: '/hub', component: Hub },
        { path: '/ledger', component: Ledger },
        { path: '/data/:lot?', component: Data },
        { path: '/verify/:lot?', component: Verifier }
      ]
    }
  ]
})

createApp(App).use(createPinia()).use(router).mount('#app')

// Offline-capable PWA (production build only, so dev hot reload is not cached).
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}))
}
