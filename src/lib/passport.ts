import type { Lang } from "@/lib/i18n/dictionary";

/** A passport page holds six stamp slots (2 by 3). */
export const SLOTS_PER_PAGE = 6;
/** The scan code is replaced this often, well inside its 60-second life. */
export const QR_REFRESH_MS = 45_000;

export function paginate<T>(items: readonly T[], size: number = SLOTS_PER_PAGE): T[][] {
  const pages: T[][] = [];
  for (let i = 0; i < items.length; i += size) pages.push(items.slice(i, i + size));
  return pages;
}

/** A steady tilt between -6 and 6 degrees, so a seal looks pressed by hand and never jumps. */
export function sealTilt(id: string): number {
  let hash = 0;
  for (let i = 0; i < id.length; i += 1) hash = (hash * 31 + id.charCodeAt(i)) % 9973;
  return (hash % 13) - 6;
}

export interface CollectionLink {
  collection_id: string;
  experience_id: string;
}
export interface CollectionProgress {
  done: number;
  total: number;
  complete: boolean;
}

/** Counts only live experiences, so a paused place never blocks a collection. */
export function collectionProgress(
  links: readonly CollectionLink[],
  liveIds: ReadonlySet<string>,
  stampedIds: ReadonlySet<string>,
): Map<string, CollectionProgress> {
  const result = new Map<string, CollectionProgress>();
  for (const link of links) {
    if (!liveIds.has(link.experience_id)) continue;
    const entry = result.get(link.collection_id) ?? { done: 0, total: 0, complete: false };
    entry.total += 1;
    if (stampedIds.has(link.experience_id)) entry.done += 1;
    entry.complete = entry.done === entry.total;
    result.set(link.collection_id, entry);
  }
  return result;
}

/** Stamp ids that were not there before. */
export function newStampIds(known: ReadonlySet<string>, current: readonly string[]): string[] {
  return current.filter((id) => !known.has(id));
}

/** Content has _en and _ar columns; when one is missing, show the other and say so. */
export function localized(lang: Lang, en: string | null | undefined, ar: string | null | undefined) {
  const own = (lang === "ar" ? ar : en)?.trim();
  if (own) return { text: own, untranslated: false };
  const other = (lang === "ar" ? en : ar)?.trim();
  return { text: other ?? "", untranslated: Boolean(other) };
}

/** Western digits in both languages. */
export function formatDate(lang: Lang, iso: string): string {
  return new Intl.DateTimeFormat(lang === "ar" ? "ar-AE-u-nu-latn" : "en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(iso));
}

/** Localized date and time for a collected passport memory. */
export function formatDateTime(lang: Lang, iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat(lang === "ar" ? "ar-AE-u-nu-latn" : "en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

export function formatCode(code: string): string {
  return `${code.slice(0, 3)} ${code.slice(3)}`;
}

export interface StopCandidate {
  id: string;
  category: string | null;
  area: string | null;
}

/**
 * "Next stop" is a plain rule, not AI: live experiences the visitor has not stamped,
 * preferring a category and an area they have not been to yet. Ties keep the listed order.
 */
export function nextStops<T extends StopCandidate>(
  experiences: readonly T[],
  stampedIds: ReadonlySet<string>,
  count = 2,
): T[] {
  const seenCategories = new Set<string>();
  const seenAreas = new Set<string>();
  for (const item of experiences) {
    if (!stampedIds.has(item.id)) continue;
    if (item.category) seenCategories.add(item.category);
    if (item.area) seenAreas.add(item.area);
  }
  const left = experiences.filter((item) => !stampedIds.has(item.id));
  const picks: T[] = [];
  while (picks.length < count && left.length > 0) {
    let best = 0;
    let bestScore = -1;
    left.forEach((item, index) => {
      const score =
        (item.category && !seenCategories.has(item.category) ? 2 : 0) +
        (item.area && !seenAreas.has(item.area) ? 1 : 0);
      if (score > bestScore) {
        best = index;
        bestScore = score;
      }
    });
    const [pick] = left.splice(best, 1);
    if (!pick) break;
    picks.push(pick);
    if (pick.category) seenCategories.add(pick.category);
    if (pick.area) seenAreas.add(pick.area);
  }
  return picks;
}
