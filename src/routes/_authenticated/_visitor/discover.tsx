import { useSuspenseQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { ArrowRight, ArrowUpRight } from "lucide-react";

import { Art } from "@/components/beyond/Art";
import { ExperienceCard } from "@/components/beyond/ExperienceCard";
import { ExperienceNotFound, RouteError } from "@/components/beyond/RouteStates";
import { destinationsQueryOptions } from "@/lib/business";
import { featureFor, featureRank } from "@/lib/editorial";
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
      { name: "description", content: "Stories and stamp experiences from across Al Dhafra in BEYOND." },
      { property: "og:title", content: "Discover — BEYOND" },
      { property: "og:description", content: "Stories and stamp experiences from across Al Dhafra in BEYOND." },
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

const kicker = "eyebrow";
/** Tal Moreeb: the Liwa International Festival is held around it, so its guide leads Discover. */
const FESTIVAL_PLACE = "d0000000-0000-4000-8000-000000000002";
const FESTIVAL_SITE = "https://liwainternationalfestival.ae/en";
const FESTIVAL_FACTS = [
  ["festivalWhen", "festivalWhenText"],
  ["festivalWhere", "festivalWhereText"],
  ["festivalVillage", "festivalVillageText"],
  ["festivalHeritage", "festivalHeritageText"],
] as const;
const focus = "focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2";

function DiscoverPage() {
  const { t, lang } = useI18n();
  const { cat } = Route.useSearch();
  const { data: destinations } = useSuspenseQuery(destinationsQueryOptions());
  const { data: experiences } = useSuspenseQuery(liveExperiencesQueryOptions());
  const { data: businesses } = useSuspenseQuery(publicBusinessesQueryOptions());

  const describe = (place: (typeof destinations)[number]) => {
    const feature = featureFor(place.id);
    const name = localized(lang, place.name_en, place.name_ar).text;
    const region = localized(lang, place.region_en, place.region_ar).text;
    const category = CATEGORIES.find((item) => item.id === place.category);
    return {
      place,
      name,
      hero: feature?.hero,
      meta: [name, region === name ? "" : region, category ? t(category.label) : ""].filter(Boolean).join(" · "),
      headline: feature ? feature.headline[lang] : name,
      intro: feature ? feature.intro[lang] : localized(lang, place.summary_en, place.summary_ar).text,
    };
  };

  const ordered = destinations
    .filter((place) => !place.is_paused)
    .sort((a, b) => featureRank(a.id) - featureRank(b.id))
    .map(describe);
  const cover = ordered.find((story) => story.place.id === FESTIVAL_PLACE) ?? ordered[0];
  const stories = ordered.filter((story) => !cat || story.place.category === cat);
  const lead = stories[0];
  const pair = stories.length >= 3 ? stories.slice(1, 3) : [];
  const rest = stories.slice(1 + pair.length);

  const stops = experiences
    .map((experience) => {
      const business = businesses.find((item) => item.id === experience.business_id);
      return { experience, business, category: business?.category ?? experience.destination?.category ?? null };
    })
    .filter((item) => !cat || item.category === cat);
  const chip = cn("inline-flex min-h-11 shrink-0 items-center rounded-full border px-4 text-sm font-semibold", focus);

  return (
    <div>
      <section aria-labelledby="discover-title" className="-mx-4 -mt-6 bg-secondary text-secondary-foreground">
        <div className="relative">
          <Art image={cover?.hero} alt="" eager tag className="h-72" />
          <span className="absolute inset-x-0 bottom-0 h-28 bg-linear-to-t from-secondary to-transparent" aria-hidden="true" />
        </div>
        <div className="px-5 pb-10">
          <p className={kicker}>{t("discoverKicker")}</p>
          <h1 id="discover-title" className="mt-3 text-4xl leading-[1.1] font-extrabold text-balance">
            {t("discoverHeadline")}
          </h1>
          <p className="mt-4 leading-relaxed">{t("discoverIntro")}</p>
          {cover && (
            <Link
              to="/place/$destinationId"
              params={{ destinationId: cover.place.id }}
              className={cn("mt-6 inline-flex min-h-12 items-center gap-2 rounded-full bg-background px-6 font-bold text-secondary", focus)}
            >
              {t("discoverInvite")}
              <ArrowRight className="size-5 rtl:rotate-180" aria-hidden="true" />
            </Link>
          )}
        </div>
      </section>

      <section aria-labelledby="festival" className="pt-10 pb-4" data-testid="festival">
        <p className={cn(kicker, "text-primary")}>{t("festivalKicker")}</p>
        <h2 id="festival" className="mt-2 text-2xl font-extrabold text-secondary">
          {t("festivalHeading")}
        </h2>
        <dl className="mt-5 divide-y border-y">
          {FESTIVAL_FACTS.map(([label, text]) => (
            <div key={label} className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-4 py-4">
              <dt className="text-sm font-bold text-secondary">{t(label)}</dt>
              <dd className="leading-relaxed">{t(text)}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-4 text-sm text-muted-foreground">{t("festivalCheck")}</p>
        <a
          href={FESTIVAL_SITE}
          target="_blank"
          rel="noreferrer"
          className={cn("mt-4 inline-flex min-h-12 items-center gap-2 rounded-full border border-secondary px-6 font-bold text-secondary", focus)}
        >
          {t("festivalSite")}
          <ArrowUpRight className="size-5 rtl:-scale-x-100" aria-hidden="true" />
        </a>
      </section>

      <nav aria-label={t("categoriesLabel")} className="-mx-4 mt-8 flex gap-2 overflow-x-auto border-t px-4 py-5">
        <Link to="/discover" search={{}} className={cn(chip, !cat ? "border-secondary bg-secondary text-secondary-foreground" : "text-muted-foreground")}>
          {t("catAll")}
        </Link>
        {CATEGORIES.map((item) => (
          <Link
            key={item.id}
            to="/discover"
            search={{ cat: item.id }}
            className={cn(chip, cat === item.id ? "border-secondary bg-secondary text-secondary-foreground" : "text-muted-foreground")}
          >
            {t(item.label)}
          </Link>
        ))}
      </nav>

      <section aria-labelledby="stories" className="pt-4 pb-14">
        <h2 id="stories" className="text-2xl font-extrabold text-secondary">
          {t("storiesHeading")}
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">{t("storiesNote")}</p>

        {!lead && <p className="mt-6 text-muted-foreground">{t("storiesEmpty")}</p>}

        {lead && (
          <Link
            to="/place/$destinationId"
            params={{ destinationId: lead.place.id }}
            data-testid="place-card"
            className={cn("mt-6 block animate-card-in rounded-lg", focus)}
          >
            <Art image={lead.hero} alt="" tag className="aspect-[4/3] rounded-lg" />
            <p className={cn(kicker, "mt-5 text-muted-foreground")}>{lead.meta}</p>
            <h3 className="mt-2 text-[1.75rem] leading-tight font-extrabold text-secondary text-balance">{lead.headline}</h3>
            {lead.intro && <p className="mt-3 line-clamp-4 leading-relaxed text-foreground">{lead.intro}</p>}
            <span className="mt-4 inline-flex items-center gap-2 font-bold text-primary">
              {t("readStory")}
              <ArrowRight className="size-5 rtl:rotate-180" aria-hidden="true" />
            </span>
          </Link>
        )}

        {pair.length > 0 && (
          <ul className="mt-12 grid grid-cols-2 gap-4">
            {pair.map((story) => (
              <li key={story.place.id} className="min-w-0">
                <Link
                  to="/place/$destinationId"
                  params={{ destinationId: story.place.id }}
                  data-testid="place-card"
                  className={cn("block animate-card-in rounded-lg", focus)}
                >
                  <Art image={story.hero} alt="" className="aspect-[4/5] rounded-lg" />
                  <p className="mt-3 text-sm font-semibold text-muted-foreground">{story.name}</p>
                  <h3 className="mt-1 text-lg leading-snug font-extrabold text-secondary">{story.headline}</h3>
                </Link>
              </li>
            ))}
          </ul>
        )}

        {rest.length > 0 && (
          <ul className="mt-12 divide-y divide-border border-y border-border">
            {rest.map((story) => (
              <li key={story.place.id}>
                <Link
                  to="/place/$destinationId"
                  params={{ destinationId: story.place.id }}
                  data-testid="place-card"
                  className={cn("grid animate-card-in grid-cols-[minmax(0,1fr)_7rem] items-center gap-4 py-6", focus)}
                >
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold text-muted-foreground">{story.meta}</span>
                    <span className="mt-1 block text-xl leading-snug font-extrabold text-secondary">{story.headline}</span>
                    {story.intro && <span className="mt-2 line-clamp-2 block text-sm leading-relaxed text-foreground">{story.intro}</span>}
                  </span>
                  <Art image={story.hero} alt="" className="aspect-square rounded-lg" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="stops" className="-mx-4 bg-sand px-4 pt-12 pb-14">
        <p className={cn(kicker, "text-primary")}>{t("collectKicker")}</p>
        <h2 id="stops" className="mt-2 text-2xl font-extrabold text-secondary">
          {t("discoverExperiences")}
        </h2>
        <p className="mt-1 text-muted-foreground">{t("collectNote")}</p>
        {stops.length === 0 ? (
          <p className="mt-6 text-muted-foreground">{t("discoverEmptyExperiences")}</p>
        ) : (
          <ul className="mt-6 space-y-3">
            {stops.map(({ experience, business }) => (
              <li key={experience.id}>
                <ExperienceCard
                  id={experience.id}
                  title={localized(lang, experience.title_en, experience.title_ar).text}
                  glyph={experience.stamp_glyph}
                  business={localized(lang, business?.name_en, business?.name_ar).text}
                  area={localized(lang, experience.destination?.name_en, experience.destination?.name_ar).text || (business?.area ?? "")}
                  description={localized(lang, experience.description_en, experience.description_ar).text}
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
