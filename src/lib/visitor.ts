import { queryOptions } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";

export const liveExperiencesQueryOptions = () =>
  queryOptions({
    queryKey: ["experiences", "live"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("experiences")
        .select(
          "id, business_id, title_en, title_ar, description_en, description_ar, how_to_en, how_to_ar, stamp_glyph, stamp_shape, stamp_ink, stamp_border, stamp_text, is_demo, destination_id, destination:destinations(id, name_en, name_ar, region_en, region_ar, category, maps_url, is_verified)",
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

/** Verified business directory including public storefront fields and short-lived image URLs. */
export const businessDirectoryQueryOptions = () =>
  queryOptions({
    queryKey: ["business-directory"],
    queryFn: async () => {
      const [businessResult, offeringResult] = await Promise.all([
        supabase
          .from("businesses_public")
          .select("id, name_en, name_ar, description_en, description_ar, category, area, maps_url, contact_phone, contact_email, photo_paths, latitude, longitude, is_youth_led, is_demo")
          .order("name_en")
          .limit(500),
        supabase
          .from("business_offerings")
          .select("id, business_id, offering_type, title_en, title_ar, description_en, description_ar, price_label_en, price_label_ar")
          .eq("is_published", true)
          .eq("is_available", true)
          .order("display_order"),
      ]);
      if (businessResult.error) throw businessResult.error;
      if (offeringResult.error) throw offeringResult.error;
      const allPhotoPaths = [...new Set(businessResult.data.flatMap((business) => (business.photo_paths ?? []).slice(0, 3)))];
      const photoUrlByPath = new Map<string, string>();
      if (allPhotoPaths.length > 0) {
        const { data: signedPhotos, error: photoError } = await supabase.storage
          .from("business-photos")
          .createSignedUrls(allPhotoPaths, 3600);
        if (photoError) throw photoError;
        for (const item of signedPhotos ?? []) {
          if (item.path && item.signedUrl) photoUrlByPath.set(item.path, item.signedUrl);
        }
      }
      return businessResult.data.map((business) => {
        const paths = business.photo_paths ?? [];
        const offerings = offeringResult.data.filter((item) => item.business_id === business.id);
        return {
          ...business,
          offerings,
          search_text: [
            business.name_en, business.name_ar, business.description_en, business.description_ar, business.category, business.area,
            ...offerings.flatMap((item) => [item.title_en, item.title_ar, item.description_en, item.description_ar]),
          ].filter(Boolean).join(" ").toLocaleLowerCase(),
          cover_url: paths[0] ? photoUrlByPath.get(paths[0]) ?? null : null,
          photo_urls: paths.flatMap((path) => photoUrlByPath.get(path) ?? []),
        };
      });
    },
    staleTime: 60_000,
  });

export const businessOfferingsQueryOptions = (businessId: string, owner = false) =>
  queryOptions({
    queryKey: ["business-offerings", businessId, owner],
    queryFn: async () => {
      const query = supabase
        .from("business_offerings")
        .select("id, business_id, offering_type, title_en, title_ar, description_en, description_ar, price_label_en, price_label_ar, is_available, is_published, display_order")
        .eq("business_id", businessId)
        .order("display_order")
        .order("created_at");
      if (!owner) query.eq("is_published", true).eq("is_available", true);
      const { data, error } = await query;
      if (error) throw error;
      return data;
    },
  });

export const youthOpportunitiesQueryOptions = (ownerId?: string) =>
  queryOptions({
    queryKey: ["youth-opportunities", ownerId ?? "public"],
    queryFn: async () => {
      let query = supabase
        .from("youth_opportunities")
        .select("id, created_by, organizer_business_id, title_en, title_ar, description_en, description_ar, category, area, start_date, end_date, eligibility_en, eligibility_ar, skills_en, skills_ar, supervisor_label, status, is_demo, created_at, updated_at")
        .order("created_at", { ascending: false });
      query = ownerId ? query.eq("created_by", ownerId) : query.eq("status", "open");
      const { data, error } = await query;
      if (error) throw error;
      return data;
    },
  });
