// Simple leaflets in the app, written by the MEDV team from official sources. The leaflet in the box always comes first.
// Medicines: summary of the official French patient leaflet (notice) of a product with the same substance and the same dose,
// from the public medicines database (base-donnees-publique.medicaments.gouv.fr, ANSM). Price: official public price in
// Morocco (PPV) from the Moroccan medicines agency (AMMPS, www.ammps.gov.ma), read on 20 December 2026.
// Other products (devices, cosmetics, food supplements) have no official leaflet or price: general advice only.
// Not yet checked by a pharmacist of the team. Sources and dates are listed in docs/medicines.md.
// Each text is [French, English, Arabic].

const BDPM = cis => `https://base-donnees-publique.medicaments.gouv.fr/medicament/${cis}/extrait`;
export const PRICE_SRC = 'https://www.ammps.gov.ma/recherche-medicaments';

export const LEAF = {
  para: {
    ref: 'DOLIPRANE 500 mg, comprimé', date: '25/08/2025', url: BDPM('63368332'),
    ppv: 'DOLIPRANE 500 mg, comprimé sécable, boîte de 20',
    act: ['Paracétamol 500 mg par comprimé', 'Paracetamol 500 mg per tablet', 'باراسيتامول 500 ملغ في كل قرص'],
    card: [
      [['1 à 2', '1 to 2', '1 إلى 2'], ['comprimés par prise', 'tablets each time', 'قرص في كل جرعة']],
      [['4 h', '4 h', '4 س'], ['au moins entre deux prises', 'at least between two doses', 'على الأقل بين جرعتين']],
      [['6', '6', '6'], ['comprimés par jour au plus, soit 3 g', 'tablets a day at most, so 3 g', 'أقراص في اليوم كحد أقصى، أي 3 غ']],
      [['3 j', '3 d', '3 أيام'], ['au plus pour la fièvre, 5 jours pour la douleur', 'at most for fever, 5 days for pain', 'كحد أقصى للحمى، و5 أيام للألم']]
    ],
    use: ['Fait baisser la fièvre et calme les douleurs légères à modérées : maux de tête, état grippal, dents, courbatures, règles douloureuses. Pour l’adulte et l’enfant à partir de 27 kg, environ 8 ans.',
      'Brings down fever and eases mild to moderate pain: headache, flu-like illness, toothache, aches, period pain. For adults and children from 27 kg, about 8 years old.',
      'يخفض الحمى ويخفف الآلام الخفيفة إلى المتوسطة: الصداع، أعراض الزكام، ألم الأسنان، آلام الجسم، آلام الدورة الشهرية. للبالغين وللأطفال من 27 كغ، أي حوالي 8 سنوات.'],
    how: [
      ['Avalez le comprimé tel quel avec un verre d’eau.', 'Swallow the tablet whole with a glass of water.', 'ابلع القرص كما هو مع كوب من الماء.'],
      ['Adulte et enfant à partir de 50 kg : 1 comprimé. Prenez-en 2 seulement si 1 ne soulage pas.', 'Adults and children from 50 kg: 1 tablet. Take 2 only if 1 does not help.', 'البالغون والأطفال من 50 كغ: قرص واحد. خذ قرصين فقط إذا لم يكفِ قرص واحد.'],
      ['Enfant de 27 à 40 kg : 1 comprimé, 6 heures entre deux prises, 4 par jour au plus. De 41 à 49 kg : 1 comprimé, 4 heures entre deux prises, 6 par jour au plus.', 'Child from 27 to 40 kg: 1 tablet, 6 hours between doses, 4 a day at most. From 41 to 49 kg: 1 tablet, 4 hours between doses, 6 a day at most.', 'طفل من 27 إلى 40 كغ: قرص واحد، 6 ساعات بين جرعتين، و4 أقراص في اليوم كحد أقصى. من 41 إلى 49 كغ: قرص واحد، 4 ساعات بين جرعتين، و6 أقراص في اليوم كحد أقصى.'],
      ['Beaucoup de médicaments contiennent du paracétamol. N’en prenez pas deux en même temps : trop de paracétamol abîme le foie.', 'Many medicines contain paracetamol. Never take two of them together: too much paracetamol harms the liver.', 'أدوية كثيرة تحتوي على الباراسيتامول. لا تأخذ دواءين منها معاً: الكثير من الباراسيتامول يضر الكبد.'],
      ['Maladie du foie, alcool tous les jours ou syndrome de Gilbert : jamais plus de 2 g, soit 4 comprimés, par jour.', 'Liver problems, daily alcohol or Gilbert’s syndrome: never more than 2 g, so 4 tablets, a day.', 'قصور الكبد أو شرب الكحول يومياً أو متلازمة جيلبرت: لا تتجاوز أبداً 2 غ، أي 4 أقراص، في اليوم.']
    ],
    never: [
      ['Allergie au paracétamol ou à un autre composant', 'Allergy to paracetamol or to another ingredient', 'حساسية من الباراسيتامول أو من مكون آخر'],
      ['Maladie grave du foie', 'Serious liver disease', 'مرض خطير في الكبد']
    ],
    ask: [
      ['Adulte de moins de 50 kg, ou personne âgée', 'An adult under 50 kg, or an older person', 'شخص بالغ وزنه أقل من 50 كغ، أو شخص مسن'],
      ['Maladie des reins ou du foie', 'Kidney or liver disease', 'مرض في الكلى أو الكبد'],
      ['Alcool régulier, ou arrêt récent de l’alcool', 'Regular alcohol, or alcohol stopped recently', 'شرب الكحول بانتظام، أو التوقف عنه مؤخراً'],
      ['Jeûne, malnutrition, perte de poids ou déshydratation', 'Fasting, poor nutrition, weight loss or dehydration', 'الصيام أو سوء التغذية أو فقدان الوزن أو الجفاف'],
      ['Déficit en G6PD ou syndrome de Gilbert', 'G6PD deficiency or Gilbert’s syndrome', 'نقص إنزيم G6PD أو متلازمة جيلبرت'],
      ['Un traitement contre la coagulation, ou de la flucloxacilline', 'A blood thinner, or flucloxacillin', 'دواء مضاد للتخثر، أو الفلوكلوكساسيلين']
    ],
    preg: ['Possible pendant la grossesse et l’allaitement si besoin : la dose la plus faible, le moins longtemps possible. Demandez conseil avant.', 'Can be used in pregnancy and breastfeeding if needed: the lowest dose, for the shortest time. Ask for advice first.', 'يمكن استعماله عند الحاجة أثناء الحمل والرضاعة: أقل جرعة ولأقصر مدة. اطلبي النصيحة قبل ذلك.'],
    stop: [
      ['Rougeur, boutons ou éruption sur la peau', 'Redness, spots or a rash on the skin', 'احمرار أو حبوب أو طفح على الجلد'],
      ['Gonflement du visage ou du cou, souffle court, malaise', 'Swelling of the face or neck, short of breath, fainting', 'انتفاخ الوجه أو العنق، ضيق في التنفس، إغماء'],
      ['Taches de sang sous la peau, saignement du nez ou des gencives', 'Blood spots under the skin, bleeding from the nose or gums', 'بقع دموية تحت الجلد، نزيف من الأنف أو اللثة']
    ],
    side: ['Rares : diarrhée, douleur au ventre.', 'Rare: diarrhoea, stomach pain.', 'نادراً: إسهال، ألم في البطن.'],
    keep: ['Hors de la vue et de la portée des enfants. Pas de précaution particulière de conservation.', 'Out of the sight and reach of children. No special storage needed.', 'بعيداً عن أنظار الأطفال ومتناولهم. لا يحتاج إلى شروط حفظ خاصة.'],
    over: ['Arrêtez et appelez tout de suite un médecin ou les urgences, même sans signe : un surdosage peut être mortel.', 'Stop and call a doctor or emergency services at once, even with no signs: an overdose can kill.', 'توقف واتصل فوراً بطبيب أو بالإسعاف، حتى دون أعراض: الجرعة الزائدة قد تكون قاتلة.']
  },

  lozenge: {
    ref: 'STREPSILS MIEL CITRON, pastille à sucer', date: '17/12/2021', url: BDPM('62009928'),
    ppv: 'STREPSILS MIEL CITRON, boîte de 24',
    act: ['Amylmétacrésol 0,6 mg et alcool 2,4-dichlorobenzylique 1,2 mg par pastille', 'Amylmetacresol 0.6 mg and 2,4-dichlorobenzyl alcohol 1.2 mg per lozenge', 'أميلميتاكريزول 0,6 ملغ وكحول 2,4-ثنائي كلوروبنزيل 1,2 ملغ في كل قرص'],
    card: [
      [['1', '1', '1'], ['pastille par prise', 'lozenge each time', 'قرص في كل مرة']],
      [['3 à 6', '3 to 6', '3 إلى 6'], ['pastilles par jour', 'lozenges a day', 'أقراص في اليوم']],
      [['5 j', '5 d', '5 أيام'], ['au plus', 'at most', 'كحد أقصى']]
    ],
    use: ['Mal de gorge peu intense et sans fièvre. Pour l’adulte et l’enfant de plus de 6 ans.', 'A mild sore throat without fever. For adults and children over 6.', 'التهاب حلق خفيف دون حمى. للبالغين وللأطفال فوق 6 سنوات.'],
    how: [
      ['Sucez lentement la pastille, sans la croquer ni l’avaler. Espacez les prises.', 'Suck the lozenge slowly, without chewing or swallowing it. Space out the doses.', 'مص القرص ببطء دون مضغه أو بلعه. باعد بين المرات.'],
      ['De préférence loin des repas.', 'Preferably away from meals.', 'يفضل بعيداً عن الوجبات.'],
      ['Pas mieux après 3 jours, ou c’est pire : voyez un médecin.', 'No better after 3 days, or worse: see a doctor.', 'لا تحسن بعد 3 أيام، أو ازداد الأمر سوءاً: راجع الطبيب.']
    ],
    never: [
      ['Allergie à l’un des composants', 'Allergy to any ingredient', 'حساسية من أحد المكونات'],
      ['Enfant de moins de 6 ans', 'A child under 6', 'طفل أقل من 6 سنوات']
    ],
    ask: [
      ['Fièvre, crachats sales, mal pour avaler : voyez un médecin', 'Fever, dirty phlegm, pain when swallowing: see a doctor', 'حمى، بلغم ملوث، ألم عند البلع: راجع الطبيب'],
      ['Diabète : 0,98 g de glucose et 1,44 g de saccharose par pastille', 'Diabetes: 0.98 g of glucose and 1.44 g of sucrose per lozenge', 'السكري: 0,98 غ من الغلوكوز و1,44 غ من السكروز في كل قرص'],
      ['Intolérance à certains sucres, ou allergie au blé', 'Intolerance to some sugars, or wheat allergy', 'عدم تحمل بعض السكريات، أو حساسية من القمح']
    ],
    preg: ['Déconseillé pendant la grossesse. À ne pas utiliser pendant l’allaitement.', 'Not recommended in pregnancy. Do not use while breastfeeding.', 'لا يُنصح به أثناء الحمل. لا يُستعمل أثناء الرضاعة.'],
    stop: [
      ['Éruption, urticaire, gonflement du visage ou de la gorge', 'Rash, hives, swelling of the face or throat', 'طفح جلدي أو شرى أو انتفاخ الوجه أو الحلق'],
      ['Difficulté à respirer, ou malaise', 'Trouble breathing, or fainting', 'صعوبة في التنفس أو إغماء']
    ],
    keep: ['Hors de la vue et de la portée des enfants. À 25 °C au plus.', 'Out of the sight and reach of children. At 25 °C or below.', 'بعيداً عن أنظار الأطفال ومتناولهم. في درجة حرارة لا تتجاوز 25 °م.'],
    over: ['Signe inhabituel : demandez conseil à un médecin ou un pharmacien.', 'Any unusual sign: ask a doctor or a pharmacist.', 'عند ظهور أي علامة غير عادية: استشر طبيباً أو صيدلياً.']
  },

  antacid: {
    ref: 'MAALOX MAUX D’ESTOMAC HYDROXYDE D’ALUMINIUM/HYDROXYDE DE MAGNESIUM 400 mg/400 mg, comprimé à croquer', date: '01/07/2023', url: BDPM('62245483'),
    ppv: 'NEUTRAL 400 mg/400 mg, comprimé à croquer, boîte de 40',
    act: ['Hydroxyde d’aluminium 400 mg et hydroxyde de magnésium 400 mg par comprimé', 'Aluminium hydroxide 400 mg and magnesium hydroxide 400 mg per tablet', 'هيدروكسيد الألومنيوم 400 ملغ وهيدروكسيد المغنيسيوم 400 ملغ في كل قرص'],
    card: [
      [['1 à 2', '1 to 2', '1 إلى 2'], ['comprimés quand ça brûle', 'tablets when it burns', 'قرص عند الحرقة']],
      [['6', '6', '6'], ['prises par jour au plus, soit 12 comprimés', 'doses a day at most, so 12 tablets', 'مرات في اليوم كحد أقصى، أي 12 قرصاً']],
      [['10 j', '10 d', '10 أيام'], ['au plus', 'at most', 'كحد أقصى']]
    ],
    use: ['Brûlures d’estomac et remontées acides. Pour l’adulte et l’adolescent à partir de 15 ans.', 'Heartburn and acid coming back up. For adults and teenagers from 15.', 'حرقة المعدة وارتجاع الحموضة. للبالغين وللمراهقين من 15 سنة.'],
    how: [
      ['Sucez ou croquez le comprimé au moment de la brûlure.', 'Suck or chew the tablet when the burning starts.', 'مص القرص أو امضغه عند الشعور بالحرقة.'],
      ['Ne le prenez pas en même temps qu’un autre médicament.', 'Do not take it at the same time as another medicine.', 'لا تأخذه في نفس الوقت مع دواء آخر.'],
      ['Pas mieux après 10 jours : n’augmentez pas la dose, demandez conseil.', 'No better after 10 days: do not take more, ask for advice.', 'لا تحسن بعد 10 أيام: لا تزد الجرعة واطلب النصيحة.']
    ],
    never: [
      ['Allergie à l’un des composants', 'Allergy to any ingredient', 'حساسية من أحد المكونات'],
      ['Maladie grave des reins', 'Serious kidney disease', 'مرض خطير في الكلى']
    ],
    ask: [
      ['Perte de poids, mal pour avaler, gêne au ventre qui dure', 'Weight loss, trouble swallowing, stomach discomfort that lasts', 'فقدان الوزن، صعوبة في البلع، انزعاج في البطن يستمر'],
      ['Premiers troubles de digestion, ou troubles qui changent', 'Digestion problems for the first time, or that have changed', 'مشاكل هضم لأول مرة، أو مشاكل تغيرت مؤخراً'],
      ['Maladie des reins ou dialyse', 'Kidney disease or dialysis', 'مرض في الكلى أو غسيل الكلى'],
      ['Un traitement pour le cœur, du fer, la thyroïde, un antibiotique ou un autre médicament', 'A medicine for the heart, iron, thyroid, an antibiotic or another medicine', 'دواء للقلب أو الحديد أو الغدة الدرقية أو مضاد حيوي أو دواء آخر']
    ],
    preg: ['Grossesse : seulement sur conseil d’un médecin. Allaitement : possible.', 'Pregnancy: only on a doctor’s advice. Breastfeeding: possible.', 'الحمل: فقط بنصيحة الطبيب. الرضاعة: ممكن.'],
    stop: [
      ['Boutons, urticaire, gonflement du visage ou du cou', 'Spots, hives, swelling of the face or neck', 'حبوب أو شرى أو انتفاخ الوجه أو العنق'],
      ['Difficulté à respirer, ou malaise', 'Trouble breathing, or fainting', 'صعوبة في التنفس أو إغماء']
    ],
    side: ['Diarrhée ou constipation, douleur au ventre.', 'Diarrhoea or constipation, stomach pain.', 'إسهال أو إمساك، ألم في البطن.'],
    keep: ['Hors de la vue et de la portée des enfants. Pas de précaution particulière de conservation.', 'Out of the sight and reach of children. No special storage needed.', 'بعيداً عن أنظار الأطفال ومتناولهم. لا يحتاج إلى شروط حفظ خاصة.'],
    over: ['Appelez tout de suite un médecin ou un pharmacien.', 'Call a doctor or a pharmacist at once.', 'اتصل فوراً بطبيب أو صيدلي.']
  },

  vitc: {
    ref: 'VITAMINE C UPSA EFFERVESCENTE 1000 mg, comprimé effervescent', date: '25/08/2025', url: BDPM('63509669'),
    ppv: 'VITAMINE C 1000, comprimé effervescent, boîte de 20',
    act: ['Vitamine C (acide ascorbique) 1000 mg par comprimé', 'Vitamin C (ascorbic acid) 1000 mg per tablet', 'فيتامين C (حمض الأسكوربيك) 1000 ملغ في كل قرص'],
    card: [
      [['1', '1', '1'], ['comprimé par jour au plus', 'tablet a day at most', 'قرص واحد في اليوم كحد أقصى']],
      [['Matin', 'Morning', 'صباحاً'], ['pas en fin de journée', 'not late in the day', 'ليس في آخر النهار']],
      [['1 mois', '1 month', 'شهر'], ['au plus', 'at most', 'كحد أقصى']]
    ],
    use: ['Fatigue passagère. Pour l’adulte et l’enfant de plus de 15 ans.', 'Short-term tiredness. For adults and children over 15.', 'التعب المؤقت. للبالغين وللأطفال فوق 15 سنة.'],
    how: [
      ['Dissolvez le comprimé dans un demi-verre d’eau.', 'Dissolve the tablet in half a glass of water.', 'أذب القرص في نصف كوب من الماء.'],
      ['Évitez la fin de journée : la vitamine C stimule un peu.', 'Avoid late in the day: vitamin C is slightly stimulating.', 'تجنب تناوله في آخر النهار: فيتامين C منبه قليلاً.'],
      ['Ne prenez pas en même temps un autre produit avec de la vitamine C.', 'Do not take another product with vitamin C at the same time.', 'لا تأخذ معه منتجاً آخر يحتوي على فيتامين C.']
    ],
    never: [
      ['Allergie à l’un des composants', 'Allergy to any ingredient', 'حساسية من أحد المكونات'],
      ['Calcul rénal, pour plus de 1 g par jour', 'Kidney stones, above 1 g a day', 'حصى الكلى، لأكثر من 1 غ في اليوم']
    ],
    ask: [
      ['Calculs dans les reins ou les urines, trouble du fer, déficit en G6PD', 'Kidney or urinary stones, iron disorder, G6PD deficiency', 'حصى في الكلى أو البول، اضطراب في الحديد، نقص إنزيم G6PD'],
      ['Régime pauvre en sel : 284 mg de sodium par comprimé', 'Low-salt diet: 284 mg of sodium per tablet', 'حمية قليلة الملح: 284 ملغ من الصوديوم في كل قرص'],
      ['Intolérance à certains sucres', 'Intolerance to some sugars', 'عدم تحمل بعض السكريات'],
      ['Déféroxamine, défériprone ou ciclosporine', 'Deferoxamine, deferiprone or ciclosporin', 'ديفيروكسامين أو ديفيريبرون أو سيكلوسبورين']
    ],
    preg: ['Grossesse : seulement sur conseil d’un médecin. À éviter pendant l’allaitement.', 'Pregnancy: only on a doctor’s advice. Avoid while breastfeeding.', 'الحمل: فقط بنصيحة الطبيب. يُتجنب أثناء الرضاعة.'],
    side: ['Au-delà de 1 g par jour : brûlures d’estomac, diarrhée, gêne pour uriner. Parfois : vertiges, urticaire.', 'Above 1 g a day: heartburn, diarrhoea, trouble passing urine. Sometimes: dizziness, hives.', 'فوق 1 غ في اليوم: حرقة المعدة، إسهال، صعوبة في التبول. أحياناً: دوخة، شرى.'],
    keep: ['Hors de la vue et de la portée des enfants. À 30 °C au plus, dans son emballage, à l’abri de l’humidité.', 'Out of the sight and reach of children. At 30 °C or below, in its pack, away from damp.', 'بعيداً عن أنظار الأطفال ومتناولهم. في درجة لا تتجاوز 30 °م، في علبته، بعيداً عن الرطوبة.'],
    over: ['Prévenez en urgence un médecin.', 'Call a doctor urgently.', 'اتصل بطبيب على وجه السرعة.']
  },

  antisep: {
    ref: 'HEXOMEDINE 1 POUR MILLE, solution pour application cutanée', date: '20/06/2023', url: BDPM('69323760'),
    ppv: 'HEXOMEDINE, solution pour application locale, flacon de 45 ml',
    act: ['Hexamidine 0,1 % (1 pour mille), contient de l’alcool', 'Hexamidine 0.1% (1 per thousand), contains alcohol', 'هيكساميدين 0,1 ٪ (1 في الألف)، يحتوي على الكحول'],
    card: [
      [['2 à 3', '2 to 3', '2 إلى 3'], ['fois par jour', 'times a day', 'مرات في اليوم']],
      [['Pur', 'Neat', 'صافٍ'], ['sans rincer', 'no rinsing', 'دون شطف']],
      [['5 j', '5 d', '5 أيام'], ['au plus', 'at most', 'كحد أقصى']]
    ],
    use: ['Soin d’appoint de la peau infectée ou qui risque de s’infecter, par exemple une petite plaie.', 'Extra care for skin that is infected or could become infected, such as a small wound.', 'علاج مساعد للجلد الملتهب أو المعرض للالتهاب، مثل جرح صغير.'],
    how: [
      ['Appliquez pur sur la peau, en compresse humide ou en bain local.', 'Apply neat to the skin, on a damp compress or as a local soak.', 'ضعه صافياً على الجلد، أو بضمادة مبللة أو حمام موضعي.'],
      ['Ne rincez pas. Ne l’avalez pas.', 'Do not rinse. Do not swallow.', 'لا تشطفه. لا تبتلعه.'],
      ['Pas d’autre antiseptique en même temps. Après un savon, rincez bien.', 'No other antiseptic at the same time. After soap, rinse well.', 'لا تستعمل مطهراً آخر في نفس الوقت. بعد الصابون اشطف جيداً.'],
      ['Pas mieux après 5 jours : voyez un médecin.', 'No better after 5 days: see a doctor.', 'لا تحسن بعد 5 أيام: راجع الطبيب.']
    ],
    never: [
      ['Allergie à l’hexamidine ou à un composant', 'Allergy to hexamidine or to an ingredient', 'حساسية من الهيكساميدين أو من أحد المكونات'],
      ['Sur la bouche, les yeux ou les parties génitales', 'On the mouth, eyes or genitals', 'على الفم أو العينين أو الأعضاء التناسلية'],
      ['Avant une piqûre, ou pour désinfecter du matériel', 'Before an injection, or to clean equipment', 'قبل حقنة، أو لتعقيم الأدوات']
    ],
    ask: [
      ['Grande surface de peau, peau abîmée ou brûlée', 'A large area of skin, damaged or burnt skin', 'مساحة كبيرة من الجلد، جلد متضرر أو محروق'],
      ['Sous un pansement fermé', 'Under a closed dressing', 'تحت ضمادة مغلقة'],
      ['Bébé ou prématuré', 'A baby or premature baby', 'رضيع أو مولود خديج']
    ],
    preg: ['Grossesse : à éviter de préférence. Allaitement : possible.', 'Pregnancy: best avoided. Breastfeeding: possible.', 'الحمل: يفضل تجنبه. الرضاعة: ممكن.'],
    side: ['Rougeur, irritation, démangeaisons, peau sèche. L’alcool peut irriter et sécher la peau.', 'Redness, irritation, itching, dry skin. The alcohol can irritate and dry the skin.', 'احمرار، تهيج، حكة، جفاف الجلد. قد يهيج الكحول الجلد ويجففه.'],
    keep: ['Hors de la vue et de la portée des enfants. Loin d’une flamme. Ne gardez pas trop longtemps un flacon ouvert.', 'Out of the sight and reach of children. Away from flames. Do not keep an open bottle too long.', 'بعيداً عن أنظار الأطفال ومتناولهم. بعيداً عن اللهب. لا تحتفظ بقارورة مفتوحة لمدة طويلة.']
  },

  /* ---------- No official leaflet: general advice, the box comes first ---------- */
  saline: { gen: true,
    use: ['Lave et humidifie le nez : nez bouché ou sec.', 'Washes and moistens the nose: blocked or dry nose.', 'يغسل الأنف ويرطبه: انسداد الأنف أو جفافه.'],
    how: [
      ['Tête penchée, pulvérisez dans une narine, puis dans l’autre, et mouchez-vous.', 'Head tilted, spray into one nostril, then the other, and blow your nose.', 'مع إمالة الرأس، رش في فتحة الأنف ثم في الأخرى، ثم امسح أنفك.'],
      ['Le nombre de pulvérisations est écrit sur la boîte.', 'The number of sprays is written on the box.', 'عدد الرشات مكتوب على العلبة.'],
      ['Nettoyez l’embout après usage. Un flacon par personne.', 'Clean the tip after use. One bottle per person.', 'نظف الفوهة بعد الاستعمال. قارورة لكل شخص.']
    ],
    ask: [
      ['Bébé ou jeune enfant : il existe des formes adaptées', 'Baby or young child: there are suitable forms', 'الرضع والأطفال الصغار: توجد أشكال مناسبة لهم'],
      ['Le nez saigne souvent, ou fièvre et douleur du visage', 'Frequent nosebleeds, or fever and face pain', 'نزيف متكرر من الأنف، أو حمى وألم في الوجه']
    ] },
  ors: { gen: true,
    use: ['Remplace l’eau et les sels perdus pendant une diarrhée.', 'Replaces the water and salts lost during diarrhoea.', 'يعوض الماء والأملاح المفقودة أثناء الإسهال.'],
    how: [
      ['Versez un sachet dans la quantité d’eau potable écrite sur la boîte, ni plus ni moins.', 'Pour one sachet into the amount of drinking water written on the box, no more, no less.', 'أفرغ كيساً في كمية الماء الصالح للشرب المكتوبة على العلبة، لا أكثر ولا أقل.'],
      ['Buvez par petites gorgées, souvent.', 'Drink in small sips, often.', 'اشرب على جرعات صغيرة ومتكررة.'],
      ['Gardez le mélange au frais et respectez le délai écrit sur la boîte.', 'Keep the mixture cool and respect the time written on the box.', 'احفظ المحلول في مكان بارد واحترم المدة المكتوبة على العلبة.']
    ],
    ask: [
      ['Bébé, jeune enfant ou personne âgée', 'A baby, a young child or an older person', 'رضيع أو طفل صغير أو شخص مسن'],
      ['Sang dans les selles, forte fièvre, vomissements qui empêchent de boire, très peu d’urine : voyez vite un médecin', 'Blood in the stool, high fever, vomiting that stops you drinking, very little urine: see a doctor quickly', 'دم في البراز، حمى شديدة، قيء يمنع الشرب، قلة شديدة في البول: راجع الطبيب بسرعة']
    ] },
  magne: { gen: true, supp: true,
    use: ['Complément alimentaire de magnésium et de vitamine B6 pour l’adulte. Ce n’est pas un médicament.', 'A food supplement of magnesium and vitamin B6 for adults. It is not a medicine.', 'مكمل غذائي من المغنيسيوم وفيتامين B6 للبالغين. ليس دواءً.'],
    how: [
      ['Suivez la dose écrite sur la boîte et ne la dépassez pas.', 'Follow the dose written on the box and do not go above it.', 'اتبع الجرعة المكتوبة على العلبة ولا تتجاوزها.'],
      ['Avec un antibiotique de la famille des quinolones, demandez à quelle heure le prendre.', 'With a quinolone antibiotic, ask when to take it.', 'مع مضاد حيوي من عائلة الكينولونات، اسأل متى تتناوله.']
    ],
    ask: [
      ['Maladie des reins', 'Kidney disease', 'مرض في الكلى'],
      ['Grossesse, allaitement ou autre traitement', 'Pregnancy, breastfeeding or another treatment', 'الحمل أو الرضاعة أو علاج آخر']
    ] },
  multi: { gen: true, supp: true,
    use: ['Complément alimentaire de vitamines pour l’adulte. Ce n’est pas un médicament.', 'A vitamin food supplement for adults. It is not a medicine.', 'مكمل غذائي من الفيتامينات للبالغين. ليس دواءً.'],
    how: [
      ['Suivez la dose écrite sur la boîte et ne la dépassez pas.', 'Follow the dose written on the box and do not go above it.', 'اتبع الجرعة المكتوبة على العلبة ولا تتجاوزها.'],
      ['N’ajoutez pas un autre complément de vitamines sans conseil.', 'Do not add another vitamin supplement without advice.', 'لا تضف مكملاً آخر من الفيتامينات دون نصيحة.']
    ],
    ask: [['Grossesse, allaitement ou autre traitement', 'Pregnancy, breastfeeding or another treatment', 'الحمل أو الرضاعة أو علاج آخر']] },
  sun: { gen: true,
    use: ['Protège la peau des coups de soleil. Indice 50 : haute protection.', 'Protects the skin from sunburn. Factor 50: high protection.', 'يحمي البشرة من حروق الشمس. عامل 50: حماية عالية.'],
    how: [
      ['Appliquez généreusement avant d’aller au soleil.', 'Apply generously before going in the sun.', 'ضعه بكمية وافرة قبل التعرض للشمس.'],
      ['Remettez-en souvent, surtout après la baignade, la sueur ou la serviette.', 'Reapply often, above all after swimming, sweating or towelling.', 'أعد وضعه كثيراً، خاصة بعد السباحة أو التعرق أو التنشيف.'],
      ['Même avec une crème, ne restez pas trop longtemps au soleil.', 'Even with sun cream, do not stay too long in the sun.', 'حتى مع الواقي، لا تبقَ طويلاً تحت الشمس.']
    ],
    ask: [['Bébés et jeunes enfants : pas de soleil direct', 'Babies and young children: no direct sun', 'الرضع والأطفال الصغار: لا تعرض مباشر للشمس']] },
  thermo: { gen: true,
    use: ['Mesure la température à la maison.', 'Takes your temperature at home.', 'يقيس درجة الحرارة في المنزل.'],
    how: [
      ['Nettoyez la pointe, placez-la comme indiqué sur la notice, attendez le bip.', 'Clean the tip, place it as the leaflet shows, wait for the beep.', 'نظف الطرف، ضعه كما تشرح النشرة، وانتظر الصفارة.'],
      ['Fièvre : 38 °C ou plus.', 'Fever: 38 °C or more.', 'الحمى: 38 °م أو أكثر.']
    ],
    ask: [['Fièvre depuis plus de 3 jours, ou chez un bébé de moins de 3 mois : voyez un médecin', 'Fever for more than 3 days, or in a baby under 3 months: see a doctor', 'حمى لأكثر من 3 أيام، أو عند رضيع أقل من 3 أشهر: راجع الطبيب']] },
  preg: { gen: true,
    use: ['Test urinaire de grossesse à faire à la maison.', 'A urine pregnancy test to use at home.', 'اختبار حمل بالبول يُستعمل في المنزل.'],
    how: [
      ['Suivez exactement la notice : le moment du test et le temps d’attente changent selon la marque.', 'Follow the leaflet exactly: when to test and how long to wait depend on the brand.', 'اتبعي النشرة بدقة: وقت الاختبار ومدة الانتظار يختلفان حسب العلامة.'],
      ['Le plus fiable : à partir du jour prévu des règles, avec la première urine du matin.', 'Most reliable: from the day your period is due, with the first urine of the morning.', 'الأكثر دقة: ابتداءً من يوم موعد الدورة، مع أول بول في الصباح.']
    ],
    ask: [['Résultat positif ou doute : voyez un médecin ou une sage-femme', 'A positive result or any doubt: see a doctor or a midwife', 'نتيجة إيجابية أو شك: راجعي طبيباً أو قابلة']] },
  masks: { gen: true,
    use: ['Protège les autres quand vous toussez ou éternuez.', 'Protects others when you cough or sneeze.', 'يحمي الآخرين عند السعال أو العطس.'],
    how: [
      ['Couvrez le nez, la bouche et le menton. Pincez la barrette sur le nez.', 'Cover the nose, mouth and chin. Press the strip onto the nose.', 'غطِّ الأنف والفم والذقن. اضغط الشريط على الأنف.'],
      ['Changez-le quand il est humide, et au moins toutes les 4 heures.', 'Change it when it is damp, and at least every 4 hours.', 'غيّرها عندما تصبح رطبة، وكل 4 ساعات على الأقل.'],
      ['Un seul usage : jetez-le dans une poubelle fermée, puis lavez-vous les mains.', 'Single use: throw it in a closed bin, then wash your hands.', 'للاستعمال مرة واحدة: ارمها في سلة مغلقة ثم اغسل يديك.']
    ] },
  gel: { gen: true,
    use: ['Nettoie les mains sans eau.', 'Cleans hands without water.', 'ينظف اليدين بدون ماء.'],
    how: [
      ['Une noisette dans le creux de la main, frottez partout 20 à 30 secondes, jusqu’à ce que ce soit sec.', 'A small amount in your palm, rub everywhere for 20 to 30 seconds, until dry.', 'كمية صغيرة في راحة اليد، افرك كل اليدين من 20 إلى 30 ثانية حتى تجف.'],
      ['Mains sales ou grasses : lavez-les plutôt à l’eau et au savon.', 'Dirty or greasy hands: wash them with soap and water instead.', 'اليدان المتسختان أو الدهنيتان: اغسلهما بالماء والصابون بدلاً من ذلك.']
    ],
    ask: [['Inflammable, loin d’une flamme. Ne pas avaler. Évitez les yeux. Hors de portée des enfants', 'Flammable, keep away from flames. Do not swallow. Avoid the eyes. Out of children’s reach', 'قابل للاشتعال، بعيداً عن اللهب. لا يُبلع. تجنب العينين. بعيداً عن متناول الأطفال']] },
  patch: { gen: true,
    use: ['Soulage le dos et les muscles par la chaleur, sans médicament.', 'Eases back and muscle pain with heat, with no medicine.', 'يخفف آلام الظهر والعضلات بالحرارة، دون دواء.'],
    how: [
      ['Collez-le comme indiqué sur la notice, sur une peau propre et sèche.', 'Stick it on as the leaflet shows, on clean, dry skin.', 'الصقها كما تشرح النشرة، على جلد نظيف وجاف.'],
      ['Pas pendant le sommeil, et pas avec une autre source de chaleur.', 'Not while sleeping, and not with another source of heat.', 'لا تستعملها أثناء النوم، ولا مع مصدر حرارة آخر.'],
      ['La peau brûle, rougit fort ou fait mal : retirez-le.', 'If the skin burns, turns very red or hurts: take it off.', 'إذا احترق الجلد أو احمر بشدة أو تألم: انزعها.']
    ],
    ask: [['Diabète, mauvaise circulation, peau abîmée, grossesse, ou pour un enfant', 'Diabetes, poor circulation, damaged skin, pregnancy, or for a child', 'السكري، ضعف الدورة الدموية، جلد متضرر، الحمل، أو لطفل']] },
  plaster: { gen: true,
    use: ['Protège une petite coupure ou une ampoule.', 'Covers a small cut or a blister.', 'تحمي جرحاً صغيراً أو فقاعة.'],
    how: [
      ['Nettoyez et séchez la plaie, puis collez sans toucher la compresse.', 'Clean and dry the wound, then stick it on without touching the pad.', 'نظف الجرح وجففه، ثم الصق الضمادة دون لمس الوسادة.'],
      ['Changez-le chaque jour, ou s’il est mouillé ou sale.', 'Change it every day, or when it is wet or dirty.', 'غيّرها كل يوم، أو إذا تبللت أو اتسخت.']
    ],
    ask: [['Plaie profonde, qui saigne beaucoup, morsure, ou rougeur, chaleur et pus : voyez un médecin', 'A deep wound, heavy bleeding, a bite, or redness, heat and pus: see a doctor', 'جرح عميق، نزيف شديد، عضة، أو احمرار وسخونة وصديد: راجع الطبيب']] },
  aloe: { gen: true,
    use: ['Apaise la peau après un léger coup de soleil.', 'Soothes the skin after mild sunburn.', 'يهدئ البشرة بعد حروق شمس خفيفة.'],
    how: [['Appliquez en couche fine sur la peau, plusieurs fois par jour.', 'Apply a thin layer to the skin, several times a day.', 'ضع طبقة رقيقة على الجلد عدة مرات في اليوم.']],
    ask: [['Brûlure étendue, cloques, fièvre ou malaise : voyez un médecin', 'A large burn, blisters, fever or feeling unwell: see a doctor', 'حرق واسع، فقاعات، حمى أو توعك: راجع الطبيب']] }
};

// Dose guard: the dose rules of the official texts, for the medicines that have them. Nothing here is estimated.
// Paracetamol: the patient leaflet of DOLIPRANE 500 mg above (by weight). Lozenges, antacid, vitamin C: section 4.2
// (and 4.5 for the antacid) of the official summary of product characteristics of the same products, same public
// database, read on 20 December 2026. per: most units at once. gap: hours at least between two doses (null: the text
// gives none). day: most units in 24 hours, or most doses when doses is true (antacid: 6 doses, so 12 tablets at most).
const T1 = ['1 comprimé', '1 tablet', 'قرص واحد'], T2 = ['2 comprimés', '2 tablets', 'قرصين'];
export const DOSE = {
  para: {
    n: [T1, T2],
    who: [
      { id: 'a50', l: ['Adulte, ou enfant de 50 kg et plus', 'Adult, or child from 50 kg', 'بالغ، أو طفل من 50 كغ فما فوق'], per: 2, gap: 4, day: 6 },
      { id: 'k41', l: ['Enfant de 41 à 49 kg', 'Child, 41 to 49 kg', 'طفل من 41 إلى 49 كغ'], per: 1, gap: 4, day: 6 },
      { id: 'k27', l: ['Enfant de 27 à 40 kg', 'Child, 27 to 40 kg', 'طفل من 27 إلى 40 كغ'], per: 1, gap: 6, day: 4 }
    ],
    note: [
      ['Adulte : 1 comprimé. Prenez-en 2 seulement si 1 ne soulage pas.', 'Adult: 1 tablet. Take 2 only if 1 does not help.', 'البالغ: قرص واحد. خذ قرصين فقط إذا لم يكفِ قرص واحد.'],
      ['Maladie du foie, alcool tous les jours ou syndrome de Gilbert : 4 comprimés par jour au plus.', 'Liver problems, daily alcohol or Gilbert’s syndrome: 4 tablets a day at most.', 'قصور الكبد أو شرب الكحول يومياً أو متلازمة جيلبرت: 4 أقراص في اليوم كحد أقصى.'],
      ['Ne prenez pas en même temps un autre médicament qui contient du paracétamol.', 'Do not take another medicine that contains paracetamol at the same time.', 'لا تأخذ في الوقت نفسه دواءً آخر يحتوي على الباراسيتامول.']
    ]
  },
  lozenge: {
    n: [['1 pastille', '1 lozenge', 'قرص استحلاب واحد']],
    who: [{ id: 'a', l: ['Adulte, ou enfant de plus de 6 ans', 'Adult, or child over 6', 'بالغ، أو طفل فوق 6 سنوات'], per: 1, gap: 2, day: 6 }],
    note: [['Espacez les prises de 2 à 3 heures. 6 pastilles par 24 heures au plus.', 'Leave 2 to 3 hours between doses. 6 lozenges in 24 hours at most.', 'اترك من ساعتين إلى 3 ساعات بين الجرعات. 6 أقراص خلال 24 ساعة كحد أقصى.']]
  },
  antacid: {
    n: [T1, T2], doses: true,
    who: [{ id: 'a', l: ['Adulte, ou adolescent à partir de 15 ans', 'Adult, or teenager from 15', 'بالغ، أو مراهق من 15 سنة'], per: 2, gap: null, day: 6 }],
    note: [
      ['1 à 2 comprimés quand ça brûle. 6 prises et 12 comprimés par jour au plus.', '1 to 2 tablets when it burns. 6 doses and 12 tablets a day at most.', 'قرص إلى قرصين عند الحرقة. 6 مرات و 12 قرصاً في اليوم كحد أقصى.'],
      ['Gardez au moins 2 heures entre ce médicament et un autre médicament à avaler.', 'Keep at least 2 hours between this medicine and any other medicine you swallow.', 'اترك ساعتين على الأقل بين هذا الدواء وأي دواء آخر يُبلع.']
    ]
  },
  vitc: {
    n: [T1],
    who: [{ id: 'a', l: ['Adulte, ou enfant de plus de 15 ans', 'Adult, or child over 15', 'بالغ، أو طفل فوق 15 سنة'], per: 1, gap: null, day: 1 }],
    note: [['1 comprimé par jour. Évitez la fin de journée.', '1 tablet a day. Avoid late in the day.', 'قرص واحد في اليوم. تجنّب آخر النهار.']]
  }
};
