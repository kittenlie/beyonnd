import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";

import { cardClass, quietButton } from "@/components/beyond/Fields";
import { RouteError } from "@/components/beyond/RouteStates";
import { evidenceQueryOptions } from "@/lib/admin";
import type { DictKey } from "@/lib/i18n/dictionary";
import { useI18n } from "@/lib/i18n/I18nProvider";
import { localized } from "@/lib/passport";
import { hoursAndMinutes } from "@/lib/stamping";

export const Route = createFileRoute("/_authenticated/admin/evidence")({
  head: () => ({
    meta: [
      { title: "Evidence — BEYOND" },
      { name: "description", content: "Live counters from real BEYOND activity." },
      { property: "og:title", content: "Evidence — BEYOND" },
      { property: "og:description", content: "Live counters from real BEYOND activity." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: EvidencePage,
  errorComponent: RouteError,
});

function EvidencePage() {
  const { t, lang } = useI18n();
  const [includeDemo, setIncludeDemo] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const evidence = useQuery(evidenceQueryOptions(includeDemo));
  const data = evidence.data;

  const metrics: { key: string; label: DictKey; definition: DictKey; value: string; n?: number }[] = data
    ? [
        { key: "businesses", label: "mVerifiedBusinesses", definition: "dVerifiedBusinesses", value: String(data.verifiedBusinesses) },
        { key: "experiences", label: "mLiveExperiences", definition: "dLiveExperiences", value: String(data.liveExperiences) },
        { key: "stamps", label: "mStamps", definition: "dStamps", value: String(data.stamps) },
        { key: "visitors", label: "mUniqueVisitors", definition: "dUniqueVisitors", value: String(data.uniqueVisitors) },
        { key: "feedback", label: "mFeedback", definition: "dFeedback", value: String(data.feedback) },
        { key: "businesses5", label: "mBusinesses5", definition: "dBusinesses5", value: String(data.businesses5) },
        { key: "rating", label: "mAvgRating", definition: "dAvgRating", value: data.avgRating === null ? "–" : data.avgRating.toFixed(2), n: data.ratingN },
        { key: "return", label: "mReturn", definition: "dReturn", value: String(data.returnYes), n: data.returnN },
        { key: "ambassadors", label: "mAmbassadors", definition: "dAmbassadors", value: String(data.ambassadors) },
        { key: "youth", label: "mYouth", definition: "dYouth", value: String(data.youth) },
        { key: "hours", label: "mHours", definition: "dHours", value: t("hoursValue", hoursAndMinutes(data.ambassadorSeconds)) },
      ]
    : [];

  function exportCsv() {
    if (!data) return;
    const quote = (value: string | number) => `"${String(value).replaceAll('"', '""')}"`;
    const lines = [
      ["metric", "value", "n", "definition"].map(quote).join(","),
      ...metrics.map((metric) => [t(metric.label), metric.value, metric.n ?? "", t(metric.definition)].map(quote).join(",")),
      ...data.perPlace.map((place) =>
        [`${t("evStampsPerPlace")}: ${localized(lang, place.titleEn, place.titleAr).text}`, place.n, "", ""].map(quote).join(","),
      ),
    ];
    // The leading mark makes spreadsheet apps read Arabic correctly.
    const url = URL.createObjectURL(new Blob(["\uFEFF" + lines.join("\r\n")], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `beyond-evidence-${includeDemo ? "with-demo" : "real"}-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
        <h1 className="truncate text-2xl font-extrabold text-secondary">{t("navEvidence")}</h1>
        <button type="button" className={quietButton} onClick={exportCsv} disabled={!data}>
          {t("exportCsv")}
        </button>
      </div>
      <label className="grid min-h-11 grid-cols-[auto_minmax(0,1fr)] items-center gap-3 rounded-2xl border bg-card p-3">
        <input type="checkbox" checked={includeDemo} onChange={(event) => setIncludeDemo(event.target.checked)} className="size-6 accent-primary" />
        <span>
          <span className="block font-semibold">{t("evIncludeDemo")}</span>
          <span className="block text-sm text-muted-foreground" data-testid="evidence-mode">
            {t(includeDemo ? "evWithDemo" : "evRealOnly")}
          </span>
        </span>
      </label>
      <p className="text-sm text-muted-foreground">{t("evTapHint")}</p>

      {evidence.isError ? (
        <p className={cardClass}>{t("loadError")}</p>
      ) : !data ? (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4" role="status" aria-label={t("loading")}>
          {[0, 1, 2, 3, 4, 5, 6, 7].map((n) => (
            <div key={n} className="h-24 animate-pulse rounded-2xl bg-border" />
          ))}
        </div>
      ) : (
        <>
          <ul className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {metrics.map((metric) => (
              <li key={metric.key}>
                <button
                  type="button"
                  aria-expanded={open === metric.key}
                  onClick={() => setOpen(open === metric.key ? null : metric.key)}
                  data-testid={`evidence-${metric.key}`}
                  className={`${cardClass} block h-full w-full text-start focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring`}
                >
                  <span className="block text-muted-foreground">{t(metric.label)}</span>
                  <span className="block text-3xl font-extrabold text-secondary">{metric.value}</span>
                  {metric.n !== undefined && <span className="block text-sm text-muted-foreground">{t("nEquals", { n: metric.n })}</span>}
                  {open === metric.key && <span className="mt-2 block text-sm text-foreground">{t(metric.definition)}</span>}
                </button>
              </li>
            ))}
          </ul>
          <section className={cardClass} aria-labelledby="per-place">
            <h2 id="per-place" className="font-bold text-secondary">
              {t("evStampsPerPlace")}
            </h2>
            {data.perPlace.length === 0 ? (
              <p className="mt-2 text-muted-foreground">{t("noDataYet")}</p>
            ) : (
              <ul className="mt-2 divide-y">
                {data.perPlace.map((place, index) => (
                  <li key={index} className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 py-2">
                    <span className="truncate">{localized(lang, place.titleEn, place.titleAr).text}</span>
                    <span className="font-extrabold text-secondary">{place.n}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </div>
  );
}
