import React from "react";
import { Inbox, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/** Always say what happens next: pass an `action` (usually a link or button). */
export function EmptyState({
  icon: Icon = Inbox,
  title,
  description,
  action,
  className,
}: {
  icon?: LucideIcon;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center rounded-[var(--r-md)] border border-dashed border-[var(--border-strong)] bg-[var(--surface)] px-6 py-12 text-center",
        className
      )}
    >
      <Icon strokeWidth={1.5} className="h-8 w-8 text-[var(--muted)]" aria-hidden="true" />
      <h2 className="mt-3 text-[16px] font-semibold text-[var(--text)]">{title}</h2>
      {description && <p className="mt-1 max-w-md text-[14px] text-[var(--text-secondary)]">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
