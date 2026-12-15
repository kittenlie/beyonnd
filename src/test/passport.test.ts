import { describe, expect, it } from "vitest";

import { collectionProgress, newStampIds, paginate, QR_REFRESH_MS, sealTilt } from "@/lib/passport";
import { hashScanToken, newScanToken, newShortCode, TOKEN_TTL_SECONDS } from "@/lib/scan-token.server";

describe("passport", () => {
  it("puts six stamp slots on a page", () => {
    const pages = paginate(Array.from({ length: 14 }, (_, i) => i));
    expect(pages.map((page) => page.length)).toEqual([6, 6, 2]);
  });

  it("counts collection progress over live experiences only", () => {
    const links = [
      { collection_id: "oasis", experience_id: "a" },
      { collection_id: "oasis", experience_id: "b" },
      { collection_id: "oasis", experience_id: "paused" },
      { collection_id: "desert", experience_id: "c" },
    ];
    const progress = collectionProgress(links, new Set(["a", "b", "c"]), new Set(["a", "b"]));
    expect(progress.get("oasis")).toEqual({ done: 2, total: 2, complete: true });
    expect(progress.get("desert")).toEqual({ done: 0, total: 1, complete: false });
  });

  it("tilts a seal between -6 and 6 degrees, the same every time", () => {
    for (const id of ["a", "stamp-2", "e0000000-0000-4000-8000-000000000012"]) {
      expect(sealTilt(id)).toBeGreaterThanOrEqual(-6);
      expect(sealTilt(id)).toBeLessThanOrEqual(6);
      expect(sealTilt(id)).toBe(sealTilt(id));
    }
  });

  it("spots only the stamps that just arrived", () => {
    expect(newStampIds(new Set(["s1", "s2"]), ["s1", "s2", "s3"])).toEqual(["s3"]);
    expect(newStampIds(new Set(["s1"]), ["s1"])).toEqual([]);
  });
});

describe("scan token", () => {
  it("expires after 60 seconds and refreshes on screen about every 45", () => {
    expect(TOKEN_TTL_SECONDS).toBe(60);
    expect(QR_REFRESH_MS).toBe(45_000);
  });

  it("issues a 6-digit code and a random token stored only as a hash", async () => {
    expect(newShortCode()).toMatch(/^\d{6}$/);
    const token = newScanToken();
    expect(token.length).toBeGreaterThanOrEqual(43);
    expect(newScanToken()).not.toBe(token);
    const hash = await hashScanToken(token);
    expect(hash).toMatch(/^[0-9a-f]{64}$/);
    expect(hash).toBe(await hashScanToken(token));
  });
});

describe("next stop", () => {
  const places = [
    { id: "a", category: "oases", area: "liwa" },
    { id: "b", category: "oases", area: "liwa" },
    { id: "c", category: "islands", area: "dalma" },
    { id: "d", category: "food", area: "liwa" },
    { id: "e", category: "islands", area: "dalma" },
  ];
  it("suggests two unstamped places from a new category and area where possible", async () => {
    const { nextStops } = await import("@/lib/passport");
    expect(nextStops(places, new Set(["a"])).map((p) => p.id)).toEqual(["c", "d"]);
  });
  it("never suggests a stamped place and stops when nothing is left", async () => {
    const { nextStops } = await import("@/lib/passport");
    expect(nextStops(places, new Set(["a", "b", "c", "d"])).map((p) => p.id)).toEqual(["e"]);
    expect(nextStops(places, new Set(places.map((p) => p.id)))).toEqual([]);
  });
});

describe("translations", () => {
  it("shows the key instead of crashing when a text entry is missing", async () => {
    const { translate } = await import("@/lib/i18n/I18nProvider");
    expect(translate("ar", "notARealKey" as never, { n: 1 })).toBe("notARealKey");
  });
});
