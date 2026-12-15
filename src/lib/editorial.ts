/**
 * Place guides, keyed by destination id. Every factual claim must be backed by a source listed in
 * src/lib/sources.ts for the same place; leave out anything no source supports.
 * Artwork keys map to illustrations (never presented as photographs) in components/beyond/Art.tsx.
 */
export type Bi = { en: string; ar: string };
export type ArtKey =
  | "liwa"
  | "liwaPalms"
  | "moreeb"
  | "moreebCamp"
  | "zayed"
  | "zayedCamels"
  | "sby"
  | "sbyMangrove"
  | "delma"
  | "delmaHouse"
  | "mirfa"
  | "mirfaKites";
export type CalloutKey = "calloutDidYouKnow" | "calloutNotice" | "calloutHeritage" | "calloutLookFor" | "calloutVisit";
export type Block =
  | { kind: "h"; text: Bi }
  | { kind: "p"; text: Bi }
  | { kind: "quote"; text: Bi }
  | { kind: "note"; label: CalloutKey; text: Bi }
  | { kind: "figure"; image: ArtKey; caption: Bi };
export type Feature = { hero: ArtKey; headline: Bi; intro: Bi; blocks: Block[] };

const h = (en: string, ar: string): Block => ({ kind: "h", text: { en, ar } });
const p = (en: string, ar: string): Block => ({ kind: "p", text: { en, ar } });
const quote = (en: string, ar: string): Block => ({ kind: "quote", text: { en, ar } });
const note = (label: CalloutKey, en: string, ar: string): Block => ({ kind: "note", label, text: { en, ar } });
const figure = (image: ArtKey, en: string, ar: string): Block => ({ kind: "figure", image, caption: { en, ar } });

const FEATURES: Record<string, Feature> = {
  "d0000000-0000-4000-8000-000000000001": {
    hero: "liwa",
    headline: { en: "Where green palms meet red dunes", ar: "حيث يلتقي النخيل الأخضر بالكثبان الحمراء" },
    intro: {
      en: "Liwa Oasis curves for more than 100 kilometres along the northern edge of the Rub' al Khali, the Empty Quarter. It is the ancestral home of the Bani Yas tribe.",
      ar: "تمتد واحة ليوا في قوس يزيد على 100 كيلومتر على الحافة الشمالية للربع الخالي، وهي الموطن الأول لقبيلة بني ياس.",
    },
    blocks: [
      h("Water close to the surface", "ماءٌ قريب من السطح"),
      p(
        "Liwa's secret is underground. The water table here lies close to the surface, and for generations it has supported date gardens and livestock. The result is one of the region's most striking contrasts: green palm groves set between orange-red dunes, many of them more than 150 metres high.",
        "سرّ ليوا تحت الأرض. فالمياه الجوفية هنا قريبة من السطح، وقد أعانت أجيالًا على زراعة النخيل وتربية الماشية. والنتيجة من أجمل مشاهد التباين في المنطقة: بساتين نخيل خضراء بين كثبان برتقالية حمراء يتجاوز ارتفاع كثير منها 150 مترًا.",
      ),
      figure("liwaPalms", "Palms between the dunes. Illustration, not a photograph.", "نخيل بين الكثبان. رسم توضيحي وليس صورة فوتوغرافية."),
      h("A life that moved with the seasons", "حياةٌ تتبع المواسم"),
      p(
        "Before oil, the people of Liwa raised camels and other livestock and farmed dates and crops. In the summer pearling season many travelled from the oasis to the coast to join their boats, then returned to the palms.",
        "قبل النفط، ربّى أهل ليوا الإبل وسائر الماشية وزرعوا النخيل والمحاصيل. وفي موسم الغوص الصيفي كان كثيرون منهم يرتحلون من الواحة إلى الساحل للالتحاق بسفنهم، ثم يعودون إلى النخيل.",
      ),
      note(
        "calloutHeritage",
        "The Bani Yas is the most numerous and significant tribe in the UAE, and Liwa is its ancestral home.",
        "بنو ياس أكبر قبائل الإمارات عددًا وأعظمها شأنًا، وليوا موطنها الأول.",
      ),
      h("What to see: the Liwa forts", "ما تراه: حصون ليوا"),
      p(
        "Forts guard the oasis. Two were built more than a century ago, and seven more from that era were reconstructed in the 1980s. Look for round watchtowers and walls at least three metres high, pierced with gun holes at regular intervals. Several, including Dhafeer and Mezaira'a, stand beside old water sources and are now surrounded by palm plantations.",
        "تحرس الحصونُ الواحة. بُني اثنان منها قبل أكثر من قرن، وأُعيد بناء سبعة أخرى من تلك الحقبة في ثمانينيات القرن الماضي. ابحث عن أبراج المراقبة المستديرة والأسوار التي لا يقل ارتفاعها عن ثلاثة أمتار، وفيها فتحات للبنادق على مسافات منتظمة. ويقف عدد منها، مثل حصن ظفير وحصن المزيرعة، بجوار مصادر مياه قديمة تحيط بها اليوم مزارع النخيل.",
      ),
      quote("Green palm groves set between orange-red dunes.", "بساتين نخيل خضراء بين كثبان برتقالية حمراء."),
      note(
        "calloutVisit",
        "Start at Al Dhafra Fort, opened in 2017 with a museum that introduces the region's forts, traditions and communities. In winter, during the Liwa International Festival, some Liwa forts open as cultural cafés with pop-up shops from local artisans.",
        "ابدأ من قلعة الظفرة التي افتُتحت عام 2017 وفيها متحف يعرّف بحصون المنطقة وتقاليدها ومجتمعاتها. وفي الشتاء، خلال مهرجان ليوا الدولي، تفتح بعض حصون ليوا أبوابها مقاهيَ ثقافية ومتاجر مؤقتة للحرفيين المحليين.",
      ),
    ],
  },
  "d0000000-0000-4000-8000-000000000002": {
    hero: "moreeb",
    headline: { en: "The Terrifying Mountain", ar: "تلّ مرعب" },
    intro: {
      en: "South of Liwa, Tal Moreeb rises more than 300 metres from the sand at a 50-degree incline, making it one of the world's tallest dunes. Its name is translated as the Terrifying Mountain.",
      ar: "جنوب ليوا يرتفع تل مرعب أكثر من 300 متر بانحدار يبلغ 50 درجة، ما يجعله من أعلى الكثبان الرملية في العالم.",
    },
    blocks: [
      h("A slope you feel in your legs", "منحدرٌ تشعر به في ساقيك"),
      p(
        "A paved road runs to the foot of the dune, and visitors can climb it on foot all year round. Be warned: at 50 degrees the climb is genuinely strenuous, and many people stop partway and simply take in the view of the dunes running south into the Empty Quarter.",
        "يمتد طريق معبّد إلى أسفل الكثيب، ويمكن للزوار صعوده مشيًا طوال العام. لكن انتبه: الصعود على انحدار 50 درجة شاقّ فعلًا، وكثيرون يتوقفون في منتصف الطريق ليتأملوا الكثبان الممتدة جنوبًا نحو الربع الخالي.",
      ),
      figure("moreebCamp", "Evening at the foot of the dune. Illustration.", "المساء عند سفح الكثيب. رسم توضيحي."),
      h("Where desert motorsport began", "حيث بدأت رياضة المحركات الصحراوية"),
      p(
        "Local drivers first tackled the slope in 2001, at the first Liwa festival. Every December and January the Moreeb Hill Climb returns as part of the Liwa International Festival, with four-wheel drives, quad bikes and dirt bikes racing up the face. A flat plain at the base is kept for competitors and spectators.",
        "خاض السائقون المحليون هذا المنحدر أول مرة عام 2001 في أول مهرجان لليوا. وفي كل ديسمبر ويناير يعود تحدي تل مرعب ضمن مهرجان ليوا الدولي، حيث تتسابق سيارات الدفع الرباعي والدراجات الرباعية والنارية صعودًا على وجه الكثيب، ويُخصَّص سهل منبسط عند السفح للمتسابقين والمتفرجين.",
      ),
      note(
        "calloutVisit",
        "The dune is open year-round, not only during the festival. Liwa is about 250 kilometres from Abu Dhabi city, two and a half to three hours by car.",
        "الكثيب مفتوح طوال العام وليس خلال المهرجان فقط. وتبعد ليوا نحو 250 كيلومترًا عن مدينة أبوظبي، أي ساعتين ونصف إلى ثلاث ساعات بالسيارة.",
      ),
    ],
  },
  "d0000000-0000-4000-8000-000000000003": {
    hero: "zayed",
    headline: { en: "The town where camels are judged for beauty", ar: "المدينة التي تُحكَّم فيها الإبل بجمالها" },
    intro: {
      en: "Madinat Zayed, in Al Dhafra, hosts a stage of the Al Dhafra Festival, the camel beauty season organised by the Abu Dhabi Heritage Authority.",
      ar: "تستضيف مدينة زايد في منطقة الظفرة إحدى مراحل مهرجان الظفرة، موسم مزاينة الإبل الذي تنظمه هيئة أبوظبي للتراث.",
    },
    blocks: [
      h("The mazayna", "المزاينة"),
      p(
        "A mazayna is not a race. At the Madinat Zayed Mazayna, purebred camels are judged for their appearance, lineage and elegance. The contest is divided into categories, including Asayel, Majaheem and Wadh camels.",
        "المزاينة ليست سباقًا. ففي مزاينة مدينة زايد تُحكَّم الإبل الأصيلة بمظهرها ونسبها وأناقتها. وتُقسَّم المسابقة إلى فئات، منها الأصايل والمجاهيم والوضح.",
      ),
      figure("zayedCamels", "Camels at a mazayna. Illustration.", "إبل في المزاينة. رسم توضيحي."),
      note(
        "calloutHeritage",
        "Alongside the camel rounds, the festival season includes a traditional market where shops offer products that reflect Emirati heritage and traditional crafts.",
        "إلى جانب أشواط الإبل، يضم موسم المهرجان سوقًا شعبيًا تعرض محالّه منتجات تعكس التراث الإماراتي والحرف التقليدية.",
      ),
      note(
        "calloutVisit",
        "In the 2026–27 season the Madinat Zayed stage runs from 3 to 10 December 2026. Check the Abu Dhabi Heritage Authority's announcements for future dates.",
        "في موسم 2026–2027 تُقام مرحلة مدينة زايد من 3 إلى 10 ديسمبر 2026. راجع إعلانات هيئة أبوظبي للتراث لمعرفة المواعيد القادمة.",
      ),
    ],
  },
  "d0000000-0000-4000-8000-000000000004": {
    hero: "sby",
    headline: { en: "An island of wildlife and an ancient church", ar: "جزيرة الحياة البرية والكنيسة القديمة" },
    intro: {
      en: "Sir Bani Yas lies nine kilometres off Jebel Dhanna. Sheikh Zayed bin Sultan Al Nahyan made it a nature reserve, and archaeologists have found 8,000 years of human activity here.",
      ar: "تقع صير بني ياس على بعد تسعة كيلومترات من جبل الظنة. جعلها الشيخ زايد بن سلطان آل نهيان محمية طبيعية، وعثر فيها علماء الآثار على دلائل نشاط بشري يمتد 8000 عام.",
    },
    blocks: [
      h("A desert island", "جزيرة صحراوية"),
      p(
        "The island covers more than 87 square kilometres, about 170 kilometres south-west of Abu Dhabi city. At its centre rises a range of salt dome mountains, up to 148 metres high, formed over millions of years.",
        "تمتد الجزيرة على أكثر من 87 كيلومترًا مربعًا، على بعد نحو 170 كيلومترًا جنوب غرب مدينة أبوظبي. وفي وسطها سلسلة جبال من القباب الملحية يصل ارتفاعها إلى 148 مترًا، تكوّنت عبر ملايين السنين.",
      ),
      h("Wildlife and nature", "الحياة البرية والطبيعة"),
      p(
        "As Sheikh Zayed worked to conserve Abu Dhabi's heritage, he also protected its nature. Sir Bani Yas became a reserve and is now home to thousands of animals and birds, including endangered species. Visitors can go on safari at the Arabian Wildlife Park.",
        "كما عمل الشيخ زايد على صون تراث أبوظبي، حمى طبيعتها أيضًا. فصارت صير بني ياس محمية، وهي اليوم موطن لآلاف الحيوانات والطيور، منها أنواع مهددة بالانقراض. ويمكن للزوار القيام برحلة سفاري في منتزه الحياة البرية العربية.",
      ),
      figure("sbyMangrove", "The island's shoreline. Illustration.", "ساحل الجزيرة. رسم توضيحي."),
      h("History: the church and monastery", "التاريخ: الكنيسة والدير"),
      p(
        "In 1992 a survey supported by Sheikh Zayed found a church, a monastery and courtyard houses on the island's eastern side. Dating to the 7th and 8th centuries CE, they are the earliest known evidence of Christianity in the UAE, and the site is open to the public.",
        "في عام 1992 كشف مسح أثري دعمه الشيخ زايد عن كنيسة ودير ومنازل ذات أفنية في الجهة الشرقية من الجزيرة. وتعود إلى القرنين السابع والثامن الميلاديين، وهي أقدم دليل معروف على المسيحية في الإمارات، والموقع مفتوح للزوار.",
      ),
      quote("The church and monastery continued to exist after Islam became the dominant religion in the region.", "استمرت الكنيسة والدير بعد أن أصبح الإسلام الدين السائد في المنطقة."),
      note(
        "calloutHeritage",
        "Remains of once-thriving pearling villages on the island tell of the role Sir Bani Yas played in the history of the Bani Yas tribe.",
        "تشهد بقايا قرى الغوص التي ازدهرت يومًا على الجزيرة بالدور الذي أدّته صير بني ياس في تاريخ قبيلة بني ياس.",
      ),
    ],
  },
  "d0000000-0000-4000-8000-000000000005": {
    hero: "delma",
    headline: { en: "The island of pearls and fresh water", ar: "جزيرة اللؤلؤ والماء العذب" },
    intro: {
      en: "Delma Island lies 42 kilometres off the coast of Abu Dhabi. Rich in water and fertile soil, it has been lived on for around 7,000 years and was a major centre of the Gulf pearl trade.",
      ar: "تقع جزيرة دلما على بعد 42 كيلومترًا من ساحل أبوظبي. غنية بالماء والتربة الخصبة، سكنها الإنسان منذ نحو 7000 عام، وكانت مركزًا رئيسيًا لتجارة اللؤلؤ في الخليج.",
    },
    blocks: [
      h("A red island", "جزيرة حمراء"),
      p(
        "Delma is a salt dome, a formation with cavities where water collects. Much of its rock is haematite, an iron-rich mineral that gives the island its red colour. That water drew people here: archaeological sites on Delma run from the Neolithic period to the 20th century.",
        "دلما قبّة ملحية، وهي تكوين جيولوجي فيه تجاويف يتجمع فيها الماء. وكثير من صخورها من الهيماتيت، وهو معدن غني بالحديد يمنح الجزيرة لونها الأحمر. وقد اجتذب هذا الماء الناس إليها: فمواقعها الأثرية تمتد من العصر الحجري الحديث حتى القرن العشرين.",
      ),
      note(
        "calloutHeritage",
        "Ships and merchants came from afar for Delma's annual pearling market and to take on fresh water from its underground supply.",
        "كانت السفن والتجار يقصدون دلما من بعيد لحضور سوق اللؤلؤ السنوي والتزوّد بالماء العذب من مخزونها الجوفي.",
      ),
      h("What to see: the old town", "ما تراه: البلدة القديمة"),
      p(
        "Four historic buildings survive in the centre of the old town: Bait Al Muraikhi, home of the pearl merchant Mohammed bin Jassim Al Muraikhi and now the Delma Museum, and three traditional mosques, Al Muraikhi, Al Dossari and Al Muhannadi.",
        "بقيت أربعة مبانٍ تاريخية في قلب البلدة القديمة: بيت المريخي، منزل تاجر اللؤلؤ محمد بن جاسم المريخي وهو اليوم متحف دلما، وثلاثة مساجد تقليدية هي مسجد المريخي ومسجد الدوسري ومسجد المهندي.",
      ),
      figure("delmaHouse", "A merchant's house on Delma. Illustration, not the museum itself.", "بيت تاجر في دلما. رسم توضيحي وليس المتحف نفسه."),
      note(
        "calloutVisit",
        "Delma is reached by ferry from Jebel Dhanna, a crossing of around 90 minutes. Entry to the museum is free; check ferry times and museum hours before you travel.",
        "يُوصَل إلى دلما بالعبّارة من جبل الظنة في رحلة تستغرق نحو 90 دقيقة. الدخول إلى المتحف مجاني، فتحقّق من مواعيد العبّارة وساعات المتحف قبل السفر.",
      ),
    ],
  },
  "d0000000-0000-4000-8000-000000000006": {
    hero: "mirfa",
    headline: { en: "A quiet coast town and its beach", ar: "بلدة ساحلية هادئة وشاطئها" },
    intro: {
      en: "Al Mirfa is a coastal town about 160 kilometres west of Abu Dhabi city. Its highlight is Mirfa Beach, the only developed beach in the Al Dhafra area.",
      ar: "المرفأ بلدة ساحلية على بعد نحو 160 كيلومترًا غرب مدينة أبوظبي، وأبرز معالمها شاطئ المرفأ، الشاطئ الوحيد المجهّز في منطقة الظفرة.",
    },
    blocks: [
      h("Rooted in seafaring", "جذورٌ في البحر"),
      p(
        "For most of the year Mirfa is uncrowded: a tranquil shoreline where families picnic, pitch a tent or cool off in turquoise water. Entry to the beach is free, and the small town nearby has supplies for a day out or a night of camping.",
        "المرفأ هادئة معظم أيام السنة: شاطئ وادع تتنزه فيه العائلات أو تنصب خيامها أو تسبح في مياهه الفيروزية. الدخول إلى الشاطئ مجاني، وفي البلدة القريبة ما يلزم ليوم على البحر أو ليلة تخييم.",
      ),
      figure("mirfaKites", "Sails off the beach. Illustration.", "أشرعة قبالة الشاطئ. رسم توضيحي."),
      h("The watersports festival", "مهرجان الرياضات المائية"),
      p(
        "For a few weeks each February the town fills for the Al Dhafra Watersports Festival: sailing, rowing and stand-up paddleboarding, together with heritage marine races, dhow sailing, traditional markets and Emirati games that celebrate the UAE's seafaring culture.",
        "لبضعة أسابيع في كل فبراير تمتلئ البلدة بمهرجان الظفرة للرياضات المائية: إبحار وتجديف وتجديف وقوفًا، إلى جانب السباقات البحرية التراثية والإبحار بالمحامل والأسواق الشعبية والألعاب الإماراتية التي تحتفي بثقافة البحر في الإمارات.",
      ),
      note(
        "calloutVisit",
        "January to March brings the most pleasant weather. Nearby, the mangroves of Al Mugheirah Bay are worth exploring.",
        "يكون الطقس في أجمل حالاته من يناير إلى مارس. وعلى مقربة تستحق أشجار القرم في خليج المغيرة الاستكشاف.",
      ),
    ],
  },
};

export function featureFor(destinationId: string): Feature | undefined {
  return FEATURES[destinationId];
}

/** The next story to read: the following featured place in the list, wrapping round. */
export function nextStory<T extends { id: string }>(places: readonly T[], currentId: string): T | undefined {
  const others = places.filter((place) => place.id !== currentId);
  if (others.length === 0) return undefined;
  const index = places.findIndex((place) => place.id === currentId);
  const after = places.slice(index + 1).find((place) => place.id !== currentId);
  return after ?? others[0];
}

const ORDER = Object.keys(FEATURES);

/** Featured places come first, in the order the features are written; the rest keep their order after them. */
export function featureRank(destinationId: string): number {
  const index = ORDER.indexOf(destinationId);
  return index === -1 ? ORDER.length : index;
}
