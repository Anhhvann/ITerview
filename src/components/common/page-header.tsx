import React from "react";
import { cn } from "@/lib/utils";

export function PageHeader({
  title,
  description,
  actions,
  className,
}: {
  title: string;
  description?: string;
  actions?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "mb-6 flex flex-wrap items-start justify-between gap-4 border-l-[3px] border-[var(--track)] pl-4",
        className
      )}
    >
      <div className="min-w-0">
        <h1 className="text-[22px] font-bold leading-tight tracking-tight text-[var(--text)]">{title}</h1>
        {description && <p className="mt-1 max-w-2xl text-[14px] text-[var(--text-secondary)]">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
    </div>
  );
}
