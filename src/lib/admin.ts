import { queryOptions } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";

// Every read here is allowed only for Admins by the database rules. Keys start with ["admin", ...].

export const adminBusinessesQueryOptions = () =>
  queryOptions({
    queryKey: ["admin", "businesses"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("businesses")
        .select(
          "id, owner_id, name_en, name_ar, category, area, contact_phone, contact_email, status, rejection_reason, is_demo, is_youth_led, owner:profiles(display_name, beyond_id)",
        )
        .order("created_at", { ascending: false })
        .limit(500);
      if (error) throw error;
      return data;
    },
  });

export const adminStaffQueryOptions = () =>
  queryOptions({
    queryKey: ["admin", "staff"],
    queryFn: async () => {
      const roles = await supabase
        .from("user_roles")
        .select("user_id, status, created_at")
        .eq("role", "staff")
        .order("created_at", { ascending: false })
        .limit(500);
      if (roles.error) throw roles.error;
      const ids = roles.data.map((row) => row.user_id);
      if (ids.length === 0) return [];
      const [profiles, assignments, records] = await Promise.all([
        supabase.from("profiles").select("id, display_name, beyond_id, is_minor, is_youth, guardian_consent_at, is_demo").in("id", ids),
        supabase.from("staff_assignments").select("id, staff_id, experience_id, supervisor_name, active").in("staff_id", ids),
        supabase.from("ambassador_records").select("staff_id, approved_at").in("staff_id", ids).order("approved_at", { ascending: false }),
      ]);
      if (profiles.error) throw profiles.error;
      if (assignments.error) throw assignments.error;
      if (records.error) throw records.error;
      return roles.data.flatMap((role) => {
        const profile = profiles.data.find((item) => item.id === role.user_id);
        if (!profile) return [];
        return [
          {
            ...profile,
            status: role.status,
            assignments: assignments.data.filter((item) => item.staff_id === role.user_id),
            approvedAt: records.data.find((item) => item.staff_id === role.user_id)?.approved_at ?? null,
          },
        ];
      });
    },
  });
export type AdminStaff = Awaited<ReturnType<NonNullable<ReturnType<typeof adminStaffQueryOptions>["queryFn"]>>>[number];

export const adminExperiencesQueryOptions = () =>
  queryOptions({
    queryKey: ["admin", "experiences"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("experiences")
        .select(
          "id, business_id, destination_id, title_en, title_ar, description_en, description_ar, how_to_en, how_to_ar, stamp_glyph, status, allow_owner_stamping, is_demo",
        )
        .order("created_at")
        .order("id")
        .limit(1000);
      if (error) throw error;
      return data;
    },
  });

export const adminCollectionsQueryOptions = () =>
  queryOptions({
    queryKey: ["admin", "collections"],
    queryFn: async () => {
      const [collections, links] = await Promise.all([
        supabase.from("collections").select("id, name_en, name_ar, glyph, is_demo, is_paused").order("created_at").order("id"),
        supabase.from("collection_experiences").select("collection_id, experience_id"),
      ]);
      if (collections.error) throw collections.error;
      if (links.error) throw links.error;
      return collections.data.map((row) => ({
        ...row,
        experienceIds: links.data.filter((link) => link.collection_id === row.id).map((link) => link.experience_id),
      }));
    },
  });

export const demoModeQueryOptions = () =>
  queryOptions({
    queryKey: ["admin", "demo-mode"],
    queryFn: async () => {
      const { data, error } = await supabase.from("app_settings").select("value").eq("key", "demo_mode").maybeSingle();
      if (error) throw error;
      return data?.value === true;
    },
  });

export const evidenceQueryOptions = (includeDemo: boolean) =>
  queryOptions({
    queryKey: ["admin", "evidence", includeDemo],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("evidence_counts", { _include_demo: includeDemo });
      if (error) throw error;
      const record = data !== null && typeof data === "object" && !Array.isArray(data) ? data : {};
      const num = (key: string) => {
        const value = record[key];
        return typeof value === "number" ? value : 0;
      };
      const places = Array.isArray(record["stamps_per_place"]) ? record["stamps_per_place"] : [];
      return {
        verifiedBusinesses: num("verified_businesses"),
        liveExperiences: num("live_experiences"),
        stamps: num("stamps"),
        uniqueVisitors: num("unique_visitors"),
        feedback: num("feedback_responses"),
        businesses5: num("businesses_5plus"),
        avgRating: typeof record["avg_rating"] === "number" ? record["avg_rating"] : null,
        ratingN: num("rating_n"),
        returnYes: num("return_yes"),
        returnN: num("return_n"),
        ambassadors: num("active_ambassadors"),
        youth: num("youth_ambassadors"),
        ambassadorSeconds: num("ambassador_seconds"),
        perPlace: places.flatMap((item) => {
          if (item === null || typeof item !== "object" || Array.isArray(item)) return [];
          return [
            {
              titleEn: typeof item["title_en"] === "string" ? item["title_en"] : null,
              titleAr: typeof item["title_ar"] === "string" ? item["title_ar"] : null,
              n: typeof item["n"] === "number" ? item["n"] : 0,
            },
          ];
        }),
      };
    },
  });

export const pilotNotesQueryOptions = () =>
  queryOptions({
    queryKey: ["admin", "pilot"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("pilot_notes")
        .select("id, session_date, place, participants, what_worked, what_confused, what_we_changed, is_demo")
        .order("session_date", { ascending: false })
        .order("created_at", { ascending: false })
        .limit(500);
      if (error) throw error;
      return data;
    },
  });

export const AUDIT_ACTIONS = [
  "stamp_issued",
  "stamp_failed",
  "stamp_locked",
  "stamp_refused",
  "shift_started",
  "shift_ended",
  "shift_auto_ended",
  "demo_loaded",
  "demo_removed",
] as const;

export const auditQueryOptions = (action: string, actor: string) =>
  queryOptions({
    queryKey: ["admin", "audit", action, actor],
    queryFn: async () => {
      let query = supabase.from("audit_log").select("id, actor_id, action, entity, meta, at").order("at", { ascending: false }).limit(200);
      if (action) query = query.eq("action", action);
      if (actor) query = query.eq("actor_id", actor);
      const { data, error } = await query;
      if (error) throw error;
      const ids = [...new Set(data.flatMap((row) => (row.actor_id ? [row.actor_id] : [])))];
      const names = ids.length === 0 ? { data: [], error: null } : await supabase.from("profiles").select("id, display_name, beyond_id").in("id", ids);
      if (names.error) throw names.error;
      return { rows: data, actors: names.data };
    },
  });
