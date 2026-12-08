"use client";

import { ErrorState } from "@/components/common/error-state";
import { useI18n } from "@/core/i18n";

/** Route-level error boundary for every platform page (keeps the shell, shows the reason, allows retry). */
export default function PlatformError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const { t } = useI18n();
  return <ErrorState title={t("dash.error.title")} detail={error.message} onRetry={reset} />;
}
