import { Link } from "@tanstack/react-router";
import { ChevronLeft, ChevronRight, X } from "lucide-react";

import { useI18n } from "@/lib/i18n/I18nProvider";
import { formatDate, localized } from "@/lib/passport";
import type { LiveExperience } from "@/lib/visitor";
import { cn } from "@/lib/utils";

import { StampSeal } from "./StampSeal";
import { StarPattern } from "./StarPattern";
import { DemoBadge } from "./Tags";
import { Wordmark, WordmarkAr } from "./Wordmark";

export interface PassportSlot {
  experience: LiveExperience;
  /** When the visitor was stamped here, if they were. */
  stampedAt: string | null;
}

/** The closed cover: Palm Green, faint star pattern, gold border. */
export function PassportCover({ name, beyondId, onOpen }: { name: string; beyondId: string; onOpen: () => void }) {
  const { t } = useI18n();
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={t("openPassport")}
      data-testid="passport-cover"
      className="tap-bounce relative mx-auto block aspect-[3/4] w-full max-w-[18rem] overflow-hidden rounded-2xl border-2 border-gold bg-secondary text-secondary-foreground shadow-book focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
    >
      <StarPattern />
      <span aria-hidden="true" className="absolute inset-y-0 start-0 w-3 bg-foreground/25" />
      <span aria-hidden="true" className="absolute inset-3 ms-5 rounded-xl border border-gold/70" />
      <span className="relative flex h-full flex-col items-center justify-between py-10 ps-9 pe-6">
        <span className="flex flex-col items-center gap-3">
          <Wordmark className="text-2xl" />
          <WordmarkAr className="text-xl" />
        </span>
        <span className="rounded-full border border-gold px-5 py-1 text-sm font-bold tracking-[0.3em] uppercase">
          {t("passportLabel")}
        </span>
        <span className="flex max-w-full flex-col items-center">
          <span className="max-w-full truncate text-lg font-bold">{name}</span>
          <bdi dir="ltr" className="font-bold tracking-[0.2em]">
            {beyondId}
          </bdi>
          <span className="mt-4 animate-gentle-bob text-sm">{t("tapToOpen")}</span>
        </span>
      </span>
    </button>
  );
}

interface PassportPagesProps {
  slots: PassportSlot[];
  page: number;
  pageCount: number;
  /** Plays the cover swinging away, once, right after opening. */
  justOpened: boolean;
  onPage: (page: number) => void;
  onClose: () => void;
}

const pagerButton =
  "tap-bounce inline-flex size-11 items-center justify-center rounded-full border bg-background text-secondary shadow-soft disabled:opacity-40 disabled:shadow-none";

/** An open page: six slots, 2 by 3. Collected stamps are inked; the rest are dotted outlines. */
export function PassportPages({ slots, page, pageCount, justOpened, onPage, onClose }: PassportPagesProps) {
  const { t, lang } = useI18n();
  return (
    <div className="relative mx-auto w-full max-w-sm">
      <div className="rounded-2xl border bg-background p-4 shadow-lift" data-testid="passport-pages">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
          <p className="truncate font-bold text-secondary">{t("pageOf", { n: page, total: pageCount })}</p>
          <button type="button" onClick={onClose} aria-label={t("closePassport")} className={pagerButton}>
            <X className="size-5" aria-hidden="true" />
          </button>
        </div>
        <ul key={page} className="mt-4 grid animate-card-in grid-cols-2 gap-3">
          {slots.map(({ experience, stampedAt }) => {
            const title = localized(lang, experience.title_en, experience.title_ar);
            return (
              <li key={experience.id}>
                <Link
                  to="/experience/$experienceId"
                  params={{ experienceId: experience.id }}
                  data-testid={stampedAt ? "slot-stamped" : "slot-locked"}
                  className={cn(
                    "tap-bounce flex h-full min-h-40 flex-col items-center gap-2 rounded-2xl border p-3 text-center focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring",
                    stampedAt ? "border-border bg-card shadow-soft" : "border-dashed border-border",
                  )}
                >
                  <StampSeal glyph={experience.stamp_glyph} seed={experience.id} inked={stampedAt !== null} />
                  <span
                    className={cn(
                      "line-clamp-2 leading-snug font-bold",
                      stampedAt ? "text-foreground" : "text-muted-foreground",
                    )}
                  >
                    {title.text}
                  </span>
                  {stampedAt ? (
                    <span className="text-sm text-muted-foreground">{formatDate(lang, stampedAt)}</span>
                  ) : (
                    <span className="sr-only">{t("notStampedYet")}</span>
                  )}
                  {experience.is_demo && <DemoBadge className="mt-auto" />}
                </Link>
              </li>
            );
          })}
        </ul>
        {pageCount > 1 && (
          <div className="mt-4 flex items-center justify-between">
            <button
              type="button"
              onClick={() => onPage(page - 1)}
              disabled={page <= 1}
              aria-label={t("prevPage")}
              className={pagerButton}
            >
              <ChevronLeft className="size-5 rtl:rotate-180" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onPage(page + 1)}
              disabled={page >= pageCount}
              aria-label={t("nextPage")}
              className={pagerButton}
            >
              <ChevronRight className="size-5 rtl:rotate-180" aria-hidden="true" />
            </button>
          </div>
        )}
      </div>
      {justOpened && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 origin-left animate-cover-open rounded-2xl border-2 border-gold bg-secondary motion-reduce:hidden rtl:origin-right"
        />
      )}
    </div>
  );
}
