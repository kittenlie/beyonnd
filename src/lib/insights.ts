/** The AI summary runs only from this many responses. */
export const MIN_RESPONSES = 5;
/** A summary can be refreshed once an hour. */
export const REFRESH_MS = 60 * 60 * 1000;

export interface Theme {
  label: string;
  type: "praise" | "suggestion";
  responseIds: string[];
  /** One "Try this" line, for suggestions only. */
  tip: string | null;
}

const HAS_DIGIT = /[0-9\u0660-\u0669\u06F0-\u06F9]/;

/**
 * Checks what the model sent back. Returns null when it is not the agreed shape.
 * Ids that are not real responses are dropped, themes left with none are dropped,
 * and any text containing a number is refused: the app does the counting, never the model.
 */
export function cleanThemes(raw: unknown, validIds: ReadonlySet<string>): Theme[] | null {
  if (raw === null || typeof raw !== "object") return null;
  const list = (raw as Record<string, unknown>)["themes"];
  if (!Array.isArray(list)) return null;
  const themes: Theme[] = [];
  for (const item of list) {
    if (item === null || typeof item !== "object") return null;
    const entry = item as Record<string, unknown>;
    const label = entry["label"];
    const type = entry["type"];
    const ids = entry["response_ids"];
    const tip = entry["try_this"];
    if (typeof label !== "string" || (type !== "praise" && type !== "suggestion") || !Array.isArray(ids)) return null;
    const responseIds = [...new Set(ids.filter((id): id is string => typeof id === "string" && validIds.has(id)))];
    if (responseIds.length === 0 || label.trim() === "" || HAS_DIGIT.test(label)) continue;
    const cleanTip = type === "suggestion" && typeof tip === "string" && tip.trim() !== "" && !HAS_DIGIT.test(tip) ? tip.trim() : null;
    themes.push({ label: label.trim(), type, responseIds, tip: cleanTip });
  }
  return themes;
}

/** Counts are worked out when shown, from the responses that still exist. */
export function themeCount(theme: Theme, existingIds: ReadonlySet<string>): number {
  return theme.responseIds.filter((id) => existingIds.has(id)).length;
}

export function nextRefreshAt(generatedAt: string): number {
  return new Date(generatedAt).getTime() + REFRESH_MS;
}
export function canRefresh(generatedAt: string | null, now: number): boolean {
  return generatedAt === null || now >= nextRefreshAt(generatedAt);
}

/** Reads a stored summary back; anything unexpected counts as no summary. */
export function readStoredThemes(value: unknown): { lang: string; themes: Theme[] } | null {
  if (value === null || typeof value !== "object" || Array.isArray(value)) return null;
  const record = value as Record<string, unknown>;
  const list = record["themes"];
  if (!Array.isArray(list)) return null;
  const themes = list.flatMap((item): Theme[] => {
    if (item === null || typeof item !== "object") return [];
    const entry = item as Record<string, unknown>;
    const { label, type, responseIds, tip } = entry;
    if (typeof label !== "string" || (type !== "praise" && type !== "suggestion") || !Array.isArray(responseIds)) return [];
    return [
      {
        label,
        type,
        responseIds: responseIds.filter((id): id is string => typeof id === "string"),
        tip: typeof tip === "string" ? tip : null,
      },
    ];
  });
  return { lang: typeof record["lang"] === "string" ? record["lang"] : "en", themes };
}
