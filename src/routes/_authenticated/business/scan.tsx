import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { ScanLine } from "lucide-react";
import { useState } from "react";

import { ExperienceNotFound, RouteError } from "@/components/beyond/RouteStates";
import { StampScanner } from "@/components/beyond/StampScanner";
import { useI18n } from "@/lib/i18n/I18nProvider";
import { localized } from "@/lib/passport";
import { ownerStampingQueryOptions } from "@/lib/staff";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/business/scan")({
  head: () => ({
    meta: [
      { title: "Scan — BEYOND" },
      { name: "description", content: "Stamp visitors at your own experience in BEYOND." },
      { property: "og:title", content: "Scan — BEYOND" },
      { property: "og:description", content: "Stamp visitors at your own experience in BEYOND." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(ownerStampingQueryOptions(context.user.id)),
  component: OwnerScanPage,
  errorComponent: RouteError,
  notFoundComponent: ExperienceNotFound,
});

function OwnerScanPage() {
  const { t, lang } = useI18n();
  const { user } = Route.useRouteContext();
  const { data: all } = useSuspenseQuery(ownerStampingQueryOptions(user.id));
  const places = all.filter((place) => place.status === "live");
  const [chosen, setChosen] = useState<string | null>(null);
  const current = places.find((place) => place.id === chosen) ?? places[0];

  if (!current) {
    return (
      <section className="mx-auto max-w-md animate-card-in" data-testid="owner-scan-off">
        <h1 className="text-2xl font-extrabold text-secondary">{t("navScan")}</h1>
        <div className="mt-6 flex flex-col items-center gap-4 rounded-2xl border bg-card px-6 py-12 text-center shadow-soft">
          <span className="flex size-16 items-center justify-center rounded-full border-2 border-gold text-secondary">
            <ScanLine className="size-7" aria-hidden="true" />
          </span>
          <p className="max-w-xs text-muted-foreground">{t("ownerScanOff")}</p>
        </div>
      </section>
    );
  }

  return (
    <div className="mx-auto max-w-md space-y-5">
      <h1 className="sr-only">{t("navScan")}</h1>
      {places.length > 1 && (
        <fieldset>
          <legend className="font-semibold text-secondary">{t("choosePlace")}</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {places.map((place) => (
              <button
                key={place.id}
                type="button"
                aria-pressed={place.id === current.id}
                onClick={() => setChosen(place.id)}
                className={cn(
                  "tap-bounce min-h-11 rounded-full border px-4 font-bold",
                  place.id === current.id ? "border-primary bg-primary text-primary-foreground" : "bg-card",
                )}
              >
                {localized(lang, place.title_en, place.title_ar).text}
              </button>
            ))}
          </div>
        </fieldset>
      )}
      {places.length === 1 && (
        <p className="text-muted-foreground">
          {t("stampingAt")}{" "}
          <strong className="text-secondary">{localized(lang, current.title_en, current.title_ar).text}</strong>
        </p>
      )}
      <StampScanner key={current.id} userId={user.id} shiftId={null} experienceId={current.id} ownerMode />
    </div>
  );
}
