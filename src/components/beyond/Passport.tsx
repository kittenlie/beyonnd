import { Link } from "@tanstack/react-router";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { useI18n } from "@/lib/i18n/I18nProvider";
import { formatDate, localized } from "@/lib/passport";
import type { LiveExperience } from "@/lib/visitor";
import { cn } from "@/lib/utils";

import { StampSeal } from "./StampSeal";
import { StarPattern } from "./StarPattern";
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
      className="relative mx-auto block aspect-[3/4] w-full max-w-[18rem] overflow-hidden rounded-2xl border-2 border-gold bg-secondary text-secondary-foreground shadow-book focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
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
          <span className="eyebrow mt-5 opacity-80">{t("tapToOpen")}</span>
        </span>
      </span>
    </button>
  );
}

interface PassportPagesProps {
  /** Every page of the passport, six slots each. */
  pages: PassportSlot[][];
  /** The page to show first, counted from 1. */
  initialPage: number;
  /** Plays the cover swinging away, once, right after opening. */
  justOpened: boolean;
  onClose: () => void;
}

const pagerButton =
  "inline-flex size-11 items-center justify-center rounded-full border text-secondary hover:bg-sand/60 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-30";

/** The open passport: swipe sideways between pages of six slots. Collected stamps are inked; the rest are dotted outlines. */
export function PassportPages({ pages, initialPage, justOpened, onClose }: PassportPagesProps) {
  const { t, lang } = useI18n();
  const track = useRef<HTMLDivElement>(null);
  const first = useRef(Math.min(Math.max(initialPage, 1), Math.max(pages.length, 1)));
  const [page, setPage] = useState(first.current);
  const pageCount = pages.length;

  function show(next: number, smooth: boolean) {
    track.current?.children[next - 1]?.scrollIntoView({
      behavior: smooth ? "smooth" : "auto",
      inline: "start",
      block: "nearest",
    });
  }

  useEffect(() => {
    if (first.current > 1) show(first.current, false);
  }, []);

  function onScroll() {
    const el = track.current;
    if (!el || el.clientWidth === 0) return;
    // scrollLeft runs negative in right-to-left layouts.
    const next = Math.round(Math.abs(el.scrollLeft) / el.clientWidth) + 1;
    if (next !== page) setPage(next);
  }

  return (
    <div className="relative mx-auto w-full max-w-sm">
      <div
        className="overflow-hidden rounded-xl border border-gold/70 bg-card shadow-book"
        data-testid="passport-pages"
      >
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-b border-dashed ps-5 pe-3 py-2">
          <p className="eyebrow truncate text-muted-foreground" data-testid="passport-page">
            {t("pageOf", { n: page, total: pageCount })}
          </p>
          <button type="button" onClick={onClose} aria-label={t("closePassport")} className={pagerButton}>
            <X className="size-5" aria-hidden="true" />
          </button>
        </div>
        <div
          ref={track}
          onScroll={onScroll}
          className="flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain [scrollbar-width:none]"
        >
          {pages.map((slots, index) => (
            <ul
              key={index}
              aria-label={t("pageOf", { n: index + 1, total: pageCount })}
              className="grid w-full shrink-0 snap-start grid-cols-2 content-start gap-x-4 gap-y-8 px-5 py-8"
            >
              {slots.map(({ experience, stampedAt }) => {
                const title = localized(lang, experience.title_en, experience.title_ar);
                return (
                  <li key={experience.id}>
                    <Link
                      to="/experience/$experienceId"
                      params={{ experienceId: experience.id }}
                      data-testid={stampedAt ? "slot-stamped" : "slot-locked"}
                      className="flex min-h-36 flex-col items-center gap-3 rounded-xl p-1 text-center focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <StampSeal glyph={experience.stamp_glyph} seed={experience.id} inked={stampedAt !== null} />
                      <span
                        className={cn(
                          "line-clamp-2 text-sm leading-snug font-bold",
                          stampedAt ? "text-foreground" : "text-muted-foreground",
                        )}
                      >
                        {title.text}
                      </span>
                      {stampedAt ? (
                        <span className="text-xs text-muted-foreground">{formatDate(lang, stampedAt)}</span>
                      ) : (
                        <span className="sr-only">{t("notStampedYet")}</span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          ))}
        </div>
        {pageCount > 1 && (
          <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 border-t border-dashed px-3 py-2">
            <button
              type="button"
              onClick={() => show(page - 1, true)}
              disabled={page <= 1}
              aria-label={t("prevPage")}
              className={pagerButton}
            >
              <ChevronLeft className="size-5 rtl:rotate-180" aria-hidden="true" />
            </button>
            <p className="flex flex-col items-center gap-1.5 text-center text-xs text-muted-foreground">
              <span className="flex gap-1.5" aria-hidden="true">
                {pages.map((_, index) => (
                  <span
                    key={index}
                    className={cn("size-1.5 rounded-full", index + 1 === page ? "bg-primary" : "bg-border")}
                  />
                ))}
              </span>
              {t("swipeHint")}
            </p>
            <button
              type="button"
              onClick={() => show(page + 1, true)}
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
          className="pointer-events-none absolute inset-0 origin-left animate-cover-open rounded-xl border-2 border-gold bg-secondary motion-reduce:hidden rtl:origin-right"
        />
      )}
    </div>
  );
}
