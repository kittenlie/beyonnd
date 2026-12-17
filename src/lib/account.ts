import { queryOptions } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";
import type { AppRole, RoleRow } from "./roles";

export const rolesQueryOptions = (userId: string) =>
  queryOptions({
    queryKey: ["roles", userId],
    queryFn: async (): Promise<RoleRow[]> => {
      const { data, error } = await supabase
        .from("user_roles")
        .select("role, status")
        .eq("user_id", userId);
      if (error) throw error;
      return data;
    },
    staleTime: 30_000,
  });

export const profileQueryOptions = (userId: string) =>
  queryOptions({
    queryKey: ["profile", userId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("display_name, language, beyond_id, is_minor, guardian_consent_at, created_at")
        .eq("id", userId)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
    staleTime: 60_000,
  });

// The remembered role is only a display preference; access is always checked against user_roles.
const ROLE_KEY = "beyond_active_role";
export function readPreferredRole(): string | null {
  try {
    return localStorage.getItem(ROLE_KEY);
  } catch {
    return null;
  }
}
export function savePreferredRole(role: AppRole) {
  try {
    localStorage.setItem(ROLE_KEY, role);
  } catch {
    // ignore
  }
}

const pendingKey = (userId: string) => `beyond_pending_seen_${userId}`;
export function hasSeenPending(userId: string): boolean {
  try {
    return localStorage.getItem(pendingKey(userId)) === "1";
  } catch {
    return true;
  }
}
export function markPendingSeen(userId: string) {
  try {
    localStorage.setItem(pendingKey(userId), "1");
  } catch {
    // ignore
  }
}
