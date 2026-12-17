# Reference

Lookup tables for the demo. For concepts see [ARCHITECTURE.md](ARCHITECTURE.md).

## Pages (hash routes)

Open as `http://<host>/#<route>`.

### Public (no website sign-in)

| Route | Purpose |
|---|---|
| `/` | Portal: the three app cards, guided tour, install prompt |
| `/phone` | The demo phone with all six apps |
| `/phone/<app>` | Opens one app: `tani`, `pengumpul`, `mutu`, `angkut`, `pelabuhan`, `pindai` |
| `/app` | Redirects to `/phone/tani` |
| `/v/<lot>` | Lot passport (what a QR code opens) |
| `/trip/<lot>` | Trip tracker: path, ETA, playback, events |
| `/scan` | Buyer scanner |
| `/login` | Website sign-in |

### Console (website sign-in required)

| Route | Purpose |
|---|---|
| `/overview` | Dashboard, Reset button |
| `/story`, `/value`, `/insights`, `/recommend`, `/journey` | Business pages |
| `/live` | Live network topology and packets |
| `/feed` | Device data feed |
| `/map` | Supply map with layers and regions |
| `/hub`, `/ledger`, `/data/<lot>`, `/verify/<lot>` | Node queue, blockchain, trusted data, verifier |
| `/privacy` | Paladin privacy and the who-can-see-what matrix |
| `/api` | Mock REST explorer |
| `/nodes`, `/nodes/<kind>` | Device apps: `village`, `transport`, `lab`, `warehouse`, `port` |
| `/org`, `/org/<org>` | Organisation consoles: `village`, `lab`, `validators`, `cartenz`, `government`, `soe` |
| `/data-request` | Data requests (chain, SQL, MongoDB-style) |

### Query parameters

| Parameter | Effect |
|---|---|
| `?reset=1` | Clears saved device state on load (language is kept) |
| `?presenter=1` | Opens the presenter panel |

## Website accounts

Password for all: `demo123`. Sessions end after 30 minutes without activity. Demo-grade only.

| Username | Role | Lands on | Menu |
|---|---|---|---|
| `admin` | Administrator | `/overview` | Everything; can preview other roles |
| `bappenas` | Bappenas officer | `/overview` | Business pages, live network, map, org consoles |
| `gov` | Government | `/org/government` | As Bappenas, plus approving data requests |
| `auditor` | Auditor | `/overview` | Overview, map, ledger, data, data requests, verifier |
| `operator` | Node operator | `/overview` | Network pages, node apps, API, org consoles |
| `cartenz` | Cartenz operator | `/org/cartenz` | As operator |
| `soe` | State-owned enterprise | `/org/soe` | As Bappenas |
| `village` | Village node operator | `/org/village` | As operator |
| `lab` | Laboratory | `/org/lab` | As operator |
| `buyer` | Buyer | `/overview` | Map, verifier |

## Phone apps

Demo PIN on every phone: `1234` (the fingerprint button also unlocks).

| App | Roles | Tabs | Highlights |
|---|---|---|---|
| Tani | Coop, Farmer | Today, Lots, Inbox, Outbox, Me | Register plot (GPS), harvest (photo), tools: tree scan, satellite view, plot walk |
| Pengumpul | Collector, Processor, Warehouse | Today, Lots, Inbox, Outbox, Me | Accept, check, hand over; the warehouse picks a carrier |
| Mutu | Inspector, Lab | Work, Outbox, Me | Tree scan and inspection; lab test entry and attestation |
| Angkut | Carrier | Trip, Device, Inbox, Outbox, Me | Load checklist, gateway pairing and relay, incident reports, handover to the port |
| Pelabuhan | Port | Arrivals, Inbox, Outbox, Me | Arrivals, customs reference, seal problem report |
| Pindai | none (public) | Scan, History, About | Scan, verdict, trail map |

Demo missions (panel on `/phone`): sign in, register a plot, record a harvest, create a handover, accept a handover, send to the node, scan a QR. Only the user's own actions tick them.

## Parties

Selected ids. The full registry is `ACTORS` in `src/stores/chain.js`.

| Role | North Sulawesi | Riau |
|---|---|---|
| Cooperative | `COOP-05` (Tani Maju), `COOP-11`, `COOP-08` | `COOP-21` |
| Farmer | `FARMER-77`, `-12`, `-18`, `-31`, `-35`, `-41`, `-52`, `-60`, `-66` | `FARMER-81`, `-84`, `-87` |
| Collector | `COLL-14`, `COLL-22`, `COLL-37` | `COLL-41` |
| Inspector | `INSP-04`, `INSP-09`, `INSP-12` | `INSP-15` |
| Mill | `MILL-03` | `MILL-07` |
| Lab | `LAB-02` | `LAB-05` |
| Warehouse | `WH-09` | `WH-12` |
| Carrier / gateway | `CARR-21`, `-22`, `-33` / `GW-21`, `-22`, `-33` | `CARR-41` / `GW-41` |
| Port | `PORT-01` (Bitung) | `PORT-04` (Kuala Enok) |
| Buyer | `BUYER-08` | `BUYER-12` |

## Network nodes

| Node id | Tier | Notes |
|---|---|---|
| `village`, `village2`, `village3`, `village4` | 4 | Villages. `village3` (Talaud) has satellite IoT only; `village4` is Tanah Merah, Riau |
| `transport` | 5 | Vehicle gateways |
| `lab`, `lab2` | 3 | `lab2` is an observer (no relay) |
| `partnerA`, `partnerB`, `partnerC` | 2 | Relay partners; shared by both regions |

Validators start as four organisations (Cartenz Technology, Bappenas, Ministry or agency, BUMN or private firm) and can grow to eleven by vote.

## Constants

| Name | Value | Meaning |
|---|---|---|
| `BLOCK_MS` | 10 000 | One block about every ten seconds |
| `BATCH_MS` | 7 000 | A node gathers records this long before relaying |
| `TRIP_STEPS` | 30 | Readings per trip |
| Quorum | `ceil(2n/3)` | Validators needed to seal |

## Mock REST endpoints

Called through `api(method, path, body)` in `src/lib/api.js`. Latency 70–300 ms; optional 503 when "service sometimes fails" is on.

| Method and path | Body | Result |
|---|---|---|
| `GET /api/lots` | | Lot summaries |
| `GET /api/lots/<id>` | | One lot, or 404 |
| `GET /api/lots/<id>/verify` | | `VERIFIED`, `PENDING` or `ALERT` with counts |
| `GET /api/blocks` | | Height, validators, quorum |
| `GET /api/queue` | | Counts by status |
| `POST /api/plots` | `{ coop, gps?, extra? }` | 201 with the new lot id |
| `POST /api/lots/<id>/harvest` | `{ kg, photoHash? }` | 201, or 422 if `kg` is not positive |

## Data request tables

Available as SQL tables and as MongoDB-style collections. The chain source reads `events` (and `blocks`) directly.

| Table | Columns |
|---|---|
| `events` | `event_id, lot_id, type, step, from_actor, to_actor, region, kg, lat, lng, ts, status, block, data_hash, data` |
| `lots` | `lot_id, region, coop, farmer, plot_id, area_ha, kg, owner, stage, events, anchored, issues` |
| `telemetry` | `event_id, lot_id, region, from_reading, to_reading, count, max_temp_c, avg_temp_c, last_lat, last_lng` |
| `actors` | `actor_id, role, region, lat, lng, node` |

Example queries:

```sql
SELECT region, COUNT(*) AS lots, SUM(kg) AS kg FROM lots GROUP BY region
```

```json
[{ "$match": { "status": "ANCHORED" } }, { "$group": { "_id": "$step", "n": { "$sum": 1 } } }]
```

## Browser storage keys

All keys start with `mpc-demo-`. `?reset=1` or a version change removes them (the language is kept).

| Key | Holds |
|---|---|
| `mpc-demo-ver` | App version used to drop stale state |
| `mpc-demo-lang` | `id` or `en` |
| `mpc-demo-theme`, `-hood`, `-vrole` | Theme, "under the hood" switch, previewed role |
| `mpc-demo-user`, `-lastlogin` | Website session (user and activity time) and last sign-in |
| `mpc-demo-me-<phone>-<app>` | Person signed in on a phone and app |
| `mpc-demo-coach-<phone>-<app>` | First-run guide already seen |
| `mpc-demo-scans-<phone>` | Pindai scan history |
| `mpc-demo-dreq` | Data requests |
| `mpc-demo-views` | Local page-view counts |

## Keyboard shortcuts

| Keys | Action |
|---|---|
| `Ctrl + K` or `/` | Focus the console search |
| `Ctrl + Shift + P` | Presenter panel |
| `←` `→` `Esc` | Guided tour: back, next, close |
| `Esc` | Close search results and the activity drawer |
