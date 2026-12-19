"use client";

import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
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

  const firstName = profile.name?.trim().split(/\s+/).pop();

  return (
    <section className="border border-[var(--border)] bg-[var(--surface)]" aria-label={vi ? "Hành trình của bạn" : "Your journey"}>
      <div className="flex flex-wrap items-end justify-between gap-5 p-5 sm:p-7">
        <div className="min-w-0 max-w-2xl">
          <p className="label-mono">{vi ? "Hành trình" : "Journey"}{firstName ? ` · ${firstName}` : ""}</p>
          <h1 className="font-display mt-2 text-[30px] leading-tight sm:text-[36px]">
            {vi ? "Tiếp theo: " : "Next: "}<span className="text-[var(--accent)]">{next.label.toLowerCase()}</span>
          </h1>
          {a?.weakAreas.length ? (
            <p className="mt-3 text-[13.5px] text-[var(--text-secondary)]">
              <span className="text-[var(--muted)]">{vi ? "Đang ưu tiên" : "Focusing on"} </span>
              {a.weakAreas.slice(0, 4).map((w, i) => (
                <span key={w.topic}>{i > 0 && <span className="px-1.5 text-[var(--border-strong)]">/</span>}{w.topic}</span>
              ))}
            </p>
          ) : (
            <p className="mt-3 text-[13.5px] text-[var(--text-secondary)]">
              {vi ? "Bắt đầu bằng bài đánh giá đầu vào để có lộ trình riêng." : "Start with the placement assessment to get your own roadmap."}
            </p>
          )}
        </div>
        <Button asChild className="h-10 px-4">
          <Link href={next.href}>{next.cta} <ArrowRight className="h-4 w-4" /></Link>
        </Button>
      </div>
      <ol className="grid grid-cols-2 border-t border-[var(--border)] sm:grid-cols-4">
        {steps.map((s, i) => {
          const current = s === next;
          return (
            <li key={s.label} className={`relative px-5 py-4 sm:px-7 ${i % 2 ? "border-l" : ""} ${i > 1 ? "border-t sm:border-t-0" : ""} ${i === 2 ? "sm:border-l" : ""} border-[var(--border)]`}>
              <span
                className="absolute inset-x-0 top-[-1px] h-[2px]"
                style={{ background: current ? "var(--accent)" : s.done ? "var(--text-secondary)" : "transparent" }}
                aria-hidden="true"
              />
              <p className="flex items-center gap-2 font-mono text-[11px] text-[var(--muted)]">
                {String(i + 1).padStart(2, "0")}
                {s.done ? <Check className="h-3 w-3 text-[var(--success)]" aria-label={vi ? "xong" : "done"} /> : current ? <span className="text-[var(--accent)]">{vi ? "đang làm" : "now"}</span> : null}
              </p>
              <p className={`mt-1 text-[13px] leading-snug ${current ? "font-medium text-[var(--text)]" : s.done ? "text-[var(--text-secondary)]" : "text-[var(--muted)]"}`}>{s.label}</p>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
