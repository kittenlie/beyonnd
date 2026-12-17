import { describe, expect, it } from "vitest";

import { directionsUrl, safeHttpUrl } from "@/lib/maps";

describe("safe map links", () => {
  it("allows HTTP(S) maps links and rejects unsafe schemes", () => {
    expect(safeHttpUrl("https://maps.google.com/example")).toContain("https://maps.google.com/");
    expect(safeHttpUrl("maps.apple.com/?q=Liwa")).toContain("https://maps.apple.com/");
    expect(safeHttpUrl("javascript:alert(1)")).toBeNull();
    expect(safeHttpUrl("data:text/html,hello")).toBeNull();
  });

  it("prefers validated coordinates for directions", () => {
    const url = directionsUrl({ name_en: "Liwa", area: "Al Dhafra", maps_url: null, latitude: 23.0, longitude: 53.0 });
    expect(url).toContain("google.com/maps/dir/");
    expect(url).toContain("23%2C53");
  });

  it("falls back to the business map link and then a search", () => {
    expect(directionsUrl({ name_en: "A business", area: "Liwa", maps_url: "https://maps.google.com/?q=Liwa", latitude: null, longitude: null })).toContain("maps.google.com");
    expect(directionsUrl({ name_en: "A business", area: "Liwa", maps_url: null, latitude: null, longitude: null })).toContain("maps/search/");
  });
});
