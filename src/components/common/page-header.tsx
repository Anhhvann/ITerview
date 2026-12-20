import React from "react";
import { cn } from "@/lib/utils";

/** Editorial masthead shared by app pages: mono eyebrow, serif title, rule underneath. */
export function PageHeader({
  title,
  description,
  eyebrow,
  actions,
  className,
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  eyebrow?: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
}) {
  return (
    <header
      className={cn(
        "mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border)] pb-5",
        className
      )}
    >
      <div className="min-w-0">
        {eyebrow && <p className="label-mono">{eyebrow}</p>}
        <h1 className={cn("font-display text-[34px] leading-[1.1] text-[var(--text)]", eyebrow && "mt-2")}>{title}</h1>
        {description && <p className="mt-2 max-w-2xl text-[14px] leading-relaxed text-[var(--text-secondary)]">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}
