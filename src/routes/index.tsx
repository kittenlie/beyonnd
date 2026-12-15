import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { ArrowRight, BookOpenText, Compass, Stamp, type LucideIcon } from "lucide-react";
import { useEffect, useState } from "react";

import { LanguageToggle } from "@/components/beyond/LanguageToggle";
import { StarPattern } from "@/components/beyond/StarPattern";
import { Wordmark, WordmarkAr } from "@/components/beyond/Wordmark";
import { supabase } from "@/integrations/supabase/client";
import type { DictKey } from "@/lib/i18n/dictionary";
import { useI18n } from "@/lib/i18n/I18nProvider";
import { cn } from "@/lib/utils";

// The home route ships no og:image, so serve-time hosting can inject the project's social preview.
export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "BEYOND — Why stop? Go beyond." },
      {
        name: "description",
        content: "A bilingual digital passport for visitors to Al Dhafra, Abu Dhabi. Collect stamps in person and unlock local stories.",
      },
      { property: "og:title", content: "BEYOND — Why stop? Go beyond." },
      {
        property: "og:description",
        content: "A bilingual digital passport for visitors to Al Dhafra, Abu Dhabi. Collect stamps in person and unlock local stories.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Onboarding,
});

const CARDS: { title: DictKey; body: DictKey; icon: LucideIcon }[] = [
  { title: "introTitle1", body: "introBody1", icon: Compass },
  { title: "introTitle2", body: "introBody2", icon: Stamp },
  { title: "introTitle3", body: "introBody3", icon: BookOpenText },
];

function Onboarding() {
  const navigate = useNavigate();
  const { setLang } = useI18n();
  const [step, setStep] = useState<"language" | "intro">("language");

  // Someone already signed in goes straight to their home.
  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => {
      if (data.session) void navigate({ to: "/home", replace: true });
    });
  }, [navigate]);

  if (step === "intro") return <Intro />;

  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-secondary px-6 py-10 text-secondary-foreground">
      <StarPattern />
      <div className="relative flex w-full max-w-sm flex-col items-center">
        <h1 className="animate-logo-reveal flex flex-col items-center gap-4">
          <Wordmark className="text-4xl" />
          <WordmarkAr className="text-3xl" />
        </h1>
        <div className="mt-6 h-px w-16 bg-gold" aria-hidden="true" />
        <p className="mt-6 text-center text-lg" lang="en" dir="ltr">
          Why stop? Go beyond.
        </p>
        <p className="mt-1 text-center text-lg" lang="ar" dir="rtl">
          لماذا نتوقف؟ لنذهب إلى أبعد.
        </p>
        <div className="mt-10 grid w-full gap-4">
          <button
            type="button"
            lang="en"
            dir="ltr"
            onClick={() => {
              setLang("en");
              setStep("intro");
            }}
            className="min-h-16 rounded-2xl border-2 border-gold bg-background px-6 text-xl font-extrabold text-secondary transition-colors hover:bg-card focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-gold"
          >
            English
          </button>
          <button
            type="button"
            lang="ar"
            dir="rtl"
            onClick={() => {
              setLang("ar");
              setStep("intro");
            }}
            className="min-h-16 rounded-2xl border-2 border-gold bg-background px-6 text-xl font-bold text-secondary transition-colors hover:bg-card focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-gold"
            style={{ fontFamily: '"IBM Plex Sans Arabic", sans-serif' }}
          >
            العربية
          </button>
        </div>
        <Link
          to="/auth"
          className="mt-8 inline-flex min-h-11 items-center gap-3 underline underline-offset-4"
        >
          <span lang="en" dir="ltr">
            I already have an account
          </span>
          <span aria-hidden="true">·</span>
          <span lang="ar" dir="rtl">
            لديّ حساب
          </span>
        </Link>
      </div>
    </main>
  );
}

function Intro() {
  const { t } = useI18n();
  const [index, setIndex] = useState(0);
  const card = CARDS[index] ?? CARDS[0];
  const last = index === CARDS.length - 1;
  if (!card) return null;
  const Icon = card.icon;

  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col px-4 py-4">
      <header className="flex items-center justify-between text-secondary">
        <Wordmark className="text-lg" />
        <div className="flex items-center gap-2">
          <LanguageToggle />
          <Link
            to="/auth"
            search={{ mode: "signup" }}
            className="inline-flex min-h-11 items-center rounded-full px-4 font-semibold text-foreground underline underline-offset-4"
          >
            {t("skip")}
          </Link>
        </div>
      </header>

      <main className="flex flex-1 flex-col justify-center py-6">
        <article
          key={index}
          aria-live="polite"
          className="animate-card-in relative overflow-hidden rounded-2xl border bg-card px-6 py-10 text-center"
        >
          <span className="mx-auto flex size-24 items-center justify-center rounded-full border-2 border-gold text-secondary outline-1 outline-offset-4 outline-gold">
            <Icon className="size-10" aria-hidden="true" />
          </span>
          <p className="mt-6 text-sm font-semibold text-muted-foreground">
            {t("introStep", { n: index + 1 })}
          </p>
          <h1 className="mt-2 text-2xl font-extrabold text-secondary">{t(card.title)}</h1>
          <p className="mt-3 text-foreground">{t(card.body)}</p>
        </article>

        <div className="mt-6 flex justify-center gap-2" aria-hidden="true">
          {CARDS.map((c, i) => (
            <span
              key={c.title}
              className={cn("h-2 rounded-full", i === index ? "w-8 bg-primary" : "w-2 bg-border")}
            />
          ))}
        </div>

        {last ? (
          <Link
            to="/auth"
            search={{ mode: "signup" }}
            className="mt-8 inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-primary px-6 font-bold text-primary-foreground hover:bg-primary/90"
          >
            {t("getStarted")}
            <ArrowRight className="size-5 rtl:rotate-180" aria-hidden="true" />
          </Link>
        ) : (
          <button
            type="button"
            onClick={() => setIndex((i) => Math.min(i + 1, CARDS.length - 1))}
            className="mt-8 inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-primary px-6 font-bold text-primary-foreground hover:bg-primary/90"
          >
            {t("next")}
            <ArrowRight className="size-5 rtl:rotate-180" aria-hidden="true" />
          </button>
        )}
      </main>
    </div>
  );
}
