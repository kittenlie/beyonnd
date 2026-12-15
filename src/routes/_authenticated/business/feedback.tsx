import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";

import { cardClass } from "@/components/beyond/Fields";
import { NeedsVerification } from "@/components/beyond/NeedsVerification";
import { ExperienceNotFound, RouteError } from "@/components/beyond/RouteStates";
import { businessFeedbackQueryOptions, contactRequestsQueryOptions, myBusinessQueryOptions } from "@/lib/business";
import { ENJOYED_CHIPS, IMPROVE_CHIPS, summarizeFeedback } from "@/lib/feedback";
import { useI18n } from "@/lib/i18n/I18nProvider";
import { formatDate } from "@/lib/passport";

export const Route = createFileRoute("/_authenticated/business/feedback")({
  head: () => ({
    meta: [
      { title: "Feedback — BEYOND" },
      { name: "description", content: "What verified visitors said about your business in BEYOND." },
      { property: "og:title", content: "Feedback — BEYOND" },
      { property: "og:description", content: "What verified visitors said about your business in BEYOND." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(myBusinessQueryOptions(context.user.id)),
  component: FeedbackPage,
  errorComponent: RouteError,
  notFoundComponent: ExperienceNotFound,
});

function FeedbackPage() {
  const { t, lang } = useI18n();
  const { user } = Route.useRouteContext();
  const { data: business } = useSuspenseQuery(myBusinessQueryOptions(user.id));
  const verified = business?.status === "verified";
  const feedback = useQuery({ ...businessFeedbackQueryOptions(business?.id ?? ""), enabled: verified });
  const contacts = useQuery({ ...contactRequestsQueryOptions(business?.id ?? ""), enabled: verified });

  if (!business || !verified) return <NeedsVerification />;
  if (feedback.isError || contacts.isError) return <p className={cardClass}>{t("loadError")}</p>;
  if (!feedback.data || !contacts.data) {
    return <div className="h-40 animate-pulse rounded-2xl bg-border" role="status" aria-label={t("loading")} />;
  }
  const summary = summarizeFeedback(feedback.data);
  const groups = [
    { key: "enjoyed", title: t("topEnjoyed"), chips: summary.enjoyed, labels: ENJOYED_CHIPS },
    { key: "improve", title: t("topImprove"), chips: summary.improve, labels: IMPROVE_CHIPS },
  ];

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-extrabold text-secondary">{t("navFeedback")}</h1>
      <p className="rounded-2xl border border-gold bg-card p-3 font-semibold text-secondary" data-testid="views-disclaimer">
        {t("viewsDisclaimer")}
      </p>

      <div className="grid gap-5 md:grid-cols-2">
        {groups.map((group) => (
          <section key={group.key} className={cardClass} data-testid={`chips-${group.key}`}>
            <h2 className="font-bold text-secondary">{group.title}</h2>
            {group.chips.length === 0 ? (
              <p className="mt-2 text-muted-foreground">{t("noDataYet")}</p>
            ) : (
              <ul className="mt-3 flex flex-wrap gap-2">
                {group.chips.map((chip) => {
                  const label = group.labels.find((item) => item.id === chip.id)?.label;
                  return (
                    <li key={chip.id} className="inline-flex items-center gap-2 rounded-full border bg-background px-3 py-1.5 font-semibold">
                      {label ? t(label) : chip.id}
                      <span className="rounded-full bg-secondary px-2 text-sm text-secondary-foreground">{chip.n}</span>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        ))}
      </div>

      <section className={cardClass} aria-labelledby="comments">
        <h2 id="comments" className="font-bold text-secondary">
          {t("anonComments")}
        </h2>
        {summary.comments.length === 0 ? (
          <p className="mt-2 text-muted-foreground">{t("noComments")}</p>
        ) : (
          <ul className="mt-3 space-y-2" data-testid="comments">
            {summary.comments.map((comment) => (
              <li key={comment.id} className="rounded-2xl border bg-background p-3">
                <p>{comment.text}</p>
                {comment.date && <p className="mt-1 text-sm text-muted-foreground">{formatDate(lang, comment.date)}</p>}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className={cardClass} aria-labelledby="contacts">
        <h2 id="contacts" className="font-bold text-secondary">
          {t("contactRequests")}
        </h2>
        {contacts.data.length === 0 ? (
          <p className="mt-2 text-muted-foreground">{t("noContactRequests")}</p>
        ) : (
          <ul className="mt-3 divide-y" data-testid="contact-requests">
            {contacts.data.map((row) => (
              <li key={row.id} className="grid gap-1 py-2.5 md:grid-cols-[minmax(0,1fr)_auto] md:items-center">
                <bdi dir="ltr" className="truncate font-semibold">
                  {row.contact_value}
                </bdi>
                <span className="text-sm text-muted-foreground">{t("consentOn", { date: formatDate(lang, row.consented_at) })}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
