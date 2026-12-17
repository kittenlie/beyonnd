import { useMutation, useQuery, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";

import { CheckField, FormNote, SelectField, TextArea, TextField, cardClass, primaryButton, quietButton } from "@/components/beyond/Fields";
import { NeedsVerification } from "@/components/beyond/NeedsVerification";
import { RouteError } from "@/components/beyond/RouteStates";
import { supabase } from "@/integrations/supabase/client";
import { myBusinessQueryOptions } from "@/lib/business";
import { businessOfferingsQueryOptions } from "@/lib/visitor";
import { useI18n } from "@/lib/i18n/I18nProvider";
import { localized } from "@/lib/passport";

export const Route = createFileRoute("/_authenticated/business/offerings")({
  head: () => ({
    meta: [
      { title: "Products and services — BEYOND" },
      { name: "description", content: "Manage your BEYOND business products, services and menu items." },
      { property: "og:title", content: "Products and services — BEYOND" },
      { property: "og:description", content: "Manage your BEYOND business products, services and menu items." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(myBusinessQueryOptions(context.user.id)),
  component: OfferingsPage,
  errorComponent: RouteError,
});

type OfferingType = "product" | "service" | "menu_item";
type Draft = { offering_type: OfferingType; title_en: string; title_ar: string; description_en: string; description_ar: string; price_label_en: string; price_label_ar: string; is_available: boolean; is_published: boolean };
const empty: Draft = { offering_type: "product", title_en: "", title_ar: "", description_en: "", description_ar: "", price_label_en: "", price_label_ar: "", is_available: true, is_published: true };

function OfferingsPage() {
  const { t, lang } = useI18n();
  const { user } = Route.useRouteContext();
  const client = useQueryClient();
  const { data: business } = useSuspenseQuery(myBusinessQueryOptions(user.id));
  const { data: rows = [], isLoading, isError } = useQuery({ ...businessOfferingsQueryOptions(business?.id ?? "", true), enabled: Boolean(business?.id) });
  const [draft, setDraft] = useState<Draft>(empty);
  const [editing, setEditing] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState<"saved" | "failed" | null>(null);
  const set = (key: keyof Draft) => (value: string | boolean) => setDraft((current) => ({ ...current, [key]: value } as Draft));
  const refresh = async () => { await client.invalidateQueries({ queryKey: ["business-offerings", business?.id] }); await client.invalidateQueries({ queryKey: ["business-directory"] }); };
  const save = useMutation({
    mutationFn: async () => {
      if (!business?.id) throw new Error("Business profile is required");
      const row = { ...draft, title_en: draft.title_en.trim(), title_ar: draft.title_ar.trim() || null, description_en: draft.description_en.trim() || null, description_ar: draft.description_ar.trim() || null, price_label_en: draft.price_label_en.trim() || null, price_label_ar: draft.price_label_ar.trim() || null };
      if (!row.title_en) throw new Error("An English title is required");
      const result = editing ? await supabase.from("business_offerings").update(row).eq("id", editing).eq("business_id", business.id) : await supabase.from("business_offerings").insert({ ...row, business_id: business.id, display_order: rows.length });
      if (result.error) throw result.error;
    },
    onSuccess: async () => { await refresh(); setNote("saved"); setOpen(false); setEditing(null); setDraft(empty); },
    onError: () => setNote("failed"),
  });
  const remove = useMutation({ mutationFn: async (id: string) => { const { error } = await supabase.from("business_offerings").delete().eq("id", id); if (error) throw error; }, onSuccess: refresh });
  function edit(row: (typeof rows)[number]) { setEditing(row.id); setDraft({ offering_type: row.offering_type as OfferingType, title_en: row.title_en, title_ar: row.title_ar ?? "", description_en: row.description_en ?? "", description_ar: row.description_ar ?? "", price_label_en: row.price_label_en ?? "", price_label_ar: row.price_label_ar ?? "", is_available: row.is_available, is_published: row.is_published }); setOpen(true); setNote(null); }
  function submit(event: FormEvent) { event.preventDefault(); setNote(null); save.mutate(); }

  if (!business) return <div className={cardClass}><h1 className="text-xl font-extrabold text-secondary">{t("businessSetupTitle")}</h1><p className="mt-2 text-sm text-muted-foreground">{t("businessSetupBody")}</p></div>;
  if (business.status !== "verified") return <div className="space-y-5"><h1 className="text-2xl font-extrabold text-secondary">{t("navOfferings")}</h1><NeedsVerification /></div>;

  return <div className="space-y-6">
    <header className="flex flex-wrap items-end justify-between gap-3"><div><p className="eyebrow text-primary">{t("storefrontKicker")}</p><h1 className="mt-1 text-2xl font-extrabold text-secondary">{t("navOfferings")}</h1><p className="mt-1 text-sm text-muted-foreground">{t("offeringsManageIntro")}</p></div><button type="button" onClick={() => { setEditing(null); setDraft(empty); setOpen((value) => !value); setNote(null); }} className={primaryButton}><Plus className="size-4" />{t("offeringsAdd")}</button></header>
    {open && <form onSubmit={submit} className={`${cardClass} space-y-4`}>
      <h2 className="font-extrabold text-secondary">{editing ? (t("offeringsEdit")) : (t("offeringsNew"))}</h2>
      <SelectField label={t("offeringsType")} value={draft.offering_type} onChange={(value) => set("offering_type")(value)} options={[{ value: "product", label: t("offeringsProduct") }, { value: "menu_item", label: t("offeringsMenu") }, { value: "service", label: t("offeringsService") }]} />
      <div className="grid gap-3 sm:grid-cols-2"><TextField label={t("offeringsNameEn")} value={draft.title_en} onChange={set("title_en")} maxLength={100} dir="ltr" /><TextField label={t("offeringsNameAr")} value={draft.title_ar} onChange={set("title_ar")} maxLength={100} dir="rtl" /><TextArea label={t("offeringsDescriptionEn")} value={draft.description_en} onChange={set("description_en")} maxLength={500} dir="ltr" /><TextArea label={t("offeringsDescriptionAr")} value={draft.description_ar} onChange={set("description_ar")} maxLength={500} dir="rtl" /><TextField label={t("offeringsPriceEn")} value={draft.price_label_en} onChange={set("price_label_en")} maxLength={60} dir="ltr" hint={t("offeringsPriceHint")} /><TextField label={t("offeringsPriceAr")} value={draft.price_label_ar} onChange={set("price_label_ar")} maxLength={60} dir="rtl" /></div>
      <CheckField label={t("offeringsAvailable")} checked={draft.is_available} onChange={set("is_available")} /><CheckField label={t("offeringsPublish")} checked={draft.is_published} onChange={set("is_published")} />
      <div className="flex flex-wrap gap-2"><button type="submit" disabled={save.isPending} className={primaryButton}>{save.isPending ? t("working") : t("save")}</button><button type="button" onClick={() => setOpen(false)} className={quietButton}>{t("cancel")}</button><FormNote state={note} /></div>
    </form>}
    {note === "failed" && <p role="alert" className="text-sm text-destructive">{t("offeringsFailed")}</p>}
    {isError && <p className={cardClass}>{t("loadError")}</p>}
    {isLoading ? <p>{t("loading")}</p> : rows.length === 0 ? <div className={`${cardClass} py-10 text-center`}><StorePlaceholder /><h2 className="mt-3 font-bold text-secondary">{t("offeringsEmptyTitle")}</h2><p className="mt-1 text-sm text-muted-foreground">{t("offeringsEmptyBody")}</p></div> : <ul className="space-y-3">{rows.map((row) => <li key={row.id} className={`${cardClass} flex items-start justify-between gap-3`}><div className="min-w-0"><p className="eyebrow text-primary">{row.offering_type === "menu_item" ? t("offeringsMenu") : row.offering_type === "service" ? t("offeringsService") : t("offeringsProduct")} · {row.is_published ? t("offeringsPublished") : t("offeringsHidden")}</p><h3 className="mt-1 font-extrabold text-secondary">{localized(lang, row.title_en, row.title_ar).text}</h3>{localized(lang, row.description_en, row.description_ar).text && <p className="mt-1 text-sm text-muted-foreground">{localized(lang, row.description_en, row.description_ar).text}</p>}<p className="mt-2 text-sm font-bold text-primary">{localized(lang, row.price_label_en, row.price_label_ar).text}</p></div><div className="flex shrink-0 gap-1"><button type="button" onClick={() => edit(row)} aria-label={t("edit")} className={`${quietButton} size-10 px-0`}><Pencil className="size-4" /></button><button type="button" onClick={() => { if (confirm(t("offeringsDeleteConfirm"))) remove.mutate(row.id); }} aria-label={t("deleteEntry")} className={`${quietButton} size-10 px-0 text-destructive`}><Trash2 className="size-4" /></button></div></li>)}</ul>}
  </div>;
}

function StorePlaceholder() { return <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-sand text-secondary"><Plus className="size-6" /></div>; }
