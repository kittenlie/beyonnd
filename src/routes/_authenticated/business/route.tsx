import { Outlet, createFileRoute, redirect } from "@tanstack/react-router";
import { LayoutDashboard, MessageSquareText, Store, Tent } from "lucide-react";

import { AppShell, type NavItem } from "@/components/beyond/AppShell";
import { rolesQueryOptions } from "@/lib/account";
import { roleAccess } from "@/lib/roles";

const items: NavItem[] = [
  { to: "/business", labelKey: "navOverview", icon: LayoutDashboard, exact: true },
  { to: "/business/experiences", labelKey: "navExperiences", icon: Tent },
  { to: "/business/feedback", labelKey: "navFeedback", icon: MessageSquareText },
  { to: "/business/profile", labelKey: "navProfile", icon: Store },
];

// This guard only hides the screens. The database rules decide what each role can read or change.
export const Route = createFileRoute("/_authenticated/business")({
  beforeLoad: async ({ context }) => {
    const roles = await context.queryClient.ensureQueryData(rolesQueryOptions(context.user.id));
    const access = roleAccess(roles, "business");
    if (access === "pending") throw redirect({ to: "/pending" });
    if (access !== "active") throw redirect({ to: "/no-access" });
  },
  component: Layout,
});

function Layout() {
  const { user } = Route.useRouteContext();
  return (
    <AppShell role="business" userId={user.id} items={items} wide>
      <Outlet />
    </AppShell>
  );
}
