import { useMutation, useQuery, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ChevronRight, Star } from "lucide-react";
import { useState } from "react";

import { ExperienceNotFound, RouteError } from "@/components/beyond/RouteStates";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { supabase } from "@/integrations/supabase/client";
import { profileQueryOptions } from "@/lib/account";
import { deleteMyAccount } from "@/lib/account.functions";
import type { Lang } from "@/lib/i18n/dictionary";
import { useI18n } from "@/lib/i18n/I18nProvider";
import { formatDate, localized } from "@/lib/passport";
import { liveExperiencesQueryOptions, myFeedbackQueryOptions, myStampsQueryOptions } from "@/lib/visitor";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/_visitor/profile")({
  head: () => ({
    meta: [
      { title: "Profile — BEYOND" },
      { name: "description", content: "Your BEYOND profile, feedback and privacy choices." },
      { property: "og:title", content: "Profile — BEYOND" },
      { property: "og:description", content: "Your BEYOND profile, feedback and privacy choices." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(profileQueryOptions(context.user.id)),
  component: ProfilePage,
  errorComponent: RouteError,
  notFoundComponent: ExperienceNotFound,
});

const card = "rounded-2xl border bg-card p-5 shadow-soft";
const heading = "text-lg font-extrabold text-secondary";
const smallButton =
  "tap-bounce inline-flex min-h-11 items-center justify-center rounded-full border px-4 font-semibold disabled:opacity-60";
const dialogContent = "max-w-[calc(100%-2rem)] rounded-2xl sm:max-w-md";
const dialogCancel = "min-h-11 rounded-full text-base";
const dialogAction =
  "min-h-11 rounded-full bg-destructive text-base text-destructive-foreground hover:bg-destructive/90";

function ProfilePage() {
  const { t, lang, setLang } = useI18n();
  const { user } = Route.useRouteContext();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: profile } = useSuspenseQuery(profileQueryOptions(user.id));
  const feedback = useQuery(myFeedbackQueryOptions(user.id));
  const { data: stamps = [] } = useQuery(myStampsQueryOptions(user.id));
  const { data: experiences = [] } = useQuery(liveExperiencesQueryOptions());

  const [name, setName] = useState(profile?.display_name ?? "");
  const [nameMessage, setNameMessage] = useState<"saved" | "required" | "error" | null>(null);

  const saveName = useMutation({
    mutationFn: async (next: string) => {
      const { error } = await supabase.from("profiles").update({ display_name: next }).eq("id", user.id);
      if (error) throw error;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["profile", user.id] });
      setNameMessage("saved");
    },
    onError: () => setNameMessage("error"),
  });

  async function chooseLanguage(next: Lang) {
    setLang(next);
    await supabase.from("profiles").update({ language: next }).eq("id", user.id);
  }

  const removeFeedback = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("feedback").delete().eq("id", id);
      if (error) throw error;
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["feedback", user.id] }),
  });
  const withdrawShare = useMutation({
    mutationFn: async (shareId: string) => {
      const { error } = await supabase.from("contact_shares").delete().eq("id", shareId);
      if (error) throw error;
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["feedback", user.id] }),
  });

  async function leave() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut({ scope: "local" });
    await navigate({ to: "/auth", replace: true });
  }

  const deleteAccountFn = useServerFn(deleteMyAccount);
  const deleteAccount = useMutation({ mutationFn: () => deleteAccountFn(), onSuccess: leave });

  function placeFor(stampId: string) {
    const stamp = stamps.find((item) => item.id === stampId);
    const experience = experiences.find((item) => item.id === stamp?.experience_id);
    return localized(lang, experience?.title_en, experience?.title_ar).text;
  }

  return (
    <div className="animate-card-in space-y-5">
      <h1 className="text-2xl font-extrabold text-secondary">{t("navProfile")}</h1>

      <section className={card}>
        <h2 className={heading}>{t("language")}</h2>
        <div className="mt-3 grid grid-cols-2 gap-2">
          {(["en", "ar"] as const).map((code) => (
            <button
              key={code}
              type="button"
              lang={code}
              aria-pressed={lang === code}
              onClick={() => void chooseLanguage(code)}
              className={cn(
                "tap-bounce min-h-12 rounded-full border font-bold",
                lang === code ? "border-primary bg-primary text-primary-foreground shadow-soft" : "bg-background",
              )}
            >
              {t(code === "en" ? "langEnglish" : "langArabic")}
            </button>
          ))}
        </div>
      </section>

      <form
        className={card}
        onSubmit={(event) => {
          event.preventDefault();
          const next = name.trim().slice(0, 60);
          if (!next) {
            setNameMessage("required");
            return;
          }
          saveName.mutate(next);
        }}
      >
        <label htmlFor="display-name" className={heading}>
          {t("displayName")}
        </label>
        <div className="mt-3 grid grid-cols-[minmax(0,1fr)_auto] gap-2">
          <input
            id="display-name"
            value={name}
            maxLength={60}
            onChange={(event) => {
              setName(event.target.value);
              setNameMessage(null);
            }}
            className="min-h-12 rounded-full border bg-background px-4 text-base focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
          />
          <button
            type="submit"
            disabled={saveName.isPending}
            className="tap-bounce min-h-12 rounded-full bg-primary px-6 font-bold text-primary-foreground shadow-soft disabled:opacity-60"
          >
            {t("save")}
          </button>
        </div>
        {nameMessage && (
          <p
            role="status"
            className={cn("mt-2", nameMessage === "saved" ? "text-success" : "text-destructive")}
          >
            {t(nameMessage === "saved" ? "saved" : nameMessage === "required" ? "nameRequired" : "errGeneric")}
          </p>
        )}
      </form>

      <section className={card}>
        <h2 className={heading}>{t("myFeedback")}</h2>
        {feedback.isPending ? (
          <div className="mt-3 h-12 animate-pulse rounded-2xl bg-border" role="status" aria-label={t("loading")} />
        ) : feedback.isError ? (
          <p className="mt-2 text-destructive">{t("loadError")}</p>
        ) : feedback.data.length === 0 ? (
          <p className="mt-2 text-muted-foreground">{t("myFeedbackEmpty")}</p>
        ) : (
          <ul className="mt-3 space-y-3">
            {feedback.data.map((row) => (
              <li key={row.id} className="rounded-2xl border bg-background p-4" data-testid="my-feedback">
                <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
                  <div className="min-w-0">
                    <p className="truncate font-bold">{placeFor(row.stamp_id)}</p>
                    <p className="text-sm text-muted-foreground">{formatDate(lang, row.created_at)}</p>
                  </div>
                  {row.rating !== null && (
                    <span className="inline-flex items-center gap-1 font-bold" aria-label={t("fbRatingN", { n: row.rating })}>
                      <Star className="size-5 fill-gold text-gold" aria-hidden="true" />
                      {row.rating}
                    </span>
                  )}
                </div>
                {row.comment && <p className="mt-2 break-words text-foreground">{row.comment}</p>}
                {row.shareId && (
                  <div className="mt-3 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-2xl border p-3">
                    <span className="text-sm">{t("contactShared")}</span>
                    <button
                      type="button"
                      disabled={withdrawShare.isPending}
                      onClick={() => row.shareId && withdrawShare.mutate(row.shareId)}
                      className={smallButton}
                    >
                      {t("withdrawShare")}
                    </button>
                  </div>
                )}
                <AlertDialog>
                  <AlertDialogTrigger className={cn(smallButton, "mt-3 border-destructive text-destructive")}>
                    {t("deleteFeedback")}
                  </AlertDialogTrigger>
                  <AlertDialogContent className={dialogContent}>
                    <AlertDialogHeader>
                      <AlertDialogTitle>{t("deleteFeedbackTitle")}</AlertDialogTitle>
                      <AlertDialogDescription className="text-base">{t("deleteFeedbackBody")}</AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel className={dialogCancel}>{t("cancel")}</AlertDialogCancel>
                      <AlertDialogAction className={dialogAction} onClick={() => removeFeedback.mutate(row.id)}>
                        {t("deleteFeedback")}
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </li>
            ))}
          </ul>
        )}
        {(removeFeedback.isError || withdrawShare.isError) && (
          <p role="alert" className="mt-2 text-destructive">
            {t("errGeneric")}
          </p>
        )}
      </section>

      <Link
        to="/privacy"
        className={cn(card, "tap-bounce grid min-h-14 grid-cols-[minmax(0,1fr)_auto] items-center gap-3 font-bold text-secondary")}
      >
        {t("privacyNotice")}
        <ChevronRight className="size-5 rtl:rotate-180" aria-hidden="true" />
      </Link>

      <div className="space-y-3">
        <button
          type="button"
          onClick={() => void leave()}
          className="tap-bounce inline-flex min-h-12 w-full items-center justify-center rounded-full border border-secondary px-6 font-bold text-secondary"
        >
          {t("signOut")}
        </button>
        <AlertDialog>
          <AlertDialogTrigger
            disabled={deleteAccount.isPending}
            className="tap-bounce inline-flex min-h-12 w-full items-center justify-center rounded-full border border-destructive px-6 font-bold text-destructive disabled:opacity-60"
          >
            {deleteAccount.isPending ? t("working") : t("deleteAccount")}
          </AlertDialogTrigger>
          <AlertDialogContent className={dialogContent}>
            <AlertDialogHeader>
              <AlertDialogTitle>{t("deleteAccountTitle")}</AlertDialogTitle>
              <AlertDialogDescription className="text-base">{t("deleteAccountBody")}</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel className={dialogCancel}>{t("cancel")}</AlertDialogCancel>
              <AlertDialogAction className={dialogAction} onClick={() => deleteAccount.mutate()}>
                {t("deleteAccountConfirm")}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
        {deleteAccount.isError && (
          <p role="alert" className="text-destructive">
            {t("deleteAccountFailed")}
          </p>
        )}
      </div>
    </div>
  );
}
