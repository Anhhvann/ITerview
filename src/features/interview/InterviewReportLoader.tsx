"use client";

import { RebuildRoadmapCard } from "./RebuildRoadmapCard";
import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Printer, RotateCcw, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { EmptyState } from "@/components/common/empty-state";
import { SkeletonList } from "@/components/common/skeleton-card";
import { LEVEL_META, TRACK_META } from "@/components/track/track-meta";
import { INTERVIEW_RUBRIC_LABELS } from "@/config/rubrics";
import { useI18n } from "@/core/i18n";
import { useAppStore } from "@/core/store/app-store";
import { buildSessionReport } from "@/core/interview/session-report";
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
  return score >= 72 ? "var(--success)" : score >= 58 ? "var(--text-secondary)" : "var(--accent)";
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

  const scoredCount = report.questionEvaluations.filter((q) => q.score != null && q.scored !== false).length;
  const statusText = (q: InterviewReport["questionEvaluations"][number]) =>
    q.skipped ? (en ? "skipped · 0" : "bỏ qua · 0")
      : q.score == null || q.scored === false ? statusLabels[q.status ?? "UNANSWERED"].toLowerCase()
        : `${q.score}/10`;

  return (
    <div className="mx-auto max-w-5xl">
      {/* Masthead */}
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border)] pb-5">
        <div className="min-w-0">
          <p className="label-mono">
            {track.label[lang]} · {LEVEL_META[report.config.level][lang]} · {new Date(report.createdAt).toLocaleString(lang === "en" ? "en-GB" : "vi-VN", { dateStyle: "short", timeStyle: "short" })}
          </p>
          <h1 className="font-display mt-2 text-[34px] leading-tight text-[var(--text)]">{c.title}</h1>
        </div>
        <div className="flex flex-wrap gap-1.5 print:hidden">
          <Button variant="ghost" size="sm" onClick={() => window.print()}>
            <Printer className="h-3.5 w-3.5" aria-hidden="true" /> {c.print}
          </Button>
          {regrade && regrade.remaining > 0 && (
            <Button variant="outline" size="sm" className="border-[var(--accent-border)] text-[var(--accent)]" disabled={regrade.busy} onClick={regrade.start}>
              {regrade.busy ? (en ? "Grading…" : "Đang chấm…")
                : en ? `Grade missing answers (${regrade.remaining})` : `Chấm lại lượt còn thiếu (${regrade.remaining})`}
            </Button>
          )}
          {onDelete && (
            <Button variant="ghost" size="sm" disabled={regrade?.busy} onClick={() => setConfirm(true)}>
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" /> {c.del}
            </Button>
          )}
          <Button size="sm" onClick={() => router.push("/interview")}>
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" /> {c.again}
          </Button>
        </div>
      </header>
      {regrade?.message && <p role="status" className="mt-3 text-[13px] text-[var(--text-secondary)]">{regrade.message}</p>}

      {/* Scorecard */}
      <section className="mt-6 grid border border-[var(--border)] bg-[var(--surface)] lg:grid-cols-[280px_minmax(0,1fr)] print:break-inside-avoid">
        <div className="flex flex-col justify-between gap-6 border-b border-[var(--border)] p-6 lg:border-b-0 lg:border-r">
          <div>
            <p className="label-mono">{en ? "Overall" : "Tổng điểm"}</p>
            {competencies?.noScore ? (
              <p className="font-display mt-3 text-[26px] leading-tight text-[var(--text-secondary)]">{unscored}</p>
            ) : (
              <>
                <p className="mt-2 flex items-baseline gap-1">
                  <span className="font-display num text-[76px] leading-none" style={{ color: scoreTone(report.totalScore) }}>
                    {Math.round(report.totalScore)}
                  </span>
                  <span className="text-[16px] text-[var(--muted)]">/100</span>
                </p>
                <p className="mt-2 text-[13px] text-[var(--text-secondary)]">
                  {competencies?.provisional ? (en ? "Provisional" : "Tạm tính") : report.readinessLevel}
                </p>
              </>
            )}
            {competencies?.assistedOnly && (
              <p className="mt-2 text-[12px] text-[var(--warning)]">
                {en ? "Based on assisted answers only." : "Điểm dựa trên các lượt có hỗ trợ."}
              </p>
            )}
          </div>
          <dl className="grid grid-cols-3 gap-3 border-t border-[var(--border)] pt-4 font-mono text-[11px] text-[var(--muted)]">
            <div>
              <dt>{c.content}</dt>
              <dd className="mt-1 text-[16px] text-[var(--text)] num">
                {competencies?.noScore || (competencies && !competencies.availableCriteria.some((key) => key !== "communication")) ? "—" : report.contentScore}
              </dd>
            </div>
            <div>
              <dt>{c.comm}</dt>
              <dd className="mt-1 text-[16px] text-[var(--text)] num">
                {competencies?.noScore || (competencies && !competencies.availableCriteria.includes("communication")) ? "—" : report.communicationScore}
              </dd>
            </div>
            <div>
              <dt>{en ? "Graded" : "Đã chấm"}</dt>
              <dd className="mt-1 text-[16px] text-[var(--text)] num">{scoredCount}/{report.questionEvaluations.length}</dd>
            </div>
          </dl>
        </div>

        <div className="p-6">
          <p className="label-mono">{c.rubric}</p>
          {competencies?.noScore || criterionItems.length === 0 ? (
            <p className="mt-3 text-[13.5px] text-[var(--muted)]">{unscored}</p>
          ) : (
            <dl className="mt-3 divide-y divide-[var(--border)]">
              {criterionItems.map((item) => (
                <div key={item.key} className="grid grid-cols-[minmax(0,180px)_1fr_40px] items-center gap-4 py-2.5">
                  <dt className="truncate text-[13.5px] text-[var(--text-secondary)]">{item.label}</dt>
                  <div className="h-[3px] bg-[var(--border)]">
                    <div className="h-full" style={{ width: `${Math.max(2, item.score)}%`, background: scoreTone(item.score) }} />
                  </div>
                  <dd className="text-right font-mono text-[13px] num" style={{ color: scoreTone(item.score) }}>{item.score}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      </section>

      {/* Strengths / gaps / delivery */}
      <section className="mt-6 grid border-y border-[var(--border)] md:grid-cols-3 print:break-inside-avoid">
        <div className="py-5 md:pr-6">
          <p className="label-mono">{c.strengths}</p>
          <div className="mt-3"><List items={report.strengths} none={c.none} mark="+" /></div>
        </div>
        <div className="border-t border-[var(--border)] py-5 md:border-l md:border-t-0 md:px-6">
          <p className="label-mono">{c.weaknesses}</p>
          <div className="mt-3"><List items={report.weaknesses} none={c.none} mark="−" /></div>
        </div>
        <div className="border-t border-[var(--border)] py-5 md:border-l md:border-t-0 md:pl-6">
          <p className="label-mono">{c.speech}</p>
          {voice ? (
            <dl className="mt-3 grid grid-cols-3 gap-3 font-mono text-[11px] text-[var(--muted)]">
              {[[c.wpm, sm.wpm], [c.fillers, sm.fillerCount], [c.words, sm.totalWords]].map(([k, v]) => (
                <div key={String(k)}>
                  <dt>{k}</dt>
                  <dd className="mt-1 text-[18px] text-[var(--text)] num">{v}</dd>
                </div>
              ))}
            </dl>
          ) : (
            <p className="mt-3 text-[13px] leading-relaxed text-[var(--text-secondary)]">{c.textOnly}</p>
          )}
        </div>
      </section>

      {/* Topics */}
      {competencies && competencies.topics.length > 0 && (
        <section className="mt-10 print:break-inside-avoid">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-display text-[24px]">{en ? "By topic" : "Theo chủ đề"}</h2>
            {competencies.coverage && (
              <p className="font-mono text-[11.5px] text-[var(--muted)]">
                {en ? "graded" : "đã chấm"} {competencies.coverage.assessed}/{competencies.coverage.total} · {en ? "asked" : "đã hỏi"} {competencies.coverage.asked}/{competencies.coverage.total}
              </p>
            )}
          </div>
          <table className="mt-3 w-full border-t border-[var(--border-strong)] text-[13.5px]">
            <tbody>
              {[...competencies.topics]
                .sort((a, b) => (a.score === null ? 1 : 0) - (b.score === null ? 1 : 0) || (a.score ?? 0) - (b.score ?? 0))
                .map((topic) => (
                  <tr key={topic.topic} className="border-b border-[var(--border)]">
                    <td className={cn("py-2.5 pr-4", topic.score === null ? "text-[var(--muted)]" : "text-[var(--text)]")}>{topic.topic}</td>
                    <td className="hidden w-[36%] py-2.5 pr-4 sm:table-cell">
                      {topic.score !== null && (
                        <div className="h-[3px] bg-[var(--border)]">
                          <div className="h-full" style={{ width: `${Math.max(2, topic.score)}%`, background: scoreTone(topic.score) }} />
                        </div>
                      )}
                    </td>
                    <td className="py-2.5 text-right font-mono text-[12px] num" style={{ color: topic.score === null ? "var(--muted)" : scoreTone(topic.score) }}>
                      {topic.score === null ? statusLabels[topic.status ?? "NOT_ASKED"].toLowerCase() : topic.score}
                      {topic.assisted > 0 && <span className="text-[var(--muted)]"> · {topic.assisted} {en ? "assisted" : "có hỗ trợ"}</span>}
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </section>
      )}

      {/* Questions */}
      <section className="mt-10">
        <h2 className="font-display text-[24px]">{c.questions}</h2>
        {report.questionEvaluations.length === 0 ? (
          <p className="mt-3 text-[13.5px] text-[var(--muted)]">{c.none}</p>
        ) : (
          <div className="mt-3 grid items-start gap-6 lg:grid-cols-[240px_minmax(0,1fr)]">
            <nav aria-label={en ? "Questions" : "Câu hỏi"} className="border-t border-[var(--border-strong)] lg:sticky lg:top-20 print:hidden">
              <ol>
                {report.questionEvaluations.map((q, i) => {
                  const active = selectedIdx === i;
                  return (
                    <li key={i} className="border-b border-[var(--border)]">
                      <button
                        type="button"
                        onClick={() => selectQuestion(i)}
                        className={cn(
                          "relative grid w-full grid-cols-[24px_1fr] gap-2 py-2.5 pl-3 pr-2 text-left transition-colors cursor-pointer",
                          active ? "bg-[var(--surface)]" : "hover:bg-[var(--surface)]/60"
                        )}
                      >
                        {active && <span className="absolute inset-y-0 left-0 w-[2px] bg-[var(--accent)]" aria-hidden="true" />}
                        <span className="pt-0.5 font-mono text-[11px] text-[var(--muted)]">{String(i + 1).padStart(2, "0")}</span>
                        <span className="min-w-0">
                          <span className={cn("line-clamp-2 text-[13px] leading-snug", active ? "text-[var(--text)]" : "text-[var(--text-secondary)]")}>{q.question}</span>
                          <span className="mt-0.5 block font-mono text-[11px] num" style={{ color: q.score == null || q.scored === false ? "var(--muted)" : scoreTone(q.score * 10) }}>
                            {statusText(q)}
                          </span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ol>
            </nav>

            <ol className="space-y-3">
              {report.questionEvaluations.map((q, i) => (
                <li key={i} id={`report-q-${i}`}>
                  <details
                    open={selectedIdx === i}
                    onToggle={(e) => {
                      if ((e.currentTarget as HTMLDetailsElement).open) setSelectedIdx(i);
                    }}
                    className="group border border-[var(--border)] bg-[var(--surface)] open:border-[var(--border-strong)]"
                  >
                    <summary className="grid cursor-pointer list-none grid-cols-[28px_1fr_auto] items-start gap-2 px-5 py-4 [&::-webkit-details-marker]:hidden">
                      <span className="pt-[3px] font-mono text-[11px] text-[var(--muted)]">{String(i + 1).padStart(2, "0")}</span>
                      <span className="text-[14.5px] leading-snug text-[var(--text)]">{q.question}</span>
                      <span className="pt-[2px] font-mono text-[12px] num" style={{ color: q.score == null || q.scored === false ? "var(--muted)" : scoreTone(q.score * 10) }}>
                        {statusText(q)}
                      </span>
                    </summary>
                    <div className="space-y-5 border-t border-[var(--border)] px-5 py-5 pl-[57px] text-[14px] text-[var(--text-secondary)]">
                      <Block label={c.yours}>
                        <p className="border-l-2 border-[var(--border-strong)] pl-3 text-[var(--text)]">{q.userAnswer || statusLabels.UNANSWERED}</p>
                      </Block>

                      {(q.feedback || q.status === "EVALUATION_FAILED" || q.status === "PENDING") && (
                        <Block label={c.feedback}>{q.feedback || statusLabels[q.status!]}</Block>
                      )}
                      {q.failureReason && (
                        <p className="font-mono text-[11px] text-[var(--muted)]">{en ? "Grading error" : "Lỗi chấm điểm"} · {q.failureReason}</p>
                      )}
                      {q.improvement && <Block label={en ? "How to improve" : "Gợi ý cải thiện"}>{q.improvement}</Block>}
                      {q.assisted && <p className="text-[12px] text-[var(--warning)]">{en ? "Answered with assistance" : "Trả lời sau khi được hỗ trợ"}</p>}
                      {q.excluded && <p className="text-[12px] text-[var(--muted)]">{en ? "Revised in a later answer" : "Đã được đính chính ở lượt sau"}</p>}

                      {(!!q.correctPoints?.length || !!q.missingPoints?.length) && (
                        <div className="grid gap-5 sm:grid-cols-2">
                          {!!q.correctPoints?.length && (
                            <Block label={en ? "Got right" : "Ý đúng"}><List items={q.correctPoints} none={c.none} mark="+" /></Block>
                          )}
                          {!!q.missingPoints?.length && (
                            <Block label={en ? "Missing" : "Ý còn thiếu"}><List items={q.missingPoints} none={c.none} mark="−" /></Block>
                          )}
                        </div>
                      )}
                      {!!q.misconceptions?.length && (
                        <Block label={en ? "Misconceptions" : "Hiểu sai"}><List items={q.misconceptions} none={c.none} mark="×" /></Block>
                      )}

                      {!!Object.keys(q.criteria ?? {}).length && (
                        <Block label={c.rubric}>
                          <p className="font-mono text-[12px] text-[var(--text-secondary)]">
                            {Object.entries(q.criteria!).map(([key, score]) => `${criterionLabels[key] ?? key} ${score}/10`).join("  ·  ")}
                          </p>
                        </Block>
                      )}
                      {q.evidence && <Block label={c.evidence}><span className="italic">“{q.evidence}”</span></Block>}

                      {q.improvedAnswer && (
                        <div className="border-l-2 border-[var(--accent)] bg-[var(--surface-subtle)] px-4 py-3.5">
                          <p className="label-mono !text-[var(--accent)]">{c.better}</p>
                          <div className="mt-1.5 whitespace-pre-wrap text-[14px] leading-relaxed text-[var(--text)]">{q.improvedAnswer}</div>
                        </div>
                      )}
                    </div>
                  </details>
                </li>
              ))}
            </ol>
          </div>
        )}
      </section>

      {/* Next */}
      <section className="mt-10 border-t border-[var(--border-strong)] pt-6 print:break-inside-avoid">
        <h2 className="font-display text-[24px]">{c.next}</h2>
        <div className="mt-4 grid gap-6 md:grid-cols-2">
          <div>
            <List items={report.nextSteps} none={c.none} mark="→" />
          </div>
          {!!competencies?.topicsToPractice.length && (
            <Block label={en ? "Topics for the next interview" : "Chủ đề cho buổi tiếp theo"}>
              <List items={competencies.topicsToPractice} none={c.none} mark="→" />
            </Block>
          )}
        </div>
        <RebuildRoadmapCard report={report} />
        <div className="mt-4 flex flex-wrap gap-4 text-[13.5px] print:hidden">
          <Link className="text-[var(--text-secondary)] underline-offset-4 hover:text-[var(--text)] hover:underline" href={`/questions?track=${report.config.track}`}>
            {lang === "en" ? "Question bank" : "Ngân hàng câu hỏi"} · {TRACK_META[report.config.track].short[lang]}
          </Link>
          <Link className="text-[var(--text-secondary)] underline-offset-4 hover:text-[var(--text)] hover:underline" href={`/roadmaps/${report.config.track}`}>
            {lang === "en" ? "Roadmap" : "Lộ trình"}
          </Link>
        </div>
      </section>

      <details className="mt-10 border-t border-[var(--border)] print:hidden">
        <summary className="cursor-pointer py-4 text-[14px] text-[var(--text-secondary)] hover:text-[var(--text)]">{c.transcript}</summary>
        <ol className="divide-y divide-[var(--border)] border-t border-[var(--border)]">
          {report.transcript.map((t) => (
            <li key={t.id} className="grid grid-cols-[90px_1fr] gap-3 py-3 text-[13.5px]">
              <span className={cn("font-mono text-[11px]", t.speaker === "ai" ? "text-[var(--accent)]" : "text-[var(--muted)]")}>{t.speaker === "ai" ? c.ai : c.you}</span>
              <p className={t.speaker === "ai" ? "text-[var(--text)]" : "text-[var(--text-secondary)]"}>{t.text}</p>
            </li>
          ))}
        </ol>
      </details>

      <p className="py-6 font-mono text-[11px] text-[var(--muted)]">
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
              <Button variant="outline" onClick={() => setConfirm(false)}>{c.cancel}</Button>
              <Button variant="destructive" onClick={onDelete}>{c.del}</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}

function List({ items, none, mark = "·" }: { items: string[]; none: string; mark?: string }) {
  if (!items?.length) return <p className="text-[13px] text-[var(--muted)]">{none}</p>;
  return (
    <ul className="space-y-1.5 text-[13.5px] leading-relaxed text-[var(--text-secondary)]">
      {items.map((x, i) => (
        <li key={i} className="grid grid-cols-[14px_1fr] gap-1.5">
          <span className="font-mono text-[var(--muted)]" aria-hidden="true">{mark}</span>
          <span>{x}</span>
        </li>
      ))}
    </ul>
  );
}

function Block({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="label-mono">{label}</p>
      <div className="mt-1.5 whitespace-pre-wrap">{children}</div>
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
