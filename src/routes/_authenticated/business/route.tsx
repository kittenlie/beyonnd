import { useQuery } from "@tanstack/react-query";
import { Outlet, createFileRoute, redirect } from "@tanstack/react-router";
import { LayoutDashboard, MessageSquareText, Package, ScanLine, Store, Tent, Users } from "lucide-react";

import { AppShell, type NavItem } from "@/components/beyond/AppShell";
import { rolesQueryOptions } from "@/lib/account";
import { roleAccess } from "@/lib/roles";
import { ownerStampingQueryOptions } from "@/lib/staff";

const items: NavItem[] = [
  { to: "/business", labelKey: "navOverview", icon: LayoutDashboard, exact: true },
  { to: "/business/experiences", labelKey: "navExperiences", icon: Tent },
  { to: "/business/offerings", labelKey: "navOfferings", icon: Package },
  { to: "/business/opportunities", labelKey: "navYouthOpportunities", icon: Users },
  { to: "/business/feedback", labelKey: "navFeedback", icon: MessageSquareText },
  { to: "/business/profile", labelKey: "navProfile", icon: Store },
];
// Shown only when an Admin has switched on owner stamping for one of this owner's experiences.
const scanItem: NavItem = { to: "/business/scan", labelKey: "navScan", icon: ScanLine };

// This guard only hides the screens. The database rules decide what each role can read or change.
export const Route = createFileRoute("/_authenticated/business")({
  beforeLoad: async ({ context }) => {
    const roles = await context.queryClient.ensureQueryData(rolesQueryOptions(context.user.id));
    const access = roleAccess(roles, "business");
    // A pending owner may fill in the business details; the database lets them touch nothing else.
    if (access === "none") throw redirect({ to: "/no-access" });
  },
  component: Layout,
});

function Layout() {
  const { user } = Route.useRouteContext();
  const { data: stampable = [] } = useQuery(ownerStampingQueryOptions(user.id));
  const navItems = stampable.length > 0 ? [...items.slice(0, 1), scanItem, ...items.slice(1)] : items;
  return (
    <AppShell role="business" userId={user.id} items={navItems} wide>
      <Outlet />
    </AppShell>
  );
}
