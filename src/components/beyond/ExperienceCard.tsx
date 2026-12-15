import { Link } from "@tanstack/react-router";
import { ChevronRight } from "lucide-react";

import { Glyph } from "./Glyph";
import { DemoBadge, UnverifiedTag } from "./Tags";

/** One live stamp experience: a stamp-shaped symbol, title, where it is, a line about it, and honest tags. */
export function ExperienceCard({
  id,
  title,
  glyph,
  business,
  area,
  description,
  isDemo,
  unverified,
}: {
  id: string;
  title: string;
  glyph: string | null;
  business: string;
  area: string;
  description?: string;
  isDemo: boolean;
  unverified: boolean;
}) {
  return (
    <Link
      to="/experience/$experienceId"
      params={{ experienceId: id }}
      data-testid="experience-card"
      className="grid min-h-16 animate-card-in grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-4 rounded-xl border bg-background p-4 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
    >
      <span className="flex size-14 -rotate-6 items-center justify-center rounded-full border border-dashed border-primary p-1 text-primary">
        <span className="flex size-full items-center justify-center rounded-full border border-primary">
          <Glyph glyph={glyph} className="size-5" />
        </span>
      </span>
      <span className="min-w-0">
        <span className="block font-bold leading-snug text-secondary">{title}</span>
        <span className="block truncate text-sm text-muted-foreground">{[business, area].filter(Boolean).join(" · ")}</span>
        {description && <span className="mt-1.5 line-clamp-2 block text-sm leading-relaxed text-foreground">{description}</span>}
        {(isDemo || unverified) && (
          <span className="mt-2 flex flex-wrap gap-1">
            {isDemo && <DemoBadge />}
            {unverified && <UnverifiedTag />}
          </span>
        )}
      </span>
      <ChevronRight className="mt-4 size-5 text-muted-foreground rtl:rotate-180" aria-hidden="true" />
    </Link>
  );
}
