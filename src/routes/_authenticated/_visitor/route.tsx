import { Link, Outlet, createFileRoute, redirect } from "@tanstack/react-router";
import { BookOpen, Building2, Compass, QrCode, Sparkles, UserRound, Users } from "lucide-react";

import { AppShell, type NavItem } from "@/components/beyond/AppShell";
import { StampArrival } from "@/components/beyond/StampArrival";
import { InkFilter } from "@/components/beyond/StampSeal";
import { rolesQueryOptions } from "@/lib/account";
import { roleAccess } from "@/lib/roles";
import { useI18n } from "@/lib/i18n/I18nProvider";

const items: NavItem[] = [
  { to: "/passport", labelKey: "navPassport", icon: BookOpen },
  { to: "/discover", labelKey: "navDiscover", icon: Compass },
  { to: "/businesses", labelKey: "navBusinesses", icon: Building2 },
  { to: "/community", labelKey: "navCommunity", icon: Users },
  { to: "/my-code", labelKey: "navMyCode", icon: QrCode },
  { to: "/profile", labelKey: "navProfile", icon: UserRound },
];

// This guard only hides the screens. The database rules decide what each role can read or change.
export const Route = createFileRoute("/_authenticated/_visitor")({
  beforeLoad: async ({ context }) => {
    const roles = await context.queryClient.ensureQueryData(rolesQueryOptions(context.user.id));
    const access = roleAccess(roles, "visitor");
    if (access === "pending") throw redirect({ to: "/pending" });
    if (access !== "active") throw redirect({ to: "/no-access" });
  },
  component: Layout,
});

function Layout() {
  const { user } = Route.useRouteContext();
  const { t } = useI18n();
  return (
    <AppShell role="visitor" userId={user.id} items={items}>
      <InkFilter />
      <Outlet />
      <StampArrival userId={user.id} email={user.email} />
      <Link to="/guide" className="fixed bottom-[5.5rem] end-4 z-40 inline-flex min-h-12 items-center gap-2 rounded-full bg-primary px-4 font-bold text-primary-foreground shadow-lift focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring md:bottom-6" aria-label={t("navGuide")}>
        <Sparkles className="size-4" aria-hidden="true" />
        <span className="text-sm">{t("navGuide")}</span>
      </Link>
    </AppShell>
  );
}
