# Pharmacist screen (demo) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A demo pharmacist screen at `/pharmacien/`, linked live to the customer app in the same browser, all data labelled as examples.

**Architecture:** Plain ES modules, no build step, like the app. A shared module `js/link.js` holds every rule (levels, lanes, best-before dates, machine switch, heartbeat) and is the only code that reads or writes the pharmacist's record (`localStorage` key `medv-ph`). The app writes only `medv4`, the screen writes only `medv-ph` and `medv-ph-alive`; each listens to the browser's `storage` event for the other's key.

**Tech Stack:** HTML, CSS, ES modules, Readex Pro (self-hosted), puppeteer-core tests in `tools/test/`, Node for unit tests.

**Spec:** `docs/superpowers/specs/2026-12-20-pharmacist-dashboard-design.md`

## Global Constraints

- Every rule of `CLAUDE.md` applies: Readex Pro; ink `#0E1133`, red `#FF4658`, pink `#FFA6AC` (dark: `#FF5566`, `#FFB9BE`); red never a warning, error, end or cancel colour; logo only through `logo()` from `js/kit.js`; no emojis, no exclamation marks, no middle dots, no small capitals, no "revolutionary", "seamless", "AI-powered"; `prefers-reduced-motion` respected.
- French default, English and Arabic complete (right to left). Every visible text through `t('key')`; the screen's texts live in `js/phtext.js`, French with a no-break space (`\u00a0`) before `:` and `?`.
- Honesty: the pharmacy is "your pharmacy (example)", never named; the person deciding is "You" (`Vous`, `أنت`); no invented pharmacist, sale, number of users or result. Every example value carries the tag `Exemple`. Never say the night sale is legal or approved. Payment is a demo.
- One writer per record: the app never writes `medv-ph` or `medv-ph-alive`; the screen never writes `medv4`.
- Values: pharmacy machine `HOME = 'a'`; heartbeat every `BEAT_MS = 2000`, the screen counts as open if the heartbeat is under `ALIVE_MS = 6000`; a call or order waits `CALL_MS = 180000` (3 minutes) then is missed; sales stop above `WARM_C = 25` °C; a lane stops `EXPIRY_DAYS = 30` days before its best-before date; prescription products `LOCKED = ['ibu', 'antibio', 'codeine']` are always `no`.
- When the screen is not open, the customer app behaves exactly as today (the person filming picks the call answer, a day order prepares itself).
- After every change: `python3 tools/build_sw.py`, the tests, and looking at the screenshots in French, English and Arabic, light and dark. Do not add `test-shots/` to git.

## Review Focus

1. The screen is closed while the app waits for an answer: within `ALIVE_MS` plus 2 s the app's call shows the demo answer buttons again, and a waiting day order prepares itself (test in Task 7).
2. A broken or missing `medv-ph` record (old phone, hand-edited, private mode): every reader gets the defaults, nothing throws (test in Task 1).
3. A request already older than 3 minutes when the screen opens: it shows as missed, never as waiting, and its buttons are gone (test in Task 6).
4. Arabic: the 30 lanes keep the physical order of the glass front (A1 at top left), only the words turn right to left (test in Task 4).
5. Reduced motion: no animation runs, countdowns still change every second (test in Task 9).

---

### Task 1: Shared rules, `js/link.js`

**Files:**
- Create: `js/link.js`
- Test: `tools/test/link.mjs` (Node, fake `localStorage` on `globalThis`)

**Interfaces:**
- Consumes: `P`, `LANES`, `laneName` from `js/kit.js`.
- Produces:
  - constants `PH_KEY = 'medv-ph'`, `ALIVE_KEY = 'medv-ph-alive'`, `HOME`, `BEAT_MS`, `ALIVE_MS`, `CALL_MS`, `WARM_C`, `EXPIRY_DAYS`, `LOCKED` (values above)
  - `readPh(): Ph` with defaults `{ on: true, warm: false, lanes: {}, lv: {}, dec: {}, demo: [], log: [], ui: {} }`; `writePh(ph: Ph): void` (screen only)
  - `beat(now = Date.now()): void` (screen only); `phOpen(now = Date.now()): boolean`
  - `levelOf(k: string, ph = readPh()): 'simple' | 'ask' | 'no'`; `applyLevels(ph = readPh()): void` sets `P[k].lv` from `ph.lv` over the catalogue's own level, kept at load in `BASE_LV`
  - `HOME_LANES: { lane: string, k: string }[]` (30 entries from `LANES`); `lanesOf(k): string[]`
  - `daysLeft(lane: string, now = Date.now()): number`; `bestBefore(lane, now): Date`
  - `laneBoxes(lane: string): number` (example boxes of the lane in machine `a`)
  - `laneSells(lane: string, ph = readPh(), now = Date.now()): boolean`
  - `machineOpen(m: string, ph = readPh()): boolean`
  - `baseIn(k: string, m: string, base: number, ph = readPh(), now = Date.now()): number`
  - `decisionOf(id: string, ph = readPh()): { a: 'yes' | 'no' | 'ok' | 'call', at: number } | null`

- [ ] **Step 1: Write the failing tests** in `tools/test/link.mjs`, one `check(name, cond)` per line, exit code 1 on any failure:
  - `defaults`: with `medv-ph` unset, `readPh().on === true` and `readPh().lanes` is `{}`
  - `broken record`: `localStorage.setItem('medv-ph', '{oops')` then `readPh().on === true` (no throw)
  - `boxes add up`: for every product with a stock, the sum of `laneBoxes(l)` over `lanesOf(k)` equals `P[k].stock[0]`
  - `para split`: `lanesOf('para')` deep-equals `['A1', 'A2', 'D4']` and the boxes are `[8, 7, 7]`
  - `near expiry`: `daysLeft('D4') === 12`, `daysLeft('D5') === 24`, every other lane `> 30`; `laneSells('D4') === false`
  - `lane off`: `laneSells('A1', { ...readPh(), lanes: { A1: false } }) === false`
  - `base with defaults`: `baseIn('para', 'a', 22) === 15` (D4 near expiry), `baseIn('para', 'b', 9) === 9`
  - `machine stopped`: `baseIn('para', 'a', 22, { ...readPh(), on: false }) === 0`, same with `warm: true`; `machineOpen('a', { ...readPh(), on: false }) === false`, `machineOpen('b', { ...readPh(), on: false }) === true`
  - `levels`: `levelOf('antacid') === 'ask'`; with `lv: { antacid: 'simple' }` it is `'simple'`; with `lv: { ibu: 'simple' }` `levelOf('ibu') === 'no'`; with `lv: { para: 'no' }` `baseIn('para', 'a', 22, ph) === 0`
  - `apply levels`: after `writePh({ ...readPh(), lv: { saline: 'ask' } }); applyLevels()` `P.saline.lv === 'ask'`; after `writePh(readPh()-without-lv); applyLevels()` it is `'simple'` again
  - `heartbeat`: `beat(1000)`; `phOpen(6999) === true`, `phOpen(7001) === false`
  - `decisions`: `decisionOf('K7F29Q', { ...readPh(), dec: { K7F29Q: { a: 'ok', at: 1 } } }).a === 'ok'`, unknown id gives `null`

- [ ] **Step 2: Run** `node tools/test/link.mjs`. Expected: fails, `js/link.js` does not exist.

- [ ] **Step 3: Implement `js/link.js`.** Boxes per lane: the machine-`a` stock of the product split over its lanes in lane order, the first lanes taking the remainder (`floor(base / n) + (i < base % n ? 1 : 0)`). Best-before: `now` plus a fixed number of days per lane, `12` for `D4`, `24` for `D5`, otherwise `60 + (index * 37) % 400`. `baseIn` for `m !== HOME` returns `base`; for `HOME`, `0` if the machine is not open or the level is `no`, else the sum of `laneBoxes` over the lanes of `k` that sell. A short comment at the top says it is the only reader and writer of `medv-ph`.

- [ ] **Step 4: Run** `node tools/test/link.mjs`. Expected: `OK: link rules` and exit code 0.

- [ ] **Step 5: Commit** `js/link.js tools/test/link.mjs` ("Pharmacist screen 1/9: shared rules for the link").

### Task 2: Texts for the screen

**Files:**
- Create: `js/phtext.js` (`export const PH = { key: [fr, en, ar], ... }`)
- Modify: `js/i18n.js` (export `addTexts(o)`: `Object.assign(D, o)`), `tools/test/i18n-check.mjs` (also read `phtext.js` into the dictionary and scan `ph.js` and `link.js` for used keys)

**Interfaces:**
- Produces: `addTexts(o: Record<string, [string, string, string]>): void`; the keys every later task uses, all prefixed `ph` (for example `phTitle`, `phYourPharmacy`, `phMachine`, `phStop`, `phRestart`, `phToDecide`, `phNothing`, `phLanes`, `phProducts`, `phRecord`, `phAlerts`, `phYes`, `phNo`, `phApprove`, `phCallFirst`, `phMissed`, `phYou`, `phDemoAdd`, `phDemoWarm`, `phReset`, `phShowPhone`, `phLvSimple`, `phLvAsk`, `phLvNo`, `phLocked`, `phBestBefore`, `phNearExpiry`, `phRefill`, `phWarm`, `phTemp`, `phNoName`, `phLinked`, `phNotLinked`, `phExampleNote`). Later tasks may add keys; each addition keeps 3 languages.

- [ ] **Step 1: Add the keys as `ph` entries in `js/phtext.js`** and the hook in `js/i18n.js`; extend `i18n-check.mjs`.
- [ ] **Step 2: Run** `node tools/test/i18n-check.mjs`. Expected: `missing []`, `entries with <3 strings []`, no emoji, no middle dots, no exclamation marks, exit 0.
- [ ] **Step 3: Commit** ("Pharmacist screen 2/9: texts in three languages").

### Task 3: The page and its top: machine, temperature, one switch

**Files:**
- Create: `pharmacien/index.html` (fonts, `../css/fonts.css`, `../css/ph.css`, module `../js/ph.js`, `lang="fr" dir="ltr"`), `css/ph.css`, `js/ph.js`
- Test: `tools/test/pharma.mjs` (grows in each task; one browser, pages opened with the existing helpers from `tools/test/_browser.mjs`)

**Interfaces:**
- Consumes: Task 1, Task 2, `logo`, `icon`, `P`, `pname` from `js/kit.js`, `pack`/`PCOL` from `js/packs.js`, `t`, `setLang`, `isRTL`, `money` from `js/i18n.js`.
- Produces in `js/ph.js`: `render()` redraws everything from `readPh()` and the app's `medv4`; `readApp(): { orders: Order[], calls: Call[] }` (read only); `act(name, arg)` the single place that changes `medv-ph` (calls `writePh`, adds a `log` entry `{ at, what, arg }`, then `render()`). Language and theme of the screen are kept in `ph.ui` (default: the app's language, light).

- [ ] **Step 1: Write the failing test** `pharma.mjs` part "top": open `/pharmacien/` at 1440x900 and 390x844; assert the title text equals `t('phTitle')` in each language (`fr`, `en`, `ar`, set with the screen's own language switch), `document.dir === 'rtl'` in Arabic, the tag `Exemple` is next to the pharmacy name, a temperature `°C` shows, and no console errors. Click the machine switch: `JSON.parse(localStorage['medv-ph']).on === false`, the switch reads `t('phRestart')`; click again: `on === true`.
- [ ] **Step 2: Run** `node tools/test/pharma.mjs http://localhost:8000/ test-shots/`. Expected: fails (404 on `/pharmacien/`).
- [ ] **Step 3: Implement** the page shell: header with `logo()`, "your pharmacy (example)", the machine card (street of machine `a` from the app's places, temperature as an example reading near 22 °C that moves by at most 0.3 °C, open or stopped state, the switch), language and appearance switches, "Reset the demo" (clears `medv-ph` only, after a confirm in the page, not `window.confirm`). The heartbeat `beat()` every `BEAT_MS` while the page is visible. Desktop from 900 px: two columns (left: To decide and alerts; right: machine, products, record). Phone: one column with a sticky section switcher. Same design language as the app: type first, big titles, ink buttons, few grey cards.
- [ ] **Step 4: Run** the test. Expected: `OK` and screenshots `ph-top-<lang>-<theme>.png`; look at them.
- [ ] **Step 5: Commit** ("Pharmacist screen 3/9: page, machine card and switch").

### Task 4: Machine: the 30 lanes, switch a lane, best-before, refill list

**Files:** Modify `js/ph.js`, `css/ph.css`, `tools/test/pharma.mjs`.

**Interfaces:**
- Consumes: `HOME_LANES`, `laneBoxes`, `laneSells`, `daysLeft`, `bestBefore` (Task 1). Boxes left in a lane = `laneBoxes(lane)` minus the app's orders of machine `a` for that lane that are held or taken (`status === 'done' || until > now`).
- Produces: `act('lane', lane)` toggles `ph.lanes[lane]` between `false` and absent.

- [ ] **Step 1: Failing test** "lanes": 30 lane cells, the first cell's text starts with `A1` and is the left-most in both `fr` and `ar` (compare `getBoundingClientRect().left`); cell `D4` shows `t('phNearExpiry')`; clicking `B2` sets `lanes.B2 === false` and the cell shows as off; the refill list contains `D4` and `D5`.
- [ ] **Step 2: Run**, expect failure.
- [ ] **Step 3: Implement** the glass front as a 5 by 6 grid (`dir="ltr"` on the grid only), each cell: lane name, the product's pack colour, boxes left, best-before as a short date in the screen's language; tap opens a small sheet with the lane's details and the switch. Refill list: lanes near expiry first ("take out"), then lanes with 2 boxes or fewer ("fill").
- [ ] **Step 4: Run**, expect `OK`; look at the screenshots, Arabic included.
- [ ] **Step 5: Commit** ("Pharmacist screen 4/9: lanes, best-before dates, refill list").

### Task 5: Products: the level of each product

**Files:** Modify `js/ph.js`, `css/ph.css`, `tools/test/pharma.mjs`.

**Interfaces:**
- Consumes: `levelOf`, `LOCKED` (Task 1).
- Produces: `act('level', [k, lv])` sets `ph.lv[k]` (removes the entry when it equals the catalogue's level).

- [ ] **Step 1: Failing test** "levels": a row per product in the machine plus the 3 locked ones; choosing `Ask first` for `saline` gives `lv.saline === 'ask'`; the `ibu` row has no control and shows `t('phLocked')`; choosing `Simple` for `antacid` stores `lv.antacid === 'simple'`.
- [ ] **Step 2: Run**, expect failure.
- [ ] **Step 3: Implement** a list with the MEDV pack picture, name, the three-way control (Simple, Ask first, Not sold) and one line saying what each level does (from the plan, page 14). Locked rows say why: prescription, never in the machine.
- [ ] **Step 4: Run**, expect `OK`; look at the screenshots.
- [ ] **Step 5: Commit** ("Pharmacist screen 5/9: product levels").

### Task 6: To decide, alerts and the record

**Files:** Modify `js/ph.js`, `css/ph.css`, `tools/test/pharma.mjs`.

**Interfaces:**
- Consumes: `readApp()` (Task 3): `Call = { id, k, why, picked: string[], at, st: 'wait' | 'yes' | 'no' | 'missed' }` from `medv4.calls` (written by the app in Task 8); day orders are `medv4.orders` with `status === 'prep'` and `mach === 'a'`, id = `code`. `questions(k)` from `js/kit.js` gives the question keys that go with `picked`.
- Produces: `act('decide', [id, a])` sets `ph.dec[id] = { a, at: Date.now() }`; `act('demo')` adds an example call to `ph.demo` (shown with the tag `Exemple`, decided like the others, nothing sent to the app); `act('warm')` toggles `ph.warm`.

- [ ] **Step 1: Failing test** "decide": with `medv4.calls` holding one waiting call for `antacid` made now (`picked: ['aChild', 'aNone', 'aNoPreg']`), the To decide list shows the product, the 3 answers as question and answer, `t('phNoName')`, a countdown starting at `3:00`; clicking `t('phYes')` writes `dec[id].a === 'yes'` and the record's first line names `t('phYou')`. A second call made 4 minutes ago shows `t('phMissed')` and no buttons. A `prep` order shows `t('phApprove')` and `t('phCallFirst')`; Approve writes `dec[code].a === 'ok'`. `t('phDemoAdd')` adds a request with the tag. `t('phDemoWarm')` sets `warm === true`, the alerts show `t('phWarm')` and the machine card shows stopped.
- [ ] **Step 2: Run**, expect failure.
- [ ] **Step 3: Implement** the To decide list (newest first, countdown every second), alerts (too warm, lanes near expiry, missed calls counted), and the record: the app's sales of machine `a`, the screen's decisions and changes from `ph.log`, and example temperature readings every 30 minutes of the night, each with time; example lines carry the tag. Alerts use ink, outlines and icons, never red.
- [ ] **Step 4: Run**, expect `OK`; look at the screenshots.
- [ ] **Step 5: Commit** ("Pharmacist screen 6/9: requests, alerts, record").

### Task 7: The app follows the pharmacist's settings

**Files:** Modify `js/screens.js` (`stockOf`, `machRow`, the place sheet, the product page's stock rows, `checkout`), `js/map.js` (`heroId`), `js/app.js` (`start`: `applyLevels()`, `storage` listener), `js/text.js` (new app keys: machine paused, "Ask first" reason). Test: `tools/test/pharma.mjs`.

**Interfaces:**
- Consumes: `applyLevels`, `baseIn`, `machineOpen`, `readPh`, `PH_KEY` (Task 1).
- Produces: in the app, `stockOf(k, m)` = `max(0, baseIn(k, m, baseStock(k, m)) - held or taken)`; `heroId()` skips a machine that is not open; an `Ask first` product always ends its questions with the pharmacist call (`res` kind `ask`, reason `whyLevel`); a stopped machine shows `t('machPaused')` on its row, place sheet and product stock rows and is never chosen at checkout. On a `storage` event for `PH_KEY`: `applyLevels()` then `API.rerender()` (not on map screens while a walk is running).

- [ ] **Step 1: Failing test** "app follows": two pages in one browser (app at 390x844, screen at 1440x900). Screen: stop the machine; app (after the event): the product page of `para` shows machine `a` paused, Home's hero machine is not `a`. Screen: restart, set `saline` to Ask first; app: choosing saline and answering all questions with "no problem" lands on the call screen. Screen: switch off `A1` and `A2`; app: `para` in machine `a` shows `0`.
- [ ] **Step 2: Run**, expect failure.
- [ ] **Step 3: Implement** the changes listed under Interfaces.
- [ ] **Step 4: Run** `pharma.mjs`, then `journey.mjs`, `phones.mjs`, `back.mjs`. Expected: all `OK` (the default stock of para in machine `a` is now 15, the near-expiry lane).
- [ ] **Step 5: Commit** ("Pharmacist screen 7/9: the app follows the pharmacist's settings").

### Task 8: Live requests between the app and the screen

**Files:** Modify `js/screens.js` (the `res` ask button passes `{ x: k, why, picked }` to `call`; the `call` screen; the `pass` preparation), `js/state.js` (`calls: []` in the defaults), `js/text.js`. Test: `tools/test/pharma.mjs`.

**Interfaces:**
- Consumes: `phOpen`, `decisionOf`, `CALL_MS`, `ALIVE_KEY` (Task 1); the screen's decisions (Task 6).
- Produces: the app's call screen, when `phOpen()`, adds `{ id, k, why, picked, at: Date.now(), st: 'wait' }` to `S.calls` (id: 8 random letters and digits) and shows "waiting for the pharmacist" with the time left; on `dec[id]` it sets `st` and replaces itself with `res` `yes` or `advice`; after `CALL_MS` it sets `missed` and shows `advice` with the pharmacy on duty. When `phOpen()` is false at any point, it shows today's demo answer buttons. The pass, for a `prep` order when `phOpen()`, waits for `dec[code]`: `ok` runs today's three preparation steps, `call` shows "the pharmacist will call you" and keeps waiting.

- [ ] **Step 1: Failing test** "live": app asks for antacid (child), screen shows the call within 3 s, Yes on the screen, the app shows the `yes` result within 3 s. Day scenario: the app orders saline, the screen shows it to approve, Approve, the app's pass shows ready. Close the screen's page while a call waits: within 8 s the app shows the demo answer buttons (Review Focus 1).
- [ ] **Step 2: Run**, expect failure.
- [ ] **Step 3: Implement** as listed under Interfaces.
- [ ] **Step 4: Run** `pharma.mjs`, `journey.mjs`, `back.mjs`. Expected: all `OK`.
- [ ] **Step 5: Commit** ("Pharmacist screen 8/9: live requests both ways").

### Task 9: Side by side, offline, phone sizes, documents

**Files:** Modify `js/ph.js`, `css/ph.css` ("Show the customer's phone": the app in a phone frame, an `iframe` of `../?launch=0`, from 1100 px wide), `js/app.js` and `js/i18n.js` (desktop panel: a link to `pharmacien/`, key `j12`), `tools/build_sw.py` (adds `pharmacien/` to the cached files; a page request offline answers with its own cached page before falling back to the app), `tools/test/offline.mjs` (offline `/pharmacien/` shows `t('phTitle')`), `tools/test/phones.mjs` (the screen at 360x780 and 412x915, FR and AR: 44 px targets, cut text, overflow), `CLAUDE.md`, `README.md` (what the screen is, how the link works, the new test, remove "not started" from Known gaps).

- [ ] **Step 1: Failing tests**: offline part, phone sizes part, and in `pharma.mjs` "side by side": at 1920x1080 the phone frame shows, a call made inside the frame appears in the To decide list. With reduced motion emulated, no animation is running (`document.getAnimations().length === 0` after 1 s) and the countdown text changes within 2 s (Review Focus 5).
- [ ] **Step 2: Run**, expect failures.
- [ ] **Step 3: Implement** as listed.
- [ ] **Step 4: Run** `python3 tools/build_sw.py`, then every test: `link`, `pharma`, `i18n-check`, `journey`, `desktop`, `phones`, `back`, `launch`, `offline`, `fallback`. Expected: all `OK`. Look at the screenshots in French, English and Arabic, light and dark, phone and desktop.
- [ ] **Step 5: Commit** ("Pharmacist screen 9/9: side by side, offline, phone sizes, documents") and push to `main`.
