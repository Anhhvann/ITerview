"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/common/empty-state";
import { SkeletonList } from "@/components/common/skeleton-card";
import { useI18n } from "@/core/i18n";
import { useAppStore } from "@/core/store/app-store";
import { InterviewReportView } from "./components/InterviewReportView";

/** Interim report route; Prompt 5 replaces the body with the full report page. */
export function InterviewReportLoader({ id }: { id: string }) {
  const { t } = useI18n();
  const router = useRouter();
  const { interviewReports, hydrated } = useAppStore();
  if (!hydrated) return <SkeletonList rows={4} />;
  const report = interviewReports.find((r) => r.sessionId === id);
  if (!report) {
    return (
      <EmptyState
        title={t("iv.report.notFound.title")}
        description={t("iv.report.notFound.desc")}
        action={<Button onClick={() => router.push("/interview")}>{t("iv.report.back")}</Button>}
      />
    );
  }
  return <InterviewReportView report={report} onRestart={() => router.push("/interview")} />;
}
