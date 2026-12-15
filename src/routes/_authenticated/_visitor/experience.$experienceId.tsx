import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { Link, createFileRoute, notFound } from "@tanstack/react-router";
import { ArrowLeft, Lock, MapPin, MapPinned, Store } from "lucide-react";
import { useState } from "react";

import { FeedbackForm } from "@/components/beyond/FeedbackForm";
import { ExperienceNotFound, RouteError } from "@/components/beyond/RouteStates";
import { StampSeal } from "@/components/beyond/StampSeal";
import { DemoBadge, NotTranslatedHint, UnverifiedTag } from "@/components/beyond/Tags";
import { Drawer, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle } from "@/components/ui/drawer";
import { profileQueryOptions } from "@/lib/account";
import { useI18n } from "@/lib/i18n/I18nProvider";
import { formatDate, localized } from "@/lib/passport";
import {
  liveExperiencesQueryOptions,
  myFeedbackQueryOptions,
  myStampsQueryOptions,
  publicBusinessQueryOptions,
  storyQueryOptions,
} from "@/lib/visitor";

export const Route = createFileRoute("/_authenticated/_visitor/experience/$experienceId")({
  head: () => ({
    meta: [
      { title: "Experience — BEYOND" },
      { name: "description", content: "An experience in the BEYOND passport for Al Dhafra." },
      { property: "og:title", content: "Experience — BEYOND" },
      { property: "og:description", content: "An experience in the BEYOND passport for Al Dhafra." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: async ({ context, params }) => {
    const [experiences] = await Promise.all([
      context.queryClient.ensureQueryData(liveExperiencesQueryOptions()),
      context.queryClient.ensureQueryData(myStampsQueryOptions(context.user.id)),
    ]);
    if (!experiences.some((experience) => experience.id === params.experienceId)) throw notFound();
  },
  component: ExperiencePage,
  errorComponent: RouteError,
  notFoundComponent: ExperienceNotFound,
});

const card = "rounded-2xl border bg-card p-5 shadow-soft";

function ExperiencePage() {
  const { t, lang } = useI18n();
  const { user } = Route.useRouteContext();
  const { experienceId } = Route.useParams();
  const { data: experiences } = useSuspenseQuery(liveExperiencesQueryOptions());
  const { data: stamps } = useSuspenseQuery(myStampsQueryOptions(user.id));
  const experience = experiences.find((item) => item.id === experienceId);
  const stamp = stamps.find((item) => item.experience_id === experienceId);

  const business = useQuery({
    ...publicBusinessQueryOptions(experience?.business_id ?? ""),
    enabled: Boolean(experience?.business_id),
  });
  const story = useQuery({ ...storyQueryOptions(experienceId, user.id), enabled: Boolean(stamp) });
  const feedback = useQuery({ ...myFeedbackQueryOptions(user.id), enabled: Boolean(stamp) });
  const { data: profile } = useQuery(profileQueryOptions(user.id));
  const [feedbackOpen, setFeedbackOpen] = useState(false);

  if (!experience) return <ExperienceNotFound />;

  const title = localized(lang, experience.title_en, experience.title_ar);
  const description = localized(lang, experience.description_en, experience.description_ar);
  const howTo = localized(lang, experience.how_to_en, experience.how_to_ar);
  const storyText = localized(lang, story.data?.story_en, story.data?.story_ar);
  const place = localized(lang, experience.destination?.name_en, experience.destination?.name_ar);
  const region = localized(lang, experience.destination?.region_en, experience.destination?.region_ar);
  const businessName = localized(lang, business.data?.name_en, business.data?.name_ar);
  const area = business.data?.area?.trim() || [place.text, region.text].filter(Boolean).join(" · ");
  const mapsUrl = business.data?.maps_url || experience.destination?.maps_url || null;
  const hasFeedback = feedback.data?.some((row) => row.stamp_id === stamp?.id) ?? false;

  return (
    <article className="animate-card-in space-y-5">
      <Link
        to="/passport"
        className="inline-flex min-h-11 items-center gap-2 font-semibold text-secondary"
      >
        <ArrowLeft className="size-5 rtl:rotate-180" aria-hidden="true" />
        {t("backToPassport")}
      </Link>

      <header className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          {experience.is_demo && <DemoBadge />}
          {experience.destination && !experience.destination.is_verified && <UnverifiedTag />}
          <NotTranslatedHint show={title.untranslated} />
        </div>
        <h1 className="text-3xl font-extrabold text-secondary">{title.text}</h1>
        <dl className="space-y-1 text-foreground">
          {businessName.text && (
            <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-2">
              <dt>
                <Store className="size-5 text-primary" aria-hidden="true" />
                <span className="sr-only">{t("detailBusiness")}</span>
              </dt>
              <dd className="font-semibold">{businessName.text}</dd>
            </div>
          )}
          {area && (
            <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-2">
              <dt>
                <MapPin className="size-5 text-primary" aria-hidden="true" />
                <span className="sr-only">{t("detailArea")}</span>
              </dt>
              <dd data-testid="experience-area">{area}</dd>
            </div>
          )}
        </dl>
      </header>

      {description.text && (
        <div className="space-y-2">
          <NotTranslatedHint show={description.untranslated} />
          <p className="whitespace-pre-line text-foreground">{description.text}</p>
        </div>
      )}

      <section className={`${card} grid grid-cols-[auto_minmax(0,1fr)] items-center gap-4`}>
        <StampSeal glyph={experience.stamp_glyph} seed={experience.id} inked={Boolean(stamp)} />
        <div className="min-w-0">
          <h2 className="font-extrabold text-secondary">{t("stampPreview")}</h2>
          <p className="text-muted-foreground" data-testid="stamp-state">
            {stamp ? t("stampedOn", { date: formatDate(lang, stamp.issued_at) }) : t("notStampedYet")}
          </p>
        </div>
      </section>

      {howTo.text && (
        <section className={card}>
          <h2 className="font-extrabold text-secondary">{t("howToEarn")}</h2>
          <p className="mt-1 whitespace-pre-line text-foreground">{howTo.text}</p>
          <div className="mt-2">
            <NotTranslatedHint show={howTo.untranslated} />
          </div>
        </section>
      )}

      <section className={stamp ? card : "rounded-2xl border border-dashed p-5"}>
        <h2 className="font-extrabold text-secondary">{t("theStory")}</h2>
        {!stamp ? (
          <p className="mt-2 flex items-center gap-2 text-muted-foreground" data-testid="story-locked">
            <Lock className="size-5 shrink-0" aria-hidden="true" />
            {t("storyLocked")}
          </p>
        ) : story.isPending ? (
          <div className="mt-3 space-y-3" role="status" aria-label={t("loading")}>
            <div className="h-4 animate-pulse rounded-full bg-border" />
            <div className="h-4 w-4/5 animate-pulse rounded-full bg-border" />
          </div>
        ) : storyText.text ? (
          <div className="mt-2 space-y-2">
            <NotTranslatedHint show={storyText.untranslated} />
            <p className="whitespace-pre-line text-foreground" data-testid="story-text">
              {storyText.text}
            </p>
          </div>
        ) : (
          <p className="mt-2 text-muted-foreground">{story.isError ? t("loadError") : t("noStoryYet")}</p>
        )}
      </section>

      {stamp && feedback.isSuccess && (
        hasFeedback ? (
          <p className="text-muted-foreground">{t("feedbackSent")}</p>
        ) : (
          <button
            type="button"
            onClick={() => setFeedbackOpen(true)}
            className="tap-bounce inline-flex min-h-12 w-full items-center justify-center rounded-full border border-primary px-6 font-bold text-primary"
          >
            {t("leaveFeedback")}
          </button>
        )
      )}

      {mapsUrl && (
        <a
          href={mapsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="tap-bounce inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-primary px-6 font-bold text-primary-foreground shadow-soft"
        >
          <MapPinned className="size-5" aria-hidden="true" />
          {t("openInMaps")}
        </a>
      )}

      {stamp && (
        <Drawer open={feedbackOpen} onOpenChange={setFeedbackOpen} shouldScaleBackground={false}>
          <DrawerContent className="mx-auto max-h-[88vh] max-w-md rounded-t-3xl bg-background">
            <div className="overflow-y-auto px-5 pt-2 pb-8">
              <DrawerHeader className="px-0 text-start">
                <DrawerTitle className="text-2xl font-extrabold text-secondary">{t("feedbackTitle")}</DrawerTitle>
                <DrawerDescription className="text-base text-muted-foreground">{title.text}</DrawerDescription>
              </DrawerHeader>
              <FeedbackForm
                stampId={stamp.id}
                userId={user.id}
                email={user.email}
                businessId={experience.business_id}
                isMinor={profile?.is_minor ?? true}
                onDone={() => setFeedbackOpen(false)}
                onSkip={() => setFeedbackOpen(false)}
              />
            </div>
          </DrawerContent>
        </Drawer>
      )}
    </article>
  );
}
