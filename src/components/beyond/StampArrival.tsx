import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocation } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";

import { Drawer, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle } from "@/components/ui/drawer";
import { supabase } from "@/integrations/supabase/client";
import { profileQueryOptions } from "@/lib/account";
import { useI18n } from "@/lib/i18n/I18nProvider";
import { collectionProgress, localized, newStampIds } from "@/lib/passport";
import {
  collectionsQueryOptions,
  liveExperiencesQueryOptions,
  myStampsQueryOptions,
  storyQueryOptions,
  type LiveExperience,
} from "@/lib/visitor";

import { Celebration } from "./Celebration";
import { FeedbackForm } from "./FeedbackForm";
import { StampSeal } from "./StampSeal";
import { StarPattern } from "./StarPattern";
import { NotTranslatedHint } from "./Tags";

const primaryButton =
  "tap-bounce inline-flex min-h-12 w-full items-center justify-center rounded-full bg-primary px-6 font-bold text-primary-foreground shadow-soft";
const quietButton =
  "tap-bounce inline-flex min-h-12 w-full items-center justify-center rounded-full border px-6 font-bold text-foreground";

/**
 * Watches for the visitor's new stamps: live updates everywhere, plus a check every
 * 3 seconds while the My code tab is open. Then plays the arrival.
 */
export function StampArrival({ userId, email }: { userId: string; email: string }) {
  const queryClient = useQueryClient();
  const onMyCode = useLocation({ select: (location) => location.pathname === "/my-code" });
  const { data: stamps } = useQuery({
    ...myStampsQueryOptions(userId),
    refetchInterval: onMyCode ? 3_000 : false,
  });
  const { data: experiences } = useQuery(liveExperiencesQueryOptions());
  const known = useRef<Set<string> | null>(null);
  const [arrived, setArrived] = useState<{ stampId: string; experienceId: string } | null>(null);

  useEffect(() => {
    const channel = supabase
      .channel(`stamps-${userId}-${Math.random().toString(36).slice(2)}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "stamps", filter: `visitor_id=eq.${userId}` },
        () => {
          void queryClient.invalidateQueries({ queryKey: ["stamps", userId] });
        },
      )
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [queryClient, userId]);

  useEffect(() => {
    if (!stamps) return;
    const ids = stamps.map((stamp) => stamp.id);
    if (known.current === null) {
      known.current = new Set(ids);
      return;
    }
    const fresh = newStampIds(known.current, ids);
    known.current = new Set(ids);
    const latest = stamps.find((stamp) => stamp.id === fresh.at(-1));
    if (latest) {
      void queryClient.invalidateQueries({ queryKey: ["story"] });
      setArrived({ stampId: latest.id, experienceId: latest.experience_id });
    }
  }, [stamps, queryClient]);

  const experience = experiences?.find((item) => item.id === arrived?.experienceId);
  if (!arrived || !experience) return null;
  return (
    <ArrivalFlow
      key={arrived.stampId}
      stampId={arrived.stampId}
      experience={experience}
      stampedIds={new Set((stamps ?? []).map((stamp) => stamp.experience_id))}
      liveIds={new Set((experiences ?? []).map((item) => item.id))}
      userId={userId}
      email={email}
      onClose={() => setArrived(null)}
    />
  );
}

interface ArrivalFlowProps {
  stampId: string;
  experience: LiveExperience;
  stampedIds: ReadonlySet<string>;
  liveIds: ReadonlySet<string>;
  userId: string;
  email: string;
  onClose: () => void;
}

type Step = "press" | "story" | "ask" | "form" | "thanks";

function ArrivalFlow({ stampId, experience, stampedIds, liveIds, userId, email, onClose }: ArrivalFlowProps) {
  const { t, lang } = useI18n();
  const [step, setStep] = useState<Step>("press");
  const { data: profile } = useQuery(profileQueryOptions(userId));
  const { data: collectionData } = useQuery(collectionsQueryOptions());
  const story = useQuery(storyQueryOptions(experience.id, userId));
  const title = localized(lang, experience.title_en, experience.title_ar);
  const storyText = localized(lang, story.data?.story_en, story.data?.story_ar);

  const progress = collectionProgress(collectionData?.links ?? [], liveIds, stampedIds);
  const completed = (collectionData?.collections ?? []).filter(
    (collection) =>
      progress.get(collection.id)?.complete &&
      collectionData?.links.some(
        (link) => link.collection_id === collection.id && link.experience_id === experience.id,
      ),
  );

  useEffect(() => {
    try {
      navigator.vibrate?.([40, 30, 70]);
    } catch {
      // Vibration is a nicety; many phones do not support it.
    }
    const timer = window.setTimeout(() => setStep((current) => (current === "press" ? "story" : current)), 2_200);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t("stampedTitle")}
        className="fixed inset-0 z-40 flex flex-col items-center justify-center overflow-hidden bg-secondary px-6 text-center text-secondary-foreground"
      >
        <StarPattern />
        <div className="relative flex size-56 items-center justify-center rounded-full bg-background shadow-book">
          <span aria-hidden="true" className="absolute inset-8 animate-ink-ring rounded-full border-2 border-primary" />
          <StampSeal glyph={experience.stamp_glyph} seed={experience.id} inked size="lg" pressing />
          <Celebration onDark />
        </div>
        <h2 className="relative mt-8 animate-pop text-2xl font-extrabold" data-testid="stamped-title">
          {t("stampedTitle")}
        </h2>
        <p className="relative mt-2 text-lg">{title.text}</p>
        {completed.map((collection) => (
          <p
            key={collection.id}
            className="relative mt-3 animate-pop rounded-full bg-gold px-4 py-1 font-bold text-gold-foreground"
          >
            {t("collectionCompleted", { name: localized(lang, collection.name_en, collection.name_ar).text })}
          </p>
        ))}
        {step === "press" && (
          <button
            type="button"
            onClick={() => setStep("story")}
            className="tap-bounce relative mt-8 inline-flex min-h-12 items-center justify-center rounded-full bg-background px-6 font-bold text-secondary shadow-soft"
          >
            {t("readStory")}
          </button>
        )}
      </div>

      <Drawer
        open={step !== "press"}
        shouldScaleBackground={false}
        onOpenChange={(open) => {
          if (!open) onClose();
        }}
      >
        <DrawerContent className="mx-auto max-h-[88vh] max-w-md rounded-t-3xl bg-background">
          <div className="overflow-y-auto px-5 pt-2 pb-8">
            {step === "story" && (
              <>
                <DrawerHeader className="px-0 text-start">
                  <DrawerDescription className="text-base font-semibold text-primary">
                    {t("storyUnlocked")}
                  </DrawerDescription>
                  <DrawerTitle className="text-2xl font-extrabold text-secondary">{title.text}</DrawerTitle>
                </DrawerHeader>
                {story.isPending ? (
                  <div className="space-y-3" role="status" aria-label={t("loading")}>
                    <div className="h-4 animate-pulse rounded-full bg-border" />
                    <div className="h-4 w-4/5 animate-pulse rounded-full bg-border" />
                  </div>
                ) : storyText.text ? (
                  <div className="space-y-2">
                    <NotTranslatedHint show={storyText.untranslated} />
                    <p className="whitespace-pre-line text-foreground" data-testid="arrival-story">
                      {storyText.text}
                    </p>
                  </div>
                ) : (
                  <p className="text-muted-foreground">{story.isError ? t("loadError") : t("noStoryYet")}</p>
                )}
                <button type="button" onClick={() => setStep("ask")} className={`${primaryButton} mt-6`}>
                  {t("continueLabel")}
                </button>
              </>
            )}
            {step === "ask" && (
              <>
                <DrawerHeader className="px-0 text-start">
                  <DrawerTitle className="text-2xl font-extrabold text-secondary">{t("leaveFeedbackQ")}</DrawerTitle>
                  <DrawerDescription className="text-base text-muted-foreground">
                    {t("leaveFeedbackBody")}
                  </DrawerDescription>
                </DrawerHeader>
                <div className="mt-2 space-y-3">
                  <button type="button" onClick={() => setStep("form")} className={primaryButton}>
                    {t("yesFeedback")}
                  </button>
                  <button type="button" onClick={onClose} className={quietButton}>
                    {t("notNow")}
                  </button>
                </div>
              </>
            )}
            {step === "form" && (
              <>
                <DrawerHeader className="px-0 text-start">
                  <DrawerTitle className="text-2xl font-extrabold text-secondary">{t("feedbackTitle")}</DrawerTitle>
                  <DrawerDescription className="text-base text-muted-foreground">{title.text}</DrawerDescription>
                </DrawerHeader>
                <FeedbackForm
                  stampId={stampId}
                  userId={userId}
                  email={email}
                  businessId={experience.business_id}
                  isMinor={profile?.is_minor ?? true}
                  onDone={() => setStep("thanks")}
                  onSkip={onClose}
                />
              </>
            )}
            {step === "thanks" && (
              <>
                <DrawerHeader className="px-0 text-start">
                  <DrawerTitle className="text-2xl font-extrabold text-secondary">{t("fbThanks")}</DrawerTitle>
                  <DrawerDescription className="sr-only">{title.text}</DrawerDescription>
                </DrawerHeader>
                <button type="button" onClick={onClose} className={`${primaryButton} mt-4`}>
                  {t("done")}
                </button>
              </>
            )}
          </div>
        </DrawerContent>
      </Drawer>
    </>
  );
}
