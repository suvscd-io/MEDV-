# MEDV real app and demo link: design

Date: 21 December 2026. Owner's request (after testing version 6): remove the example position and every fake data,
directions from the real position in real time, a premium experience "ready for the Play Store". Owner's choice
when asked how to handle the machines (none exists yet): "Real app + demo link".

## Intent

The app at the main address (the one installed and later put on the Play Store) shows only true things.
Everything that cannot be true yet (example machines, stock, payment, the pharmacist call, the demo sign-in,
the example position) lives only in a separate demo address, `/demo/`, for the Hult Prize jury and the videos.

## Goals

- Main app: the real position only, on every screen size (a phone turned sideways, a tablet, a computer).
  No example point, no simulated walk. Directions start from the real GPS and follow it live (re-route, arrival).
- Main app: no "Exemple", "démo", "simulation" or invented data on any screen.
- Main app: useful today without machines: walking directions to the real pharmacies near you, symptom search,
  medicines with official prices and simple leaflets, the pharmacist questions, Night help, Dose guard, health profile.
- Machines appear in the main app only when a real installed machine is added to one file (`js/machines.js`).
  Until then the app says honestly that the first MEDV machines are coming.
- Demo address: the full version 6 app (example machines, buying, pass, lift machine, presentation journeys), labelled.
- Play Store preparation that does not need money or an account: public privacy page, manifest checks, a guide.

## Non-goals and anti-goals

- No real payment, SMS or pharmacist video service (they need contracts, servers and money: owner's decision later).
- Never show an invented machine, stock, pharmacy on duty or position in the main app. Never claim a real pharmacy
  is a partner or open (their hours are not known).
- The demo must never be mistaken for the main app: own address, own saved data, its examples stay labelled.

## Approaches considered

1. Real app + demo link (chosen by the owner): one code base, a mode decided by the address. Main app real,
   `/demo/` keeps the buying demo.
2. Real app only: delete the examples. Rejected by the owner: no buying demo for the videos until machines exist.
3. Keep examples with one notice: honest but not publishable. Rejected by the owner.

## Design (owner's choice, details are my calls)

Mode
- `js/mode.js`: `DEMO` is true on the `/demo/` page (the page sets `window.MEDV_DEMO = 1`). `demo/index.html` is
  generated from `index.html` by `tools/build_sw.py` (same files through `<base href="../">`), so it never drifts.
- Saved data: `medv4` for the main app, `medv4-demo` for the demo. The demo is not installable (no manifest link).

Position (main app)
- No example point at all: `M.known()` is false until the real GPS answers. `presenting()` keeps only the desktop
  layout. The flat sketch map uses no position. The "back to the example" button is gone.
- Directions always live: wait for a precise fix (already `waitGood`), follow, re-route, arrive. No simulation.
- Demo only: the computer presentation keeps the example street, labelled (the example machines are in Casablanca
  and a jury may watch elsewhere).

Machines (main app)
- `js/machines.js` exports the real machines (empty today) in the same shape as the example places, with the
  partner pharmacy, address, opening (24 h), what it sells, card and cash. `js/mapdata.js` keeps the example
  machines for the demo only.
- No machine: the map has no "Machines" filter; Home and Discover say the first machines are coming.

Main app screens
- Home (position known): the map shows you and the real pharmacies around; title "Pharmacies near you"; the
  nearest pharmacy with its walking time and Directions (live walk to it), hours "not checked"; a card
  "MEDV is coming" (first machines in partner pharmacies of Casablanca, they will appear here); symptoms;
  medicines; Dose guard row; Night help.
- Discover (position unknown): presents MEDV honestly (coming soon, what works today), asks for the position,
  lists the towns of the region with their real pharmacies.
- Pharmacy sheet: Directions (live walk computed on the phone, same as machines) and Google Maps.
- Product: official price, leaflet, "ask a pharmacist first if", health note; the button checks the pharmacist
  questions; the result says whether it suits you and where to find it (a machine that sells it when there is
  one, else "in a pharmacy" with the nearest ones). No checkout, no stock, no pass.
- Third tab "Doses" (Dose guard hub: each medicine with dose rules, per person) in place of "My boxes".
- Profile: on this phone, no account and no sign-in code; name, health, family, settings (language, theme,
  sound, vibration), download, delete, install, FAQ, privacy, credits, about, a link to the demo. No scenario
  switch, no "reset the demo". Day and night copy follows the real clock.
- Computer: phone frame and a short panel (promise, install QR, link to the demo); journeys only in the demo.

Play Store preparation
- `privacy.html`: public privacy page in French, English and Arabic (position and health stay on the phone).
- Manifest complete for a Trusted Web Activity; `docs/play-store.md`: the steps only the owner can do
  (developer account, Bubblewrap build, `assetlinks.json` at the domain root).

## Checks

- New `tools/test/real.mjs`: no example or demo word on any main-app screen (French, English, Arabic), no position
  before the GPS at 390 x 844, 915 x 412 (phone sideways) and 1440 x 900, live directions to a pharmacy follow
  the fake GPS and arrive, Home with no machine, a real machine added in a test appears, no sign-in, Doses tab.
- Every existing test runs against `/demo/` and stays green.

## Left to the builder

Exact copy, layout and motion of the new Home, Discover and Doses screens, in the existing design language.

## Owner's change (21 December 2026, during the build): Home without the map

Owner: "for a new user, you shouldn't show him first the map ... explain to him, show him the product, show him the current
open machine and the current available machine and the closed machines ... after he sees the app and wants to go to the
machine, after that you can show him the map."

- Real app: one Home for everyone, with or without the position, and no map on it. From the top: what MEDV does (title,
  one line, a search field), the MEDV machines with their state, symptoms, simple medicines, how it works in three steps,
  the nearest pharmacy (with the position: its walk and Directions; without: a button that asks for the position), Night help.
- Machine state comes only from `js/machines.js`: `hours` ('24h' or 'HH:MM-HH:MM', may cross midnight) gives "open now"
  or "closed, opens at"; `service: false` gives "out of service". With no machine: the card "MEDV machines are coming".
- The map shows only when the person asks for it: Directions, a machine's page, or the Map tab.
- The demo keeps its map Home (the presentation journeys are built on it). My call; to be offered to the owner.
