import { Link, useRouter, type ErrorComponentProps } from "@tanstack/react-router";

import { useI18n } from "@/lib/i18n/I18nProvider";

/** Shown inside the app shell when a screen fails to load. */
export function RouteError({ reset }: ErrorComponentProps) {
  const { t } = useI18n();
  const router = useRouter();
  return (
    <div className="rounded-2xl border bg-card p-6 text-center shadow-soft">
      <p className="text-foreground">{t("loadError")}</p>
      <button
        type="button"
        onClick={() => {
          void router.invalidate();
          reset();
        }}
        className="tap-bounce mt-4 inline-flex min-h-11 items-center justify-center rounded-full bg-primary px-6 font-bold text-primary-foreground"
      >
        {t("tryAgain")}
      </button>
    </div>
  );
}

export function ExperienceNotFound() {
  const { t } = useI18n();
  return (
    <div className="rounded-2xl border bg-card p-6 text-center shadow-soft">
      <p className="text-foreground">{t("experienceNotFound")}</p>
      <Link
        to="/passport"
        className="tap-bounce mt-4 inline-flex min-h-11 items-center justify-center rounded-full bg-primary px-6 font-bold text-primary-foreground"
      >
        {t("backToPassport")}
      </Link>
    </div>
  );
}
