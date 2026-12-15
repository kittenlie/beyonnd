import { Link, createFileRoute } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";

import type { DictKey } from "@/lib/i18n/dictionary";
import { useI18n } from "@/lib/i18n/I18nProvider";

export const Route = createFileRoute("/_authenticated/_visitor/privacy")({
  head: () => ({
    meta: [
      { title: "Privacy notice — BEYOND" },
      { name: "description", content: "How BEYOND handles visitor information during the pilot." },
      { property: "og:title", content: "Privacy notice — BEYOND" },
      { property: "og:description", content: "How BEYOND handles visitor information during the pilot." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: PrivacyPage,
});

const POINTS: readonly DictKey[] = ["privacy1", "privacy2", "privacy3", "privacy4", "privacy5"];

function PrivacyPage() {
  const { t } = useI18n();
  return (
    <article className="animate-card-in space-y-5">
      <Link to="/profile" className="inline-flex min-h-11 items-center gap-2 font-semibold text-secondary">
        <ArrowLeft className="size-5 rtl:rotate-180" aria-hidden="true" />
        {t("back")}
      </Link>
      <h1 className="text-2xl font-extrabold text-secondary">{t("privacyNotice")}</h1>
      <p className="rounded-2xl border border-gold bg-gold px-4 py-2 font-bold text-gold-foreground">
        {t("privacyNeedsReview")}
      </p>
      <p className="text-foreground">{t("privacyIntro")}</p>
      <ul className="space-y-3 rounded-2xl border bg-card p-5 shadow-soft">
        {POINTS.map((key) => (
          <li key={key} className="grid grid-cols-[auto_minmax(0,1fr)] gap-3">
            <span aria-hidden="true" className="mt-2.5 size-2 rounded-full bg-primary" />
            <span>{t(key)}</span>
          </li>
        ))}
      </ul>
    </article>
  );
}
