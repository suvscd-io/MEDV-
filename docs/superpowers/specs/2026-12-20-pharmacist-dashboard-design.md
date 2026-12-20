# Pharmacist screen (demo), linked to the customer app

Date: 20 December 2026. Approved by the project owner in conversation ("Linked, as designed").

## Intent

The second part of the plan: a demo of the screen the partner pharmacist uses, at `/pharmacien/`.
It shows the jury, and later real pharmacists in the planned meetings, that the pharmacist keeps control of every sale
(the plan names "losing the role of adviser" and unclear rules as their main fears, pages 14, 15 and 27).
It is linked to the customer app: an order or an "Ask first" request made in the app appears on the pharmacist screen,
and the pharmacist's answer comes back to the app, live, on the same computer. All data are examples and say so.

## Goals

- A page at `/pharmacien/`, same look as the app (Readex Pro, ink, red accent, light and dark, French default, English and
  Arabic complete). Works on a phone and on a computer.
- Top: the example machine of "your pharmacy" (machine `a`, Rue de l'Atlas, labelled Exemple), its temperature, and one
  switch to stop the whole machine.
- To decide: "Ask first" requests (medicine and the customer's answers, never a name) with Yes / No, a 3-minute limit, then
  "missed" (the customer is sent to the pharmacy on duty); daytime orders with Approve / Call first.
- Machine: the 30 lanes laid out like the glass front (6 shelves of 5), boxes left, best-before date; switch one lane off.
  A lane within 30 days of its best-before date stops selling by itself; a refill list.
- Products: the pharmacist sets the level of each product (Simple, Ask first, Not sold). Prescription medicines
  (ibuprofen, antibiotics, codeine) stay locked as Not sold.
- Alerts and record: the plan's rules shown as alerts (too warm above 25 °C stops all sales, near expiry, missed calls),
  and a dated list of sales, decisions and temperatures. The person deciding is "You", never an invented pharmacist.
- A demo control adds an example request and simulates "too warm", so the screen can be filmed without the app.
- Desktop: the customer's phone (the real app) can show beside the pharmacist screen, so one window films both sides.

## Non-goals

Real accounts or login, real payments or money transfers, real machines, recalls, alarms for forced doors, network cuts,
refusing a second box in the same night, any server. These stay in the plan, not in the demo.

## Anti-goals (a failure even if it works)

- Anything that looks like a real pharmacy, a real pharmacist, real sales or real customers.
- Any text saying the night sale is legal or approved.
- Red used as a warning or error colour.
- The customer app getting worse when the pharmacist screen is not open: then it keeps today's demo behaviour.

## Approaches

1. Linked through the browser's own storage (picked). Both pages are on the same site, so they share the browser's
   storage. The app keeps writing only its own record (`medv4`); the pharmacist screen writes only its own (`medv-ph`).
   Each listens for changes to the other's (`storage` event) and redraws. No server, works offline, honest: it is one
   computer. Cost: works only in the same browser on the same computer, which is how it is filmed.
2. Separate screen with example data only. Simpler, but the video cannot show an order travelling from the customer to the
   pharmacist and back. Not picked by the owner.
3. A small server to link two devices (a phone and a laptop). Would need hosting, a cost and data leaving the phone. Against
   the rules of the project (ask before spending money, the position and data stay on the phone). Not considered further.

## How it is built (my calls, stated to the owner in a line each)

- Files: `pharmacien/index.html`, `js/ph.js` (the screen), `css/ph.css`, `js/phtext.js` (its texts, 3 languages, added to
  `t()` through a small hook in `js/i18n.js`), `js/link.js` (shared by the app and the screen: reads and writes `medv-ph`,
  lanes of machine `a`, boxes per lane, best-before dates, levels, machine and lane switches, "is the pharmacist screen open").
- One writer per record: the app never writes `medv-ph`, the screen never writes `medv4`. The screen also writes a
  heartbeat every 2 seconds in its own key (`medv-ph-alive`); the app treats the screen as open if the heartbeat is under
  6 seconds old.
- In the app, when the screen is open: the pharmacist call waits for the screen's answer (Yes, No, or missed after 3 minutes);
  a daytime order waits for Approve. When the screen is not open: today's behaviour (the person filming picks the answer,
  the order prepares itself).
- In the app, always (the pharmacist's settings stay until "Reset the demo"): levels replace the catalogue's (an "Ask first"
  product always ends with a pharmacist call; "Not sold" shows "not in the machine"); a lane switched off or past its
  date removes its boxes from the stock of machine `a`; a stopped machine (switch, or too warm) shows as paused by the
  pharmacy, sells nothing, and Home points to the nearest open machine.
- Example data: best-before dates per lane are fixed examples (a few within 30 days, to show the rule); the temperature is an
  example reading around 22 °C; the record mixes the demo's own events with a few entries labelled Exemple.
- Desktop (900 px and wider): the screen in two columns (To decide and alerts beside the machine); "Show the customer's
  phone" puts the app in a phone frame beside it (same site, so the link works inside one window). The app's desktop panel
  gets a link to the pharmacist screen.
- Offline: `tools/build_sw.py` caches the new page and its address `pharmacien/`; going to `/pharmacien/` offline opens it
  (today any page falls back to the app).
- Tests: `tools/test/pharma.mjs` (the link both ways, every control, French, English, Arabic, light and dark, no errors,
  screenshots), the phone sizes check extended to the screen, the texts check extended to `js/phtext.js`, then every
  existing test.

## Left to the builder

Exact layout, motion and wording inside these rules; icons drawn like the app's; how the lanes grid looks at phone width.
