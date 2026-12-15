import { useQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { ArrowRight, Hourglass } from "lucide-react";

import { ROLE_LABEL } from "@/components/beyond/AppShell";
import { LanguageToggle } from "@/components/beyond/LanguageToggle";
import { Wordmark } from "@/components/beyond/Wordmark";
import { markPendingSeen, profileQueryOptions, rolesQueryOptions } from "@/lib/account";
import { useI18n } from "@/lib/i18n/I18nProvider";

export const Route = createFileRoute("/_authenticated/pending")({
  head: () => ({
    meta: [
      { title: "Request under review — BEYOND" },
      { name: "description", content: "Your BEYOND role request is being reviewed." },
      { property: "og:title", content: "Request under review — BEYOND" },
      { property: "og:description", content: "Your BEYOND role request is being reviewed." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: PendingPage,
});

function PendingPage() {
  const { t } = useI18n();
  const { user } = Route.useRouteContext();
  const { data: roles = [] } = useQuery(rolesQueryOptions(user.id));
  const { data: profile } = useQuery(profileQueryOptions(user.id));
  const requests = roles.filter((r) => r.role !== "visitor" && r.status !== "active");
  const waiting = requests.filter((r) => r.status === "pending");

  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col px-4 py-4">
      <header className="flex items-center justify-between text-secondary">
        <Wordmark className="text-lg" />
        <LanguageToggle />
      </header>
      <main className="flex flex-1 flex-col justify-center py-8">
        <div className="animate-card-in rounded-2xl border bg-card p-6">
          <span className="flex size-14 items-center justify-center rounded-full border-2 border-gold text-secondary">
            <Hourglass className="size-6" aria-hidden="true" />
          </span>
          <h1 className="mt-5 text-2xl font-extrabold text-secondary">{t("pendingTitle")}</h1>
          {requests.length === 0 && <p className="mt-3 text-muted-foreground">{t("pendingNone")}</p>}
          <ul className="mt-4 space-y-4">
            {requests.map((r) => (
              <li key={r.role} className="rounded-2xl border bg-background p-4">
                <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
                  <span className="truncate font-bold">{t(ROLE_LABEL[r.role])}</span>
                  <span className="rounded-full border px-3 py-0.5 text-sm font-semibold text-muted-foreground">
                    {t(r.status === "pending" ? "statusPending" : "statusRejected")}
                  </span>
                </div>
                <p className="mt-2 text-muted-foreground">
                  {r.status === "rejected"
                    ? t("rejectedNote")
                    : t(r.role === "business" ? "pendingBusiness" : "pendingStaff")}
                </p>
              </li>
            ))}
          </ul>
          {profile?.is_minor && waiting.some((r) => r.role === "staff") && (
            <p className="mt-4 text-foreground">{t("pendingMinor")}</p>
          )}
        </div>
        <Link
          to="/passport"
          onClick={() => markPendingSeen(user.id)}
          className="mt-6 inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-primary px-6 font-bold text-primary-foreground hover:bg-primary/90"
        >
          {t("goToPassport")}
          <ArrowRight className="size-5 rtl:rotate-180" aria-hidden="true" />
        </Link>
      </main>
    </div>
  );
}
