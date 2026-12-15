import { queryOptions } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";

/** Places an organiser has assigned to this ambassador. */
export const myAssignmentsQueryOptions = (userId: string) =>
  queryOptions({
    queryKey: ["staff", "assignments", userId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("staff_assignments")
        .select(
          "id, experience_id, supervisor_name, experience:experiences(id, title_en, title_ar, stamp_glyph, status, is_demo, destination:destinations(name_en, name_ar))",
        )
        .eq("staff_id", userId)
        .eq("active", true)
        .order("created_at")
        .order("id");
      if (error) throw error;
      return data;
    },
  });

/** The shift that is running now, if any. */
export const openShiftQueryOptions = (userId: string) =>
  queryOptions({
    queryKey: ["staff", "open-shift", userId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("shifts")
        .select("id, experience_id, started_at, experience:experiences(title_en, title_ar, stamp_glyph)")
        .eq("staff_id", userId)
        .is("ended_at", null)
        .order("started_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

/** Stamps this person issued in this shift (or, for an owner, at this place today): first name, time, method. */
export const recentStampsQueryOptions = (userId: string, shiftId: string | null, experienceId: string) =>
  queryOptions({
    queryKey: ["staff", "recent-stamps", userId, shiftId, experienceId],
    queryFn: async () => {
      // The generated types mark every argument as required; the function takes a missing shift as null.
      const args = { _shift_id: shiftId, _experience_id: experienceId } as unknown as {
        _shift_id: string;
        _experience_id: string;
      };
      const { data, error } = await supabase.rpc("my_recent_stamps", args);
      if (error) throw error;
      return data;
    },
  });

export const staffTotalsQueryOptions = (userId: string) =>
  queryOptions({
    queryKey: ["staff", "totals", userId],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("my_staff_totals");
      if (error) throw error;
      const row = data[0];
      return {
        finishedSeconds: row?.finished_seconds ?? 0,
        finishedShifts: row?.finished_shifts ?? 0,
        placesCovered: row?.places_covered ?? 0,
        stampsIssued: row?.stamps_issued ?? 0,
      };
    },
  });

export const shiftTimelineQueryOptions = (userId: string) =>
  queryOptions({
    queryKey: ["staff", "timeline", userId],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("my_shift_timeline");
      if (error) throw error;
      // The generated types miss that these can be empty: a running shift has no end, a hidden place no title.
      return data.map((row) => ({
        ...row,
        ended_at: row.ended_at as string | null,
        title_en: row.title_en as string | null,
        title_ar: row.title_ar as string | null,
      }));
    },
  });

/** When an organiser approved this ambassador's record, or null while it waits. */
export const recordApprovalQueryOptions = (userId: string) =>
  queryOptions({
    queryKey: ["staff", "approval", userId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("ambassador_records")
        .select("approved_at")
        .eq("staff_id", userId)
        .not("approved_at", "is", null)
        .order("approved_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (error) throw error;
      return data?.approved_at ?? null;
    },
  });

/** A business owner's own experiences where an Admin switched on owner stamping. */
export const ownerStampingQueryOptions = (userId: string) =>
  queryOptions({
    queryKey: ["owner-stamping", userId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("experiences")
        .select("id, title_en, title_ar, stamp_glyph, status, is_demo, business:businesses!inner(owner_id)")
        .eq("allow_owner_stamping", true)
        .eq("business.owner_id", userId)
        .order("created_at")
        .order("id");
      if (error) throw error;
      return data;
    },
    staleTime: 60_000,
  });
