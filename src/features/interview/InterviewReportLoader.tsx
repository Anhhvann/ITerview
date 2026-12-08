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
import type { InterviewReport } from "@/types";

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

export function ReportBody({ report, onDelete }: { report: InterviewReport; onDelete?: () => void }) {
  const { lang } = useI18n();
  const c = COPY[lang === "en" ? "en" : "vi"];
  const router = useRouter();
  const [confirm, setConfirm] = useState(false);
  const track = TRACK_META[report.config.track];
  const user = report.transcript.filter((x) => x.speaker === "user");
  const voice = user.filter((x) => x.inputMode === "voice").length > 0;
  const sm = report.speechMetrics;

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
          {onDelete && (
            <Button variant="outline" size="sm" onClick={() => setConfirm(true)}>
              <Trash2 aria-hidden="true" /> {c.del}
            </Button>
          )}
          <Button size="sm" onClick={() => router.push("/interview")}>
            <RotateCcw aria-hidden="true" /> {c.again}
          </Button>
        </div>
      </header>

      <div className="grid gap-5 md:grid-cols-[260px_1fr]">
        <section className="flex flex-col items-center gap-4 rounded-[var(--r-lg)] border border-[var(--border)] bg-[var(--surface)] p-6 text-center">
          <ScoreRing score={report.totalScore} size={132} strokeWidth={9} />
          <p className="text-[15px] font-semibold" style={{ color: scoreTone(report.totalScore) }}>
            {report.readinessLevel}
          </p>
          <div className="grid w-full grid-cols-2 gap-3 text-left">
            <div className="rounded-[var(--r-sm)] bg-[var(--surface-subtle)] p-3">
              <p className="text-[12px] text-[var(--muted)]">{c.content} · 70%</p>
              <p className="font-mono text-[20px] font-semibold">{report.contentScore}</p>
            </div>
            <div className="rounded-[var(--r-sm)] bg-[var(--surface-subtle)] p-3">
              <p className="text-[12px] text-[var(--muted)]">{c.comm} · 30%</p>
              <p className="font-mono text-[20px] font-semibold">{report.communicationScore}</p>
            </div>
          </div>
        </section>

        <Section title={c.rubric}>
          <ul className="space-y-3.5">
            {INTERVIEW_RUBRIC_LABELS.map((r) => {
              const v = report.rubricScores[r.key];
              return (
                <li key={r.key}>
                  <div className="flex items-baseline justify-between text-[13px]">
                    <span>
                      {lang === "en" ? RUBRIC_EN[r.key] : r.label} <span className="text-[var(--muted)]">{r.weight}</span>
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
        </Section>
      </div>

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
                  <span className="shrink-0 font-mono font-semibold" style={{ color: scoreTone(q.score * 10) }}>
                    {q.score}/10
                  </span>
                </summary>
                <div className="space-y-3 px-4 pb-4 text-[14px] text-[var(--text-secondary)]">
                  <Block label={c.yours}>{q.userAnswer}</Block>
                  <Block label={c.feedback}>{q.feedback}</Block>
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
        {c.engine}: {report.engineUsed}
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
      <p className="mt-0.5 whitespace-pre-wrap">{children}</p>
    </div>
  );
}

export function InterviewReportLoader({ id }: { id: string }) {
  const { lang } = useI18n();
  const c = COPY[lang === "en" ? "en" : "vi"];
  const router = useRouter();
  const { interviewReports, hydrated, deleteInterviewReport } = useAppStore();
  if (!hydrated) return <SkeletonList rows={4} />;
  const report = interviewReports.find((r) => r.sessionId === id);
  if (!report) {
    return (
      <EmptyState
        title={c.notFoundT}
        description={c.notFoundD}
        action={<Button onClick={() => router.push("/history")}>{c.history}</Button>}
      />
    );
  }
  return (
    <ReportBody
      report={report}
      onDelete={() => {
        deleteInterviewReport(id);
        router.push("/history");
      }}
    />
  );
}
