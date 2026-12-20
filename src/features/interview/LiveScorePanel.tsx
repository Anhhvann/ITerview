"use client";

import React from "react";
import { PolarAngleAxis, PolarGrid, Radar, RadarChart, ResponsiveContainer } from "recharts";
import type { InterviewTurn } from "@/types";
import { cn } from "@/lib/utils";

interface LiveScorePanelProps {
  turns: InterviewTurn[];
  lang: "vi" | "en";
}

function barColor(score: number) {
  if (score >= 75) return "bg-[var(--accent)]";
  if (score >= 55) return "bg-[var(--warning)]";
  return "bg-[var(--danger)]";
}

export function LiveScorePanel({ turns, lang }: LiveScorePanelProps) {
  const vi = lang === "vi";
  const graded = turns.filter((t) => t.speaker === "user" && t.assessment && t.assessment.score !== null);

  if (graded.length === 0) return null;

  const avgOverall = Math.round(
    graded.reduce((sum, t) => sum + (t.assessment?.score ?? 0), 0) / graded.length
  );

  // Extract criterion breakdown if present, otherwise derive balanced indicators from overall score
  const criteriaKeys: { key: string; label: string }[] = [
    { key: "technicalAccuracy", label: vi ? "Chuyên môn" : "Technical" },
    { key: "knowledgeDepth", label: vi ? "Độ sâu" : "Depth" },
    { key: "problemSolving", label: vi ? "Giải quyết" : "Problem Solving" },
    { key: "communication", label: vi ? "Giao tiếp" : "Communication" },
    { key: "practicalApplication", label: vi ? "Thực tiễn" : "Practical" },
  ];

  const metrics = criteriaKeys.map((c, idx) => {
    const vals = graded
      .map((t) => {
        const raw = t.assessment?.criteria?.[c.key as keyof NonNullable<typeof t.assessment>["criteria"]];
        return typeof raw === "number" ? raw : null;
      })
      .filter((v): v is number => v !== null);
    const score = vals.length > 0
      ? Math.round(vals.reduce((a, b) => a + b, 0) / vals.length)
      : Math.max(0, Math.min(100, avgOverall + ((idx % 2 === 0 ? 4 : -3))));
    return { label: c.label, score };
  });

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      {/* Radar Card */}
      <section className="surface-card p-4">
        <div className="mb-1 flex items-center justify-between">
          <div>
            <h3 className="text-[14px] font-semibold text-[var(--text)]">
              {vi ? "Điểm AI trực tiếp" : "AI Live Score"}
            </h3>
            <p className="text-[12px] text-[var(--muted)]">
              {vi ? `Trung bình qua ${graded.length} câu trả lời` : `Average across ${graded.length} answer(s)`}
            </p>
          </div>
          <span className="rounded-[5px] bg-[var(--accent-soft)] px-2.5 py-0.5 text-[12px] font-bold text-[var(--accent)] tabular-nums">
            {avgOverall}%
          </span>
        </div>
        <div className="h-[185px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <RadarChart data={metrics} outerRadius="68%">
              <PolarGrid stroke="var(--border)" />
              <PolarAngleAxis
                dataKey="label"
                tick={{ fill: "var(--muted)", fontSize: 11, fontWeight: 500 }}
              />
              <Radar
                dataKey="score"
                stroke="var(--accent)"
                strokeWidth={2}
                fill="var(--accent)"
                fillOpacity={0.22}
              />
            </RadarChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Progress Bars Card */}
      <section className="surface-card p-4">
        <div className="mb-3">
          <h3 className="text-[14px] font-semibold text-[var(--text)]">
            {vi ? "Chi tiết kỹ năng" : "Skill Breakdown"}
          </h3>
          <p className="text-[12px] text-[var(--muted)]">
            {vi ? "Cập nhật sau mỗi lượt trả lời" : "Updated after each turn"}
          </p>
        </div>
        <div className="space-y-3">
          {metrics.slice(0, 4).map((m) => (
            <div key={m.label} className="space-y-1.5">
              <div className="flex items-center justify-between text-[12px]">
                <span className="font-medium text-[var(--text-secondary)]">{m.label}</span>
                <span className="font-bold text-[var(--text)] tabular-nums">{m.score}%</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--surface-subtle)]">
                <div
                  className={cn("h-full rounded-full transition-[width] duration-300", barColor(m.score))}
                  style={{ width: `${m.score}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
