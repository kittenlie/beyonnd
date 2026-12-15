import { cn } from "@/lib/utils";

/** BEYOND wordmark: the O is an open ring with a gap at the top right. Always reads left to right. */
export function Wordmark({ className }: { className?: string }) {
  return (
    <span
      role="img"
      aria-label="BEYOND"
      dir="ltr"
      style={{ fontFamily: "Manrope, sans-serif" }}
      className={cn("inline-flex items-center font-extrabold tracking-[0.28em] leading-none", className)}
    >
      <span aria-hidden="true">BEY</span>
      <svg
        aria-hidden="true"
        viewBox="0 0 100 100"
        className="mx-[0.06em] me-[0.34em] h-[0.76em] w-[0.76em] shrink-0"
        fill="none"
      >
        <circle
          cx="50"
          cy="50"
          r="41"
          stroke="currentColor"
          strokeWidth="17"
          strokeDasharray="225.6 32"
          transform="rotate(-23 50 50)"
        />
      </svg>
      <span aria-hidden="true" className="-me-[0.28em]">
        ND
      </span>
    </span>
  );
}

/** Arabic wordmark. */
export function WordmarkAr({ className }: { className?: string }) {
  return (
    <span
      lang="ar"
      dir="rtl"
      style={{ fontFamily: '"IBM Plex Sans Arabic", sans-serif' }}
      className={cn("font-bold leading-none", className)}
    >
      بيوند
    </span>
  );
}
