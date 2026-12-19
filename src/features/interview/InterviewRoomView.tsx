"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  Clock,
  Lightbulb,
  Loader2,
  MessageSquareText,
  Mic,
  MicOff,
  Send,
  Sparkles,
  User,
  BarChart3,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { EmptyState } from "@/components/common/empty-state";
import { ScoreRing } from "@/components/common/score-ring";
import { TRACK_META, LEVEL_META } from "@/components/track/track-meta";
import { INTERVIEW_PERSONAS } from "@/config/tracks";
import { useI18n } from "@/core/i18n";
import { canCompose, statusLabelKey } from "@/core/interview/room-machine";
import { clearActiveSession, loadActiveSession, type ActiveSession } from "@/core/interview/session-storage";
import { useInterviewRoom } from "./hooks/use-interview-room";
import { PanelStage } from "./PanelStage";
import { LiveScorePanel } from "./LiveScorePanel";
import { VoiceNotice } from "./VoiceNotice";
import { cn } from "@/lib/utils";

const fmt = (s: number) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

/** Loads the saved session for /interview/[id]; the room itself only mounts once it exists. */
export function InterviewRoomLoader({ id }: { id: string }) {
  const { t } = useI18n();
  const router = useRouter();
  const [session, setSession] = useState<ActiveSession | null | undefined>(undefined);

  useEffect(() => {
    const s = loadActiveSession();
    setSession(s && s.id === id ? s : null);
  }, [id]);

  if (session === undefined) {
    return (
      <div className="flex items-center justify-center gap-2 p-12 text-[14px] text-[var(--text-secondary)]" role="status">
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> {t("iv.room.loading")}
      </div>
    );
  }
  if (session === null) {
    return (
      <EmptyState
        title={t("iv.room.notFound.title")}
        description={t("iv.room.notFound.desc")}
        action={<Button onClick={() => router.push("/interview")}>{t("iv.room.notFound.cta")}</Button>}
      />
    );
  }
  return <InterviewRoom session={session} />;
}

function InterviewRoom({ session }: { session: ActiveSession }) {
  const { t, lang } = useI18n();
  const router = useRouter();
  const debug = useSearchParams().get("debug") === "1";
  const room = useInterviewRoom(session);
  const { state } = room;
  const { config } = session;

  const persona = INTERVIEW_PERSONAS.find((p) => p.id === config.personaId) ?? INTERVIEW_PERSONAS[0];
  const track = TRACK_META[config.track];
  const [confirmEnd, setConfirmEnd] = useState(false);
  const [showTranscript, setShowTranscript] = useState(false);
  const [hintFor, setHintFor] = useState<string>();
  const [sideTab, setSideTab] = useState<"chat" | "notes">("chat");
  const [notes, setNotes] = useState("");
  const textRef = useRef<HTMLTextAreaElement>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [state.turns.length]);

  const userAnswers = state.turns.filter((x) => x.speaker === "user").length;
  const lastAi = [...state.turns].reverse().find((x) => x.speaker === "ai");
  const lastUser = [...state.turns].reverse().find((x) => x.speaker === "user");
  const latestFeedback = lastUser?.assessment;
  const showPractice = config.feedbackMode === "practice" && !!latestFeedback && latestFeedback.score !== null;
  const composing = canCompose(state);
  const busy = state.status === "thinking" || state.status === "finishing";
  const completed = state.phase === "COMPLETED";
  const text = `${state.draft}${state.interim ? ` ${state.interim}` : ""}`;
  const timer = config.durationMinutes ? Math.max(0, config.durationMinutes * 60 - room.elapsedSec) : room.elapsedSec;

  useEffect(() => {
    if (room.reportId) router.replace(`/interview/${room.reportId}/report`);
  }, [room.reportId, router]);

  // keyboard: Space toggles the mic, Enter sends (Shift+Enter = newline), Esc stops the interviewer
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (confirmEnd || showTranscript) return;
      const el = e.target as HTMLElement;
      const inField = el.tagName === "TEXTAREA" || el.tagName === "INPUT" || el.tagName === "SELECT";
      const onButton = el.tagName === "BUTTON" || el.tagName === "A";
      if (e.key === "Escape") {
        room.stopAi();
      } else if (e.key === " " && !inField && !onButton && room.voiceMode) {
        e.preventDefault();
        room.toggleMic();
      } else if (e.key === "Enter" && !e.shiftKey && !e.isComposing && (el === textRef.current || (!inField && !onButton))) {
        e.preventDefault();
        room.send();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [room, confirmEnd, showTranscript]);

  const question = state.mainIdx === 0 ? t("iv.room.intro") : t("iv.room.question", { n: Math.min(state.mainIdx, config.questionCount), total: config.questionCount });
  const micErrText = state.micError
    ? t((`iv.mic.err.${state.micError === "not-allowed" || state.micError === "network" ? state.micError : "other"}`) as never)
    : null;

  const endSession = () => {
    setConfirmEnd(false);
    if (userAnswers === 0 && !text.trim()) {
      clearActiveSession(session.id);
      router.push("/interview");
    } else room.finish();
  };

  const status = statusLabelKey(state.status);
  const providerFailed = lastUser?.evaluationStatus === "EVALUATION_FAILED";
  const questionActive = state.phase === "MAIN_QUESTION" || state.phase === "FOLLOW_UP";
  const canSkip = questionActive && ["asking", "waiting"].includes(state.status) && !text.trim();
  const showHint = questionActive && config.feedbackMode === "practice" && Boolean(lastAi);
  const storyHint = lastAi?.asked?.kind === "experience" || config.type === "behavioral";
  const vi = lang === "vi";

  // Live summary rings for the right panel (Dribbble Mẫu 1)
  const progressPct = Math.min(100, Math.round((Math.min(state.mainIdx, config.questionCount) / Math.max(1, config.questionCount)) * 100));
  const gradedTurns = state.turns.filter((x) => x.speaker === "user" && x.assessment && x.assessment.score !== null);
  const liveScorePct = gradedTurns.length > 0
    ? Math.round(gradedTurns.reduce((s, x) => s + (x.assessment?.score ?? 0), 0) / gradedTurns.length)
    : 0;
  const showLiveMetrics = config.feedbackMode === "practice";

  return (
    <div className="mx-auto flex min-h-[calc(100dvh-7.5rem)] max-w-[1360px] flex-col gap-4">
      {/* Top Bar (Dribbble Mẫu 1) */}
      <header className="surface-card flex flex-wrap items-center justify-between gap-3 px-4 py-3">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={() => setConfirmEnd(true)}
            aria-label={vi ? "Quay lại" : "Back"}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] border border-[var(--border)] bg-[var(--surface-subtle)] text-[var(--text)] transition-colors hover:bg-[var(--surface-hover)] cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          </button>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="truncate text-[16px] font-bold tracking-tight text-[var(--text)]">
                {vi ? `Phỏng vấn ${track.short[lang]}` : `Interview for ${track.short[lang]}`}
              </h1>
              <span className="hidden text-[var(--border-strong)] sm:inline">|</span>
              <span className="text-[13px] font-medium text-[var(--muted)]">
                {LEVEL_META[config.level][lang]} · {persona.name}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="rounded-full bg-[var(--accent-soft)] px-3 py-1 text-[12px] font-semibold text-[var(--accent)]">
            {question}
            {state.phase === "FOLLOW_UP" && ` · ${t("iv.room.followUp")}`}
          </span>
          <span
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface-subtle)] px-3 py-1 font-mono text-[12px] font-semibold tabular-nums text-[var(--text)]"
            aria-label={config.durationMinutes ? t("iv.timeRemaining") : "timer"}
          >
            <Clock className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
            {fmt(timer)}
          </span>
          <Button
            size="icon-sm"
            variant="outline"
            className="rounded-full lg:hidden"
            onClick={() => setShowTranscript(true)}
            aria-label={t("iv.room.transcript")}
          >
            <MessageSquareText className="h-4 w-4" aria-hidden="true" />
          </Button>
          <Button
            size="sm"
            variant="outline"
            className="rounded-full border-[var(--danger-border)] text-[var(--danger)] hover:bg-[var(--danger-bg)] hover:text-[var(--danger)]"
            onClick={() => setConfirmEnd(true)}
            disabled={busy}
          >
            {t("iv.room.end")}
          </Button>
        </div>
      </header>

      {/* Main 2-Column Bento Grid */}
      <div className="grid flex-1 grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_350px]">
        {/* Left Main Stage Column */}
        <div className="min-w-0 space-y-4">
          <PanelStage
            lead={persona}
            lang={lang === "en" ? "en" : "vi"}
            statusText={completed ? (vi ? "Đã xong phần hỏi" : "Questions complete") : t(`iv.status.${status}` as never)}
            aiText={lastAi?.text}
            showSubtitles={room.prefs.subtitles || room.muted || !room.ttsSupported}
            mainIdx={state.mainIdx}
            total={config.questionCount}
            completed={completed}
            listening={state.status === "listening"}
            speaking={state.status === "asking" && !room.muted && room.ttsSupported}
            thinking={state.status === "thinking" || state.status === "finishing"}
            bars={room.bars}
            youLabel={t("iv.room.you")}
            voiceMode={room.voiceMode}
            muted={room.muted}
            composing={composing}
            busy={busy}
            showHint={showHint}
            hintActive={hintFor === lastAi?.id}
            canSkip={Boolean(session.token && questionActive && canSkip)}
            onToggleMic={room.toggleMic}
            onToggleMute={() => room.setMuted(!room.muted)}
            onStopAi={room.stopAi}
            onToggleHint={showHint ? () => setHintFor(hintFor === lastAi?.id ? undefined : lastAi?.id) : undefined}
            onSkip={session.token && questionActive ? room.skipQuestion : undefined}
            onRequestEnd={() => setConfirmEnd(true)}
          />

          {completed && (
            <div className="rounded-[14px] border border-[var(--success-border)] bg-[var(--success-bg)] px-4 py-3 text-center text-[13px] font-medium text-[var(--success)]">
              {t("iv.room.completed")}
            </div>
          )}

          {!room.muted && <VoiceNotice language={config.language} />}

          {/* Hint banner */}
          {showHint && hintFor === lastAi?.id && (
            <div
              role="status"
              className="flex items-start gap-2.5 rounded-[14px] border border-[var(--accent-border)] bg-[var(--accent-soft)] px-4 py-3 text-[13px] text-[var(--text)]"
            >
              <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]" aria-hidden="true" />
              <p>
                {storyHint
                  ? (vi ? "Gợi ý STAR: nêu Tình huống (S), Trách nhiệm của bạn (T), Hành động cụ thể đã làm (A) và Kết quả đo được (R)." : "STAR Hint: describe the Situation, your Task, the specific Action you took, and the measurable Result.")
                  : (vi ? "Gợi ý cấu trúc: nêu cách tiếp cận trực tiếp trước, giải thích trade-off/lý do, rồi đưa 1 ví dụ thực tế hoặc cách kiểm chứng." : "Structure Hint: state your approach first, explain the trade-offs/why, then add a concrete example or verification step.")}
              </p>
            </div>
          )}

          {/* Practice instant feedback */}
          {showPractice && !busy && (
            <section key={lastUser?.id} className="surface-card space-y-2.5 p-4 text-[13px]">
              <div className="flex items-center justify-between gap-2">
                <p className="flex items-center gap-1.5 font-semibold text-[var(--accent)]">
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                  {t("iv.practice.feedback")}
                </p>
                <span className="rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-[12px] font-bold text-[var(--accent)] tabular-nums">
                  {latestFeedback.score}/100
                </span>
              </div>
              <p className="text-[var(--text-secondary)] leading-relaxed">{latestFeedback.feedback}</p>
              {latestFeedback.referenceAnswer && (
                <details className="rounded-[10px] bg-[var(--surface-subtle)] px-3 py-2">
                  <summary className="cursor-pointer font-medium text-[var(--text)]">{t("iv.practice.reference")}</summary>
                  <p className="mt-1.5 text-[var(--text-secondary)] leading-relaxed">{latestFeedback.referenceAnswer}</p>
                </details>
              )}
              <Button
                size="sm"
                variant="outline"
                className="rounded-full"
                onClick={() => room.practiceRetry(t("iv.practice.retryText"))}
                disabled={Boolean(text.trim()) || !["asking", "waiting"].includes(state.status)}
              >
                {t("iv.practice.retry")}
              </Button>
            </section>
          )}

          {providerFailed && !busy && (
            <p role="status" className="rounded-[14px] border border-[var(--danger-border)] bg-[var(--danger-bg)] p-3 text-[13px] text-[var(--danger)]">
              {vi
                ? "AI chưa thể chấm câu vừa rồi. Câu trả lời đã lưu và có thể chấm lại trong báo cáo."
                : "AI could not grade the last answer. It is saved for retry in the report."}
            </p>
          )}

          {/* Error state */}
          {state.status === "error" && state.error && (
            <div role="alert" className="rounded-[16px] border border-[var(--danger-border)] bg-[var(--danger-bg)] p-4">
              <p className="text-[14px] font-semibold text-[var(--danger)]">
                {state.error.kind === "evaluate" ? t("iv.err.evalTitle") : t("iv.err.turnTitle")}
              </p>
              <p className="mt-1 text-[13px] text-[var(--text-secondary)]">
                {state.error.message === "interrupted"
                  ? t("iv.err.interrupted")
                  : state.error.message === "network"
                    ? t("iv.err.network")
                    : state.error.message === "interviewer_busy"
                      ? (vi ? "Người phỏng vấn AI chưa soạn kịp câu tiếp theo (máy chủ mô hình đang chậm). Câu trả lời của bạn đã được lưu, bấm thử lại để AI soạn tiếp." : "The AI interviewer could not write the next line in time (the model server is slow). Your answer is saved; retry to continue.")
                    : ["answer_pending", "session_busy"].includes(state.error.message)
                      ? (vi ? "Câu trả lời trước đang được xử lý. Bạn có thể thử lại sau giây lát." : "The previous answer is still being processed. Try again shortly.")
                      : state.error.message}
              </p>
              {state.error.kind === "turn" && lastUser && (
                <p className="mt-2 rounded-[10px] bg-[var(--surface)] p-2.5 text-[13px] text-[var(--text)]">
                  <span className="font-semibold">{t("iv.err.yourAnswer")}</span> {lastUser.text}
                </p>
              )}
              <Button className="mt-3 rounded-full" size="sm" onClick={room.retry}>
                {state.error.kind === "evaluate" ? t("iv.err.retryEval") : t("iv.err.retry")}
              </Button>
            </div>
          )}

          {/* Bottom-left Live Radar + Progress Bars (Practice mode) */}
          {showLiveMetrics && <LiveScorePanel turns={state.turns} lang={lang === "en" ? "en" : "vi"} />}

          {debug && (
            <aside className="rounded-[12px] border border-dashed border-[var(--border-strong)] p-3 font-mono text-[11px] text-[var(--text-secondary)]">
              <p className="font-semibold">{t("iv.debug.title")}</p>
              <p>status={state.status} phase={state.phase} idx={state.mainIdx} fu={state.followUps} stt={room.sttProviderId} tts={String(room.ttsSupported)}</p>
              {room.latencies.map((l, i) => (
                <p key={i}>
                  turn {i + 1}: api={l.apiMs}ms · to-voice={l.toVoiceMs ?? "n/a"}ms
                </p>
              ))}
            </aside>
          )}
        </div>

        {/* Right Side Column: Score Rings + Live Chat / Composer (Dribbble Mẫu 1) */}
        <aside className="flex flex-col gap-4 lg:sticky lg:top-20">
          {/* Top 2 Score Rings Card */}
          <div className="surface-card grid grid-cols-2 gap-3 p-4">
            <div className="flex flex-col items-center text-center">
              <ScoreRing
                score={showLiveMetrics ? liveScorePct : progressPct}
                size={68}
                strokeWidth={6}
                color="var(--accent)"
                icon={<User className="h-5 w-5 text-[var(--accent)]" aria-hidden="true" />}
              />
              <p className="mt-2 text-[17px] font-bold text-[var(--accent)] tabular-nums">
                {showLiveMetrics ? (gradedTurns.length > 0 ? `${liveScorePct}%` : "—") : `${progressPct}%`}
              </p>
              <p className="text-[11px] font-medium text-[var(--muted)]">
                {showLiveMetrics ? (vi ? "Điểm AI tạm tính" : "AI Live Score") : (vi ? "Tiến độ buổi" : "Session Progress")}
              </p>
            </div>
            <div className="flex flex-col items-center text-center">
              <ScoreRing
                score={progressPct}
                size={68}
                strokeWidth={6}
                color="#10b981"
                icon={<BarChart3 className="h-5 w-5 text-[#10b981]" aria-hidden="true" />}
              />
              <p className="mt-2 text-[17px] font-bold text-[#10b981] tabular-nums">
                {Math.min(state.mainIdx, config.questionCount)}/{config.questionCount}
              </p>
              <p className="text-[11px] font-medium text-[var(--muted)]">
                {vi ? "Câu hỏi đã qua" : "Questions"}
              </p>
            </div>
          </div>

          {/* Chat & Composer Card */}
          <div className="surface-card flex flex-col overflow-hidden">
            {/* Pill Tabs */}
            <div className="border-b border-[var(--border)] p-3">
              <div className="grid grid-cols-2 gap-1.5 rounded-full bg-[var(--surface-subtle)] p-1">
                <button
                  type="button"
                  onClick={() => setSideTab("chat")}
                  className={cn(
                    "rounded-full py-1.5 text-[13px] font-semibold transition-all cursor-pointer",
                    sideTab === "chat"
                      ? "bg-[var(--accent)] text-white shadow-sm"
                      : "text-[var(--text-secondary)] hover:text-[var(--text)]"
                  )}
                >
                  {vi ? "Hội thoại" : "Chat"}
                </button>
                <button
                  type="button"
                  onClick={() => setSideTab("notes")}
                  className={cn(
                    "rounded-full py-1.5 text-[13px] font-semibold transition-all cursor-pointer",
                    sideTab === "notes"
                      ? "bg-[var(--accent)] text-white shadow-sm"
                      : "text-[var(--text-secondary)] hover:text-[var(--text)]"
                  )}
                >
                  {vi ? "Ghi chú" : "Notes"}
                </button>
              </div>
            </div>

            {sideTab === "chat" ? (
              <>
                {/* Message thread */}
                <div className="max-h-[300px] min-h-[200px] flex-1 space-y-3 overflow-y-auto p-3.5">
                  {state.turns.length === 0 ? (
                    <p className="py-10 text-center text-[12px] text-[var(--muted)]">
                      {vi ? "Đang khởi tạo buổi phỏng vấn…" : "Starting interview session…"}
                    </p>
                  ) : (
                    state.turns.map((turn) => {
                      const isUser = turn.speaker === "user";
                      return (
                        <div key={turn.id} className={cn("flex flex-col gap-1", isUser ? "items-end" : "items-start")}>
                          <span className="px-1 text-[10px] font-semibold uppercase tracking-wide text-[var(--muted)]">
                            {isUser ? t("iv.room.you") : persona.name}
                          </span>
                          <div
                            className={cn(
                              "max-w-[90%] rounded-[14px] px-3.5 py-2.5 text-[13px] leading-relaxed",
                              isUser
                                ? "rounded-br-[4px] bg-[var(--accent)] text-white"
                                : "rounded-bl-[4px] bg-[var(--surface-subtle)] text-[var(--text)]"
                            )}
                          >
                            {turn.text}
                          </div>
                        </div>
                      );
                    })
                  )}
                  <div ref={chatEndRef} />
                </div>

                {/* Answer Composer */}
                {state.status !== "error" && (
                  <div className="border-t border-[var(--border)] bg-[var(--surface)] p-3">
                    <Textarea
                      id="answer"
                      ref={textRef}
                      rows={3}
                      maxLength={4000}
                      value={text}
                      disabled={!composing || completed}
                      onChange={(e) => room.editDraft(e.target.value)}
                      placeholder={
                        room.voiceMode
                          ? t("iv.answer.ph")
                          : vi
                            ? "Gõ câu trả lời của bạn…"
                            : "Type your answer…"
                      }
                      className="resize-none rounded-[12px] border-[var(--border)] bg-[var(--surface-subtle)]/60 text-[13px]"
                    />

                    {state.interim && (
                      <p className="mt-1 text-[11px] font-medium text-[var(--accent)]">{t("iv.answer.interim")}…</p>
                    )}
                    {micErrText && (
                      <p role="alert" className="mt-1 text-[12px] text-[var(--danger)]">{micErrText}</p>
                    )}
                    {room.autoSendMsLeft !== null && (
                      <p className="mt-1 flex items-center gap-2 text-[11px] text-[var(--text-secondary)]">
                        {t("iv.auto.send", { s: (room.prefs.silenceMs / 1000).toFixed(1) })} ({(room.autoSendMsLeft / 1000).toFixed(1)}s)
                        <button type="button" className="font-semibold text-[var(--accent)] underline cursor-pointer" onClick={room.cancelAutoSend}>
                          {t("iv.auto.cancel")}
                        </button>
                      </p>
                    )}

                    <div className="mt-2.5 flex items-center justify-between gap-2">
                      {room.voiceMode ? (
                        <Button
                          size="sm"
                          variant={state.status === "listening" ? "default" : "outline"}
                          className={cn(
                            "rounded-full",
                            state.status === "listening" && "bg-[#10b981] text-white hover:bg-[#059669]"
                          )}
                          onClick={room.toggleMic}
                          disabled={!composing || completed}
                          aria-pressed={state.status === "listening"}
                        >
                          {state.status === "listening" ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
                          {state.status === "listening" ? t("iv.answer.micStop") : t("iv.answer.mic")}
                        </Button>
                      ) : (
                        <span className="text-[11px] text-[var(--muted)]">Enter ↵</span>
                      )}

                      <Button
                        size="sm"
                        className="rounded-full bg-[var(--accent)] px-4 text-white hover:bg-[var(--accent-hover)]"
                        onClick={room.send}
                        disabled={busy || completed || !text.trim() || !composing}
                      >
                        {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" /> : <Send className="h-3.5 w-3.5" aria-hidden="true" />}
                        {t("iv.answer.send")}
                      </Button>
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="p-3.5">
                <p className="mb-2 text-[12px] text-[var(--muted)]">
                  {vi ? "Nháp ý chính, phác thảo thuật toán hoặc cấu trúc STAR của bạn (chỉ lưu tạm trong phiên):" : "Jot down key points, code outlines, or STAR notes (local to this session):"}
                </p>
                <Textarea
                  rows={11}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder={vi ? "- Situation:\n- Task:\n- Action:\n- Result:" : "- Situation:\n- Task:\n- Action:\n- Result:"}
                  className="font-mono text-[12px] rounded-[12px]"
                />
              </div>
            )}
          </div>
        </aside>
      </div>

      <Dialog open={confirmEnd} onOpenChange={setConfirmEnd}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("iv.room.endConfirmTitle")}</DialogTitle>
            <DialogDescription>{userAnswers > 0 ? t("iv.room.endConfirmDesc") : t("iv.room.endConfirmDescNone")}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" className="rounded-full" onClick={() => setConfirmEnd(false)}>{t("iv.room.cancel")}</Button>
            <Button className="rounded-full" onClick={endSession}>{userAnswers > 0 ? t("iv.room.endConfirm") : t("iv.room.endDiscard")}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Sheet open={showTranscript} onOpenChange={setShowTranscript}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-md">
          <SheetHeader>
            <SheetTitle>{t("iv.room.transcriptTitle")}</SheetTitle>
          </SheetHeader>
          <ol className="flex flex-col gap-3 p-4">
            {state.turns.map((x) => (
              <li
                key={x.id}
                className={cn(
                  "rounded-[14px] p-3 text-[13px]",
                  x.speaker === "ai"
                    ? "bg-[var(--surface-subtle)] text-[var(--text)]"
                    : "bg-[var(--accent)] text-white"
                )}
              >
                <p className="mb-0.5 text-[10px] font-semibold uppercase opacity-80">
                  {x.speaker === "ai" ? persona.name : t("iv.room.you")}
                </p>
                {x.text}
              </li>
            ))}
          </ol>
        </SheetContent>
      </Sheet>
    </div>
  );
}
