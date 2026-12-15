import { describe, expect, it } from "vitest";

import { dictionaries } from "@/lib/i18n/dictionary";
import {
  FAILURE_MESSAGE,
  SHIFT_MAX_MS,
  SHIFT_MESSAGE,
  formatClock,
  hoursAndMinutes,
  isScanToken,
  isShiftOver,
  normalizeBeyondId,
  normalizeCode,
  toRedeemReason,
} from "@/lib/stamping";

describe("typed codes", () => {
  it("reads a BEYOND ID however it is typed", () => {
    expect(normalizeBeyondId("bnd-ab2c")).toBe("BND-AB2C");
    expect(normalizeBeyondId(" BND AB2C ")).toBe("BND-AB2C");
    expect(normalizeBeyondId("ab2c")).toBe("BND-AB2C");
  });
  it("rejects look-alike characters and wrong lengths", () => {
    expect(normalizeBeyondId("BND-AB0C")).toBeNull();
    expect(normalizeBeyondId("BND-ABIC")).toBeNull();
    expect(normalizeBeyondId("BND-ABC")).toBeNull();
  });
  it("needs exactly six digits", () => {
    expect(normalizeCode("123 456")).toBe("123456");
    expect(normalizeCode("12345")).toBeNull();
    expect(normalizeCode("12345a")).toBeNull();
  });
  it("only sends BEYOND scan codes to the server", () => {
    expect(isScanToken("a".repeat(43))).toBe(true);
    expect(isScanToken("https://example.com")).toBe(false);
  });
});

describe("shifts", () => {
  it("end by themselves after 10 hours", () => {
    const start = "2026-12-15T06:00:00.000Z";
    const startMs = new Date(start).getTime();
    expect(SHIFT_MAX_MS).toBe(36_000_000);
    expect(isShiftOver(start, startMs + SHIFT_MAX_MS - 1)).toBe(false);
    expect(isShiftOver(start, startMs + SHIFT_MAX_MS)).toBe(true);
  });
  it("show a timer that stops at 10 hours", () => {
    expect(formatClock(3_725_000)).toBe("1:02:05");
    expect(formatClock(SHIFT_MAX_MS + 60_000)).toBe("10:00:00");
  });
  it("count hours and minutes of finished shifts", () => {
    expect(hoursAndMinutes(5 * 3600 + 30 * 60 + 59)).toEqual({ h: 5, m: 30 });
  });
});

describe("refusal reasons", () => {
  it("have a message in both languages", () => {
    for (const key of [...Object.values(FAILURE_MESSAGE), ...Object.values(SHIFT_MESSAGE)]) {
      expect(dictionaries.en[key]).toBeTruthy();
      expect(dictionaries.ar[key]).toBeTruthy();
    }
  });
  it("use the wording the organisers asked for", () => {
    expect(dictionaries.en[FAILURE_MESSAGE.expired]).toBe("Code expired, ask the visitor to refresh");
    expect(dictionaries.en[FAILURE_MESSAGE.already_stamped]).toBe("Already stamped here");
    expect(dictionaries.en[FAILURE_MESSAGE.not_assigned]).toBe("You’re not assigned to this place");
    expect(dictionaries.en[FAILURE_MESSAGE.locked]).toBe("Too many attempts, wait 5 minutes");
  });
  it("treat an unexpected answer as an unrecognised code", () => {
    expect(toRedeemReason("something-new")).toBe("unknown");
  });
});
