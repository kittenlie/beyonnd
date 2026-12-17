import { queryOptions } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";

export const PHOTO_BUCKET = "business-photos";
export const MAX_PHOTOS = 3;

/** The signed-in owner's business (one per owner), or null before onboarding. */
export const myBusinessQueryOptions = (userId: string) =>
  queryOptions({
    queryKey: ["business", "mine", userId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("businesses")
        .select(
          "id, name_en, name_ar, description_en, description_ar, category, area, maps_url, contact_phone, contact_email, contact_public, status, rejection_reason, photo_paths, is_demo, latitude, longitude",
        )
        .eq("owner_id", userId)
        .order("created_at")
        .limit(1)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

export const myExperiencesQueryOptions = (businessId: string) =>
  queryOptions({
    queryKey: ["business", "experiences", businessId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("experiences")
        .select(
          "id, destination_id, title_en, title_ar, description_en, description_ar, how_to_en, how_to_ar, stamp_glyph, stamp_shape, stamp_ink, stamp_border, stamp_text, status, allow_owner_stamping, is_demo",
        )
        .eq("business_id", businessId)
        .order("created_at")
        .order("id");
      if (error) throw error;
      return data;
    },
  });

export const destinationsQueryOptions = () =>
  queryOptions({
    queryKey: ["destinations"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("destinations")
        .select("id, name_en, name_ar, region_en, region_ar, category, summary_en, summary_ar, maps_url, is_verified, is_demo, is_paused")
        .order("created_at")
        .order("id");
      if (error) throw error;
      return data;
    },
    staleTime: 60_000,
  });

/** Anonymous responses for the owner's business: no visitor, no stamp link, date only. */
export const businessFeedbackQueryOptions = (businessId: string) =>
  queryOptions({
    queryKey: ["business", "feedback", businessId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("business_feedback")
        .select("id, rating, enjoyed_tags, improve_tags, comment, would_return, submitted_on")
        .eq("business_id", businessId)
        .order("submitted_on", { ascending: false })
        .limit(1000);
      if (error) throw error;
      return data;
    },
  });

export const stampDaysQueryOptions = (businessId: string) =>
  queryOptions({
    queryKey: ["business", "stamp-days", businessId],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("business_stamp_days", { _business_id: businessId });
      if (error) throw error;
      return data;
    },
  });

export const latestInsightQueryOptions = (businessId: string) =>
  queryOptions({
    queryKey: ["business", "insight", businessId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("insight_summaries")
        .select("response_count, themes, generated_at")
        .eq("business_id", businessId)
        .order("generated_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

/** Only visitors who ticked the box, with the day they agreed. */
export const contactRequestsQueryOptions = (businessId: string) =>
  queryOptions({
    queryKey: ["business", "contacts", businessId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("contact_shares")
        .select("id, contact_value, consented_at")
        .eq("business_id", businessId)
        .order("consented_at", { ascending: false })
        .limit(200);
      if (error) throw error;
      return data;
    },
  });

/** Short-lived links for business photos (the photos are not public files). */
export const photoUrlsQueryOptions = (paths: readonly string[]) =>
  queryOptions({
    queryKey: ["business-photos", ...paths],
    queryFn: async () => {
      if (paths.length === 0) return [];
      const { data, error } = await supabase.storage.from(PHOTO_BUCKET).createSignedUrls([...paths], 3600);
      if (error) throw error;
      return data.flatMap((item) => (item.signedUrl && item.path ? [{ path: item.path, url: item.signedUrl }] : []));
    },
    staleTime: 30 * 60_000,
  });
