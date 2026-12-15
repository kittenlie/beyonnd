import type { DictKey } from "@/lib/i18n/dictionary";

export const ENJOYED_CHIPS: readonly { id: string; label: DictKey }[] = [
  { id: "hospitality", label: "chipHospitality" },
  { id: "quality", label: "chipQuality" },
  { id: "atmosphere", label: "chipAtmosphere" },
  { id: "value", label: "chipValue" },
  { id: "authenticity", label: "chipAuthenticity" },
  { id: "cleanliness", label: "chipCleanliness" },
  { id: "easy_to_find", label: "chipEasyToFind" },
];
export const IMPROVE_CHIPS: readonly { id: string; label: DictKey }[] = [
  { id: "language", label: "chipLanguage" },
  { id: "prices", label: "chipPrices" },
  { id: "waiting", label: "chipWaiting" },
  { id: "signage", label: "chipSignage" },
  { id: "accessibility", label: "chipAccessibility" },
  { id: "hours", label: "chipHours" },
];

/** The six Discover categories, shared by places, businesses and experiences. */
export const CATEGORIES: readonly { id: string; label: DictKey }[] = [
  { id: "heritage", label: "catHeritage" },
  { id: "nature", label: "catNature" },
  { id: "oases", label: "catOases" },
  { id: "crafts", label: "catCrafts" },
  { id: "food", label: "catFood" },
  { id: "islands", label: "catIslands" },
];

export interface FeedbackRow {
  id: string | null;
  rating: number | null;
  enjoyed_tags: string[] | null;
  improve_tags: string[] | null;
  comment: string | null;
  would_return: "yes" | "maybe" | "no" | null;
  submitted_on: string | null;
}

function countChips(lists: (string[] | null)[], known: readonly { id: string }[]) {
  const counts = new Map<string, number>();
  for (const list of lists) for (const id of new Set(list ?? [])) counts.set(id, (counts.get(id) ?? 0) + 1);
  return known
    .map((chip) => ({ id: chip.id, n: counts.get(chip.id) ?? 0 }))
    .filter((chip) => chip.n > 0)
    .sort((a, b) => b.n - a.n);
}

/** Every number the dashboard shows comes from here, with its own n. */
export function summarizeFeedback(rows: readonly FeedbackRow[]) {
  const ratings = rows.flatMap((row) => (row.rating === null ? [] : [row.rating]));
  const intents = rows.flatMap((row) => (row.would_return === null ? [] : [row.would_return]));
  return {
    count: rows.length,
    ratingN: ratings.length,
    ratingAvg: ratings.length === 0 ? null : Math.round((ratings.reduce((a, b) => a + b, 0) / ratings.length) * 10) / 10,
    returnN: intents.length,
    returnYes: intents.filter((value) => value === "yes").length,
    returnMaybe: intents.filter((value) => value === "maybe").length,
    returnNo: intents.filter((value) => value === "no").length,
    enjoyed: countChips(
      rows.map((row) => row.enjoyed_tags),
      ENJOYED_CHIPS,
    ),
    improve: countChips(
      rows.map((row) => row.improve_tags),
      IMPROVE_CHIPS,
    ),
    comments: rows.flatMap((row) => {
      const text = row.comment?.trim();
      return text && row.id ? [{ id: row.id, text, date: row.submitted_on }] : [];
    }),
  };
}

/** The last 7 days (oldest first, today last) and the all-time total. */
export function stampSeries(days: readonly { day: string; stamps: number }[], today: Date) {
  const byDay = new Map(days.map((row) => [row.day, row.stamps]));
  const last7 = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() - (6 - index)));
    const day = date.toISOString().slice(0, 10);
    return { day, n: byDay.get(day) ?? 0 };
  });
  return {
    last7,
    last7Total: last7.reduce((sum, row) => sum + row.n, 0),
    total: days.reduce((sum, row) => sum + row.stamps, 0),
  };
}
