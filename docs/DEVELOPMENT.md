# Development

Everything you need to run, test, deploy and extend the demo. For how it is built see [ARCHITECTURE.md](ARCHITECTURE.md).

## Requirements

- Node.js 22 or newer
- yarn 1 (classic). The repository has a `yarn.lock`; commit it with any dependency change.

## Run, build, preview

```bash
yarn install
yarn dev          # http://localhost:5173 (also reachable on your network)
yarn build        # outputs dist/
yarn preview      # serves dist/ on http://localhost:4173
```

The app uses hash routing (`/#/phone`, `/#/overview`), so any static host works with no server rules.

## Tests

End-to-end tests use Playwright against the built app.

```bash
yarn build
npx playwright install chromium   # once
yarn test:e2e                     # 17 tests, about a minute
```

- `playwright.config.js` starts `yarn preview --port 4173` for you (it reuses a running one).
- Tests are in `e2e/demo.spec.js`. Each test seeds `localStorage` through an init script: language, the app version (`mpc-demo-ver` must equal `VERSION` in `src/lib/boot.js`, or saved state is wiped), and optionally a signed-in website user.
- To reach the store from a test, read it through Pinia: `document.querySelector('#app').__vue_app__.config.globalProperties.$pinia._s.get('chain')`.
- Tests that need anchored records wait for `summary.anchored`, because blocks take about ten seconds.
- Reports and screenshots go to `test-results/` and `playwright-report/` (git-ignored).

## Deploy to Netlify

Push to GitHub and import the repository in Netlify. Settings come from `netlify.toml` (build `npm run build`, publish `dist`, Node 22, and a catch-all rewrite to `/index.html`). Netlify detects yarn from `yarn.lock`. To deploy by hand:

```bash
yarn build
npx netlify deploy --prod --dir=dist
```

## Configuration

| Variable | Effect |
|---|---|
| `VITE_ANALYTICS_URL` | Build-time. If set, one small JSON beacon per page view is posted there. Otherwise page-view counts stay in the browser. |

Open Graph tags and the share image are in `index.html` and `public/og.svg`. The PWA manifest and the offline service worker are in `public/`; **bump the cache name in `public/sw.js` whenever you ship a new build** so clients do not keep stale files.

## Demo helpers

| Helper | How |
|---|---|
| Clear saved device state | Add `?reset=1` to the address and reload (the language is kept) |
| Open the presenter panel | `Ctrl + Shift + P`, the 🎤 button, or `?presenter=1` |
| Restart the chain from genesis | Presenter panel, or Reset on the Overview page |
| Show hashes and signatures | The "Under the hood" switch (Me tab or presenter panel) |

## Security routine

```bash
yarn audit        # also available as: yarn run audit
```

Run it before each release and after any dependency change. The last run reported 0 known vulnerabilities across 145 packages. At runtime the app only contacts map tile servers (OpenStreetMap, Esri) and, if configured, the analytics URL. Website sign-in is demonstration-only (see [ARCHITECTURE.md](ARCHITECTURE.md)); do not reuse it for anything real.

## Adding things

### A translation

Add the key to a dictionary in `src/lib/i18n-v3.js` (or the newest `i18n-vN.js`), once for Indonesian and once for English. In code use `t('your.key', { param })`. To list keys the code uses but no dictionary defines, load `src/lib/i18n.js` through Vite's `ssrLoadModule` and call `t(key)` for each key found by a search for `t('...')`; a missing key comes back unchanged.

### A phone app

1. Add an entry to `APPS` in `src/lib/apps.js` (id, icon, colour, roles; `public: true` for no sign-in).
2. Create `src/components/phone/apps/<Name>App.vue` that calls `useDeviceApp('<id>', props.dev)` and renders `AppFrame` with a `tabs` list. Reuse `InboxPane`, `OutboxPane` and `MePane` where they fit.
3. Register the component in `COMP` in `src/components/phone/PhoneFrame.vue`.
4. Add `app.<id>.name`, `app.<id>.tag`, `coach.<id>.1..3.t/d`, and any `job.<Role>` strings.

### A region

1. Add actors with `region: '<id>'` to `ACTORS` in `src/stores/chain.js`, and fill `FARMER_OF`, `HOME`, `FARMERS`, `COLLECTOR_OF`, `INSPECTOR_OF`, `GW_OF`, `NEXT_STEP`, `MILL_LAB`, `CARRIERS_OF`.
2. Add a node to `NODE_DEFS` and `RELAY_OF` if the region has its own village node.
3. Add a route in `src/lib/geo.js` (`ROUTES`, `ROUTE_OF_CARRIER`), node positions and a map view.
4. Add actor names and region names to the dictionaries. Update `partiesOf` if the region has its own buyer.

### An organisation console

Add an entry to `ORGS` in `src/lib/orgs.js`, a page in `src/views/org/`, a lazy import in `OrgShell.vue`, strings `org.<id>.name` and `org.<id>.tag`, and (if it has its own account) an entry in `ACCOUNTS` in `src/lib/auth.js` plus the role names in the dictionary and `HOME_OF_ROLE`.

## Conventions

- Vue 3 `<script setup>`, no TypeScript. Comments explain why, not what.
- Anything that touches `localStorage` is wrapped in `try`/`catch`; the app must work with storage blocked.
- Do not render user-controlled text with `v-html`.
- Heavy libraries load lazily (`defineAsyncComponent`, dynamic `import()`).

## Troubleshooting

| Symptom | Cause and fix |
|---|---|
| Map shows grey tiles | No internet. Overlays still draw; tiles are fetched from OpenStreetMap or Esri |
| SQL requests fail in a deployed build | Make sure `dist/assets/*.wasm` is served with the `application/wasm` type |
| Old behaviour after a deploy | A cached service worker. Bump the cache name in `public/sw.js`, or hard-reload |
| Tests sign in as nobody | The seeded `mpc-demo-ver` does not match `VERSION` in `src/lib/boot.js` |
| Camera scan does nothing | `BarcodeDetector` is unavailable in this browser. Use the "Simulate scan" button |
| Everything is in the wrong language | The language is stored as `mpc-demo-lang`; use the EN/ID switch |
