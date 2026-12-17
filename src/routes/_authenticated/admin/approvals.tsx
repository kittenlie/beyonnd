import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Trash2 } from "lucide-react";
import { useState } from "react";

import { CheckField, SelectField, TextField, cardClass, primaryButton, quietButton } from "@/components/beyond/Fields";
import { RouteError } from "@/components/beyond/RouteStates";
import { DemoBadge } from "@/components/beyond/Tags";
import { useAct } from "@/components/beyond/useAct";
import { supabase } from "@/integrations/supabase/client";
import { adminBusinessesQueryOptions, adminExperiencesQueryOptions, adminStaffQueryOptions, type AdminStaff } from "@/lib/admin";
import { CATEGORIES } from "@/lib/feedback";
import { useI18n } from "@/lib/i18n/I18nProvider";
import { formatDate, localized } from "@/lib/passport";

export const Route = createFileRoute("/_authenticated/admin/approvals")({
  head: () => ({
    meta: [
      { title: "Approvals — BEYOND" },
      { name: "description", content: "Approve businesses, ambassadors and ambassador records in BEYOND." },
      { property: "og:title", content: "Approvals — BEYOND" },
      { property: "og:description", content: "Approve businesses, ambassadors and ambassador records in BEYOND." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ApprovalsPage,
  errorComponent: RouteError,
});

const chipClass = "rounded-full border px-2.5 py-0.5 text-sm font-semibold text-muted-foreground";
const skeleton = <div className="h-24 animate-pulse rounded-2xl bg-border" />;

function ApprovalsPage() {
  const { t, lang } = useI18n();
  const { user } = Route.useRouteContext();
  const businesses = useQuery(adminBusinessesQueryOptions());
  const staff = useQuery(adminStaffQueryOptions());
  const experiences = useQuery(adminExperiencesQueryOptions());
  const act = useAct(["admin"], ["roles"]);
  const [reasons, setReasons] = useState<Record<string, string>>({});
  const [missingReason, setMissingReason] = useState<string | null>(null);
  const statusLabel = { pending: "statusPending", verified: "statusActive", rejected: "statusRejected", active: "statusActive" } as const;

  async function verify(id: string, ownerId: string) {
    await act(async () => {
      const first = await supabase.from("businesses").update({ status: "verified", rejection_reason: null }).eq("id", id);
      if (first.error) throw first.error;
      // Verifying the business also opens the owner's business area.
      return supabase.from("user_roles").update({ status: "active" }).eq("user_id", ownerId).eq("role", "business");
    });
  }
  async function reject(id: string) {
    const reason = reasons[id]?.trim();
    if (!reason) return setMissingReason(id);
    setMissingReason(null);
    await act(() => supabase.from("businesses").update({ status: "rejected", rejection_reason: reason }).eq("id", id));
  }

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-extrabold text-secondary">{t("navApprovals")}</h1>

      <section aria-labelledby="appr-biz" className="space-y-3">
        <h2 id="appr-biz" className="text-lg font-extrabold text-secondary">
          {t("apprBusinesses")}
        </h2>
        {businesses.isError ? (
          <p className={cardClass}>{t("loadError")}</p>
        ) : !businesses.data ? (
          skeleton
        ) : businesses.data.length === 0 ? (
          <p className={`${cardClass} text-muted-foreground`}>{t("apprNoBusinesses")}</p>
        ) : (
          <ul className="grid gap-3 md:grid-cols-2">
            {businesses.data.map((row) => {
              const category = CATEGORIES.find((item) => item.id === row.category);
              return (
                <li key={row.id} className={`${cardClass} space-y-3`} data-testid="approval-business">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-bold">{localized(lang, row.name_en, row.name_ar).text || "—"}</h3>
                    <span className={chipClass}>{t(statusLabel[row.status])}</span>
                    {row.is_demo && <DemoBadge />}
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {t("ownerLabel")}: {row.owner?.display_name ?? "—"} · <bdi dir="ltr">{row.owner?.beyond_id ?? ""}</bdi>
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {[category ? t(category.label) : "", row.area ?? ""].filter(Boolean).join(" · ")}
                  </p>
                  <p className="text-sm">
                    <bdi dir="ltr">{[row.contact_phone, row.contact_email].filter(Boolean).join(" · ")}</bdi>
                  </p>
                  {row.status === "verified" && (
                    <CheckField
                      label={t("verifiedYouthFlag")}
                      checked={row.is_youth_led}
                      onChange={(value) => void act(() => supabase.from("businesses").update({ is_youth_led: value }).eq("id", row.id))}
                    />
                  )}
                  {row.status === "rejected" && row.rejection_reason && (
                    <p className="text-sm text-destructive">{t("bizStatusRejected", { reason: row.rejection_reason })}</p>
                  )}
                  {row.status !== "verified" && (
                    <>
                      <TextField
                        label={t("rejectReason")}
                        value={reasons[row.id] ?? ""}
                        onChange={(value) => setReasons((current) => ({ ...current, [row.id]: value }))}
                        maxLength={200}
                      />
                      {missingReason === row.id && (
                        <p role="alert" className="text-destructive">
                          {t("rejectReasonRequired")}
                        </p>
                      )}
                      <div className="flex flex-wrap gap-2">
                        <button type="button" className={primaryButton} onClick={() => void verify(row.id, row.owner_id)}>
                          {t("verify")}
                        </button>
                        <button type="button" className={quietButton} onClick={() => void reject(row.id)}>
                          {t("reject")}
                        </button>
                      </div>
                    </>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section aria-labelledby="appr-staff" className="space-y-3">
        <h2 id="appr-staff" className="text-lg font-extrabold text-secondary">
          {t("apprStaff")}
        </h2>
        {staff.isError ? (
          <p className={cardClass}>{t("loadError")}</p>
        ) : !staff.data ? (
          skeleton
        ) : staff.data.length === 0 ? (
          <p className={`${cardClass} text-muted-foreground`}>{t("apprNoStaff")}</p>
        ) : (
          <ul className="grid gap-3 md:grid-cols-2">
            {staff.data.map((person) => (
              <StaffCard
                key={person.id}
                person={person}
                adminId={user.id}
                experiences={(experiences.data ?? []).map((item) => ({
                  value: item.id,
                  label: localized(lang, item.title_en, item.title_ar).text,
                }))}
              />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function StaffCard({
  person,
  adminId,
  experiences,
}: {
  person: AdminStaff;
  adminId: string;
  experiences: { value: string; label: string }[];
}) {
  const { t, lang } = useI18n();
  const act = useAct(["admin"], ["roles"], ["staff"]);
  const [experienceId, setExperienceId] = useState("");
  const [supervisor, setSupervisor] = useState("");
  const setStatus = (status: "active" | "rejected") =>
    act(() => supabase.from("user_roles").update({ status }).eq("user_id", person.id).eq("role", "staff"));
  const needsConsent = person.is_minor && !person.guardian_consent_at;

  return (
    <li className={`${cardClass} space-y-3`} data-testid="approval-staff">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="font-bold">{person.display_name}</h3>
        <bdi dir="ltr" className="font-semibold tracking-wider text-muted-foreground">
          {person.beyond_id}
        </bdi>
        <span className={chipClass}>{t(person.status === "active" ? "statusActive" : person.status === "pending" ? "statusPending" : "statusRejected")}</span>
        {person.is_minor && <span className={chipClass}>{t("under18Tag")}</span>}
        {person.is_demo && <DemoBadge />}
      </div>

      {person.status !== "active" ? (
        <div className="flex flex-wrap gap-2">
          <button type="button" className={primaryButton} onClick={() => void setStatus("active")}>
            {t("approve")}
          </button>
          {person.status === "pending" && (
            <button type="button" className={quietButton} onClick={() => void setStatus("rejected")}>
              {t("reject")}
            </button>
          )}
        </div>
      ) : (
        <>
          <CheckField
            label={t("youthFlag")}
            checked={person.is_youth}
            onChange={(value) => void act(() => supabase.from("profiles").update({ is_youth: value }).eq("id", person.id))}
          />
          {person.is_minor &&
            (person.guardian_consent_at ? (
              <p className="text-sm text-muted-foreground">{t("guardianConsentOn", { date: formatDate(lang, person.guardian_consent_at) })}</p>
            ) : (
              <div className="space-y-2">
                <p className="text-sm text-destructive">{t("consentNeeded")}</p>
                <button
                  type="button"
                  className={quietButton}
                  onClick={() =>
                    void act(() => supabase.from("profiles").update({ guardian_consent_at: new Date().toISOString() }).eq("id", person.id))
                  }
                >
                  {t("recordConsent")}
                </button>
              </div>
            ))}

          {person.assignments.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t("noAssignmentsYet")}</p>
          ) : (
            <ul className="divide-y">
              {person.assignments.map((item) => (
                <li key={item.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 py-1.5">
                  <span className="min-w-0">
                    <span className="block truncate font-semibold">
                      {experiences.find((option) => option.value === item.experience_id)?.label ?? "—"}
                    </span>
                    {item.supervisor_name && (
                      <span className="block truncate text-sm text-muted-foreground">{t("supervisorIs", { name: item.supervisor_name })}</span>
                    )}
                  </span>
                  <button
                    type="button"
                    aria-label={t("removeAssignment")}
                    className={`${quietButton} size-11 px-0 text-destructive`}
                    onClick={() => void act(() => supabase.from("staff_assignments").delete().eq("id", item.id))}
                  >
                    <Trash2 className="size-5" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          )}

          <div className="space-y-2 rounded-2xl border bg-background p-3">
            <SelectField label={t("assignTo")} value={experienceId} onChange={setExperienceId} options={experiences} />
            <TextField label={t("supervisorName")} value={supervisor} onChange={setSupervisor} maxLength={80} />
            <button
              type="button"
              disabled={!experienceId || (person.is_minor && (needsConsent || !supervisor.trim()))}
              className={quietButton}
              onClick={() =>
                void act(() =>
                  supabase.from("staff_assignments").upsert(
                    { staff_id: person.id, experience_id: experienceId, supervisor_name: supervisor.trim() || null, active: true },
                    { onConflict: "staff_id,experience_id" },
                  ),
                ).then((ok) => {
                  if (ok) setExperienceId("");
                })
              }
            >
              {t("assign")}
            </button>
          </div>

          {person.approvedAt ? (
            <p className="text-sm font-semibold text-success">{t("recordApprovedOn", { date: formatDate(lang, person.approvedAt) })}</p>
          ) : (
            <button
              type="button"
              className={quietButton}
              onClick={() =>
                void act(() =>
                  supabase.from("ambassador_records").insert({ staff_id: person.id, approved_by: adminId, approved_at: new Date().toISOString() }),
                )
              }
            >
              {t("approveRecord")}
            </button>
          )}
        </>
      )}
    </li>
  );
}
