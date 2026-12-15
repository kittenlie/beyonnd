import { queryOptions } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";

export const liveExperiencesQueryOptions = () =>
  queryOptions({
    queryKey: ["experiences", "live"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("experiences")
        .select(
          "id, business_id, title_en, title_ar, description_en, description_ar, how_to_en, how_to_ar, stamp_glyph, is_demo, destination_id, destination:destinations(id, name_en, name_ar, region_en, region_ar, category, maps_url, is_verified)",
        )
        .eq("status", "live")
        .order("created_at")
        .order("id");
      if (error) throw error;
      return data;
    },
    staleTime: 60_000,
  });
export type LiveExperience = Awaited<
  ReturnType<NonNullable<ReturnType<typeof liveExperiencesQueryOptions>["queryFn"]>>
>[number];

export const myStampsQueryOptions = (userId: string) =>
  queryOptions({
    queryKey: ["stamps", userId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("stamps")
        .select("id, experience_id, issued_at")
        .eq("visitor_id", userId)
        .order("issued_at");
      if (error) throw error;
      return data;
    },
  });

export const collectionsQueryOptions = () =>
  queryOptions({
    queryKey: ["collections"],
    queryFn: async () => {
      const [collections, links] = await Promise.all([
        supabase
          .from("collections")
          .select("id, name_en, name_ar, glyph, is_demo")
          .eq("is_paused", false)
          .order("created_at")
          .order("id"),
        supabase.from("collection_experiences").select("collection_id, experience_id"),
      ]);
      if (collections.error) throw collections.error;
      if (links.error) throw links.error;
      return { collections: collections.data, links: links.data };
    },
    staleTime: 60_000,
  });

export const myFeedbackQueryOptions = (userId: string) =>
  queryOptions({
    queryKey: ["feedback", userId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("feedback")
        .select("id, stamp_id, rating, comment, would_return, enjoyed_tags, improve_tags, created_at")
        .eq("visitor_id", userId)
        .order("created_at", { ascending: false });
      if (error) throw error;
      if (data.length === 0) return [];
      const shares = await supabase
        .from("contact_shares")
        .select("id, feedback_id")
        .in(
          "feedback_id",
          data.map((row) => row.id),
        );
      if (shares.error) throw shares.error;
      return data.map((row) => ({
        ...row,
        shareId: shares.data.find((share) => share.feedback_id === row.id)?.id ?? null,
      }));
    },
  });

/** Empty unless the caller has been stamped there: the database decides, not this screen. */
export const storyQueryOptions = (experienceId: string, userId: string) =>
  queryOptions({
    queryKey: ["story", experienceId, userId],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("experience_story", { _experience_id: experienceId });
      if (error) throw error;
      return data[0] ?? null;
    },
  });

export const publicBusinessQueryOptions = (businessId: string) =>
  queryOptions({
    queryKey: ["business-public", businessId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("businesses_public")
        .select("id, name_en, name_ar, area, maps_url, is_demo")
        .eq("id", businessId)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
    staleTime: 60_000,
  });

/** Verified businesses, public fields only. */
export const publicBusinessesQueryOptions = () =>
  queryOptions({
    queryKey: ["business-public", "all"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("businesses_public")
        .select("id, name_en, name_ar, category, area, is_demo")
        .limit(1000);
      if (error) throw error;
      return data;
    },
    staleTime: 60_000,
  });
