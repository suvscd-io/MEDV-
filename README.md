# MEDV: the real app and the demo

MEDV puts a medicine vending machine inside partner pharmacies in the Casablanca-Settat region, so simple
non-prescription medicines can still be bought at night when the pharmacy is closed. The pharmacy owns the stock and the sale.

One code, two addresses:

- **The real app**: https://suvscd-io.github.io/MEDV-/ . Installable, offline, in French, English and Arabic, ready for the
  Play Store steps (`docs/play-store.md`). It shows only real things: no example position, no example machine, no stock, no sale.
- **The buying demo**: https://suvscd-io.github.io/MEDV-/demo/ . For the jury and the videos: example machines, stock, payment,
  the code and the lift. It cannot be installed, keeps its own saved data, and never mixes with the real app.

## The real app

- Home explains the service first, with no map: the MEDV machines with their state (open, closed, out of service), the symptoms,
  the medicines, how it works and the nearest pharmacy. The map opens when the person wants to go somewhere.
- Machines come only from `js/machines.js`. It is empty until the first machine is installed in a partner pharmacy: Home then says
  "Les machines MEDV arrivent" and the app guides people to the nearest pharmacy (`docs/machines.md` says how to add one).
- Position: only the real one, asked when it helps, used on the phone and never sent. Directions are a live walk from it, street by street.
- A medicine: the pharmacist's questions, an honest answer (fits, ask the pharmacist, do not take, not sold in machines), where to find it,
  and the simple leaflet. Nothing is bought in the app: people pay at the machine, by card or cash.
- Doses (the third tab): log a dose, see when the next one is possible and the 24-hour maximum, for you and your family.
- Profile: name, health information, family, language, theme, privacy, download and delete. No account, no sign-in.
- Privacy: `privacy.html`, public, in three languages. Day and night (the night theme) follow the phone's clock.

## What is real, in both

- The map of the whole Casablanca-Settat region. Main roads, rail, sea, rivers, forests, towns and the region outline
  come from OpenStreetMap through Overture Maps (release 2026-12-16.0). Eight towns are drawn in full detail, with every street
  and 3D buildings: Casablanca, Mohammédia, El Jadida, Settat, Berrechid, Benslimane, Sidi Bennour, Bouznika.
  Building heights are estimated where the data has none.
- The names and places of 128 pharmacies in the region (Overture Maps places). They are shown only as pharmacies.
  None of them is a MEDV partner, and their opening hours are not checked. The list is not complete.
- The walking routes. They follow real streets (shortest path on the street network, computed on the phone), with real street names.
- Medicine texts and public prices, from the official French leaflet and the official Moroccan price list
  (sources in `docs/medicines.md`). The pack pictures are drawn by MEDV in code: no photo, no brand.
- Voice search. The phone's own speech service turns the voice into text (in Chrome on Android it may go through Google's
  servers). The app says so before the first use. MEDV receives nothing. The app never speaks with a made-up voice.

## What is an example, in the demo only

- The 21 MEDV machines (placed on real streets, never on a real pharmacy), their stock, past boxes, payment,
  the pharmacist call and the sign-in code (shown on screen: no SMS is sent). Every example is labelled "Exemple".
- On a computer, the demo keeps an example position (a street of Maârif, Casablanca) and says so.
  The walk along the route is live with the real position, or a simulation in the presentation, and says which on screen.
- There is no pharmacy on duty in either: the app never invents one, and tells where the real list is posted.

## Your profile and health information

Everything in the profile (name, health information, family, doses; in the demo also the phone number and email) stays on the phone. Nothing is sent anywhere.
The profile can be exported as a file, or deleted, from the profile screen.

Health information follows only the "ask a pharmacist first if" lists of the official leaflets. It can send a person to the
pharmacist, never allow a sale on its own, and it counts only when the box is for the person ("Pour qui ?" answered "Moi").
A pregnancy noted in the profile is marked on its answer, and the person still confirms it.
The Dose guard can follow each family member apart, with the paracetamol dose from their weight.

## Use it

- Open the web page. French is the default language. English and Arabic are in Profile, or on the panel beside the phone.
- On Android with Chrome: open the page, then the Chrome menu, then "Install app" (or Profile, then "Installer l'application").
  The app then opens full screen from the home screen and works offline. A long press on the icon shows two shortcuts: Carte and Prises.
- On a computer, the real app shows the phone with a panel beside it: what MEDV does, the install code and a link to the buying tour.
- On a computer, the demo's panel starts each journey (first opening, night, day, map, a machine's page, voice search,
  child, danger sign, not sold, an allergy in the profile, at the machine, the big code, cash, Dose guard, Night help, profile),
  switches language and dark mode, and has a video mode that hides the panel for screen recording.

## Files

- `index.html`: the page and the phone frame. `demo/index.html` is the same page for the demo, written by `tools/build_sw.py`
- `js/mode.js`: real app or demo (`DEMO`), from the address
- `js/machines.js`: the real MEDV machines (empty until the first is installed; see `docs/machines.md`)
- `js/homereal.js`: the real app's Home (machines with their state, symptoms, medicines, how it works, nearest pharmacy)
- `privacy.html`: the public privacy page (French, English, Arabic)
- `css/app.css`, `css/fonts.css`: the design (Readex Pro font in `fonts/`)
- `js/app.js`: navigation, page transitions, sound, vibration, install, the presentation journeys
- `js/screens.js`: most screens, the map sheet and the payment sheet
- `js/discover.js`: the demo's Discover screen (before the position is known)
- `js/machpage.js`: the page of a machine (medicines, prices, stock, payment, the way there)
- `js/codeview.js`: the code shown full screen at the machine (screen kept awake)
- `js/profile.js`, `js/health.js`: the profile, the demo sign-in, health information and family; the health rules
- `js/find.js`, `js/voice.js`: search in French, English, Arabic and Darija, brand names; voice search
- `js/state.js`: what the app remembers on the phone (language, theme, profile, doses; boxes in the demo)
- `js/i18n.js`, `js/text.js`, `js/text6.js`: all texts in French, English and Arabic
- `js/kit.js`: products, the machine lanes, the pharmacist questions, icons
- `js/packs.js`, `js/leaflets.js`: MEDV pack pictures and the simple leaflets (from the official ones)
- `js/map.js`: the map: our own day and night styles, 3D buildings, markers, cameras, your position, walking routes and the walk
- `js/mapdata.js`: example machines, pharmacies and the region outline (made by `tools/map5/places.py`)
- `js/sketch.js`, `js/mapsketch.js`: a flat drawing of the real Maârif streets, shown when a phone cannot draw the 3D map (made by `tools/map4/sketch.py`).
  It uses no position on a phone: the walking routes need the 3D map
- `map/t/`: the map tiles of the region and of the 8 towns (made by `tools/map5`, tippecanoe and `tools/map5/pack.py`)
- `map/w/`: the walking network of the 8 towns, used to compute routes on the phone (made by `tools/map5/places.py`)
- `map/glyphs/`: the letters used for map labels
- `vendor/`: MapLibre GL JS (map drawing), the Arabic text plugin and a QR code maker. Licences in `vendor/LICENSES.txt`
- `manifest.webmanifest`, `sw.js`, `icons/`, `screens/`: the installable app (offline files, icons, install screenshots)
- `docs/play-store.md`: the steps, costs and store texts for Google Play; `docs/machines.md`: how to add a real machine
- `tools/install_shots.mjs`, `tools/shortcut_icon.mjs`: the install pictures and the Doses shortcut icon
- `tools/`: how the map and offline list were made (`tools/map5` is the current map, `tools/map4` and `tools/map` older ones), and the tests in `tools/test`

After any change, run `python3 tools/build_sw.py` so installed phones get the new version.

## Credits

- Map data: © OpenStreetMap contributors (ODbL), through Overture Maps. Pharmacy names and places, region limits and town names: Overture Maps Foundation (CDLA Permissive 2.0).
- Map drawing: MapLibre GL JS (BSD 3-Clause). Arabic map labels: mapbox-gl-rtl-text (BSD 2-Clause).
- Medicine texts and prices: see `docs/medicines.md` and the "Crédits et sources" screen in the app (Profile).
- Fonts: Readex Pro and Noto Sans (SIL Open Font License 1.1).
- Map style, drawings, animation and screens: made for MEDV.
