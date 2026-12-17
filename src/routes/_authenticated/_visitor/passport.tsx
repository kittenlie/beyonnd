import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";

import { CollectionsRow, type CollectionItem } from "@/components/beyond/CollectionsRow";
import { ExperienceCard } from "@/components/beyond/ExperienceCard";
import { PassportCover, PassportPages, type PassportSlot } from "@/components/beyond/Passport";
import { ProgressRing } from "@/components/beyond/ProgressRing";
import { ExperienceNotFound, RouteError } from "@/components/beyond/RouteStates";
import { profileQueryOptions } from "@/lib/account";
import { useI18n } from "@/lib/i18n/I18nProvider";
import { collectionProgress, localized, nextStops, paginate } from "@/lib/passport";
import {
  collectionsQueryOptions,
  liveExperiencesQueryOptions,
  myStampsQueryOptions,
  publicBusinessesQueryOptions,
} from "@/lib/visitor";

const OPEN_KEY = "beyond_passport_open";

export const Route = createFileRoute("/_authenticated/_visitor/passport")({
  validateSearch: (search): { page?: number } => {
    const page = Number(search["page"]);
    return Number.isInteger(page) && page > 1 ? { page } : {};
  },
  head: () => ({
    meta: [
      { title: "Passport — BEYOND" },
      { name: "description", content: "Your BEYOND passport: stamps collected across Al Dhafra." },
      { property: "og:title", content: "Passport — BEYOND" },
      { property: "og:description", content: "Your BEYOND passport: stamps collected across Al Dhafra." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: async ({ context }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(liveExperiencesQueryOptions()),
      context.queryClient.ensureQueryData(myStampsQueryOptions(context.user.id)),
      context.queryClient.ensureQueryData(collectionsQueryOptions()),
      context.queryClient.ensureQueryData(profileQueryOptions(context.user.id)),
    ]);
  },
  component: PassportPage,
  errorComponent: RouteError,
  notFoundComponent: ExperienceNotFound,
});

function PassportPage() {
  const { t, lang } = useI18n();
  const { user } = Route.useRouteContext();
  const search = Route.useSearch();
  const { data: experiences } = useSuspenseQuery(liveExperiencesQueryOptions());
  const { data: stamps } = useSuspenseQuery(myStampsQueryOptions(user.id));
  const { data: collectionData } = useSuspenseQuery(collectionsQueryOptions());
  const { data: profile } = useSuspenseQuery(profileQueryOptions(user.id));

  const { data: businesses = [] } = useQuery(publicBusinessesQueryOptions());
  const [open, setOpen] = useState(() => {
    try {
      return sessionStorage.getItem(OPEN_KEY) === "1";
    } catch {
      return false;
    }
  });
  const [justOpened, setJustOpened] = useState(false);

  function setOpenState(next: boolean) {
    setOpen(next);
    setJustOpened(next);
    try {
      sessionStorage.setItem(OPEN_KEY, next ? "1" : "0");
    } catch {
      // Storage blocked: the passport simply starts closed next time.
    }
  }

  const stampedAt = new Map(stamps.map((stamp) => [stamp.experience_id, stamp.issued_at]));
  const liveIds = new Set(experiences.map((experience) => experience.id));
  const slots: PassportSlot[] = experiences.map((experience) => ({
    experience,
    stampedAt: stampedAt.get(experience.id) ?? null,
    business: businesses.find((item) => item.id === experience.business_id) ?? null,
  }));
  const total = slots.length;
  const collected = slots.filter((slot) => slot.stampedAt !== null).length;
  const pages = paginate(slots);
  const page = Math.min(Math.max(search.page ?? 1, 1), Math.max(pages.length, 1));

  const progress = collectionProgress(collectionData.links, liveIds, new Set(stampedAt.keys()));
  const collections: CollectionItem[] = collectionData.collections.flatMap((collection) => {
    const entry = progress.get(collection.id);
    if (!entry) return [];
    return [
      {
        id: collection.id,
        name: localized(lang, collection.name_en, collection.name_ar).text,
        glyph: collection.glyph,
        isDemo: collection.is_demo,
        ...entry,
      },
    ];
  });

  // Rule-based, not AI: two unstamped places, from a category and area not visited yet where possible.
  const stops =
    collected === 0
      ? []
      : nextStops(
          experiences.map((experience) => {
            const business = businesses.find((item) => item.id === experience.business_id);
            return {
              id: experience.id,
              category: business?.category ?? experience.destination?.category ?? null,
              area: experience.destination_id ?? business?.area ?? null,
              experience,
              business,
            };
          }),
          new Set(stampedAt.keys()),
        );

  return (
    <div className="space-y-12">
      <header className="animate-card-in">
        <p className="eyebrow text-primary">{t("passportEyebrow")}</p>
        <h1 className="mt-2 text-3xl leading-tight font-extrabold text-secondary">{t("navPassport")}</h1>
        <div className="mt-6 grid grid-cols-[auto_minmax(0,1fr)] items-center gap-5 border-y py-5">
          <ProgressRing value={total === 0 ? 0 : collected / total} size={72} stroke={6}>
            <span className="text-xl font-extrabold text-primary">{collected}</span>
          </ProgressRing>
          <div className="min-w-0">
            <p className="text-lg font-extrabold text-secondary" data-testid="stamp-progress">
              {t("stampsProgress", { n: collected, total })}
            </p>
            <p className="text-sm text-muted-foreground">
              {total === 0
                ? t("noLiveExperiences")
                : collected === 0
                  ? t("passportEmpty")
                  : collected === total
                    ? t("progressAll")
                    : t("progressSome")}
            </p>
          </div>
        </div>
      </header>

      {open && total > 0 ? (
        <PassportPages
          pages={pages}
          initialPage={page}
          userId={user.id}
          justOpened={justOpened}
          onClose={() => setOpenState(false)}
        />
      ) : (
        <PassportCover
          name={profile?.display_name ?? ""}
          beyondId={profile?.beyond_id ?? ""}
          onOpen={() => setOpenState(true)}
        />
      )}
      {open && total === 0 && <p className="text-center text-muted-foreground">{t("noLiveExperiences")}</p>}

      <CollectionsRow items={collections} userId={user.id} />

      {stops.length > 0 && (
        <section aria-labelledby="next-stop" data-testid="next-stop">
          <h2 id="next-stop" className="text-xl font-extrabold text-secondary">
            {t("nextStop")}
          </h2>
          <p className="text-muted-foreground">{t("nextStopNote")}</p>
          <ul className="mt-3 space-y-3">
            {stops.map(({ experience, business }) => (
              <li key={experience.id}>
                <ExperienceCard
                  id={experience.id}
                  title={localized(lang, experience.title_en, experience.title_ar).text}
                  glyph={experience.stamp_glyph}
                  business={localized(lang, business?.name_en, business?.name_ar).text}
                  area={localized(lang, experience.destination?.name_en, experience.destination?.name_ar).text}
                  isDemo={experience.is_demo}
                  unverified={experience.destination ? !experience.destination.is_verified : false}
                />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
