"use client";

import { RebuildRoadmapCard } from "./RebuildRoadmapCard";
import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  AlertTriangle,
  Printer,
  RotateCcw,
  Sparkles,
  Trash2,
  Mic,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { EmptyState } from "@/components/common/empty-state";
import { SkeletonList } from "@/components/common/skeleton-card";
import { LEVEL_META, TRACK_META } from "@/components/track/track-meta";
import { INTERVIEW_RUBRIC_LABELS } from "@/config/rubrics";
import { useI18n } from "@/core/i18n";
import { useAppStore } from "@/core/store/app-store";
import { buildSessionReport } from "@/core/interview/session-report";
import { ReportRadarCard, ReportScoreRings } from "./ReportCharts";
import { cn } from "@/lib/utils";
import type { AnswerAssessment } from "@/core/interview/orchestrator";
import type { EvaluationStatus, InterviewReport } from "@/types";

const COPY = {
  vi: {
    title: "Báo cáo phỏng vấn",
    again: "Phỏng vấn lại",
    print: "In / lưu PDF",
    del: "Xóa báo cáo",
    delTitle: "Xóa báo cáo này?",
    delDesc: "Báo cáo chỉ nằm trên máy bạn và không khôi phục được.",
    cancel: "Hủy",
    content: "Nội dung",
    comm: "Giao tiếp",
    rubric: "Điểm theo tiêu chí",
    speech: "Cách nói",
    wpm: "Từ/phút",
    fillers: "Từ đệm",
    words: "Số từ",
    textOnly: "Bạn trả lời bằng chữ nên không đo được tốc độ nói và quãng nghỉ.",
    strengths: "Điểm mạnh",
    weaknesses: "Cần cải thiện",
    questions: "Từng câu trả lời",
    yours: "Câu trả lời của bạn",
    feedback: "Nhận xét",
    evidence: "Dẫn chứng",
    better: "Cách trả lời tốt hơn",
    next: "Nên làm tiếp",
    transcript: "Toàn bộ hội thoại",
    ai: "Người phỏng vấn",
    you: "Bạn",
    none: "Chưa có dữ liệu.",
    notFoundT: "Không tìm thấy báo cáo",
    notFoundD: "Báo cáo chỉ lưu trên trình duyệt đã làm buổi phỏng vấn.",
    newOne: "Phỏng vấn mới",
    history: "Lịch sử",
    engine: "Chấm bằng",
  },
  en: {
    title: "Interview report",
    again: "Interview again",
    print: "Print / save PDF",
    del: "Delete report",
    delTitle: "Delete this report?",
    delDesc: "The report lives only on this device and cannot be restored.",
    cancel: "Cancel",
    content: "Content",
    comm: "Communication",
    rubric: "Score by criterion",
    speech: "Delivery",
    wpm: "Words/min",
    fillers: "Filler words",
    words: "Words",
    textOnly: "You answered by typing, so speaking pace and pauses were not measured.",
    strengths: "Strengths",
    weaknesses: "To improve",
    questions: "Each answer",
    yours: "Your answer",
    feedback: "Feedback",
    evidence: "Evidence",
    better: "A stronger answer",
    next: "Next steps",
    transcript: "Full conversation",
    ai: "Interviewer",
    you: "You",
    none: "No data yet.",
    notFoundT: "Report not found",
    notFoundD: "Reports are stored only in the browser that ran the interview.",
    newOne: "New interview",
    history: "History",
    engine: "Scored by",
  },
} as const;

const RUBRIC_EN: Record<string, string> = {
  technicalAccuracy: "Technical accuracy",
  knowledgeDepth: "Depth of knowledge",
  problemSolving: "Problem solving",
  communication: "Communication",
  practicalApplication: "Practical application",
};

export function scoreTone(score: number) {
  return score >= 72 ? "var(--success)" : score >= 58 ? "var(--warning)" : "var(--danger)";
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="surface-card p-5 print:break-inside-avoid">
      <h2 className="mb-4 text-[15px] font-semibold text-[var(--text)]">{title}</h2>
      {children}
    </section>
  );
}

export function ReportBody({ report, onDelete, regrade }: {
  report: InterviewReport;
  onDelete?: () => void;
  regrade?: { remaining: number; busy: boolean; message: string; start: () => void };
}) {
  const { lang } = useI18n();
  const c = COPY[lang === "en" ? "en" : "vi"];
  const router = useRouter();
  const [confirm, setConfirm] = useState(false);
  const [selectedIdx, setSelectedIdx] = useState<number>(0);
  const track = TRACK_META[report.config.track];
  const user = report.transcript.filter((x) => x.speaker === "user");
  const voice = user.filter((x) => x.inputMode === "voice").length > 0;
  const sm = report.speechMetrics;
  const competencies = report.competencyResults;
  const en = lang === "en";
  const statusLabels: Record<EvaluationStatus, string> = en ? {
    ASSESSED: "Assessed", PARTIALLY_ASSESSED: "Partially assessed", NOT_ASKED: "Not asked",
    UNANSWERED: "Unanswered", EVALUATION_FAILED: "Could not complete grading", PENDING: "Awaiting grading",
  } : {
    ASSESSED: "Đã chấm", PARTIALLY_ASSESSED: "Đánh giá một phần", NOT_ASKED: "Chưa hỏi",
    UNANSWERED: "Chưa trả lời", EVALUATION_FAILED: "Không thể hoàn tất đánh giá", PENDING: "Đang chờ xử lý",
  };
  const unscored = statusLabels[competencies?.status ?? "NOT_ASKED"];
  const criterionLabels: Record<string, string> = {
    ...Object.fromEntries(INTERVIEW_RUBRIC_LABELS.map((r) => [r.key, en ? RUBRIC_EN[r.key] : r.label])),
    completeness: en ? "Completeness" : "Mức độ đầy đủ",
    reasoning: en ? "Reasoning" : "Lập luận",
    consistency: en ? "Consistency" : "Tính nhất quán",
  };

  const criterionItems = Object.entries(competencies?.criterionScores ?? report.rubricScores).map(([key, v]) => ({
    key,
    label: criterionLabels[key] ?? key,
    score: Math.round(v),
  }));

  const selectQuestion = (index: number) => {
    setSelectedIdx(index);
    const el = document.getElementById(`report-q-${index}`);
    el?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  };

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      {/* Header */}
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-[13px] text-[var(--muted)]">
            <span className="rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 font-semibold text-[var(--accent)]">
              {track.label[lang]}
            </span>
            <span>·</span>
            <span>{LEVEL_META[report.config.level][lang]}</span>
            <span>·</span>
            <span>{new Date(report.createdAt).toLocaleString(lang === "en" ? "en-US" : "vi-VN")}</span>
          </div>
          <h1 className="mt-1.5 text-[26px] font-bold tracking-tight text-[var(--text)]">{c.title}</h1>
        </div>
        <div className="flex flex-wrap gap-2 print:hidden">
          <Button variant="outline" size="sm" className="rounded-full" onClick={() => window.print()}>
            <Printer className="h-3.5 w-3.5" aria-hidden="true" /> {c.print}
          </Button>
          {regrade && regrade.remaining > 0 && (
            <Button variant="outline" size="sm" className="rounded-full border-[var(--accent-border)] text-[var(--accent)]" disabled={regrade.busy} onClick={regrade.start}>
              {regrade.busy ? (en ? "Grading…" : "Đang chấm…")
                : en ? `Grade missing answers (${regrade.remaining})` : `Chấm lại lượt còn thiếu (${regrade.remaining})`}
            </Button>
          )}
          {onDelete && (
            <Button variant="outline" size="sm" className="rounded-full" disabled={regrade?.busy} onClick={() => setConfirm(true)}>
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" /> {c.del}
            </Button>
          )}
          <Button size="sm" className="rounded-full bg-[var(--accent)] text-white hover:bg-[var(--accent-hover)]" onClick={() => router.push("/interview")}>
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" /> {c.again}
          </Button>
        </div>
      </header>
      {regrade?.message && <p role="status" className="text-[13px] text-[var(--text-secondary)]">{regrade.message}</p>}

      {/* Row 1: Dribbble Bento Overview (Score Summary + 4 Score Rings + Radar Chart) */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {/* Card 1: Score Summary (Dribbble Mẫu 2 style) */}
        <section className="surface-card flex flex-col justify-between p-6 print:break-inside-avoid">
          <div>
            <p className="text-[12px] font-semibold uppercase tracking-wider text-[var(--muted)]">
              {en ? "AI Score Summary" : "Tổng quan điểm số"}
            </p>
            {competencies?.noScore ? (
              <p className="mt-4 text-[18px] font-bold text-[var(--text)]">{unscored}</p>
            ) : (
              <>
                <div className="mt-3 flex items-baseline gap-2">
                  <span
                    className="text-[46px] font-extrabold leading-none tracking-tight tabular-nums"
                    style={{ color: scoreTone(report.totalScore) }}
                  >
                    {Math.round(report.totalScore)}%
                  </span>
                  <span className="rounded-full bg-[var(--success-bg)] px-2.5 py-0.5 text-[12px] font-semibold text-[var(--success)]">
                    {competencies?.provisional ? (en ? "Provisional" : "Tạm tính") : report.readinessLevel}
                  </span>
                </div>
                <p className="mt-2.5 text-[13px] leading-relaxed text-[var(--text-secondary)]">
                  {en
                    ? "Breakdown of your technical content and communication clarity across this session."
                    : "Tổng hợp đánh giá nội dung chuyên môn và khả năng diễn đạt trong suốt buổi phỏng vấn."}
                </p>
              </>
            )}
            {competencies?.assistedOnly && (
              <p className="mt-2 text-[12px] text-[var(--warning)]">
                {en ? "Based on assisted answers only." : "Điểm dựa trên các lượt có hỗ trợ."}
              </p>
            )}
          </div>

          {!competencies?.noScore && (
            <div className="mt-5 grid grid-cols-2 gap-3">
              <div className="rounded-[12px] bg-[var(--surface-subtle)] p-3">
                <p className="text-[11px] font-medium text-[var(--muted)]">{c.content}{!competencies ? " · 70%" : ""}</p>
                <p className="mt-0.5 font-mono text-[22px] font-bold text-[var(--accent)] tabular-nums">
                  {competencies && !competencies.availableCriteria.some((key) => key !== "communication") ? "—" : report.contentScore}
                </p>
              </div>
              <div className="rounded-[12px] bg-[var(--surface-subtle)] p-3">
                <p className="text-[11px] font-medium text-[var(--muted)]">{c.comm}{!competencies ? " · 30%" : ""}</p>
                <p className="mt-0.5 font-mono text-[22px] font-bold text-[var(--warning)] tabular-nums">
                  {competencies && !competencies.availableCriteria.includes("communication") ? "—" : report.communicationScore}
                </p>
              </div>
            </div>
          )}

          <div className="mt-5 flex gap-2 print:hidden">
            <Button
              size="sm"
              className="flex-1 rounded-full bg-[#10b981] text-white hover:bg-[#059669]"
              onClick={() => router.push("/interview")}
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              {en ? "Practice Again" : "Luyện lại ngay"}
            </Button>
          </div>
        </section>

        {/* Card 2: 4 Detail Score Rings (Dribbble Mẫu 2) */}
        <ReportScoreRings
          items={competencies?.noScore ? [] : criterionItems}
          title={en ? "AI Score Detail" : "Chi tiết tiêu chí"}
          emptyLabel={unscored}
        />

        {/* Card 3: Radar Chart (Dribbble Mẫu 1) */}
        <ReportRadarCard
          items={competencies?.noScore ? [] : criterionItems}
          title={en ? "Skill Radar" : "Biểu đồ năng lực"}
          subtitle={en ? "Visual profile across rubric criteria" : "Hồ sơ điểm số theo từng kỹ năng"}
          emptyLabel={unscored}
        />
      </div>

      {/* Row 2: Strengths + Weaknesses + Speech Delivery */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
        <section className="surface-card p-5 print:break-inside-avoid">
          <h2 className="mb-3 flex items-center gap-2 text-[15px] font-semibold text-[var(--text)]">
            <CheckCircle2 className="h-4 w-4 text-[#10b981]" aria-hidden="true" />
            {c.strengths}
          </h2>
          <List items={report.strengths} none={c.none} dotColor="bg-[#10b981]" />
        </section>

        <section className="surface-card p-5 print:break-inside-avoid">
          <h2 className="mb-3 flex items-center gap-2 text-[15px] font-semibold text-[var(--text)]">
            <AlertTriangle className="h-4 w-4 text-[#f97316]" aria-hidden="true" />
            {c.weaknesses}
          </h2>
          <List items={report.weaknesses} none={c.none} dotColor="bg-[#f97316]" />
        </section>

        <section className="surface-card p-5 print:break-inside-avoid">
          <h2 className="mb-3 flex items-center gap-2 text-[15px] font-semibold text-[var(--text)]">
            <Mic className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
            {c.speech}
          </h2>
          {voice ? (
            <dl className="grid grid-cols-3 gap-2.5 text-center">
              {[
                [c.wpm, sm.wpm],
                [c.fillers, sm.fillerCount],
                [c.words, sm.totalWords],
              ].map(([k, v]) => (
                <div key={String(k)} className="rounded-[12px] bg-[var(--surface-subtle)] p-3">
                  <dt className="text-[11px] font-medium text-[var(--muted)]">{k}</dt>
                  <dd className="mt-1 font-mono text-[20px] font-bold text-[var(--text)] tabular-nums">{v}</dd>
                </div>
              ))}
            </dl>
          ) : (
            <p className="text-[13px] leading-relaxed text-[var(--text-secondary)]">{c.textOnly}</p>
          )}
        </section>
      </div>

      {/* Competency coverage (if available) */}
      {competencies && competencies.topics.length > 0 && (
        <Section title={en ? "Competency coverage" : "Kết quả theo nhóm năng lực"}>
          {competencies.coverage && (
            <p className="mb-3 text-[13px] text-[var(--muted)]">
              {en ? "Assessed" : "Đã chấm"} {competencies.coverage.assessed}/{competencies.coverage.total} · {en ? "Asked" : "Đã hỏi"} {competencies.coverage.asked}/{competencies.coverage.total}
            </p>
          )}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {competencies.topics.map((topic) => (
              <div key={topic.topic} className="flex flex-wrap items-center justify-between gap-2 rounded-[12px] bg-[var(--surface-subtle)] px-3.5 py-2.5 text-[13px]">
                <span className="font-medium text-[var(--text)]">{topic.topic}</span>
                <span className="text-[12px] font-semibold text-[var(--text-secondary)]">
                  {topic.score === null ? statusLabels[topic.status ?? "NOT_ASKED"] : `${topic.score}/100 · ${topic.observed} ${en ? "independent" : "lượt tự trả lời"}`}
                  {topic.score !== null && topic.status === "PARTIALLY_ASSESSED" && ` · ${statusLabels.PARTIALLY_ASSESSED}`}
                  {topic.assisted > 0 && ` · ${topic.assisted} ${en ? "assisted" : "lượt có hỗ trợ"}`}
                </span>
              </div>
            ))}
          </div>
        </Section>
      )}

      {/* Row 3: Dribbble Mẫu 2 Question List Timeline + Detailed Accordion */}
      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[300px_minmax(0,1fr)]">
        {/* Left: Numbered Vertical Question Timeline */}
        <aside className="surface-card p-5 lg:sticky lg:top-20 print:hidden">
          <h2 className="mb-4 text-[15px] font-semibold text-[var(--text)]">
            {en ? "Question List" : "Danh sách câu hỏi"}
          </h2>
          {report.questionEvaluations.length === 0 ? (
            <p className="text-[13px] text-[var(--muted)]">{c.none}</p>
          ) : (
            <ol className="relative space-y-1">
              {report.questionEvaluations.map((q, i) => {
                const active = selectedIdx === i;
                const scored = q.score != null && q.scored !== false && !q.skipped;
                const good = scored && q.score! >= 7;
                return (
                  <li key={i} className="relative">
                    {i < report.questionEvaluations.length - 1 && (
                      <span
                        aria-hidden="true"
                        className="absolute left-[15px] top-8 h-[calc(100%-8px)] w-[2px] bg-[var(--border)]"
                      />
                    )}
                    <button
                      type="button"
                      onClick={() => selectQuestion(i)}
                      className={cn(
                        "flex w-full items-start gap-3 rounded-[12px] p-2 text-left transition-colors cursor-pointer",
                        active ? "bg-[var(--accent-soft)]" : "hover:bg-[var(--surface-subtle)]"
                      )}
                    >
                      <span
                        className={cn(
                          "relative z-10 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[12px] font-bold text-white",
                          active
                            ? "bg-[var(--accent)]"
                            : good
                              ? "bg-[#10b981]"
                              : scored
                                ? "bg-[#f97316]"
                                : "bg-[var(--muted)]"
                        )}
                      >
                        {i + 1}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className={cn("line-clamp-2 text-[13px] leading-snug", active ? "font-semibold text-[var(--accent)]" : "font-medium text-[var(--text)]")}>
                          {q.question}
                        </p>
                        <p className="mt-0.5 text-[11px] font-semibold tabular-nums text-[var(--muted)]">
                          {q.skipped
                            ? (en ? "Skipped" : "Đã bỏ qua")
                            : scored
                              ? `${q.score}/10`
                              : statusLabels[q.status ?? "UNANSWERED"]}
                        </p>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ol>
          )}
        </aside>

        {/* Right: Detailed Question Evaluation Cards */}
        <section className="space-y-3">
          <h2 className="text-[15px] font-semibold text-[var(--text)]">{c.questions}</h2>
          <ol className="space-y-3">
            {report.questionEvaluations.map((q, i) => (
              <li key={i} id={`report-q-${i}`}>
                <details
                  open={selectedIdx === i}
                  onToggle={(e) => {
                    if ((e.currentTarget as HTMLDetailsElement).open) setSelectedIdx(i);
                  }}
                  className="surface-card group overflow-hidden"
                >
                  <summary className="flex cursor-pointer items-center justify-between gap-3 px-5 py-4 text-[14px]">
                    <span className="flex min-w-0 items-center gap-2.5 font-semibold text-[var(--text)]">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--accent-soft)] text-[11px] font-bold text-[var(--accent)]">
                        {i + 1}
                      </span>
                      <span className="truncate">{q.question}</span>
                    </span>
                    <span
                      className="shrink-0 rounded-full bg-[var(--surface-subtle)] px-2.5 py-0.5 font-mono text-[12px] font-bold tabular-nums"
                      style={{ color: q.score == null ? undefined : scoreTone(q.score * 10) }}
                    >
                      {q.skipped
                        ? (en ? "Skipped" : "Đã bỏ qua")
                        : q.score == null || q.scored === false
                          ? statusLabels[q.status ?? "UNANSWERED"]
                          : `${q.score}/10`}
                    </span>
                  </summary>
                  <div className="space-y-3.5 border-t border-[var(--border)] px-5 py-4 text-[14px] text-[var(--text-secondary)]">
                    <div className="rounded-[12px] bg-[var(--surface-subtle)] p-3.5">
                      <Block label={c.yours}>{q.userAnswer || statusLabels.UNANSWERED}</Block>
                    </div>

                    {(q.feedback || q.status === "EVALUATION_FAILED" || q.status === "PENDING") && (
                      <Block label={c.feedback}>{q.feedback || statusLabels[q.status!]}</Block>
                    )}

                    {q.failureReason && (
                      <p className="text-xs text-[var(--muted)]">
                        {en ? "Grading error" : "Lỗi chấm điểm"} · {q.failureReason}
                      </p>
                    )}

                    {q.improvement && (
                      <Block label={en ? "How to improve" : "Gợi ý cải thiện"}>{q.improvement}</Block>
                    )}

                    {q.assisted && <p className="text-[12px] font-medium text-[var(--warning)]">{en ? "Answered with assistance" : "Trả lời sau khi được hỗ trợ"}</p>}
                    {q.excluded && <p className="text-[12px] font-medium text-[var(--muted)]">{en ? "Revised in a later answer" : "Đã được đính chính ở lượt sau"}</p>}

                    {(!!q.correctPoints?.length || !!q.missingPoints?.length) && (
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        {!!q.correctPoints?.length && (
                          <div className="rounded-[12px] border border-[var(--success-border)] bg-[var(--success-bg)]/60 p-3">
                            <Block label={en ? "Correct points" : "Ý trả lời đúng"}>
                              <List items={q.correctPoints} none={c.none} dotColor="bg-[#10b981]" />
                            </Block>
                          </div>
                        )}
                        {!!q.missingPoints?.length && (
                          <div className="rounded-[12px] border border-[var(--warning-border)] bg-[var(--warning-bg)]/60 p-3">
                            <Block label={en ? "Missing points" : "Ý còn thiếu"}>
                              <List items={q.missingPoints} none={c.none} dotColor="bg-[#f97316]" />
                            </Block>
                          </div>
                        )}
                      </div>
                    )}

                    {!!q.misconceptions?.length && (
                      <div className="rounded-[12px] border border-[var(--danger-border)] bg-[var(--danger-bg)]/60 p-3">
                        <Block label={en ? "Misconceptions" : "Kiến thức hiểu sai"}>
                          <List items={q.misconceptions} none={c.none} dotColor="bg-[#ef4444]" />
                        </Block>
                      </div>
                    )}

                    {!!Object.keys(q.criteria ?? {}).length && (
                      <Block label={c.rubric}>
                        <div className="mt-1 flex flex-wrap gap-2">
                          {Object.entries(q.criteria!).map(([key, score]) => (
                            <span key={key} className="rounded-full bg-[var(--surface-subtle)] px-2.5 py-1 text-[12px] font-medium text-[var(--text)]">
                              {criterionLabels[key] ?? key}: <strong>{score}/10</strong>
                            </span>
                          ))}
                        </div>
                      </Block>
                    )}

                    {q.evidence && <Block label={c.evidence}>“{q.evidence}”</Block>}

                    {q.improvedAnswer && (
                      <div className="rounded-[12px] border border-[var(--accent-border)] bg-[var(--accent-soft)]/50 p-3.5">
                        <p className="mb-1 flex items-center gap-1.5 text-[12px] font-semibold uppercase text-[var(--accent)]">
                          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                          {c.better}
                        </p>
                        <div className="whitespace-pre-wrap text-[14px] leading-relaxed text-[var(--text)]">
                          {q.improvedAnswer}
                        </div>
                      </div>
                    )}
                  </div>
                </details>
              </li>
            ))}
          </ol>
        </section>
      </div>

      {/* Next Steps */}
      <Section title={c.next}>
        <List items={report.nextSteps} none={c.none} />
        {!!competencies?.topicsToPractice.length && (
          <div className="mt-3">
            <Block label={en ? "Topics for the next interview" : "Chủ đề cho buổi tiếp theo"}>
              <List items={competencies.topicsToPractice} none={c.none} />
            </Block>
          </div>
        )}
        <RebuildRoadmapCard report={report} />
        <div className="mt-4 flex flex-wrap gap-2 print:hidden">
          <Button asChild size="sm" variant="outline" className="rounded-full">
            <Link href={`/questions?track=${report.config.track}`}>{TRACK_META[report.config.track].short[lang]} · {lang === "en" ? "Question bank" : "Ngân hàng câu hỏi"}</Link>
          </Button>
          <Button asChild size="sm" variant="outline" className="rounded-full">
            <Link href={`/roadmaps/${report.config.track}`}>{lang === "en" ? "Roadmap" : "Lộ trình"}</Link>
          </Button>
        </div>
      </Section>

      <details className="surface-card print:hidden">
        <summary className="cursor-pointer px-5 py-4 text-[15px] font-semibold text-[var(--text)]">{c.transcript}</summary>
        <ol className="space-y-3 border-t border-[var(--border)] px-5 py-4">
          {report.transcript.map((t) => (
            <li key={t.id} className="text-[14px]">
              <p className="text-[11px] font-semibold uppercase text-[var(--muted)]">{t.speaker === "ai" ? c.ai : c.you}</p>
              <p className="text-[var(--text-secondary)]">{t.text}</p>
            </li>
          ))}
        </ol>
      </details>

      <p className="pb-4 text-[12px] text-[var(--muted)]">
        {competencies?.noScore && report.engineUsed === "smart-fallback"
          ? en ? "AI grading unavailable" : "Chưa có lượt chấm bằng AI"
          : `${c.engine} · ${report.engineUsed}`}
      </p>

      {onDelete && (
        <Dialog open={confirm} onOpenChange={setConfirm}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{c.delTitle}</DialogTitle>
              <DialogDescription>{c.delDesc}</DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="outline" className="rounded-full" onClick={() => setConfirm(false)}>{c.cancel}</Button>
              <Button variant="destructive" className="rounded-full" onClick={onDelete}>{c.del}</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}

function List({ items, none, dotColor = "bg-[var(--accent)]" }: { items: string[]; none: string; dotColor?: string }) {
  if (!items?.length) return <p className="text-[13px] text-[var(--muted)]">{none}</p>;
  return (
    <ul className="space-y-2 text-[13.5px] leading-relaxed text-[var(--text-secondary)]">
      {items.map((x, i) => (
        <li key={i} className="flex gap-2.5">
          <span className={cn("mt-2 h-1.5 w-1.5 shrink-0 rounded-full", dotColor)} aria-hidden="true" />
          <span>{x}</span>
        </li>
      ))}
    </ul>
  );
}

function Block({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="text-[12px] font-semibold uppercase text-[var(--muted)]">{label}</p>
      <div className="mt-0.5 whitespace-pre-wrap">{children}</div>
    </div>
  );
}

export function InterviewReportLoader({ id }: { id: string }) {
  const { lang } = useI18n();
  const c = COPY[lang === "en" ? "en" : "vi"];
  const router = useRouter();
  const { interviewReports, hydrated, deleteInterviewReport, replaceInterviewReport, aiConfig } = useAppStore();
  const [grading, setGrading] = useState(false);
  const [gradingMessage, setGradingMessage] = useState("");
  if (!hydrated) return <SkeletonList rows={4} />;
  const saved = interviewReports.find((r) => r.sessionId === id);
  const report = saved?.competencyResults && !saved.competencyResults.coverage
    ? buildSessionReport(id, saved.config, { turns: saved.transcript }, Date.parse(saved.createdAt)) : saved;
  if (!report) {
    return (
      <EmptyState
        title={c.notFoundT}
        description={c.notFoundD}
        action={<Button onClick={() => router.push("/history")}>{c.history}</Button>}
      />
    );
  }
  const eligibleReport = report;
  const pending = eligibleReport.transcript.flatMap((answer, index) => {
    const question = eligibleReport.transcript[index - 1]?.asked;
    return answer.assessment?.source === "unavailable" && question ? [{ answer, question, index }] : [];
  });
  const en = lang === "en";
  const retryMissing = async () => {
    if (grading || !pending.length) return;
    setGrading(true);
    const turns = [...eligibleReport.transcript];
    try {
      for (const [attempt, { answer, question, index }] of pending.entries()) {
        setGradingMessage(en ? `Grading ${attempt + 1}/${pending.length}` : `Đang chấm lượt ${attempt + 1}/${pending.length}`);
        const response = await fetch("/api/v1/interview/evaluate", {
          method: "POST", headers: { "Content-Type": "application/json" }, signal: AbortSignal.timeout(100_000),
          body: JSON.stringify({
            mode: "retry_unavailable_turn", config: eligibleReport.config, aiConfig, question,
            answer: { id: answer.id, text: answer.text },
          }),
        });
        const data = await response.json().catch(() => null) as { assessment?: AnswerAssessment; error?: string } | null;
        if (!response.ok || !data?.assessment) throw new Error(data?.error ?? "grading");
        turns[index] = { ...answer, evaluationStatus: data.assessment.status,
          assessment: { ...data.assessment, nextAction: answer.assessment!.nextAction } };
        replaceInterviewReport(buildSessionReport(eligibleReport.sessionId, eligibleReport.config, { turns: [...turns] }, Date.parse(eligibleReport.createdAt)));
      }
      setGradingMessage(en ? "Report updated." : "Đã cập nhật báo cáo.");
    } catch (error) {
      const code = error instanceof Error ? error.message : "";
      const offline = ["no_provider", "network", "timeout", "http_503"].includes(code);
      setGradingMessage(en
        ? offline ? "The AI provider is unavailable. Check the connection and retry." : "AI could not grade this answer. Please try again."
        : offline ? "Chưa kết nối được với AI. Kiểm tra mô hình đang chạy rồi thử lại." : "AI chưa trả về đánh giá hợp lệ. Bạn có thể thử lại.");
    } finally {
      setGrading(false);
    }
  };
  return (
    <ReportBody
      report={report}
      regrade={{ remaining: pending.length, busy: grading, message: gradingMessage, start: () => void retryMissing() }}
      onDelete={() => {
        deleteInterviewReport(id);
        router.push("/history");
      }}
    />
  );
}
