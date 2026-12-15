import { describe, expect, it } from "vitest";

import { stampSeries, summarizeFeedback, type FeedbackRow } from "@/lib/feedback";
import { MIN_RESPONSES, REFRESH_MS, canRefresh, cleanThemes, themeCount } from "@/lib/insights";

const row = (over: Partial<FeedbackRow>): FeedbackRow => ({
  id: "x",
  rating: null,
  enjoyed_tags: [],
  improve_tags: [],
  comment: null,
  would_return: null,
  submitted_on: "2026-12-10",
  ...over,
});

describe("business dashboard numbers", () => {
  it("average rating and return intent each carry their own n", () => {
    const summary = summarizeFeedback([
      row({ id: "a", rating: 5, would_return: "yes" }),
      row({ id: "b", rating: 4 }),
      row({ id: "c", would_return: "maybe", comment: " Nice " }),
    ]);
    expect(summary.count).toBe(3);
    expect(summary.ratingAvg).toBe(4.5);
    expect(summary.ratingN).toBe(2);
    expect(summary.returnN).toBe(2);
    expect(summary.returnYes).toBe(1);
    expect(summary.comments).toEqual([{ id: "c", text: "Nice", date: "2026-12-10" }]);
  });
  it("counts chips once per response, most chosen first", () => {
    const summary = summarizeFeedback([
      row({ enjoyed_tags: ["quality", "hospitality"] }),
      row({ enjoyed_tags: ["hospitality", "hospitality"], improve_tags: ["signage"] }),
    ]);
    expect(summary.enjoyed).toEqual([
      { id: "hospitality", n: 2 },
      { id: "quality", n: 1 },
    ]);
    expect(summary.improve).toEqual([{ id: "signage", n: 1 }]);
  });
  it("shows the last 7 days and the all-time total", () => {
    const series = stampSeries(
      [
        { day: "2026-12-15", stamps: 2 },
        { day: "2026-12-09", stamps: 1 },
        { day: "2026-12-01", stamps: 4 },
      ],
      new Date("2026-12-15T10:00:00Z"),
    );
    expect(series.last7.map((d) => d.n)).toEqual([1, 0, 0, 0, 0, 0, 2]);
    expect(series.last7Total).toBe(3);
    expect(series.total).toBe(7);
  });
});

describe("AI summary rules", () => {
  it("runs from 5 responses and refreshes once per hour", () => {
    expect(MIN_RESPONSES).toBe(5);
    const at = "2026-12-15T10:00:00.000Z";
    const start = new Date(at).getTime();
    expect(canRefresh(null, start)).toBe(true);
    expect(canRefresh(at, start + REFRESH_MS - 1)).toBe(false);
    expect(canRefresh(at, start + REFRESH_MS)).toBe(true);
  });
  it("ignores response ids that do not exist and drops themes left empty", () => {
    const themes = cleanThemes(
      {
        themes: [
          { label: "Warm welcome", type: "praise", response_ids: ["r1", "r9", "r1"], try_this: "ignored for praise" },
          { label: "Made up", type: "suggestion", response_ids: ["r7"], try_this: "x" },
          { label: "Signs", type: "suggestion", response_ids: ["r2"], try_this: "Add a sign at the road" },
        ],
      },
      new Set(["r1", "r2"]),
    );
    expect(themes).toEqual([
      { label: "Warm welcome", type: "praise", responseIds: ["r1"], tip: null },
      { label: "Signs", type: "suggestion", responseIds: ["r2"], tip: "Add a sign at the road" },
    ]);
  });
  it("never shows a number written by the model", () => {
    const themes = cleanThemes(
      {
        themes: [
          { label: "80% loved it", type: "praise", response_ids: ["r1"], try_this: null },
          { label: "Signs", type: "suggestion", response_ids: ["r1"], try_this: "3 visitors want signs" },
        ],
      },
      new Set(["r1"]),
    );
    expect(themes).toEqual([{ label: "Signs", type: "suggestion", responseIds: ["r1"], tip: null }]);
  });
  it("rejects output that is not the agreed shape", () => {
    expect(cleanThemes("themes", new Set())).toBeNull();
    expect(cleanThemes({ themes: [{ label: "x", type: "other", response_ids: [] }] }, new Set())).toBeNull();
  });
  it("counts a theme from the responses that still exist", () => {
    expect(themeCount({ label: "a", type: "praise", responseIds: ["1", "2", "3"], tip: null }, new Set(["1", "3"]))).toBe(2);
  });
});
