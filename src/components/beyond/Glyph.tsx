import {
  Bird,
  Castle,
  Coffee,
  Compass,
  Fish,
  Landmark,
  Mountain,
  Sailboat,
  Shell,
  Stamp,
  Store,
  Sun,
  Tent,
  TreePalm,
  Waves,
  Wheat,
  type LucideIcon,
  type LucideProps,
} from "lucide-react";

const GLYPHS: Record<string, LucideIcon> = {
  Bird,
  Castle,
  Coffee,
  Compass,
  Fish,
  Landmark,
  Mountain,
  Sailboat,
  Shell,
  Store,
  Sun,
  Tent,
  TreePalm,
  Waves,
  Wheat,
};

export const GLYPH_NAMES = Object.keys(GLYPHS);

/** The bold glyph in the middle of a stamp, chosen by name. Unknown names get a plain stamp. */
export function Glyph({ glyph, ...props }: { glyph: string | null | undefined } & LucideProps) {
  const Icon = (glyph ? GLYPHS[glyph] : undefined) ?? Stamp;
  return <Icon aria-hidden="true" {...props} />;
}
