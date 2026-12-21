# Medicine information in the MEDV demo: sources

Read on 20 December 2026. Not yet checked by a pharmacist of the team: please check every line before the videos.
The app shows a short summary (`js/leaflets.js`). The leaflet in the box always comes first.

## Medicines (official leaflet and official Moroccan price)

Leaflet: official French patient leaflet (notice) of a product with the same substance and dose, from the public
medicines database of the French agency ANSM. Price: official public price in Morocco (PPV) from the list of the
Moroccan medicines agency AMMPS (https://www.ammps.gov.ma/recherche-medicaments). The price can change with the brand.

| App product | Substance and dose | Leaflet used (notice date) | Price in the app (AMMPS reference) |
|---|---|---|---|
| Paracetamol 500 mg, box of 20 | paracetamol 500 mg | DOLIPRANE 500 mg, comprimé, CIS 63368332 (25/08/2025) | 9.60 DH, DOLIPRANE 500 mg comprimé sécable, box of 20. Other brands, box of 20: 9.30 to 9.50 DH |
| Throat lozenges, honey and lemon, box of 24 | amylmetacresol 0.6 mg, 2,4-dichlorobenzyl alcohol 1.2 mg | STREPSILS MIEL CITRON, pastille à sucer, CIS 62009928 (17/12/2021) | 61.70 DH, STREPSILS MIEL CITRON, box of 24 |
| Chewable antacid, box of 40 | aluminium hydroxide 400 mg, magnesium hydroxide 400 mg | MAALOX MAUX D'ESTOMAC 400 mg/400 mg, comprimé à croquer, CIS 62245483 (01/07/2023) | 22.80 DH, NEUTRAL 400 mg/400 mg, box of 40 |
| Vitamin C 1000 mg, 20 effervescent tablets | ascorbic acid 1000 mg | VITAMINE C UPSA EFFERVESCENTE 1000 mg, CIS 63509669 (25/08/2025) | 24.80 DH, VITAMINE C 1000, box of 20 (VITA C 1000: 25.10 DH) |
| Skin antiseptic, 45 ml | hexamidine 0.1 % (contains alcohol) | HEXOMEDINE 1 POUR MILLE, solution pour application cutanée, CIS 69323760 (20/06/2023) | 13.10 DH, HEXOMEDINE, bottle of 45 ml |

Leaflet links: `https://base-donnees-publique.medicaments.gouv.fr/medicament/<CIS>/extrait`

## Changes made after reading the official sources

- Paracetamol: box of 20 (the usual box in Morocco), price 9.60 DH instead of the old example 15 DH.
- Lozenges: pregnancy or breastfeeding now stops the purchase (the leaflet says not advised in pregnancy, must not be used when breastfeeding).
- Antacid: Rennie is listed by AMMPS as not sold in Morocco, so the app uses aluminium and magnesium hydroxide (sold as NEUTRAL).
- Magnesium B6: the MAGNE B6 tablet is listed by AMMPS as withdrawn in Morocco, and the medicine is only for a lack of magnesium confirmed by a doctor. The app now shows a food supplement, with general advice only.
- Antiseptic: the chlorhexidine sprays are not sold in Morocco (AMMPS). The app uses hexamidine 0.1 % (HEXOMEDINE), which contains alcohol (the old "alcohol-free" text was removed).
- Vitamin C: for adults and children over 15, one tablet a day at most, not late in the day, one month at most.

## Other products (no official leaflet or price)

Saline nose spray, oral rehydration salts, magnesium and multivitamin supplements, sun cream, thermometer, pregnancy test,
masks, hand gel, heat patch, plasters, aloe vera gel: general advice written by the MEDV team, which sends people to the
leaflet in the box. Prices are indicative, to be confirmed by the pharmacy.

## Dose guard (when the next dose is possible)

`DOSE` in `js/leaflets.js`. Only the numbers below, all from the official texts of the same products. Nothing is estimated.
The guard counts the doses of the last 24 hours on the phone. It warns when a dose would be too early or over the maximum,
but a dose already taken can still be logged (then the app shows the poison centre and 141).

| Product | Who | Most at once | At least between doses | Most in 24 hours | Source |
|---|---|---|---|---|---|
| Paracetamol 500 mg | Adult, or child from 50 kg | 2 tablets (1 first, 2 only if 1 does not help) | 4 h | 6 tablets (3 g) | DOLIPRANE 500 mg patient leaflet |
| Paracetamol 500 mg | Child 41 to 49 kg | 1 tablet | 4 h | 6 tablets | same |
| Paracetamol 500 mg | Child 27 to 40 kg | 1 tablet | 6 h | 4 tablets | same |
| Throat lozenges | Adult, child over 6 | 1 lozenge | 2 h ("2 to 3 hours") | 6 lozenges | STREPSILS MIEL CITRON, summary of product characteristics 4.2 |
| Chewable antacid | Adult, teenager from 15 | 2 tablets | none given | 6 doses, 12 tablets | MAALOX 400 mg/400 mg, 4.2. Also 4.5: at least 2 hours between an antacid and any other medicine by mouth |
| Vitamin C 1000 mg | Adult, child over 15 | 1 tablet | none given | 1 tablet, not late in the day | VITAMINE C UPSA 1000 mg, 4.2 |

The paracetamol leaflet also says: liver problems, daily alcohol or Gilbert's syndrome, 4 tablets (2 g) a day at most.
The app shows this as a note; it does not ask about it.

## Night help (emergency numbers)

Shown on the Night help screen (`SCR.help` in `js/screens.js`). Please check them with an official Moroccan source before the videos:
I could not open an official Moroccan site from the build machine. Numbers and where they were found (20 December 2026):

- 141: SAMU, medical emergencies ("Allô SAMU 141", launched by the Ministry of Health in March 2020; reported by Medias24 and Morocco World News).
- 15: Civil Protection (accident, fire, rescue), as listed in the Marhaba 2026 emergency contacts of the Mohammed V Foundation.
- 0801 000 180: Centre Anti Poison et de Pharmacovigilance du Maroc (CAPM), its "numéro économique", answered day and night
  (CAPM publications; Medias24, 2017). The CAPM also lists an emergency line, 05 37 68 64 64. Website: www.capm.ma.

The signs that need a doctor are the danger signs already asked before every medicine (question "Is any of these happening now?"),
plus "not better, or worse, despite the medicine" (lozenge and antacid leaflets) and "too much medicine taken".

Pharmacies on duty (version 6): the app no longer shows any invented pharmacy on duty. Night help shows the 3 nearest real
pharmacies from open data (hours not checked, not partners) and this sentence, to check with a pharmacist of the team:
"La liste des pharmacies de garde est affichée sur la porte des pharmacies. Le 141 et le 15 répondent aussi la nuit."

## Search words (to check by the team)

The search (`js/find.js`) understands product names in French, English and Arabic, brand names and the words people use
for what they feel. The team should check these lists, above all the Darija words, and add the words they hear.

Brand names point to our box only when the brand has the same substance and the same dose (see the table above):

| Our product | Brand names that find it |
|---|---|
| Paracetamol 500 mg | Doliprane, Efferalgan, Dafalgan, Panadol |
| Throat lozenges | Strepsils |
| Chewable antacid | Maalox, Neutral |
| Vitamin C 1000 mg | Upsa |
| Skin antiseptic | Hexomedine |
| Saline nose spray | Physiomer, Stérimar |
| Never in the machine: ibuprofen | Advil, Brufen, Nurofen, Spedifen |
| Never in the machine: antibiotics | Augmentin, Amoxil, Clamoxyl |
| Never in the machine: codeine | Codoliprane |

Symptom words in Darija (Arabic and Latin letters): fever سخانة, سخونية, skhana; head راس; cough كحة, كحبة, kohba; cold الرواح, rwah;
flu الكريب; nose نيف; belly or stomach الكرش, kerch; bowels المصارن; back الضهر, dhar; tired عيان, العيا, 3yan.
The full lists, with French, English and Arabic, are `SYMW` in `js/find.js`.

Pain in general: "mal", "douleur", "pain", "ache", وجع, ألم and the Darija كيضرني (kaydarni, "it hurts me"), typed alone, show the four
kinds of pain the machine helps with (head and fever, nose and throat, stomach, back); the next word narrows it ("mal au v" finds the stomach).
The list is `PAIN` in `js/find.js`.

Voice search uses the phone's own speech service (in Chrome on Android, Google's). MEDV never receives the voice, only the text,
which stays on the phone. The app says so before the first use.
