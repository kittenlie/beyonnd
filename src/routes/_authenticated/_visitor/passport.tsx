import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";

import { CollectionsRow, type CollectionItem } from "@/components/beyond/CollectionsRow";
import { PassportCover, PassportPages, type PassportSlot } from "@/components/beyond/Passport";
import { ProgressRing } from "@/components/beyond/ProgressRing";
import { ExperienceNotFound, RouteError } from "@/components/beyond/RouteStates";
import { profileQueryOptions } from "@/lib/account";
import { useI18n } from "@/lib/i18n/I18nProvider";
import { collectionProgress, localized, paginate } from "@/lib/passport";
import { collectionsQueryOptions, liveExperiencesQueryOptions, myStampsQueryOptions } from "@/lib/visitor";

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
  const navigate = Route.useNavigate();
  const { data: experiences } = useSuspenseQuery(liveExperiencesQueryOptions());
  const { data: stamps } = useSuspenseQuery(myStampsQueryOptions(user.id));
  const { data: collectionData } = useSuspenseQuery(collectionsQueryOptions());
  const { data: profile } = useSuspenseQuery(profileQueryOptions(user.id));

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

  return (
    <div className="space-y-6">
      <h1 className="sr-only">{t("navPassport")}</h1>

      <section className="grid animate-card-in grid-cols-[auto_minmax(0,1fr)] items-center gap-4 rounded-2xl border bg-card p-4 shadow-soft">
        <ProgressRing value={total === 0 ? 0 : collected / total} size={84} stroke={8}>
          <span className="text-2xl font-extrabold text-primary">{collected}</span>
        </ProgressRing>
        <div className="min-w-0">
          <p className="text-xl font-extrabold text-secondary" data-testid="stamp-progress">
            {t("stampsProgress", { n: collected, total })}
          </p>
          <p className="text-muted-foreground">
            {total === 0
              ? t("noLiveExperiences")
              : collected === 0
                ? t("passportEmpty")
                : collected === total
                  ? t("progressAll")
                  : t("progressSome")}
          </p>
        </div>
      </section>

      <CollectionsRow items={collections} userId={user.id} />

      {open && total > 0 ? (
        <PassportPages
          slots={pages[page - 1] ?? []}
          page={page}
          pageCount={pages.length}
          justOpened={justOpened}
          onPage={(next) => void navigate({ to: ".", search: next > 1 ? { page: next } : {} })}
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
    </div>
  );
}
