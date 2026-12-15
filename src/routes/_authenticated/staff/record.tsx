import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { BadgeCheck, Clock, Hourglass, MapPin, Printer, Stamp } from "lucide-react";

import { ExperienceNotFound, RouteError } from "@/components/beyond/RouteStates";
import { Wordmark } from "@/components/beyond/Wordmark";
import { profileQueryOptions } from "@/lib/account";
import { useI18n } from "@/lib/i18n/I18nProvider";
import { formatDate, localized } from "@/lib/passport";
import { recordApprovalQueryOptions, shiftTimelineQueryOptions, staffTotalsQueryOptions } from "@/lib/staff";
import { formatTime, hoursAndMinutes } from "@/lib/stamping";

export const Route = createFileRoute("/_authenticated/staff/record")({
  head: () => ({
    meta: [
      { title: "My record — BEYOND" },
      { name: "description", content: "Your hours, stamps and shifts as a BEYOND ambassador." },
      { property: "og:title", content: "My record — BEYOND" },
      { property: "og:description", content: "Your hours, stamps and shifts as a BEYOND ambassador." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: async ({ context }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(staffTotalsQueryOptions(context.user.id)),
      context.queryClient.ensureQueryData(shiftTimelineQueryOptions(context.user.id)),
      context.queryClient.ensureQueryData(recordApprovalQueryOptions(context.user.id)),
    ]);
  },
  component: RecordPage,
  errorComponent: RouteError,
  notFoundComponent: ExperienceNotFound,
});

function RecordPage() {
  const { t, lang } = useI18n();
  const { user } = Route.useRouteContext();
  const { data: totals } = useSuspenseQuery(staffTotalsQueryOptions(user.id));
  const { data: timeline } = useSuspenseQuery(shiftTimelineQueryOptions(user.id));
  const { data: approvedAt } = useSuspenseQuery(recordApprovalQueryOptions(user.id));
  const { data: profile } = useQuery(profileQueryOptions(user.id));

  const hours = t("hoursValue", hoursAndMinutes(totals.finishedSeconds));
  const stats = [
    { key: "hours", icon: Clock, label: t("recordHours"), value: hours, note: t("recordHoursNote") },
    { key: "stamps", icon: Stamp, label: t("recordStamps"), value: String(totals.stampsIssued), note: null },
    { key: "places", icon: MapPin, label: t("recordPlaces"), value: String(totals.placesCovered), note: null },
  ];
  const rows = timeline.map((row) => {
    const seconds = row.ended_at
      ? (new Date(row.ended_at).getTime() - new Date(row.started_at).getTime()) / 1000
      : null;
    return {
      ...row,
      place: localized(lang, row.title_en, row.title_ar).text || t("placeUnlisted"),
      length: seconds === null ? t("shiftInProgress") : t("hoursValue", hoursAndMinutes(seconds)),
    };
  });

  return (
    <>
      <div className="space-y-5 print:hidden">
        <h1 className="text-2xl font-extrabold text-secondary">{t("navMyRecord")}</h1>

        <p
          data-testid="record-status"
          className={
            approvedAt
              ? "flex items-center gap-2 rounded-2xl bg-success p-4 font-bold text-success-foreground shadow-soft"
              : "flex items-center gap-2 rounded-2xl border border-gold bg-card p-4 font-bold text-secondary shadow-soft"
          }
        >
          {approvedAt ? (
            <BadgeCheck className="size-6 shrink-0" aria-hidden="true" />
          ) : (
            <Hourglass className="size-6 shrink-0" aria-hidden="true" />
          )}
          {approvedAt ? t("recordApproved", { date: formatDate(lang, approvedAt) }) : t("awaitingApproval")}
        </p>

        <dl className="grid grid-cols-2 gap-3">
          {stats.map((stat) => (
            <div
              key={stat.key}
              data-testid={`record-${stat.key}`}
              className="animate-card-in rounded-2xl border bg-card p-4 shadow-soft first:col-span-2"
            >
              <dt className="flex items-center gap-2 text-muted-foreground">
                <stat.icon className="size-5 shrink-0" aria-hidden="true" />
                {stat.label}
              </dt>
              <dd className="mt-1 text-3xl font-extrabold text-secondary">{stat.value}</dd>
              {stat.note && <dd className="text-sm text-muted-foreground">{stat.note}</dd>}
            </div>
          ))}
        </dl>

        {approvedAt && (
          <button
            type="button"
            onClick={() => window.print()}
            className="tap-bounce inline-flex min-h-14 w-full items-center justify-center gap-2 rounded-full bg-primary px-6 text-lg font-bold text-primary-foreground shadow-soft"
          >
            <Printer className="size-6" aria-hidden="true" />
            {t("printRecord")}
          </button>
        )}

        <section aria-labelledby="timeline" className="rounded-2xl border bg-card p-4 shadow-soft">
          <h2 id="timeline" className="font-bold text-secondary">
            {t("shiftTimeline")}
          </h2>
          {rows.length === 0 ? (
            <p className="mt-2 text-muted-foreground">{t("noShiftsYet")}</p>
          ) : (
            <ol className="mt-3 space-y-4 border-s-2 border-gold ps-4" data-testid="shift-timeline">
              {rows.map((row) => (
                <li key={row.shift_id} className="relative">
                  <span
                    className="absolute -start-[1.4rem] top-1.5 size-3 rounded-full border-2 border-gold bg-card"
                    aria-hidden="true"
                  />
                  <p className="font-bold">{row.place}</p>
                  <p className="text-muted-foreground">
                    {formatDate(lang, row.started_at)} ·{" "}
                    <bdi dir="ltr">
                      {formatTime(lang, row.started_at)}
                      {row.ended_at ? ` – ${formatTime(lang, row.ended_at)}` : ""}
                    </bdi>
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {row.length} · {t("stampsCount", { n: row.stamp_count })}
                  </p>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>

      {approvedAt && (
        <article className="hidden text-foreground print:block" data-testid="print-record">
          <Wordmark className="text-2xl text-secondary" />
          <h1 className="mt-6 text-3xl font-extrabold">{t("participationRecord")}</h1>
          <p className="mt-4 text-lg">
            {t("ambassadorName")}: <strong>{profile?.display_name ?? ""}</strong> ·{" "}
            <bdi dir="ltr">{profile?.beyond_id ?? ""}</bdi>
          </p>
          <p className="mt-1">{t("recordApproved", { date: formatDate(lang, approvedAt) })}</p>
          <table className="mt-6 w-full border-collapse text-start">
            <tbody>
              {stats.map((stat) => (
                <tr key={stat.key} className="border-b">
                  <th scope="row" className="py-2 text-start font-semibold">
                    {stat.label}
                    {stat.note ? ` (${stat.note})` : ""}
                  </th>
                  <td className="py-2 text-end font-extrabold">{stat.value}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <h2 className="mt-8 text-xl font-extrabold">{t("shiftTimeline")}</h2>
          <table className="mt-2 w-full border-collapse text-sm">
            <tbody>
              {rows
                .filter((row) => row.ended_at)
                .map((row) => (
                  <tr key={row.shift_id} className="border-b">
                    <td className="py-1.5">{formatDate(lang, row.started_at)}</td>
                    <td className="py-1.5">{row.place}</td>
                    <td className="py-1.5">{row.length}</td>
                    <td className="py-1.5 text-end">{t("stampsCount", { n: row.stamp_count })}</td>
                  </tr>
                ))}
            </tbody>
          </table>
          <p className="mt-8 font-bold">{t("generatedFrom")}</p>
          <p className="text-sm">{t("generatedOn", { date: formatDate(lang, new Date().toISOString()) })}</p>
        </article>
      )}
    </>
  );
}
