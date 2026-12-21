# Adding a MEDV machine to the app

The real app (https://suvscd-io.github.io/MEDV-/) shows a machine only when it is written in `js/machines.js`.
Until then, Home says "Les machines MEDV arrivent" and the app guides people to the nearest pharmacy.
The demo at `/demo/` keeps its own example machines and is not affected.

## When to add one

Only when all of this is true:

1. The pharmacy has signed the agreement with MEDV.
2. The machine is installed inside that pharmacy and works (sale, payment, leaflet).
3. The pharmacist has chosen what the machine sells.

Never add a machine that is planned, being installed or only promised. People will walk to it.

## What to write

Open `js/machines.js` and add one entry inside the list `REAL_MACHINES = [ ... ]`:

```js
export const REAL_MACHINES = [
  { id: 'casa-maarif-1', lon: -7.6326, lat: 33.5862,
    pharmacy: 'Pharmacie ...',
    street: { fr: '12 Rue ...', ar: '12 زنقة ...' },
    area: { fr: 'Maârif, Casablanca', ar: 'المعاريف، الدار البيضاء' },
    hours: '24h', pay: ['card', 'cash'], sells: ['para', 'saline', 'thermo'] },
];
```

| Field | What it is | Rules |
|---|---|---|
| `id` | A short name that never changes | Lowercase letters, digits and dashes, for example `casa-maarif-1`. Never reuse an old one. |
| `lon`, `lat` | Where the machine is | Stand at the machine's door. In Google Maps, long press there: it shows `33.58620, -7.63260`. The first number is `lat`, the second is `lon`. Casablanca has `lat` near 33.5 and `lon` near -7.6 (a minus sign). |
| `pharmacy` | The pharmacy's name, as on its sign | Ask the pharmacist how they want it written. |
| `street` | The address in French and Arabic | Street number and name, as the pharmacy writes it. |
| `area` | Neighbourhood and town in French and Arabic | For example `Maârif, Casablanca`. |
| `hours` | When the machine sells | `'24h'`, or opening and closing time like `'20:00-08:00'` (it may cross midnight). Anything else shows "hours not known". |
| `pay` | How people pay at the machine | `['card', 'cash']`, `['card']` or `['cash']`. |
| `sells` | What the machine sells | Keys from the list below, as the pharmacist decided. |
| `service` | Out of service | Add `service: false` while it is broken or empty. Remove it when it works again. |

Keys for `sells` (from `P` in `js/kit.js`). "Questions" is how many of the pharmacist's questions the app asks before saying the
product fits (fewer when the person's profile already answers). "Demander d’abord" products carry that label: the pharmacist must agree first.

| Key | Product | Questions | Label |
|---|---|---|---|
| `para` | Paracétamol 500 mg | 4 |  |
| `saline` | Spray nasal eau de mer | 3 |  |
| `lozenge` | Pastilles pour la gorge | 3 |  |
| `antacid` | Anti-acide à croquer | 3 | Demander d’abord |
| `ors` | Réhydratation orale | 3 | Demander d’abord |
| `vitc` | Vitamine C 1000 mg | 3 |  |
| `magne` | Magnésium et vitamine B6 | 1 |  |
| `multi` | Multivitamines | 1 |  |
| `sun` | Crème solaire SPF 50 | 0 |  |
| `thermo` | Thermomètre digital | 0 |  |
| `preg` | Test de grossesse | 0 |  |
| `masks` | Masques médicaux | 0 |  |
| `gel` | Gel hydroalcoolique | 0 |  |
| `patch` | Patch chauffant dos | 0 |  |
| `plaster` | Pansements | 0 |  |
| `antisep` | Antiseptique pour la peau | 0 |  |
| `aloe` | Gel apaisant aloe vera | 0 |  |

Ibuprofen, antibiotics and codeine are never in a machine: the app always sends people to the pharmacist for them.

## Then

```bash
python3 tools/build_sw.py
```

```bash
node tools/test/real.mjs http://localhost:8000/ test-shots/
```

Open the app on a phone at the pharmacy: the machine must show on Home with its state (open, closed, out of service),
on the map, and its page must name the pharmacy. Then commit and push to `main`.

To take a machine away (the pharmacy stops), delete its entry, rebuild, test and push.
