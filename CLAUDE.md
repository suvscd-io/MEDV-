# MEDV app and demo: guide for whoever changes the code

Read this file and README.md before changing anything.

## What this is

The MEDV customer app. MEDV puts a medicine vending machine inside partner pharmacies in the Casablanca-Settat region, so simple
non-prescription medicines can still be bought at night when the pharmacy is closed. The pharmacy owns the stock
and the sale; MEDV rents the machine and the app.

One code, two addresses (`DEMO` in `js/mode.js`, set by `window.MEDV_DEMO` in `demo/index.html`):
- `/` is the **real app**: installable, for the Play Store (`docs/play-store.md`). Only real things: no example position, machine,
  stock, sale, account or "demo" word. Machines come only from `js/machines.js` (empty until the first is installed, `docs/machines.md`).
- `/demo/` is the **buying demo** for the Hult Prize videos and jury: example machines, payment, code, lift, journeys on a computer.
  No real payment, no real machine, no partner pharmacy, no real sale. Not installable; saves under its own key (`medv4-demo`).

- Installable web app (PWA), Android first. Hosted with GitHub Pages from this repository, branch `main`, folder `/` (root).
  Live link once Pages is switched on: https://suvscd-io.github.io/MEDV-/
- No build step and no framework: plain ES modules, HTML and CSS. Libraries are vendored in `vendor/`.

## Run and check

```bash
python3 -m http.server 8000          # from the repository root, then open http://localhost:8000/
python3 tools/build_sw.py            # after EVERY change: rewrites sw.js (offline file list + version) and demo/index.html. Commit both.
npm i --no-save puppeteer-core       # once, for the tests (needs Google Chrome; set CHROME=/path/to/chrome if not found)
node tools/test/real.mjs http://localhost:8000/ test-shots/ [section]   # the REAL app: mode, position, machines, walk-pharmacy, home, product, doses, words, store, profile
# The tests below are for the demo: give them the /demo/ address
node tools/test/journey.mjs http://localhost:8000/demo/ test-shots/   # full journey FR, dark, Arabic: 30 screenshots, exit 1 on errors
node tools/test/desktop.mjs http://localhost:8000/demo/ test-shots/   # desktop panel and phone frame
node tools/test/offline.mjs http://localhost:8000/demo/ test-shots/   # service worker and offline map
node tools/test/fallback.mjs http://localhost:8000/demo/ test-shots/  # WebGL switched off: the flat street sketch must show
node tools/test/phones.mjs http://localhost:8000/demo/ test-shots/    # 360x780 and 412x915, FR and AR, notch and gesture bar: 44 px targets, cut text, overflow
node tools/test/back.mjs http://localhost:8000/demo/             # Android back button: closes one thing at a time, leaves only from home
node tools/test/launch.mjs http://localhost:8000/demo/ test-shots/   # launch animation: exact frames, goes away by itself, tap skips, reduced motion
node tools/test/i18n-check.mjs                                   # texts in 3 languages, banned words, emojis
node tools/test/units.mjs                                        # search and health rules (no browser)
node tools/test/v6.mjs http://localhost:8000/demo/ test-shots/ [section]   # version 6: position, Discover, machine page, code, voice, profile, health...
node tools/test/feel.mjs http://localhost:8000/demo/ test-shots/ [360|393|412] [fr|ar] [light|dark]   # every screen scrolled to its end by touch: tab bar clearance, bars, width, smoothness
```
The browser tests fake the GPS (`page.setGeolocation` in `tools/test/_browser.mjs`): the test point in Maârif by default, or `gps: false` for no permission.
The fake GPS is allowed for `http://localhost:8000`; on another port set `ORIGIN`, for example `ORIGIN=http://localhost:8001 node tools/test/real.mjs http://localhost:8001/`.
`real.mjs words` visits every real-app screen in three languages: no example, demo or simulation word, no lowercase "medv", no Latin comma in Arabic,
and nothing that talks as if a machine were installed while `js/machines.js` is empty.

Useful links for checks: `?map=sketch` forces the flat fallback map, `?lite=1` forces the light map for slow phones, `?lite=0` turns it off,
`?launch=1` plays the launch animation in automated tests (it is skipped there otherwise), `?launch=0` turns it off.
Install pictures of the real app (`screens/1-home`, `2-search`, `3-product`, `4-walk`): `node tools/install_shots.mjs http://localhost:8000/`, then `python3 tools/build_sw.py`.
The Doses shortcut icon: `node tools/shortcut_icon.mjs`.

Look at the screenshots yourself after visual changes (open the PNG files). Do not add `test-shots/` to git.
Under 900 px wide the app fills the screen like a phone; from 900 px a phone frame shows with a panel beside it (the journeys are in the demo's panel).

## The machine (version 5)

The team works with a vending machine with a lift, not a cabinet of doors (no "door" anywhere in the app).
Glass front, 6 shelves of 5 spiral lanes (`LANES` in `js/kit.js`). Each lane holds many boxes of the same product,
so many people can buy the same medicine one after another. A lift brings one box down to the lit tray at the bottom.
Beside the glass: a screen, a QR reader, a contactless card reader, a slot for notes and coins, a slot that prints the leaflet.
The app shows the boxes left in each machine (`stockOf` in `js/screens.js`: example stock minus boxes held or taken).
Three ways to pay: in the app (then a QR code and a 6-digit PIN), by card at the machine, or in cash at the machine
(the box is held 30 minutes). Three ways to get the leaflet: always in the app, by email (opens the person's own email
app, MEDV sends nothing), or printed by the machine. All of it is a demo and says so.

## Three helpers (version 5)

- Night help (`SCR.help`, the "Aide" button on Home, and Profile): the emergency numbers 141, 15 and the poison centre
  0801 000 180 (sources in `docs/medicines.md`, to be checked by the team), the street you are near and your coordinates
  (from the position on the phone, `streetAt` in `js/map.js`), where the real list of pharmacies on duty is posted (the app never
  invents one), the signs that need a doctor.
- Dose guard (`SCR.dose`, from the done screen, Home and My boxes): log each dose; a ring shows when the next dose is possible
  and the 24-hour maximum, only from the official dose rules (`DOSE` in `js/leaflets.js`). Paracetamol asks for whom (by weight,
  as the leaflet does; "Pour qui ?" offers me and the family, picks the band from their weight, and keeps one log per person;
  under 27 kg it gives no dose). Too early or over the maximum: a warning, then the poison centre and 141. "Remind me" adds the time to the
  phone's own calendar (Google Calendar on Android, a calendar file elsewhere); the event text names no medicine.
  While the app is open it also says when the next dose is possible (`tick` in `js/app.js`).
- Hold my box: every box chosen is kept 30 minutes in its lane. A ring and the minutes left show on Home, My boxes, the pass and
  during the walk; the app warns 5 minutes before and when the box goes back. Others see that box as taken (`stockOf`).

## Version 6 (21 December 2026)

- Position (`js/map.js`): on a phone, only the real position. Before it is known, `M.known()` is false, distances are null and Home is
  Discover (`js/discover.js`: the service, the machines by town, no distance). `presenting()` (900 px and wider) keeps the example
  point for filming, labelled "Position d'exemple (présentation)". A fix less precise than `GOOD_ACC` (60 m) says so, and the route
  waits up to `FIX_WAIT` for a better one. Outside the region: straight-line distances and Google Maps.
- Machine page (`js/machpage.js`, `SCR.mach`): what the machine sells by need, prices, boxes left ("Plus que n" at 4 and less), card or
  cash, the way there. Full-screen code at the machine (`js/codeview.js`, `SCR.code`): QR and PIN, screen kept awake, tap for the QR alone.
- Search (`js/find.js`): product names, brand names of the same substance and dose, symptom words in French, English, Arabic and Darija,
  pain words while typing ("mal", "douleur", وجع). Voice search (`js/voice.js`): the phone's speech service, explained before the first use.
- Profile (`js/profile.js`): account with a demo sign-in (the code is shown on screen, no SMS), health information, family, settings,
  export and delete. Health rules (`js/health.js`): `flags(k, health)` only from `P[k].ask`; `flowQs` puts "Pour qui ?" first when the
  profile matches; "Moi" then goes to the pharmacist (or to the stop a profile answer would give); a pregnancy pre-marks "Oui", still to tap.
- Desktop presentation: 18 journeys in two columns, among them first opening (Discover, then "allow" takes the example point),
  a machine's page, voice search (the text a voice search writes, labelled as an example), an allergy in the profile, the big code, profile.

## The real app (version 7, 21 December 2026)

- Home (`js/homereal.js`, `homeReal`): no map. The promise, a search button, the machines with their state (`machState`: open, closed with
  the opening time, out of service with `service: false`; or "Les machines MEDV arrivent" while none), symptoms, medicines, how it works,
  the nearest pharmacy (walk or straight line, or "use my position"), night help. The map opens from a machine, a pharmacy or the Map tab.
- Position: none until the person allows it; the real one only (`example()` in `js/map.js` is true only in the demo on a computer).
  Directions go to a machine or a real pharmacy (`M.dest`) and the walk is always live (`startNav` never simulates outside the demo).
- A medicine (`SCR.product`, `resReal` in `js/screens.js`): questions, then where to find it (`whereReal`: machines that sell it, else the
  nearest pharmacies); no stock, no checkout. The demo-only screens (pass, code, orders, sign-in, Discover, call, machine, door, done) lead Home.
- Doses tab (`SCR.doses`), profile without account (`js/profile.js`), FAQ, privacy and about speak about the real app; `privacy.html` is the
  public policy. `night()` follows the clock (20:00 to 8:00) in the real app and the scenario switch in the demo.
- On a computer the panel (`renderIntro`) shows the promise, the install code and a link to `/demo/`; the journeys are in the demo only.

## Rules that must not be broken

Design
- Font Readex Pro (self-hosted in `fonts/`). Colours: ink `#0E1133`, red `#FF4658`, pink `#FFA6AC`; on dark backgrounds use `#FF5566` and `#FFB9BE`. Light theme by default, dark theme available.
- Red is the brand accent, never a warning or error colour (and never for end or cancel buttons: those are ink or quiet).
- Logo: only the existing MEDV logo (`logo()` in `js/kit.js`). Never redraw, recolour or replace it.
- The bar is a premium, "studio-made" app that does not look like a template or like AI made it: type first, big clear titles, ink primary buttons, few grey cards, real photos, spring motion and page transitions. Respect `prefers-reduced-motion`.
- No emojis. No "revolutionary", "seamless", "AI-powered", no exclamation marks, no middle dots between words, no small-capital labels.

Languages
- French is the default. English and Arabic (right to left) are complete. Every visible text goes through `t('key')`,
  with all three languages in `js/i18n.js` or `js/text.js`. Check Arabic layout after every UI change.

Honesty (very important for the competition)
- Never invent pharmacists, partner pharmacies, addresses, tests, quotes, numbers of users or results.
- Real pharmacies come from open data and are shown only as pharmacies, never as MEDV partners. Their hours are not checked.
- The real app shows no example of anything. A machine appears there only from `js/machines.js`, once it is installed and works.
- The demo's MEDV machines are examples: always labelled "Exemple", placed on real streets but never on a real pharmacy (at least 110 m away; the newer ones at least 150 m from any place named as a pharmacy or parapharmacy). No pharmacy on duty is invented.
- The person's real position is used only on the phone (nearest machine, walking route) and is never sent anywhere. Say so whenever it is asked for.
  On a phone, never show an example position or a distance before the real position is known.
- Profile and health information stay on the phone (`localStorage`), never sent. Health information can only send a person to the
  pharmacist, never allow a sale, and counts only when "Pour qui ?" is "Moi". Rules come only from the leaflets (`P[k].ask`).
- Product pictures are MEDV pack pictures drawn in code (`js/packs.js`): no photo, no brand, real substance and dose.
- Medicine texts and prices come from official sources only (`js/leaflets.js`, sources and dates in `docs/medicines.md`):
  the official French leaflet (ANSM public database) of a product with the same substance and dose, and the official
  Moroccan public price (AMMPS list). Other products get general advice and an indicative price. Never invent a dose.
- Payment is a demo and says so. Never write that the night sale is legal or approved.
- No AI-generated voices: the app never speaks. Voice search turns speech into text with the phone's own speech service, and says so before the first use.

Process
- Ask the project owner before deleting files, publishing anything new, contacting anyone or spending money.
- Explain in simple English. Keep commits small and clear. Push to `main` only working, tested code (GitHub Pages serves `main`).

## Architecture

| File | What it does |
|---|---|
| `index.html` | Page, phone frame, map container, tab bar, desktop panel (`#intro`). `demo/index.html` is written from it by `tools/build_sw.py` |
| `js/mode.js`, `js/machines.js`, `js/homereal.js` | Real app or demo (`DEMO`); the real machines (`REAL_MACHINES`); the real app's Home |
| `privacy.html`, `docs/play-store.md`, `docs/machines.md` | Public privacy page; Play Store steps, costs and texts; how to add a real machine |
| `css/app.css` | The whole design: tokens, light and dark, screens, map UI, transitions |
| `js/app.js` | Router (stack, `API.go/back/tab/replace`), View Transitions, map modes, global click handler on `data-a` attributes, desktop journeys, toast, modal, haptics, sounds, install, service worker |
| `js/screens.js` | Most screens (`SCR.*` returns `{html, mount, unmount, tab, map, cls}`), the draggable map sheet (`makeSheet`), the map screen controller (`mapScreen`), checkout sheet, QR codes |
| `js/discover.js`, `js/machpage.js`, `js/codeview.js`, `js/profile.js` | Version 6 screens: Discover and the position request, a machine's page, the full-screen code, profile, sign-in and health (added to `SCR` in `js/app.js`) |
| `js/find.js`, `js/voice.js`, `js/health.js` | Search index and words (`SYM`, `SYMW`, `BRANDS`, `PAIN`), voice search, health rules (`flags`, `preAnswer`, `flowQs`). `find.js` and `health.js` run in Node too (`tools/test/units.mjs`) |
| `js/state.js` | What the app remembers on the phone (`localStorage` key `medv4`, `medv4-demo` in the demo): language, theme, scenario, boxes, `me`, `health`, `family`, `dose`, `voiceOk` |
| `js/i18n.js`, `js/text.js`, `js/text6.js` | All texts in French, English, Arabic (`T6`: version 6, one entry per line); `t()`, plurals |
| `js/kit.js` | Product catalogue `P`, categories, pharmacist questions `questions()`, icons, logo, product drawings |
| `js/map.js` | MapLibre map: `medv://` protocol that reads our tile and letter files, day and night styles (`PAL`), 3D buildings, markers, cameras (`CAM`, also `CAM.town` and `CAM.region`), slow orbit, route drawing. Position: none on a phone until `locate()` gets the real one (GPS watch, accuracy circle, compass cone; outside the region it keeps the real position and gives straight-line distances); the example point `YOU` only in the desktop presentation (`presenting()`). Walking routes are computed on the phone (`walkRoute`: A* on `map/w`), the walk is live (follows GPS, reroutes) or simulated |
| `js/mapdata.js` | Generated by `tools/map5/places.py`: example position (Maârif), region outline, 21 example machines (`a`-`e` keep their stored routes for the demo and the sketch), 128 real pharmacies. No pharmacy on duty |
| `js/sketch.js`, `js/mapsketch.js` | Fallback map when WebGL or MapLibre cannot start: a flat SVG of the real Maârif streets (made by `tools/map4/sketch.py` from the `d13-` packs), with the markers of `a`-`e`, nearby pharmacies, cameras, routes and walk. Loaded only when needed |
| `js/packs.js` | MEDV pack pictures drawn in code, product colours (`PCOL`), light tints behind them |
| `js/leaflets.js` | The simple leaflet of each product (official source, date, dose card, sections), shown on the Leaflet screen and sent by email |
| `docs/medicines.md` | Where each medicine text and price comes from, for the team pharmacist to check |
| `map/t/*.bin`, `map/t/index.json` | Vector tiles, packed. Region set `r` (zoom 6-12, the whole Casablanca-Settat region: main roads, rail, sea, water, green, towns, outline `edge`, soft `mask` outside): `r.bin` (zoom 6-10) and `r9-x-y.bin` (zoom 11-12 under one zoom-9 tile). Detail set `d` (zoom 12-15, the 8 towns of `tools/map5/areas.py`: every street, land use, buildings, neighbourhoods): `d10-x-y.bin` (zoom 12-13) and `d13-x-y.bin` (zoom 14-15). `index.json` lists the packs. Format: uint32 count, then per tile uint8 z, uint16 x, uint16 y, uint32 offset, uint32 length (little endian), then gzipped tiles |
| `map/w/*.json` | Walking network of the 8 towns, one file per zoom-13 tile (`13-x-y.json`, listed in `index.json`): `{w: weights, s: [[fr, ar] street names], e: [[weight, street, x0, y0, dx, dy...]]}`, coordinates in millionths of a degree. Read by `walkRoute` in `js/map.js` |
| `map/glyphs/` | Map letters: `rp400`, `rp500` (Readex Pro) and `noto500` (Noto Sans, for Arabic) |
| `vendor/` | MapLibre GL JS 5.24.1, mapbox-gl-rtl-text 0.3.0 (Arabic labels), qrcode-generator 1.4.4. Licences in `vendor/LICENSES.txt` |
| `manifest.webmanifest`, `sw.js`, `icons/`, `screens/` | Install: manifest, offline service worker (generated), icons, install screenshots (1080 x 2340) |

Launch (`launch()` in `js/app.js`, `.launch` in `css/app.css`): at each start, the two halves of the real logo heart come together and beat once,
the heart slides into its place while "med" opens beside it, then the app opens in a circle from the heart (about 2 s, a tap skips it).
Not on the very first start (the welcome screen animates the logo), still logo with reduced motion. The desktop panel replays it ("Opening the app").
Screens with `dark: true` keep the phone's status bar dark (`syncBar`), `bar` sets its exact colour.
Page changes use View Transitions: only the screen, the tab bar and the phone's clock and camera are captured, and on the desktop the
transition is cut to the phone's rounded screen (`clipVT` in `js/app.js`), so a sliding page never shows outside the phone. Tab screens
(no top bar) fade their content under the clock once scrolled (`.scr.tabbed::before`).

Map modes (set by each screen's `map` field): `hero` on Home (route to the nearest machine, slow orbit), `explore` on the Map tab, none elsewhere (map hidden).
The map tab hides the tab bar while a place, route or walk is open. The Arabic home camera is mirrored so the machine sits away from the title.
The map list ends with the position card (use my position; back to the example only in the presentation) and the town buttons (whole region and the 8 towns).
A place more than 3 km away (straight line) shows its distance and a Google Maps driving hand-off, not a walking route.
Service worker: app files in one cache, map files in a second cache (`medv-map-...`); at install it saves the region packs and the Maârif packs, the rest is saved as it is seen.

Map data pipeline (only if the map must be rebuilt; the built files are already here). Needs pyarrow and shapely, and tippecanoe 2.x.
All scripts are in `tools/map5` and read Overture Maps release 2026-12-16.0 from its public S3 bucket (through `tools/map4/rr.py`). `D` is a work folder outside the repository:
1. `python3 region.py $D` (region outline), `python3 fetch.py $D` (roads, water, land, land use, buildings, places, divisions), `python3 places_all.py $D` (every place named as a pharmacy)
2. `python3 prep.py $D $D/in`, then in `$D/in`:
   `tippecanoe -o rg.mbtiles --force -Z6 -z12 -P -q --no-tile-size-limit --no-feature-limit --no-simplification-of-shared-nodes -L water:rg/water.geojsonl -L green:rg/green.geojsonl -L roads:rg/roads.geojsonl -L places:rg/places.geojsonl -L edge:rg/edge.geojsonl -L mask:rg/mask.geojsonl`
   `tippecanoe -o dt.mbtiles --force -Z12 -z15 -P -q --no-tile-size-limit --no-feature-limit --no-simplification-of-shared-nodes -L water:dt/water.geojsonl -L green:dt/green.geojsonl -L use:dt/use.geojsonl -L roads:dt/roads.geojsonl -L buildings:dt/buildings.geojsonl -L places:dt/places.geojsonl`
3. `python3 pack.py rg.mbtiles dt.mbtiles <repo>/map/t`, then `python3 places.py $D <repo>` (writes `js/mapdata.js` and `map/w`; it checks every example against the pharmacies and stops if one is too close)
4. Only if the Maârif streets changed: `python3 tools/map4/sketch.py` (fallback street sketch), then run the fallback test.
`tools/map4` is the version 4 Casablanca-only map (its `routes.py` made the stored routes of `a`-`e`), `tools/map` the version 3 map. `tools/build_preview.py` only builds the claude.ai preview copy: ignore it.

## State on 21 December 2026 (version 6)

Done and tested in headless Chrome (French, English, Arabic, light, dark, three phone sizes, desktop, offline, no errors):
launch animation of the logo; welcome slides; Discover before the position; home with live 3D map hero from the real position; search by name,
brand, symptom and pain words, and voice search; product pages with MEDV pack pictures, official prices and a simple leaflet from the official one;
pharmacist questions with stop and ask results, helped by the health information of the profile; checkout with three ways to pay and three ways
to get the leaflet; wallet-style pass with a real QR code and PIN, and the full-screen code at the machine; at the machine: scan, pay by card or
cash, the lift brings the box down; done screen with the leaflet and rating; map of the whole Casablanca-Settat region (8 towns in full detail)
with 128 real pharmacies and 21 example machines, each with its own page (medicines, prices, boxes left, card or cash); walking routes computed
on the phone, live or simulated walk with rerouting, arrival, Google Maps hand-off; boxes and history; profile with demo sign-in, health
information, family, settings, export and delete; FAQ, privacy, credits; Night help, Dose guard per person, Hold my box; desktop presentation
panel with 18 journeys and video mode; install and offline.

Tried by the team on one Android phone (version 5); version 6 answers that feedback but is not yet tried on a phone.

## State on 21 December 2026 (version 7, the real app)

The real app at `/` and the demo at `/demo/` are tested in headless Chrome (French, English, Arabic, light, dark, phones, desktop):
`real.mjs` (all sections) and the demo suite. No machine is installed yet, so the real app's Home shows "Les machines MEDV arrivent".
Not done: the Android package for Google Play (needs Java and the Android tools on a team computer, a developer account and
`assetlinks.json` at the domain root: see `docs/play-store.md`), a feature graphic for the store listing.

## Known gaps

- Open data has only 128 pharmacies in the region (the official AMMPS list has about 9,000 in Morocco but no positions), so many real pharmacies are missing from the map. The app says the list is not complete.
- Real position and the live walk are tested with a faked GPS in headless Chrome only, not outdoors on a phone.
- Voice search depends on the phone's speech service (on Android it may go through Google's servers to turn the voice into text; the app says so before the first use). Darija is understood only as well as that service understands it.
- The demo's sign-in is a demo: the code is shown on screen, no SMS or email is sent. The real app has no account.
- Slow phones: on a phone (not the desktop panel) the first slow orbit of the home map measures the frame rate. Under 22 frames a second, or with 2 GB of memory or less, the map switches to lite mode for good on that phone (flat buildings, tilt 42 degrees at most, no orbit, pixel ratio 1.5). Not yet measured on a real low-end phone.
- Medicine texts and dose rules are not yet checked by a pharmacist of the team, and the emergency numbers not yet checked with an official Moroccan source (see `docs/medicines.md`).
- The pharmacist dashboard demo (second part of the plan) is not started.
- iPhone install is not designed yet (Android first).
