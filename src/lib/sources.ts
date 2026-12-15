/**
 * Research sources behind each place guide (src/lib/editorial.ts) and its stamp stories.
 * Shown to admins only on /admin/content. Add a source before adding any claim it supports.
 */
export type Source = { title: string; org: string; url: string; accessed: string; supports: string };
export type PlaceSources = { lastVerified: string; sources: Source[]; pending?: string };

const ACCESSED = "2026-12-15";
const s = (title: string, org: string, url: string, supports: string): Source => ({ title, org, url, accessed: ACCESSED, supports });

const DCT = "Department of Culture and Tourism – Abu Dhabi";
const VISIT = "Experience Abu Dhabi (DCT Abu Dhabi)";

export const PLACE_SOURCES: Record<string, PlaceSources> = {
  "d0000000-0000-4000-8000-000000000001": {
    lastVerified: ACCESSED,
    sources: [
      s("Liwa Oasis", DCT, "https://abudhabiculture.ae/en/cultural-heritage/tangible/cultural-landscapes-and-oases/liwa-oasis", "Location, 100 km arc, water table, dunes over 150 m, Bani Yas, pre-oil life, the Liwa forts, Al Meel Fort's origin, Dhafeer and Mezaira'a beside water sources, wall heights and gun holes."),
      s("Guarding the tribes of Liwa Oasis", "Aletihad News Center", "https://en.aletihad.ae/news/culture/4579511/guarding-the-tribes-of-liwa-oasis--a-look-at-the-forts-that", "Al Dhafra Fort built in 2017 with a museum; forts restored in the 1980s."),
      s("Liwa International Festival", VISIT, "https://visitabudhabi.ae/en/events/liwa-international-festival", "Liwa forts open as cultural cafés and pop-up shops during the festival."),
    ],
  },
  "d0000000-0000-4000-8000-000000000002": {
    lastVerified: ACCESSED,
    sources: [
      s("Tel Moreeb", VISIT, "https://visitabudhabi.ae/en/things-to-do/nature-and-wildlife/natural-wonders/tel-moreeb", "Height over 300 m, 50° incline, first climbed by drivers in 2001, Moreeb Hill Climb, open year-round, paved road, climbing on foot."),
      s("Liwa International Festival 2027 to take place in Al Dhafra Region", "Abu Dhabi Media Office", "https://www.mediaoffice.abudhabi/en/arts-culture/under-the-patronage-of-hamdan-bin-zayed-liwa-international-festival-2027-liwa-2027-to-take-place-in-al-dhafra-region/", "Discover festival guide: 11 Dec 2026 to 2 Jan 2027 at Liwa desert, held around Tal Moreeb since 2001, heritage, sport, entertainment and family activities, Liwa Village."),
      s("Liwa International Festival", VISIT, "https://visitabudhabi.ae/en/events/liwa-international-festival", "Discover festival guide: motorsport at Tal Moreeb, falconry competitions, craft souk workshops (perfume-making, henna, weaving, coffee), Liwa forts open as cultural cafés."),
      s("Plan Your Visit", "Liwa Village (official site)", "https://liwavillage.ae/en/visit-us", "Discover festival guide: Liwa Village hours, Sunday to Thursday 4pm to midnight, Friday and Saturday 4pm to 2am."),
      s("The Empty Quarter", VISIT, "https://visitabudhabi.ae/en/plan-your-trip/article-hub/the-empty-quarter", "The name means Terrifying Mountain."),
      s("Desert Traditions itinerary", VISIT, "https://visitabudhabi.ae/en/things-to-do/itineraries/desert-traditions", "Liwa is about 250 km, 2.5 to 3 hours, from Abu Dhabi city."),
    ],
  },
  "d0000000-0000-4000-8000-000000000003": {
    lastVerified: ACCESSED,
    pending: "Town history and its founding date: no official source found yet. No real stamp place confirmed, so its two sample stops are paused.",
    sources: [
      s("Madinat Zayed Mazayna", "Abu Dhabi Media Office", "https://www.mediaoffice.abudhabi/en/topic/madinat-zayed-mazayna/", "Part of Al Dhafra Festival; camels judged for appearance, lineage and elegance."),
      s("20th Al Dhafra Festival to kick off in Suwaihan tomorrow", "Emirates News Agency (WAM)", "https://www.wam.ae/en/article/17hrxgn-20th-dhafra-festival-kick-off-suwaihan-tomorrow", "Organised by the Abu Dhabi Heritage Authority; Asayel, Majaheem and Wadh categories; traditional market; Madinat Zayed stage 3–10 Dec 2026."),
    ],
  },
  "d0000000-0000-4000-8000-000000000004": {
    lastVerified: ACCESSED,
    sources: [
      s("The Church and Monastery of Sir Bani Yas (booklet)", DCT, "https://library.dctabudhabi.ae/sites/default/files/2025-04/sir_bani_yas_0.pdf", "9 km off Jebel Dhanna, 170 km from Abu Dhabi, 87 km², salt domes to 148 m, 8,000 years of activity, pearling villages, 1992 survey supported by Sheikh Zayed."),
      s("The Church and Monastery of Sir Bani Yas", DCT, "https://abudhabiculture.ae/en/cultural-resources/publications/the-church-and-monastery-of-sir-bani-yas", "Nature reserve, thousands of animals and birds including endangered species, 7th–8th century church and monastery."),
      s("Sir Bani Yas Church and Monastery", DCT, "https://abudhabiculture.getanchor.io/en/experience/historic-landmarks/sir-bani-yas-church-and-monastry.html", "Plaster crosses, church plan, finds on fishing, livestock and trade, continued after Islam."),
      s("The Church and Monastery of Sir Bani Yas Island", VISIT, "https://visitabudhabi.ae/en/things-to-do/culture/heritage/church-and-monastery-sir-bani-yas-island", "Open to the public; earliest known Christian site in the UAE."),
      s("Tel Moreeb: things to do in Al Dhafra", VISIT, "https://visitabudhabi.ae/en/things-to-do/nature-and-wildlife/natural-wonders/tel-moreeb", "Safari at the Arabian Wildlife Park."),
    ],
  },
  "d0000000-0000-4000-8000-000000000005": {
    lastVerified: ACCESSED,
    pending: "Opening hours differ between official pages, so none are shown.",
    sources: [
      s("Delma Museum", DCT, "https://abudhabiculture.ae/en/cultural-sites/museums/delma-museum", "7,000 years of settlement, pearl trade, Bait Al Muraikhi, midbasah, donated pearling tools and anchors, the four surviving buildings and three mosques."),
      s("Delma Museum (booklet)", DCT, "https://library.dctabudhabi.ae/sites/default/files/2025-04/delma_museum_0.pdf", "Salt dome, haematite and red colour, water, Neolithic to Late Islamic sites, house built early 20th century."),
      s("Delma Museum publication", DCT, "https://abudhabiculture.ae/en/cultural-resources/publications/delma-museum", "Annual pearling market and fresh water; unique collection of three traditional mosques."),
      s("Restored Delma Museum journeys into Abu Dhabi's maritime legacy", DCT, "https://dct.gov.ae/en/media.centre/press.releases/restored.delma.museum.journeys.into.abu.dhabis.maritime.legacy.aspx", "42 km off the coast; reopened in 2023."),
      s("Delma Museum", VISIT, "https://visitabudhabi.ae/en/things-to-do/culture/museums-and-art/delma-museum", "Free entry; ferry from Jebel Dhanna of around 90 minutes."),
    ],
  },
  "d0000000-0000-4000-8000-000000000006": {
    lastVerified: ACCESSED,
    sources: [
      s("Al Mirfa", VISIT, "https://visitabudhabi.ae/en/where-to-go/marinas-waterfronts/al-mirfa", "Coastal town about 160 km west of Abu Dhabi; Al Dhafra Watersports Festival in February and its events."),
      s("Mirfa Beach", VISIT, "https://visitabudhabi.ae/en/where-to-go/beaches/mirfa-beach", "Only developed beach in Al Dhafra, free entry, nearby town supplies, best months January to March."),
      s("Tel Moreeb: things to do in Al Dhafra", VISIT, "https://visitabudhabi.ae/en/things-to-do/nature-and-wildlife/natural-wonders/tel-moreeb", "Mangroves at Al Mugheirah Bay."),
    ],
  },
};
