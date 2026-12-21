# Putting MEDV on the Google Play Store

The app is a web app that can be installed (PWA). Google Play accepts it inside a small Android shell called a
Trusted Web Activity (TWA): the Play Store app opens https://suvscd-io.github.io/MEDV-/ full screen, with no browser bar.
Updates then come from GitHub Pages: push to `main` and every phone gets the new version, with no new store upload.

## Ready in this repository

- Install file `manifest.webmanifest`: name, `id`, `start_url`, `scope`, `display: standalone`, portrait, icons 192 and 512,
  a maskable 512 icon, shortcuts (Map, Doses), 4 pictures of the real app (`screens/*.webp`, 1080 x 2340).
- Works offline (`sw.js`), in French, English and Arabic, light and dark.
- Public privacy page: https://suvscd-io.github.io/MEDV-/privacy.html (French, English, Arabic). Use this address in Play Console.
- No demo in the real app: the guided buying tour lives at `/demo/` and is not part of the install.
- Tests: `node tools/test/real.mjs http://localhost:8000/ test-shots/ store` checks all of the above.

To redo the 4 pictures after a design change: `node tools/install_shots.mjs http://localhost:8000/`, then `python3 tools/build_sw.py`.

## Decisions and costs for the owner

Nothing below has been done. Each step needs the owner's yes.

1. **Google Play developer account.** 25 US dollars, paid once, on https://play.google.com/console with the owner's
   Google account and an identity check. A personal account must run a closed test with at least 12 testers for 14 days
   before the app can go public (check the current rule in Play Console when you sign up).
2. **Package name.** Chosen once, never changed. Proposal: `ma.medv.app`.
3. **Build the Android shell.** Two ways, both free:
   - PWABuilder (https://www.pwabuilder.com): paste the app address, choose Android, download the package. Easiest.
   - Bubblewrap (`npm i -g @bubblewrap/cli`, then `bubblewrap init --manifest https://suvscd-io.github.io/MEDV-/manifest.webmanifest`).
     It needs Java 17 and the Android tools on a computer. This cloud session cannot download Google's Android tools,
     so it has to run on a team computer.
   Both make a signing key. Keep the key file and its password safe and private: without it, the app can never be updated.
4. **Prove the website belongs to the app (Digital Asset Links).** Android checks a file at the root of the domain:
   `https://suvscd-io.github.io/.well-known/assetlinks.json`. The app lives at `/MEDV-/`, so this file cannot come from
   this repository. Two choices:
   - a second repository named `suvscd-io.github.io` that holds only `.well-known/assetlinks.json` (free), or
   - a domain name for MEDV (for example `medv.ma`, paid yearly) pointed at GitHub Pages, with the file in this repository.
   Without the file the app still works, but shows a browser bar at the top. PWABuilder and Bubblewrap print the file's content.
5. **Contact email.** Play Console asks for a public contact email. The privacy page sends people to the address on the store
   listing, so no address is written in the app. Choose one for the team.

## Before sending the app for review

- A pharmacist of the team reads every medicine text and dose rule (`docs/medicines.md`).
- Check the emergency numbers 141, 15 and the poison centre 0801 000 180 with an official Moroccan source.
- Try the app outdoors on two or three Android phones: position, walk to a pharmacy, offline, Arabic.
- Add the first real machines only when installed (`docs/machines.md`).

## Store listing

App name: **MEDV**. Category: **Medical**. Audience: adults (18 and over). No ads, no in-app purchases.

Short description (80 characters at most):

- FR: Le bon médicament simple, son prix officiel et la pharmacie la plus proche.
- EN: The right simple medicine, its official price and the nearest pharmacy.
- AR: الدواء البسيط المناسب، سعره الرسمي وأقرب صيدلية إليك.

Full description:

FR

> Vous avez mal à la tête, de la fièvre, le nez bouché ? Dites-le avec vos mots, en français, en arabe ou en darija.
> MEDV vous montre le médicament simple qui convient, son prix public officiel au Maroc et une notice claire, tirée de la notice officielle.
> Quelques questions du pharmacien vous disent quand il vaut mieux le voir d’abord.
>
> MEDV vous guide ensuite à pied jusqu’à la pharmacie la plus proche, rue par rue, depuis votre position.
> Les machines MEDV, installées dans des pharmacies partenaires de Casablanca-Settat, s’afficheront dans l’application dès leur installation.
>
> Prises : notez une prise, MEDV vous dit quand la suivante est possible et le maximum sur 24 heures, pour vous et vos proches.
> Aide de nuit : les numéros d’urgence, la rue où vous êtes, quand voir un médecin.
>
> Votre position, votre santé et votre profil restent sur votre téléphone. Pas de compte, pas de publicité.
> MEDV ne remplace pas un pharmacien ni un médecin. En cas de danger, appelez le 141.

EN

> A headache, a fever, a blocked nose? Say it in your own words, in French, Arabic or Darija.
> MEDV shows you the simple medicine that fits, its official public price in Morocco and a clear leaflet, taken from the official one.
> A few of the pharmacist's questions tell you when it is better to see them first.
>
> MEDV then guides you on foot to the nearest pharmacy, street by street, from where you are.
> MEDV machines, installed in partner pharmacies of Casablanca-Settat, will show in the app as soon as they are installed.
>
> Doses: log a dose, MEDV tells you when the next one is possible and the maximum in 24 hours, for you and your family.
> Night help: emergency numbers, the street you are in, when to see a doctor.
>
> Your position, your health and your profile stay on your phone. No account, no advertising.
> MEDV does not replace a pharmacist or a doctor. In danger, call 141.

AR

> صداع، حمى، أنف مسدود؟ قلها بكلماتك، بالفرنسية أو العربية أو الدارجة.
> يريك MEDV الدواء البسيط المناسب، وسعره العمومي الرسمي في المغرب، ونشرة واضحة مأخوذة من النشرة الرسمية.
> بعض أسئلة الصيدلي تخبرك متى يكون من الأفضل رؤيته أولاً.
>
> ثم يرشدك MEDV سيراً على الأقدام إلى أقرب صيدلية، شارعاً بشارع، انطلاقاً من موقعك.
> آلات MEDV، المركّبة في صيدليات شريكة بجهة الدار البيضاء سطات، ستظهر في التطبيق فور تركيبها.
>
> الجرعات: سجّل جرعة، ويخبرك MEDV متى تصبح الجرعة التالية ممكنة والحد الأقصى خلال 24 ساعة، لك ولأقاربك.
> مساعدة ليلية: أرقام الطوارئ، الشارع الذي أنت فيه، متى ترى الطبيب.
>
> موقعك وصحتك وملفك تبقى على هاتفك. لا حساب ولا إعلانات.
> لا يعوّض MEDV الصيدلي ولا الطبيب. في حالة الخطر، اتصل بالرقم 141.

## Answers for Play Console forms

**Data safety.** Everything is processed on the phone and never sent to MEDV, so under Google's rules nothing is collected or shared:

- Does the app collect or share user data? No.
- Location, health information, name: processed only on the device, not collected.
- Is data encrypted in transit? Yes (HTTPS, GitHub Pages).
- Can people ask for deletion? Yes, in the app: Profil, Tout effacer (or uninstall).
- Note for reviewers: voice search uses the phone's own speech service (Google on Android) only when the person taps the
  microphone, and the app says so before the first use. Google Maps and the calendar open only when the person taps them.

**Health apps declaration.** The app gives information on non-prescription products (from official leaflets and official
Moroccan prices) and the way to a pharmacy. It does not diagnose, does not sell, and sends people to the pharmacist or to 141
whenever there is doubt. It is not a medical device.

**Content rating.** Medical information, no violence, no user-to-user contact, no purchases, no gambling.

**Target audience.** 18 and over.

## Pictures for the listing

- Phone pictures: `screens/1-home.webp`, `2-search.webp`, `3-product.webp`, `4-walk.webp` (1080 x 2340). Play Console wants PNG or JPEG:
  convert them, for example `python3 -c "from PIL import Image; Image.open('screens/1-home.webp').save('1-home.png')"`.
- App icon 512 x 512: `icons/icon-512.png`.
- Feature graphic 1024 x 500: not made yet. It needs the logo (never redrawn) on the ink colour `#0E1133`.
