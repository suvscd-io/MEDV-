# MEDV customer app, version 6: real, finished, a pleasure to use

Approved by the project owner on 21 December 2026 ("Yes, build all of it"), after trying version 5 on their Android phone.

## Intent

The owner tested version 5 on a real phone. The app looked good but did not feel real or finished:

- it put the owner at an example position in Maârif, so every distance, walking time and route was wrong ("fake location", "fake steps");
- the home screen showed a map without them on it;
- on-duty pharmacies on the map were invented;
- the QR code at the machine was small, and the screen did not get brighter;
- the profile was a settings list, not a real profile (no name, phone, email, sign-in, health information);
- there were visual bugs, especially when scrolling to the end of screens and during animations;
- a machine did not say clearly what it sells, at what price, and how you can pay there;
- voice search was faked (it always "heard" fièvre).

Version 6 is for the Hult Prize judges and the first real users. It must feel finished and trustworthy at the first tap, be very easy to use, and be a pleasure to use. Everything about where you are must be real. The MEDV machines do not exist yet, so they stay as clearly labelled examples.

## Goals

1. **Discover screen**: a first home screen with no map, for anyone whose position the app does not know.
2. **Real position only on the phone**: no example position on a phone, ever. Honest precision.
3. **No invented places on the map**: the 12 example on-duty pharmacies are removed. Machines stay, labelled "Exemple".
4. **Machine page**: everything in one machine, with boxes left, official prices and the ways to pay there.
5. **Code at the machine**: a full-screen white view with a very large QR code and PIN; the screen stays on.
6. **Real voice search** in French, English and Arabic.
7. **Real profile**: account, demo sign-in, health information, family, settings, privacy. All on the phone.
8. **Polish pass**: no visual bug on small and large Android phones, smooth scrolling and animations on a mid-range phone.
9. **The owner's name on the work**: commits by SuvScd, no assistant name in the app files.

## Non-goals

- Real accounts on a server, real SMS codes, Google or Apple sign-in (needs a server, costs money, and health data on a server falls under Moroccan law 09-08 and the CNDP).
- Real payment. Payment stays a demo and says so.
- A Play Store app. Only a native app can change the screen brightness; this stays a web app (PWA).
- The pharmacist screen (paused on branch `pharmacist-dashboard`, resumed after version 6).
- Rebuilding the map tiles.

## Anti-goals (a failure even if it works)

- Any invented number: "top sellers", users, ratings, sales, reviews.
- Any medical rule that is not in the official leaflets already used by the app (`js/leaflets.js`, `questions()` in `js/kit.js`).
- Health information or position leaving the phone. (Voice search is the one exception, and the app says so before the first use: the phone's own speech service turns the voice into text.)
- A fake Google or Apple sign-in button, or anything that looks like a real bank or brand.
- Anything that says the night sale is legal or approved.
- A screen that looks like a template or like AI made it.

## Constraints

All rules of `CLAUDE.md` stay: Readex Pro, the colours, red never a warning, the logo only from `logo()`, no emojis, no banned words, no exclamation marks, no middle dots, French by default with English and Arabic complete through `t()`, reduced motion respected, no build step, vendored libraries only, works offline (except voice search and map packs not yet seen), `tools/build_sw.py` after every change, tests pass before main.

## Approaches considered

- **Where the profile and sign-in live.** (a) On the phone only, with a demo sign-in by phone number that shows its code on screen: honest, free, no health data leaves the phone. (b) A real account service (Firebase or similar): real SMS, but costs money, needs the owner's approval for a new service, and puts health data on a server. **Picked: (a).** The app says "Démo" where it matters.
- **Brightness at the machine.** (a) Web: full-screen white code, screen kept on (Screen Wake Lock API), a tip to raise brightness. (b) Wrap the app as a native Android app to control brightness. **Picked: (a)** now; (b) is noted for later.
- **Voice search.** (a) The browser's speech recognition (Chrome on Android uses Google's speech service). (b) A speech model running on the phone: far too heavy for a web app. **Picked: (a)**, with a one-time note about where the voice goes, and the microphone hidden when the phone cannot do it.
- **"Top sellers" on the Discover screen.** Nothing has been sold yet, so a ranking would be invented. **Picked: "Essentiels de nuit"**, the products people most often need at night, chosen by need and shown with official prices, no ranking claim.

## The design, part by part

### 1. Discover screen (home before the position is known)

On a phone, while the app does not know the person's real position, the Home tab shows Discover instead of the map:

- top row: logo, Night help, search (with microphone);
- a big title and one line on what MEDV is;
- one large ink button, "Trouver la machine la plus proche", and under it a quiet "Choisir une ville";
- "Machines MEDV": the 8 towns with the number of example machines in each (counted from the data), labelled "Exemple"; tapping a town opens the map on that town;
- "Essentiels de nuit": a rail of products with MEDV pack pictures and official prices;
- "Comment ça marche": 3 short steps (choose, pay, take at the machine);
- Night help entry and the honest fine print.

The button opens a short sheet: why the position is needed (nearest machine, walking route), that it stays on the phone, and two buttons: allow, not now. Allow asks the browser. Then:

- granted and in the region: Home becomes the live map hero with the person on it and the real route to the nearest machine;
- granted and outside the region: Home shows the map with the person on it and the nearest machine as a far place (straight-line distance, Google Maps driving);
- refused or no GPS: a calm message and the town choice.

If the browser already granted the position earlier (Permissions API), the app starts the position watch at launch, and Home goes straight to the map once the first position arrives.

### 2. Real position only on the phone

- On a phone there is no example position. Until the real position is known there is no "you" dot, no distance, no walking time and no route. Rows say the street and town instead.
- The desktop presentation (900 px and wider, and video mode) keeps the example position for filming, labelled "Position d'exemple (présentation)".
- Precision is shown honestly: "Précision ±12 m" near the position. A route waits for a fix of 60 m or better, for up to 10 seconds; after that it uses the best fix and says the precision is low.
- Outside the region, the real position stays (no fall back to the example).
- The walk follows the real position. The "simulate the walk" link exists only in the desktop presentation.
- The stored routes of places `a` to `e` are used only by the desktop presentation and the flat fallback sketch.
- Automated tests set a fake GPS position (the Maârif point) through the browser, so they test the real flow.

### 3. No invented places on the map

The 12 example on-duty pharmacies are removed from the data (`js/mapdata.js`) and from `tools/map5/places.py`, and from every list, filter chip, marker and text. Night help keeps the emergency numbers and shows the nearest real pharmacies from open data (hours not checked, not partners) with the advice that the list of pharmacies on duty is posted on pharmacy doors and that 141 and 15 answer at night (for the team to check, in `docs/medicines.md`). The 21 machines stay, always labelled "Exemple".

### 4. Machine page

A new full screen for one machine, opened from the place sheet ("Tout voir"), from machine rows and from Discover:

- header: "Exemple", "Machine MEDV", street and town, open now, walking time and distance when the position is known, buttons Itinéraire and Google Maps;
- "Payer ici": in the app (QR code and PIN), contactless bank card, cash (notes and coins), each with one line. Which card networks depends on the bank the team signs with, so it says "à confirmer avec la banque";
- "Notice": in the app, by email, printed by the machine;
- "Dans cette machine": every product it sells, grouped by need, each with pack picture, name, dose, price (official, or "indicatif" when there is no official price), boxes left ("12 boîtes", "Plus que 2", "Épuisé" with the nearest machine that has it), and the "Demander d'abord" tag where it applies; a search field and need chips at the top;
- "Pas dans les machines": the products never sold there, as today.

The place sheet on the map keeps a short version and a "Tout voir" button.

### 5. Code at the machine

From the pass, tapping the QR code or "Je suis devant la machine" opens a full-screen view:

- always white, whatever the theme, status bar white;
- the QR code as large as the screen allows, the PIN in very large digits, product and machine small;
- the screen is kept on while the view is open (Screen Wake Lock), released when it closes;
- a tip with a sun icon: "Montez la luminosité au maximum";
- tapping toggles between "code and PIN" and "code only, larger";
- closes with a clear button and the Android back button.

### 6. Real voice search

- The microphone in the search bar uses the browser's speech recognition in the app language (fr-FR, en-US, ar-MA, falling back to ar).
- The words appear in the field as they are heard; results update live; a calm listening animation (still with reduced motion).
- First use: a one-time sheet says the phone's speech service (Google on Android) turns the voice into text and MEDV keeps nothing.
- No speech recognition, offline or refused microphone: the microphone is hidden or says clearly why it cannot listen.
- Search understands, in the three languages, product names, substances, common brand names of the same substance and dose (for example Doliprane finds Paracétamol 500 mg), and common symptom words, including frequent Darija words written in Arabic letters (for the team to check).

### 7. Real profile

Profile becomes a real account screen. Everything stays on the phone (`localStorage`), and the screen says so.

- **Header**: initials, name (or "Invité"), "Compte démo sur ce téléphone".
- **Sign-in (demo)**: Moroccan phone number (06 or 07, 10 digits, or +212), "Recevoir le code", then a 6-digit code screen. A demo banner shows the code ("Démo : aucun SMS n'est envoyé"). "Continuer sans compte" is always possible. Sign out keeps or deletes the data, as the person chooses.
- **Mon compte**: name, phone, email (also fills the leaflet email), sign-in method.
- **Ma santé**: year of birth, weight, allergies (fixed list tied to the substances the app sells, plus free text), long-term illnesses (the conditions the official leaflets ask about: liver, kidneys, stomach ulcer, asthma and the others already in `questions()`), pregnancy or breastfeeding, regular medicines (free text and quick choices). Each with a short "why we ask".
- **Mes proches**: add a person (name, relation, year of birth, weight). Dose guard and the "for whom" questions offer them.
- **Paiement**: preferred way to pay (app, card, cash); "aucune carte enregistrée (démo)".
- **Notice**: email and paper defaults.
- **Préférences**: language, appearance, demo scenario, sounds, vibration.
- **Confidentialité**: what stays on the phone, download my data (a JSON file), delete everything.
- **Aide**: FAQ, Night help, emergency 141, about, credits, install, replay welcome.

How health information is used: when a product's official leaflet rules match something in the profile (an allergy to the substance, an illness the leaflet asks about, pregnancy), the product page shows a clear note "D'après votre profil" and sends the person to the pharmacist instead of the checkout. The pharmacist questions come pre-answered from the profile, marked "D'après votre profil", and the person confirms each one: nothing is ever skipped.

### 8. Polish pass

- Every screen checked on 360 x 740, 393 x 851 and 412 x 915, French and Arabic, light and dark, at the top and the very end of the scroll, with real touch scrolling and a CPU slowed down 4 times.
- Already found: the search bar lets the text under it show through when scrolling.
- Fix spacing to one scale, list ends clear of the tab bar, sticky bars opaque, no jump when sheets snap, smooth page changes; lighter effects (fewer blurs) on slow phones and in lite mode.
- Budget: scrolling stays above 50 frames a second on the slowed CPU; no task over 100 ms when changing screen.
- Anything the owner sends (screen recording) is added to the list.

### 9. The owner's name

- Commits are by SuvScd (suvscd@gmail.com), with no assistant trailer lines. Done for the existing history on 21 December 2026.
- The app files carry no assistant name (the `claude:search` meta in `index.html` goes). `CLAUDE.md` keeps its file name because the coding tool reads it by that name; its title no longer names the tool.

## Left to the builder

Exact layouts, motion and wording within the rules above; the brand-name and Darija word lists (marked for the team to check); how the desktop presentation journeys change to show Discover, the machine page, the full-screen code and the profile.
