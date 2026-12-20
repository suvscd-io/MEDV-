# MEDV demo app: guide for Claude Code

Read this file and README.md before changing anything.

## What this is

A clickable demo of the MEDV customer app, made for the Hult Prize videos and pitch deck.
MEDV puts a medicine vending machine inside partner pharmacies in Casablanca, so simple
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
node tools/test/i18n-check.mjs                                   # texts in 3 languages, banned words, emojis
```

Useful links for checks: `?map=sketch` forces the flat fallback map, `?lite=1` forces the light map for slow phones, `?lite=0` turns it off.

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

## Rules that must not be broken

Design
- Font Readex Pro (self-hosted in `fonts/`). Colours: ink `#0E1133`, red `#FF4658`, pink `#FFA6AC`; on dark backgrounds use `#FF5566` and `#FFB9BE`. Light theme by default, dark theme available.
- Red is the brand accent, never a warning or error colour.
- Logo: only the existing MEDV logo (`logo()` in `js/kit.js`). Never redraw, recolour or replace it.
- The bar is a premium, "studio-made" app that does not look like a template or like AI made it: type first, big clear titles, ink primary buttons, few grey cards, real photos, spring motion and page transitions. Respect `prefers-reduced-motion`.
- No emojis. No "revolutionary", "seamless", "AI-powered", no exclamation marks, no middle dots between words, no small-capital labels.

Languages
- French is the default. English and Arabic (right to left) are complete. Every visible text goes through `t('key')`,
  with all three languages in `js/i18n.js` or `js/text.js`. Check Arabic layout after every UI change.

Honesty (very important for the competition)
- Never invent pharmacists, partner pharmacies, addresses, tests, quotes, numbers of users or results.
- Real pharmacies come from open data and are shown only as pharmacies, never as MEDV partners. Their hours are not checked.
- MEDV machines and pharmacies on duty are examples: always labelled "Exemple", placed on real streets but never on a real pharmacy (at least 110 m away).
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
| `js/map.js` | MapLibre map: `medv://` protocol that reads our tile and letter files, day and night styles (`PAL`), 3D buildings, markers, cameras (`CAM`), slow orbit, route drawing, walking simulation |
| `js/mapdata.js` | Generated by `tools/map4/routes.py`: you-are-here point, example places `a`-`e`, 31 real pharmacies, walking routes with steps and street names |
| `js/sketch.js`, `js/mapsketch.js` | Fallback map when WebGL or MapLibre cannot start: a flat SVG of the real streets (made by `tools/map4/sketch.py` from `map/t`), with the same markers, cameras, routes and walk. Loaded only when needed |
| `js/packs.js` | MEDV pack pictures drawn in code, product colours (`PCOL`), light tints behind them |
| `js/leaflets.js` | The simple leaflet of each product (official source, date, dose card, sections), shown on the Leaflet screen and sent by email |
| `docs/medicines.md` | Where each medicine text and price comes from, for the team pharmacist to check |
| `js/photos.js`, `img/products/` | Old v4 photos, no longer used (kept until the project owner agrees to delete them) |
| `map/t/*.bin` | Casablanca vector tiles, packed: `base.bin` (zoom 10-13) and `14-x-y.bin` (one zoom-14 tile and its zoom-15 children). Format: uint32 count, then per tile uint8 z, uint16 x, uint16 y, uint32 offset, uint32 length (little endian), then gzipped tiles. Layers: water, green, use, roads, buildings, places |
| `map/glyphs/` | Map letters: `rp400`, `rp500` (Readex Pro) and `noto500` (Noto Sans, for Arabic) |
| `vendor/` | MapLibre GL JS 5.24.1, mapbox-gl-rtl-text 0.3.0 (Arabic labels), qrcode-generator 1.4.4. Licences in `vendor/LICENSES.txt` |
| `manifest.webmanifest`, `sw.js`, `icons/`, `screens/` | Install: manifest, offline service worker (generated), icons, install screenshots (1080 x 2340) |

Map modes (set by each screen's `map` field): `hero` on Home (route to the nearest machine, slow orbit), `explore` on the Map tab, none elsewhere (map hidden).
The map tab hides the tab bar while a place, route or walk is open. The Arabic home camera is mirrored so the machine sits away from the title.

Map data pipeline (only if the map must be rebuilt; the built files are already here):
`tools/map4/fetch_big.py` (Overture Maps release 2026-12-16.0 from its public S3 bucket, needs pyarrow and shapely)
then `prep.py`, then tippecanoe:
`tippecanoe -o medv.mbtiles --force -Z10 -z15 -P -q -L water:in/water.geojsonl -L green:in/green.geojsonl -L use:in/use.geojsonl -L roads:in/roads.geojsonl -L buildings:in/buildings.geojsonl -L places:in/places.geojsonl --no-feature-limit --no-tile-size-limit`
then `pack.py medv.mbtiles map/t`, `routes.py <overture_dir> js/mapdata.js`, and `python3 tools/map4/sketch.py` (fallback street sketch).
`tools/map` is the older version 3 map. `tools/build_preview.py` only builds the claude.ai preview copy: ignore it.

## State on 20 December 2026 (version 5, in progress)

Done and tested in headless Chrome (French, English, Arabic, light, dark, desktop, offline, no errors):
welcome slides; home with live 3D map hero; symptom index; product pages with MEDV pack pictures, official prices and a simple leaflet from the official one; pharmacist questions with
stop and ask results; checkout with three ways to pay and three ways to get the leaflet; wallet-style pass with a real QR code and PIN;
at the machine: scan, pay by card or cash, the lift brings the box down; done screen with the leaflet and rating;
map tab with real pharmacies, example machines, place sheets, walking route with steps, walking simulation, arrival,
Google Maps hand-off; boxes and history; profile (language, theme, day or night scenario, sounds, vibration, reset);
FAQ, privacy, credits; desktop presentation panel with 9 journeys and video mode; install and offline.

Not tested on a real Android phone yet.

## Known gaps

- Slow phones: on a phone (not the desktop panel) the first slow orbit of the home map measures the frame rate. Under 22 frames a second, or with 2 GB of memory or less, the map switches to lite mode for good on that phone (flat buildings, tilt 42 degrees at most, no orbit, pixel ratio 1.5). Not yet measured on a real low-end phone.
- Medicine texts are not yet checked by a pharmacist of the team (see `docs/medicines.md`).
- The pharmacist dashboard demo (second part of the plan) is not started.
- iPhone install is not designed yet (Android first).
