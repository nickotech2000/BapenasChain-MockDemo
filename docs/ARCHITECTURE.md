# Architecture

How the demo is built, and which parts are real versus simulated. For setup and commands see [DEVELOPMENT.md](DEVELOPMENT.md); for lookups (routes, accounts, tables) see [REFERENCE.md](REFERENCE.md).

## Overview

A single-page web app that runs entirely in the browser. There is no backend. A simulated multi-node blockchain network (Besu/QBFT style) lives in one Pinia store; the apps are different views over that store.

```
 Phone apps (6)            Node device apps (5)       Organisation consoles (6)       Public pages
 Tani, Pengumpul, Mutu,    village, transport, lab,   village, lab, validators,       passport, trip tracker,
 Angkut, Pelabuhan, Pindai warehouse, port            Cartenz, government, SOE        buyer scanner
        \                         |                            |                           /
         +------------------------+----------+-----------------+--------------------------+
                                             |
                           mock REST layer (src/lib/api.js)
                                             |
                       Pinia store `chain` (src/stores/chain.js)
        actors + keys | events | offers | nodes + links | validators | blocks | Paladin state
                                             |
                  crypto: secp256k1 signatures, SHA-256, Merkle trees (@noble)
```

## Tech stack

| Concern | Choice |
|---|---|
| UI | Vue 3 (`<script setup>`), vue-router 5 (hash history), Pinia |
| Build | Vite 8 (`@vitejs/plugin-vue`), yarn 1 |
| Crypto | `@noble/curves` (secp256k1), `@noble/hashes` (SHA-256) |
| QR | `qrcode` (generation); the browser `BarcodeDetector` (scanning) |
| Maps | `leaflet`; OpenStreetMap and Esri World Imagery tiles |
| Data layer | `sql.js` (SQLite compiled to WebAssembly), `mingo` (MongoDB-style queries) |
| Tests | Playwright |

Everything heavy is code-split: Leaflet, `sql.js`, and each phone app load only when opened.

## The chain store

`src/stores/chain.js` is the heart of the demo (about 1,000 lines). It exposes two pieces of state:

- `s`: the ledger state, recreated at genesis on every start. Events, offers, blocks, validators, node status, the Paladin private-state tables, and an activity log.
- `rt`: runtime state of the live network: packets in flight, node heads, trips, autopilot and chaos settings. Never persisted.

### Parties and keys

`ACTORS` is the participant registry: every party has a role, a position and a deterministic secp256k1 key derived from its id (`keyFromSeed`). Region is a field on the actor (`region: 'riau'`; the default is North Sulawesi). Helpers: `regionOfActor`, `nodeOfActor`, `MILL_LAB` (each mill has its own lab), `CARRIERS_OF` (carriers per warehouse), `NEXT_STEP` (custody chain after harvest).

### Records (events)

| Type | Meaning | Signed by |
|---|---|---|
| `PLOT` | A plot is registered | the cooperative |
| `HARVEST` | A harvest is recorded | the farmer |
| `HANDOVER` | Custody moves (Collect, Process, Store, Ship, Export) | the sender, then the receiver (dual signature) |
| `ATTEST` | A lab result | the lab |
| `INSPECT` | A tree inspection | the extension officer |
| `ISSUE` | A recorded problem | the party concerned, or the vehicle gateway |
| `TELEMETRY` | A batch of vehicle readings (Merkle root of the readings) | the vehicle gateway |

Each event has an id (hash of its body), a data hash, and a `prev` link to the lot's previous event. Status moves: `PHONE` → `HUB` → `MEMPOOL` → `ANCHORED` (or `REJECTED`).

### Transport of records

1. A phone signs a record and queues it (`PHONE`).
2. The phone syncs to its nearest node over a short link (`HUB`). Each party has a home node (`HOME` / `ROLE_NODE`).
3. Nodes batch records (`BATCH_MS`, 7 s) and a relay node submits a relay-signed transaction over the node's backhaul link (cellular, LEO satellite, IoT satellite, fibre). Link latency and cost are modelled in `LINKS` / `LATENCY`.
4. The main nodes validate the transaction (signature, role rules, ownership, parent record) and put it in the mempool (`MEMPOOL`).
5. Every `BLOCK_MS` (10 s) a proposer builds a block, the validators seal it, and the block root is a Merkle root over its events (`ANCHORED`).
6. Quorum is `ceil(2n/3)` of the validators; with fewer live validators the chain stops until enough return.

### Verification

`verifyLot(lotId)` re-checks every record of a lot on the device: event hash, data hash, both signatures, custody continuity, on-chain data hash, Merkle proof, and block seal. The result is `VERIFIED`, `PENDING` or `ALERT`. This is what the passport, the Pindai app and the verifier page show.

### Autopilot and chaos

From the first tick the autopilot spawns lots in all regions and moves them along the chain (`autopilotTick`, `advance`). The chaos engine injects pests, moisture and temperature issues, forged records (rejected at the nearest node), tampered data, and node or validator faults. Each tamper registers a "heal" so the network recovers visibly.

### Privacy (Paladin)

Three domains are modelled: **Pente** (private contract terms between mill and buyer), **Noto** (a notarised ownership token) and **Zeto** (a private payment to the farmer). Only a marker and commitment go on the public chain. `partiesOf(lotId)` derives the mill, lab and buyer from the lot's region.

## Transport: IoT gateway and driver phone

Each carrier has a vehicle gateway actor (`GW-xx`) with its own key. During a trip (`startTrip`, `tripTick`) the gateway produces a signed reading every second: position along the region's route (`src/lib/geo.js`), temperature, humidity, shock, battery, and the data path used (`via`).

- Coverage gaps are modelled (`COVERAGE`). In a gap readings are held on the device.
- If the driver's phone relays (`setRelay`), readings go through the phone (`via: 'phone'`) and delivery continues.
- `setHeat` simulates a cooling failure. Rules in `src/lib/gateway.js` raise alerts; an alert can become a signed `ISSUE` through `reportIssue(lotId, { code, sev, who: 'GW' })`.
- The device signs what it measures; the driver signs what the driver does.

## Phone apps

```
src/lib/apps.js           app definitions (id, colour, roles), personas, per-phone sessions
src/lib/deviceApp.js      shared logic: sign-in, PIN, network pill, inbox, outbox, snack bar
src/components/phone/
  PhoneFrame.vue          one phone: status bar, home screen, open app, home bar
  AppFrame.vue            body of every app: lock, persona sign-in, header, banners, tabs, scanner, coach
  PersonaLogin.vue, Coach.vue, JourneySteps.vue, InboxPane.vue, OutboxPane.vue, MePane.vue
  apps/                   StakeholderApp (Tani, Pengumpul), MutuApp, AngkutApp, PelabuhanApp, PindaiApp
src/views/PhoneShell.vue  the page: one or two phones, missions panel
```

A sign-in is stored per phone and app (`mpc-demo-me-<phone>-<app>`), so two phones can run independently. Apps use the mock REST layer for writes (register a plot, record a harvest), the store directly for the rest.

## Organisation consoles and node apps

- `src/views/OrgShell.vue` wraps one page per organisation in `src/views/org/` with the organisation's colour and name.
- `src/views/NodeApp.vue` shows one device app (`src/views/node/`) in a device frame, with a region and device picker.
- Both live inside `ConsoleLayout.vue`, which handles the side menu, role filtering, search, notifications and the skeleton loader.

## Website sign-in and roles

`src/lib/auth.js` holds ten demo accounts and a hashed demo password. The router guard in `src/main.js` protects everything under the console layout. Roles map to menu entries in `ConsoleLayout.vue`; organisation roles also inherit the pages of the closest general role (`ALIAS`). The session slides a 30-minute inactivity timeout. **This is for demonstration only and protects nothing.**

## Data requests

`src/lib/dataStores.js` builds a snapshot of the ledger (`events`, `lots`, `telemetry`, `actors`) and exposes three sources:

| Source | Engine | Notes |
|---|---|---|
| Chain | direct | every row re-verified; also a `blocks` collection |
| SQL | SQLite via `sql.js` (WASM, loaded on first use) | one `SELECT` only; the database is opened `query_only` |
| MongoDB-style | `mingo` | filter objects or aggregation pipelines, parsed with `JSON.parse` (no `eval`) |

`checkCopy` hashes each copy's `data` and compares it with the hash anchored on chain. The tamper button edits only the copy. Requests need approval (admin, Bappenas, government) and are kept in `localStorage`.

## Maps

`src/lib/geo.js` holds node positions, region routes, great-circle distance, and a deterministic simulated vegetation index (`ndviGrid`). `LotMap.vue` draws a lot's planned path, the path travelled, and the current position; `lotpath.js` builds a lot's whole path and its progress from custody events and telemetry. The plant-health layer is simulated.

## Mock REST layer

`src/lib/api.js` routes `/api/...` calls to the store with random latency and an optional 503 (`apiFlaky`). It runs in-page, so calls do not appear in the browser's network tab. Calls are logged for the API explorer and the presenter panel.

## Text and languages

Every string is in Indonesian and English. `src/lib/i18n.js` merges `i18n-extra.js`, `i18n-ui.js`, `i18n-v2.js` and `i18n-v3.js` into one dictionary; `t(key, params)` falls back to English, then to the key itself. Log entries store a key and parameters so they re-translate when the language changes.

## What is real and what is simulated

| Real | Simulated |
|---|---|
| secp256k1 signatures and dual-signature handovers | The Besu/QBFT network, node tiers, link costs and outages |
| SHA-256 data hashes, Merkle roots and proofs | The databases (in-browser mirrors, not servers) |
| Validator block seals and quorum rules | Paladin privacy groups (the commitments and endorsements are real hashes and signatures; there is no zero-knowledge proof system) |
| Offline verification on the device | Bluetooth pairing, vehicle sensors, the AI pest detection |
| Role rules enforced when a record is submitted | Plant-health (NDVI-like) overlay, sustainability score |
| Camera, GPS, photo hashing (where the browser supports them) | Website sign-in, the mock REST layer |

## Storage and state

Only small preferences and device sign-ins are stored in `localStorage` (see [REFERENCE.md](REFERENCE.md#browser-storage-keys)). The ledger is rebuilt at genesis on every start. A version number in `src/lib/boot.js` clears stale saved state after an update.
