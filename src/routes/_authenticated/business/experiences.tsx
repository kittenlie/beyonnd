import { useMutation, useQuery, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Pencil, Plus } from "lucide-react";
import { useState, type FormEvent } from "react";

import {
  FormNote,
  GlyphPicker,
  SelectField,
  TextArea,
  TextField,
  cardClass,
  primaryButton,
  quietButton,
} from "@/components/beyond/Fields";
import { Glyph } from "@/components/beyond/Glyph";
import { NeedsVerification } from "@/components/beyond/NeedsVerification";
import { ExperienceNotFound, RouteError } from "@/components/beyond/RouteStates";
import { DemoBadge } from "@/components/beyond/Tags";
import { supabase } from "@/integrations/supabase/client";
import { destinationsQueryOptions, myBusinessQueryOptions, myExperiencesQueryOptions } from "@/lib/business";
import { useI18n } from "@/lib/i18n/I18nProvider";
import { localized } from "@/lib/passport";

export const Route = createFileRoute("/_authenticated/business/experiences")({
  head: () => ({
    meta: [
      { title: "Experiences — BEYOND" },
      { name: "description", content: "Create and manage your stamp experiences in BEYOND." },
      { property: "og:title", content: "Experiences — BEYOND" },
      { property: "og:description", content: "Create and manage your stamp experiences in BEYOND." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(myBusinessQueryOptions(context.user.id)),
  component: ExperiencesPage,
  errorComponent: RouteError,
  notFoundComponent: ExperienceNotFound,
});

const STORY_MAX = 280;
const EMPTY = {
  title_en: "",
  title_ar: "",
  description_en: "",
  description_ar: "",
  how_to_en: "",
  how_to_ar: "",
  story_en: "",
  story_ar: "",
  stamp_glyph: "Compass",
  stamp_shape: "",
  stamp_ink: "",
  stamp_border: "",
  stamp_text: "",
  destination_id: "",
  status: "draft",
};
type Draft = typeof EMPTY;

function ExperiencesPage() {
  const { t, lang } = useI18n();
  const { user } = Route.useRouteContext();
  const { data: business } = useSuspenseQuery(myBusinessQueryOptions(user.id));
  const verified = business?.status === "verified";
  const list = useQuery({ ...myExperiencesQueryOptions(business?.id ?? ""), enabled: verified });
  const [editing, setEditing] = useState<{ id: string | null; draft: Draft } | null>(null);

  if (!business || !verified) return <NeedsVerification />;

  async function open(id: string | null) {
    if (!id) return setEditing({ id: null, draft: EMPTY });
    const row = list.data?.find((item) => item.id === id);
    if (!row) return;
    // Stories are locked in the database; the owner reads their own through the story function.
    const story = await supabase.rpc("experience_story", { _experience_id: id });
    setEditing({
      id,
      draft: {
        title_en: row.title_en ?? "",
        title_ar: row.title_ar ?? "",
        description_en: row.description_en ?? "",
        description_ar: row.description_ar ?? "",
        how_to_en: row.how_to_en ?? "",
        how_to_ar: row.how_to_ar ?? "",
        story_en: story.data?.[0]?.story_en ?? "",
        story_ar: story.data?.[0]?.story_ar ?? "",
        stamp_glyph: row.stamp_glyph ?? "Compass",
        stamp_shape: row.stamp_shape ?? "",
        stamp_ink: row.stamp_ink ?? "",
        stamp_border: row.stamp_border ?? "",
        stamp_text: row.stamp_text ?? "",
        destination_id: row.destination_id ?? "",
        status: row.status === "live" ? "live" : "draft",
      },
    });
  }

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
        <h1 className="truncate text-2xl font-extrabold text-secondary">{t("navExperiences")}</h1>
        <button type="button" onClick={() => void open(null)} className={primaryButton}>
          <Plus className="size-5" aria-hidden="true" />
          {t("newExperience")}
        </button>
      </div>
      <p className="text-muted-foreground">{t("liveNote")}</p>

      {editing && (
        <ExperienceEditor
          key={editing.id ?? "new"}
          businessId={business.id}
          id={editing.id}
          initial={editing.draft}
          onClose={() => setEditing(null)}
        />
      )}

      {list.isPending ? (
        <div className="h-24 animate-pulse rounded-2xl bg-border" role="status" aria-label={t("loading")} />
      ) : list.isError ? (
        <p className={cardClass}>{t("loadError")}</p>
      ) : list.data.length === 0 ? (
        <p className={`${cardClass} text-center text-muted-foreground`}>{t("noExperiences")}</p>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {list.data.map((row) => (
            <li key={row.id} className={`${cardClass} grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3`} data-testid="experience-row">
              <span className="flex size-12 items-center justify-center rounded-full border-2 border-gold text-secondary">
                <Glyph glyph={row.stamp_glyph} className="size-6" />
              </span>
              <div className="min-w-0">
                <p className="truncate font-bold">{localized(lang, row.title_en, row.title_ar).text}</p>
                <p className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                  {t(row.status === "live" ? "statusLive" : row.status === "paused" ? "statusPaused" : "statusDraft")}
                  {row.is_demo && <DemoBadge />}
                </p>
              </div>
              <button type="button" onClick={() => void open(row.id)} aria-label={t("editExperience")} className={`${quietButton} size-11 px-0`}>
                <Pencil className="size-5" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function ExperienceEditor({
  businessId,
  id,
  initial,
  onClose,
}: {
  businessId: string;
  id: string | null;
  initial: Draft;
  onClose: () => void;
}) {
  const { t, lang } = useI18n();
  const queryClient = useQueryClient();
  const { data: destinations = [] } = useQuery(destinationsQueryOptions());
  const [draft, setDraft] = useState(initial);
  const [problem, setProblem] = useState<"titleRequired" | "failed" | null>(null);
  const set = (key: keyof Draft) => (value: string) => setDraft((current) => ({ ...current, [key]: value }));

  const save = useMutation({
    mutationFn: async () => {
      const { destination_id, status, stamp_glyph, stamp_shape, stamp_ink, stamp_border, stamp_text, ...texts } = draft;
      const row = {
        ...Object.fromEntries(Object.entries(texts).map(([key, value]) => [key, value.trim() || null])),
        stamp_glyph,
        stamp_shape: stamp_shape || null,
        stamp_ink: stamp_ink || null,
        stamp_border: stamp_border || null,
        stamp_text: stamp_text.trim().slice(0, 24) || null,
        destination_id: destination_id || null,
        status: status === "live" ? ("live" as const) : ("draft" as const),
      };
      const result = id
        ? await supabase.from("experiences").update(row).eq("id", id)
        : await supabase.from("experiences").insert({ ...row, business_id: businessId });
      if (result.error) throw result.error;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["business", "experiences", businessId] });
      await queryClient.invalidateQueries({ queryKey: ["experiences"] });
      onClose();
    },
    onError: () => setProblem("failed"),
  });

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (!draft.title_en.trim() && !draft.title_ar.trim()) return setProblem("titleRequired");
    setProblem(null);
    save.mutate();
  }

  return (
    <form onSubmit={onSubmit} className={`${cardClass} space-y-4`} data-testid="experience-editor">
      <h2 className="text-xl font-extrabold text-secondary">{t(id ? "editExperience" : "newExperience")}</h2>
      <div className="grid gap-4 md:grid-cols-2">
        <TextField label={t("titleEn")} value={draft.title_en} onChange={set("title_en")} dir="ltr" maxLength={80} />
        <TextField label={t("titleAr")} value={draft.title_ar} onChange={set("title_ar")} dir="rtl" maxLength={80} />
        <TextArea label={t("descriptionEn")} value={draft.description_en} onChange={set("description_en")} dir="ltr" maxLength={400} />
        <TextArea label={t("descriptionAr")} value={draft.description_ar} onChange={set("description_ar")} dir="rtl" maxLength={400} />
        <TextField label={t("howToEn")} value={draft.how_to_en} onChange={set("how_to_en")} dir="ltr" maxLength={140} hint={t("howToHint")} />
        <TextField label={t("howToAr")} value={draft.how_to_ar} onChange={set("how_to_ar")} dir="rtl" maxLength={140} />
        <TextArea label={t("storyEn")} value={draft.story_en} onChange={set("story_en")} dir="ltr" maxLength={STORY_MAX} hint={t("storyHint")} />
        <TextArea label={t("storyAr")} value={draft.story_ar} onChange={set("story_ar")} dir="rtl" maxLength={STORY_MAX} />
        <SelectField
          label={t("placeLabel")}
          value={draft.destination_id}
          onChange={set("destination_id")}
          options={destinations
            .filter((place) => !place.is_paused)
            .map((place) => ({ value: place.id, label: localized(lang, place.name_en, place.name_ar).text }))}
        />
        <fieldset>
          <legend className="font-semibold">{t("statusDraft")} / {t("statusLive")}</legend>
          <div className="mt-2 grid grid-cols-2 gap-2">
            {(["draft", "live"] as const).map((value) => (
              <button
                key={value}
                type="button"
                aria-pressed={draft.status === value}
                onClick={() => set("status")(value)}
                className={
                  draft.status === value
                    ? "min-h-12 rounded-full border border-primary bg-primary font-bold text-primary-foreground"
                    : "min-h-12 rounded-full border bg-background font-bold"
                }
              >
                {t(value === "live" ? "statusLive" : "statusDraft")}
              </button>
            ))}
          </div>
        </fieldset>
      </div>
      <GlyphPicker label={t("stampGlyph")} value={draft.stamp_glyph} onChange={set("stamp_glyph")} />
      <section className="space-y-3 rounded-2xl border border-gold/40 bg-sand/30 p-4">
        <div><h3 className="font-bold text-secondary">{t("passportStampDesign")}</h3><p className="mt-1 text-xs text-muted-foreground">{t("stampStyleHint")}</p></div>
        <div className="grid gap-3 sm:grid-cols-3">
          <SelectField label={t("stampShapeLabel")} value={draft.stamp_shape} onChange={set("stamp_shape")} options={[{ value: "", label: t("stampAutoChoose") }, { value: "circle", label: t("stampCircle") }, { value: "oval", label: t("stampOval") }, { value: "rectangle", label: t("stampRectangle") }, { value: "postal", label: t("stampPostal") }, { value: "triangle", label: t("stampTriangle") }]} />
          <SelectField label={t("stampInkLabel")} value={draft.stamp_ink} onChange={set("stamp_ink")} options={[{ value: "", label: t("stampAutoChoose") }, { value: "burgundy", label: t("stampBurgundy") }, { value: "blue", label: t("stampFadedBlue") }, { value: "green", label: t("stampPalmGreen") }, { value: "purple", label: t("stampMutedPurple") }, { value: "red", label: t("stampRed") }]} />
          <SelectField label={t("stampBorderLabel")} value={draft.stamp_border} onChange={set("stamp_border")} options={[{ value: "", label: t("stampAutoChoose") }, { value: "single", label: t("stampSingle") }, { value: "double", label: t("stampDouble") }, { value: "dashed", label: t("stampDashed") }]} />
        </div>
        <TextField label={t("stampTextLabel")} value={draft.stamp_text} onChange={set("stamp_text")} maxLength={24} hint={t("stampTextHint")} />
      </section>
      {problem === "titleRequired" && (
        <p role="alert" className="font-semibold text-destructive">
          {t("titleRequired")}
        </p>
      )}
      <FormNote state={problem === "failed" ? "failed" : null} />
      <div className="flex flex-wrap gap-3">
        <button type="submit" disabled={save.isPending} className={primaryButton}>
          {save.isPending ? t("working") : t("save")}
        </button>
        <button type="button" onClick={onClose} className={quietButton}>
          {t("cancel")}
        </button>
      </div>
    </form>
  );
}
