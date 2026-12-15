import { Link } from "@tanstack/react-router";

import { useI18n } from "@/lib/i18n/I18nProvider";

import { cardClass, primaryButton } from "./Fields";

/** Shown on business screens until an Admin has verified the business. */
export function NeedsVerification() {
  const { t } = useI18n();
  return (
    <div className={`${cardClass} mx-auto max-w-md text-center`} data-testid="needs-verification">
      <p className="text-foreground">{t("needVerified")}</p>
      <Link to="/business/profile" className={`${primaryButton} mt-4`}>
        {t("goToProfile")}
      </Link>
    </div>
  );
}
