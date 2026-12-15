import { formatDate } from "@/lib/passport";
import { useI18n } from "@/lib/i18n/I18nProvider";

import { Wordmark } from "./Wordmark";

interface MemberCardProps {
  name: string;
  beyondId: string;
  memberSince: string;
  stampCount: number;
}

/** The collectible membership card: Ivory and Burgundy. */
export function MemberCard({ name, beyondId, memberSince, stampCount }: MemberCardProps) {
  const { t, lang } = useI18n();
  return (
    <div className="relative animate-card-in overflow-hidden rounded-2xl border-2 border-primary bg-background shadow-lift">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 bg-primary px-5 py-3 text-primary-foreground">
        <Wordmark className="text-base" />
        <span className="rounded-full border border-gold px-3 py-0.5 text-sm font-semibold">{t("memberLabel")}</span>
      </div>
      <span
        aria-hidden="true"
        className="absolute -end-10 -bottom-10 size-32 rounded-full border-[12px] border-gold/25"
      />
      <div className="relative px-5 py-4">
        <p className="truncate text-xl font-extrabold text-primary">{name}</p>
        <bdi dir="ltr" data-testid="member-id" className="block text-2xl font-extrabold tracking-[0.2em] text-foreground">
          {beyondId}
        </bdi>
        <dl className="mt-4 grid grid-cols-2 gap-3">
          <div>
            <dt className="text-sm text-muted-foreground">{t("memberSince")}</dt>
            <dd className="font-bold">{formatDate(lang, memberSince)}</dd>
          </div>
          <div>
            <dt className="text-sm text-muted-foreground">{t("stampsLabel")}</dt>
            <dd className="font-bold" data-testid="member-stamps">
              {stampCount}
            </dd>
          </div>
        </dl>
      </div>
    </div>
  );
}
