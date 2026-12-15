/**
 * DEMO editorial features for the sample destinations, keyed by destination id.
 * Every feature is shown with the DEMO editorial note until a person in Al Dhafra has checked it.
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
export type CalloutKey = "calloutDidYouKnow" | "calloutNotice" | "calloutHeritage" | "calloutLookFor";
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
    headline: { en: "Where the palms hold the sand back", ar: "حيث يصدّ النخيلُ الرمال" },
    intro: {
      en: "Liwa is a long arc of villages and date gardens on the northern edge of the Rub' al Khali, the Empty Quarter. It is also where the story of Abu Dhabi's ruling family begins.",
      ar: "ليوا قوسٌ طويل من القرى وبساتين النخيل على الحافة الشمالية للربع الخالي. ومنها أيضًا تبدأ حكاية الأسرة الحاكمة في أبوظبي.",
    },
    blocks: [
      h("An oasis shaped like a crescent", "واحة على هيئة هلال"),
      p(
        "Seen on a map, Liwa is not one place but a chain: dozens of small settlements strung from east to west, each tucked into a hollow between high dunes. Fresh groundwater sits close to the surface here, and that is the whole secret. Where water could be reached, palms were planted, and where palms grew, families stayed.",
        "على الخريطة لا تبدو ليوا مكانًا واحدًا بل سلسلة: عشرات التجمعات الصغيرة الممتدة من الشرق إلى الغرب، كلٌّ منها في منخفض بين كثبان عالية. المياه الجوفية العذبة قريبة من السطح هنا، وهذا هو السر كله. حيث أمكن الوصول إلى الماء زُرع النخيل، وحيث نما النخيل استقرت العائلات.",
      ),
      note(
        "calloutHeritage",
        "Liwa is the ancestral home of the Bani Yas, the tribal confederation that includes the Al Nahyan, Abu Dhabi's ruling family. In the late 1700s their seat moved from the oasis to Abu Dhabi island on the coast.",
        "ليوا هي الموطن الأول لبني ياس، الحلف القبلي الذي ينتمي إليه آل نهيان، الأسرة الحاكمة في أبوظبي. وفي أواخر القرن الثامن عشر انتقل مقرّهم من الواحة إلى جزيرة أبوظبي على الساحل.",
      ),
      h("A year measured in dates", "عامٌ يُقاس بالتمر"),
      p(
        "The date palm gave Liwa nearly everything: fruit that keeps through the year, trunks for building, and fronds woven into mats, baskets and the walls of arish summer houses. The harvest still sets the calendar. Each summer the Liwa Date Festival gathers growers to show the season's first rutab, the half-ripe dates prized for their softness.",
        "أعطت النخلة ليوا كل شيء تقريبًا: ثمرًا يُحفظ طوال العام، وجذوعًا للبناء، وسعفًا يُنسج حُصُرًا وسلالًا وجدرانًا لبيوت العريش الصيفية. وما زال موسم الجني يضبط إيقاع السنة. في كل صيف يجمع مهرجان ليوا للرطب المزارعين لعرض أول رطب الموسم، وهو التمر نصف الناضج المحبوب لطراوته.",
      ),
      figure("liwaPalms", "Inside a date garden. Illustration, not a photograph of a specific farm.", "داخل بستان نخيل. رسم توضيحي وليس صورة لمزرعة بعينها."),
      quote("Where water could be reached, palms were planted, and where palms grew, families stayed.", "حيث أمكن الوصول إلى الماء زُرع النخيل، وحيث نما النخيل استقرت العائلات."),
      note(
        "calloutLookFor",
        "Mud-brick forts and watchtowers stand in several Liwa villages, and many have been restored. They are easy to spot from the road: the only tall shapes that are neither dune nor palm.",
        "في عدد من قرى ليوا حصون وأبراج مراقبة من الطين، وقد رُمّم كثير منها. يسهل تمييزها من الطريق: فهي الأشكال العالية الوحيدة التي ليست كثيبًا ولا نخلة.",
      ),
      p(
        "Go slowly. Liwa rewards the visitor who stops at a garden gate and asks what is ripening.",
        "تمهّل. ليوا تكافئ الزائر الذي يقف عند باب بستان ويسأل عمّا ينضج الآن.",
      ),
    ],
  },
  "d0000000-0000-4000-8000-000000000002": {
    hero: "moreeb",
    headline: { en: "The dune that earns its name", ar: "الكثيب الذي يستحق اسمه" },
    intro: {
      en: "South of Liwa the road ends at a wall of sand. Tal Moreeb is one of the tallest dunes in the UAE, and its name is usually translated as the scary hill.",
      ar: "جنوب ليوا ينتهي الطريق عند جدار من الرمل. تل مرعب واحد من أعلى الكثبان في الإمارات، واسمه يقول ما يكفي.",
    },
    blocks: [
      h("A slope you feel in your legs", "منحدرٌ تشعر به في ساقيك"),
      p(
        "From below, the face looks almost vertical. It is not, but it is steep enough that climbing on foot becomes a slow zigzag, two steps up and one sliding back. The reward at the top is the view south: ridge after ridge of dunes running toward the Empty Quarter, with nothing built between them.",
        "من الأسفل يبدو الوجه شبه عمودي. ليس كذلك، لكنه شديد الانحدار إلى حدّ يجعل الصعود مشيًا تعرّجًا بطيئًا: خطوتان إلى الأعلى وواحدة تنزلق إلى الخلف. والمكافأة في القمة هي المشهد جنوبًا: كثبان تتلو كثبانًا نحو الربع الخالي، ولا بناء بينها.",
      ),
      note(
        "calloutDidYouKnow",
        "Each winter a festival at Moreeb Dune brings drivers and riders to race straight up the face, alongside camel and horse races and falconry.",
        "في كل شتاء يُقام مهرجان عند تل مرعب يتسابق فيه السائقون والدرّاجون صعودًا على وجه الكثيب، إلى جانب سباقات الهجن والخيل والصقارة.",
      ),
      h("After the engines stop", "بعد أن تصمت المحركات"),
      p(
        "On an ordinary day there is no crowd. The sand changes colour through the afternoon, pale at noon and deep gold toward sunset, and the wind redraws the ridgeline overnight. Come late in the day, bring water, and stay until the first stars.",
        "في الأيام العادية لا زحام. يتبدّل لون الرمل خلال العصر، شاحبًا عند الظهيرة وذهبيًّا عميقًا قبيل الغروب، وتعيد الريح رسم خط القمة ليلًا. تعالَ في آخر النهار، وأحضر ماءً، وابقَ حتى تظهر أولى النجوم.",
      ),
      figure("moreebCamp", "Evening at the foot of the dunes. Illustration.", "المساء عند أسفل الكثبان. رسم توضيحي."),
      note(
        "calloutLookFor",
        "Look at the sand on the sheltered side of a ridge. The fine ripples there are drawn by the wind and are different every morning.",
        "انظر إلى الرمل في الجهة المحمية من القمة. التموّجات الدقيقة هناك ترسمها الريح، وتختلف كل صباح.",
      ),
    ],
  },
  "d0000000-0000-4000-8000-000000000003": {
    hero: "zayed",
    headline: { en: "A desert town that keeps the old skills in practice", ar: "مدينة صحراوية تُبقي المهارات القديمة حيّة" },
    intro: {
      en: "Madinat Zayed is the administrative centre of Al Dhafra. Founded in 1968, it carries the name of Sheikh Zayed bin Sultan Al Nahyan, the UAE's founding father.",
      ar: "مدينة زايد هي المركز الإداري لمنطقة الظفرة. تأسست عام 1968 وتحمل اسم الشيخ زايد بن سلطان آل نهيان، الأب المؤسس لدولة الإمارات.",
    },
    blocks: [
      h("The festival on the edge of town", "المهرجان على أطراف المدينة"),
      p(
        "Each winter the Al Dhafra Festival sets up on the sands outside the town. Its best-known event is the camel mazayna, a contest in which camels are judged on their looks: the line of the neck, the shape of the head, the way the animal stands. Around it run falconry and saluki competitions, a date contest and a traditional market.",
        "في كل شتاء يُقام مهرجان الظفرة على الرمال خارج المدينة. أشهر فعالياته مزاينة الإبل، وهي مسابقة تُحكَّم فيها الإبل بجمالها: امتداد الرقبة، وشكل الرأس، ووقفة الناقة. وحولها مسابقات للصقور والسلوقي، ومسابقة للتمور، وسوق شعبي.",
      ),
      note(
        "calloutHeritage",
        "Falconry is inscribed on UNESCO's Representative List of the Intangible Cultural Heritage of Humanity, in a listing shared by the UAE and many other countries.",
        "الصقارة مدرجة في القائمة التمثيلية للتراث الثقافي غير المادي للبشرية لدى اليونسكو، في ملف تشترك فيه الإمارات مع دول عديدة.",
      ),
      figure("zayedCamels", "Camels dressed for show. Illustration.", "إبل مزيّنة للعرض. رسم توضيحي."),
      h("Why it matters", "لماذا يهمّ ذلك"),
      p(
        "None of this is staged for visitors first. Breeding camels, flying falcons and grading dates are skills that families here still practise, and the festival is where they compare results. A visitor is welcome, and is mostly there to watch people who care about getting it right.",
        "لا شيء من هذا يُقام للزوار أولًا. تربية الإبل وتدريب الصقور وفرز التمور مهارات ما زالت العائلات هنا تمارسها، والمهرجان هو المكان الذي تُقارن فيه النتائج. الزائر مرحَّب به، وهو هناك في الغالب ليشاهد أناسًا يحرصون على الإتقان.",
      ),
      note(
        "calloutNotice",
        "Show camels are grouped by type. The dark-coated camels are called majahim and the lighter ones asayel.",
        "تُقسَّم إبل المزاينة إلى فئات. الإبل الداكنة تُسمّى المجاهيم، والفاتحة تُسمّى الأصايل.",
      ),
    ],
  },
  "d0000000-0000-4000-8000-000000000004": {
    hero: "sby",
    headline: { en: "An island set aside for wildlife", ar: "جزيرة خُصّصت للحياة البرية" },
    intro: {
      en: "Off the coast near Jebel Dhanna lies Sir Bani Yas, the island that Sheikh Zayed turned into a nature reserve in the 1970s.",
      ar: "قبالة الساحل قرب جبل الظنة تقع صير بني ياس، الجزيرة التي حوّلها الشيخ زايد إلى محمية طبيعية في سبعينيات القرن الماضي.",
    },
    blocks: [
      h("Room to roam", "متّسعٌ للتجوال"),
      p(
        "Much of the island is given over to the Arabian Wildlife Park, where animals move freely across open grassland. The best known is the Arabian oryx, the white antelope with long straight horns that had disappeared from the wild before breeding programmes like this one helped bring it back. Gazelles, giraffes and cheetahs share the park.",
        "جزء كبير من الجزيرة مخصّص لمنتزه الحياة البرية العربية، حيث تتحرك الحيوانات بحرّية في مراعٍ مفتوحة. أشهرها المها العربي، الظبي الأبيض ذو القرنين الطويلين المستقيمين، الذي اختفى من البرية قبل أن تساعد برامج الإكثار مثل هذا البرنامج على إعادته. وتشاركه المنتزه الغزلان والزرافات والفهود.",
      ),
      note(
        "calloutDidYouKnow",
        "The island is named after the Bani Yas, the same tribal confederation whose home was Liwa Oasis.",
        "تحمل الجزيرة اسم بني ياس، الحلف القبلي نفسه الذي كانت واحة ليوا موطنه.",
      ),
      h("Older than the reserve", "أقدم من المحمية"),
      p(
        "People were here long before the wildlife programme. In the 1990s archaeologists uncovered the remains of a Christian monastery and church on the island, dated to around the 7th and 8th centuries. It is the kind of find that quietly rearranges what you assumed about a place.",
        "عاش الناس هنا قبل برنامج الحياة البرية بزمن طويل. في تسعينيات القرن الماضي كشف علماء الآثار عن بقايا دير وكنيسة مسيحيين في الجزيرة يعودان إلى نحو القرنين السابع والثامن الميلاديين. اكتشافٌ يعيد بهدوء ترتيب ما كنت تظنه عن المكان.",
      ),
      figure("sbyMangrove", "Mangroves at the water's edge. Illustration.", "أشجار القرم عند حافة الماء. رسم توضيحي."),
      note(
        "calloutLookFor",
        "The hills in the middle of the island are a salt dome, pushed up from deep underground. Their streaked colours come from minerals.",
        "التلال في وسط الجزيرة قبّة ملحية اندفعت من أعماق الأرض. وألوانها المخطّطة مصدرها المعادن.",
      ),
      p(
        "The island is reached by boat from Jebel Dhanna. Check how visits are arranged before you travel.",
        "يُوصَل إلى الجزيرة بالقارب من جبل الظنة. تحقّق من ترتيبات الزيارة قبل السفر.",
      ),
    ],
  },
  "d0000000-0000-4000-8000-000000000005": {
    hero: "delma",
    headline: { en: "The pearl island", ar: "جزيرة اللؤلؤ" },
    intro: {
      en: "Delma is a small island far out in the Gulf, reached by ferry, and one of the longest-inhabited places in the emirate.",
      ar: "دلما جزيرة صغيرة بعيدة في الخليج، يُوصَل إليها بالعبّارة، وهي من أقدم الأماكن المأهولة في الإمارة.",
    },
    blocks: [
      h("Seven thousand years of staying", "سبعة آلاف عام من البقاء"),
      p(
        "Archaeologists working on Delma have found traces of a settlement around seven thousand years old. Among the finds were pottery that links the island to trade with Mesopotamia, and charred date stones that are among the earliest evidence of dates being eaten in the region. What kept people here was simple: Delma has fresh water.",
        "عثر علماء الآثار في دلما على آثار مستوطنة عمرها نحو سبعة آلاف عام. من بين المكتشفات فخار يربط الجزيرة بالتجارة مع بلاد الرافدين، ونوى تمر متفحّم يُعدّ من أقدم الأدلة على أكل التمر في المنطقة. وما أبقى الناس هنا بسيط: في دلما ماء عذب.",
      ),
      note(
        "calloutHeritage",
        "For centuries Delma was a centre of the Gulf pearl trade. Diving boats stopped here for water and supplies, and merchants on the island bought and sold the season's pearls.",
        "ظلّت دلما قرونًا مركزًا لتجارة اللؤلؤ في الخليج. كانت سفن الغوص تتوقف فيها للتزوّد بالماء والمؤن، وكان تجار الجزيرة يشترون لؤلؤ الموسم ويبيعونه.",
      ),
      h("A merchant's house", "بيت تاجر"),
      p(
        "That trade left buildings behind. The Delma Museum occupies the former house of a pearl merchant, built of coral stone and gypsum in the island's old quarter, near a small group of historic mosques.",
        "تركت تلك التجارة مبانيَ خلفها. يقع متحف دلما في بيت كان لتاجر لؤلؤ، مبنيّ من الحجر المرجاني والجص في الحي القديم من الجزيرة، قرب مجموعة صغيرة من المساجد التاريخية.",
      ),
      figure("delmaHouse", "A coral-stone courtyard house. Illustration, not the museum itself.", "بيت بفناء من الحجر المرجاني. رسم توضيحي وليس المتحف نفسه."),
      note(
        "calloutNotice",
        "Coral-stone walls are rough and pale. Look closely and you can see fragments of shell and coral in the surface.",
        "جدران الحجر المرجاني خشنة وفاتحة اللون. تأمّلها عن قرب تجد فيها شظايا الصدف والمرجان.",
      ),
      p(
        "The pearl trade faded in the twentieth century, but the harbour is still the centre of island life, and fishing boats still go out from it.",
        "خبت تجارة اللؤلؤ في القرن العشرين، لكن الميناء ما زال قلب الحياة في الجزيرة، وما زالت قوارب الصيد تخرج منه.",
      ),
    ],
  },
  "d0000000-0000-4000-8000-000000000006": {
    hero: "mirfa",
    headline: { en: "A coast town with time to spare", ar: "بلدة ساحلية لا تستعجل" },
    intro: {
      en: "Al Mirfa sits on the Gulf coast between Abu Dhabi city and Ruwais. It is a quiet town with a long beach, and for many travellers the first sight of the sea in Al Dhafra.",
      ar: "تقع المرفأ على ساحل الخليج بين مدينة أبوظبي والرويس. بلدة هادئة بشاطئ طويل، وهي لكثير من المسافرين أول إطلالة على البحر في الظفرة.",
    },
    blocks: [
      h("From nets to sails", "من الشباك إلى الأشرعة"),
      p(
        "Like most settlements on this coast, Mirfa lived from the sea, by fishing and pearling. The water here stays shallow and calm a long way out, which is why small boats worked it for generations and why the beach suits an unhurried afternoon now.",
        "مثل معظم بلدات هذا الساحل، عاشت المرفأ من البحر: صيدًا وغوصًا على اللؤلؤ. الماء هنا ضحل وهادئ لمسافة بعيدة، ولهذا عملت فيه القوارب الصغيرة أجيالًا، ولهذا يناسب الشاطئ اليوم عصرًا بلا عجلة.",
      ),
      note(
        "calloutDidYouKnow",
        "Al Mirfa hosts the Al Dhafra Water Festival, with kitesurfing and traditional dhow sailing races off the town beach.",
        "تستضيف المرفأ مهرجان الظفرة البحري، وفيه التزلج الشراعي وسباقات المحامل الشراعية التقليدية قبالة شاطئ البلدة.",
      ),
      figure("mirfaKites", "Sails off the beach. Illustration.", "أشرعة قبالة الشاطئ. رسم توضيحي."),
      h("What to do with an afternoon", "ماذا تفعل بعصرٍ كامل"),
      p(
        "Walk the corniche, watch the tide move across the flats, and let the day be short on plans. Mirfa is also a natural pause on the road west to the Jebel Dhanna ferry, the crossing point for Delma and Sir Bani Yas.",
        "تمشَّ على الكورنيش، وراقب المدّ وهو يعبر المسطحات، ودَع اليوم بلا خطط كثيرة. والمرفأ أيضًا استراحة طبيعية على الطريق غربًا إلى عبّارة جبل الظنة، نقطة العبور إلى دلما وصير بني ياس.",
      ),
      note(
        "calloutLookFor",
        "At low tide, wading birds feed on the exposed flats close to shore.",
        "عند الجزر تتغذى الطيور الخوّاضة على المسطحات المكشوفة قرب الشاطئ.",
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
