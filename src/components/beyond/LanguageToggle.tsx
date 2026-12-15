import { Languages } from "lucide-react";

import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n/I18nProvider";
import { cn } from "@/lib/utils";

/** One-tap language switch. Saves the choice to the profile when signed in. */
export function LanguageToggle({ className }: { className?: string }) {
  const { lang, setLang, t } = useI18n();

  async function toggle() {
    const next = lang === "en" ? "ar" : "en";
    setLang(next);
    const { data } = await supabase.auth.getSession();
    const userId = data.session?.user.id;
    if (userId) {
      await supabase.from("profiles").update({ language: next }).eq("id", userId);
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={t("switchLanguageLabel")}
      className={cn(
        "inline-flex min-h-11 items-center gap-2 rounded-full border border-current/30 px-4 text-base font-semibold transition-colors hover:bg-current/10 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring",
        className,
      )}
    >
      <Languages className="size-4 shrink-0" aria-hidden="true" />
      <span lang={lang === "en" ? "ar" : "en"}>{t("switchLanguage")}</span>
    </button>
  );
}
