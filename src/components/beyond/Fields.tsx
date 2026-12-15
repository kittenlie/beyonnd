import type { ReactNode } from "react";

import { useI18n } from "@/lib/i18n/I18nProvider";
import { cn } from "@/lib/utils";

import { GLYPH_NAMES, Glyph } from "./Glyph";

export const inputClass =
  "mt-1 block min-h-12 w-full rounded-2xl border bg-background px-4 py-2 text-base text-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring";
export const cardClass = "rounded-2xl border bg-card p-4 shadow-soft";
export const primaryButton =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-primary px-6 font-bold text-primary-foreground shadow-soft disabled:opacity-60";
export const quietButton =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-full border bg-background px-4 font-bold text-foreground disabled:opacity-60";

interface FieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  hint?: string;
  /** Arabic fields are typed right to left, links and codes left to right. */
  dir?: "ltr" | "rtl";
  maxLength?: number;
}

export function TextField({ label, value, onChange, hint, dir, maxLength, type = "text" }: FieldProps & { type?: string }) {
  return (
    <label className="block">
      <span className="font-semibold">{label}</span>
      <input
        type={type}
        dir={dir}
        value={value}
        maxLength={maxLength}
        onChange={(event) => onChange(event.target.value)}
        className={inputClass}
      />
      {hint && <span className="mt-1 block text-sm text-muted-foreground">{hint}</span>}
    </label>
  );
}

export function TextArea({ label, value, onChange, hint, dir, maxLength, rows = 3 }: FieldProps & { rows?: number }) {
  return (
    <label className="block">
      <span className="flex items-baseline justify-between gap-3 font-semibold">
        {label}
        {maxLength !== undefined && (
          <bdi dir="ltr" className="text-sm font-normal text-muted-foreground">
            {value.length}/{maxLength}
          </bdi>
        )}
      </span>
      <textarea
        dir={dir}
        rows={rows}
        value={value}
        maxLength={maxLength}
        onChange={(event) => onChange(event.target.value)}
        className={inputClass}
      />
      {hint && <span className="mt-1 block text-sm text-muted-foreground">{hint}</span>}
    </label>
  );
}

export function SelectField({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: readonly { value: string; label: string }[];
}) {
  const { t } = useI18n();
  return (
    <label className="block">
      <span className="font-semibold">{label}</span>
      <select value={value} onChange={(event) => onChange(event.target.value)} className={inputClass}>
        <option value="">{t("choose")}</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

export function CheckField({ label, checked, onChange }: { label: ReactNode; checked: boolean; onChange: (value: boolean) => void }) {
  return (
    <label className="grid min-h-11 grid-cols-[auto_minmax(0,1fr)] items-center gap-3">
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="size-6 accent-primary"
      />
      <span>{label}</span>
    </label>
  );
}

export function GlyphPicker({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <fieldset>
      <legend className="font-semibold">{label}</legend>
      <div className="mt-2 flex flex-wrap gap-2">
        {GLYPH_NAMES.map((name) => (
          <button
            key={name}
            type="button"
            aria-label={name}
            aria-pressed={value === name}
            onClick={() => onChange(name)}
            className={cn(
              "inline-flex size-12 items-center justify-center rounded-full border-2 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring",
              value === name ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background text-secondary",
            )}
          >
            <Glyph glyph={name} className="size-6" />
          </button>
        ))}
      </div>
    </fieldset>
  );
}

/** Small status line under a form: saved, or what went wrong. */
export function FormNote({ state }: { state: "saved" | "failed" | null }) {
  const { t } = useI18n();
  if (!state) return null;
  return (
    <p role="status" className={state === "saved" ? "font-semibold text-success" : "font-semibold text-destructive"}>
      {t(state === "saved" ? "saved" : "saveFailed")}
    </p>
  );
}
