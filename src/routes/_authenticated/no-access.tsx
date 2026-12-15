import { Link, createFileRoute } from "@tanstack/react-router";
import { ArrowRight, ShieldOff } from "lucide-react";

import { LanguageToggle } from "@/components/beyond/LanguageToggle";
import { Wordmark } from "@/components/beyond/Wordmark";
import { useI18n } from "@/lib/i18n/I18nProvider";

export const Route = createFileRoute("/_authenticated/no-access")({
  head: () => ({
    meta: [
      { title: "No access — BEYOND" },
      { name: "description", content: "This part of BEYOND is not available to your account." },
      { property: "og:title", content: "No access — BEYOND" },
      { property: "og:description", content: "This part of BEYOND is not available to your account." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: NoAccessPage,
});

function NoAccessPage() {
  const { t } = useI18n();
  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col px-4 py-4">
      <header className="flex items-center justify-between text-secondary">
        <Wordmark className="text-lg" />
        <LanguageToggle />
      </header>
      <main className="flex flex-1 flex-col justify-center py-8">
        <div className="animate-card-in rounded-2xl border bg-card p-6">
          <span className="flex size-14 items-center justify-center rounded-full border-2 border-gold text-secondary">
            <ShieldOff className="size-6" aria-hidden="true" />
          </span>
          <h1 className="mt-5 text-2xl font-extrabold text-secondary">{t("noAccessTitle")}</h1>
          <p className="mt-3 text-muted-foreground">{t("noAccessBody")}</p>
        </div>
        <Link
          to="/home"
          className="mt-6 inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-primary px-6 font-bold text-primary-foreground hover:bg-primary/90"
        >
          {t("backHome")}
          <ArrowRight className="size-5 rtl:rotate-180" aria-hidden="true" />
        </Link>
      </main>
    </div>
  );
}
