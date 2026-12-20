# MEDV demo app: guide for Claude Code

Read this file and README.md before changing anything.

## What this is

A clickable demo of the MEDV customer app, made for the Hult Prize videos and pitch deck.
MEDV puts a medicine vending machine inside partner pharmacies in the Casablanca-Settat region, so simple
non-prescription medicines can still be bought at night when the pharmacy is closed. The pharmacy owns the stock
and the sale; MEDV rents the machine and the app.

It is a demo: no real payment, no real machine, no partner pharmacy, no real sale.

- Installable web app (PWA), Android first. Hosted with GitHub Pages from this repository, branch `main`, folder `/` (root).
  Live link once Pages is switched on: https://suvscd-io.github.io/MEDV-/
- No build step and no framework: plain ES modules, HTML and CSS. Libraries are vendored in `vendor/`.

## Run and check

```bash
python3 -m http.server 8000          # from the repository root, then open http://localhost:8000/
python3 tools/build_sw.py            # after EVERY change: rewrites sw.js (offline file list + version). Commit sw.js too.
npm i --no-save puppeteer-core       # once, for the tests (needs Google Chrome; set CHROME=/path/to/chrome if not found)
node tools/test/journey.mjs http://localhost:8000/ test-shots/   # full journey FR, dark, Arabic: 30 screenshots, exit 1 on errors
node tools/test/desktop.mjs http://localhost:8000/ test-shots/   # desktop panel and phone frame
node tools/test/offline.mjs http://localhost:8000/ test-shots/   # service worker and offline map
node tools/test/fallback.mjs http://localhost:8000/ test-shots/  # WebGL switched off: the flat street sketch must show
node tools/test/phones.mjs http://localhost:8000/ test-shots/    # 360x780 and 412x915, FR and AR, notch and gesture bar: 44 px targets, cut text, overflow
node tools/test/back.mjs http://localhost:8000/                  # Android back button: closes one thing at a time, leaves only from home
node tools/test/launch.mjs http://localhost:8000/ test-shots/   # launch animation: exact frames, goes away by itself, tap skips, reduced motion
node tools/test/i18n-check.mjs                                   # texts in 3 languages, banned words, emojis
```

Useful links for checks: `?map=sketch` forces the flat fallback map, `?lite=1` forces the light map for slow phones, `?lite=0` turns it off,
`?launch=1` plays the launch animation in automated tests (it is skipped there otherwise), `?launch=0` turns it off.
Install screenshots (`screens/*.webp`): `node tools/install_shots.mjs http://localhost:8000/`, then `python3 tools/build_sw.py`.

Look at the screenshots yourself after visual changes (open the PNG files). Do not add `test-shots/` to git.
Under 900 px wide the app fills the screen like a phone; from 900 px a phone frame shows with a journey panel beside it.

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
  (from the position on the phone, `streetAt` in `js/map.js`), the nearest pharmacy on duty (example), the signs that need a doctor.
- Dose guard (`SCR.dose`, from the done screen, Home and My boxes): log each dose; a ring shows when the next dose is possible
  and the 24-hour maximum, only from the official dose rules (`DOSE` in `js/leaflets.js`). Paracetamol asks for whom (by weight,
  as the leaflet does). Too early or over the maximum: a warning, then the poison centre and 141. "Remind me" adds the time to the
  phone's own calendar (Google Calendar on Android, a calendar file elsewhere); the event text names no medicine.
  While the app is open it also says when the next dose is possible (`tick` in `js/app.js`).
- Hold my box: every box chosen is kept 30 minutes in its lane. A ring and the minutes left show on Home, My boxes, the pass and
  during the walk; the app warns 5 minutes before and when the box goes back. Others see that box as taken (`stockOf`).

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
- MEDV machines and pharmacies on duty are examples: always labelled "Exemple", placed on real streets but never on a real pharmacy (at least 110 m away; the newer ones at least 150 m from any place named as a pharmacy or parapharmacy).
- The person's real position is used only on the phone (nearest machine, walking route) and is never sent anywhere. Say so whenever it is asked for.
- Product pictures are MEDV pack pictures drawn in code (`js/packs.js`): no photo, no brand, real substance and dose.
- Medicine texts and prices come from official sources only (`js/leaflets.js`, sources and dates in `docs/medicines.md`):
  the official French leaflet (ANSM public database) of a product with the same substance and dose, and the official
  Moroccan public price (AMMPS list). Other products get general advice and an indicative price. Never invent a dose.
- Payment is a demo and says so. Never write that the night sale is legal or approved.
- No AI-generated voices. Voice features stay simulated until a team member records them.

Process
- Ask the project owner before deleting files, publishing anything new, contacting anyone or spending money.
- Explain in simple English. Keep commits small and clear. Push to `main` only working, tested code (GitHub Pages serves `main`).

## Architecture

| File | What it does |
|---|---|
| `index.html` | Page, phone frame, map container, tab bar, desktop panel (`#intro`) |
| `css/app.css` | The whole design: tokens, light and dark, screens, map UI, transitions |
| `js/app.js` | Router (stack, `API.go/back/tab/replace`), View Transitions, map modes, global click handler on `data-a` attributes, desktop journeys, toast, modal, haptics, sounds, install, service worker |
| `js/screens.js` | Every screen (`SCR.*` returns `{html, mount, unmount, tab, map, cls}`), the draggable map sheet (`makeSheet`), the map screen controller (`mapScreen`), checkout sheet, QR codes |
| `js/state.js` | What the demo remembers on the phone (`localStorage` key `medv4`): language, theme, scenario, boxes |
| `js/i18n.js`, `js/text.js` | All texts in French, English, Arabic; `t()`, plurals |
| `js/kit.js` | Product catalogue `P`, categories, pharmacist questions `questions()`, icons, logo, product drawings |
| `js/map.js` | MapLibre map: `medv://` protocol that reads our tile and letter files, day and night styles (`PAL`), 3D buildings, markers, cameras (`CAM`, also `CAM.town` and `CAM.region`), slow orbit, route drawing. Position: example point `YOU` by default, or the real one after `locate()` (GPS watch, accuracy circle, compass cone; outside the region it keeps the example). Walking routes are computed on the phone (`walkRoute`: A* on `map/w`), the walk is live (follows GPS, reroutes) or simulated |
| `js/mapdata.js` | Generated by `tools/map5/places.py`: example position (Maârif), region outline, 33 example places (21 machines, 12 on duty, `a`-`e` keep their stored routes for the demo and the sketch), 129 real pharmacies |
| `js/sketch.js`, `js/mapsketch.js` | Fallback map when WebGL or MapLibre cannot start: a flat SVG of the real Maârif streets (made by `tools/map4/sketch.py` from the `d13-` packs), with the markers of `a`-`e`, nearby pharmacies, cameras, routes and walk. Loaded only when needed |
| `js/packs.js` | MEDV pack pictures drawn in code, product colours (`PCOL`), light tints behind them |
| `js/leaflets.js` | The simple leaflet of each product (official source, date, dose card, sections), shown on the Leaflet screen and sent by email |
| `docs/medicines.md` | Where each medicine text and price comes from, for the team pharmacist to check |
| `js/photos.js`, `img/products/` | Old v4 photos, no longer used (kept until the project owner agrees to delete them) |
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
The map list ends with the position card (use my position, or back to the example) and the town buttons (whole region and the 8 towns).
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

## State on 20 December 2026 (version 5, in progress)

Done and tested in headless Chrome (French, English, Arabic, light, dark, desktop, offline, no errors):
launch animation of the logo; welcome slides; home with live 3D map hero; symptom index; product pages with MEDV pack pictures, official prices and a simple leaflet from the official one; pharmacist questions with
stop and ask results; checkout with three ways to pay and three ways to get the leaflet; wallet-style pass with a real QR code and PIN;
at the machine: scan, pay by card or cash, the lift brings the box down; done screen with the leaflet and rating;
map of the whole Casablanca-Settat region (8 towns in full detail) with 129 real pharmacies and 33 example places, place sheets,
the person's real position if they agree (live dot, accuracy, compass), walking routes computed on the phone, live or simulated walk with rerouting, arrival,
Google Maps hand-off; boxes and history; profile (language, theme, day or night scenario, sounds, vibration, reset);
FAQ, privacy, credits; Night help, Dose guard, Hold my box; desktop presentation panel with 12 journeys and video mode; install (version 5 screenshots) and offline.

Not tested on a real Android phone yet.

## Known gaps

- Open data has only 129 pharmacies in the region (the official AMMPS list has about 9,000 in Morocco but no positions), so many real pharmacies are missing from the map. The app says the list is not complete.
- Real position and the live walk are tested with a faked GPS in headless Chrome only, not outdoors on a phone.
- Slow phones: on a phone (not the desktop panel) the first slow orbit of the home map measures the frame rate. Under 22 frames a second, or with 2 GB of memory or less, the map switches to lite mode for good on that phone (flat buildings, tilt 42 degrees at most, no orbit, pixel ratio 1.5). Not yet measured on a real low-end phone.
- Medicine texts and dose rules are not yet checked by a pharmacist of the team, and the emergency numbers not yet checked with an official Moroccan source (see `docs/medicines.md`).
- The pharmacist dashboard demo (second part of the plan) is not started.
- iPhone install is not designed yet (Android first).
