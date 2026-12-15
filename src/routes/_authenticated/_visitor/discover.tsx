import { useSuspenseQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { ChevronRight, MapPin } from "lucide-react";

import { ExperienceCard } from "@/components/beyond/ExperienceCard";
import { ExperienceNotFound, RouteError } from "@/components/beyond/RouteStates";
import { DemoBadge, UnverifiedTag } from "@/components/beyond/Tags";
import { destinationsQueryOptions } from "@/lib/business";
import { CATEGORIES } from "@/lib/feedback";
import { useI18n } from "@/lib/i18n/I18nProvider";
import { localized } from "@/lib/passport";
import { liveExperiencesQueryOptions, publicBusinessesQueryOptions } from "@/lib/visitor";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/_visitor/discover")({
  validateSearch: (search): { cat?: string } => {
    const cat = search["cat"];
    return typeof cat === "string" && CATEGORIES.some((item) => item.id === cat) ? { cat } : {};
  },
  head: () => ({
    meta: [
      { title: "Discover — BEYOND" },
      { name: "description", content: "Places and stamp experiences across Al Dhafra in BEYOND." },
      { property: "og:title", content: "Discover — BEYOND" },
      { property: "og:description", content: "Places and stamp experiences across Al Dhafra in BEYOND." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: async ({ context }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(destinationsQueryOptions()),
      context.queryClient.ensureQueryData(liveExperiencesQueryOptions()),
      context.queryClient.ensureQueryData(publicBusinessesQueryOptions()),
    ]);
  },
  component: DiscoverPage,
  errorComponent: RouteError,
  notFoundComponent: ExperienceNotFound,
});

function DiscoverPage() {
  const { t, lang } = useI18n();
  const { cat } = Route.useSearch();
  const { data: destinations } = useSuspenseQuery(destinationsQueryOptions());
  const { data: experiences } = useSuspenseQuery(liveExperiencesQueryOptions());
  const { data: businesses } = useSuspenseQuery(publicBusinessesQueryOptions());

  const places = destinations.filter((place) => !place.is_paused && (!cat || place.category === cat));
  const stops = experiences
    .map((experience) => {
      const business = businesses.find((item) => item.id === experience.business_id);
      return { experience, business, category: business?.category ?? experience.destination?.category ?? null };
    })
    .filter((item) => !cat || item.category === cat);
  const chip = "inline-flex min-h-11 shrink-0 items-center rounded-full border px-4 font-semibold focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring";

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold text-secondary">{t("navDiscover")}</h1>

      <nav aria-label={t("categoriesLabel")} className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
        <Link to="/discover" search={{}} className={cn(chip, !cat ? "border-primary bg-primary text-primary-foreground" : "bg-card")}>
          {t("catAll")}
        </Link>
        {CATEGORIES.map((item) => (
          <Link
            key={item.id}
            to="/discover"
            search={{ cat: item.id }}
            className={cn(chip, cat === item.id ? "border-primary bg-primary text-primary-foreground" : "bg-card")}
          >
            {t(item.label)}
          </Link>
        ))}
      </nav>

      <section aria-labelledby="places">
        <h2 id="places" className="text-lg font-extrabold text-secondary">
          {t("discoverPlaces")}
        </h2>
        {places.length === 0 ? (
          <p className="mt-3 rounded-2xl border bg-card p-4 text-muted-foreground">{t("discoverEmptyPlaces")}</p>
        ) : (
          <ul className="mt-3 space-y-3">
            {places.map((place) => {
              const name = localized(lang, place.name_en, place.name_ar).text;
              const region = localized(lang, place.region_en, place.region_ar).text;
              return (
                <li key={place.id}>
                  <Link
                    to="/place/$destinationId"
                    params={{ destinationId: place.id }}
                    data-testid="place-card"
                    className="grid min-h-16 animate-card-in grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-2xl border bg-card p-3 shadow-soft focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <span className="flex size-12 items-center justify-center rounded-full bg-secondary text-secondary-foreground">
                      <MapPin className="size-6" aria-hidden="true" />
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate font-bold text-secondary">{name}</span>
                      {region && <span className="block truncate text-sm text-muted-foreground">{region}</span>}
                      {(place.is_demo || !place.is_verified) && (
                        <span className="mt-1 flex flex-wrap gap-1">
                          {place.is_demo && <DemoBadge />}
                          {!place.is_verified && <UnverifiedTag />}
                        </span>
                      )}
                    </span>
                    <ChevronRight className="size-5 text-muted-foreground rtl:rotate-180" aria-hidden="true" />
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section aria-labelledby="stops">
        <h2 id="stops" className="text-lg font-extrabold text-secondary">
          {t("discoverExperiences")}
        </h2>
        {stops.length === 0 ? (
          <p className="mt-3 rounded-2xl border bg-card p-4 text-muted-foreground">{t("discoverEmptyExperiences")}</p>
        ) : (
          <ul className="mt-3 space-y-3">
            {stops.map(({ experience, business }) => (
              <li key={experience.id}>
                <ExperienceCard
                  id={experience.id}
                  title={localized(lang, experience.title_en, experience.title_ar).text}
                  glyph={experience.stamp_glyph}
                  business={localized(lang, business?.name_en, business?.name_ar).text}
                  area={localized(lang, experience.destination?.name_en, experience.destination?.name_ar).text || (business?.area ?? "")}
                  isDemo={experience.is_demo}
                  unverified={experience.destination ? !experience.destination.is_verified : false}
                />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
