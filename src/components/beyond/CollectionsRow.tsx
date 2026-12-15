import { Check } from "lucide-react";
import { useEffect, useState } from "react";

import { useI18n } from "@/lib/i18n/I18nProvider";
import { cn } from "@/lib/utils";

import { Celebration } from "./Celebration";
import { Glyph } from "./Glyph";
import { ProgressRing } from "./ProgressRing";
import { DemoBadge } from "./Tags";

export interface CollectionItem {
  id: string;
  name: string;
  glyph: string | null;
  done: number;
  total: number;
  complete: boolean;
  isDemo: boolean;
}

function readCelebrated(key: string): string[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(key) ?? "[]");
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === "string") : [];
  } catch {
    return [];
  }
}

/** Collections are visual only: progress, and a small celebration the first time one completes. */
export function CollectionsRow({ items, userId }: { items: CollectionItem[]; userId: string }) {
  const { t } = useI18n();
  const [celebrating, setCelebrating] = useState<string[]>([]);
  const completeIds = items
    .filter((item) => item.complete)
    .map((item) => item.id)
    .join(",");

  useEffect(() => {
    if (!completeIds) return;
    const key = `beyond_collections_celebrated_${userId}`;
    const seen = readCelebrated(key);
    const all = completeIds.split(",");
    const fresh = all.filter((id) => !seen.includes(id));
    if (fresh.length === 0) return;
    setCelebrating(fresh);
    try {
      localStorage.setItem(key, JSON.stringify(all));
    } catch {
      // Storage blocked: the celebration simply plays again next time.
    }
  }, [completeIds, userId]);

  if (items.length === 0) return null;
  return (
    <section aria-labelledby="collections-title">
      <h2 id="collections-title" className="text-lg font-extrabold text-secondary">
        {t("collectionsTitle")}
      </h2>
      <p className="text-muted-foreground">{t("collectionsNote")}</p>
      <ul className="-mx-4 mt-3 flex gap-3 overflow-x-auto px-4 pt-1 pb-4">
        {items.map((item) => (
          <li
            key={item.id}
            data-testid="collection"
            data-complete={item.complete}
            className={cn(
              "relative flex w-36 shrink-0 flex-col items-center gap-2 rounded-2xl border p-3 text-center shadow-soft",
              item.complete ? "border-gold bg-card" : "bg-background",
              celebrating.includes(item.id) && "animate-pop",
            )}
          >
            {celebrating.includes(item.id) && <Celebration />}
            <ProgressRing value={item.total === 0 ? 0 : item.done / item.total} size={64} stroke={6}>
              {item.complete ? (
                <Check className="size-7 text-success" aria-hidden="true" strokeWidth={3} />
              ) : (
                <Glyph glyph={item.glyph} className="size-6 text-secondary" />
              )}
            </ProgressRing>
            <span className="line-clamp-2 leading-snug font-bold text-foreground">{item.name}</span>
            <span className="text-sm text-muted-foreground">
              {item.complete ? t("collectionComplete") : t("collectionCount", { n: item.done, total: item.total })}
            </span>
            {item.isDemo && <DemoBadge />}
          </li>
        ))}
      </ul>
    </section>
  );
}
