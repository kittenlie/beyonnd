import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { ExternalLink } from "lucide-react";

import { RouteError } from "@/components/beyond/RouteStates";
import { destinationsQueryOptions } from "@/lib/business";
import { useI18n } from "@/lib/i18n/I18nProvider";
import { formatDate, localized } from "@/lib/passport";
import { PLACE_SOURCES } from "@/lib/sources";

export const Route = createFileRoute("/_authenticated/admin/content")({
  head: () => ({
    meta: [
      { title: "Research sources — BEYOND" },
      { name: "description", content: "The research sources behind each BEYOND place article." },
      { property: "og:title", content: "Research sources — BEYOND" },
      { property: "og:description", content: "The research sources behind each BEYOND place article." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(destinationsQueryOptions()),
  component: Page,
  errorComponent: RouteError,
});

function Page() {
  const { t, lang } = useI18n();
  const { data: destinations } = useSuspenseQuery(destinationsQueryOptions());
  return (
    <div className="mx-auto max-w-4xl">
      <h1 className="text-3xl font-extrabold text-secondary">{t("sourcesTitle")}</h1>
      <p className="mt-2 text-muted-foreground">{t("sourcesIntro")}</p>
      <div className="mt-8 space-y-10">
        {destinations.map((place) => {
          const research = PLACE_SOURCES[place.id];
          return (
            <section key={place.id} aria-label={localized(lang, place.name_en, place.name_ar).text} className="border-t border-border pt-6">
              <h2 className="text-xl font-extrabold text-secondary">{localized(lang, place.name_en, place.name_ar).text}</h2>
              {!research ? (
                <p className="mt-2 font-semibold text-destructive">{t("sourcesPending")}</p>
              ) : (
                <>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {t("lastVerified")}: {formatDate(lang, research.lastVerified)}
                  </p>
                  {research.pending && (
                    <p className="mt-3 rounded-lg bg-card p-3 text-sm">
                      <span className="font-bold text-primary">{t("sourcesPending")}: </span>
                      <span dir="ltr">{research.pending}</span>
                    </p>
                  )}
                  <ul className="mt-4 space-y-4" dir="ltr">
                    {research.sources.map((source) => (
                      <li key={source.url + source.title} className="text-start">
                        <a href={source.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-bold text-primary underline-offset-4 hover:underline">
                          {source.title}
                          <ExternalLink className="size-4" aria-hidden="true" />
                        </a>
                        <p className="text-sm text-muted-foreground">
                          {source.org} · {t("sourceAccessed")} {formatDate(lang, source.accessed)}
                        </p>
                        <p className="mt-1 text-sm">
                          <span className="font-semibold">{t("sourceSupports")}: </span>
                          {source.supports}
                        </p>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
