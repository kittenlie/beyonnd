import { Outlet, createFileRoute, redirect } from "@tanstack/react-router";
import { ClipboardList, House, ScanLine } from "lucide-react";

import { AppShell, type NavItem } from "@/components/beyond/AppShell";
import { ShiftBar } from "@/components/beyond/ShiftBar";
import { rolesQueryOptions } from "@/lib/account";
import { roleAccess } from "@/lib/roles";

const items: NavItem[] = [
  { to: "/staff", labelKey: "navHome", icon: House, exact: true },
  { to: "/staff/scan", labelKey: "navScan", icon: ScanLine },
  { to: "/staff/record", labelKey: "navMyRecord", icon: ClipboardList },
];

// This guard only hides the screens. The database rules decide what each role can read or change.
export const Route = createFileRoute("/_authenticated/staff")({
  beforeLoad: async ({ context }) => {
    const roles = await context.queryClient.ensureQueryData(rolesQueryOptions(context.user.id));
    const access = roleAccess(roles, "staff");
    if (access === "pending") throw redirect({ to: "/pending" });
    if (access !== "active") throw redirect({ to: "/no-access" });
  },
  component: Layout,
});

function Layout() {
  const { user } = Route.useRouteContext();
  return (
    <AppShell role="staff" userId={user.id} items={items}>
      <ShiftBar userId={user.id} />
      <Outlet />
    </AppShell>
  );
}
