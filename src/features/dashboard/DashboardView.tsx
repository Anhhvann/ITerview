"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Code2,
  FileSearch,
  Mic,
} from "lucide-react";
import {
  Line,
  LineChart,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { IT_TRACKS } from "@/config/tracks";
import { useAppStore } from "@/core/store/app-store";
import { LEARNING_ROADMAPS } from "@/data/roadmaps";
import { CODING_CHALLENGES } from "@/data/coding-challenges";
import { Badge, ProgressBar, SurfaceCard } from "@/components/ui/primitives";

export function DashboardView() {
  const { profile, cvHistory, interviewReports, quizAttempts } = useAppStore();
  const trackMeta = IT_TRACKS[profile.targetTrack];

  const latestCV = cvHistory[0];
  const latestReport = interviewReports[0];
  const avgInterviewScore =
    interviewReports.length > 0
      ? Math.round(
          interviewReports.reduce((s, r) => s + r.totalScore, 0) /
            interviewReports.length
        )
      : null;

  const totalLessons = LEARNING_ROADMAPS.reduce(
    (sum, r) => sum + r.modules.reduce((mSum, m) => mSum + m.lessons.length, 0),
    0
  );
  const roadmapPct = Math.round(
    (profile.completedLessons.length / Math.max(totalLessons, 1)) * 100
  );

  const radarData = latestReport
    ? [
        { subject: "Chính xác KT", score: latestReport.rubricScores.technicalAccuracy },
        { subject: "Chiều sâu", score: latestReport.rubricScores.knowledgeDepth },
        { subject: "Giải quyết VĐ", score: latestReport.rubricScores.problemSolving },
        { subject: "Giao tiếp", score: latestReport.rubricScores.communication },
        { subject: "Thực chiến", score: latestReport.rubricScores.practicalApplication },
      ]
    : [];

  const trendData = [...interviewReports].reverse().map((r, idx) => ({
    name: `Phiên ${idx + 1}`,
    score: r.totalScore,
  }));

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-[var(--border)]">
        <div>
          <h1 className="text-[24px] font-semibold text-[var(--text)] tracking-tight">
            Tổng quan tiến độ
          </h1>
          <p className="text-[14px] text-[var(--muted)] mt-0.5">
            Mục tiêu hiện tại: {trackMeta.name} ({profile.targetLevel})
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/cv-analyzer"
            className="inline-flex items-center gap-1.5 rounded-[6px] border border-[var(--border-strong)] bg-[var(--surface)] px-3.5 py-2 text-[13px] font-medium text-[var(--text)] hover:bg-[var(--surface-subtle)] transition-colors duration-150"
          >
            <FileSearch strokeWidth={1.75} className="h-4 w-4 text-[var(--muted)]" />
            Kiểm tra CV
          </Link>
          <Link
            href="/interview"
            className="inline-flex items-center gap-1.5 rounded-[6px] bg-[var(--accent)] px-3.5 py-2 text-[13px] font-medium text-white hover:bg-[var(--accent-hover)] transition-colors duration-150"
          >
            <Mic strokeWidth={1.75} className="h-4 w-4" />
            Bắt đầu phỏng vấn
          </Link>
        </div>
      </div>

      {/* Real Activity KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <SurfaceCard className="p-4">
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-medium text-[var(--muted)]">
              Điểm phỏng vấn trung bình
            </span>
            <Mic strokeWidth={1.75} className="h-4 w-4 text-[var(--muted)]" />
          </div>
          <p className="mt-2 text-[28px] font-semibold font-mono text-[var(--text)]">
            {avgInterviewScore !== null ? `${avgInterviewScore}/100` : "—"}
          </p>
          <p className="mt-1 text-[12px] text-[var(--muted)]">
            {interviewReports.length} phiên đã hoàn thành
          </p>
        </SurfaceCard>

        <SurfaceCard className="p-4">
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-medium text-[var(--muted)]">
              Điểm CV chuẩn ATS
            </span>
            <FileSearch strokeWidth={1.75} className="h-4 w-4 text-[var(--muted)]" />
          </div>
          <p className="mt-2 text-[28px] font-semibold font-mono text-[var(--text)]">
            {latestCV ? `${latestCV.atsScore}/100` : "—"}
          </p>
          <p className="mt-1 text-[12px] text-[var(--muted)] truncate">
            {latestCV ? latestCV.fileName : "Chưa tải CV lên"}
          </p>
        </SurfaceCard>

        <SurfaceCard className="p-4">
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-medium text-[var(--muted)]">
              Bài học lộ trình
            </span>
            <BookOpen strokeWidth={1.75} className="h-4 w-4 text-[var(--muted)]" />
          </div>
          <p className="mt-2 text-[28px] font-semibold font-mono text-[var(--text)]">
            {profile.completedLessons.length}/{totalLessons}
          </p>
          <div className="mt-2">
            <ProgressBar value={roadmapPct} />
          </div>
        </SurfaceCard>

        <SurfaceCard className="p-4">
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-medium text-[var(--muted)]">
              Coding & Quiz
            </span>
            <Code2 strokeWidth={1.75} className="h-4 w-4 text-[var(--muted)]" />
          </div>
          <p className="mt-2 text-[28px] font-semibold font-mono text-[var(--text)]">
            {profile.solvedChallenges.length}/{CODING_CHALLENGES.length}
          </p>
          <p className="mt-1 text-[12px] text-[var(--muted)]">
            {quizAttempts.length} lượt Quiz · {profile.xp} XP
          </p>
        </SurfaceCard>
      </div>

      {/* Analytics Row — Real Data Only */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <SurfaceCard className="lg:col-span-5 p-5">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="text-[15px] font-semibold text-[var(--text)]">
                Hồ sơ năng lực 5 trục
              </h2>
              <p className="text-[12px] text-[var(--muted)]">
                Tính từ buổi phỏng vấn gần nhất
              </p>
            </div>
            <Badge variant="neutral">Rubric</Badge>
          </div>

          {radarData.length > 0 ? (
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart data={radarData}>
                  <PolarGrid stroke="#e4e4e7" />
                  <PolarAngleAxis
                    dataKey="subject"
                    tick={{ fill: "#52525b", fontSize: 11 }}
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
                      backgroundColor: "#ffffff",
                      borderColor: "#e4e4e7",
                      borderRadius: "6px",
                      fontSize: "12px",
                    }}
                  />
                </RadarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-60 flex flex-col items-center justify-center text-center border border-dashed border-[var(--border)] rounded-[6px] p-6">
              <p className="text-[13px] font-medium text-[var(--text)]">
                Chưa có dữ liệu phỏng vấn
              </p>
              <p className="text-[12px] text-[var(--muted)] mt-1 max-w-xs">
                Hoàn thành 1 phiên phỏng vấn để hệ thống đo 5 trục kỹ năng từ transcript thực tế.
              </p>
              <Link
                href="/interview"
                className="mt-3 text-[13px] font-medium text-[var(--accent)] hover:underline"
              >
                Bắt đầu phiên đầu tiên →
              </Link>
            </div>
          )}
        </SurfaceCard>

        <SurfaceCard className="lg:col-span-7 p-5">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="text-[15px] font-semibold text-[var(--text)]">
                Điểm phỏng vấn qua các phiên
              </h2>
              <p className="text-[12px] text-[var(--muted)]">
                Tổng điểm /100 (70% nội dung + 30% giao tiếp)
              </p>
            </div>
            <Badge variant="neutral">{interviewReports.length} phiên</Badge>
          </div>

          {trendData.length > 0 ? (
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={trendData}>
                  <XAxis
                    dataKey="name"
                    stroke="#71717a"
                    fontSize={12}
                    tickLine={false}
                    axisLine={{ stroke: "#e4e4e7" }}
                  />
                  <YAxis
                    domain={[0, 100]}
                    stroke="#71717a"
                    fontSize={12}
                    tickLine={false}
                    axisLine={{ stroke: "#e4e4e7" }}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#ffffff",
                      borderColor: "#e4e4e7",
                      borderRadius: "6px",
                      fontSize: "12px",
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="score"
                    stroke="#0f766e"
                    strokeWidth={2}
                    dot={{ r: 4, fill: "#0f766e" }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-60 flex flex-col items-center justify-center text-center border border-dashed border-[var(--border)] rounded-[6px] p-6">
              <p className="text-[13px] font-medium text-[var(--text)]">
                Biểu đồ tiến bộ sẽ xuất hiện sau khi có kết quả phỏng vấn
              </p>
              <p className="text-[12px] text-[var(--muted)] mt-1">
                Mọi điểm số đều được ghi nhận từ buổi phỏng vấn thực tế của bạn.
              </p>
            </div>
          )}
        </SurfaceCard>
      </div>

      {/* Action Checklist & Recent Sessions Table */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <SurfaceCard className="lg:col-span-5 p-5 space-y-3">
          <h2 className="text-[15px] font-semibold text-[var(--text)]">
            Việc nên làm tiếp theo
          </h2>
          <div className="divide-y divide-[var(--border)] border border-[var(--border)] rounded-[6px]">
            {!latestCV && (
              <Link
                href="/cv-analyzer"
                className="flex items-center justify-between p-3.5 hover:bg-[var(--surface-subtle)] transition-colors duration-150"
              >
                <div>
                  <p className="text-[13px] font-medium text-[var(--text)]">
                    Tải CV PDF/DOCX để chấm điểm ATS
                  </p>
                  <p className="text-[12px] text-[var(--muted)]">
                    Tìm kỹ năng thiếu và tạo câu hỏi phỏng vấn từ CV.
                  </p>
                </div>
                <ArrowRight strokeWidth={1.75} className="h-4 w-4 text-[var(--muted)] shrink-0" />
              </Link>
            )}
            <Link
              href="/interview"
              className="flex items-center justify-between p-3.5 hover:bg-[var(--surface-subtle)] transition-colors duration-150"
            >
              <div>
                <p className="text-[13px] font-medium text-[var(--text)]">
                  Thực hiện 1 phiên phỏng vấn ({trackMeta.shortName})
                </p>
                <p className="text-[12px] text-[var(--muted)]">
                  Đo tốc độ nói WPM, đếm từ đệm và chấm theo rubric.
                </p>
              </div>
              <ArrowRight strokeWidth={1.75} className="h-4 w-4 text-[var(--muted)] shrink-0" />
            </Link>
            <Link
              href="/practice"
              className="flex items-center justify-between p-3.5 hover:bg-[var(--surface-subtle)] transition-colors duration-150"
            >
              <div>
                <p className="text-[13px] font-medium text-[var(--text)]">
                  Làm Quiz kiến thức & Giải bài Coding
                </p>
                <p className="text-[12px] text-[var(--muted)]">
                  Kiểm tra kiến thức nền tảng và chạy test case trực tiếp.
                </p>
              </div>
              <ArrowRight strokeWidth={1.75} className="h-4 w-4 text-[var(--muted)] shrink-0" />
            </Link>
          </div>
        </SurfaceCard>

        <SurfaceCard className="lg:col-span-7 p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-[15px] font-semibold text-[var(--text)]">
              Lịch sử phỏng vấn gần đây
            </h2>
            <Link
              href="/interview"
              className="text-[12px] font-medium text-[var(--accent)] hover:underline"
            >
              Tạo phiên mới →
            </Link>
          </div>

          {interviewReports.length === 0 ? (
            <div className="rounded-[6px] border border-dashed border-[var(--border)] p-8 text-center">
              <p className="text-[13px] text-[var(--muted)]">
                Chưa có buổi phỏng vấn nào được lưu.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-[6px] border border-[var(--border)]">
              <table className="w-full text-left border-collapse text-[13px]">
                <thead>
                  <tr className="border-b border-[var(--border)] bg-[var(--surface-subtle)] text-[12px] font-medium text-[var(--muted)]">
                    <th className="py-2.5 px-3">Vị trí</th>
                    <th className="py-2.5 px-3">Thời gian</th>
                    <th className="py-2.5 px-3">WPM</th>
                    <th className="py-2.5 px-3 text-right">Điểm</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]">
                  {interviewReports.slice(0, 5).map((rep) => (
                    <tr key={rep.sessionId}>
                      <td className="py-2.5 px-3 font-medium text-[var(--text)]">
                        {IT_TRACKS[rep.config.track].shortName} ·{" "}
                        {rep.config.level}
                      </td>
                      <td className="py-2.5 px-3 text-[var(--muted)] text-[12px]">
                        {new Date(rep.createdAt).toLocaleString("vi-VN")}
                      </td>
                      <td className="py-2.5 px-3 font-mono text-[12px] text-[var(--text-secondary)]">
                        {rep.speechMetrics.wpm}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono font-semibold text-[var(--text)]">
                        {rep.totalScore}/100
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </SurfaceCard>
      </div>
    </div>
  );
}
