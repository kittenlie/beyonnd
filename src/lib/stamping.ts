import type { DictKey, Lang } from "@/lib/i18n/dictionary";

/** Any shift is closed automatically at 10 hours. */
export const SHIFT_MAX_MS = 10 * 60 * 60 * 1000;
/** How long the green confirmation stays up before the camera returns. */
export const SUCCESS_SCREEN_MS = 2_000;
export const FAILURE_SCREEN_MS = 4_500;

/** Reasons the server gives for refusing a stamp. */
export const REDEEM_REASONS = [
  "expired",
  "used",
  "unknown",
  "mismatch",
  "already_stamped",
  "not_assigned",
  "no_shift",
  "place_not_live",
  "own_code",
  "locked",
  "not_staff",
] as const;
export type RedeemReason = (typeof REDEEM_REASONS)[number];
/** Reasons found on the phone, before the server is asked. */
export type ScanFailure = RedeemReason | "not_beyond" | "network";

export type RedeemResult =
  | {
      ok: true;
      stampId: string;
      firstName: string;
      beyondId: string;
      glyph: string | null;
      titleEn: string | null;
      titleAr: string | null;
    }
  | { ok: false; reason: RedeemReason };

export const FAILURE_MESSAGE: Record<ScanFailure, DictKey> = {
  expired: "failExpired",
  used: "failUsed",
  unknown: "failUnknown",
  mismatch: "failMismatch",
  already_stamped: "failAlready",
  not_assigned: "failNotAssigned",
  no_shift: "failNoShift",
  place_not_live: "failNotLive",
  own_code: "failOwnCode",
  locked: "failLocked",
  not_staff: "failNotAllowed",
  not_beyond: "failNotBeyond",
  network: "failNetwork",
};

export function toRedeemReason(value: unknown): RedeemReason {
  return REDEEM_REASONS.find((reason) => reason === value) ?? "unknown";
}

export const SHIFT_REASONS = ["not_assigned", "place_not_live", "guardian_needed", "not_staff"] as const;
export type ShiftReason = (typeof SHIFT_REASONS)[number];
export type ShiftResult = { ok: true } | { ok: false; reason: ShiftReason };
export const SHIFT_MESSAGE: Record<ShiftReason, DictKey> = {
  not_assigned: "failNotAssigned",
  place_not_live: "failNotLive",
  guardian_needed: "shiftErrGuardian",
  not_staff: "failNotAllowed",
};
export function toShiftReason(value: unknown): ShiftReason {
  return SHIFT_REASONS.find((reason) => reason === value) ?? "not_assigned";
}

const ID_CHARS = /^[A-HJKMNP-Z2-9]{4}$/;

/** Accepts "bnd-ab2c", "BND AB2C" or just "ab2c" and returns "BND-AB2C"; null when it cannot be a BEYOND ID. */
export function normalizeBeyondId(input: string): string | null {
  const compact = input.toUpperCase().replaceAll(/[^A-Z0-9]/g, "");
  const tail = compact.startsWith("BND") && compact.length === 7 ? compact.slice(3) : compact;
  return ID_CHARS.test(tail) ? `BND-${tail}` : null;
}

/** Six digits, with or without the space shown on the visitor's screen. */
export function normalizeCode(input: string): string | null {
  const digits = input.replaceAll(/\s/g, "");
  return /^\d{6}$/.test(digits) ? digits : null;
}

/** The QR holds 32 random bytes as base64url. Anything else is not a BEYOND code. */
export function isScanToken(text: string): boolean {
  return /^[A-Za-z0-9_-]{43}$/.test(text);
}

export function isShiftOver(startedAt: string, now: number): boolean {
  return now - new Date(startedAt).getTime() >= SHIFT_MAX_MS;
}

/** 3725000 ms -> "1:02:05". Never runs past the 10-hour limit. */
export function formatClock(ms: number): string {
  const total = Math.floor(Math.min(Math.max(ms, 0), SHIFT_MAX_MS) / 1000);
  const two = (n: number) => String(n).padStart(2, "0");
  return `${Math.floor(total / 3600)}:${two(Math.floor((total % 3600) / 60))}:${two(total % 60)}`;
}

export function hoursAndMinutes(seconds: number): { h: number; m: number } {
  const minutes = Math.floor(Math.max(seconds, 0) / 60);
  return { h: Math.floor(minutes / 60), m: minutes % 60 };
}

/** Western digits in both languages. */
export function formatTime(lang: Lang, iso: string): string {
  return new Intl.DateTimeFormat(lang === "ar" ? "ar-AE-u-nu-latn" : "en-GB", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}
