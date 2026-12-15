import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";

import { SelectField, cardClass } from "@/components/beyond/Fields";
import { RouteError } from "@/components/beyond/RouteStates";
import { AUDIT_ACTIONS, auditQueryOptions } from "@/lib/admin";
import { useI18n } from "@/lib/i18n/I18nProvider";
import { formatDate } from "@/lib/passport";
import { formatTime } from "@/lib/stamping";

export const Route = createFileRoute("/_authenticated/admin/audit")({
  head: () => ({
    meta: [
      { title: "Audit log — BEYOND" },
      { name: "description", content: "A read-only record of stamping and shift activity in BEYOND." },
      { property: "og:title", content: "Audit log — BEYOND" },
      { property: "og:description", content: "A read-only record of stamping and shift activity in BEYOND." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuditPage,
  errorComponent: RouteError,
});

function AuditPage() {
  const { t, lang } = useI18n();
  const [action, setAction] = useState("");
  const [actor, setActor] = useState("");
  const audit = useQuery({ ...auditQueryOptions(action, actor), placeholderData: (previous) => previous });
  const actors = audit.data?.actors ?? [];
  const nameOf = (id: string | null) => {
    const person = actors.find((item) => item.id === id);
    return person ? `${person.display_name} (${person.beyond_id})` : t("auditSystem");
  };

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-extrabold text-secondary">{t("navAudit")}</h1>
      <div className={`${cardClass} grid gap-4 md:grid-cols-2`}>
        <SelectField
          label={t("auditAction")}
          value={action}
          onChange={setAction}
          options={AUDIT_ACTIONS.map((value) => ({ value, label: value }))}
        />
        <SelectField
          label={t("auditActor")}
          value={actor}
          onChange={setActor}
          options={actors.map((person) => ({ value: person.id, label: `${person.display_name} (${person.beyond_id})` }))}
        />
      </div>

      {audit.isError ? (
        <p className={cardClass}>{t("loadError")}</p>
      ) : !audit.data ? (
        <div className="h-40 animate-pulse rounded-2xl bg-border" role="status" aria-label={t("loading")} />
      ) : audit.data.rows.length === 0 ? (
        <p className={`${cardClass} text-muted-foreground`}>{t("auditEmpty")}</p>
      ) : (
        <ul className={`${cardClass} divide-y`} data-testid="audit-rows">
          {audit.data.rows.map((row) => {
            const reason = row.meta !== null && typeof row.meta === "object" && !Array.isArray(row.meta) ? row.meta["reason"] : null;
            return (
              <li key={row.id} className="grid gap-1 py-2.5 md:grid-cols-[11rem_12rem_minmax(0,1fr)] md:items-center">
                <bdi dir="ltr" className="text-sm text-muted-foreground">
                  {formatDate(lang, row.at)} {formatTime(lang, row.at)}
                </bdi>
                <bdi dir="ltr" className="font-semibold">
                  {row.action}
                  {typeof reason === "string" ? ` · ${reason}` : ""}
                </bdi>
                <span className="truncate">{nameOf(row.actor_id)}</span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
