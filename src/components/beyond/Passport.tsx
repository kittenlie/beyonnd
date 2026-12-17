import { Link } from "@tanstack/react-router";
import { ChevronLeft, ChevronRight, MapPin, X } from "lucide-react";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";

import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useI18n } from "@/lib/i18n/I18nProvider";
import { formatDate, formatDateTime, localized } from "@/lib/passport";
import { storyQueryOptions } from "@/lib/visitor";
import { stampDateText, stampLook, STAMP_INK_VALUES } from "@/lib/stamp-art";
import type { LiveExperience } from "@/lib/visitor";
import { cn } from "@/lib/utils";

import { Glyph } from "./Glyph";
import { StarPattern } from "./StarPattern";
import { Wordmark, WordmarkAr } from "./Wordmark";

export interface PassportSlot {
  experience: LiveExperience;
  /** When the visitor was stamped here, if they were. */
  stampedAt: string | null;
  business?: { name_en: string | null; name_ar: string | null; area: string | null } | null;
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
        <span className="flex flex-col items-center gap-3"><Wordmark className="text-2xl" /><WordmarkAr className="text-xl" /></span>
        <span className="rounded-full border border-gold px-5 py-1 text-sm font-bold tracking-[0.3em] uppercase">{t("passportLabel")}</span>
        <span className="flex max-w-full flex-col items-center">
          <span className="max-w-full truncate text-lg font-bold">{name}</span>
          <bdi dir="ltr" className="font-bold tracking-[0.2em]">{beyondId}</bdi>
          <span className="eyebrow mt-5 opacity-80">{t("tapToOpen")}</span>
        </span>
      </span>
    </button>
  );
}

interface PassportPagesProps {
  userId: string;
  /** Every spread of the passport, six experiences each. */
  pages: PassportSlot[][];
  initialPage: number;
  justOpened: boolean;
  onClose: () => void;
}

const pagerButton = "inline-flex size-11 items-center justify-center rounded-full border text-secondary hover:bg-sand/60 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-30";
const stampPositions = [
  { left: 17, top: 20, width: 25, layer: 2 },
  { left: 45, top: 17, width: 27, layer: 3 },
  { left: 81, top: 27, width: 26, layer: 1 },
  { left: 29, top: 61, width: 29, layer: 4 },
  { left: 64, top: 57, width: 27, layer: 5 },
  { left: 84, top: 82, width: 24, layer: 2 },
] as const;
const shapeClass: Record<string, string> = {
  circle: "aspect-square rounded-full",
  oval: "aspect-[.72/1] rounded-[50%]",
  rectangle: "aspect-[1.3/1] rounded-md",
  postal: "aspect-[1.2/1] rounded-sm [clip-path:polygon(0_0,82%_0,100%_18%,100%_100%,0_100%)]",
  triangle: "aspect-[1.12/1] [clip-path:polygon(50%_0,100%_100%,0_100%)]",
};

function PassportStamp({ slot, index, onSelect }: { slot: PassportSlot; index: number; onSelect: (slot: PassportSlot) => void }) {
  const { lang, t } = useI18n();
  const experience = slot.experience;
  const look = stampLook(experience.id, {
    shape: experience.stamp_shape,
    ink: experience.stamp_ink,
    border: experience.stamp_border,
  });
  const position = stampPositions[index % stampPositions.length] ?? { left: 17, top: 20, width: 25, layer: 2 };
  const title = localized(lang, experience.title_en, experience.title_ar).text;
  const businessName = localized(lang, slot.business?.name_en, slot.business?.name_ar).text;
  const caption = businessName || localized(lang, experience.destination?.name_en, experience.destination?.name_ar).text || (slot.stampedAt ? t("alDhafra") : t("stampToDiscover"));
  const ink = STAMP_INK_VALUES[look.ink];
  const style = {
    left: `${position.left}%`,
    top: `${position.top}%`,
    width: `${position.width}%`,
    color: ink,
    opacity: slot.stampedAt ? look.strength : 0.26,
    transform: `translate(-50%, -50%) rotate(${look.tilt}deg)`,
    zIndex: position.layer + (slot.stampedAt ? 1 : 0),
    "--stamp-ink": ink,
  } as CSSProperties;
  const borderClass = !slot.stampedAt ? "border-dashed" : look.border === "dashed" ? "border-dashed" : "border-solid";
  const date = slot.stampedAt ? stampDateText(lang, slot.stampedAt) : t("stampComingSoon");

  return (
    <button
      type="button"
      onClick={() => onSelect(slot)}
      aria-label={slot.stampedAt ? `${title}, ${formatDate(lang, slot.stampedAt)}. ${t("memoryView")}` : `${title}. ${t("stampNotCollected")}`}
      data-testid={slot.stampedAt ? "slot-stamped" : "slot-locked"}
      className="group absolute flex flex-col items-center justify-center p-0 text-center transition-transform duration-200 hover:z-30 hover:scale-105 focus-visible:z-40 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 motion-reduce:transition-none"
      style={style}
    >
      <span
        className={cn(
          "relative flex w-full flex-col items-center justify-center gap-1 overflow-hidden border-[2.5px] px-2 py-2 shadow-[0_1px_2px_rgba(40,30,20,.08)]",
          shapeClass[look.shape], borderClass,
          look.border === "double" && slot.stampedAt && "outline outline-1 outline-offset-[-6px] outline-current",
          !slot.stampedAt && "bg-transparent",
          look.grain === 1 && "[background-image:radial-gradient(currentColor_.55px,transparent_.65px)] [background-size:4px_4px]",
          look.grain === 2 && "[background-image:repeating-linear-gradient(135deg,currentColor_0_1px,transparent_1px_4px)]",
        )}
        style={{ borderColor: "currentColor", backgroundColor: slot.stampedAt ? `color-mix(in srgb, ${ink} 5%, transparent)` : "transparent" }}
      >
        <span className="max-w-full truncate text-[7px] font-black tracking-[.16em] leading-none uppercase">{experience.stamp_text || "BEYOND"}</span>
        <Glyph glyph={experience.stamp_glyph} className="size-[27%] min-h-4 min-w-4 shrink-0" strokeWidth={2.2} />
        <span className="max-w-full truncate text-[8px] font-black tracking-[.04em] leading-tight uppercase">{title}</span>
        <span className="max-w-full truncate text-[6px] font-bold tracking-[.13em] leading-none uppercase">{date}</span>
        {look.shape === "postal" && <span aria-hidden="true" className="pointer-events-none absolute end-1 top-1/3 flex gap-0.5">{[0, 1, 2].map((line) => <i key={line} className="h-5 w-px rotate-[18deg] bg-current opacity-70" />)}</span>}
        {look.shape === "triangle" && <span aria-hidden="true" className="absolute bottom-1 text-[5px] font-black tracking-widest">UAE</span>}
      </span>
      <span className="mt-1 max-w-full truncate text-[9px] font-bold text-secondary/85 drop-shadow-[0_1px_0_rgba(255,255,255,.75)]">{caption}</span>
    </button>
  );
}

function StampMemory({ slot, userId, onClose }: { slot: PassportSlot | null; userId: string; onClose: () => void }) {
  const { t, lang } = useI18n();
  const story = useQuery({ ...storyQueryOptions(slot?.experience.id ?? "", userId), enabled: Boolean(slot?.stampedAt && slot.experience.id) });
  if (!slot) return null;
  const experience = slot.experience;
  const title = localized(lang, experience.title_en, experience.title_ar).text;
  const description = localized(lang, experience.description_en, experience.description_ar).text;
  const howTo = localized(lang, experience.how_to_en, experience.how_to_ar).text;
  const business = localized(lang, slot.business?.name_en, slot.business?.name_ar).text;
  const unlockedStory = localized(lang, story.data?.story_en, story.data?.story_ar).text;
  const place = localized(lang, experience.destination?.name_en, experience.destination?.name_ar).text || slot.business?.area || t("alDhafra");
  const look = stampLook(experience.id, { shape: experience.stamp_shape, ink: experience.stamp_ink, border: experience.stamp_border });
  const style = { color: STAMP_INK_VALUES[look.ink], transform: `rotate(${look.tilt}deg)` } as CSSProperties;

  return (
    <Dialog open={Boolean(slot)} onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className="max-h-[88dvh] overflow-y-auto rounded-3xl border-gold/50 bg-card sm:max-w-lg">
        <DialogHeader>
          <p className="eyebrow text-primary">BEYOND · {slot.stampedAt ? t("passportMemoryTitle") : t("lockedStampTitle")}</p>
          <DialogTitle className="text-2xl font-extrabold text-secondary">{title}</DialogTitle>
          <DialogDescription>{slot.stampedAt ? t("memoryExperience") : t("lockedStampBody")}</DialogDescription>
        </DialogHeader>
        <div className="flex items-center justify-center rounded-2xl border border-dashed bg-[linear-gradient(135deg,#f8f5ef,#e8dcc7)] py-7">
          <div className={cn("flex aspect-square w-36 flex-col items-center justify-center gap-2 border-[3px] p-3 text-center", shapeClass[look.shape], look.border === "dashed" ? "border-dashed" : "border-solid", !slot.stampedAt && "opacity-30")} style={style}>
            <span className="text-[9px] font-black tracking-[.2em]">{experience.stamp_text || "BEYOND"}</span>
            <Glyph glyph={experience.stamp_glyph} className="size-12" />
            <span className="text-[10px] font-black uppercase">{title}</span>
            {slot.stampedAt && <span className="text-[8px] font-bold uppercase">{stampDateText(lang, slot.stampedAt)}</span>}
          </div>
        </div>
        {slot.stampedAt ? (
          <div className="space-y-4">
            <MemoryField label={t("memoryCollectedAt")} value={formatDateTime(lang, slot.stampedAt)} />
            <MemoryField label={t("memoryLocation")} value={place} icon={<MapPin className="size-4" />} />
            {business && <MemoryField label={t("memoryBusiness")} value={business} />}
            <MemoryField label={t("memoryExperience")} value={description || t("memoryNoDetails")} />
            <MemoryField label={t("memoryHowEarned")} value={howTo || t("memoryNoDetails")} />
            {unlockedStory && <MemoryField label={t("memoryStory")} value={unlockedStory} />}
            <DialogFooter>
              <Link to="/experience/$experienceId" params={{ experienceId: experience.id }} className="inline-flex min-h-11 items-center justify-center rounded-full bg-primary px-5 font-bold text-primary-foreground">{t("openExperience")}</Link>
              <DialogClose className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border px-4 font-bold"><X className="size-4" />{t("closePassport")}</DialogClose>
            </DialogFooter>
          </div>
        ) : (
          <div className="space-y-3 rounded-2xl border border-dashed p-4">
            <p className="font-bold text-secondary">{t("lockedStampTitle")}</p>
            <p className="text-sm leading-relaxed text-muted-foreground">{howTo || t("lockedStampBody")}</p>
            <DialogFooter>
              <Link to="/experience/$experienceId" params={{ experienceId: experience.id }} className="inline-flex min-h-11 items-center justify-center rounded-full bg-primary px-5 font-bold text-primary-foreground">{t("openExperience")}</Link>
              <DialogClose className="inline-flex min-h-11 items-center justify-center rounded-full border px-4 font-bold">{t("closePassport")}</DialogClose>
            </DialogFooter>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

function MemoryField({ label, value, icon }: { label: string; value: string; icon?: ReactNode }) {
  return <div className="border-b border-dashed pb-3 last:border-0"><p className="eyebrow text-muted-foreground">{label}</p><p className="mt-1 flex items-start gap-2 font-semibold text-secondary">{icon}{value}</p></div>;
}

/** Open, tactile journal spread. Organic placement is deterministic, not randomized on render. */
export function PassportPages({ pages, initialPage, justOpened, onClose, userId }: PassportPagesProps) {
  const { t } = useI18n();
  const track = useRef<HTMLDivElement>(null);
  const first = useRef(Math.min(Math.max(initialPage, 1), Math.max(pages.length, 1)));
  const [page, setPage] = useState(first.current);
  const [selected, setSelected] = useState<PassportSlot | null>(null);
  const pageCount = pages.length;

  function show(next: number, smooth: boolean) {
    track.current?.children[next - 1]?.scrollIntoView({ behavior: smooth ? "smooth" : "auto", inline: "start", block: "nearest" });
  }
  useEffect(() => { if (first.current > 1) show(first.current, false); }, []);
  function onScroll() {
    const element = track.current;
    if (!element || element.clientWidth === 0) return;
    const next = Math.round(Math.abs(element.scrollLeft) / element.clientWidth) + 1;
    if (next !== page) setPage(Math.min(pageCount, Math.max(1, next)));
  }

  return (
    <div className="relative mx-auto w-full max-w-3xl">
      <div className="overflow-hidden rounded-2xl border border-gold/70 bg-card shadow-book" data-testid="passport-pages">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-b border-dashed px-4 py-2 sm:px-5">
          <p className="eyebrow truncate text-muted-foreground" data-testid="passport-page">{t("pageOf", { n: page, total: pageCount })}</p>
          <button type="button" onClick={onClose} aria-label={t("closePassport")} className={pagerButton}><X className="size-5" aria-hidden="true" /></button>
        </div>
        <div ref={track} onScroll={onScroll} dir="ltr" className="flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain [scrollbar-width:none]">
          {pages.map((slots, pageIndex) => (
            <section key={pageIndex} aria-label={t("pageOf", { n: pageIndex + 1, total: pageCount })} className="relative min-h-[410px] w-full shrink-0 snap-start overflow-hidden bg-[#eee2ce] sm:min-h-[500px]">
              <div aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(90deg,rgba(255,255,255,.38),transparent_48%,rgba(91,61,37,.12)_50%,transparent_53%,rgba(255,255,255,.23)),repeating-linear-gradient(0deg,rgba(97,74,50,.025)_0,rgba(97,74,50,.025)_1px,transparent_1px,transparent_4px),radial-gradient(ellipse_at_18%_14%,rgba(255,255,255,.5),transparent_44%),radial-gradient(ellipse_at_82%_86%,rgba(157,115,68,.12),transparent_36%)]" />
              <div aria-hidden="true" className="absolute inset-y-0 start-1/2 z-10 w-px bg-[#9c8262]/30 shadow-[0_0_16px_4px_rgba(82,61,38,.12)]" />
              <div className="pointer-events-none absolute inset-x-4 top-4 z-0 flex justify-between text-[8px] font-black tracking-[.28em] text-[#8a7458]/60 sm:inset-x-7 sm:top-5"><span>AL DHAFRA · UAE</span><span>BEYOND TRAVEL JOURNAL</span></div>
              <div className="pointer-events-none absolute inset-x-4 bottom-3 z-0 flex justify-between text-[8px] font-semibold tracking-[.18em] text-[#8a7458]/60 sm:inset-x-7"><span>COLLECTED IN PERSON</span><span>{String(pageIndex + 1).padStart(2, "0")}</span></div>
              {slots.map((slot, index) => <PassportStamp key={slot.experience.id} slot={slot} index={index} onSelect={setSelected} />)}
              <div aria-hidden="true" className="pointer-events-none absolute inset-3 rounded-lg border border-[#967e60]/15" />
            </section>
          ))}
        </div>
        {pageCount > 1 && <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 border-t border-dashed bg-card px-3 py-2">
          <button type="button" onClick={() => show(page - 1, true)} disabled={page <= 1} aria-label={t("prevPage")} className={pagerButton}><ChevronLeft className="size-5 rtl:rotate-180" aria-hidden="true" /></button>
          <p className="flex flex-col items-center gap-1.5 text-center text-xs text-muted-foreground"><span className="flex gap-1.5" aria-hidden="true">{pages.map((_, index) => <span key={index} className={cn("size-1.5 rounded-full", index + 1 === page ? "bg-primary" : "bg-border")} />)}</span>{t("swipeHint")}</p>
          <button type="button" onClick={() => show(page + 1, true)} disabled={page >= pageCount} aria-label={t("nextPage")} className={pagerButton}><ChevronRight className="size-5 rtl:rotate-180" aria-hidden="true" /></button>
        </div>}
      </div>
      {justOpened && <div aria-hidden="true" className="pointer-events-none absolute inset-0 origin-left animate-cover-open rounded-xl border-2 border-gold bg-secondary motion-reduce:hidden rtl:origin-right" />}
      <StampMemory slot={selected} userId={userId} onClose={() => setSelected(null)} />
    </div>
  );
}
