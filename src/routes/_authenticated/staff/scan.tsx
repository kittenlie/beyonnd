import { useSuspenseQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { House, ScanLine } from "lucide-react";

import { ExperienceNotFound, RouteError } from "@/components/beyond/RouteStates";
import { StampScanner } from "@/components/beyond/StampScanner";
import { useI18n } from "@/lib/i18n/I18nProvider";
import { openShiftQueryOptions } from "@/lib/staff";
import { isShiftOver } from "@/lib/stamping";

export const Route = createFileRoute("/_authenticated/staff/scan")({
  head: () => ({
    meta: [
      { title: "Scan — BEYOND" },
      { name: "description", content: "Scan a visitor's code to stamp their BEYOND passport." },
      { property: "og:title", content: "Scan — BEYOND" },
      { property: "og:description", content: "Scan a visitor's code to stamp their BEYOND passport." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(openShiftQueryOptions(context.user.id)),
  component: ScanPage,
  errorComponent: RouteError,
  notFoundComponent: ExperienceNotFound,
});

function ScanPage() {
  const { t } = useI18n();
  const { user } = Route.useRouteContext();
  const { data: shift } = useSuspenseQuery(openShiftQueryOptions(user.id));

  if (!shift || isShiftOver(shift.started_at, Date.now())) {
    return (
      <section className="animate-card-in" data-testid="scan-need-shift">
        <h1 className="sr-only">{t("navScan")}</h1>
        <div className="flex flex-col items-center gap-5 rounded-2xl border bg-card px-6 py-12 text-center shadow-soft">
          <span className="flex size-16 items-center justify-center rounded-full border-2 border-gold text-secondary">
            <ScanLine className="size-7" aria-hidden="true" />
          </span>
          <p className="text-lg font-semibold text-foreground">{t("scanNeedShift")}</p>
          <Link
            to="/staff"
            className="tap-bounce inline-flex min-h-14 items-center justify-center gap-2 rounded-full bg-primary px-8 text-lg font-bold text-primary-foreground shadow-soft"
          >
            <House className="size-6" aria-hidden="true" />
            {t("goHome")}
          </Link>
        </div>
      </section>
    );
  }

  return (
    <div>
      <h1 className="sr-only">{t("navScan")}</h1>
      <StampScanner userId={user.id} shiftId={shift.id} experienceId={shift.experience_id} ownerMode={false} />
    </div>
  );
}
