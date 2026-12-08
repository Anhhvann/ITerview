"use client";

import React from "react";
import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/core/i18n";
import { cn } from "@/lib/utils";

/** Shows the real reason from the API (`detail`) and a retry button. */
export function ErrorState({
  title,
  detail,
  onRetry,
  className,
}: {
  title?: string;
  detail?: string;
  onRetry?: () => void;
  className?: string;
}) {
  const { t } = useI18n();
  return (
    <div
      role="alert"
      className={cn(
        "flex flex-col items-center rounded-[var(--r-md)] border border-[var(--danger-border)] bg-[var(--danger-bg)] px-6 py-10 text-center",
        className
      )}
    >
      <AlertTriangle strokeWidth={1.5} className="h-8 w-8 text-[var(--danger)]" aria-hidden="true" />
      <h2 className="mt-3 text-[16px] font-semibold text-[var(--text)]">{title ?? t("common.errorTitle")}</h2>
      {detail && <p className="mt-1 max-w-md break-words text-[14px] text-[var(--text-secondary)]">{detail}</p>}
      {onRetry && (
        <Button variant="outline" className="mt-5" onClick={onRetry}>
          {t("common.retry")}
        </Button>
      )}
    </div>
  );
}
