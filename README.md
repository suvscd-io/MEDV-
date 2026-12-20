# MEDV demo app (version 5)

A clickable demo of the MEDV customer app, for the Hult Prize EMSI Casablanca videos and deck.
MEDV puts a medicine vending machine inside partner pharmacies in the Casablanca-Settat region, so simple
non-prescription medicines can still be bought at night when the pharmacy is closed.

This is a demo. There is no real payment, no real machine, no partner pharmacy and no real medicine sale.

## What is real and what is an example

- Real: the map of the whole Casablanca-Settat region. Main roads, rail, sea, rivers, forests, towns and the region outline
  come from OpenStreetMap through Overture Maps (release 2026-12-16.0). Eight towns are drawn in full detail, with every street
  and 3D buildings: Casablanca, Mohammédia, El Jadida, Settat, Berrechid, Benslimane, Sidi Bennour, Bouznika.
  Building heights are estimated where the data has none.
- Real: the names and places of 129 pharmacies in the region (Overture Maps places). They are shown only as pharmacies.
  None of them is a MEDV partner, and their opening hours are not checked. The list is not complete.
- Real: the walking routes. They follow real streets (shortest path on the street network, computed on the phone), with real street names.
- Real, if the person agrees: their position. It stays on the phone and is used only to find the nearest machine and the way there.
  Outside the region, the demo keeps the example position (a street of Maârif, Casablanca).
- Real: medicine texts and public prices, from the official French leaflet and the official Moroccan price list
  (sources in `docs/medicines.md`). The pack pictures are drawn by MEDV in code: no photo, no brand.
- Examples: the 21 MEDV machines and the 12 pharmacies on duty (placed on real streets, never on a real pharmacy),
  stock, past boxes, payment and the pharmacist call. Every example is labelled "Exemple" in the app.
- The walk along the route is live with the real position, or a simulation, and says which on screen.

## Use it

- Open the web page. French is the default language. English and Arabic are in Profile, or on the panel beside the phone.
- On Android with Chrome: open the page, then the Chrome menu, then "Install app" (or Profile, then "Installer l'application").
  The app then opens full screen from the home screen and works offline. A long press on the icon shows two shortcuts: Carte and Mes boîtes.
- On a computer, the panel beside the phone starts each journey (night, day, map, child, danger sign, not sold, at the machine, cash at the machine),
  switches language and dark mode, and has a video mode that hides the panel for screen recording.

## Files

- `index.html`: the page and the phone frame
- `css/app.css`, `css/fonts.css`: the design (Readex Pro font in `fonts/`)
- `js/app.js`: navigation, page transitions, sound, vibration, install
- `js/screens.js`: every screen, the map sheet and the payment sheet
- `js/state.js`: what the demo remembers on the phone (language, theme, boxes)
- `js/i18n.js`, `js/text.js`: all texts in French, English and Arabic
- `js/kit.js`: products, the machine lanes, icons
- `js/packs.js`, `js/leaflets.js`: MEDV pack pictures and the simple leaflets (from the official ones)
- `js/map.js`: the map: our own day and night styles, 3D buildings, markers, cameras, your position, walking routes and the walk
- `js/mapdata.js`: example places, pharmacies and the region outline (made by `tools/map5/places.py`)
- `js/sketch.js`, `js/mapsketch.js`: a flat drawing of the real Maârif streets, shown when a phone cannot draw the 3D map (made by `tools/map4/sketch.py`)
- `map/t/`: the map tiles of the region and of the 8 towns (made by `tools/map5`, tippecanoe and `tools/map5/pack.py`)
- `map/w/`: the walking network of the 8 towns, used to compute routes on the phone (made by `tools/map5/places.py`)
- `map/glyphs/`: the letters used for map labels
- `vendor/`: MapLibre GL JS (map drawing), the Arabic text plugin and a QR code maker. Licences in `vendor/LICENSES.txt`
- `js/photos.js`, `img/products/`: old version 4 photos, no longer shown
- `manifest.webmanifest`, `sw.js`, `icons/`, `screens/`: the installable app (offline files, icons, install screenshots)
- `tools/`: how the map and offline list were made (`tools/map5` is the current map, `tools/map4` and `tools/map` older ones), and the tests in `tools/test`

After any change, run `python3 tools/build_sw.py` so installed phones get the new version.

## Credits

- Map data: © OpenStreetMap contributors (ODbL), through Overture Maps. Pharmacy names and places, region limits and town names: Overture Maps Foundation (CDLA Permissive 2.0).
- Map drawing: MapLibre GL JS (BSD 3-Clause). Arabic map labels: mapbox-gl-rtl-text (BSD 2-Clause).
- Medicine texts and prices: see `docs/medicines.md` and the "Crédits et sources" screen in the app (Profile).
- Fonts: Readex Pro and Noto Sans (SIL Open Font License 1.1).
- Map style, drawings, animation and screens: made for MEDV.
