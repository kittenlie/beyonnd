import { useServerFn } from "@tanstack/react-start";
import { RefreshCw, WifiOff } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { useCallback, useEffect, useRef, useState } from "react";

import { useI18n } from "@/lib/i18n/I18nProvider";
import { formatCode, QR_REFRESH_MS } from "@/lib/passport";
import { issueScanToken } from "@/lib/stamps.functions";

import { ProgressRing } from "./ProgressRing";

interface Issued {
  token: string;
  code: string;
  issuedAt: number;
  /** A little before the real expiry, so a code that is about to die is never shown. */
  validUntil: number;
}

const RETRY_MS = 5_000;

/** The visitor's short-lived QR and 6-digit code. Replaced about every 45 seconds. */
export function ScanCode() {
  const { t } = useI18n();
  const issue = useServerFn(issueScanToken);
  const issueRef = useRef(issue);
  issueRef.current = issue;
  const [issued, setIssued] = useState<Issued | null>(null);
  const [problem, setProblem] = useState<"offline" | "failed" | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const busy = useRef(false);
  const lastTry = useRef(0);

  const refresh = useCallback(async () => {
    if (busy.current) return;
    busy.current = true;
    lastTry.current = Date.now();
    try {
      if (!navigator.onLine) {
        setProblem("offline");
        return;
      }
      const result = await issueRef.current();
      const at = Date.now();
      setIssued({
        token: result.token,
        code: result.code,
        issuedAt: at,
        validUntil: at + result.ttlSeconds * 1000 - 3_000,
      });
      setProblem(null);
    } catch {
      setProblem(navigator.onLine ? "failed" : "offline");
    } finally {
      busy.current = false;
    }
  }, []);

  useEffect(() => {
    void refresh();
    const tick = window.setInterval(() => setNow(Date.now()), 500);
    const online = () => void refresh();
    const offline = () => setProblem("offline");
    window.addEventListener("online", online);
    window.addEventListener("offline", offline);
    return () => {
      window.clearInterval(tick);
      window.removeEventListener("online", online);
      window.removeEventListener("offline", offline);
    };
  }, [refresh]);

  // Replace the code when it is due, and keep retrying quietly after a failure.
  useEffect(() => {
    if (document.visibilityState !== "visible") return;
    const due = issued ? now - issued.issuedAt >= QR_REFRESH_MS : true;
    if (due && now - lastTry.current >= RETRY_MS) void refresh();
  }, [now, issued, refresh]);

  const valid = issued !== null && now <= issued.validUntil;
  const secondsLeft = issued ? Math.max(0, Math.ceil((issued.issuedAt + QR_REFRESH_MS - now) / 1000)) : 0;
  const problemText = problem === "offline" ? t("codeOffline") : t("codeRefreshFailed");

  return (
    <section className="rounded-2xl border bg-card p-5 text-center shadow-soft" aria-label={t("scanCodeLabel")}>
      {valid ? (
        <>
          <div
            key={issued.token}
            className="mx-auto w-fit animate-pop rounded-2xl border bg-background p-4 text-foreground shadow-soft"
          >
            <QRCodeSVG
              value={issued.token}
              size={232}
              level="M"
              fgColor="currentColor"
              bgColor="transparent"
              title={t("scanCodeLabel")}
              data-testid="scan-qr"
              className="h-auto w-full max-w-[232px]"
            />
          </div>
          <div className="mt-4 flex items-center justify-center gap-3">
            <ProgressRing value={secondsLeft / (QR_REFRESH_MS / 1000)} size={48} stroke={5} steady>
              <span className="text-sm font-bold" data-testid="scan-countdown">
                {secondsLeft}
              </span>
            </ProgressRing>
            <span className="text-muted-foreground">{t("codeRefreshIn", { n: secondsLeft })}</span>
          </div>
          <p className="mt-4 text-sm text-muted-foreground">{t("sixDigitCode")}</p>
          <bdi
            dir="ltr"
            data-testid="scan-code"
            className="block text-4xl font-extrabold tracking-[0.18em] text-primary"
          >
            {formatCode(issued.code)}
          </bdi>
          <p className="mt-3 font-semibold text-foreground">{t("showToAmbassador")}</p>
          {problem && (
            <p role="status" className="mt-3 text-destructive">
              {problemText}
            </p>
          )}
        </>
      ) : problem ? (
        <div role="status" className="flex flex-col items-center gap-4 py-8">
          <span className="flex size-16 items-center justify-center rounded-full border-2 border-gold text-secondary">
            <WifiOff className="size-7" aria-hidden="true" />
          </span>
          <p className="max-w-xs text-foreground">
            {issued ? `${t("codeExpired")} ` : ""}
            {problemText}
          </p>
          <button
            type="button"
            onClick={() => void refresh()}
            className="tap-bounce inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-primary px-6 font-bold text-primary-foreground shadow-soft"
          >
            <RefreshCw className="size-5" aria-hidden="true" />
            {t("newCode")}
          </button>
        </div>
      ) : (
        <div role="status" className="flex flex-col items-center gap-4 py-4">
          <div className="size-[264px] max-w-full animate-pulse rounded-2xl bg-border" />
          <p className="text-muted-foreground">{t("codeGetting")}</p>
        </div>
      )}
    </section>
  );
}
