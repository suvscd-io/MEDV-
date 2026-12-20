# MEDV demo app

A clickable demo of the MEDV customer app, for the Hult Prize EMSI Casablanca videos and deck.
MEDV puts a small medicine machine inside partner pharmacies in Casablanca, so simple non-prescription
medicines can still be bought at night when the pharmacy is closed.

This is a demo. There is no real payment, no real machine, no partner pharmacy and no real medicine sale.

## What is real and what is an example

- Real: the streets, parks and sea of the map (OpenStreetMap through Overture Maps) and the names and places of
  16 Casablanca pharmacies (Overture Maps places). They are shown only as pharmacies. None of them is a MEDV partner.
- Real: the product photos (free CC BY 2.0 photos from Google's Open Images collection). They show similar products,
  so the box in a real machine can be another brand.
- Examples: the 3 MEDV machines, the 2 pharmacies on duty, prices, stock, past boxes and the pharmacist video call.
  Every example is labelled "Exemple" in the app.

## Use it

- Open the web page. French is the default language. English and Arabic are in Profile, or on the panel beside the phone.
- On Android with Chrome: open the page, then Profile, then "Installer l'application" (or the Chrome menu, then "Install app").
  The app then opens full screen from the home screen and works offline. A long press on the icon shows two shortcuts: Carte and Mes boîtes.

## Files

- `index.html`: the page and the phone frame
- `css/app.css`, `css/fonts.css`: the design (Readex Pro font is in `fonts/`, SIL Open Font License 1.1)
- `js/app.js`: navigation, actions, sound, install
- `js/screens.js`: every screen
- `js/i18n.js`: all texts in French, English and Arabic
- `js/kit.js`: products, icons and product drawings
- `js/map.js`: the map engine (drawn from scratch, no map library); `js/mapdata.js`: the Casablanca map data
- `js/photos.js`: product photo credits; photos in `img/products/`
- `manifest.webmanifest`, `sw.js`, `icons/`, `screens/`: the installable app (offline files, icons, install screenshots)
- `tools/`: how the map data, photos and offline list were made

After any change, run `python3 tools/build_sw.py` so installed phones get the new version.

## Credits

- Map: © OpenStreetMap contributors (ODbL), through Overture Maps. Pharmacy names and places: Overture Maps Foundation (CDLA Permissive 2.0).
- Product photos: see the "Crédits et sources" screen in the app (Profile), with the author and link of each photo. Licence CC BY 2.0.
- Font: Readex Pro, SIL Open Font License 1.1.
- Drawings, animation and map design: made for MEDV.
