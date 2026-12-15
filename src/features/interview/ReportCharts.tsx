"use client";

import React from "react";
import { PolarAngleAxis, PolarGrid, Radar, RadarChart, ResponsiveContainer } from "recharts";
import { ScoreRing } from "@/components/common/score-ring";

export interface CriterionMetric {
  key: string;
  label: string;
  score: number;
}

function ringColor(score: number) {
  if (score >= 72) return "#10b981";
  if (score >= 58) return "#f97316";
  return "#ef4444";
}

export function ReportScoreRings({
  items,
  title,
  emptyLabel,
}: {
  items: CriterionMetric[];
  title: string;
  emptyLabel: string;
}) {
  const top4 = items.slice(0, 4);
  return (
    <section className="surface-card flex flex-col justify-between p-5 print:break-inside-avoid">
      <h2 className="mb-4 text-[15px] font-semibold text-[var(--text)]">{title}</h2>
      {top4.length === 0 ? (
        <p className="py-8 text-center text-[13px] text-[var(--muted)]">{emptyLabel}</p>
      ) : (
        <div className="grid grid-cols-2 gap-4">
          {top4.map((item) => (
            <div key={item.key} className="flex flex-col items-center text-center">
              <ScoreRing
                score={item.score}
                size={76}
                strokeWidth={7}
                label=""
                showPercent
                color={ringColor(item.score)}
              />
              <p className="mt-2 line-clamp-1 text-[12px] font-semibold text-[var(--text-secondary)]">
                {item.label}
              </p>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

export function ReportRadarCard({
  items,
  title,
  subtitle,
  emptyLabel,
}: {
  items: CriterionMetric[];
  title: string;
  subtitle?: string;
  emptyLabel: string;
}) {
  return (
    <section className="surface-card flex flex-col p-5 print:break-inside-avoid">
      <div className="mb-2">
        <h2 className="text-[15px] font-semibold text-[var(--text)]">{title}</h2>
        {subtitle && <p className="text-[12px] text-[var(--muted)]">{subtitle}</p>}
      </div>
      {items.length < 3 ? (
        <p className="py-10 text-center text-[13px] text-[var(--muted)]">{emptyLabel}</p>
      ) : (
        <div className="h-[215px] w-full flex-1">
          <ResponsiveContainer width="100%" height="100%">
            <RadarChart data={items} outerRadius="68%">
              <PolarGrid stroke="var(--border)" />
              <PolarAngleAxis
                dataKey="label"
                tick={{ fill: "var(--muted)", fontSize: 11, fontWeight: 500 }}
              />
              <Radar
                dataKey="score"
                stroke="#e04f26"
                strokeWidth={2}
                fill="#e04f26"
                fillOpacity={0.22}
              />
            </RadarChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  );
}
