import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Clock3, Mail, MapPin, Navigation, Phone, Store } from "lucide-react";

import { cardClass } from "@/components/beyond/Fields";
import { RouteError } from "@/components/beyond/RouteStates";
import { businessOfferingsQueryOptions, businessDirectoryQueryOptions } from "@/lib/visitor";
import { CATEGORIES } from "@/lib/feedback";
import { useI18n } from "@/lib/i18n/I18nProvider";
import { localized } from "@/lib/passport";
import { directionsUrl } from "@/lib/maps";

export const Route = createFileRoute("/_authenticated/_visitor/businesses/$businessId")({
  head: () => ({
    meta: [
      { title: "Business — BEYOND" },
      { name: "description", content: "Explore a verified Al Dhafra business, its offerings and directions." },
      { property: "og:title", content: "Business — BEYOND" },
      { property: "og:description", content: "Explore a verified Al Dhafra business, its offerings and directions." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: async ({ context, params }) => {
    await context.queryClient.ensureQueryData(businessDirectoryQueryOptions());
    await context.queryClient.ensureQueryData(businessOfferingsQueryOptions(params.businessId));
  },
  component: BusinessDetailPage,
  errorComponent: RouteError,
});

function BusinessDetailPage() {
  const { lang, t } = useI18n();
  const { businessId } = Route.useParams();
  const { data: businesses = [] } = useSuspenseQuery(businessDirectoryQueryOptions());
  const { data: offerings = [], isLoading } = useQuery(businessOfferingsQueryOptions(businessId));
  const business = businesses.find((item) => item.id === businessId);
  if (!business) return <div className={`${cardClass} space-y-3`}><h1 className="text-xl font-extrabold text-secondary">{t("businessUnavailableTitle")}</h1><p className="text-sm text-muted-foreground">{t("businessUnavailableBody")}</p><Link to="/businesses" className="font-bold text-primary">{t("backToBusinesses")}</Link></div>;
  const name = localized(lang, business.name_en, business.name_ar).text;
  const description = localized(lang, business.description_en, business.description_ar).text;
  const category = CATEGORIES.find((item) => item.id === business.category);
  const directions = directionsUrl(business);
  const typeName = (type: string) => type === "menu_item" ? (t("menuItem")) : type === "service" ? (t("service")) : (t("product"));

  return <article className="space-y-6">
    <Link to="/businesses" className="inline-flex min-h-10 items-center gap-2 text-sm font-bold text-muted-foreground"><ArrowLeft className="size-4 rtl:rotate-180" />{t("allBusinesses")}</Link>
    <header className="overflow-hidden rounded-3xl border bg-card shadow-soft">
      <div className="relative h-64 bg-sand">
        {business.cover_url ? <img src={business.cover_url} alt={name} className="size-full object-cover" /> : <div className="flex size-full flex-col justify-between bg-[radial-gradient(circle_at_80%_20%,rgba(196,154,89,.35),transparent_35%),linear-gradient(135deg,#263d35,#682f38)] p-6 text-white"><span className="eyebrow text-white/75">BEYOND · AL DHAFRA</span><Store className="size-14 self-end text-[#e8dcc7]" /></div>}
      </div>
      {(business.photo_urls?.length ?? 0) > 1 && <div className="grid grid-cols-3 gap-2 px-4 pt-4">{business.photo_urls.slice(1).map((photo, index) => <img key={`${business.id}-photo-${index}`} src={photo} alt={`${name} ${index + 2}`} loading="lazy" className="h-24 w-full rounded-xl object-cover" />)}</div>}
      <div className="space-y-4 p-5">
        <div className="flex flex-wrap gap-2"><span className="rounded-full bg-sand px-3 py-1 text-xs font-bold text-secondary">{category ? t(category.label) : business.category}</span>{business.is_youth_led && <span className="rounded-full bg-gold px-3 py-1 text-xs font-extrabold text-gold-foreground">{t("youthLedBadge")}</span>}</div>
        <h1 className="text-3xl font-extrabold leading-tight text-secondary">{name}</h1>
        {description && <p className="leading-relaxed text-muted-foreground">{description}</p>}
        <div className="flex flex-wrap gap-3 border-t pt-4">
          <a href={directions} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center gap-2 rounded-full bg-primary px-5 font-bold text-primary-foreground"><Navigation className="size-4" />{t("directions")}</a>
          {business.contact_phone && <a href={`tel:${business.contact_phone}`} className="inline-flex min-h-11 items-center gap-2 rounded-full border px-4 font-semibold"><Phone className="size-4" />{t("contactCall")}</a>}
          {business.contact_email && <a href={`mailto:${business.contact_email}`} className="inline-flex min-h-11 items-center gap-2 rounded-full border px-4 font-semibold"><Mail className="size-4" />{t("contactEmailAction")}</a>}
        </div>
        <p className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground"><MapPin className="size-4" />{business.area || (t("alDhafra"))}</p>
      </div>
    </header>

    <section className="space-y-4" aria-labelledby="offerings-title">
      <div><p className="eyebrow text-primary">{t("storefrontKicker")}</p><h2 id="offerings-title" className="mt-1 text-2xl font-extrabold text-secondary">{t("storefrontTitle")}</h2><p className="mt-1 text-sm text-muted-foreground">{t("storefrontIntro")}</p></div>
      {isLoading ? <p className="text-sm text-muted-foreground">{t("loading")}</p> : offerings.length === 0 ? <div className={`${cardClass} text-sm text-muted-foreground`}>{t("noOfferings")}</div> : <div className="grid gap-3 sm:grid-cols-2">
        {offerings.map((item) => <div key={item.id} className={`${cardClass} space-y-2`}>
          <div className="flex items-start justify-between gap-3"><div className="min-w-0"><span className="eyebrow text-primary">{typeName(item.offering_type)}</span><h3 className="mt-1 font-extrabold text-secondary">{localized(lang, item.title_en, item.title_ar).text}</h3></div><span className="shrink-0 text-sm font-bold text-primary">{localized(lang, item.price_label_en, item.price_label_ar).text}</span></div>
          {localized(lang, item.description_en, item.description_ar).text && <p className="text-sm leading-relaxed text-muted-foreground">{localized(lang, item.description_en, item.description_ar).text}</p>}
        </div>)}
      </div>}
    </section>
    <div className="rounded-2xl border border-gold/40 bg-sand/40 p-4 text-sm text-muted-foreground"><Clock3 className="mb-2 size-5 text-primary" />{t("youthContactCaveat")}</div>
  </article>;
}
