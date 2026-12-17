import { useMutation, useQuery, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { BadgeCheck, Hourglass, ImagePlus, Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";

import {
  CheckField,
  FormNote,
  SelectField,
  TextArea,
  TextField,
  cardClass,
  primaryButton,
  quietButton,
} from "@/components/beyond/Fields";
import { ExperienceNotFound, RouteError } from "@/components/beyond/RouteStates";
import { supabase } from "@/integrations/supabase/client";
import { MAX_PHOTOS, PHOTO_BUCKET, myBusinessQueryOptions, photoUrlsQueryOptions } from "@/lib/business";
import { CATEGORIES } from "@/lib/feedback";
import { useI18n } from "@/lib/i18n/I18nProvider";

export const Route = createFileRoute("/_authenticated/business/profile")({
  head: () => ({
    meta: [
      { title: "Business profile — BEYOND" },
      { name: "description", content: "Your business details in BEYOND, the Al Dhafra visitor passport." },
      { property: "og:title", content: "Business profile — BEYOND" },
      { property: "og:description", content: "Your business details in BEYOND, the Al Dhafra visitor passport." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(myBusinessQueryOptions(context.user.id)),
  component: BusinessProfile,
  errorComponent: RouteError,
  notFoundComponent: ExperienceNotFound,
});

const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];

function BusinessProfile() {
  const { t } = useI18n();
  const { user } = Route.useRouteContext();
  const queryClient = useQueryClient();
  const { data: business } = useSuspenseQuery(myBusinessQueryOptions(user.id));
  const [form, setForm] = useState({
    name_en: business?.name_en ?? "",
    name_ar: business?.name_ar ?? "",
    description_en: business?.description_en ?? "",
    description_ar: business?.description_ar ?? "",
    category: business?.category ?? "",
    area: business?.area ?? "",
    maps_url: business?.maps_url ?? "",
    latitude: business?.latitude == null ? "" : String(business.latitude),
    longitude: business?.longitude == null ? "" : String(business.longitude),
    contact_phone: business?.contact_phone ?? "",
    contact_email: business?.contact_email ?? "",
  });
  const [contactPublic, setContactPublic] = useState(business?.contact_public ?? false);
  const [photos, setPhotos] = useState<string[]>(business?.photo_paths ?? []);
  const [note, setNote] = useState<"saved" | "failed" | null>(null);
  const [photoError, setPhotoError] = useState(false);
  const urls = useQuery(photoUrlsQueryOptions(photos));
  const set = (key: keyof typeof form) => (value: string) => setForm((current) => ({ ...current, [key]: value }));

  const save = useMutation({
    mutationFn: async (nextPhotos: string[]) => {
      const latitudeText = form.latitude.trim();
      const longitudeText = form.longitude.trim();
      const latitude = latitudeText ? Number(latitudeText) : null;
      const longitude = longitudeText ? Number(longitudeText) : null;
      if ((latitudeText && (!Number.isFinite(latitude) || latitude! < -90 || latitude! > 90)) || (longitudeText && (!Number.isFinite(longitude) || longitude! < -180 || longitude! > 180))) {
        throw new Error("Coordinates must be valid latitude/longitude values");
      }
      const { latitude: _lat, longitude: _lon, ...textFields } = form;
      const clean = Object.fromEntries(Object.entries(textFields).map(([key, value]) => [key, value.trim() || null]));
      const row = { ...clean, latitude, longitude, contact_public: contactPublic, photo_paths: nextPhotos };
      const result = business
        ? await supabase.from("businesses").update(row).eq("id", business.id)
        : await supabase.from("businesses").insert({ ...row, owner_id: user.id });
      if (result.error) throw result.error;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["business", "mine", user.id] });
      await queryClient.invalidateQueries({ queryKey: ["business-directory"] });
      await queryClient.invalidateQueries({ queryKey: ["business-public"] });
      setNote("saved");
    },
    onError: () => setNote("failed"),
  });

  const upload = useMutation({
    mutationFn: async (file: File) => {
      const extension = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
      const path = `${user.id}/${crypto.randomUUID()}.${extension}`;
      const { error } = await supabase.storage.from(PHOTO_BUCKET).upload(path, file, { contentType: file.type });
      if (error) throw error;
      return path;
    },
    onSuccess: (path) => {
      const next = [...photos, path].slice(0, MAX_PHOTOS);
      setPhotos(next);
      if (business) save.mutate(next);
    },
    onError: () => setPhotoError(true),
  });

  function onFile(file: File | undefined) {
    setPhotoError(false);
    if (!file) return;
    if (!PHOTO_TYPES.includes(file.type) || file.size > 5 * 1024 * 1024) return setPhotoError(true);
    upload.mutate(file);
  }

  async function removePhoto(path: string) {
    const next = photos.filter((item) => item !== path);
    setPhotos(next);
    await supabase.storage.from(PHOTO_BUCKET).remove([path]);
    if (business) save.mutate(next);
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    setNote(null);
    save.mutate(photos);
  }

  const status = business?.status ?? null;
  const displayName = form.name_en || form.name_ar;

  return (
    <form onSubmit={onSubmit} className="mx-auto max-w-2xl space-y-5">
      <h1 className="text-2xl font-extrabold text-secondary">{t("bizProfileTitle")}</h1>

      <p
        data-testid="business-status"
        data-status={status ?? "none"}
        className={
          status === "verified"
            ? "flex items-center gap-2 rounded-2xl bg-success p-4 font-bold text-success-foreground shadow-soft"
            : "flex items-center gap-2 rounded-2xl border border-gold bg-card p-4 font-bold text-secondary shadow-soft"
        }
      >
        {status === "verified" ? (
          <BadgeCheck className="size-6 shrink-0" aria-hidden="true" />
        ) : (
          <Hourglass className="size-6 shrink-0" aria-hidden="true" />
        )}
        {status === "verified"
          ? t("bizStatusVerified")
          : status === "rejected"
            ? t("bizStatusRejected", { reason: business?.rejection_reason ?? "" })
            : status === "pending"
              ? t("bizStatusPending")
              : t("bizStatusNone")}
      </p>

      <section className={`${cardClass} grid gap-4 md:grid-cols-2`}>
        <TextField label={t("nameEn")} value={form.name_en} onChange={set("name_en")} dir="ltr" maxLength={80} />
        <TextField label={t("nameAr")} value={form.name_ar} onChange={set("name_ar")} dir="rtl" maxLength={80} />
        <TextArea label={t("descEn")} value={form.description_en} onChange={set("description_en")} dir="ltr" maxLength={300} />
        <TextArea label={t("descAr")} value={form.description_ar} onChange={set("description_ar")} dir="rtl" maxLength={300} />
        <SelectField
          label={t("category")}
          value={form.category}
          onChange={set("category")}
          options={CATEGORIES.map((item) => ({ value: item.id, label: t(item.label) }))}
        />
        <TextField label={t("area")} value={form.area} onChange={set("area")} maxLength={80} />
        <div className="md:col-span-2">
          <TextField label={t("mapsLink")} value={form.maps_url} onChange={set("maps_url")} dir="ltr" type="url" maxLength={300} />
          <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{t("coordinatesHint")}</p>
        </div>
        <TextField label={t("latitudeLabel")} value={form.latitude} onChange={set("latitude")} dir="ltr" type="number" maxLength={30} />
        <TextField label={t("longitudeLabel")} value={form.longitude} onChange={set("longitude")} dir="ltr" type="number" maxLength={30} />
      </section>

      <section className={`${cardClass} grid gap-4 md:grid-cols-2`}>
        <TextField label={t("contactPhone")} value={form.contact_phone} onChange={set("contact_phone")} dir="ltr" type="tel" maxLength={30} />
        <TextField label={t("contactEmail")} value={form.contact_email} onChange={set("contact_email")} dir="ltr" type="email" maxLength={120} />
        <div className="space-y-2 md:col-span-2">
          <p className="text-muted-foreground">{t("contactAdminOnly")}</p>
          <CheckField label={t("contactPublic")} checked={contactPublic} onChange={setContactPublic} />
        </div>
      </section>

      <section className={cardClass}>
        <h2 className="font-semibold">{t("photos")}</h2>
        <ul className="mt-3 grid grid-cols-3 gap-3">
          {photos.map((path) => {
            const url = urls.data?.find((item) => item.path === path)?.url;
            return (
              <li key={path} className="relative aspect-square overflow-hidden rounded-2xl border bg-background">
                {url ? (
                  <img src={url} alt={t("photoAlt", { name: displayName })} loading="lazy" className="size-full object-cover" />
                ) : (
                  <div className="size-full animate-pulse bg-border" />
                )}
                <button
                  type="button"
                  onClick={() => void removePhoto(path)}
                  aria-label={t("removePhoto")}
                  className="absolute end-1 top-1 inline-flex size-11 items-center justify-center rounded-full bg-background text-destructive shadow-soft"
                >
                  <Trash2 className="size-5" aria-hidden="true" />
                </button>
              </li>
            );
          })}
          {photos.length < MAX_PHOTOS && (
            <li>
              <label className={`${quietButton} aspect-square w-full cursor-pointer flex-col rounded-2xl border-dashed`}>
                <ImagePlus className="size-6" aria-hidden="true" />
                {upload.isPending ? t("working") : t("addPhoto")}
                <input
                  type="file"
                  accept={PHOTO_TYPES.join(",")}
                  className="sr-only"
                  onChange={(event) => {
                    onFile(event.target.files?.[0]);
                    event.target.value = "";
                  }}
                />
              </label>
            </li>
          )}
        </ul>
        {photoError && (
          <p role="alert" className="mt-2 text-destructive">
            {t("photoTooBig")}
          </p>
        )}
      </section>

      <div className="flex flex-wrap items-center gap-4">
        <button type="submit" disabled={save.isPending} className={primaryButton}>
          {save.isPending ? t("working") : t("save")}
        </button>
        <FormNote state={note} />
      </div>
    </form>
  );
}
