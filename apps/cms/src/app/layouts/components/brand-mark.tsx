import { cn } from "@/lib/utils";

/** Logo: a half sun on the horizon. */
export function BrandMark({ dark = false, className }: { dark?: boolean; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <svg viewBox="0 0 32 32" className="size-8" aria-hidden>
        <rect width="32" height="32" rx="7" fill={dark ? "#121A17" : "#1f2a26"} />
        <path d="M6 22h20" stroke="#F4A53A" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M10 22a6 6 0 0 1 12 0" fill="#F4A53A" />
      </svg>
      <span
        className={cn(
          "font-display text-xl font-extrabold tracking-[-0.03em]",
          dark ? "text-foreground" : "text-white",
        )}
      >
        StandUp
      </span>
    </span>
  );
}
