import { useEffect, useState, type ReactNode } from "react";

import { cn } from "@/lib/utils";

interface ProgressRingProps {
  /** 0 to 1. */
  value: number;
  size?: number;
  stroke?: number;
  /** A countdown moves steadily instead of easing in. */
  steady?: boolean;
  className?: string;
  children?: ReactNode;
}

/** A gold ring that fills as progress grows. */
export function ProgressRing({ value, size = 96, stroke = 8, steady = false, className, children }: ProgressRingProps) {
  const [shown, setShown] = useState(steady ? value : 0);
  useEffect(() => {
    setShown(Math.min(1, Math.max(0, value)));
  }, [value]);
  const radius = (size - stroke) / 2;
  const length = 2 * Math.PI * radius;
  return (
    <span
      className={cn("relative inline-flex shrink-0 items-center justify-center", className)}
      style={{ width: size, height: size }}
    >
      <svg aria-hidden="true" width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" strokeWidth={stroke} className="stroke-border" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={length}
          strokeDashoffset={length * (1 - shown)}
          className={cn(
            "stroke-gold transition-[stroke-dashoffset]",
            steady ? "duration-500 ease-linear" : "duration-700 ease-out",
          )}
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center">{children}</span>
    </span>
  );
}
