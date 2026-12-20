# MEDV demo app (version 4)

A clickable demo of the MEDV customer app, for the Hult Prize EMSI Casablanca videos and deck.
MEDV puts a small medicine machine inside partner pharmacies in Casablanca, so simple non-prescription
medicines can still be bought at night when the pharmacy is closed.

This is a demo. There is no real payment, no real machine, no partner pharmacy and no real medicine sale.

## What is real and what is an example

- Real: the map of Casablanca. Streets, buildings, parks and sea come from OpenStreetMap through Overture Maps
  (release 2026-12-16.0), drawn by our own map style in 3D. Building heights are estimated where the data has none.
- Real: the names and places of 31 Casablanca pharmacies (Overture Maps places). They are shown only as pharmacies.
  None of them is a MEDV partner, and their opening hours are not checked.
- Real: the walking routes. They follow real streets (shortest path on the street network), with real street names.
- Real: the product photos (free CC BY 2.0 photos from Google's Open Images collection). They show similar products,
  so the box in a real machine can be another brand.
- Examples: the 3 MEDV machines and the 2 pharmacies on duty (placed on real streets, never on a real pharmacy),
  prices, stock, past boxes and the pharmacist call. Every example is labelled "Exemple" in the app.
- The walk along the route is a simulation, and says so on screen.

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
- `js/kit.js`: products, icons and product drawings
- `js/map.js`: the map: our own day and night styles, 3D buildings, markers, cameras, route drawing and the walk
- `js/mapdata.js`: places, pharmacies and walking routes (made by `tools/map4/routes.py`)
- `js/sketch.js`, `js/mapsketch.js`: a flat drawing of the same real streets, shown when a phone cannot draw the 3D map (made by `tools/map4/sketch.py`)
- `map/t/`: the Casablanca map tiles (made by `tools/map4/prep.py`, tippecanoe and `tools/map4/pack.py`)
- `map/glyphs/`: the letters used for map labels
- `vendor/`: MapLibre GL JS (map drawing), the Arabic text plugin and a QR code maker. Licences in `vendor/LICENSES.txt`
- `js/photos.js`: product photo credits; photos in `img/products/`
- `manifest.webmanifest`, `sw.js`, `icons/`, `screens/`: the installable app (offline files, icons, install screenshots)
- `tools/`: how the map, photos and offline list were made (`tools/map` is the older version 3 map)

After any change, run `python3 tools/build_sw.py` so installed phones get the new version.

## Credits

- Map data: © OpenStreetMap contributors (ODbL), through Overture Maps. Pharmacy names and places: Overture Maps Foundation (CDLA Permissive 2.0).
- Map drawing: MapLibre GL JS (BSD 3-Clause). Arabic map labels: mapbox-gl-rtl-text (BSD 2-Clause).
- Product photos: see the "Crédits et sources" screen in the app (Profile), with the author and link of each photo. Licence CC BY 2.0.
- Fonts: Readex Pro and Noto Sans (SIL Open Font License 1.1).
- Map style, drawings, animation and screens: made for MEDV.
