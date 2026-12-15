import { useSuspenseQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, MapPin } from "lucide-react";

import { Art } from "@/components/beyond/Art";
import { ExperienceCard } from "@/components/beyond/ExperienceCard";
import { RouteError } from "@/components/beyond/RouteStates";
import { DemoBadge, NotTranslatedHint, UnverifiedTag } from "@/components/beyond/Tags";
import { destinationsQueryOptions } from "@/lib/business";
import { featureFor, featureRank, nextStory } from "@/lib/editorial";
import { CATEGORIES } from "@/lib/feedback";
import { useI18n } from "@/lib/i18n/I18nProvider";
import { localized } from "@/lib/passport";
import { liveExperiencesQueryOptions, publicBusinessesQueryOptions } from "@/lib/visitor";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/_visitor/place/$destinationId")({
  head: () => ({
    meta: [
      { title: "Place — BEYOND" },
      { name: "description", content: "The story of a place in Al Dhafra and the stamp experiences there." },
      { property: "og:title", content: "Place — BEYOND" },
      { property: "og:description", content: "The story of a place in Al Dhafra and the stamp experiences there." },
      { property: "og:type", content: "article" },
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

const kicker = "text-xs font-bold ltr:uppercase ltr:tracking-[0.18em]";
const focus = "focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2";

function PlaceMissing() {
  const { t } = useI18n();
  return (
    <div className="py-10 text-center">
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
  const listed = destinations.filter((item) => !item.is_paused).sort((a, b) => featureRank(a.id) - featureRank(b.id));
  const place = listed.find((item) => item.id === destinationId);
  if (!place) return <PlaceMissing />;

  const feature = featureFor(place.id);
  const name = localized(lang, place.name_en, place.name_ar);
  const region = localized(lang, place.region_en, place.region_ar).text;
  const summary = localized(lang, place.summary_en, place.summary_ar);
  const category = CATEGORIES.find((item) => item.id === place.category);
  const here = experiences.filter((experience) => experience.destination_id === place.id);
  const intro = feature ? feature.intro[lang] : summary.text;
  const meta = [feature ? name.text : "", region === name.text ? "" : region, category ? t(category.label) : ""].filter(Boolean).join(" · ");

  const next = nextStory(listed, place.id);
  const nextFeature = next ? featureFor(next.id) : undefined;
  const nextName = next ? localized(lang, next.name_en, next.name_ar).text : "";

  return (
    <article>
      <div className="relative -mx-4 -mt-6">
        <Art image={feature?.hero} alt="" eager tag className="h-80" />
        <Link
          to="/discover"
          search={{}}
          aria-label={t("backToDiscover")}
          className={cn("absolute start-4 top-4 inline-flex size-11 items-center justify-center rounded-full bg-background text-secondary", focus)}
        >
          <ArrowLeft className="size-5 rtl:rotate-180" aria-hidden="true" />
        </Link>
      </div>

      <header className="pt-8">
        {meta && <p className={cn(kicker, "text-primary")}>{meta}</p>}
        <h1 className="mt-3 text-[2.125rem] leading-[1.12] font-extrabold text-secondary text-balance">
          {feature ? feature.headline[lang] : name.text}
        </h1>
        <p className="mt-4 flex flex-wrap gap-1">
          {place.is_demo && <DemoBadge />}
          {!place.is_verified && <UnverifiedTag />}
          <NotTranslatedHint show={name.untranslated || (!feature && summary.untranslated)} />
        </p>
        {intro ? (
          <p className="mt-6 border-s-2 border-gold ps-4 text-xl leading-relaxed text-foreground">{intro}</p>
        ) : (
          <p className="mt-6 text-muted-foreground">{t("storyAwaiting")}</p>
        )}
        {feature && <p className="mt-4 text-sm text-muted-foreground">{t("demoEditorial")}</p>}
      </header>

      {feature && (
        <div className="pt-2">
          {feature.blocks.map((block, index) => {
            const key = `${block.kind}-${index}`;
            if (block.kind === "h")
              return (
                <h2 key={key} className="mt-12 text-2xl leading-snug font-extrabold text-secondary">
                  {block.text[lang]}
                </h2>
              );
            if (block.kind === "p")
              return (
                <p key={key} className="mt-4 text-[1.0625rem] leading-8 text-foreground">
                  {block.text[lang]}
                </p>
              );
            if (block.kind === "quote")
              return (
                <blockquote key={key} className="my-10 border-y border-border py-7 text-2xl leading-snug font-bold text-primary text-balance">
                  {block.text[lang]}
                </blockquote>
              );
            if (block.kind === "note")
              return (
                <aside key={key} className="my-8 rounded-lg bg-card p-5">
                  <p className={cn(kicker, "flex items-center gap-2 text-primary")}>
                    <span className="size-2 rotate-45 bg-gold" aria-hidden="true" />
                    {t(block.label)}
                  </p>
                  <p className="mt-2 leading-relaxed text-foreground">{block.text[lang]}</p>
                </aside>
              );
            return (
              <figure key={key} className="-mx-4 my-10">
                <Art image={block.image} alt="" className="aspect-[3/2]" />
                <figcaption className="mt-3 px-4 text-sm leading-relaxed text-muted-foreground">{block.caption[lang]}</figcaption>
              </figure>
            );
          })}
        </div>
      )}

      {place.maps_url && (
        <a
          href={place.maps_url}
          target="_blank"
          rel="noreferrer"
          className={cn("mt-10 inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-primary px-6 font-bold text-primary-foreground", focus)}
        >
          <MapPin className="size-5" aria-hidden="true" />
          {t("openInMaps")}
        </a>
      )}

      <section aria-labelledby="here" className="-mx-4 mt-14 bg-card px-4 pt-10 pb-12">
        <p className={cn(kicker, "text-primary")}>{t("collectKicker")}</p>
        <h2 id="here" className="mt-2 text-2xl font-extrabold text-secondary">
          {t("experiencesHere")}
        </h2>
        {here.length === 0 ? (
          <p className="mt-4 text-muted-foreground">{t("noExperiencesHere")}</p>
        ) : (
          <ul className="mt-6 space-y-3">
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
                    description={localized(lang, experience.description_en, experience.description_ar).text}
                    isDemo={experience.is_demo}
                    unverified={!place.is_verified}
                  />
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {next && (
        <Link
          to="/place/$destinationId"
          params={{ destinationId: next.id }}
          data-testid="next-story"
          className={cn("-mx-4 -mb-28 grid grid-cols-[minmax(0,1fr)_6rem] items-center gap-4 bg-secondary px-5 pt-10 pb-36 text-secondary-foreground", focus)}
        >
          <span className="min-w-0">
            <span className={cn(kicker, "block")}>{t("nextStory")}</span>
            <span className="mt-2 block text-2xl leading-snug font-extrabold text-balance">{nextFeature ? nextFeature.headline[lang] : nextName}</span>
            <span className="mt-2 inline-flex items-center gap-2 font-semibold">
              {nextName}
              <ArrowRight className="size-5 rtl:rotate-180" aria-hidden="true" />
            </span>
          </span>
          <Art image={nextFeature?.hero} alt="" className="aspect-square rounded-lg" />
        </Link>
      )}
    </article>
  );
}
