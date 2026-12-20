"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Brain,
  CheckCircle2,
  Eye,
  EyeOff,
  Lightbulb,
  Loader2,
  MessageSquareText,
  Mic,
  RotateCw,
  Compass,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/primitives";
import { useAppStore } from "@/core/store/app-store";
import type { SrsCardState, RecallRating } from "@/core/study/spaced-repetition";
import type { StudyCheckResult } from "@/app/api/v1/study/check/route";
import { cn } from "@/lib/utils";
import type { CareerLevel, ITTrackId, RoadmapLesson } from "@/types";

type StudyMethodTab = "recall" | "feynman" | "notes";

interface ActiveStudyLabProps {
  lesson: RoadmapLesson;
  track: ITTrackId;
  level: CareerLevel;
  isDone: boolean;
  srsCard?: SrsCardState;
  onRateRecall: (rating: RecallRating) => void;
  onToggleComplete: () => void;
}

export function ActiveStudyLab({
  lesson,
  track,
  level,
  isDone,
  srsCard,
  onRateRecall,
  onToggleComplete,
}: ActiveStudyLabProps) {
  const { aiConfig } = useAppStore();
  const [method, setMethod] = useState<StudyMethodTab>("recall");

  // Active Recall Flashcard state
  const cards = [
    ...lesson.keyConcepts.map((concept, idx) => ({
      id: `c-${idx}`,
      prompt: `Bạn hiểu «${concept}» là gì, cơ chế hoạt động ra sao và dùng khi nào?`,
      answer: `${lesson.summary}\n\nMẹo phỏng vấn: ${lesson.interviewTip}`,
      badge: "Khái niệm",
    })),
    {
      id: "scenario",
      prompt: lesson.scenarioQuestion,
      answer: lesson.scenarioAnswer,
      badge: "Tình huống",
    },
  ];
  const [cardIdx, setCardIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);

  // Feynman AI Check state
  const [feynmanMode, setFeynmanMode] = useState<"feynman" | "scenario">("feynman");
  const [attempt, setAttempt] = useState("");
  const [checking, setChecking] = useState(false);
  const [checkErr, setCheckErr] = useState<string | null>(null);
  const [checkResult, setCheckResult] = useState<StudyCheckResult | null>(null);

  // Scenario answer reveal in Summary tab
  const [revealScenario, setRevealScenario] = useState(false);

  const currentCard = cards[cardIdx % cards.length];

  const handleFeynmanCheck = async () => {
    if (checking || attempt.trim().length < 5) return;
    setChecking(true);
    setCheckErr(null);
    try {
      const res = await fetch("/api/v1/study/check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lessonTitle: lesson.title,
          summary: lesson.summary,
          keyConcepts: lesson.keyConcepts,
          scenarioQuestion: lesson.scenarioQuestion,
          scenarioAnswer: lesson.scenarioAnswer,
          userAttempt: attempt,
          mode: feynmanMode,
          track,
          level,
          aiConfig,
        }),
      });
      const data = (await res.json().catch(() => null)) as { result?: StudyCheckResult; error?: string } | null;
      if (!res.ok || !data?.result) {
        setCheckErr("Vui lòng nhập ít nhất 1 câu giải thích đầy đủ để AI đánh giá.");
        return;
      }
      setCheckResult(data.result);
      if (data.result.mastery === "mastered" && !isDone) {
        onRateRecall("solid");
        onToggleComplete();
      } else if (data.result.mastery === "good") {
        onRateRecall("fuzzy");
      } else {
        onRateRecall("forgot");
      }
    } catch {
      setCheckErr("Chưa kết nối được máy chủ chấm bài.");
    } finally {
      setChecking(false);
    }
  };

  const mockInterviewHref = `/interview?topic=${encodeURIComponent(lesson.title)}&concepts=${encodeURIComponent(
    lesson.keyConcepts.slice(0, 5).join(", ")
  )}`;

  return (
    <div className="mb-5 ml-[7px] space-y-5 border-l-2 border-[var(--border-strong)] pb-1 pl-6">
      {/* Learning Method Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div role="tablist" className="flex flex-wrap gap-x-5 gap-y-1">
          {[
            { id: "recall" as const, label: "1. Tự nhớ lại (lật thẻ)", icon: Brain },
            { id: "feynman" as const, label: "2. Giảng lại bằng lời của bạn", icon: MessageSquareText },
            { id: "notes" as const, label: "3. Tóm tắt và tình huống", icon: Lightbulb },
          ].map((t) => {
            const Icon = t.icon;
            const active = method === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setMethod(t.id)}
                className={cn(
                  "inline-flex cursor-pointer items-center gap-1.5 border-b-2 pb-1.5 text-[12.5px] transition-colors",
                  active
                    ? "border-[var(--accent)] font-medium text-[var(--text)]"
                    : "border-transparent text-[var(--muted)] hover:text-[var(--text)]"
                )}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                {t.label}
              </button>
            );
          })}
        </div>

        {srsCard && (
          <span className="label-mono">
            {srsCard.nextReviewAt <= Date.now()
              ? "Thẻ này cần ôn lại ngay"
              : `Ôn lại sau ${srsCard.intervalDays} ngày`}
          </span>
        )}
      </div>

      {/* METHOD 1: ACTIVE RECALL FLASHCARD + SPACED REPETITION */}
      {method === "recall" && (
        <div className="space-y-3">
          <div className="rounded-[var(--r-md)] border border-[var(--border)] bg-[var(--surface-subtle)] p-5">
            <div className="mb-3 flex items-center justify-between gap-2">
              <Badge variant="accent">{currentCard.badge}</Badge>
              <span className="font-mono text-[11.5px] text-[var(--muted)]">
                Thẻ {(cardIdx % cards.length) + 1}/{cards.length}
              </span>
            </div>

            <p className="font-display text-[20px] leading-snug text-[var(--text)]">
              {currentCard.prompt}
            </p>

            {!flipped ? (
              <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
                <p className="text-[12px] text-[var(--muted)]">
                  Hãy tự nhẩm hoặc nói thành tiếng câu trả lời trước khi lật thẻ để tăng khả năng ghi nhớ gấp 3 lần.
                </p>
                <Button size="sm" onClick={() => setFlipped(true)}>
                  <RotateCw className="h-3.5 w-3.5" />
                  Lật xem đáp án
                </Button>
              </div>
            ) : (
              <div className="mt-4 space-y-4 border-t border-[var(--border)] pt-4">
                <div className="whitespace-pre-wrap text-[13.5px] leading-relaxed text-[var(--text-secondary)]">
                  {currentCard.answer}
                </div>

                {/* Spaced Repetition Rating */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] pt-3">
                  <span className="text-[12px] font-semibold text-[var(--text)]">
                    Bạn nhớ nội dung này mức nào? (Spaced Repetition)
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        onRateRecall("forgot");
                        setFlipped(false);
                        setCardIdx((i) => (i + 1) % cards.length);
                      }}
                      className="rounded-[5px] border border-[var(--danger-border)] bg-[var(--danger-bg)] px-3 py-1 text-[11.5px] font-semibold text-[var(--danger)] cursor-pointer hover:opacity-90"
                    >
                      Quên · Ôn lại ngay
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onRateRecall("fuzzy");
                        setFlipped(false);
                        setCardIdx((i) => (i + 1) % cards.length);
                      }}
                      className="rounded-[5px] border border-[var(--warning-border)] bg-[var(--warning-bg)] px-3 py-1 text-[11.5px] font-semibold text-[var(--warning)] cursor-pointer hover:opacity-90"
                    >
                      Mơ hồ · Ôn sau 1 ngày
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onRateRecall("solid");
                        setFlipped(false);
                        setCardIdx((i) => (i + 1) % cards.length);
                      }}
                      className="rounded-[5px] border border-[var(--success-border)] bg-[var(--success-bg)] px-3 py-1 text-[11.5px] font-semibold text-[var(--success)] cursor-pointer hover:opacity-90"
                    >
                      Nắm chắc · Thẻ tiếp
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* METHOD 2: FEYNMAN TECHNIQUE (EXPLAIN TO AI) */}
      {method === "feynman" && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="font-display text-[18px] leading-tight text-[var(--text)]">
                Giảng lại bằng lời của bạn
              </p>
              <p className="text-[12px] text-[var(--muted)]">
                Giải thích khái niệm hoặc trả lời một tình huống, rồi xem bạn còn thiếu ý nào.
              </p>
            </div>
            <div className="flex items-center gap-3 text-[12px]">
              <button
                type="button"
                onClick={() => setFeynmanMode("feynman")}
                className={cn(
                  "cursor-pointer",
                  feynmanMode === "feynman" ? "font-medium text-[var(--text)] underline decoration-[var(--accent)] decoration-2 underline-offset-4" : "text-[var(--muted)] hover:text-[var(--text)]"
                )}
              >
                Giảng lại khái niệm
              </button>
              <button
                type="button"
                onClick={() => setFeynmanMode("scenario")}
                className={cn(
                  "cursor-pointer",
                  feynmanMode === "scenario" ? "font-medium text-[var(--text)] underline decoration-[var(--accent)] decoration-2 underline-offset-4" : "text-[var(--muted)] hover:text-[var(--text)]"
                )}
              >
                Giải tình huống Scenario
              </button>
            </div>
          </div>

          {feynmanMode === "scenario" && (
            <p className="border-l-2 border-[var(--accent)] pl-3 text-[13.5px] text-[var(--text)]">
              Tình huống: {lesson.scenarioQuestion}
            </p>
          )}

          <Textarea
            rows={4}
            value={attempt}
            onChange={(e) => setAttempt(e.target.value)}
            placeholder={
              feynmanMode === "feynman"
                ? `Hãy giải thích "${lesson.title}" đơn giản như đang nói với người phỏng vấn (kèm các ý: ${lesson.keyConcepts.slice(0, 3).join(", ")})…`
                : "Nhập hướng debug / giải quyết vấn đề của bạn…"
            }
            className="text-[13.5px]"
          />

          {checkErr && <p className="text-[12px] text-[var(--danger)]">{checkErr}</p>}

          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11.5px] text-[var(--muted)]">
              Đạt ≥ 75 điểm sẽ tự động đánh dấu hoàn thành bài học (+30 XP).
            </span>
            <Button
              size="sm"
              onClick={handleFeynmanCheck}
              disabled={checking || attempt.trim().length < 5}
            >
              {checking ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Compass className="h-3.5 w-3.5" />}
              {checking ? "AI đang chấm…" : "AI Chấm & Góp ý"}
            </Button>
          </div>

          {checkResult && (
            <div className="space-y-3 border-t border-[var(--border)] pt-4">
              <div className="flex items-center justify-between">
                <span className="label-mono">Nhận xét</span>
                <span
                  className={cn(
                    "font-display num text-[24px] leading-none",
                    checkResult.score >= 75
                      ? "text-[var(--success)]"
                      : checkResult.score >= 50
                        ? "text-[var(--text)]"
                        : "text-[var(--accent)]"
                  )}
                >
                  {checkResult.score}/100
                </span>
              </div>
              <p className="text-[13.5px] leading-relaxed text-[var(--text-secondary)]">{checkResult.coachFeedback}</p>

              {(checkResult.coveredConcepts.length > 0 || checkResult.missingConcepts.length > 0) && (
                <div className="grid gap-4 sm:grid-cols-2">
                  {checkResult.coveredConcepts.length > 0 && (
                    <div className="text-[12.5px]">
                      <p className="label-mono text-[var(--success)]">Đã giải thích đúng:</p>
                      <p className="mt-0.5 text-[var(--text)]">{checkResult.coveredConcepts.join(", ")}</p>
                    </div>
                  )}
                  {checkResult.missingConcepts.length > 0 && (
                    <div className="text-[12.5px]">
                      <p className="label-mono text-[var(--warning)]">Còn thiếu / Cần nói rõ hơn:</p>
                      <p className="mt-0.5 text-[var(--text)]">{checkResult.missingConcepts.join(", ")}</p>
                    </div>
                  )}
                </div>
              )}

              {checkResult.polishedAnswer && (
                <div className="border-l-2 border-[var(--accent)] pl-3 text-[13px]">
                  <p className="label-mono text-[var(--accent)]">Gợi ý cách diễn đạt khi đi phỏng vấn:</p>
                  <p className="mt-1 text-[var(--text)] leading-relaxed">{checkResult.polishedAnswer}</p>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* METHOD 3: SUMMARY & HIDDEN-ANSWER SCENARIO */}
      {method === "notes" && (
        <div className="space-y-3.5">
          <p className="text-[13.5px] leading-relaxed text-[var(--text-secondary)]">{lesson.summary}</p>
          <div className="flex flex-wrap gap-1.5">
            {lesson.keyConcepts.map((c) => (
              <Badge key={c} variant="neutral">
                {c}
              </Badge>
            ))}
          </div>
          <div className="border-l-2 border-[var(--warning)] pl-3 text-[13.5px] text-[var(--text)]">
            <p className="label-mono mb-1 flex items-center gap-1.5 text-[var(--warning)]">
              <Lightbulb className="h-3.5 w-3.5" /> Lưu ý khi phỏng vấn
            </p>
            <p>{lesson.interviewTip}</p>
          </div>
          <div className="space-y-2 border-t border-[var(--border)] pt-4">
            <div className="flex items-center justify-between gap-2">
              <p className="label-mono">
                Tình huống thực tế
              </p>
              <button
                type="button"
                onClick={() => setRevealScenario(!revealScenario)}
                className="inline-flex items-center gap-1 text-[12px] font-semibold text-[var(--accent)] cursor-pointer hover:underline"
              >
                {revealScenario ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                {revealScenario ? "Ẩn hướng xử lý" : "Xem hướng xử lý"}
              </button>
            </div>
            <p className="font-display text-[18px] leading-snug text-[var(--text)]">{lesson.scenarioQuestion}</p>
            {revealScenario && (
              <p className="text-[13.5px] leading-relaxed text-[var(--text-secondary)]">
                <span className="label-mono mr-1.5">Hướng xử lý</span>
                {lesson.scenarioAnswer}
              </p>
            )}
          </div>
        </div>
      )}

      {/* Bottom Action Bar: Direct Link to AI Mock Interview on this exact lesson! */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] pt-4">
        <Button
          size="sm"
          variant={isDone ? "secondary" : "default"}
          onClick={onToggleComplete}
        >
          <CheckCircle2 strokeWidth={1.75} className="h-3.5 w-3.5" />
          {isDone ? "Đã hoàn thành" : "Đánh dấu hoàn thành (+30 XP)"}
        </Button>

        <Button
          asChild
          size="sm"
          variant="outline"
        >
          <Link href={mockInterviewHref}>
            <Mic className="h-3.5 w-3.5" aria-hidden="true" />
            Phỏng vấn thử bài này
          </Link>
        </Button>
      </div>
    </div>
  );
}
