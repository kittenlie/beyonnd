import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Check, Keyboard, QrCode, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";

import { Drawer, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle } from "@/components/ui/drawer";
import { useI18n } from "@/lib/i18n/I18nProvider";
import { recentStampsQueryOptions } from "@/lib/staff";
import {
  FAILURE_MESSAGE,
  FAILURE_SCREEN_MS,
  SUCCESS_SCREEN_MS,
  formatTime,
  isScanToken,
  normalizeBeyondId,
  normalizeCode,
  type RedeemResult,
  type ScanFailure,
} from "@/lib/stamping";
import { redeemStamp } from "@/lib/stamps.functions";

import { Glyph } from "./Glyph";
import { QrCamera } from "./QrCamera";

type Outcome = Extract<RedeemResult, { ok: true }> | { ok: false; reason: ScanFailure };
type Attempt = { method: "qr"; token: string } | { method: "code"; beyondId: string; code: string };

/** A code that was just tried is not sent again while the visitor still holds it up. */
const SAME_CODE_MS = 60_000;

function buzz(pattern: number | number[]) {
  try {
    navigator.vibrate?.(pattern);
  } catch {
    // No vibration on this phone.
  }
}

interface StampScannerProps {
  userId: string;
  /** The ambassador's open shift. Owners have none. */
  shiftId: string | null;
  experienceId: string;
  /** True when a business owner stamps for their own experience. */
  ownerMode: boolean;
}

/** Camera, typed-code fallback, the full-screen answer and the list of stamps just issued. */
export function StampScanner({ userId, shiftId, experienceId, ownerMode }: StampScannerProps) {
  const { t, lang } = useI18n();
  const queryClient = useQueryClient();
  const redeem = useServerFn(redeemStamp);
  const recentOptions = recentStampsQueryOptions(userId, shiftId, experienceId);
  const recent = useQuery(recentOptions);

  const [busy, setBusy] = useState(false);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [beyondId, setBeyondId] = useState("");
  const [code, setCode] = useState("");
  const [fieldError, setFieldError] = useState<"errBeyondId" | "errCode" | null>(null);
  const tried = useRef(new Map<string, number>());
  const busyRef = useRef(false);

  const submit = useCallback(
    async (attempt: Attempt) => {
      if (busyRef.current) return;
      busyRef.current = true;
      setBusy(true);
      let next: Outcome;
      try {
        if (!navigator.onLine) throw new Error("offline");
        next = await redeem({ data: ownerMode ? { ...attempt, ownerExperienceId: experienceId } : attempt });
      } catch {
        next = { ok: false, reason: "network" };
      }
      busyRef.current = false;
      setBusy(false);
      setOutcome(next);
      if (next.ok) {
        buzz(200);
        void queryClient.invalidateQueries({ queryKey: ["staff", "recent-stamps", userId] });
        void queryClient.invalidateQueries({ queryKey: ["staff", "totals", userId] });
        void queryClient.invalidateQueries({ queryKey: ["staff", "timeline", userId] });
      } else {
        buzz([70, 60, 70]);
      }
    },
    [experienceId, ownerMode, queryClient, redeem, userId],
  );

  // Back to scanning by itself: 2 seconds after a stamp, a little longer after a refusal.
  useEffect(() => {
    if (!outcome) return;
    const timer = window.setTimeout(() => setOutcome(null), outcome.ok ? SUCCESS_SCREEN_MS : FAILURE_SCREEN_MS);
    return () => window.clearTimeout(timer);
  }, [outcome]);

  function onRead(value: string) {
    if (busyRef.current || outcome || sheetOpen) return;
    const now = Date.now();
    if (now - (tried.current.get(value) ?? 0) < SAME_CODE_MS) return;
    tried.current.set(value, now);
    if (!isScanToken(value)) {
      setOutcome({ ok: false, reason: "not_beyond" });
      buzz([70, 60, 70]);
      return;
    }
    void submit({ method: "qr", token: value });
  }

  function onTyped(event: FormEvent) {
    event.preventDefault();
    const id = normalizeBeyondId(beyondId);
    const digits = normalizeCode(code);
    if (!id) return setFieldError("errBeyondId");
    if (!digits) return setFieldError("errCode");
    setFieldError(null);
    setSheetOpen(false);
    setCode("");
    void submit({ method: "code", beyondId: id, code: digits });
  }

  return (
    <div className="space-y-5">
      <QrCamera active={!busy && !outcome && !sheetOpen} onRead={onRead} />

      <button
        type="button"
        onClick={() => setSheetOpen(true)}
        className="tap-bounce inline-flex min-h-14 w-full items-center justify-center gap-2 rounded-full border-2 border-secondary bg-card px-6 text-lg font-bold text-secondary shadow-soft"
      >
        <Keyboard className="size-6" aria-hidden="true" />
        {t("typeCodeInstead")}
      </button>

      <section aria-labelledby="recent-stamps" className="rounded-2xl border bg-card p-4 shadow-soft">
        <h2 id="recent-stamps" className="font-bold text-secondary">
          {t(ownerMode ? "recentStampsOwner" : "recentStamps")}
        </h2>
        {recent.isError ? (
          <p className="mt-2 text-muted-foreground">{t("loadError")}</p>
        ) : !recent.data || recent.data.length === 0 ? (
          <p className="mt-2 text-muted-foreground">{recent.isPending ? t("loading") : t("noRecentStamps")}</p>
        ) : (
          <ul className="mt-2 divide-y" data-testid="recent-stamps">
            {recent.data.map((stamp) => (
              <li key={stamp.id} className="grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-3 py-2.5">
                <span className="truncate font-semibold">{stamp.first_name}</span>
                <bdi dir="ltr" className="text-muted-foreground">
                  {formatTime(lang, stamp.issued_at)}
                </bdi>
                <span className="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-sm text-muted-foreground">
                  {stamp.method === "qr" ? (
                    <QrCode className="size-4" aria-hidden="true" />
                  ) : (
                    <Keyboard className="size-4" aria-hidden="true" />
                  )}
                  {t(stamp.method === "qr" ? "methodQr" : "methodCode")}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <Drawer open={sheetOpen} shouldScaleBackground={false} onOpenChange={setSheetOpen}>
        <DrawerContent className="mx-auto max-w-md rounded-t-3xl bg-background">
          <form onSubmit={onTyped} noValidate className="space-y-4 px-5 pt-2 pb-8">
            <DrawerHeader className="px-0 text-start">
              <DrawerTitle className="text-2xl font-extrabold text-secondary">{t("typeCodeInstead")}</DrawerTitle>
              <DrawerDescription className="text-base text-muted-foreground">{t("typeCodeHelp")}</DrawerDescription>
            </DrawerHeader>
            <label className="block">
              <span className="font-semibold">{t("beyondIdLabel")}</span>
              <input
                dir="ltr"
                value={beyondId}
                onChange={(event) => setBeyondId(event.target.value.toUpperCase())}
                placeholder="BND-AB2C"
                autoCapitalize="characters"
                autoCorrect="off"
                autoComplete="off"
                spellCheck={false}
                maxLength={9}
                className="mt-1 block min-h-14 w-full rounded-2xl border bg-card px-4 text-2xl font-extrabold tracking-widest text-foreground placeholder:text-muted-foreground/50"
              />
            </label>
            <label className="block">
              <span className="font-semibold">{t("sixDigitCode")}</span>
              <input
                dir="ltr"
                value={code}
                onChange={(event) => setCode(event.target.value.replaceAll(/[^\d\s]/g, ""))}
                placeholder="000 000"
                inputMode="numeric"
                autoComplete="off"
                maxLength={7}
                className="mt-1 block min-h-14 w-full rounded-2xl border bg-card px-4 text-2xl font-extrabold tracking-widest text-foreground placeholder:text-muted-foreground/50"
              />
            </label>
            {fieldError && (
              <p role="alert" className="font-semibold text-destructive">
                {t(fieldError)}
              </p>
            )}
            <button
              type="submit"
              className="tap-bounce inline-flex min-h-14 w-full items-center justify-center rounded-full bg-primary px-6 text-lg font-bold text-primary-foreground shadow-soft"
            >
              {t("stampNow")}
            </button>
          </form>
        </DrawerContent>
      </Drawer>

      {busy && (
        <div
          role="status"
          className="fixed inset-0 z-50 flex items-center justify-center bg-secondary/90 text-2xl font-bold text-secondary-foreground"
        >
          {t("checking")}
        </div>
      )}

      {outcome?.ok && (
        <div
          role="status"
          data-testid="scan-success"
          className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-4 bg-success px-6 text-center text-success-foreground"
        >
          <span className="flex size-36 animate-pop items-center justify-center rounded-full border-4 border-current outline-2 outline-offset-4 outline-current">
            <Glyph glyph={outcome.glyph} className="size-16" strokeWidth={2.2} />
          </span>
          <p className="inline-flex items-center gap-2 text-xl font-bold">
            <Check className="size-6" aria-hidden="true" />
            {t("staffStamped")}
          </p>
          <p className="max-w-full truncate text-5xl font-extrabold" data-testid="scan-first-name">
            {outcome.firstName}
          </p>
          <bdi dir="ltr" className="text-2xl font-bold tracking-widest" data-testid="scan-beyond-id">
            {outcome.beyondId}
          </bdi>
        </div>
      )}

      {outcome && !outcome.ok && (
        <div
          role="alert"
          data-testid="scan-failure"
          data-reason={outcome.reason}
          onClick={() => setOutcome(null)}
          className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-6 bg-destructive px-8 text-center text-destructive-foreground"
        >
          <span className="flex size-28 animate-pop items-center justify-center rounded-full border-4 border-current">
            <X className="size-14" aria-hidden="true" strokeWidth={2.5} />
          </span>
          <span className="text-3xl leading-snug font-extrabold">{t(FAILURE_MESSAGE[outcome.reason])}</span>
          <button
            type="button"
            className="tap-bounce inline-flex min-h-12 items-center rounded-full border-2 border-current px-6 font-bold"
          >
            {t("scanAgain")}
          </button>
        </div>
      )}
    </div>
  );
}
