import { Heart, Sparkles } from "lucide-react";
import type { CSSProperties } from "react";

import { cn } from "@/lib/utils";

const PIECES = [
  { x: -70, drift: -46, spin: -28, delay: 0, size: 22, heart: true },
  { x: -34, drift: -18, spin: 18, delay: 120, size: 16, heart: false },
  { x: 0, drift: 6, spin: -12, delay: 40, size: 28, heart: true },
  { x: 36, drift: 24, spin: 26, delay: 200, size: 16, heart: false },
  { x: 68, drift: 48, spin: 30, delay: 80, size: 22, heart: true },
  { x: -52, drift: -30, spin: 14, delay: 320, size: 14, heart: true },
  { x: 18, drift: 14, spin: -22, delay: 380, size: 18, heart: true },
  { x: 54, drift: 34, spin: -16, delay: 460, size: 14, heart: false },
  { x: -14, drift: -8, spin: 24, delay: 540, size: 20, heart: true },
] as const;

/** A small burst of hearts and sparkles for an achievement. Decoration only. */
export function Celebration({ onDark = false, className }: { onDark?: boolean; className?: string }) {
  return (
    <span aria-hidden="true" className={cn("pointer-events-none absolute inset-0 z-10", className)}>
      {PIECES.map((piece, index) => {
        const Icon = piece.heart ? Heart : Sparkles;
        const style = {
          marginLeft: piece.x - piece.size / 2,
          "--drift": `${piece.drift}px`,
          "--spin": `${piece.spin}deg`,
          animationDelay: `${piece.delay}ms`,
        } as CSSProperties;
        return (
          <span key={index} style={style} className="absolute top-1/2 left-1/2 animate-float-heart opacity-0">
            <Icon
              width={piece.size}
              height={piece.size}
              className={cn(piece.heart ? (onDark ? "text-card" : "text-primary") : "text-gold", piece.heart && "fill-current")}
            />
          </span>
        );
      })}
    </span>
  );
}
