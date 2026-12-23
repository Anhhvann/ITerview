"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { AlertCircle, ArrowRight, Check, CheckCircle2, Copy, Mic } from "lucide-react";
import { toast } from "sonner";
import { EmptyState } from "@/components/common/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useI18n } from "@/core/i18n";
import type { MessageKey } from "@/core/i18n/messages";
import { cn } from "@/lib/utils";
import type { CVAnalysis, CVJdGroup, CVJdRequirement, CVPredictedQuestion, CVQuestionType, CVRewriteSuggestion } from "@/types";
import {
  CV_CRITERIA_KEYS,
  buildSegments,
  countPlaceholders,
  fillPlaceholders,
  insertionSpots,
  priorityFixes,
  scoreBand,
  scoreTo4,
  wordDiff,
} from "./lib/cv-utils";

export const critLabel = (key: string, t: (k: MessageKey) => string, fallback: string) =>
  (CV_CRITERIA_KEYS as readonly string[]).includes(key) ? t(`cv.crit.${key}` as MessageKey) : fallback;

/* ------------------------------------------------------------------ Overview */

export function OverviewTab({ a }: { a: CVAnalysis }) {
  const { t, lang } = useI18n();
  const vi = lang === "vi";
  const fixes = priorityFixes(a.categoryScores, 3);
  return (
    <div className="space-y-10">
      <div className="grid overflow-hidden rounded-[var(--r-lg)] border border-[var(--border)] md:grid-cols-2">
        <section className="p-5 sm:p-6">
          <h3 className="flex items-center justify-between gap-2 text-[14.5px] font-semibold text-[var(--text)]">
            <span className="flex items-center gap-2">
              <CheckCircle2 strokeWidth={2} className="h-4 w-4 text-[var(--success)]" aria-hidden="true" />
              {vi ? "Điểm mạnh của CV" : "What works"}
            </span>
            <span className="num font-mono text-[12px] font-normal text-[var(--muted)]">{a.strengths.length}</span>
          </h3>
          <ul className="mt-4 space-y-3.5">
            {a.strengths.map((s, i) => (
              <li key={i} className="flex gap-2.5 text-[14px] leading-relaxed text-[var(--text-secondary)]">
                <Check strokeWidth={2} className="mt-1 h-3.5 w-3.5 shrink-0 text-[var(--success)]" aria-hidden="true" />
                <span>{s}</span>
              </li>
            ))}
            {a.strengths.length === 0 && <li className="text-[13px] text-[var(--muted)]">{vi ? "Chưa ghi nhận." : "None recorded."}</li>}
          </ul>
        </section>
        <section className="border-t border-[var(--border)] p-5 sm:p-6 md:border-l md:border-t-0">
          <h3 className="flex items-center justify-between gap-2 text-[14.5px] font-semibold text-[var(--text)]">
            <span className="flex items-center gap-2">
              <AlertCircle strokeWidth={2} className="h-4 w-4 text-[var(--warning)]" aria-hidden="true" />
              {vi ? "Điểm cần cải thiện" : "What to improve"}
            </span>
            <span className="num font-mono text-[12px] font-normal text-[var(--muted)]">{a.weaknesses.length}</span>
          </h3>
          <ul className="mt-4 space-y-3.5">
            {a.weaknesses.map((s, i) => (
              <li key={i} className="flex gap-2.5 text-[14px] leading-relaxed text-[var(--text-secondary)]">
                <ArrowRight strokeWidth={2} className="mt-1 h-3.5 w-3.5 shrink-0 text-[var(--accent)]" aria-hidden="true" />
                <span>{s}</span>
              </li>
            ))}
            {a.weaknesses.length === 0 && <li className="text-[13px] text-[var(--muted)]">{vi ? "Chưa ghi nhận." : "None recorded."}</li>}
          </ul>
        </section>
      </div>

      <section>
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <h3 className="font-display text-[20px] text-[var(--text)]">{t("cv.overview.fixes")}</h3>
          <p className="text-[12.5px] text-[var(--muted)]">{t("cv.overview.fixesNote")}</p>
        </div>
        <ol className="mt-3 divide-y divide-[var(--border)] border-y border-[var(--border)]">
          {fixes.map((f, i) => (
            <li key={f.key} className="grid grid-cols-[32px_minmax(0,1fr)_auto] gap-3 py-4">
              <span className="num font-mono text-[13px] text-[var(--accent)]">0{i + 1}</span>
              <div className="min-w-0">
                <p className="text-[14.5px] font-medium text-[var(--text)]">{critLabel(f.key, t, f.label)}</p>
                <p className="mt-1 text-[13.5px] leading-relaxed text-[var(--text-secondary)]">{f.feedback}</p>
              </div>
              <span className="num pt-0.5 font-mono text-[12px] text-[var(--muted)]">{f.score}/100</span>
            </li>
          ))}
        </ol>
      </section>

      {a.detectedProjects.length > 0 && (
        <section>
          <h3 className="label-mono mb-2">{t("cv.overview.projects")}</h3>
          <ul className="flex flex-wrap gap-x-5 gap-y-1.5 text-[13.5px] text-[var(--text-secondary)]">
            {a.detectedProjects.map((p, i) => (
              <li key={i} className="flex items-center gap-2">
                <span className="h-1 w-1 rounded-full bg-[var(--muted)]" aria-hidden="true" />
                {p}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ Likely interview questions */

const Q_TYPE: Record<CVQuestionType, [string, string]> = {
  deep: ["Hỏi sâu kỹ thuật", "Technical deep dive"],
  project: ["Kinh nghiệm dự án", "Project experience"],
  theory: ["Lý thuyết nền tảng", "Fundamentals"],
  tradeoff: ["Edge case & trade-off", "Edge cases & trade-offs"],
  behavioral: ["Tình huống & hành vi", "Behavioural"],
};
const Q_LEVEL: Record<CVPredictedQuestion["difficulty"], [string, string]> = {
  easy: ["Cơ bản", "Basic"],
  medium: ["Trung cấp", "Intermediate"],
  hard: ["Nâng cao", "Advanced"],
};

export function QuestionsTab({ a }: { a: CVAnalysis }) {
  const { lang } = useI18n();
  const vi = lang === "vi";
  const L = (p: [string, string]) => (vi ? p[0] : p[1]);
  const items: (Partial<CVPredictedQuestion> & { question: string })[] =
    a.questionDetails && a.questionDetails.length > 0 ? a.questionDetails : a.suggestedQuestions.map((question) => ({ question }));
  if (items.length === 0) {
    return <EmptyState title={vi ? "Chưa có câu hỏi dự đoán cho lần chấm này. Chấm lại CV để tạo." : "No predicted questions for this run. Re-score to generate them."} />;
  }
  return (
    <div>
      <p className="max-w-3xl text-[13.5px] leading-relaxed text-[var(--text-secondary)]">
        {vi
          ? `Đoán từ CV${a.jdText ? " và JD" : ""} của bạn: những câu người phỏng vấn dễ hỏi sâu vào chính dự án, kỹ năng bạn ghi${a.jdText ? " và yêu cầu trong JD" : ""}. Câu lý thuyết chung của vị trí vẫn cần ôn riêng.`
          : `Predicted from your CV${a.jdText ? " and the JD" : ""}: what an interviewer is likely to dig into. General theory for the role still needs its own revision.`}
      </p>
      <ol className="mt-5 divide-y divide-[var(--border)] border-y border-[var(--border)]">
        {items.map((q, i) => (
          <li key={i} className="grid grid-cols-[32px_minmax(0,1fr)] gap-3 py-5">
            <span className="num pt-0.5 font-mono text-[13px] text-[var(--accent)]">{String(i + 1).padStart(2, "0")}</span>
            <div className="min-w-0">
              <p className="text-[15px] font-medium leading-snug text-[var(--text)]">{q.question}</p>
              {(q.topic || q.type || q.difficulty) && (
                <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[11.5px] text-[var(--muted)]">
                  {q.topic && <span className="rounded-[var(--r-xs)] bg-[var(--surface-subtle)] px-1.5 py-0.5 text-[var(--text-secondary)]">{q.topic}</span>}
                  {q.type && <span>{L(Q_TYPE[q.type])}</span>}
                  {q.difficulty && (
                    <span className={q.difficulty === "hard" ? "text-[var(--accent)]" : undefined}>{L(Q_LEVEL[q.difficulty])}</span>
                  )}
                </p>
              )}
              {q.reason && (
                <p className="mt-3 border-l-2 border-[var(--border-strong)] pl-3 text-[13.5px] leading-relaxed text-[var(--text-secondary)]">
                  <span className="font-medium text-[var(--text)]">{vi ? "Vì sao câu này được hỏi: " : "Why you'll get this: "}</span>
                  {q.reason}
                </p>
              )}
              <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5">
                <Link
                  href={`/interview?cvId=${a.id}&topic=${encodeURIComponent(q.question)}`}
                  className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[var(--text-secondary)] transition-colors hover:text-[var(--accent)]"
                >
                  <Mic className="h-3.5 w-3.5" aria-hidden="true" />
                  {vi ? "Luyện câu này" : "Practise this one"}
                </Link>
                {q.topic && (
                  <Link
                    href={`/questions?track=${a.targetTrack}&q=${encodeURIComponent(q.topic)}`}
                    className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[var(--text-secondary)] transition-colors hover:text-[var(--accent)]"
                  >
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    {vi ? `Ôn câu hỏi ${q.topic}` : `Revise ${q.topic}`}
                  </Link>
                )}
              </div>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

/* ------------------------------------------------------------------ JD comparison */

const JD_GROUP: Record<CVJdGroup, [string, string]> = {
  experience: ["Kinh nghiệm", "Experience"],
  skills: ["Kỹ năng & công nghệ", "Skills & tech"],
  domain: ["Mảng chuyên môn", "Domain"],
  language: ["Ngoại ngữ", "Languages"],
  education: ["Học vấn & chứng chỉ", "Education & certs"],
  other: ["Khác", "Other"],
};
const JD_STATUS: Record<CVJdRequirement["status"], { vi: string; en: string; dot: string; text: string }> = {
  met: { vi: "Đáp ứng", en: "Met", dot: "bg-[var(--success)]", text: "text-[var(--success)]" },
  partial: { vi: "Một phần", en: "Partly", dot: "bg-[var(--warning)]", text: "text-[var(--warning)]" },
  missing: { vi: "Chưa có", en: "Missing", dot: "bg-[var(--accent)]", text: "text-[var(--accent)]" },
};

function StatusPill({ s, vi }: { s: CVJdRequirement["status"]; vi: boolean }) {
  const m = JD_STATUS[s];
  return (
    <span className={cn("inline-flex items-center gap-1.5 text-[12.5px] font-medium", m.text)}>
      <span className={cn("h-2 w-2 rounded-full", m.dot)} aria-hidden="true" />
      {vi ? m.vi : m.en}
    </span>
  );
}

export function JdTab({ a }: { a: CVAnalysis }) {
  const { lang } = useI18n();
  const vi = lang === "vi";
  const reqs = a.jdRequirements ?? [];
  const must = reqs.filter((r) => r.mandatory);
  const bonus = reqs.filter((r) => !r.mandatory);
  const mustMet = must.filter((r) => r.status === "met").length;
  const gaps = [...reqs.filter((r) => r.status !== "met")].sort((x, y) => Number(y.mandatory) - Number(x.mandatory));
  const groups = (Object.keys(JD_GROUP) as CVJdGroup[])
    .map((g) => ({ g, items: must.filter((r) => r.group === g) }))
    .filter((x) => x.items.length > 0);
  const kwTotal = a.detectedSkills.length + a.missingSkills.length;

  return (
    <div className="space-y-12">
      {reqs.length === 0 ? (
        <div className="border-l-2 border-[var(--accent)] py-1 pl-4">
          <p className="text-[14.5px] font-medium text-[var(--text)]">
            {a.jdText
              ? vi ? "Báo cáo này được tạo trước khi có phần đối chiếu JD." : "This report predates the JD comparison."
              : vi ? "Lần chấm này không kèm JD." : "This run had no job description."}
          </p>
          <p className="mt-1 max-w-2xl text-[13.5px] leading-relaxed text-[var(--text-secondary)]">
            {vi
              ? "Chấm lại và dán JD của vị trí bạn nhắm tới để xem từng yêu cầu: CV đáp ứng, đáp ứng một phần hay chưa có, kèm việc nên làm."
              : "Re-score with the job description to see each requirement marked met, partly met or missing, with what to do about it."}
          </p>
          <Link href={`/cv-analyzer?from=${a.id}`} className="mt-3 inline-flex items-center gap-1.5 text-[13px] font-medium text-[var(--accent)] hover:underline">
            {vi ? "Chấm lại với JD" : "Re-score with a JD"}
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      ) : (
        <>
          <section className="grid overflow-hidden rounded-[var(--r-lg)] border border-[var(--border)] md:grid-cols-[260px_minmax(0,1fr)]">
            <div className="p-5 sm:p-6">
              <p className="label-mono">{vi ? "Khớp JD · bắt buộc" : "JD match · required"}</p>
              <p className="mt-3 flex items-baseline gap-1.5">
                <span className="num text-[44px] font-semibold leading-none tracking-tight text-[var(--text)]">{mustMet}</span>
                <span className="num text-[18px] text-[var(--muted)]">/ {must.length}</span>
              </p>
              <p className="mt-2 text-[13px] text-[var(--text-secondary)]">
                {vi ? "yêu cầu bắt buộc đã đáp ứng rõ" : "required items clearly met"}
                {bonus.length > 0 && (
                  <>
                    {" · "}
                    {vi ? "điểm cộng" : "bonus"} {bonus.filter((r) => r.status === "met").length}/{bonus.length}
                  </>
                )}
              </p>
              <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1">
                {(["met", "partial", "missing"] as const).map((s) => (
                  <StatusPill key={s} s={s} vi={vi} />
                ))}
              </div>
            </div>
            <ul className="space-y-3.5 border-t border-[var(--border)] p-5 sm:p-6 md:border-l md:border-t-0">
              {groups.map(({ g, items }) => (
                <li key={g} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1.5">
                  <span className="text-[13.5px] text-[var(--text)]">{vi ? JD_GROUP[g][0] : JD_GROUP[g][1]}</span>
                  <span className="num font-mono text-[12px] text-[var(--muted)]">
                    {items.filter((r) => r.status === "met").length}/{items.length}
                  </span>
                  <span className="col-span-2 flex h-1.5 gap-0.5 overflow-hidden rounded-full">
                    {items.map((r, k) => (
                      <span key={k} className={cn("h-full flex-1", JD_STATUS[r.status].dot)} />
                    ))}
                  </span>
                </li>
              ))}
            </ul>
          </section>

          {gaps.length > 0 && (
            <section>
              <h3 className="font-display text-[20px] text-[var(--text)]">{vi ? "Còn thiếu" : "Gaps"}</h3>
              <ul className="mt-3 divide-y divide-[var(--border)] border-y border-[var(--border)]">
                {gaps.map((r, i) => (
                  <li key={i} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-3">
                    <span className="text-[14px] text-[var(--text)]">{r.requirement}</span>
                    <span className="font-mono text-[11.5px] text-[var(--muted)]">
                      <span className={r.mandatory ? "text-[var(--accent)]" : undefined}>{r.mandatory ? (vi ? "Bắt buộc" : "Required") : vi ? "Điểm cộng" : "Bonus"}</span>
                      {" · "}
                      {vi ? JD_STATUS[r.status].vi.toLowerCase() : JD_STATUS[r.status].en.toLowerCase()}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {[
            { title: vi ? "Bắt buộc" : "Required", list: must },
            { title: vi ? "Điểm cộng" : "Nice to have", list: bonus },
          ]
            .filter((s) => s.list.length > 0)
            .map((s) => (
              <section key={s.title}>
                <div className="flex items-baseline gap-3">
                  <h3 className="font-display text-[20px] text-[var(--text)]">{s.title}</h3>
                  <span className="num font-mono text-[12px] text-[var(--muted)]">
                    {vi ? "đáp ứng" : "met"} {s.list.filter((r) => r.status === "met").length}/{s.list.length}
                  </span>
                </div>
                <div className="mt-3 hidden grid-cols-[minmax(0,0.9fr)_minmax(0,1.4fr)_140px] gap-5 border-b border-[var(--border)] pb-2 md:grid">
                  <span className="label-mono">{vi ? "JD yêu cầu" : "JD asks for"}</span>
                  <span className="label-mono">{vi ? "CV của bạn" : "Your CV"}</span>
                  <span className="label-mono">{vi ? "Mức" : "Status"}</span>
                </div>
                <ul className="divide-y divide-[var(--border)] border-b border-[var(--border)] max-md:border-t">
                  {s.list.map((r, i) => (
                    <li key={i} className="grid gap-2 py-4 md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.4fr)_140px] md:gap-5">
                      <div>
                        <p className="text-[14px] font-medium text-[var(--text)]">{r.requirement}</p>
                        <p className="mt-0.5 font-mono text-[11px] text-[var(--muted)]">{vi ? JD_GROUP[r.group][0] : JD_GROUP[r.group][1]}</p>
                      </div>
                      <div className="text-[13.5px] leading-relaxed">
                        <p className={r.evidence ? "text-[var(--text-secondary)]" : "italic text-[var(--muted)]"}>
                          {r.evidence || (vi ? "Không thấy trong CV." : "Not found in the CV.")}
                        </p>
                        {r.advice && r.status !== "met" && (
                          <p className="mt-1.5 text-[var(--text)]">
                            <span className="font-medium">{vi ? "Nên làm: " : "Do: "}</span>
                            <span className="text-[var(--text-secondary)]">{r.advice}</span>
                          </p>
                        )}
                      </div>
                      <div>
                        <StatusPill s={r.status} vi={vi} />
                        {r.reason && <p className="mt-0.5 text-[12px] text-[var(--muted)]">{r.reason}</p>}
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
        </>
      )}

      <section>
        <div className="flex items-baseline gap-3">
          <h3 className="font-display text-[20px] text-[var(--text)]">{vi ? "Từ khoá ATS" : "ATS keywords"}</h3>
          {kwTotal > 0 && (
            <span className="num font-mono text-[12px] text-[var(--muted)]">
              {a.detectedSkills.length}/{kwTotal} {vi ? "có trong CV" : "in the CV"}
            </span>
          )}
        </div>
        <div className="mt-4">
          <KeywordsTab a={a} />
        </div>
      </section>
    </div>
  );
}

/* ------------------------------------------------------------------ Next steps */

export function NextStepsTab({ a, onOpenEdits }: { a: CVAnalysis; onOpenEdits: () => void }) {
  const { t, lang } = useI18n();
  const vi = lang === "vi";
  const top = priorityFixes(a.categoryScores, 1)[0];
  const steps: { title: string; body: string; href: string; cta: string }[] = [
    ...(top
      ? [{
          title: vi ? `Sửa phần ${critLabel(top.key, t, top.label).toLowerCase()} trước` : `Fix ${critLabel(top.key, t, top.label).toLowerCase()} first`,
          body: top.feedback,
          href: `#rewrite`,
          cta: vi ? "Xem đề xuất sửa" : "See suggested edits",
        }]
      : []),
    ...(a.missingSkills.length > 0
      ? [{
          title: vi ? "Bù các kỹ năng còn thiếu" : "Close the skill gaps",
          body: (vi ? "Ôn và có dự án nhỏ chứng minh: " : "Study and show a small project for: ") + a.missingSkills.slice(0, 5).join(", "),
          href: `/questions?track=${a.targetTrack}`,
          cta: vi ? "Mở ngân hàng câu hỏi" : "Open question bank",
        }]
      : []),
    {
      title: vi ? "Chấm lại sau khi sửa" : "Re-score after editing",
      body: vi ? "Tải bản mới lên để so điểm từng tiêu chí với lần này." : "Upload the new version to compare every criterion with this run.",
      href: `/cv-analyzer?from=${a.id}`,
      cta: t("cv.report.rescore"),
    },
    {
      title: vi ? "Phỏng vấn thử bám theo CV" : "Mock interview on this CV",
      body: vi ? "Người phỏng vấn AI hỏi xoáy vào dự án và các câu dự đoán ở trên." : "The AI interviewer digs into your projects and the predicted questions.",
      href: `/interview?cvId=${a.id}`,
      cta: vi ? "Vào phỏng vấn" : "Start interview",
    },
    {
      title: vi ? "Ôn theo lộ trình của hướng này" : "Follow the roadmap for this track",
      body: vi ? "Lộ trình ưu tiên phần CV còn thiếu và cập nhật sau mỗi buổi phỏng vấn." : "The roadmap prioritises your CV gaps and updates after each interview.",
      href: `/roadmaps/${a.targetTrack}`,
      cta: vi ? "Mở lộ trình" : "Open roadmap",
    },
  ];
  return (
    <ol className="divide-y divide-[var(--border)] border-y border-[var(--border)]">
      {steps.map((s, i) => (
        <li key={i} className="grid grid-cols-[32px_minmax(0,1fr)] gap-3 py-4 sm:grid-cols-[32px_minmax(0,1fr)_auto] sm:items-center">
          <span className="num font-mono text-[13px] text-[var(--accent)]">{String(i + 1).padStart(2, "0")}</span>
          <div className="min-w-0">
            <p className="text-[14.5px] font-medium text-[var(--text)]">{s.title}</p>
            <p className="mt-0.5 text-[13px] leading-relaxed text-[var(--text-secondary)]">{s.body}</p>
          </div>
          {s.href.startsWith("#") ? (
            <button type="button" onClick={onOpenEdits} className="col-start-2 inline-flex cursor-pointer items-center gap-1.5 justify-self-start text-[12.5px] font-medium text-[var(--text-secondary)] hover:text-[var(--accent)] sm:col-start-3">
              {s.cta}
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          ) : (
            <Link href={s.href} className="col-start-2 inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[var(--text-secondary)] hover:text-[var(--accent)] sm:col-start-3">
              {s.cta}
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          )}
        </li>
      ))}
    </ol>
  );
}

/* ------------------------------------------------------------------ Evidence */

export function EvidenceTab({ a }: { a: CVAnalysis }) {
  const { t } = useI18n();
  const legacy = !a.evidence;
  const [selected, setSelected] = useState<string | null>(() => {
    const firstVerified = a.categoryScores.find((c) => a.evidence?.[c.key]?.verified);
    return firstVerified?.key ?? null;
  });
  const markRef = useRef<HTMLElement | null>(null);

  const quotes = selected ? a.evidence?.[selected]?.quotes : undefined;
  const segments = useMemo(() => buildSegments(a.rawText, quotes ?? []), [a.rawText, quotes]);

  useEffect(() => {
    markRef.current?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [selected]);

  let firstMarkSeen = false;
  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
      <div className="min-w-0 divide-y divide-[var(--border)] border-y border-[var(--border)]">
        {legacy && <p className="border-l-2 border-[var(--warning)] py-2 pl-3 text-[13px] text-[var(--warning)]">{t("cv.evidence.legacy")}</p>}
        {a.categoryScores.map((c) => {
          const ev = a.evidence?.[c.key];
          const verified = !!ev?.verified;
          const active = selected === c.key;
          return (
            <button
              key={c.key}
              type="button"
              onClick={() => setSelected(c.key)}
              aria-pressed={active}
              className={cn(
                "block w-full cursor-pointer border-l-2 border-transparent py-3 pr-1 pl-3 text-left transition-colors duration-150 hover:bg-[var(--surface-subtle)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]",
                active && "border-[var(--accent)] bg-[var(--surface-subtle)]"
              )}
            >
              <span className="flex items-center justify-between gap-2">
                <span className="text-[14px] font-medium">{critLabel(c.key, t, c.label)}</span>
                <span className="flex items-center gap-2">
                  <Badge variant={verified ? "secondary" : "outline"} className={verified ? "text-[var(--success)]" : "text-[var(--warning)]"}>
                    {verified ? t("cv.evidence.verified") : t("cv.evidence.unverified")}
                  </Badge>
                  <span className="font-mono text-[13px]">{scoreTo4(c.score)}/4</span>
                </span>
              </span>
              <span className="mt-1 block text-[13px] text-[var(--text-secondary)]">{c.feedback}</span>
              {verified ? (
                <ul className="mt-2 space-y-1">
                  {ev!.quotes.map((q, i) => (
                    <li key={i} className="rounded-[var(--r-xs)] bg-[var(--highlight)] px-2 py-1 font-mono text-[12px] text-[var(--highlight-ink)]">
                      {q}
                    </li>
                  ))}
                </ul>
              ) : (
                !legacy && <span className="mt-2 block text-[12px] text-[var(--muted)]">{t("cv.evidence.unverifiedNote")}</span>
              )}
            </button>
          );
        })}
      </div>

      <div className="max-h-[560px] self-start overflow-auto rounded-[var(--r-md)] border border-[var(--border)] bg-[var(--surface-subtle)] p-4 xl:sticky xl:top-20">
        <h3 className="label-mono mb-2">{t("cv.evidence.cvTitle")}</h3>
        {!selected && <p className="mb-2 text-[12px] text-[var(--muted)]">{t("cv.evidence.pick")}</p>}
        <pre className="whitespace-pre-wrap break-words font-mono text-[12.5px] leading-relaxed text-[var(--text-secondary)]">
          {segments.map((s, i) => {
            if (s.quote === null) return <React.Fragment key={i}>{s.text}</React.Fragment>;
            const isFirst = !firstMarkSeen;
            firstMarkSeen = true;
            return (
              <mark key={i} ref={isFirst ? markRef : undefined} className="rounded-[2px] bg-[var(--highlight)] px-0.5 text-[var(--highlight-ink)]">
                {s.text}
              </mark>
            );
          })}
        </pre>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ Rewrites */

export type FilledValues = Record<number, string[]>;

const doneKey = (id: string) => `cv-done-${id}`;

/** Which suggestions the user ticked off, kept per report in localStorage. */
export function useDoneItems(id: string) {
  const [done, setDone] = useState<string[]>([]);
  useEffect(() => {
    try {
      const raw = localStorage.getItem(doneKey(id));
      setDone(raw ? (JSON.parse(raw) as string[]) : []);
    } catch {
      setDone([]);
    }
  }, [id]);
  const toggle = (k: string) =>
    setDone((prev) => {
      const next = prev.includes(k) ? prev.filter((x) => x !== k) : [...prev, k];
      try {
        localStorage.setItem(doneKey(id), JSON.stringify(next));
      } catch {
        /* storage full or blocked: keep in memory */
      }
      return next;
    });
  return { done, toggle };
}

function DoneToggle({ on, onClick, vi }: { on: boolean; onClick: () => void; vi: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={on}
      className={cn(
        "inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-[var(--r-sm)] border px-2.5 py-1 text-[12px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]",
        on
          ? "border-[var(--success)] bg-[var(--success-bg)] text-[var(--success)]"
          : "border-[var(--border-strong)] text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)]"
      )}
    >
      <Check className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
      {on ? (vi ? "Đã sửa" : "Done") : vi ? "Đánh dấu đã sửa" : "Mark as done"}
    </button>
  );
}

function GroupHead({ title, count, note }: { title: string; count: number; note: string }) {
  return (
    <header className="mb-1">
      <h3 className="flex items-baseline gap-2.5 font-display text-[20px] text-[var(--text)]">
        {title}
        <span className="num font-mono text-[12px] font-normal text-[var(--muted)]">{count}</span>
      </h3>
      <p className="mt-1 max-w-3xl text-[13px] leading-relaxed text-[var(--text-secondary)]">{note}</p>
    </header>
  );
}

export function RewriteTab({ a, values, setValues }: { a: CVAnalysis; values: FilledValues; setValues: (v: FilledValues) => void }) {
  const { t, lang } = useI18n();
  const vi = lang === "vi";
  const [copied, setCopied] = useState<number | null>(null);
  const { done, toggle } = useDoneItems(a.id);
  const general = a.generalFixes ?? [];

  const total = a.rewriteSuggestions.length + general.length;
  if (total === 0) return <EmptyState title={t("cv.rewrite.empty")} />;

  const copy = async (i: number, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(i);
      toast.success(t("cv.rewrite.copied"));
      setTimeout(() => setCopied((c) => (c === i ? null : c)), 1500);
    } catch {
      toast.error(t("cv.rewrite.copy"));
    }
  };

  const indexed = a.rewriteSuggestions.map((r, i) => ({ r, i }));
  const impact = indexed.filter((x) => x.r.kind !== "jd");
  const jd = indexed.filter((x) => x.r.kind === "jd");
  const doneCount = done.filter((k) => (k.startsWith("r") ? Number(k.slice(1)) < a.rewriteSuggestions.length : Number(k.slice(1)) < general.length)).length;

  const renderRewrite = ({ r, i }: { r: CVRewriteSuggestion; i: number }, n: number) => {
    const slots = countPlaceholders(r.improved);
    const vals = values[i] ?? [];
    const filled = fillPlaceholders(r.improved, vals);
    const left = countPlaceholders(filled);
    const diff = wordDiff(r.original, filled);
    const isDone = done.includes(`r${i}`);
    return (
      <article key={i} className={cn("grid grid-cols-[28px_minmax(0,1fr)] gap-3 py-6", isDone && "opacity-60")}>
        <span className="num pt-0.5 font-mono text-[13px] text-[var(--accent)]">{n}</span>
        <div className="min-w-0">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <p className="label-mono">{r.section}</p>
              <p className="mt-1 text-[14.5px] font-medium leading-snug text-[var(--text)]">{r.issue || r.reason}</p>
            </div>
            <DoneToggle on={isDone} onClick={() => toggle(`r${i}`)} vi={vi} />
          </div>
          {r.issue && r.reason && (
            <p className="mt-2 text-[13.5px] leading-relaxed text-[var(--text-secondary)]">
              <span className="font-medium text-[var(--text)]">{vi ? "Cách sửa: " : "How to fix: "}</span>
              {r.reason}
            </p>
          )}
          {r.jdPhrase && (
            <p className="mt-2 text-[13px] text-[var(--text-secondary)]">
              {vi ? "Cụm từ trong JD: " : "JD wording: "}
              <span className="rounded-[var(--r-xs)] bg-[var(--surface-subtle)] px-1.5 py-0.5 font-mono text-[12px] text-[var(--text)]">{r.jdPhrase}</span>
            </p>
          )}
          <div className="mt-4 grid gap-3 md:grid-cols-2">
            <div>
              <p className="mb-1 text-[12px] font-medium text-[var(--muted)]">− {vi ? "Dòng gốc trong CV" : "Original line"}</p>
              <p className="rounded-[var(--r-sm)] bg-[var(--surface-subtle)] p-3 text-[14px] leading-relaxed">
                {diff.map((p, k) =>
                  p.type === "add" ? null : (
                    <span key={k} className={p.type === "del" ? "bg-[var(--danger-bg)] text-[var(--danger)] line-through decoration-1" : undefined}>
                      {p.text}{" "}
                    </span>
                  )
                )}
              </p>
            </div>
            <div>
              <p className="mb-1 text-[12px] font-medium text-[var(--muted)]">+ {r.kind === "jd" ? (vi ? "Viết theo JD" : "In the JD's words") : vi ? "Gợi ý viết lại" : "Suggested rewrite"}</p>
              <p className="rounded-[var(--r-sm)] bg-[var(--surface-subtle)] p-3 text-[14px] leading-relaxed">
                {diff.map((p, k) =>
                  p.type === "del" ? null : (
                    <span key={k} className={p.type === "add" ? "bg-[var(--success-bg)] text-[var(--success)]" : undefined}>
                      {p.text}{" "}
                    </span>
                  )
                )}
              </p>
            </div>
          </div>

          {slots > 0 && (
            <div className="mt-4 border-l-2 border-[var(--accent)] pl-4">
              <p className="text-[13px] font-medium">{t("cv.rewrite.fill")}</p>
              <p className="mb-2 text-[12px] text-[var(--muted)]">{t("cv.rewrite.fillHint")}</p>
              {(a.rewriteNeedsInput?.[i] ?? []).length > 0 && (
                <ul className="mb-2 list-inside list-disc text-[12px] text-[var(--text-secondary)]">
                  {a.rewriteNeedsInput![i].map((x, k) => (
                    <li key={k}>{x}</li>
                  ))}
                </ul>
              )}
              <div className="grid gap-2 sm:grid-cols-3">
                {Array.from({ length: slots }).map((_, k) => (
                  <Input
                    key={k}
                    value={vals[k] ?? ""}
                    aria-label={`${t("cv.rewrite.slot", { n: k + 1 })} (${r.section})`}
                    placeholder={t("cv.rewrite.slot", { n: k + 1 })}
                    onChange={(e) => {
                      const next = [...vals];
                      next[k] = e.target.value;
                      setValues({ ...values, [i]: next });
                    }}
                  />
                ))}
              </div>
              {left > 0 && <p className="mt-2 font-mono text-[12px] text-[var(--warning)]">{t("cv.rewrite.unfilled", { n: left })}</p>}
            </div>
          )}

          <div className="mt-3 flex justify-end">
            <Button variant="outline" size="sm" onClick={() => copy(i, filled)}>
              {copied === i ? <Check className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" /> : <Copy className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />}
              {copied === i ? t("cv.rewrite.copied") : t("cv.rewrite.copy")}
            </Button>
          </div>
        </div>
      </article>
    );
  };

  return (
    <div className="space-y-12">
      <div>
        <div className="flex items-center justify-between text-[13px]">
          <span className="font-medium text-[var(--text)]">{vi ? "Tiến độ sửa CV" : "Edit progress"}</span>
          <span className="num font-mono text-[12px] text-[var(--muted)]">
            {doneCount}/{total} {vi ? "đã sửa" : "done"}
          </span>
        </div>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[var(--surface-subtle)]" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={doneCount}>
          <div className="h-full rounded-full bg-[var(--success)] transition-[width] duration-500" style={{ width: `${(doneCount / total) * 100}%` }} />
        </div>
      </div>

      {impact.length > 0 && (
        <section>
          <GroupHead
            title={vi ? "Dòng mô tả nên viết lại" : "Lines to rewrite"}
            count={impact.length}
            note={vi ? "Mỗi dòng được viết lại cho rõ kết quả. Chỗ cần số liệu để trống, bạn điền số thật của mình; chưa đo thì để trống, đừng tự đặt con số." : "Each line is rewritten to show the result. Fill the blanks with your real numbers; if you never measured it, leave it out."}
          />
          <div className="divide-y divide-[var(--border)] border-b border-[var(--border)]">{impact.map((x, n) => renderRewrite(x, n + 1))}</div>
        </section>
      )}

      {jd.length > 0 && (
        <section>
          <GroupHead
            title={vi ? "Viết lại theo JD" : "Match the JD's wording"}
            count={jd.length}
            note={vi ? "Dòng mô tả đã làm đúng việc JD cần nhưng dùng chữ khác. Đổi sang đúng cụm từ trong JD để ATS và nhà tuyển dụng nhận ra, giữ nguyên chi tiết thật." : "These lines already do what the JD asks but in other words. Use the JD's phrase so ATS and recruiters spot it; keep the facts."}
          />
          <div className="divide-y divide-[var(--border)] border-b border-[var(--border)]">{jd.map((x, n) => renderRewrite(x, n + 1))}</div>
        </section>
      )}

      {general.length > 0 && (
        <section>
          <GroupHead
            title={vi ? "Góp ý chung" : "General advice"}
            count={general.length}
            note={vi ? "Những điều nên chỉnh cho cả CV, không riêng một dòng mô tả nào." : "Changes for the CV as a whole rather than one line."}
          />
          <ul className="divide-y divide-[var(--border)] border-b border-[var(--border)]">
            {general.map((g, i) => {
              const on = done.includes(`g${i}`);
              return (
                <li key={i} className={cn("flex flex-wrap items-start justify-between gap-3 py-5", on && "opacity-60")}>
                  <div className="min-w-0 flex-1">
                    <p className="text-[14.5px] font-medium leading-snug text-[var(--text)]">{g.issue}</p>
                    {g.fix && (
                      <p className="mt-1.5 text-[13.5px] leading-relaxed text-[var(--text-secondary)]">
                        <span className="font-medium text-[var(--text)]">{vi ? "Cách sửa: " : "How to fix: "}</span>
                        {g.fix}
                      </p>
                    )}
                  </div>
                  <DoneToggle on={on} onClick={() => toggle(`g${i}`)} vi={vi} />
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ Keywords */

export function KeywordsTab({ a }: { a: CVAnalysis }) {
  const { t } = useI18n();
  const [kw, setKw] = useState<string | null>(null);
  const spots = useMemo(() => insertionSpots(a.rawText), [a.rawText]);

  return (
    <div className="space-y-7">
      {!a.jdText && <p className="text-[13px] text-[var(--muted)]">{t("cv.kw.noJd")}</p>}
      <section>
        <h3 className="label-mono mb-2">{t("cv.kw.have")}</h3>
        <div className="flex flex-wrap gap-1.5">
          {a.detectedSkills.length ? a.detectedSkills.map((s) => (
            <Badge key={s} variant="secondary" className="font-mono text-[var(--success)]">
              {s}
            </Badge>
          )) : <span className="text-[13px] text-[var(--muted)]">{t("cv.kw.none")}</span>}
        </div>
      </section>
      <section>
        <h3 className="label-mono">{t("cv.kw.missing")}</h3>
        <p className="mb-2 text-[12px] text-[var(--muted)]">{t("cv.kw.hint")}</p>
        <div className="flex flex-wrap gap-1.5">
          {a.missingSkills.length ? a.missingSkills.map((s) => (
            <button
              key={s}
              type="button"
              aria-pressed={kw === s}
              onClick={() => setKw(kw === s ? null : s)}
              className={cn(
                "cursor-pointer rounded-[var(--r-sm)] border px-2 py-0.5 font-mono text-[12px] transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]",
                kw === s ? "border-[var(--danger)] bg-[var(--danger-bg)] text-[var(--danger)]" : "border-[var(--border-strong)] bg-[var(--surface)] text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)]"
              )}
            >
              {s}
            </button>
          )) : <span className="text-[13px] text-[var(--muted)]">{t("cv.kw.none")}</span>}
        </div>
      </section>
      {kw && (
        <section className="border-l-2 border-[var(--accent)] pl-4" aria-live="polite">
          <h3 className="text-[14px] font-semibold">{t("cv.kw.where", { kw })}</h3>
          <p className="mb-2 text-[12px] text-[var(--warning)]">{t("cv.kw.honest")}</p>
          {spots.length === 0 ? (
            <p className="text-[13px] text-[var(--text-secondary)]">{t("cv.kw.noSpots")}</p>
          ) : (
            <ul className="space-y-2">
              {spots.map((s, i) => (
                <li key={i} className="text-[13px]">
                  <span className="text-[12px] font-medium text-[var(--muted)]">{s.kind === "skills" ? t("cv.kw.skillsLine") : t("cv.kw.bulletLine")}</span>
                  <p className="mt-0.5 rounded-[var(--r-xs)] bg-[var(--surface-subtle)] px-2 py-1 font-mono text-[12px]">{s.line}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}

export { scoreBand };
