# Merah Putih Chain: from the coconut farm to the port

**A working demo that shows how coconut products (copra) can be followed from a farmer's plot all the way to the export port, and trusted by everyone along the way.**

Built as a demonstration for Bappenas. It is a **demo with pretend data**: nothing here is a real farmer, a real shipment or a real payment.

---

## Why this exists

Today, when a buyer receives a shipment of copra, it is hard to answer simple questions:

- **Where did it come from?** Which farm, which village?
- **Was it handled properly?** Was it tested? Kept dry and cool during transport?
- **Can I believe the paperwork?** Papers can be lost, copied or changed.
- **Did the farmer get a fair share?**

Merah Putih Chain gives every person along the way a simple app. Each step is recorded and **signed**, so the record cannot be quietly changed later. Anyone, even a buyer overseas, can check the story of a shipment by scanning one QR code.

## How it works, in five simple steps

1. **Everyone signs what they do.** When a farmer records a harvest, the phone adds a digital signature, like a signature on paper that cannot be copied.
2. **Goods are handed over with two signatures.** The sender signs to hand the goods over; the receiver signs to accept them. Both are on the record.
3. **It works without internet.** Villages often have no signal. Phones save the records and send them later, when a signal returns.
4. **Records become permanent.** The records are collected and sealed together by several independent organisations (the validators). Once sealed, they cannot be changed in secret.
5. **Anyone can check.** Scanning the QR code on a package shows where it came from, who handled it, how it was tested, and whether the records still check out.

## Try it in 10 minutes

Open the demo in a web browser (ask your team for the web address). The system starts running by itself as soon as the page opens: pretend farmers harvest, trucks and barges move, and problems appear on their own.

| Step | What to do | What you will see |
|---|---|---|
| 1 | On the first page, press **Guided tour** | A short walk through the main screens, with explanations |
| 2 | Open the **Field app** card, then tap the **Tani** app | The farmer's app. Sign in as a person, PIN **1234** |
| 3 | Follow the card called **Next step** | The app tells you exactly what to do next |
| 4 | Tick **Two phones** at the top | Two phones side by side, to see a handover from both ends |
| 5 | Open the **Pindai** app and press **Simulate scan** | What a buyer sees: origin, test result, a map of the journey |
| 6 | Go back to the first page and open the **Node console** card (the office view) | Sign in as `bappenas` with password `demo123` |
| 7 | Open **Live network** | The records flowing from phones to villages to the validators, in real time |

Tip: the **Demo missions** button (top of the phone page) gives you a checklist to follow. It only ticks when you do the step yourself.

## Who uses what

Each person has an app made for their job.

| App | Who it is for | What they do |
|---|---|---|
| **Tani** | Farmers and cooperatives | Register a plot, record the harvest, hand it over |
| **Pengumpul** | Collectors, mills, warehouses | Receive goods, check them, pass them on |
| **Mutu** | Extension officers and labs | Inspect trees, test samples, sign the results |
| **Angkut** | Drivers and barge captains | Check the load, run the trip, report incidents |
| **Pelabuhan** | Port and customs officers | Receive goods for export, check the seal and papers |
| **Pindai** | Buyers and the public (no account) | Scan the QR code and see the whole story |

Organisations have their own **office view** (the "console"):

| Organisation | What they see |
|---|---|
| **Village node** | The phones in their village and the records waiting to be sent |
| **Laboratory** | Samples to test, results, quality figures |
| **Validators** | The organisations that seal records together, and the vote to add a new one |
| **Cartenz Technology** | The health of the whole network, the list of participants, software releases |
| **Government** (Bappenas and ministry) | Whether the goods meet the rules, problems that need attention, approval of data requests |
| **State-owned enterprise** | Buying goods, private contract terms, paying farmers |

### Demo accounts for the office view

The password for every account is **demo123**.

| Username | Who it represents |
|---|---|
| `admin` | The demo administrator, can see everything |
| `bappenas` | A Bappenas officer |
| `gov` | A government officer |
| `auditor` | An auditor |
| `operator` | A network operator |
| `cartenz` | A Cartenz Technology operator |
| `soe` | A state-owned enterprise manager |
| `village` | A village node operator |
| `lab` | A laboratory manager |
| `buyer` | A buyer |

The buyer scanner (**Pindai**) and the **lot passport** (the page a QR code opens) need no sign-in.

## Two regions

The demo follows two coconut regions at the same time:

- **North Sulawesi**: from the villages around Tomohon and Talaud to the Bitung port, by road.
- **Riau (Indragiri Hilir)**: from Tanah Merah to the Kuala Enok port, by river barge.

The places and routes are illustrative, not surveyed.

## The vehicle's "black box"

Trucks and barges carry a small **IoT device** (a sensor box). It measures temperature, humidity, shocks, battery and GPS, and signs each reading itself. The driver's phone pairs with it. If the box loses its mobile signal, the **driver's phone can pass its data along**, so nothing is lost. If the cooling fails and the cargo gets too hot, the box raises an alarm that can be recorded permanently.

## Asking for data

Officials can ask for data (**Data requests**). The request needs approval from Bappenas or an administrator. Data can come from the permanent record directly, or from ordinary databases kept for fast searching. The system always checks that a database copy still matches the permanent record. If someone secretly edits the copy, the check catches it. You can try this yourself with the button "Alter the database copy".

## What is real and what is pretend

| Real in this demo | Pretend in this demo |
|---|---|
| Digital signatures, and two-signature handovers | All the people, farms, lots, weights and prices |
| The "seal" that makes records permanent and checkable | The network itself (it runs inside your browser) |
| Checks done on your own device, even offline | Signal strength, connection costs and outages |
| The checks that catch edited or forged records | Bluetooth pairing and the vehicle sensors |
| | The "AI" that spots tree pests in photos |
| | The plant-health colours on the satellite map |
| | Website sign-in (it is for show only, not secure) |

## Words explained

- **Blockchain / the chain**: a shared record book that many organisations keep together. New pages are added; old pages cannot be changed in secret.
- **Signature**: proof that a record really came from a specific person, and was not altered afterwards.
- **Hash**: a short fingerprint of some data. If the data changes even slightly, the fingerprint changes.
- **Node**: a computer that keeps a copy of the records. Villages, labs and partners each run one.
- **Validator**: an organisation that helps seal new records. Two out of three must agree before records are sealed.
- **Lot**: one batch of copra followed from the plot to the port.
- **Passport**: the page that shows a lot's whole story. A QR code opens it.
- **Offline**: with no internet. The apps keep working and send records later.
- **IoT gateway**: the sensor box on a vehicle.

## Common questions

**Is this real data?** No. Everything is simulated, for demonstration only.

**Do I need to install anything?** No. It runs in a web browser. On a phone you can also "add it to the home screen" like an app.

**The map is empty or grey.** The street and satellite pictures need internet. The points and routes still show without them.

**I got lost, or something looks odd. How do I start over?** Add `?reset=1` to the end of the web address, or use the Reset button on the Overview page. Everything starts again from the beginning.

**Can I use it in Bahasa Indonesia?** Yes. Indonesian is the default. Use the **EN / ID** switch at the top to change language.

**Can I use my own photos?** Yes. The photo tools use your camera or a photo you choose. The picture stays on your device; only its fingerprint is recorded.

**Is the sign-in secure?** No, it is for demonstration only. A real system would use proper single sign-on.

## For technical colleagues

| Document | What is in it |
|---|---|
| [docs/DEMO-GUIDE.md](docs/DEMO-GUIDE.md) | A script for presenting the demo, with timing and tips |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | How the demo is built, how the simulated network works |
| [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md) | Running, building, testing, deploying, adding features |
| [docs/REFERENCE.md](docs/REFERENCE.md) | Addresses, accounts, apps, data tables, storage keys |
