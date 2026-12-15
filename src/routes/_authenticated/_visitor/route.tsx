import { Outlet, createFileRoute, redirect } from "@tanstack/react-router";
import { BookOpen, Compass, QrCode, UserRound } from "lucide-react";

import { AppShell, type NavItem } from "@/components/beyond/AppShell";
import { StampArrival } from "@/components/beyond/StampArrival";
import { InkFilter } from "@/components/beyond/StampSeal";
import { rolesQueryOptions } from "@/lib/account";
import { roleAccess } from "@/lib/roles";

const items: NavItem[] = [
  { to: "/passport", labelKey: "navPassport", icon: BookOpen },
  { to: "/discover", labelKey: "navDiscover", icon: Compass },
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
  return (
    <AppShell role="visitor" userId={user.id} items={items}>
      <InkFilter />
      <Outlet />
      <StampArrival userId={user.id} email={user.email} />
    </AppShell>
  );
}
