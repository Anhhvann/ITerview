"use client";

import React from "react";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  MessageSquareText,
  RotateCcw,
  Volume2,
} from "lucide-react";
import {
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
} from "recharts";
import { INTERVIEW_RUBRIC_LABELS } from "@/config/rubrics";
import { IT_TRACKS } from "@/config/tracks";
import { InterviewReport } from "@/types";
import {
  Badge,
  Button,
  ProgressBar,
  ScoreRing,
  SurfaceCard,
} from "@/components/ui/primitives";

export function InterviewReportView({
  report,
  onRestart,
}: {
  report: InterviewReport;
  onRestart: () => void;
}) {
  const trackMeta = IT_TRACKS[report.config.track];
  const radarData = [
    { axis: "Chính xác KT", score: report.rubricScores.technicalAccuracy },
    { axis: "Chiều sâu", score: report.rubricScores.knowledgeDepth },
    { axis: "Giải quyết VĐ", score: report.rubricScores.problemSolving },
    { axis: "Giao tiếp", score: report.rubricScores.communication },
    { axis: "Thực chiến", score: report.rubricScores.practicalApplication },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[var(--border)]">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Badge
              variant={
                report.totalScore >= 72
                  ? "success"
                  : report.totalScore >= 58
                  ? "warning"
                  : "danger"
              }
            >
              {report.readinessLevel}
            </Badge>
            <Badge variant="neutral">{report.engineUsed}</Badge>
          </div>
          <h1 className="text-[24px] font-semibold text-[var(--text)]">
            Báo cáo đánh giá phỏng vấn
          </h1>
          <p className="text-[13px] text-[var(--muted)]">
            {trackMeta.name} ({report.config.level}) ·{" "}
            {new Date(report.createdAt).toLocaleString("vi-VN")}
          </p>
        </div>
        <Button onClick={onRestart} variant="primary">
          <RotateCcw strokeWidth={1.75} className="h-4 w-4" />
          Phỏng vấn phiên mới
        </Button>
      </div>

      {/* Top Score + Rubric + Speech Metrics */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <SurfaceCard className="lg:col-span-4 p-6 flex flex-col items-center justify-center text-center space-y-4">
          <ScoreRing score={report.totalScore} size={136} label="Tổng /100" />
          <div className="grid grid-cols-2 gap-3 w-full pt-2">
            <div className="rounded-[6px] bg-[var(--surface-subtle)] border border-[var(--border)] p-3">
              <p className="text-[11px] text-[var(--muted)]">Nội dung (70%)</p>
              <p className="text-[20px] font-semibold font-mono text-[var(--text)]">
                {report.contentScore}
              </p>
            </div>
            <div className="rounded-[6px] bg-[var(--surface-subtle)] border border-[var(--border)] p-3">
              <p className="text-[11px] text-[var(--muted)]">Giao tiếp (30%)</p>
              <p className="text-[20px] font-semibold font-mono text-[var(--text)]">
                {report.communicationScore}
              </p>
            </div>
          </div>
        </SurfaceCard>

        <SurfaceCard className="lg:col-span-8 p-6 space-y-5">
          <div className="grid md:grid-cols-12 gap-5 items-center">
            <div className="md:col-span-6 space-y-3.5">
              <h2 className="text-[15px] font-semibold text-[var(--text)]">
                Chi tiết Rubric 5 tiêu chí
              </h2>
              {INTERVIEW_RUBRIC_LABELS.map((item) => {
                const val = report.rubricScores[item.key];
                return (
                  <div key={item.key} className="space-y-1">
                    <div className="flex items-center justify-between text-[12px]">
                      <span className="text-[var(--text)] font-medium">
                        {item.label}{" "}
                        <span className="text-[var(--muted)]">({item.weight})</span>
                      </span>
                      <span className="font-mono font-semibold text-[var(--text)]">
                        {val}/100
                      </span>
                    </div>
                    <ProgressBar value={val} />
                  </div>
                );
              })}
            </div>

            <div className="md:col-span-6 h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart data={radarData}>
                  <PolarGrid stroke="#d6d3d1" />
                  <PolarAngleAxis
                    dataKey="axis"
                    tick={{ fill: "#78716c", fontSize: 11 }}
                  />
                  <PolarRadiusAxis
                    angle={90}
                    domain={[0, 100]}
                    tick={false}
                    axisLine={false}
                  />
                  <Radar
                    name="Điểm"
                    dataKey="score"
                    stroke="#0f766e"
                    fill="#0f766e"
                    fillOpacity={0.2}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "var(--surface)",
                      borderColor: "var(--border)",
                      borderRadius: "6px",
                      fontSize: "12px",
                    }}
                  />
                </RadarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Speech Metrics & STAR Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-[var(--border)]">
            <div className="rounded-[6px] bg-[var(--surface-subtle)] border border-[var(--border)] p-3">
              <p className="text-[11px] text-[var(--muted)] flex items-center gap-1">
                <Volume2 strokeWidth={1.75} className="h-3.5 w-3.5" />
                Tốc độ nói
              </p>
              <p className="text-[16px] font-semibold font-mono text-[var(--text)] mt-0.5">
                {report.speechMetrics.wpm} WPM
              </p>
            </div>
            <div className="rounded-[6px] bg-[var(--surface-subtle)] border border-[var(--border)] p-3">
              <p className="text-[11px] text-[var(--muted)]">Từ đệm</p>
              <p className="text-[16px] font-semibold font-mono text-[var(--text)] mt-0.5">
                {report.speechMetrics.fillerCount} lần
              </p>
            </div>
            <div className="rounded-[6px] bg-[var(--surface-subtle)] border border-[var(--border)] p-3">
              <p className="text-[11px] text-[var(--muted)] flex items-center gap-1">
                <Clock strokeWidth={1.75} className="h-3.5 w-3.5" />
                TB mỗi câu
              </p>
              <p className="text-[16px] font-semibold font-mono text-[var(--text)] mt-0.5">
                {report.speechMetrics.avgResponseSec}s
              </p>
            </div>
            <div className="rounded-[6px] bg-[var(--surface-subtle)] border border-[var(--border)] p-3">
              <p className="text-[11px] text-[var(--muted)] mb-1">Khung STAR</p>
              <div className="flex gap-1">
                {(["situation", "task", "action", "result"] as const).map(
                  (k) => (
                    <span
                      key={k}
                      className={`h-6 w-6 rounded-[4px] text-[11px] font-mono font-semibold flex items-center justify-center border ${
                        report.starChecklist[k]
                          ? "bg-[var(--success-bg)] text-[var(--success)] border-[var(--success-border)]"
                          : "bg-[var(--surface)] text-[var(--muted)] border-[var(--border)]"
                      }`}
                    >
                      {k[0].toUpperCase()}
                    </span>
                  )
                )}
              </div>
            </div>
          </div>
        </SurfaceCard>
      </div>

      {/* Strengths & Weaknesses */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <SurfaceCard className="p-5 space-y-3">
          <h3 className="text-[14px] font-semibold text-[var(--success)] flex items-center gap-1.5">
            <CheckCircle2 strokeWidth={1.75} className="h-4 w-4" />
            Điểm mạnh ghi nhận
          </h3>
          <ul className="space-y-2 text-[13px] text-[var(--text-secondary)]">
            {report.strengths.map((s, i) => (
              <li key={i} className="flex gap-2">
                <span className="text-[var(--success)]">•</span>
                <span>{s}</span>
              </li>
            ))}
          </ul>
        </SurfaceCard>

        <SurfaceCard className="p-5 space-y-3">
          <h3 className="text-[14px] font-semibold text-[var(--warning)] flex items-center gap-1.5">
            <AlertCircle strokeWidth={1.75} className="h-4 w-4" />
            Điểm cần cải thiện
          </h3>
          <ul className="space-y-2 text-[13px] text-[var(--text-secondary)]">
            {report.weaknesses.map((w, i) => (
              <li key={i} className="flex gap-2">
                <span className="text-[var(--warning)]">•</span>
                <span>{w}</span>
              </li>
            ))}
          </ul>
        </SurfaceCard>
      </div>

      {/* Per-Question Debrief */}
      <SurfaceCard className="p-5 space-y-4">
        <h2 className="text-[15px] font-semibold text-[var(--text)] flex items-center gap-2">
          <MessageSquareText strokeWidth={1.75} className="h-4 w-4 text-[var(--muted)]" />
          Phân tích từng câu hỏi & Câu trả lời tham khảo
        </h2>

        {report.questionEvaluations.length === 0 ? (
          <p className="text-[13px] text-[var(--muted)]">
            Chưa có đủ lượt trả lời để phân tích chi tiết từng câu.
          </p>
        ) : (
          <div className="space-y-4">
            {report.questionEvaluations.map((ev, idx) => (
              <div
                key={idx}
                className="rounded-[6px] border border-[var(--border)] p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-4">
                  <p className="text-[14px] font-medium text-[var(--text)]">
                    <span className="font-mono text-[var(--muted)] mr-2">
                      Q{idx + 1}.
                    </span>
                    {ev.question}
                  </p>
                  <Badge variant={ev.score >= 7.5 ? "success" : "warning"}>
                    {ev.score}/10
                  </Badge>
                </div>

                <div className="rounded-[4px] bg-[var(--surface-subtle)] p-3 text-[13px] text-[var(--text-secondary)]">
                  <span className="font-medium text-[var(--text)]">
                    Câu trả lời của bạn:{" "}
                  </span>
                  {ev.userAnswer}
                </div>

                <p className="text-[13px] text-[var(--text-secondary)]">
                  <strong className="text-[var(--text)]">Nhận xét:</strong>{" "}
                  {ev.feedback}
                </p>

                <div className="rounded-[4px] bg-[var(--success-bg)] border border-[var(--success-border)] p-3 text-[13px] text-[var(--text)]">
                  <p className="text-[12px] font-semibold text-[var(--success)] mb-1">
                    Gợi ý câu trả lời cải thiện
                  </p>
                  <p>{ev.improvedAnswer}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </SurfaceCard>

      {/* Next Steps */}
      <SurfaceCard className="p-5 space-y-3">
        <h3 className="text-[15px] font-semibold text-[var(--text)]">
          Kế hoạch ôn luyện tiếp theo
        </h3>
        <div className="grid sm:grid-cols-3 gap-3">
          {report.nextSteps.map((step, i) => (
            <div
              key={i}
              className="rounded-[6px] bg-[var(--surface-subtle)] border border-[var(--border)] p-3.5 text-[13px] text-[var(--text-secondary)]"
            >
              <span className="font-mono text-[11px] font-semibold text-[var(--accent)] block mb-1">
                BƯỚC 0{i + 1}
              </span>
              {step}
            </div>
          ))}
        </div>
      </SurfaceCard>
    </div>
  );
}
