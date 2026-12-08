import React from "react";
import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";
import { cn } from "@/lib/utils";

export function StatCard({
  label,
  value,
  unit,
  delta,
  hint,
  className,
}: {
  label: string;
  value: string | number;
  unit?: string;
  /** Positive = improvement. Omit when there is nothing to compare against. */
  delta?: number;
  hint?: string;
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
    <div className={cn("surface-card p-4", className)}>
      <p className="text-[13px] text-[var(--muted)]">{label}</p>
      <p className="mt-1 flex items-baseline gap-1 font-mono text-[30px] font-semibold leading-none tracking-tight text-[var(--text)]">
        {value}
        {unit && <span className="text-[14px] font-normal text-[var(--muted)]">{unit}</span>}
      </p>
      {(delta !== undefined || hint) && (
        <p className={cn("mt-2 flex items-center gap-1 text-[12px]", tone)}>
          {delta !== undefined && (
            <>
              <DeltaIcon strokeWidth={1.75} className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="font-mono">{delta > 0 ? `+${delta}` : delta}</span>
            </>
          )}
          {hint && <span className="text-[var(--muted)]">{hint}</span>}
        </p>
      )}
    </div>
  );
}
