import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Printer, Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";

import { TextArea, TextField, cardClass, primaryButton, quietButton } from "@/components/beyond/Fields";
import { RouteError } from "@/components/beyond/RouteStates";
import { DemoBadge } from "@/components/beyond/Tags";
import { useAct } from "@/components/beyond/useAct";
import { supabase } from "@/integrations/supabase/client";
import { pilotNotesQueryOptions } from "@/lib/admin";
import { useI18n } from "@/lib/i18n/I18nProvider";
import { formatDate } from "@/lib/passport";

export const Route = createFileRoute("/_authenticated/admin/pilot-log")({
  head: () => ({
    meta: [
      { title: "Pilot log — BEYOND" },
      { name: "description", content: "A record of each real BEYOND test." },
      { property: "og:title", content: "Pilot log — BEYOND" },
      { property: "og:description", content: "A record of each real BEYOND test." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: PilotLogPage,
  errorComponent: RouteError,
});

const EMPTY = { session_date: "", place: "", participants: "", what_worked: "", what_confused: "", what_we_changed: "" };

function PilotLogPage() {
  const { t, lang } = useI18n();
  const { user } = Route.useRouteContext();
  const notes = useQuery(pilotNotesQueryOptions());
  const act = useAct(["admin", "pilot"]);
  const [form, setForm] = useState(EMPTY);
  const set = (key: keyof typeof EMPTY) => (value: string) => setForm((current) => ({ ...current, [key]: value }));

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    const row = Object.fromEntries(Object.entries(form).map(([key, value]) => [key, value.trim() || null]));
    const ok = await act(() => supabase.from("pilot_notes").insert({ ...row, author_id: user.id }));
    if (ok) setForm(EMPTY);
  }

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 print:block">
        <h1 className="truncate text-2xl font-extrabold text-secondary">{t("navPilotLog")}</h1>
        <button type="button" className={`${quietButton} print:hidden`} onClick={() => window.print()}>
          <Printer className="size-5" aria-hidden="true" />
          {t("print")}
        </button>
      </div>

      <form onSubmit={onSubmit} className={`${cardClass} grid gap-4 md:grid-cols-2 print:hidden`}>
        <TextField label={t("pilotDate")} value={form.session_date} onChange={set("session_date")} type="date" dir="ltr" />
        <TextField label={t("placeLabel")} value={form.place} onChange={set("place")} maxLength={120} />
        <div className="md:col-span-2">
          <TextField label={t("pilotParticipants")} value={form.participants} onChange={set("participants")} maxLength={200} />
        </div>
        <TextArea label={t("pilotWorked")} value={form.what_worked} onChange={set("what_worked")} maxLength={1000} />
        <TextArea label={t("pilotConfused")} value={form.what_confused} onChange={set("what_confused")} maxLength={1000} />
        <div className="md:col-span-2">
          <TextArea label={t("pilotChanged")} value={form.what_we_changed} onChange={set("what_we_changed")} maxLength={1000} />
        </div>
        <button type="submit" className={`${primaryButton} md:w-fit`}>
          {t("pilotAdd")}
        </button>
      </form>

      {notes.isError ? (
        <p className={cardClass}>{t("loadError")}</p>
      ) : !notes.data ? (
        <div className="h-24 animate-pulse rounded-2xl bg-border" role="status" aria-label={t("loading")} />
      ) : notes.data.length === 0 ? (
        <p className={`${cardClass} text-muted-foreground`}>{t("pilotEmpty")}</p>
      ) : (
        <ul className="space-y-3" data-testid="pilot-notes">
          {notes.data.map((note) => (
            <li key={note.id} className={`${cardClass} break-inside-avoid space-y-2`}>
              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
                <h2 className="font-bold">
                  {note.session_date ? formatDate(lang, note.session_date) : "—"} · {note.place ?? "—"} {note.is_demo && <DemoBadge />}
                </h2>
                <button
                  type="button"
                  aria-label={t("deleteEntry")}
                  className={`${quietButton} size-11 px-0 text-destructive print:hidden`}
                  onClick={() => void act(() => supabase.from("pilot_notes").delete().eq("id", note.id))}
                >
                  <Trash2 className="size-5" aria-hidden="true" />
                </button>
              </div>
              <dl className="grid gap-2 md:grid-cols-2">
                {(
                  [
                    ["pilotParticipants", note.participants],
                    ["pilotWorked", note.what_worked],
                    ["pilotConfused", note.what_confused],
                    ["pilotChanged", note.what_we_changed],
                  ] as const
                ).map(([label, value]) =>
                  value ? (
                    <div key={label}>
                      <dt className="text-sm text-muted-foreground">{t(label)}</dt>
                      <dd className="whitespace-pre-line">{value}</dd>
                    </div>
                  ) : null,
                )}
              </dl>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
