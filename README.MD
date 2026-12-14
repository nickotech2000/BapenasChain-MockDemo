# Merah Putih Chain in Bapenas Opportunity, Traceability.

## This is a DEMO MOCK for Bapenas Opportunity. Merah Putih Chain for Coconut tree to port


## The three apps

- `/#/app` Field app (mobile): sign in as a party, register plots, record harvest, offer a handover (sender signs), counter-sign on the receiver's phone, sync to the nearest node.
- `/#/live` Live network (in the console): the chain starts with the site. Phones -> village nodes -> relay-signed transactions -> main nodes validate -> QBFT block every ~2 s. Includes a real-time vehicle trip with signed telemetry.
- `/#/overview` Node console: journey, sync queue, blockchain, trusted data, technical verifier.
- `/#/v/<lot>` Public lot passport: what a buyer or auditor sees after scanning the QR code.

Suggested demo: Field app as COOP-05 (register plot) -> FARMER-77 (harvest, hand over) -> COLL-14 (accept in Receive) -> Outbox sync -> Node console (set backhaul, send batch) -> open the passport.

## Simple tour (for business audiences)

1. `/#/story` Short story: six plain-language steps, then "try to fake the data".
2. `/#/value` Why it is worth running: before/after, an editable value calculator, and who runs what.
3. `/#/live` Live network: 13 nodes plus phones, three villages at once, outages and catch-up.
4. `/#/privacy` Paladin: Pente, Noto and Zeto, with a who-can-see-what matrix.
5. `/#/recommend` Observations from the running network and 10 recommendations for the pilot.

## Run locally

```
yarn install
yarn dev        # http://localhost:5173
yarn build      # outputs dist/
```

## Deploy to Netlify

Push to GitHub and import the repo in Netlify (settings come from `netlify.toml`; Netlify detects yarn from `yarn.lock`), or run `npx netlify deploy --prod --dir=dist` after `yarn build`.

## What is real and what is simulated

- Real: secp256k1 signatures, dual-signature handovers, SHA-256 data hashes, Merkle roots and proofs, validator block seals, offline verification.
- Simulated: the Besu/QBFT network, node tiers, links and their costs, databases, Paladin (Pente) privacy groups.
- Demo state is stored in the browser (localStorage). Use Reset on the Overview page to start over.

## Autopilot

The supply chain runs by itself from the moment the page opens: farmers harvest, officers inspect palms, and lots move through collector, mill, lab, warehouse, one of three carriers (with live telemetry) and the port. Random problems (pests, moisture, broken seals, temperature), forged records, tampered data and node/validator faults appear on their own, and the network records or heals them. Watch the "Device data" page. Every start begins again at genesis. All numbers and events are simulated.
