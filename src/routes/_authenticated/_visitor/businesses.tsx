import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowUpRight, Building2, MapPin, Navigation, Search, Sparkles } from "lucide-react";

import { cardClass, inputClass } from "@/components/beyond/Fields";
import { RouteError } from "@/components/beyond/RouteStates";
import { businessDirectoryQueryOptions } from "@/lib/visitor";
import { CATEGORIES } from "@/lib/feedback";
import { useI18n } from "@/lib/i18n/I18nProvider";
import { localized } from "@/lib/passport";
import { directionsUrl } from "@/lib/maps";

export const Route = createFileRoute("/_authenticated/_visitor/businesses")({
  head: () => ({
    meta: [
      { title: "Businesses — BEYOND" },
      { name: "description", content: "Verified local businesses, products, services and menus across Al Dhafra." },
      { property: "og:title", content: "Businesses — BEYOND" },
      { property: "og:description", content: "Verified local businesses, products, services and menus across Al Dhafra." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(businessDirectoryQueryOptions()),
  component: BusinessesPage,
  errorComponent: RouteError,
});

function distanceKm(a: { latitude: number; longitude: number }, b: { latitude: number; longitude: number }) {
  const rad = (value: number) => (value * Math.PI) / 180;
  const dLat = rad(b.latitude - a.latitude);
  const dLon = rad(b.longitude - a.longitude);
  const value = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.latitude)) * Math.cos(rad(b.latitude)) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(value), Math.sqrt(1 - value));
}



function BusinessesPage() {
  const { lang, t } = useI18n();
  const { data: directory = [], isLoading, isError } = useQuery(businessDirectoryQueryOptions());
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [nearby, setNearby] = useState<{ latitude: number; longitude: number } | null>(null);
  const [locationMessage, setLocationMessage] = useState("");

  const categories = useMemo(() => [...new Set(directory.map((business) => business.category).filter((value): value is string => Boolean(value)))], [directory]);
  const filtered = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    return directory
      .filter((business) => category === "all" || business.category === category)
      .filter((business) => !query || business.search_text.includes(query))
      .map((business) => ({ ...business, distance: nearby && business.latitude != null && business.longitude != null ? distanceKm(nearby, { latitude: business.latitude, longitude: business.longitude }) : null }))
      .sort((a, b) => (a.distance != null && b.distance != null ? a.distance - b.distance : a.distance != null ? -1 : b.distance != null ? 1 : (a.name_en ?? "").localeCompare(b.name_en ?? "")));
  }, [directory, search, category, nearby]);

  function requestLocation() {
    setLocationMessage("");
    if (!navigator.geolocation) {
      setLocationMessage(t("locationUnavailable"));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) => setNearby({ latitude: position.coords.latitude, longitude: position.coords.longitude }),
      () => setLocationMessage(t("locationDenied")),
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 120000 },
    );
  }

  return (
    <div className="space-y-7">
      <header className="relative overflow-hidden rounded-3xl bg-secondary px-6 py-7 text-secondary-foreground shadow-soft">
        <div className="absolute -end-10 -top-12 size-48 rounded-full border border-gold/30" aria-hidden="true" />
        <p className="eyebrow text-gold">{t("businessDirectoryKicker")}</p>
        <h1 className="mt-3 max-w-sm text-3xl font-extrabold leading-tight">{t("businessDirectoryTitle")}</h1>
        <p className="mt-3 max-w-sm text-sm leading-relaxed text-secondary-foreground/80">{t("businessDirectoryIntro")}</p>
        <Link to="/guide" className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-full bg-background px-4 font-bold text-secondary">
          <Sparkles className="size-4" />{t("askGuide")}
        </Link>
      </header>

      <section className="space-y-3" aria-label={t("searchBusinessesPlaceholder")}>
        <label className="relative block">
          <Search className="pointer-events-none absolute start-4 top-1/2 size-5 -translate-y-1/2 text-muted-foreground" />
          <input className={`${inputClass} ps-11`} value={search} onChange={(event) => setSearch(event.target.value)} placeholder={t("searchBusinessesPlaceholder")} />
        </label>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => setCategory("all")} className={`min-h-10 rounded-full border px-4 text-sm font-semibold ${category === "all" ? "border-secondary bg-secondary text-secondary-foreground" : "bg-card"}`}>{t("allCategories")}</button>
          {categories.map((item) => {
            const label = CATEGORIES.find((entry) => entry.id === item);
            return <button type="button" key={item} onClick={() => setCategory(item)} className={`min-h-10 rounded-full border px-4 text-sm font-semibold ${category === item ? "border-secondary bg-secondary text-secondary-foreground" : "bg-card"}`}>{label ? t(label.label) : item}</button>;
          })}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" onClick={requestLocation} className="inline-flex min-h-11 items-center gap-2 rounded-full border px-4 text-sm font-bold"><Navigation className="size-4" />{nearby ? t("locationEnabled") : t("findNearby")}</button>
          {nearby && <button type="button" onClick={() => setNearby(null)} className="text-sm text-muted-foreground underline">{t("clearLocation")}</button>}
          {locationMessage && <p role="status" className="text-sm text-muted-foreground">{locationMessage}</p>}
        </div>
      </section>

      {isError ? <p className={cardClass}>{t("businessLoadError")}</p> : null}
      {isLoading ? <p className="py-10 text-center text-muted-foreground">{t("loading")}</p> : null}
      {!isLoading && !isError && filtered.length === 0 && <div className={`${cardClass} py-10 text-center`}><Building2 className="mx-auto size-8 text-muted-foreground" /><h2 className="mt-3 font-bold text-secondary">{t("noBusinessesTitle")}</h2><p className="mt-1 text-sm text-muted-foreground">{t("noBusinessesBody")}</p></div>}

      <ul className="grid gap-5 sm:grid-cols-2">
        {filtered.map((business) => {
          const name = localized(lang, business.name_en, business.name_ar).text || (t("localBusinessFallback"));
          const description = localized(lang, business.description_en, business.description_ar).text;
          const categoryLabel = CATEGORIES.find((entry) => entry.id === business.category);
          return <li key={business.id} className="min-w-0 overflow-hidden rounded-3xl border bg-card shadow-soft">
            <Link to="/businesses/$businessId" params={{ businessId: business.id ?? "" }} className="block focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring">
              <div className="relative h-44 overflow-hidden bg-sand">
                {business.cover_url ? <img src={business.cover_url} alt="" className="size-full object-cover" loading="lazy" /> : <div className="flex size-full flex-col justify-between bg-[radial-gradient(circle_at_80%_20%,rgba(196,154,89,.35),transparent_35%),linear-gradient(135deg,#263d35,#682f38)] p-5 text-white"><span className="eyebrow text-white/70">BEYOND · AL DHAFRA</span><Building2 className="size-10 self-end text-[#e8dcc7]" /></div>}
                <span className="absolute start-3 top-3 rounded-full bg-background/90 px-3 py-1 text-xs font-bold text-secondary">{categoryLabel ? t(categoryLabel.label) : business.category ?? (t("localFallback"))}</span>
                {business.is_youth_led && <span className="absolute end-3 top-3 rounded-full bg-gold px-3 py-1 text-xs font-extrabold text-gold-foreground">{t("youthLedBadge")}</span>}
              </div>
              <div className="space-y-2 p-4">
                <h2 className="text-xl font-extrabold text-secondary">{name}</h2>
                <p className="line-clamp-2 min-h-10 text-sm leading-relaxed text-muted-foreground">{description || t("businessCardFallback")}</p>
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-sm text-muted-foreground">
                  <span className="inline-flex items-center gap-1"><MapPin className="size-4" />{business.area || (t("alDhafra"))}</span>
                  {business.distance != null && <bdi dir="ltr" className="font-semibold">{business.distance < 1 ? `${Math.round(business.distance * 1000)} m` : `${business.distance.toFixed(1)} km`}</bdi>}
                  <span className="inline-flex items-center gap-1 font-bold text-primary">{t("viewBusiness")}<ArrowUpRight className="size-4" /></span>
                </div>
              </div>
            </Link>
            <div className="border-t px-4 py-3"><a href={directionsUrl(business)} target="_blank" rel="noreferrer" className="inline-flex min-h-10 items-center gap-2 text-sm font-bold text-secondary"><Navigation className="size-4" />{t("directions")}</a></div>
          </li>;
        })}
      </ul>
      <p className="text-center text-xs text-muted-foreground">{t("verifiedBusinessNotice")}</p>
    </div>
  );
}
