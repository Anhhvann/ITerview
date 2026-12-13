"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Mic, MicOff, Send, Square, Volume2, VolumeX, MessageSquareText, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { EmptyState } from "@/components/common/empty-state";
import { TRACK_META, LEVEL_META } from "@/components/track/track-meta";
import { INTERVIEW_PERSONAS } from "@/config/tracks";
import { useI18n } from "@/core/i18n";
import { canCompose, statusLabelKey } from "@/core/interview/room-machine";
import { clearActiveSession, loadActiveSession, type ActiveSession } from "@/core/interview/session-storage";
import { useInterviewRoom } from "./hooks/use-interview-room";
import { PanelStage } from "./PanelStage";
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
  const textRef = useRef<HTMLTextAreaElement>(null);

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
  const orbActive = state.status === "listening" || state.status === "asking";

  return (
    <div className="mx-auto flex min-h-[calc(100dvh-8rem)] max-w-5xl flex-col gap-4">
      {/* header */}
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--track-soft)] text-[13px] font-bold text-[var(--track-ink)]" aria-hidden="true">
            {persona.avatarGradient}
          </span>
          <div className="min-w-0">
            <h1 className="truncate text-[15px] font-semibold text-[var(--text)]">{persona.name}</h1>
            <p className="truncate text-[12px] text-[var(--text-secondary)]">
              {track.short[lang]} · {LEVEL_META[config.level][lang]}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded-[var(--r-sm)] bg-[var(--track-soft)] px-2 py-1 text-[12px] font-semibold text-[var(--track-ink)]">
            {question}
            {state.phase === "FOLLOW_UP" && ` · ${t("iv.room.followUp")}`}
          </span>
          <span className="font-mono text-[13px] tabular-nums text-[var(--text-secondary)]" aria-label={config.durationMinutes ? t("iv.timeRemaining") : "timer"}>{fmt(timer)}</span>
          <Button size="icon-sm" variant="ghost" onClick={() => room.setMuted(!room.muted)} aria-label={room.muted ? t("iv.room.unmute") : t("iv.room.mute")} aria-pressed={room.muted}>
            {room.muted ? <VolumeX aria-hidden="true" /> : <Volume2 aria-hidden="true" />}
          </Button>
          <Button size="icon-sm" variant="ghost" onClick={() => setShowTranscript(true)} aria-label={t("iv.room.transcript")}>
            <MessageSquareText aria-hidden="true" />
          </Button>
          <Button size="sm" variant="outline" onClick={() => setConfirmEnd(true)} disabled={busy}>
            {t("iv.room.end")}
          </Button>
        </div>
      </header>

      {/* stage */}
      <PanelStage
        lead={persona}
        lang={lang === "en" ? "en" : "vi"}
        status={state.status}
        statusText={t(`iv.status.${status}` as never)}
        aiText={lastAi?.text}
        showSubtitles={room.prefs.subtitles}
        mainIdx={state.mainIdx}
        total={config.questionCount}
        completed={completed}
        listening={state.status === "listening"}
        speaking={state.status === "asking"}
        thinking={busy}
        bars={room.bars}
        elapsed={fmt(timer)}
        youLabel={t("iv.room.you")}
        micOn={state.status === "listening"}
      />
      {completed && <p className="text-center text-[13px] text-[var(--text-secondary)]">{t("iv.room.completed")}</p>}

      <VoiceNotice language={config.language} />

      {showPractice && !busy && (
        <section key={lastUser?.id} className="space-y-2 rounded-[var(--r-md)] border border-[var(--border)] bg-[var(--surface)] p-4 text-[13px]">
          <p className="font-semibold">{t("iv.practice.feedback")}</p>
          <p className="text-[var(--text-secondary)]">{latestFeedback.feedback}</p>
          {latestFeedback.referenceAnswer && (
            <details>
              <summary className="cursor-pointer font-medium">{t("iv.practice.reference")}</summary>
              <p className="mt-1 text-[var(--text-secondary)]">{latestFeedback.referenceAnswer}</p>
            </details>
          )}
          <Button size="sm" variant="outline" onClick={() => room.practiceRetry(t("iv.practice.retryText"))}
            disabled={Boolean(text.trim()) || !["asking", "waiting"].includes(state.status)}>
            {t("iv.practice.retry")}
          </Button>
        </section>
      )}

      {providerFailed && !busy && (
        <p role="status" className="rounded-[var(--r-md)] border border-[var(--danger-border)] p-3 text-[13px] text-[var(--danger)]">
          {lang === "en" ? "AI could not grade the last answer. It is saved for retry in the report."
            : "AI chưa thể chấm câu vừa rồi. Câu trả lời đã lưu và có thể chấm lại trong báo cáo."}
        </p>
      )}

      {/* error */}
      {state.status === "error" && state.error && (
        <div role="alert" className="rounded-[var(--r-md)] border border-[var(--danger-border)] bg-[var(--danger-bg)] p-4">
          <p className="text-[14px] font-semibold text-[var(--danger)]">{state.error.kind === "evaluate" ? t("iv.err.evalTitle") : t("iv.err.turnTitle")}</p>
          <p className="mt-1 text-[13px] text-[var(--text-secondary)]">
            {state.error.message === "interrupted" ? t("iv.err.interrupted") : state.error.message === "network" ? t("iv.err.network")
              : ["answer_pending", "session_busy"].includes(state.error.message)
                ? (lang === "en" ? "The previous answer is still being processed. Try again shortly." : "Câu trả lời trước đang được xử lý. Bạn có thể thử lại sau giây lát.")
                : state.error.message}
          </p>
          {state.error.kind === "turn" && lastUser && (
            <p className="mt-2 rounded-[var(--r-sm)] bg-[var(--surface)] p-2 text-[13px] text-[var(--text)]">
              <span className="font-semibold">{t("iv.err.yourAnswer")}</span> {lastUser.text}
            </p>
          )}
          <Button className="mt-3" size="sm" onClick={room.retry}>
            {state.error.kind === "evaluate" ? t("iv.err.retryEval") : t("iv.err.retry")}
          </Button>
        </div>
      )}

      {/* composer */}
      {state.status !== "error" && (
        <section className="rounded-[var(--r-md)] border border-[var(--border)] bg-[var(--surface)] p-3">
          <label htmlFor="answer" className="mb-1.5 block text-[12px] font-semibold uppercase tracking-wide text-[var(--text-secondary)]">
            {t("iv.answer.label")}
          </label>
          <Textarea
            id="answer"
            ref={textRef}
            rows={4}
            maxLength={4000}
            value={text}
            disabled={!composing || completed}
            onChange={(e) => room.editDraft(e.target.value)}
            placeholder={t("iv.answer.ph")}
            className="resize-none"
          />
          {state.interim && <p className="mt-1 text-[12px] text-[var(--text-secondary)]">{t("iv.answer.interim")}…</p>}
          {micErrText && <p role="alert" className="mt-1 text-[13px] text-[var(--danger)]">{micErrText}</p>}
          {room.autoSendMsLeft !== null && (
            <p className="mt-1 flex items-center gap-2 text-[12px] text-[var(--text-secondary)]">
              {t("iv.auto.send", { s: (room.prefs.silenceMs / 1000).toFixed(1) })} ({(room.autoSendMsLeft / 1000).toFixed(1)}s)
              <button type="button" className="font-semibold underline" onClick={room.cancelAutoSend}>
                {t("iv.auto.cancel")}
              </button>
            </p>
          )}
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
            <p className="text-[12px] text-[var(--text-secondary)]">{t("iv.keys")}</p>
            <div className="flex items-center gap-2">
              {state.status === "asking" && (
                <Button size="sm" variant="ghost" onClick={room.stopAi}>
                  <Square aria-hidden="true" /> {t("iv.answer.stopAi")}
                </Button>
              )}
              {room.voiceMode && (
                <Button size="sm" variant={state.status === "listening" ? "default" : "outline"} onClick={room.toggleMic} disabled={!composing || completed} aria-pressed={state.status === "listening"}>
                  {state.status === "listening" ? <MicOff aria-hidden="true" /> : <Mic aria-hidden="true" />}
                  {state.status === "listening" ? t("iv.answer.micStop") : t("iv.answer.mic")}
                </Button>
              )}
              <Button size="sm" onClick={room.send} disabled={busy || completed || !text.trim() || !composing}>
                {busy ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Send aria-hidden="true" />}
                {t("iv.answer.send")}
              </Button>
            </div>
          </div>
        </section>
      )}

      {debug && (
        <aside className="rounded-[var(--r-sm)] border border-dashed border-[var(--border-strong)] p-3 font-mono text-[11px] text-[var(--text-secondary)]">
          <p className="font-semibold">{t("iv.debug.title")}</p>
          <p>status={state.status} phase={state.phase} idx={state.mainIdx} fu={state.followUps} stt={room.sttProviderId} tts={String(room.ttsSupported)}</p>
          {room.latencies.map((l, i) => (
            <p key={i}>
              turn {i + 1}: api={l.apiMs}ms · to-voice={l.toVoiceMs ?? "n/a"}ms
            </p>
          ))}
        </aside>
      )}

      <Dialog open={confirmEnd} onOpenChange={setConfirmEnd}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("iv.room.endConfirmTitle")}</DialogTitle>
            <DialogDescription>{userAnswers > 0 ? t("iv.room.endConfirmDesc") : t("iv.room.endConfirmDescNone")}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmEnd(false)}>{t("iv.room.cancel")}</Button>
            <Button onClick={endSession}>{userAnswers > 0 ? t("iv.room.endConfirm") : t("iv.room.endDiscard")}</Button>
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
              <li key={x.id} className={cn("rounded-[var(--r-sm)] p-3 text-[13px]", x.speaker === "ai" ? "bg-[var(--track-soft)] text-[var(--track-ink)]" : "bg-[var(--surface-2,var(--bg))] text-[var(--text)]")}>
                <p className="mb-0.5 text-[11px] font-semibold uppercase">{x.speaker === "ai" ? persona.name : t("iv.room.you")}</p>
                {x.text}
              </li>
            ))}
          </ol>
        </SheetContent>
      </Sheet>
    </div>
  );
}
