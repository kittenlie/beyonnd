import type { LucideIcon } from "lucide-react";

import type { DictKey } from "@/lib/i18n/dictionary";
import { useI18n } from "@/lib/i18n/I18nProvider";

/** Empty placeholder for a section that has no content yet. It says so plainly. */
export function ShellPage({
  titleKey,
  icon: Icon,
  bodyKey = "shellEmpty",
}: {
  titleKey: DictKey;
  icon: LucideIcon;
  bodyKey?: DictKey;
}) {
  const { t } = useI18n();
  return (
    <section className="animate-card-in">
      <h1 className="text-2xl font-extrabold text-secondary">{t(titleKey)}</h1>
      <div className="mt-6 flex flex-col items-center gap-4 rounded-2xl border bg-card px-6 py-12 text-center shadow-soft">
        <span className="flex size-16 items-center justify-center rounded-full border-2 border-gold text-secondary outline-1 outline-offset-4 outline-gold">
          <Icon className="size-7" aria-hidden="true" />
        </span>
        <p className="max-w-xs text-muted-foreground">{t(bodyKey)}</p>
      </div>
    </section>
  );
}
