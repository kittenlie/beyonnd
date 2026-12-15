import { useSuspenseQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { ArrowLeft, MapPin } from "lucide-react";

import { ExperienceCard } from "@/components/beyond/ExperienceCard";
import { RouteError } from "@/components/beyond/RouteStates";
import { DemoBadge, NotTranslatedHint, UnverifiedTag } from "@/components/beyond/Tags";
import { destinationsQueryOptions } from "@/lib/business";
import { CATEGORIES } from "@/lib/feedback";
import { useI18n } from "@/lib/i18n/I18nProvider";
import { localized } from "@/lib/passport";
import { liveExperiencesQueryOptions, publicBusinessesQueryOptions } from "@/lib/visitor";

export const Route = createFileRoute("/_authenticated/_visitor/place/$destinationId")({
  head: () => ({
    meta: [
      { title: "Place — BEYOND" },
      { name: "description", content: "A place in Al Dhafra and the stamp experiences there." },
      { property: "og:title", content: "Place — BEYOND" },
      { property: "og:description", content: "A place in Al Dhafra and the stamp experiences there." },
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
  component: PlacePage,
  errorComponent: RouteError,
  notFoundComponent: PlaceMissing,
});

function PlaceMissing() {
  const { t } = useI18n();
  return (
    <div className="rounded-2xl border bg-card p-6 text-center shadow-soft">
      <p>{t("placeNotFound")}</p>
      <Link to="/discover" search={{}} className="mt-4 inline-flex min-h-11 items-center justify-center rounded-full bg-primary px-6 font-bold text-primary-foreground">
        {t("backToDiscover")}
      </Link>
    </div>
  );
}

function PlacePage() {
  const { t, lang } = useI18n();
  const { destinationId } = Route.useParams();
  const { data: destinations } = useSuspenseQuery(destinationsQueryOptions());
  const { data: experiences } = useSuspenseQuery(liveExperiencesQueryOptions());
  const { data: businesses } = useSuspenseQuery(publicBusinessesQueryOptions());
  const place = destinations.find((item) => item.id === destinationId && !item.is_paused);
  if (!place) return <PlaceMissing />;

  const name = localized(lang, place.name_en, place.name_ar);
  const region = localized(lang, place.region_en, place.region_ar).text;
  const summary = localized(lang, place.summary_en, place.summary_ar);
  const category = CATEGORIES.find((item) => item.id === place.category);
  const here = experiences.filter((experience) => experience.destination_id === place.id);

  return (
    <article className="space-y-5">
      <Link to="/discover" search={{}} className="inline-flex min-h-11 items-center gap-2 font-semibold text-secondary">
        <ArrowLeft className="size-5 rtl:rotate-180" aria-hidden="true" />
        {t("backToDiscover")}
      </Link>
      <header className="rounded-2xl border bg-card p-5 shadow-soft">
        <span className="flex size-14 items-center justify-center rounded-full bg-secondary text-secondary-foreground">
          <MapPin className="size-7" aria-hidden="true" />
        </span>
        <h1 className="mt-4 text-2xl font-extrabold text-secondary">{name.text}</h1>
        <p className="text-muted-foreground">{[region, category ? t(category.label) : ""].filter(Boolean).join(" · ")}</p>
        <p className="mt-2 flex flex-wrap gap-1">
          {place.is_demo && <DemoBadge />}
          {!place.is_verified && <UnverifiedTag />}
          <NotTranslatedHint show={name.untranslated || summary.untranslated} />
        </p>
        {summary.text && <p className="mt-3 text-foreground">{summary.text}</p>}
        {place.maps_url && (
          <a
            href={place.maps_url}
            target="_blank"
            rel="noreferrer"
            className="mt-4 inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-primary px-6 font-bold text-primary-foreground shadow-soft"
          >
            <MapPin className="size-5" aria-hidden="true" />
            {t("openInMaps")}
          </a>
        )}
      </header>
      <section aria-labelledby="here">
        <h2 id="here" className="text-lg font-extrabold text-secondary">
          {t("experiencesHere")}
        </h2>
        {here.length === 0 ? (
          <p className="mt-3 rounded-2xl border bg-card p-4 text-muted-foreground">{t("noExperiencesHere")}</p>
        ) : (
          <ul className="mt-3 space-y-3">
            {here.map((experience) => {
              const business = businesses.find((item) => item.id === experience.business_id);
              return (
                <li key={experience.id}>
                  <ExperienceCard
                    id={experience.id}
                    title={localized(lang, experience.title_en, experience.title_ar).text}
                    glyph={experience.stamp_glyph}
                    business={localized(lang, business?.name_en, business?.name_ar).text}
                    area={name.text}
                    isDemo={experience.is_demo}
                    unverified={!place.is_verified}
                  />
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </article>
  );
}
