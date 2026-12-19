"use client";

import {
  Lightbulb,
  Mic,
  MicOff,
  PhoneOff,
  SkipForward,
  Square,
  Video,
  VideoOff,
  Volume2,
  VolumeX,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { InterviewPersona } from "@/types";
import { AudioOrb } from "./AudioOrb";
import { cn } from "@/lib/utils";

function CandidatePip({
  lang,
  label,
  micOn,
  camera,
  videoRef,
  onToggleCamera,
}: {
  lang: "vi" | "en";
  label: string;
  micOn: boolean;
  camera: "off" | "loading" | "on" | "error";
  videoRef: React.RefObject<HTMLVideoElement | null>;
  onToggleCamera: () => void;
}) {
  const vi = lang === "vi";
  return (
    <div className="relative hidden w-28 shrink-0 overflow-hidden rounded-[6px] border border-[var(--border)] bg-[var(--surface-subtle)] xl:block">
      <div className="relative grid aspect-[16/10] place-items-center">
        <video
          ref={videoRef}
          autoPlay
          muted
          playsInline
          className={cn(
            "absolute inset-0 h-full w-full -scale-x-100 object-cover",
            camera !== "on" && "invisible"
          )}
        />
        {camera !== "on" && (
          <div className="flex flex-col items-center gap-1 text-[var(--muted)]">
            <VideoOff className="h-4 w-4" aria-hidden="true" />
            <span className="text-[10px]">
              {camera === "loading" ? (vi ? "Đang mở…" : "Opening…") : label}
            </span>
          </div>
        )}
        <button
          type="button"
          onClick={onToggleCamera}
          disabled={camera === "loading"}
          aria-pressed={camera === "on"}
          aria-label={camera === "on" ? (vi ? "Tắt camera" : "Turn camera off") : (vi ? "Bật camera" : "Turn camera on")}
          className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-[4px] bg-black/50 text-white hover:bg-black/70 cursor-pointer"
        >
          {camera === "on" ? <VideoOff className="h-3 w-3" /> : <Video className="h-3 w-3" />}
        </button>
        <span
          className={cn(
            "absolute bottom-1 left-1 inline-flex items-center gap-1 rounded-[4px] px-1.5 py-0.5 font-mono text-[9px]",
            micOn ? "bg-[var(--success)] text-black" : "bg-black/55 text-white/80"
          )}
        >
          {micOn ? <Mic className="h-2.5 w-2.5" /> : <MicOff className="h-2.5 w-2.5" />}
          {label}
        </span>
      </div>
    </div>
  );
}

interface PanelStageProps {
  lead: InterviewPersona;
  lang: "vi" | "en";
  statusText: string;
  aiText?: string;
  showSubtitles: boolean;
  mainIdx: number;
  total: number;
  listening: boolean;
  speaking: boolean;
  thinking?: boolean;
  bars: number[];
  youLabel: string;
  completed: boolean;
  voiceMode: boolean;
  muted: boolean;
  composing: boolean;
  busy: boolean;
  showHint?: boolean;
  hintActive?: boolean;
  canSkip?: boolean;
  onToggleMic: () => void;
  onToggleMute: () => void;
  onStopAi: () => void;
  onToggleHint?: () => void;
  onSkip?: () => void;
  onRequestEnd: () => void;
}

export function PanelStage({
  lead,
  lang,
  statusText,
  aiText,
  showSubtitles,
  mainIdx,
  total,
  listening,
  speaking,
  thinking = false,
  bars,
  youLabel,
  completed,
  voiceMode,
  muted,
  composing,
  busy,
  showHint,
  hintActive,
  canSkip,
  onToggleMic,
  onToggleMute,
  onStopAi,
  onToggleHint,
  onSkip,
  onRequestEnd,
}: PanelStageProps) {
  const vi = lang === "vi";
  const progress = Math.min(mainIdx, total);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const attemptRef = useRef(0);
  const [camera, setCamera] = useState<"off" | "loading" | "on" | "error">("off");

  useEffect(() => () => {
    attemptRef.current++;
    streamRef.current?.getTracks().forEach((t) => t.stop());
  }, []);

  const toggleCamera = async () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
      if (videoRef.current) videoRef.current.srcObject = null;
      setCamera("off");
      return;
    }
    const req = ++attemptRef.current;
    setCamera("loading");
    try {
      const media = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" }, audio: false });
      if (req !== attemptRef.current || !videoRef.current) {
        media.getTracks().forEach((t) => t.stop());
        return;
      }
      streamRef.current = media;
      videoRef.current.srcObject = media;
      setCamera("on");
    } catch {
      if (req === attemptRef.current) setCamera("error");
    }
  };

  const orbMode = listening ? "listening" : thinking ? "thinking" : speaking ? "speaking" : "idle";
  const micEnergy = bars.length > 0 ? Math.min(100, Math.round((bars.reduce((a, b) => a + b, 0) / bars.length) * 180)) : 0;

  const ctrl = "flex h-9 w-9 items-center justify-center rounded-[6px] border border-[var(--border)] text-[var(--text-secondary)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--text)] cursor-pointer disabled:opacity-40";
  const dot = listening ? "var(--success)" : speaking ? "var(--accent)" : thinking ? "var(--warning)" : "var(--muted)";

  return (
    <section className="border border-[var(--border)] bg-[var(--surface)]" aria-label={vi ? "Sân khấu phỏng vấn" : "Interview stage"}>
      {/* Who and where */}
      <div className="flex items-center justify-between gap-3 border-b border-[var(--border)] px-5 py-3.5">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[6px] border border-[var(--border-strong)] font-mono text-[12px] text-[var(--text)]">
            {lead.avatarGradient}
          </span>
          <div className="min-w-0 leading-tight">
            <p className="truncate text-[14px] font-medium text-[var(--text)]">
              {lead.name} <span className="font-normal text-[var(--muted)]">· {lead.role}</span>
            </p>
            <p role="status" className="mt-1 flex items-center gap-2 font-mono text-[11px] text-[var(--text-secondary)]">
              <span className={cn("h-1.5 w-1.5 shrink-0 rounded-full", (listening || speaking) && "anim-rec-blink", thinking && "animate-pulse")} style={{ background: dot }} aria-hidden="true" />
              <span className="truncate">{statusText}</span>
            </p>
          </div>
        </div>
        {!completed && (
          <CandidatePip lang={lang} label={youLabel} micOn={listening} camera={camera} videoRef={videoRef} onToggleCamera={toggleCamera} />
        )}
      </div>

      {/* The question is the stage */}
      <div className="px-5 py-7 sm:px-8 sm:py-9">
        <p className="label-mono">{vi ? "Câu hỏi hiện tại" : "Current question"}</p>
        {showSubtitles && aiText ? (
          <p className={cn("font-display mt-3 max-w-3xl leading-[1.38] text-[var(--text)]", aiText.length > 220 ? "text-[18px] sm:text-[19px]" : aiText.length > 120 ? "text-[20px] sm:text-[22px]" : "text-[22px] sm:text-[26px]")}>{aiText}</p>
        ) : (
          <p className="font-display mt-3 text-[22px] leading-snug text-[var(--muted)]">
            {speaking ? (vi ? "Đang đọc câu hỏi…" : "Reading the question…") : statusText}
          </p>
        )}
        <div className="mt-7 flex items-center gap-4">
          <AudioOrb mode={orbMode} bars={bars} />
          <span className="font-mono text-[11px] text-[var(--muted)]">
            {listening ? (vi ? "đang nghe bạn" : "listening") : speaking ? (vi ? `${lead.name} đang nói` : `${lead.name} speaking`) : thinking ? (vi ? "đang nghĩ" : "thinking") : ""}
          </span>
          {listening && <span className="sr-only">{micEnergy}</span>}
        </div>
      </div>

      {/* Controls */}
      <div className="flex flex-wrap items-center gap-2 border-t border-[var(--border)] px-5 py-3">
        {voiceMode && (
          <button
            type="button"
            onClick={onToggleMic}
            disabled={!composing || completed}
            aria-pressed={listening}
            aria-label={listening ? (vi ? "Tắt micro" : "Mute mic") : (vi ? "Bật micro" : "Unmute mic")}
            title={listening ? (vi ? "Đang nghe (Space)" : "Listening (Space)") : (vi ? "Nói (Space)" : "Speak (Space)")}
            className={cn(ctrl, "w-auto gap-2 px-3 text-[13px]", listening && "border-[var(--success)] text-[var(--success)]")}
          >
            {listening ? <Mic className="h-4 w-4" /> : <MicOff className="h-4 w-4" />}
            {listening ? (vi ? "Đang nghe" : "Listening") : (vi ? "Nói" : "Speak")}
          </button>
        )}
        <button
          type="button"
          onClick={onToggleMute}
          aria-pressed={muted}
          aria-label={muted ? (vi ? "Bật tiếng AI" : "Unmute AI") : (vi ? "Tắt tiếng AI" : "Mute AI")}
          title={muted ? (vi ? "Bật giọng AI" : "Unmute AI") : (vi ? "Tắt giọng AI" : "Mute AI")}
          className={ctrl}
        >
          {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
        </button>
        {speaking && (
          <button type="button" onClick={onStopAi} aria-label={vi ? "Ngắt lời AI (Esc)" : "Interrupt AI (Esc)"} title={vi ? "Ngắt lời AI (Esc)" : "Interrupt AI (Esc)"} className={ctrl}>
            <Square className="h-3.5 w-3.5 fill-current" />
          </button>
        )}
        {showHint && onToggleHint && (
          <button
            type="button"
            onClick={onToggleHint}
            disabled={busy}
            aria-pressed={hintActive}
            aria-label={vi ? "Gợi ý cấu trúc trả lời" : "Answer hint"}
            title={vi ? "Gợi ý" : "Hint"}
            className={cn(ctrl, hintActive && "border-[var(--accent)] text-[var(--accent)]")}
          >
            <Lightbulb className="h-4 w-4" />
          </button>
        )}
        {onSkip && (
          <button
            type="button"
            onClick={onSkip}
            disabled={!canSkip}
            aria-label={vi ? "Bỏ qua câu này" : "Skip question"}
            title={vi ? "Bỏ qua câu này (tính 0 điểm)" : "Skip (scores 0)"}
            className={cn(ctrl, "w-auto gap-2 px-3 text-[13px]")}
          >
            <SkipForward className="h-4 w-4" />
            {vi ? "Bỏ qua" : "Skip"}
          </button>
        )}
        <button
          type="button"
          onClick={onRequestEnd}
          disabled={busy}
          aria-label={vi ? "Kết thúc phỏng vấn" : "End interview"}
          className={cn(ctrl, "ml-auto w-auto gap-2 px-3 text-[13px] hover:border-[var(--danger)] hover:text-[var(--danger)]")}
        >
          <PhoneOff className="h-4 w-4" />
          {vi ? "Kết thúc phỏng vấn" : "End interview"}
        </button>
      </div>
    </section>
  );
}
