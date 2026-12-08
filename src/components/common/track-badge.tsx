import React from "react";
import { CareerLevel, ITTrackId } from "@/types";
import { LEVEL_META, TRACK_META } from "@/components/track/track-meta";
import { cn } from "@/lib/utils";

/** Flat badge: soft tint background, ink text, solid icon. */
export function TrackBadge({
  track,
  lang = "vi",
  className,
}: {
  track: ITTrackId;
  lang?: "vi" | "en";
  className?: string;
}) {
  const m = TRACK_META[track];
  const Icon = m.icon;
  return (
    <span
      className={cn("inline-flex items-center gap-1.5 rounded-[var(--r-sm)] px-2 py-0.5 text-[12px] font-medium", className)}
      style={{ background: m.soft, color: m.ink }}
    >
      <Icon strokeWidth={1.75} className="h-3.5 w-3.5" style={{ color: m.solid }} aria-hidden="true" />
      {m.short[lang]}
    </span>
  );
}

export function LevelBadge({
  level,
  lang = "vi",
  className,
}: {
  level: CareerLevel;
  lang?: "vi" | "en";
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-[var(--r-sm)] border border-[var(--border-strong)] bg-[var(--surface)] px-2 py-0.5 font-mono text-[12px] font-medium text-[var(--text-secondary)]",
        className
      )}
    >
      {LEVEL_META[level][lang]}
    </span>
  );
}
