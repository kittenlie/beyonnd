import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useRef, useState } from "react";

import { useI18n } from "@/lib/i18n/I18nProvider";
import { localized } from "@/lib/passport";
import { openShiftQueryOptions } from "@/lib/staff";
import { formatClock, isShiftOver } from "@/lib/stamping";
import { endShift } from "@/lib/stamps.functions";

const CONFIRM_MS = 3_000;

/** The green "On shift" bar: place, running timer and End shift. Ends the shift by itself at 10 hours. */
export function ShiftBar({ userId }: { userId: string }) {
  const { t, lang } = useI18n();
  const queryClient = useQueryClient();
  const { data: shift } = useQuery(openShiftQueryOptions(userId));
  const endFn = useServerFn(endShift);
  const [now, setNow] = useState(() => Date.now());
  const [confirming, setConfirming] = useState(false);
  const autoEnded = useRef<string | null>(null);

  const end = useMutation({
    mutationFn: () => endFn(),
    onSettled: () => {
      setConfirming(false);
      return queryClient.invalidateQueries({ queryKey: ["staff"] });
    },
  });
  const endRef = useRef(end.mutate);
  endRef.current = end.mutate;

  useEffect(() => {
    if (!shift) return;
    const tick = window.setInterval(() => setNow(Date.now()), 1_000);
    return () => window.clearInterval(tick);
  }, [shift]);

  useEffect(() => {
    if (!confirming) return;
    const timer = window.setTimeout(() => setConfirming(false), CONFIRM_MS);
    return () => window.clearTimeout(timer);
  }, [confirming]);

  const over = shift ? isShiftOver(shift.started_at, now) : false;
  useEffect(() => {
    if (!shift || !over || autoEnded.current === shift.id) return;
    autoEnded.current = shift.id;
    endRef.current();
  }, [shift, over]);

  if (!shift || over) return null;
  const place = localized(lang, shift.experience?.title_en, shift.experience?.title_ar).text;

  return (
    <div
      data-testid="shift-bar"
      className="mb-5 grid animate-card-in grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-2xl bg-success p-3 ps-4 text-success-foreground shadow-soft print:hidden"
    >
      <div className="min-w-0">
        <p className="flex items-center gap-2 font-bold">
          <span className="size-2.5 shrink-0 animate-pulse rounded-full bg-current" aria-hidden="true" />
          <span className="truncate">{t("onShift")}</span>
          <bdi
            dir="ltr"
            role="timer"
            aria-label={t("shiftTimer")}
            className="shrink-0 tabular-nums"
            data-testid="shift-timer"
          >
            {formatClock(now - new Date(shift.started_at).getTime())}
          </bdi>
        </p>
        {place && <p className="truncate text-sm opacity-90">{place}</p>}
      </div>
      <button
        type="button"
        disabled={end.isPending}
        onClick={() => (confirming ? end.mutate() : setConfirming(true))}
        className="tap-bounce inline-flex min-h-11 shrink-0 items-center justify-center rounded-full bg-background px-4 font-bold text-foreground disabled:opacity-60"
      >
        {end.isPending ? t("working") : t(confirming ? "endShiftConfirm" : "endShift")}
      </button>
    </div>
  );
}
