import { useMutation, useQuery, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { CalendarDays, Pencil, Plus, Trash2, Users } from "lucide-react";
import { useState, type FormEvent } from "react";

import { SelectField, TextArea, TextField, cardClass, primaryButton, quietButton } from "@/components/beyond/Fields";
import { NeedsVerification } from "@/components/beyond/NeedsVerification";
import { RouteError } from "@/components/beyond/RouteStates";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { myBusinessQueryOptions } from "@/lib/business";
import { youthOpportunitiesQueryOptions } from "@/lib/visitor";
import { useI18n } from "@/lib/i18n/I18nProvider";
import { localized } from "@/lib/passport";

export const Route = createFileRoute("/_authenticated/business/opportunities")({
  head: () => ({
    meta: [
      { title: "Youth opportunities — BEYOND" },
      { name: "description", content: "Publish supervised youth opportunities for your BEYOND business." },
      { property: "og:title", content: "Youth opportunities — BEYOND" },
      { property: "og:description", content: "Publish supervised youth opportunities for your BEYOND business." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(myBusinessQueryOptions(context.user.id)),
  component: BusinessOpportunitiesPage,
  errorComponent: RouteError,
});

type OpportunityRow = Database["public"]["Tables"]["youth_opportunities"]["Row"];
type OpportunityStatus = "draft" | "open";
type OpportunityDraft = {
  title_en: string;
  title_ar: string;
  description_en: string;
  description_ar: string;
  category: string;
  area: string;
  start_date: string;
  end_date: string;
  eligibility_en: string;
  eligibility_ar: string;
  skills_en: string;
  skills_ar: string;
  supervisor_label: string;
  status: OpportunityStatus;
};
const EMPTY: OpportunityDraft = {
  title_en: "", title_ar: "", description_en: "", description_ar: "", category: "tour_guide", area: "",
  start_date: "", end_date: "", eligibility_en: "", eligibility_ar: "", skills_en: "", skills_ar: "",
  supervisor_label: "", status: "draft",
};

function BusinessOpportunitiesPage() {
  const { t, lang } = useI18n();
  const { user } = Route.useRouteContext();
  const queryClient = useQueryClient();
  const { data: business } = useSuspenseQuery(myBusinessQueryOptions(user.id));
  const list = useQuery({ ...youthOpportunitiesQueryOptions(user.id), enabled: Boolean(business?.id && business.status === "verified") });
  const [draft, setDraft] = useState<OpportunityDraft>(EMPTY);
  const [editing, setEditing] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [problem, setProblem] = useState<"failed" | "dates" | null>(null);
  const set = (key: keyof OpportunityDraft) => (value: string) => setDraft((current) => ({ ...current, [key]: value }));
  const refresh = async () => queryClient.invalidateQueries({ queryKey: ["youth-opportunities", user.id] });

  const save = useMutation({
    mutationFn: async () => {
      if (!business?.id || business.status !== "verified") throw new Error("Verified business required");
      if (draft.start_date && draft.end_date && draft.end_date < draft.start_date) throw new Error("Invalid date range");
      const row = {
        created_by: user.id,
        organizer_business_id: business.id,
        title_en: draft.title_en.trim(),
        title_ar: draft.title_ar.trim() || null,
        description_en: draft.description_en.trim(),
        description_ar: draft.description_ar.trim() || null,
        category: draft.category,
        area: draft.area.trim() || null,
        start_date: draft.start_date || null,
        end_date: draft.end_date || null,
        eligibility_en: draft.eligibility_en.trim() || null,
        eligibility_ar: draft.eligibility_ar.trim() || null,
        skills_en: draft.skills_en.trim() || null,
        skills_ar: draft.skills_ar.trim() || null,
        supervisor_label: draft.supervisor_label.trim() || null,
        status: draft.status,
        is_demo: false,
      };
      if (!row.title_en || !row.description_en) throw new Error("English title and description are required");
      if (row.status === "open" && !row.supervisor_label) throw new Error("A supervisor is required before publishing");
      const result = editing
        ? await supabase.from("youth_opportunities").update(row).eq("id", editing).eq("created_by", user.id)
        : await supabase.from("youth_opportunities").insert(row);
      if (result.error) throw result.error;
    },
    onSuccess: async () => { await refresh(); setOpen(false); setEditing(null); setDraft(EMPTY); setProblem(null); },
    onError: (error) => setProblem(error instanceof Error && error.message === "Invalid date range" ? "dates" : "failed"),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("youth_opportunities").delete().eq("id", id).eq("created_by", user.id);
      if (error) throw error;
    },
    onSuccess: refresh,
  });

  function edit(row: OpportunityRow) {
    setEditing(row.id);
    setDraft({
      title_en: row.title_en, title_ar: row.title_ar ?? "", description_en: row.description_en, description_ar: row.description_ar ?? "",
      category: row.category, area: row.area ?? "", start_date: row.start_date ?? "", end_date: row.end_date ?? "",
      eligibility_en: row.eligibility_en ?? "", eligibility_ar: row.eligibility_ar ?? "", skills_en: row.skills_en ?? "",
      skills_ar: row.skills_ar ?? "", supervisor_label: row.supervisor_label ?? "", status: row.status === "open" ? "open" : "draft",
    });
    setProblem(null); setOpen(true);
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    setProblem(null);
    save.mutate();
  }

  if (!business) return <div className={cardClass}><h1 className="text-xl font-extrabold text-secondary">{t("opportunityManageTitle")}</h1><p className="mt-2 text-sm text-muted-foreground">{t("addBusinessDetails")}</p></div>;
  if (business.status !== "verified") return <div className="space-y-5"><h1 className="text-2xl font-extrabold text-secondary">{t("opportunityManageTitle")}</h1><NeedsVerification /></div>;

  const categoryOptions = [
    { value: "tour_guide", label: t("roleTourGuide") }, { value: "storyteller", label: t("roleStoryteller") },
    { value: "experience_host", label: t("roleHost") }, { value: "visitor_support", label: t("roleVisitorSupport") },
    { value: "language_support", label: t("roleLanguageSupport") }, { value: "creative", label: t("roleCreative") },
    { value: "event_support", label: t("roleEventSupport") }, { value: "community", label: t("roleOther") },
  ];

  return <div className="space-y-6">
    <header className="flex flex-wrap items-end justify-between gap-3">
      <div><p className="eyebrow text-primary">BEYOND · COMMUNITY</p><h1 className="mt-1 text-2xl font-extrabold text-secondary">{t("opportunityManageTitle")}</h1><p className="mt-1 max-w-xl text-sm text-muted-foreground">{t("opportunityManageIntro")}</p></div>
      <button type="button" onClick={() => { setEditing(null); setDraft(EMPTY); setProblem(null); setOpen((value) => !value); }} className={primaryButton}><Plus className="size-4" />{t("opportunityAdd")}</button>
    </header>

    <p className="rounded-2xl border border-gold/40 bg-sand/40 p-4 text-xs leading-relaxed text-muted-foreground">{t("opportunitySafety")}</p>

    {open && <form onSubmit={submit} className={`${cardClass} space-y-4`}>
      <h2 className="font-extrabold text-secondary">{editing ? t("opportunityEdit") : t("opportunityAdd")}</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        <TextField label={t("opportunityTitleEn")} value={draft.title_en} onChange={set("title_en")} maxLength={100} dir="ltr" />
        <TextField label={t("opportunityTitleAr")} value={draft.title_ar} onChange={set("title_ar")} maxLength={100} dir="rtl" />
        <TextArea label={t("opportunityDescriptionEn")} value={draft.description_en} onChange={set("description_en")} maxLength={1200} dir="ltr" />
        <TextArea label={t("opportunityDescriptionAr")} value={draft.description_ar} onChange={set("description_ar")} maxLength={1200} dir="rtl" />
        <SelectField label={t("opportunityCategory")} value={draft.category} onChange={set("category")} options={categoryOptions} />
        <TextField label={t("opportunityArea")} value={draft.area} onChange={set("area")} maxLength={100} />
        <TextField label={t("opportunityStart")} value={draft.start_date} onChange={set("start_date")} type="date" />
        <TextField label={t("opportunityEnd")} value={draft.end_date} onChange={set("end_date")} type="date" />
        <TextArea label={`${t("opportunityEligibility")} · English`} value={draft.eligibility_en} onChange={set("eligibility_en")} maxLength={500} dir="ltr" />
        <TextArea label={`${t("opportunityEligibility")} · العربية`} value={draft.eligibility_ar} onChange={set("eligibility_ar")} maxLength={500} dir="rtl" />
        <TextArea label={`${t("opportunitySkills")} · English`} value={draft.skills_en} onChange={set("skills_en")} maxLength={500} dir="ltr" />
        <TextArea label={`${t("opportunitySkills")} · العربية`} value={draft.skills_ar} onChange={set("skills_ar")} maxLength={500} dir="rtl" />
        <TextField label={t("opportunitySupervisor")} value={draft.supervisor_label} onChange={set("supervisor_label")} maxLength={120} hint={t("opportunitySupervisorHint")} />
      </div>
      <SelectField label={t("opportunityPublish")} value={draft.status} onChange={(value) => setDraft((current) => ({ ...current, status: value as OpportunityStatus }))} options={[{ value: "draft", label: t("opportunityDraft") }, { value: "open", label: t("opportunityPublish") }]} />
      {problem === "dates" && <p role="alert" className="text-sm text-destructive">{t("opportunityDateError")}</p>}
      {problem === "failed" && <p role="alert" className="text-sm text-destructive">{t("opportunitySaveFailed")}</p>}
      <div className="flex flex-wrap gap-2"><button type="submit" disabled={save.isPending} className={primaryButton}>{save.isPending ? t("working") : t("save")}</button><button type="button" onClick={() => setOpen(false)} className={quietButton}>{t("cancel")}</button></div>
    </form>}

    {list.isError && <p className={cardClass}>{t("loadError")}</p>}
    {list.isLoading ? <p className="py-8 text-center text-muted-foreground">{t("loading")}</p> : (list.data ?? []).length === 0 ? <div className={`${cardClass} py-10 text-center`}><Users className="mx-auto size-8 text-muted-foreground"/><p className="mt-3 font-bold text-secondary">{t("opportunityNoItems")}</p></div> : <ul className="space-y-3">{(list.data ?? []).map((row) => <li key={row.id} className={`${cardClass} flex flex-wrap items-start justify-between gap-3`}>
      <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><span className="eyebrow text-primary">{categoryOptions.find((item) => item.value === row.category)?.label ?? row.category}</span><span className="rounded-full border px-2 py-0.5 text-xs font-semibold">{row.status === "open" ? t("opportunityPublished") : t("opportunityDraftStatus")}</span></div><h2 className="mt-1 font-extrabold text-secondary">{localized(lang, row.title_en, row.title_ar).text}</h2><p className="mt-1 text-sm text-muted-foreground">{localized(lang, row.description_en, row.description_ar).text}</p>{(row.start_date || row.end_date) && <p className="mt-2 flex items-center gap-2 text-xs text-muted-foreground"><CalendarDays className="size-3.5"/>{row.start_date ?? "—"}{row.end_date ? ` – ${row.end_date}` : ""}</p>}</div>
      <div className="flex gap-1"><button type="button" onClick={() => edit(row)} aria-label={t("opportunityEdit")} className={`${quietButton} size-10 px-0`}><Pencil className="size-4"/></button><button type="button" onClick={() => { if (confirm(t("opportunityDeleteConfirm"))) remove.mutate(row.id); }} aria-label={t("deleteEntry")} className={`${quietButton} size-10 px-0 text-destructive`}><Trash2 className="size-4"/></button></div>
    </li>)}</ul>}
  </div>;
}
