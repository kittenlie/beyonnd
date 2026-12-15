import { createFileRoute, redirect } from "@tanstack/react-router";

import { hasSeenPending, readPreferredRole, rolesQueryOptions } from "@/lib/account";
import { pendingRoles, pickActiveRole, ROLE_HOME } from "@/lib/roles";

// Sends each person to the home of the role they are using.
export const Route = createFileRoute("/_authenticated/home")({
  beforeLoad: async ({ context }) => {
    const roles = await context.queryClient.ensureQueryData(rolesQueryOptions(context.user.id));
    if (pendingRoles(roles).length > 0 && !hasSeenPending(context.user.id)) {
      throw redirect({ to: "/pending" });
    }
    throw redirect({ to: ROLE_HOME[pickActiveRole(roles, readPreferredRole())] });
  },
});
