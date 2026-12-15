import { Link } from "@tanstack/react-router";
import { ChevronRight } from "lucide-react";

import { Glyph } from "./Glyph";
import { DemoBadge, UnverifiedTag } from "./Tags";

/** One live stamp experience in a list: symbol, title, business and area, with honest tags. */
export function ExperienceCard({
  id,
  title,
  glyph,
  business,
  area,
  isDemo,
  unverified,
}: {
  id: string;
  title: string;
  glyph: string | null;
  business: string;
  area: string;
  isDemo: boolean;
  unverified: boolean;
}) {
  return (
    <Link
      to="/experience/$experienceId"
      params={{ experienceId: id }}
      data-testid="experience-card"
      className="grid min-h-16 animate-card-in grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-2xl border bg-card p-3 shadow-soft focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
    >
      <span className="flex size-12 items-center justify-center rounded-full border-2 border-gold text-secondary">
        <Glyph glyph={glyph} className="size-6" />
      </span>
      <span className="min-w-0">
        <span className="block truncate font-bold text-secondary">{title}</span>
        <span className="block truncate text-sm text-muted-foreground">{[business, area].filter(Boolean).join(" · ")}</span>
        {(isDemo || unverified) && (
          <span className="mt-1 flex flex-wrap gap-1">
            {isDemo && <DemoBadge />}
            {unverified && <UnverifiedTag />}
          </span>
        )}
      </span>
      <ChevronRight className="size-5 text-muted-foreground rtl:rotate-180" aria-hidden="true" />
    </Link>
  );
}
