# Demo guide

A script for presenting Merah Putih Chain to a business audience. Nothing here needs technical knowledge.

## Before you start

- Open the demo in a modern browser (Chrome or Edge). A laptop screen works best.
- Check you have internet if you want street and satellite maps. Without it, points and routes still show.
- Start from a clean state: add `?reset=1` to the web address once, then reload.
- Pick the language with the **EN / ID** switch at the top.
- Press **Ctrl + Shift + P** (or the 🎤 button, bottom right) to open the **presenter panel**. It stays out of the way until you need it.

## Short version: 10 minutes

| Minute | What to say | What to do |
|---|---|---|
| 0–1 | "This follows coconut from the farm to the port, and every step is signed so it cannot be quietly changed." | Open the first page. Press **Guided tour** and skip through the first two steps |
| 1–3 | "A farmer registers a plot and records a harvest on a phone." | Open the **Field app** card, then **Tani**. Sign in as the cooperative (Tani Maju), PIN 1234. Follow **Next step** |
| 3–5 | "To hand goods over, the sender signs, then the receiver signs back." | Tick **Two phones**. On phone B open **Pengumpul**. Hand the lot over on A, accept it on B |
| 5–6 | "No signal? No problem. Records wait on the phone and go later." | On phone A press the green **Online** label to go offline, then back online. Open **Outbox** and sync |
| 6–7 | "A buyer scans the QR code and sees the whole story." | Open **Pindai**, press **Simulate scan**. Point out the verdict and the map |
| 7–9 | "Behind the scenes, many organisations seal the records together." | Open the **Node console** card and sign in (`bappenas` / `demo123`). Open **Live network** |
| 9–10 | "Try to fake a record and see what happens." | Open the **Story** page, use "try to fake the data" |

## Longer version: 25 minutes

Add these to the short version:

1. **The vehicle's sensor box (4 min).** Sign in as `operator`. Open **Node apps**, then **Transport node**. Show the sensors, the data path and the rules. Press the **Cooling failure** switch while a trip is running, then **Record on chain** when the alarm appears.
2. **Driver's phone (3 min).** On the phone open **Angkut**, sign in as the barge or truck. In the **Device** tab pair the device and switch on "Forward its data through this phone". Explain: when the sensor box loses signal, the driver's phone keeps the data flowing.
3. **Following a trip (3 min).** Open **Track trip** from the side menu. Press **Play**. Show the route, the estimated arrival and the events along the way.
4. **Organisations (5 min).** Sign in as `gov`, then as `soe`, then as `cartenz`. Each lands on its own page. Show how the same chain looks different to each organisation, and that prices and payments are private to the parties involved.
5. **Data requests (4 min).** Sign in as `admin`. Open **Data requests**. Submit a request, approve it, run it. Then press **Alter the database copy** and show that the check catches the edit.
6. **Value and recommendations (2 min).** Open **Value for you** and **Recommendations**.

## If you want to show something going wrong

The presenter panel has switches for this:

| Switch | What it shows |
|---|---|
| Cut / restore network | Phones keep working offline; nodes catch up later |
| Alter one record | A forged record is detected and flagged |
| Stop validator 2 | The chain keeps running while enough validators are up (two out of three) |
| Service sometimes fails | Apps handle a busy service and ask you to try again |
| Autopilot, Random faults | Turn the self-running pretend activity off or on |

## Handy facts to say

- The demo has **two regions**: North Sulawesi (by road to Bitung) and Riau (by river barge to Kuala Enok).
- A new group of records is sealed about **every ten seconds**.
- The **plant-health colours** and the **tree pest detection** are simulated.
- The **website sign-in** is for show. A real system would use proper single sign-on.
- Everything runs inside the browser, so it can be shown without a network connection (except map pictures).

## If something looks wrong

| Problem | What to do |
|---|---|
| A screen looks stuck or odd | Add `?reset=1` to the address and reload |
| Map shows grey squares | No internet. Points and routes still work |
| You are signed out of the office view | Sessions end after 30 minutes without activity. Sign in again |
| A phone asks for a PIN | The demo PIN is `1234`. The fingerprint button also unlocks |
| Nothing happens on a handover | The sender must make the offer first; the receiver then accepts it in the **Inbox** |
