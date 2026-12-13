import React from "react";
import { ArrowDownRight, ArrowUpRight, Minus, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/** Tiny dependency-free sparkline (values oldest → newest). */
function Sparkline({ data, color }: { data: number[]; color: string }) {
  if (data.length < 2) return null;
  const w = 96;
  const h = 32;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const span = max - min || 1;
  const pts = data.map((v, i) => [(i / (data.length - 1)) * w, h - 3 - ((v - min) / span) * (h - 8)] as const);
  const line = pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
  const id = `sp-${data.join("-")}`;
  const last = pts[pts.length - 1];
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden="true" className="overflow-visible">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.3" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={`${line} L${w},${h} L0,${h} Z`} fill={`url(#${id})`} />
      <path d={line} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={last[0]} cy={last[1]} r="3" fill={color} />
    </svg>
  );
}

export function StatCard({
  label,
  value,
  unit,
  delta,
  hint,
  icon: Icon,
  color = "var(--accent)",
  spark,
  className,
}: {
  label: string;
  value: string | number;
  unit?: string;
  /** Positive = improvement. Omit when there is nothing to compare against. */
  delta?: number;
  hint?: string;
  icon?: LucideIcon;
  color?: string;
  spark?: number[];
  className?: string;
}) {
  const DeltaIcon = delta === undefined || delta === 0 ? Minus : delta > 0 ? ArrowUpRight : ArrowDownRight;
  const tone =
    delta === undefined || delta === 0
      ? "text-[var(--muted)]"
      : delta > 0
        ? "text-[var(--success)]"
        : "text-[var(--danger)]";
  return (
    <div className={cn("surface-card card-lift group relative overflow-hidden p-4", className)}>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -right-8 -top-8 h-24 w-24 rounded-full opacity-[0.12] blur-2xl transition-opacity group-hover:opacity-25"
        style={{ background: color }}
      />
      <div className="flex items-start justify-between gap-2">
        <p className="text-[13px] font-medium text-[var(--muted)]">{label}</p>
        {Icon && (
          <span
            className="grid h-8 w-8 shrink-0 place-items-center rounded-[10px]"
            style={{ background: `color-mix(in srgb, ${color} 14%, transparent)`, color }}
          >
            <Icon strokeWidth={1.75} className="h-4 w-4" aria-hidden="true" />
          </span>
        )}
      </div>
      <div className="mt-2 flex items-end justify-between gap-2">
        <p className="flex items-baseline gap-1 font-mono text-[32px] font-semibold leading-none tracking-tight text-[var(--text)]">
          {value}
          {unit && <span className="text-[14px] font-normal text-[var(--muted)]">{unit}</span>}
        </p>
        {spark && <Sparkline data={spark} color={color} />}
      </div>
      {(delta !== undefined || hint) && (
        <p className={cn("mt-3 flex items-center gap-1 truncate text-[12px]", tone)}>
          {delta !== undefined && (
            <>
              <DeltaIcon strokeWidth={1.75} className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="font-mono">{delta > 0 ? `+${delta}` : delta}</span>
            </>
          )}
          {hint && <span className="truncate text-[var(--muted)]">{hint}</span>}
        </p>
      )}
    </div>
  );
}
