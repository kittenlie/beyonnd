import type { Database } from "@/integrations/supabase/types";

export type AppRole = Database["public"]["Enums"]["app_role"];
export type RoleStatus = Database["public"]["Enums"]["role_status"];
export interface RoleRow {
  role: AppRole;
  status: RoleStatus;
}
export type RoleAccess = "active" | "pending" | "none";

/** What a person can pick under "I am…" at signup. Admin is never offered. */
export const SIGNUP_CHOICES = ["visitor", "business", "staff"] as const;
export type SignupChoice = (typeof SIGNUP_CHOICES)[number];

/** Visiting needs no request; business and staff start as a pending request. */
export function requestedRole(choice: SignupChoice): "business" | "staff" | null {
  return choice === "visitor" ? null : choice;
}

const ROLE_ORDER: readonly AppRole[] = ["visitor", "staff", "business", "admin"];

export const ROLE_HOME = {
  visitor: "/passport",
  staff: "/staff",
  business: "/business",
  admin: "/admin/approvals",
} as const satisfies Record<AppRole, string>;

/** Only an active role opens its area; pending and rejected do not. */
export function roleAccess(rows: readonly RoleRow[], role: AppRole): RoleAccess {
  const row = rows.find((r) => r.role === role);
  if (!row) return "none";
  if (row.status === "active") return "active";
  return row.status === "pending" ? "pending" : "none";
}

export function activeRoles(rows: readonly RoleRow[]): AppRole[] {
  return ROLE_ORDER.filter((role) => roleAccess(rows, role) === "active");
}

export function pendingRoles(rows: readonly RoleRow[]): AppRole[] {
  return ROLE_ORDER.filter((role) => roleAccess(rows, role) === "pending");
}

/** The remembered role when it is still active, otherwise the first active one. */
export function pickActiveRole(rows: readonly RoleRow[], preferred: string | null): AppRole {
  const active = activeRoles(rows);
  const match = active.find((role) => role === preferred);
  return match ?? active[0] ?? "visitor";
}
