import { describe, expect, it } from "vitest";

import { STAMP_BORDERS, STAMP_INKS, STAMP_SHAPES, isStampBorder, isStampInk, isStampShape, stampDateText, stampLook } from "@/lib/stamp-art";

describe("passport stamp design", () => {
  it("uses a stable style for the same experience", () => {
    expect(stampLook("experience-123")).toEqual(stampLook("experience-123"));
    expect(stampLook("experience-123").tilt).toBeGreaterThanOrEqual(-13);
    expect(stampLook("experience-123").tilt).toBeLessThanOrEqual(13);
  });

  it("uses valid design options and respects business choices", () => {
    const look = stampLook("experience-456", { shape: "postal", ink: "green", border: "double" });
    expect(look.shape).toBe("postal");
    expect(look.ink).toBe("green");
    expect(look.border).toBe("double");
    expect(STAMP_SHAPES).toContain(look.shape);
    expect(STAMP_INKS).toContain(look.ink);
    expect(STAMP_BORDERS).toContain(look.border);
  });

  it("rejects unknown options and falls back to deterministic defaults", () => {
    const fallback = stampLook("experience-789");
    expect(stampLook("experience-789", { shape: "hexagon", ink: "neon", border: "glow" })).toEqual(fallback);
    expect(isStampShape("hexagon")).toBe(false);
    expect(isStampInk("neon")).toBe(false);
    expect(isStampBorder("glow")).toBe(false);
  });

  it("formats valid collection dates and safely rejects invalid dates", () => {
    expect(stampDateText("en", "2026-12-18T10:00:00.000Z")).toContain("2026");
    expect(stampDateText("ar", "2026-12-18T10:00:00.000Z")).toContain("2026");
    expect(stampDateText("en", "not-a-date")).toBe("");
  });
});
