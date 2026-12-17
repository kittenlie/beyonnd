import { useMutation, useQuery, useSuspenseQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowUpRight, BriefcaseBusiness, CalendarDays, Handshake, MapPin, Users } from "lucide-react";
import { useState } from "react";

import { cardClass, TextArea, primaryButton, quietButton } from "@/components/beyond/Fields";
import { RouteError } from "@/components/beyond/RouteStates";
import { supabase } from "@/integrations/supabase/client";
import { profileQueryOptions } from "@/lib/account";
import { businessDirectoryQueryOptions, youthOpportunitiesQueryOptions } from "@/lib/visitor";
import { useI18n } from "@/lib/i18n/I18nProvider";
import { localized } from "@/lib/passport";

export const Route = createFileRoute("/_authenticated/_visitor/community")({
  head: () => ({
    meta: [
      { title: "Community — BEYOND" },
      { name: "description", content: "Youth-led businesses and supervised community opportunities in Al Dhafra." },
      { property: "og:title", content: "Community — BEYOND" },
      { property: "og:description", content: "Youth-led businesses and supervised community opportunities in Al Dhafra." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: async ({ context }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(businessDirectoryQueryOptions()),
      context.queryClient.ensureQueryData(youthOpportunitiesQueryOptions()),
      context.queryClient.ensureQueryData(profileQueryOptions(context.user.id)),
    ]);
  },
  component: CommunityPage,
  errorComponent: RouteError,
});

function CommunityPage() {
  const { t, lang } = useI18n();
  const { user } = Route.useRouteContext();
  const client = useQueryClient();
  const { data: businesses = [] } = useSuspenseQuery(businessDirectoryQueryOptions());
  const { data: opportunities = [] } = useSuspenseQuery(youthOpportunitiesQueryOptions());
  const { data: profile } = useSuspenseQuery(profileQueryOptions(user.id));
  const { data: applications = [] } = useQuery({ queryKey: ["youth-applications", user.id], queryFn: async () => { const { data, error } = await supabase.from("youth_applications").select("id, opportunity_id, status").eq("applicant_id", user.id); if (error) throw error; return data; } });
  const youthBusinesses = businesses.filter((business) => business.is_youth_led);
  const opportunityCategoryLabel = (category: string) => {
    const labels: Record<string, string> = {
      tour_guide: t("roleTourGuide"),
      storyteller: t("roleStoryteller"),
      experience_host: t("roleHost"),
      visitor_support: t("roleVisitorSupport"),
      language_support: t("roleLanguageSupport"),
      creative: t("roleCreative"),
      event_support: t("roleEventSupport"),
      community: t("roleOther"),
    };
    return labels[category] ?? t("roleOther");
  };
  const [applying, setApplying] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [message, setMessage] = useState("");

  const apply = useMutation({
    mutationFn: async (opportunityId: string) => {
      const { error } = await supabase.from("youth_applications").insert({ opportunity_id: opportunityId, applicant_id: user.id, note: note.trim() || null });
      if (error) throw error;
    },
    onSuccess: async () => { setMessage(t("opportunityInterestSubmitted")); setApplying(null); setNote(""); await client.invalidateQueries({ queryKey: ["youth-applications", user.id] }); },
    onError: () => setMessage(t("opportunityInterestFailed")),
  });

  return <div className="space-y-8">
    <header className="relative overflow-hidden rounded-3xl bg-secondary px-6 py-7 text-secondary-foreground">
      <div className="absolute -end-8 -top-10 size-44 rounded-full border border-gold/30" aria-hidden="true" />
      <p className="eyebrow text-gold">{t("communityKicker")}</p>
      <h1 className="mt-3 max-w-sm text-3xl font-extrabold leading-tight">{t("communityTitle")}</h1>
      <p className="mt-3 max-w-sm text-sm leading-relaxed text-secondary-foreground/80">{t("communityIntro")}</p>
    </header>

    <section className="space-y-4" aria-labelledby="youth-businesses-title">
      <div className="flex items-end justify-between gap-3"><div><p className="eyebrow text-primary">{t("youthBusinessesKicker")}</p><h2 id="youth-businesses-title" className="mt-1 text-2xl font-extrabold text-secondary">{t("youthBusinessesTitle")}</h2></div><span className="text-sm text-muted-foreground">{youthBusinesses.length}</span></div>
      {youthBusinesses.length === 0 ? <div className={`${cardClass} text-sm text-muted-foreground`}>{`${t("noYouthBusinessesTitle")}. ${t("noYouthBusinessesBody")}`}</div> : <div className="grid gap-3 sm:grid-cols-2">{youthBusinesses.map((business) => <Link key={business.id} to="/businesses/$businessId" params={{ businessId: business.id ?? "" }} className={`${cardClass} block overflow-hidden p-0`}><div className="h-32 bg-sand">{business.cover_url ? <img src={business.cover_url} alt="" className="size-full object-cover" /> : <div className="flex size-full items-center justify-center bg-[linear-gradient(135deg,#263d35,#c49a59)]"><BriefcaseBusiness className="size-10 text-white" /></div>}</div><div className="space-y-2 p-4"><span className="rounded-full bg-gold px-3 py-1 text-xs font-extrabold text-gold-foreground">{t("verifiedYouthBusiness")}</span><h3 className="text-lg font-extrabold text-secondary">{localized(lang, business.name_en, business.name_ar).text}</h3><p className="text-sm text-muted-foreground">{localized(lang, business.description_en, business.description_ar).text}</p><span className="inline-flex items-center gap-1 text-sm font-bold text-primary">{t("exploreVenture")}<ArrowUpRight className="size-4" /></span></div></Link>)}</div>}
    </section>

    <section className="space-y-4" aria-labelledby="opportunities-title">
      <div><p className="eyebrow text-primary">{t("localParticipation")}</p><h2 id="opportunities-title" className="mt-1 text-2xl font-extrabold text-secondary">{t("youthOpportunitiesTitle")}</h2><p className="mt-1 text-sm text-muted-foreground">{t("youthOpportunitiesIntro")}</p></div>
      {opportunities.length === 0 ? <div className={`${cardClass} py-8 text-center`}><Users className="mx-auto size-8 text-muted-foreground" /><p className="mt-3 font-bold text-secondary">{t("noOpportunitiesTitle")}</p><p className="mt-1 text-sm text-muted-foreground">{t("noOpportunitiesBody")}</p></div> : <div className="space-y-3">{opportunities.map((opportunity) => {
        const submitted = applications.some((item) => item.opportunity_id === opportunity.id && item.status !== "withdrawn");
        return <article key={opportunity.id} className={`${cardClass} space-y-3`}>
          <div className="flex items-start justify-between gap-3"><div className="min-w-0"><span className="eyebrow text-primary">{opportunityCategoryLabel(opportunity.category)}</span><h3 className="mt-1 text-lg font-extrabold text-secondary">{localized(lang, opportunity.title_en, opportunity.title_ar).text}</h3></div></div>
          <p className="text-sm leading-relaxed text-muted-foreground">{localized(lang, opportunity.description_en, opportunity.description_ar).text}</p>
          <div className="flex flex-wrap gap-x-4 gap-y-2 text-xs text-muted-foreground">{opportunity.area && <span className="inline-flex items-center gap-1"><MapPin className="size-3.5" />{opportunity.area}</span>}{opportunity.start_date && <span className="inline-flex items-center gap-1"><CalendarDays className="size-3.5" />{opportunity.start_date}{opportunity.end_date ? ` – ${opportunity.end_date}` : ""}</span>}</div>
          {localized(lang, opportunity.eligibility_en, opportunity.eligibility_ar).text && <p className="text-sm"><b>{t("eligibilityLabel") + ": "}</b>{localized(lang, opportunity.eligibility_en, opportunity.eligibility_ar).text}</p>}
          {localized(lang, opportunity.skills_en, opportunity.skills_ar).text && <p className="text-sm"><b>{t("skillsLabel") + ": "}</b>{localized(lang, opportunity.skills_en, opportunity.skills_ar).text}</p>}
          {opportunity.supervisor_label && <p className="text-xs text-muted-foreground">{t("supervisionLabel") + ": "}{opportunity.supervisor_label}</p>}
          {submitted ? <p className="text-sm font-semibold text-success">{t("opportunityInterestAlreadySubmitted")}</p> : applying === opportunity.id ? <div className="space-y-3 border-t pt-3"><TextArea label={t("whyInterested")} value={note} onChange={setNote} maxLength={600} /><p className="text-xs leading-relaxed text-muted-foreground">{profile?.is_minor ? (t("guardianConsentForInterest")) : (t("supervisedParticipation"))}</p><div className="flex gap-2"><button type="button" disabled={apply.isPending || (profile?.is_minor === true && !profile.guardian_consent_at)} onClick={() => apply.mutate(opportunity.id)} className={primaryButton}>{apply.isPending ? t("working") : (t("submitInterest"))}</button><button type="button" onClick={() => setApplying(null)} className={quietButton}>{t("cancel")}</button></div></div> : <button type="button" onClick={() => { setApplying(opportunity.id); setMessage(""); }} className={primaryButton}><Handshake className="size-4" />{t("expressInterest")}</button>}
        </article>;
      })}</div>}
      {message && <p role="status" className="text-sm text-muted-foreground">{message}</p>}
    </section>
    <p className="text-xs leading-relaxed text-muted-foreground">{t("communitySafetyNote")}</p>
    <p className="text-xs text-muted-foreground">{t("storiesNote")}</p>
  </div>;
}
