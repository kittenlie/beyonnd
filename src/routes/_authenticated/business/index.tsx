import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";

import { cardClass } from "@/components/beyond/Fields";
import { InsightCard } from "@/components/beyond/InsightCard";
import { NeedsVerification } from "@/components/beyond/NeedsVerification";
import { ExperienceNotFound, RouteError } from "@/components/beyond/RouteStates";
import { businessFeedbackQueryOptions, myBusinessQueryOptions, stampDaysQueryOptions } from "@/lib/business";
import { stampSeries, summarizeFeedback } from "@/lib/feedback";
import { useI18n } from "@/lib/i18n/I18nProvider";

export const Route = createFileRoute("/_authenticated/business/")({
  head: () => ({
    meta: [
      { title: "Business overview — BEYOND" },
      { name: "description", content: "Stamps and visitor feedback for your business in BEYOND." },
      { property: "og:title", content: "Business overview — BEYOND" },
      { property: "og:description", content: "Stamps and visitor feedback for your business in BEYOND." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(myBusinessQueryOptions(context.user.id)),
  component: Overview,
  errorComponent: RouteError,
  notFoundComponent: ExperienceNotFound,
});

function Overview() {
  const { t } = useI18n();
  const { user } = Route.useRouteContext();
  const { data: business } = useSuspenseQuery(myBusinessQueryOptions(user.id));
  const verified = business?.status === "verified";
  const feedback = useQuery({ ...businessFeedbackQueryOptions(business?.id ?? ""), enabled: verified });
  const days = useQuery({ ...stampDaysQueryOptions(business?.id ?? ""), enabled: verified });

  if (!business || !verified) return <NeedsVerification />;
  if (feedback.isError || days.isError) return <p className={cardClass}>{t("loadError")}</p>;
  if (!feedback.data || !days.data) {
    return (
      <div className="grid gap-3 md:grid-cols-4" role="status" aria-label={t("loading")}>
        {[0, 1, 2, 3].map((n) => (
          <div key={n} className="h-28 animate-pulse rounded-2xl bg-border" />
        ))}
      </div>
    );
  }

  const summary = summarizeFeedback(feedback.data);
  const series = stampSeries(days.data, new Date());
  const peak = Math.max(1, ...series.last7.map((row) => row.n));
  const stat = "text-3xl font-extrabold text-secondary";

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-extrabold text-secondary">{t("navOverview")}</h1>
      <p className="rounded-2xl border border-gold bg-card p-3 font-semibold text-secondary" data-testid="views-disclaimer">
        {t("viewsDisclaimer")}
      </p>

      <dl className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <div className={cardClass} data-testid="stat-stamps7">
          <dt className="text-muted-foreground">{t("stamps7")}</dt>
          <dd className={stat}>{series.last7Total}</dd>
        </div>
        <div className={cardClass} data-testid="stat-stamps-all">
          <dt className="text-muted-foreground">{t("stampsAll")}</dt>
          <dd className={stat}>{series.total}</dd>
        </div>
        <div className={cardClass} data-testid="stat-responses">
          <dt className="text-muted-foreground">{t("feedbackResponses")}</dt>
          <dd className={stat}>{summary.count}</dd>
        </div>
        <div className={cardClass} data-testid="stat-rating">
          <dt className="text-muted-foreground">{t("avgRating")}</dt>
          <dd className={stat}>{summary.ratingAvg === null ? "–" : summary.ratingAvg.toFixed(1)}</dd>
          <dd className="text-sm text-muted-foreground">{t("nEquals", { n: summary.ratingN })}</dd>
        </div>
      </dl>

      <div className="grid gap-5 md:grid-cols-2">
        <section className={cardClass} aria-labelledby="chart">
          <h2 id="chart" className="font-bold text-secondary">
            {t("stamps7")}
          </h2>
          <svg viewBox="0 0 280 120" role="img" aria-label={t("chartLabel")} className="mt-3 w-full text-secondary" data-testid="stamp-chart">
            {series.last7.map((row, index) => {
              const height = Math.round((row.n / peak) * 80);
              return (
                <g key={row.day} transform={`translate(${index * 40 + 8} 0)`}>
                  <rect x="0" y={92 - height} width="24" height={Math.max(height, 2)} rx="6" fill="currentColor" opacity={row.n === 0 ? 0.25 : 1} />
                  <text x="12" y={84 - height} textAnchor="middle" fontSize="11" fill="currentColor">
                    {row.n}
                  </text>
                  <text x="12" y="110" textAnchor="middle" fontSize="10" fill="currentColor" opacity="0.7">
                    {row.day.slice(8)}
                  </text>
                </g>
              );
            })}
          </svg>
        </section>

        <section className={cardClass} aria-labelledby="return" data-testid="stat-return">
          <h2 id="return" className="font-bold text-secondary">
            {t("fbReturn")}
          </h2>
          {summary.returnN === 0 ? (
            <p className="mt-2 text-muted-foreground">{t("noDataYet")}</p>
          ) : (
            <dl className="mt-3 grid grid-cols-3 gap-2 text-center">
              {(
                [
                  ["yes", summary.returnYes],
                  ["fbMaybe", summary.returnMaybe],
                  ["no", summary.returnNo],
                ] as const
              ).map(([label, n]) => (
                <div key={label} className="rounded-2xl border bg-background p-3">
                  <dd className="text-2xl font-extrabold text-secondary">{n}</dd>
                  <dt className="text-muted-foreground">{t(label)}</dt>
                </div>
              ))}
            </dl>
          )}
          <p className="mt-2 text-sm text-muted-foreground">{t("nEquals", { n: summary.returnN })}</p>
        </section>
      </div>

      <InsightCard
        businessId={business.id}
        responseIds={feedback.data.flatMap((row) => (row.id ? [row.id] : []))}
        comments={summary.comments}
      />
    </div>
  );
}
