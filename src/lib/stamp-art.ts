/** Stable passport-stamp styling. A business may override any option; the rest is seeded by experience id. */
export const STAMP_SHAPES = ["circle", "oval", "rectangle", "postal", "triangle"] as const;
export const STAMP_INKS = ["burgundy", "blue", "green", "purple", "red"] as const;
export const STAMP_BORDERS = ["single", "double", "dashed"] as const;
export type StampShape = (typeof STAMP_SHAPES)[number];
export type StampInk = (typeof STAMP_INKS)[number];
export type StampBorder = (typeof STAMP_BORDERS)[number];

export interface StampChoices {
  shape?: string | null;
  ink?: string | null;
  border?: string | null;
}

export interface StampLook {
  shape: StampShape;
  ink: StampInk;
  border: StampBorder;
  tilt: number;
  strength: number;
  grain: 0 | 1 | 2;
}

export const STAMP_INK_VALUES: Record<StampInk, string> = {
  burgundy: "#682F38",
  blue: "#526E83",
  green: "#385C4C",
  purple: "#76627F",
  red: "#9C514B",
};

export function isStampShape(value: unknown): value is StampShape {
  return typeof value === "string" && (STAMP_SHAPES as readonly string[]).includes(value);
}
export function isStampInk(value: unknown): value is StampInk {
  return typeof value === "string" && (STAMP_INKS as readonly string[]).includes(value);
}
export function isStampBorder(value: unknown): value is StampBorder {
  return typeof value === "string" && (STAMP_BORDERS as readonly string[]).includes(value);
}

/** FNV-1a: deterministic across renders and browsers. */
export function hashSeed(text: string): number {
  let hash = 2166136261;
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function choose<T>(values: readonly T[], seed: string, salt: string): T {
  const value = values[hashSeed(`${seed}|${salt}`) % values.length];
  if (value === undefined) throw new Error("Stamp style requires a non-empty option list");
  return value;
}

export function stampLook(seed: string, choices: StampChoices = {}): StampLook {
  const tiltHash = hashSeed(`${seed}|tilt`);
  const degrees = 3 + (tiltHash % 11);
  const grain = hashSeed(`${seed}|grain`) % 3;
  return {
    shape: isStampShape(choices.shape) ? choices.shape : choose(STAMP_SHAPES, seed, "shape"),
    ink: isStampInk(choices.ink) ? choices.ink : choose(STAMP_INKS, seed, "ink"),
    border: isStampBorder(choices.border) ? choices.border : choose(STAMP_BORDERS, seed, "border"),
    tilt: (tiltHash & 1) === 0 ? degrees : -degrees,
    strength: 0.8 + (hashSeed(`${seed}|strength`) % 17) / 100,
    grain: grain === 0 ? 0 : grain === 1 ? 1 : 2,
  };
}

export function stampDateText(lang: "en" | "ar", iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat(lang === "ar" ? "ar-AE-u-nu-latn" : "en-GB", {
    day: "numeric", month: "short", year: "numeric",
  }).format(date).toUpperCase();
}
