"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAppStore } from "@/core/store/app-store";
import { applyInterview, newAssessment, weakFromInterview } from "@/core/journey/assessment";
import { buildJourneyRoadmap } from "@/core/journey/roadmap-client";
import type { InterviewReport } from "@/types";

/** Closes the loop: the interview's weak competencies flow back into the assessment and the roadmap is rebuilt. */
export function RebuildRoadmapCard({ report }: { report: InterviewReport }) {
  const router = useRouter();
  const { authUser, profile, updateProfile, aiConfig } = useAppStore();
  const [state, setState] = useState<"idle" | "busy" | "done" | "error">("idle");
  const vi = report.config.language !== "en";
  const prev = profile.assessment?.track === report.config.track ? profile.assessment : newAssessment(report.config.track, report.config.level);
  const applied = prev.interview?.sessionId === report.sessionId;
  const weak = weakFromInterview(report).map((w) => w.topic);

  if (report.competencyResults?.noScore) return null;

  const run = async () => {
    setState("busy");
    const next = applyInterview(prev, report);
    updateProfile({ assessment: next });
    try {
      await buildJourneyRoadmap({ assessment: next, userId: authUser?.id, aiConfig, skills: profile.skills, completedLessons: profile.completedLessons });
      setState("done");
    } catch {
      setState("error");
    }
  };

  return (
    <div className="mt-4 rounded-[14px] border border-[var(--accent-border)] bg-[var(--accent-soft)] p-4 print:hidden">
      <p className="text-[14px] font-semibold text-[var(--text)]">
        {vi ? "Cập nhật lộ trình theo buổi phỏng vấn này" : "Update your roadmap from this interview"}
      </p>
      <p className="mt-1 text-[13px] text-[var(--text-secondary)]">
        {weak.length
          ? (vi ? `Các phần còn yếu sẽ được đưa lên đầu lộ trình: ${weak.slice(0, 4).join(", ")}. Module bạn đã học xong được giữ lại.`
            : `Weak areas move to the top of the roadmap: ${weak.slice(0, 4).join(", ")}. Finished modules are kept.`)
          : (vi ? "Buổi này không có phần nào dưới ngưỡng; lộ trình sẽ bỏ các phần bạn đã làm tốt và chuyển sang phần tiếp theo."
            : "Nothing fell below the bar; the roadmap drops what you did well and moves on.")}
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        {state === "done" ? (
          <Button size="sm" className="rounded-full" onClick={() => router.push(`/roadmaps/${report.config.track}`)}>
            {vi ? "Xem lộ trình mới" : "Open the new roadmap"}
          </Button>
        ) : (
          <Button size="sm" className="rounded-full" disabled={state === "busy"} onClick={() => void run()}>
            {state === "busy" ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" /> : <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />}
            {state === "busy" ? (vi ? "Đang dựng lại lộ trình…" : "Rebuilding…") : applied ? (vi ? "Dựng lại lần nữa" : "Rebuild again") : (vi ? "Dựng lại lộ trình" : "Rebuild roadmap")}
          </Button>
        )}
      </div>
      {state === "error" && (
        <p role="alert" className="mt-2 text-[12.5px] text-[var(--danger)]">
          {vi ? "Đã lưu kết quả vào đánh giá nhưng AI chưa dựng xong lộ trình. Thử lại sau ít phút." : "Saved to your assessment, but the roadmap was not rebuilt. Try again shortly."}
        </p>
      )}
    </div>
  );
}
