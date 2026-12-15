import { useI18n } from "@/lib/i18n/I18nProvider";
import { cn } from "@/lib/utils";

const pill = "inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-bold leading-none";

/** Sample content always says so. */
export function DemoBadge({ className }: { className?: string }) {
  const { t } = useI18n();
  return <span className={cn(pill, "border-gold bg-gold text-gold-foreground", className)}>{t("demo")}</span>;
}

/** Place details nobody has checked yet. */
export function UnverifiedTag({ className }: { className?: string }) {
  const { t } = useI18n();
  return <span className={cn(pill, "border-border text-muted-foreground", className)}>{t("unverified")}</span>;
}

export function NotTranslatedHint({ show }: { show: boolean }) {
  const { t } = useI18n();
  if (!show) return null;
  return <span className={cn(pill, "border-border font-semibold text-muted-foreground")}>{t("notTranslated")}</span>;
}
