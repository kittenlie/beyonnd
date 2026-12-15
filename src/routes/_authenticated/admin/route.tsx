import { Outlet, createFileRoute, redirect } from "@tanstack/react-router";
import { ChartNoAxesColumn, FileText, NotebookPen, ScrollText, UserCheck } from "lucide-react";

import { AppShell, type NavItem } from "@/components/beyond/AppShell";
import { rolesQueryOptions } from "@/lib/account";
import { roleAccess } from "@/lib/roles";

const items: NavItem[] = [
  { to: "/admin/approvals", labelKey: "navApprovals", icon: UserCheck },
  { to: "/admin/content", labelKey: "navContent", icon: FileText },
  { to: "/admin/evidence", labelKey: "navEvidence", icon: ChartNoAxesColumn },
  { to: "/admin/pilot-log", labelKey: "navPilotLog", icon: NotebookPen },
  { to: "/admin/audit", labelKey: "navAudit", icon: ScrollText },
];

// This guard only hides the screens. The database rules decide what each role can read or change.
export const Route = createFileRoute("/_authenticated/admin")({
  beforeLoad: async ({ context }) => {
    const roles = await context.queryClient.ensureQueryData(rolesQueryOptions(context.user.id));
    const access = roleAccess(roles, "admin");
    if (access === "pending") throw redirect({ to: "/pending" });
    if (access !== "active") throw redirect({ to: "/no-access" });
  },
  component: Layout,
});

function Layout() {
  const { user } = Route.useRouteContext();
  return (
    <AppShell role="admin" userId={user.id} items={items} wide>
      <Outlet />
    </AppShell>
  );
}
