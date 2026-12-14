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

const CAPTION_BARS = [35, 65, 95, 55, 80, 45, 90, 60, 40];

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
    <div className="relative w-32 overflow-hidden rounded-[14px] border border-white/15 bg-[#191c27]/90 shadow-lg backdrop-blur-md sm:w-40">
      <div className="relative grid aspect-[16/10] place-items-center bg-[#12141c]">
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
          <div className="flex flex-col items-center gap-1 text-[#8d95ab]">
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
          className="absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-black/55 text-white hover:bg-black/75 cursor-pointer"
        >
          {camera === "on" ? <VideoOff className="h-3 w-3" /> : <Video className="h-3 w-3" />}
        </button>
        <span
          className={cn(
            "absolute bottom-1.5 left-1.5 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium backdrop-blur-md",
            micOn ? "bg-[#10b981]/85 text-white" : "bg-black/60 text-white/80"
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

  return (
    <div className="space-y-3">
      {/* Main Dribbble-style Video/Orb Stage */}
      <section
        className="relative overflow-hidden rounded-[20px] border border-[#232634] bg-[#11131b] text-white shadow-[var(--shadow-lg)]"
        aria-label={vi ? "Sân khấu phỏng vấn" : "Interview stage"}
      >
        {/* Subtle top radial ambience */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-60"
          style={{
            background:
              "radial-gradient(ellipse 65% 50% at 50% 38%, rgba(224, 79, 38, 0.22), transparent 70%)",
          }}
        />

        {/* Top overlay bar */}
        <div className="relative z-10 flex flex-wrap items-start justify-between gap-3 p-4">
          <div className="flex flex-col gap-2">
            {/* Interviewer pill */}
            <div className="inline-flex items-center gap-2.5 rounded-full border border-white/10 bg-black/40 py-1.5 pl-1.5 pr-3.5 backdrop-blur-md">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--accent)] text-[12px] font-bold text-white">
                {lead.avatarGradient}
              </span>
              <div className="leading-tight">
                <p className="text-[13px] font-semibold text-white">{lead.name}</p>
                <p className="text-[11px] text-[#a5acc0]">{lead.role}</p>
              </div>
            </div>

            {/* Live Recording / Status pill */}
            <div
              role="status"
              className="inline-flex w-fit items-center gap-2 rounded-full border border-white/10 bg-black/45 px-3 py-1 text-[11px] font-medium text-white/90 backdrop-blur-md"
            >
              <span
                className={cn(
                  "h-2 w-2 rounded-full",
                  listening
                    ? "bg-[#ef4444] anim-rec-blink"
                    : speaking
                      ? "bg-[#ff7a59] anim-rec-blink"
                      : thinking
                        ? "bg-[#f97316] animate-pulse"
                        : "bg-[#10b981]"
                )}
                aria-hidden="true"
              />
              <span>{statusText}</span>
              <span className="text-white/40">·</span>
              <span className="tabular-nums text-white/75">
                {progress}/{total}
              </span>
            </div>
          </div>

          {/* Candidate PiP Webcam */}
          {!completed && (
            <CandidatePip
              lang={lang}
              label={youLabel}
              micOn={listening}
              camera={camera}
              videoRef={videoRef}
              onToggleCamera={toggleCamera}
            />
          )}
        </div>

        {/* Left vertical audio level indicator (Dribbble Mẫu 1) */}
        <div
          aria-hidden="true"
          className="absolute left-4 top-1/2 z-10 hidden -translate-y-1/2 flex-col items-center gap-2 rounded-full border border-white/10 bg-black/35 px-2 py-3 backdrop-blur-md sm:flex"
        >
          <div className="relative flex h-24 w-1.5 items-end overflow-hidden rounded-full bg-white/15">
            <div
              className={cn(
                "w-full rounded-full transition-[height] duration-100",
                listening ? "bg-[#10b981]" : "bg-[#ff7a59]"
              )}
              style={{ height: `${listening ? Math.max(18, micEnergy) : speaking ? 68 : 22}%` }}
            />
          </div>
          {muted ? (
            <VolumeX className="h-3.5 w-3.5 text-white/50" />
          ) : (
            <Volume2 className="h-3.5 w-3.5 text-white/85" />
          )}
        </div>

        {/* Center Audio Orb */}
        <div className="relative z-10 flex min-h-[210px] items-center justify-center px-6 pb-20 pt-2 sm:min-h-[250px]">
          <AudioOrb
            mode={orbMode}
            bars={bars}
            name={lead.name}
            roleLabel={vi ? "Người phỏng vấn AI" : "AI Interviewer"}
          />
        </div>

        {/* Floating Glassmorphism Control Bar (Dribbble Mẫu 1) */}
        <div className="absolute inset-x-0 bottom-4 z-20 flex items-center justify-center px-4">
          <div className="inline-flex items-center gap-2.5 rounded-full border border-white/15 bg-black/50 px-3.5 py-2 shadow-xl backdrop-blur-xl">
            {voiceMode && (
              <button
                type="button"
                onClick={onToggleMic}
                disabled={!composing || completed}
                aria-pressed={listening}
                aria-label={listening ? (vi ? "Tắt micro" : "Mute mic") : (vi ? "Bật micro" : "Unmute mic")}
                title={listening ? (vi ? "Đang nghe (Space)" : "Listening (Space)") : (vi ? "Nói (Space)" : "Speak (Space)")}
                className={cn(
                  "flex h-10 w-10 items-center justify-center rounded-full transition-all cursor-pointer disabled:opacity-40",
                  listening
                    ? "bg-[#10b981] text-white shadow-[0_0_16px_rgba(16,185,129,0.55)]"
                    : "bg-white/15 text-white hover:bg-white/25"
                )}
              >
                {listening ? <Mic className="h-4 w-4" /> : <MicOff className="h-4 w-4" />}
              </button>
            )}

            <button
              type="button"
              onClick={onToggleMute}
              aria-pressed={muted}
              aria-label={muted ? (vi ? "Bật tiếng AI" : "Unmute AI") : (vi ? "Tắt tiếng AI" : "Mute AI")}
              title={muted ? (vi ? "Bật giọng AI" : "Unmute AI") : (vi ? "Tắt giọng AI" : "Mute AI")}
              className={cn(
                "flex h-10 w-10 items-center justify-center rounded-full transition-all cursor-pointer",
                muted ? "bg-white/10 text-white/60 hover:bg-white/20" : "bg-white/15 text-white hover:bg-white/25"
              )}
            >
              {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>

            {speaking && (
              <button
                type="button"
                onClick={onStopAi}
                aria-label={vi ? "Ngắt lời AI (Esc)" : "Interrupt AI (Esc)"}
                title={vi ? "Ngắt lời AI (Esc)" : "Interrupt AI (Esc)"}
                className="flex h-10 w-10 items-center justify-center rounded-full bg-[#f97316] text-white transition-all hover:bg-[#ea580c] cursor-pointer"
              >
                <Square className="h-3.5 w-3.5 fill-current" />
              </button>
            )}

            {/* Center Red Hang-up / End Interview button */}
            <button
              type="button"
              onClick={onRequestEnd}
              disabled={busy}
              aria-label={vi ? "Kết thúc phỏng vấn" : "End interview"}
              title={vi ? "Kết thúc phỏng vấn" : "End interview"}
              className="flex h-11 w-11 items-center justify-center rounded-full bg-[#ef4444] text-white shadow-[0_6px_18px_rgba(239,68,68,0.45)] transition-transform hover:scale-105 hover:bg-[#dc2626] cursor-pointer disabled:opacity-40"
            >
              <PhoneOff className="h-4 w-4" />
            </button>

            {showHint && onToggleHint && (
              <button
                type="button"
                onClick={onToggleHint}
                disabled={busy}
                aria-pressed={hintActive}
                aria-label={vi ? "Gợi ý cấu trúc trả lời" : "Answer hint"}
                title={vi ? "Gợi ý (Hint)" : "Hint"}
                className={cn(
                  "flex h-10 w-10 items-center justify-center rounded-full transition-all cursor-pointer disabled:opacity-40",
                  hintActive
                    ? "bg-[var(--accent)] text-white"
                    : "bg-white/15 text-white hover:bg-white/25"
                )}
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
                title={vi ? "Bỏ qua câu này" : "Skip question"}
                className="flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-white transition-all hover:bg-white/25 cursor-pointer disabled:opacity-35"
              >
                <SkipForward className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Live Waveform + "Conversation now" Caption Strip (Dribbble Mẫu 1) */}
      {showSubtitles && aiText && (
        <div className="surface-card flex items-start gap-3.5 px-4 py-3.5">
          <div className="mt-1 flex h-7 shrink-0 items-center gap-[2.5px]" aria-hidden="true">
            {CAPTION_BARS.map((h, i) => (
              <span
                key={i}
                className={cn(
                  "w-[3px] rounded-full bg-[var(--accent)]",
                  speaking && "anim-wave motion-reduce:animate-none"
                )}
                style={{
                  height: `${speaking ? h : 30 + (i % 3) * 18}%`,
                  opacity: speaking ? 1 : 0.45,
                  animationDelay: `${i * 0.08}s`,
                }}
              />
            ))}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]">
              {vi ? "Câu hỏi hiện tại" : "Conversation now"}
            </p>
            <p className="mt-0.5 text-[15px] font-medium leading-relaxed text-[var(--text)]">
              {aiText}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
