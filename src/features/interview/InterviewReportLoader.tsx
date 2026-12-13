"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Printer, RotateCcw, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { EmptyState } from "@/components/common/empty-state";
import { SkeletonList } from "@/components/common/skeleton-card";
import { ScoreRing } from "@/components/common/score-ring";
import { LEVEL_META, TRACK_META } from "@/components/track/track-meta";
import { INTERVIEW_RUBRIC_LABELS } from "@/config/rubrics";
import { useI18n } from "@/core/i18n";
import { useAppStore } from "@/core/store/app-store";
import { buildSessionReport } from "@/core/interview/session-report";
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
    <section className="rounded-[var(--r-lg)] border border-[var(--border)] bg-[var(--surface)] p-5 print:break-inside-avoid">
      <h2 className="mb-4 text-[16px] font-semibold">{title}</h2>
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

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-[13px] text-[var(--muted)]">
            {track.label[lang]} · {LEVEL_META[report.config.level][lang]} · {new Date(report.createdAt).toLocaleString(lang === "en" ? "en-US" : "vi-VN")}
          </p>
          <h1 className="mt-1 text-[26px] font-semibold tracking-tight">{c.title}</h1>
        </div>
        <div className="flex flex-wrap gap-2 print:hidden">
          <Button variant="outline" size="sm" onClick={() => window.print()}>
            <Printer aria-hidden="true" /> {c.print}
          </Button>
          {regrade && regrade.remaining > 0 && (
            <Button variant="outline" size="sm" disabled={regrade.busy} onClick={regrade.start}>
              {regrade.busy ? (en ? "Grading…" : "Đang chấm…")
                : en ? `Grade missing answers (${regrade.remaining})` : `Chấm lại lượt còn thiếu (${regrade.remaining})`}
            </Button>
          )}
          {onDelete && (
            <Button variant="outline" size="sm" disabled={regrade?.busy} onClick={() => setConfirm(true)}>
              <Trash2 aria-hidden="true" /> {c.del}
            </Button>
          )}
          <Button size="sm" onClick={() => router.push("/interview")}>
            <RotateCcw aria-hidden="true" /> {c.again}
          </Button>
        </div>
      </header>
      {regrade?.message && <p role="status" className="text-[13px] text-[var(--text-secondary)]">{regrade.message}</p>}

      <div className="grid gap-5 md:grid-cols-[260px_1fr]">
        <section className="flex flex-col items-center gap-4 rounded-[var(--r-lg)] border border-[var(--border)] bg-[var(--surface)] p-6 text-center">
          {competencies?.noScore ? (
            <p className="text-[15px] font-semibold">{unscored}</p>
          ) : <>
          <ScoreRing score={report.totalScore} size={132} strokeWidth={9} />
          <p className="text-[15px] font-semibold" style={{ color: scoreTone(report.totalScore) }}>
            {competencies?.provisional ? (en ? "Provisional score" : "Điểm tạm thời") : report.readinessLevel}
          </p>
          <div className="grid w-full grid-cols-2 gap-3 text-left">
            <div className="rounded-[var(--r-sm)] bg-[var(--surface-subtle)] p-3">
              <p className="text-[12px] text-[var(--muted)]">{c.content}{!competencies ? " · 70%" : ""}</p>
              <p className="font-mono text-[20px] font-semibold">{competencies && !competencies.availableCriteria.some((key) => key !== "communication") ? "—" : report.contentScore}</p>
            </div>
            <div className="rounded-[var(--r-sm)] bg-[var(--surface-subtle)] p-3">
              <p className="text-[12px] text-[var(--muted)]">{c.comm}{!competencies ? " · 30%" : ""}</p>
              <p className="font-mono text-[20px] font-semibold">{competencies && !competencies.availableCriteria.includes("communication") ? "—" : report.communicationScore}</p>
            </div>
          </div>
          </>}
          {competencies?.assistedOnly && <p className="text-sm">{en ? "Based on assisted answers only." : "Điểm dựa trên các lượt có hỗ trợ."}</p>}
        </section>

        <Section title={c.rubric}>
          <ul className="space-y-3.5">
            {Object.entries(competencies?.criterionScores ?? report.rubricScores).map(([key, v]) => {
              const weight = competencies ? undefined : INTERVIEW_RUBRIC_LABELS.find((r) => r.key === key)?.weight;
              return (
                <li key={key}>
                  <div className="flex items-baseline justify-between text-[13px]">
                    <span>
                      {criterionLabels[key] ?? key} {weight && <span className="text-[var(--muted)]">{weight}</span>}
                    </span>
                    <span className="font-mono font-semibold">{v}</span>
                  </div>
                  <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-[var(--surface-hover)]" role="progressbar" aria-valuenow={v} aria-valuemin={0} aria-valuemax={100}>
                    <div className="h-full rounded-full" style={{ width: `${v}%`, background: scoreTone(v) }} />
                  </div>
                </li>
              );
            })}
          </ul>
          {competencies?.noScore && <p className="text-[13px] text-[var(--muted)]">{unscored}</p>}
        </Section>
      </div>

      {competencies && competencies.topics.length > 0 && (
        <Section title={en ? "Competency coverage" : "Kết quả theo nhóm năng lực"}>
          {competencies.coverage && <p className="mb-3 text-sm text-[var(--muted)]">
            {en ? "Assessed" : "Đã chấm"} {competencies.coverage.assessed}/{competencies.coverage.total} · {en ? "Asked" : "Đã hỏi"} {competencies.coverage.asked}/{competencies.coverage.total}
          </p>}
          <ul className="divide-y divide-[var(--border)]">
            {competencies.topics.map((topic) => (
              <li key={topic.topic} className="flex flex-wrap justify-between gap-2 py-2 text-[13px]">
                <span>{topic.topic}</span>
                <span className="text-[var(--text-secondary)]">
                  {topic.score === null ? statusLabels[topic.status ?? "NOT_ASKED"] : `${topic.score}/100 · ${topic.observed} ${en ? "independent" : "lượt tự trả lời"}`}
                  {topic.score !== null && topic.status === "PARTIALLY_ASSESSED" && ` · ${statusLabels.PARTIALLY_ASSESSED}`}
                  {topic.assisted > 0 && ` · ${topic.assisted} ${en ? "assisted" : "lượt có hỗ trợ"}`}
                </span>
              </li>
            ))}
          </ul>
        </Section>
      )}

      <Section title={c.speech}>
        {voice ? (
          <dl className="grid grid-cols-3 gap-3 text-center">
            {[
              [c.wpm, sm.wpm],
              [c.fillers, sm.fillerCount],
              [c.words, sm.totalWords],
            ].map(([k, v]) => (
              <div key={String(k)} className="rounded-[var(--r-sm)] bg-[var(--surface-subtle)] p-3">
                <dt className="text-[12px] text-[var(--muted)]">{k}</dt>
                <dd className="font-mono text-[20px] font-semibold">{v}</dd>
              </div>
            ))}
          </dl>
        ) : (
          <p className="text-[14px] text-[var(--text-secondary)]">{c.textOnly}</p>
        )}
      </Section>

      <div className="grid gap-5 md:grid-cols-2">
        <Section title={c.strengths}>
          <List items={report.strengths} none={c.none} />
        </Section>
        <Section title={c.weaknesses}>
          <List items={report.weaknesses} none={c.none} />
        </Section>
      </div>

      <Section title={c.questions}>
        <ol className="space-y-2">
          {report.questionEvaluations.map((q, i) => (
            <li key={i}>
              <details className="group rounded-[var(--r-md)] border border-[var(--border)] open:bg-[var(--surface-subtle)]">
                <summary className="flex cursor-pointer items-center justify-between gap-3 px-4 py-3 text-[14px]">
                  <span className="min-w-0 truncate font-medium">
                    {i + 1}. {q.question}
                  </span>
                  <span className="shrink-0 font-mono font-semibold" style={{ color: q.score == null ? undefined : scoreTone(q.score * 10) }}>
                    {q.skipped ? (en ? "Skipped" : "Đã bỏ qua") : q.score == null || q.scored === false
                      ? statusLabels[q.status ?? "UNANSWERED"] : `${q.score}/10`}
                  </span>
                </summary>
                <div className="space-y-3 px-4 pb-4 text-[14px] text-[var(--text-secondary)]">
                  <Block label={c.yours}>{q.userAnswer || statusLabels.UNANSWERED}</Block>
                  {(q.feedback || q.status === "EVALUATION_FAILED" || q.status === "PENDING") && <Block label={c.feedback}>{q.feedback || statusLabels[q.status!]}</Block>}
                  {q.failureReason && <p className="text-xs text-[var(--muted)]">{en ? "Grading error" : "Lỗi chấm điểm"} · {q.failureReason}</p>}
                  {q.improvement && <Block label={en ? "How to improve" : "Gợi ý cải thiện"}>{q.improvement}</Block>}
                  {q.assisted && <p>{en ? "Answered with assistance" : "Trả lời sau khi được hỗ trợ"}</p>}
                  {q.excluded && <p>{en ? "Revised in a later answer" : "Đã được đính chính ở lượt sau"}</p>}
                  {!!q.correctPoints?.length && <Block label={en ? "Correct points" : "Ý trả lời đúng"}><List items={q.correctPoints} none={c.none} /></Block>}
                  {!!q.missingPoints?.length && <Block label={en ? "Missing points" : "Ý còn thiếu"}><List items={q.missingPoints} none={c.none} /></Block>}
                  {!!q.misconceptions?.length && <Block label={en ? "Misconceptions" : "Kiến thức hiểu sai"}><List items={q.misconceptions} none={c.none} /></Block>}
                  {!!Object.keys(q.criteria ?? {}).length && <Block label={c.rubric}>
                    <ul>{Object.entries(q.criteria!).map(([key, score]) => <li key={key}>{criterionLabels[key] ?? key} · {score}/10</li>)}</ul>
                  </Block>}
                  {q.evidence && <Block label={c.evidence}>“{q.evidence}”</Block>}
                  {q.improvedAnswer && <Block label={c.better}>{q.improvedAnswer}</Block>}
                </div>
              </details>
            </li>
          ))}
        </ol>
      </Section>

      <Section title={c.next}>
        <List items={report.nextSteps} none={c.none} />
        {!!competencies?.topicsToPractice.length && <Block label={en ? "Topics for the next interview" : "Chủ đề cho buổi tiếp theo"}>
          <List items={competencies.topicsToPractice} none={c.none} />
        </Block>}
        <div className="mt-4 flex flex-wrap gap-2 print:hidden">
          <Button asChild size="sm" variant="outline">
            <Link href={`/questions?track=${report.config.track}`}>{TRACK_META[report.config.track].short[lang]} · {lang === "en" ? "Question bank" : "Ngân hàng câu hỏi"}</Link>
          </Button>
          <Button asChild size="sm" variant="outline">
            <Link href={`/roadmaps/${report.config.track}`}>{lang === "en" ? "Roadmap" : "Lộ trình"}</Link>
          </Button>
        </div>
      </Section>

      <details className="rounded-[var(--r-lg)] border border-[var(--border)] bg-[var(--surface)] print:hidden">
        <summary className="cursor-pointer px-5 py-4 text-[15px] font-semibold">{c.transcript}</summary>
        <ol className="space-y-3 px-5 pb-5">
          {report.transcript.map((t) => (
            <li key={t.id} className="text-[14px]">
              <p className="text-[12px] font-semibold uppercase text-[var(--muted)]">{t.speaker === "ai" ? c.ai : c.you}</p>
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
              <Button variant="outline" onClick={() => setConfirm(false)}>{c.cancel}</Button>
              <Button variant="destructive" onClick={onDelete}>{c.del}</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}

function List({ items, none }: { items: string[]; none: string }) {
  if (!items?.length) return <p className="text-[14px] text-[var(--muted)]">{none}</p>;
  return (
    <ul className="space-y-2 text-[14px] text-[var(--text-secondary)]">
      {items.map((x, i) => (
        <li key={i} className="flex gap-2">
          <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-[var(--accent)]" aria-hidden="true" />
          {x}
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
          method: "POST", headers: { "Content-Type": "application/json" }, signal: AbortSignal.timeout(75_000),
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
