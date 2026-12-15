import type { CSSProperties } from "react";

import { sealTilt } from "@/lib/passport";
import { cn } from "@/lib/utils";

import { Glyph } from "./Glyph";

/** Ink texture shared by every seal. Render once per screen tree. */
export function InkFilter() {
  return (
    <svg aria-hidden="true" width="0" height="0" className="absolute">
      <defs>
        <filter id="beyond-ink" x="-10%" y="-10%" width="120%" height="120%">
          <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="4" result="noise" />
          <feDisplacementMap in="SourceGraphic" in2="noise" scale="3" result="pressed" />
          <feColorMatrix
            in="noise"
            type="matrix"
            values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -0.9 1.3"
            result="grain"
          />
          <feComposite in="pressed" in2="grain" operator="in" />
        </filter>
      </defs>
    </svg>
  );
}

const SIZES = { sm: "size-14", md: "size-20", lg: "size-36" } as const;

interface StampSealProps {
  glyph: string | null | undefined;
  /** Decides the tilt and ink colour, so a seal looks the same every time. */
  seed: string;
  /** False draws the faint dotted outline of a stamp not collected yet. */
  inked: boolean;
  size?: keyof typeof SIZES;
  /** Plays the stamp-press animation once. */
  pressing?: boolean;
  className?: string;
}

/** A round ink seal: double ring, one bold glyph, tilted slightly as if pressed by hand. */
export function StampSeal({ glyph, seed, inked, size = "md", pressing = false, className }: StampSealProps) {
  if (!inked) {
    return (
      <span
        className={cn(
          "inline-flex shrink-0 items-center justify-center rounded-full border-2 border-dashed border-muted-foreground/45 text-muted-foreground/45",
          SIZES[size],
          className,
        )}
      >
        <Glyph glyph={glyph} className="size-[42%]" strokeWidth={1.75} />
      </span>
    );
  }
  const tilt = sealTilt(seed);
  const style = { "--seal-tilt": `${tilt}deg`, transform: "rotate(var(--seal-tilt))" } as CSSProperties;
  return (
    <span
      style={style}
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center",
        tilt % 2 === 0 ? "text-primary" : "text-secondary",
        SIZES[size],
        pressing && "animate-stamp-press",
        className,
      )}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 100 100"
        className="absolute inset-0 size-full"
        fill="none"
        stroke="currentColor"
        style={{ filter: "url(#beyond-ink)" }}
      >
        <circle cx="50" cy="50" r="45" fill="currentColor" fillOpacity="0.07" strokeWidth="4" />
        <circle cx="50" cy="50" r="37" strokeWidth="1.75" />
      </svg>
      <Glyph glyph={glyph} className="relative size-[42%]" strokeWidth={2.25} style={{ filter: "url(#beyond-ink)" }} />
    </span>
  );
}
