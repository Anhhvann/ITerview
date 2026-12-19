"use client";

import Link from "next/link";
import { ArrowRight, CheckCircle2, Circle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAppStore } from "@/core/store/app-store";

/** Shows where the learner is in the loop assess → study → interview → rebuild, and the one next thing to do. */
export function JourneyCard({ vi }: { vi: boolean }) {
  const { profile, interviewReports } = useAppStore();
  const a = profile.assessment;
  const track = a?.track ?? profile.targetTrack;
  const studied = profile.completedLessons.length > 0;
  const interviewed = !!a && interviewReports.some((r) => r.config.track === track && r.createdAt >= (a.history[0]?.at ?? a.updatedAt));
  const rebuilt = !!a?.history.some((h) => h.reason === "interview");
  const latest = interviewReports.find((r) => r.config.track === track);

  const steps = [
    { done: !!a?.placement, label: vi ? "Đánh giá đầu vào (test + CV)" : "Placement (test + CV)", href: "/onboarding", cta: vi ? "Làm đánh giá" : "Start assessment" },
    { done: studied, label: vi ? "Học theo lộ trình" : "Study the roadmap", href: `/roadmaps/${track}`, cta: vi ? "Mở lộ trình" : "Open roadmap" },
    { done: interviewed, label: vi ? "Phỏng vấn AI về phần còn yếu" : "AI interview on weak areas", href: "/interview?focus=assessment", cta: vi ? "Vào phỏng vấn" : "Start interview" },
    { done: rebuilt, label: vi ? "Cập nhật lộ trình theo kết quả" : "Rebuild roadmap from results", href: latest ? `/interview/${latest.sessionId}/report` : "/interview", cta: vi ? "Xem báo cáo và cập nhật" : "Open report" },
  ];
  const next = steps.find((s) => !s.done) ?? steps[2];

  return (
    <section className="surface-card p-5 sm:p-6" aria-label={vi ? "Hành trình của bạn" : "Your journey"}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-[15px] font-semibold text-[var(--text)]">{vi ? "Hành trình của bạn" : "Your journey"}</p>
          <p className="mt-0.5 text-[13px] text-[var(--text-secondary)]">
            {a?.weakAreas.length
              ? `${vi ? "Đang ưu tiên" : "Focusing on"}: ${a.weakAreas.slice(0, 3).map((w) => w.topic).join(", ")}`
              : vi ? "Bắt đầu bằng bài đánh giá đầu vào để có lộ trình riêng." : "Start with the placement assessment to get your own roadmap."}
          </p>
        </div>
        <Button asChild size="sm" className="rounded-full">
          <Link href={next.href}>{next.cta} <ArrowRight className="h-3.5 w-3.5" /></Link>
        </Button>
      </div>
      <ol className="mt-4 grid gap-2 sm:grid-cols-4">
        {steps.map((s, i) => (
          <li key={s.label} className={`flex items-start gap-2 rounded-[12px] border px-3 py-2.5 text-[13px] ${s === next ? "border-[var(--accent)] bg-[var(--accent-soft)]" : "border-[var(--border)]"}`}>
            {s.done ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#10b981]" aria-hidden="true" /> : <Circle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--muted)]" aria-hidden="true" />}
            <span className={s.done ? "text-[var(--text-secondary)]" : "font-medium text-[var(--text)]"}>{i + 1}. {s.label}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}
