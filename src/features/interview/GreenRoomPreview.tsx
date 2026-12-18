"use client";

import React, { useEffect, useRef, useState } from "react";
import { CheckCircle2, Keyboard, Mic, MicOff, Play, Video, VideoOff, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/core/i18n";
import { cn } from "@/lib/utils";
import type { InputMode } from "@/core/interview/session-storage";

interface GreenRoomPreviewProps {
  mode: InputMode;
  onPickMode: (m: InputMode) => void;
  sttOk: boolean;
  micState: "idle" | "testing" | "ok" | "denied" | "unavailable";
  bars: number[];
  onToggleMicCheck: () => void;
  summaryPills: string[];
  starting: boolean;
  voiceBlocked: boolean;
  onStart: () => void;
}

export function GreenRoomPreview({
  mode,
  onPickMode,
  sttOk,
  micState,
  bars,
  onToggleMicCheck,
  summaryPills,
  starting,
  voiceBlocked,
  onStart,
}: GreenRoomPreviewProps) {
  const { t, lang } = useI18n();
  const vi = lang === "vi";
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const attemptRef = useRef(0);
  const [camera, setCamera] = useState<"off" | "loading" | "on" | "error">("off");

  useEffect(() => () => {
    attemptRef.current++;
    streamRef.current?.getTracks().forEach((tr) => tr.stop());
  }, []);

  const toggleCamera = async () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((tr) => tr.stop());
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
        media.getTracks().forEach((tr) => tr.stop());
        return;
      }
      streamRef.current = media;
      videoRef.current.srcObject = media;
      setCamera("on");
    } catch {
      if (req === attemptRef.current) setCamera("error");
    }
  };

  const micReady = micState === "ok" || micState === "testing";
  const micError = micState === "denied" || micState === "unavailable";

  return (
    <aside className="lg:sticky lg:top-20 space-y-4">
      <div className="surface-card overflow-hidden p-4">
        <div className="mb-3 flex items-center justify-between">
          <div>
            <p className="text-[14px] font-semibold text-[var(--text)]">
              {vi ? "Kiểm tra trước khi vào" : "Pre-interview check"}
            </p>
            <p className="text-[12px] text-[var(--muted)]">
              {vi ? "Kiểm tra camera & micro trước khi vào phòng" : "Check camera & mic before joining"}
            </p>
          </div>
          <span
            className={cn(
              "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold",
              mode === "text" || micReady
                ? "bg-[var(--success-bg)] text-[var(--success)]"
                : micError
                  ? "bg-[var(--danger-bg)] text-[var(--danger)]"
                  : "bg-[var(--accent-soft)] text-[var(--accent)]"
            )}
          >
            {mode === "text" || micReady ? (
              <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
            ) : (
              <AlertCircle className="h-3 w-3" aria-hidden="true" />
            )}
            {mode === "text"
              ? vi ? "Chế độ gõ" : "Text ready"
              : micReady
                ? vi ? "Sẵn sàng" : "Ready"
                : micError
                  ? vi ? "Lỗi mic" : "Mic issue"
                  : vi ? "Cần thử mic" : "Test mic"}
          </span>
        </div>

        {/* Camera preview */}
        <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[14px] bg-[#14161f] text-white">
          <video
            ref={videoRef}
            autoPlay
            muted
            playsInline
            className={cn("absolute inset-0 h-full w-full -scale-x-100 object-cover", camera !== "on" && "invisible")}
          />
          {camera !== "on" && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-[#9ca3b8]">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white/10">
                <VideoOff className="h-5 w-5" aria-hidden="true" />
              </div>
              <span className="text-[12px]">
                {camera === "loading"
                  ? vi ? "Đang mở camera…" : "Opening camera…"
                  : camera === "error"
                    ? vi ? "Không mở được camera" : "Camera unavailable"
                    : vi ? "Camera đang tắt (tùy chọn)" : "Camera is off (optional)"}
              </span>
            </div>
          )}
          <div className="absolute inset-x-3 bottom-3 flex items-center justify-between">
            <span className="rounded-full bg-black/55 px-2.5 py-1 text-[11px] font-medium backdrop-blur-md">
              {vi ? "Xem trước" : "Preview"}
            </span>
            <button
              type="button"
              onClick={toggleCamera}
              disabled={camera === "loading"}
              aria-pressed={camera === "on"}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] font-medium backdrop-blur-md transition-colors cursor-pointer",
                camera === "on"
                  ? "bg-white/20 text-white hover:bg-white/30"
                  : "bg-[var(--accent)] text-white hover:bg-[var(--accent-hover)]"
              )}
            >
              {camera === "on" ? <VideoOff className="h-3.5 w-3.5" /> : <Video className="h-3.5 w-3.5" />}
              {camera === "on" ? (vi ? "Tắt cam" : "Cam off") : (vi ? "Bật cam" : "Cam on")}
            </button>
          </div>
        </div>

        {/* Mode toggle */}
        <div className="mt-4">
          <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]">
            {t("iv.mode.title")}
          </p>
          <div className="grid grid-cols-2 gap-2 rounded-full bg-[var(--surface-subtle)] p-1">
            {sttOk && (
              <button
                type="button"
                onClick={() => onPickMode("voice")}
                className={cn(
                  "flex items-center justify-center gap-1.5 rounded-full py-2 text-[13px] font-semibold transition-all cursor-pointer",
                  mode === "voice"
                    ? "bg-[var(--accent)] text-white shadow-sm"
                    : "text-[var(--text-secondary)] hover:text-[var(--text)]"
                )}
              >
                <Mic className="h-3.5 w-3.5" aria-hidden="true" />
                {t("iv.mode.voice")}
              </button>
            )}
            <button
              type="button"
              onClick={() => onPickMode("text")}
              className={cn(
                "flex items-center justify-center gap-1.5 rounded-full py-2 text-[13px] font-semibold transition-all cursor-pointer",
                !sttOk && "col-span-2",
                mode === "text"
                  ? "bg-[var(--accent)] text-white shadow-sm"
                  : "text-[var(--text-secondary)] hover:text-[var(--text)]"
              )}
            >
              <Keyboard className="h-3.5 w-3.5" aria-hidden="true" />
              {t("iv.mode.text")}
            </button>
          </div>
          {!sttOk && (
            <p className="mt-2 text-[12px] text-[var(--muted)]">{t("iv.mode.unsupported")}</p>
          )}
        </div>

        {/* Mic test meter */}
        {mode === "voice" && (
          <div className="mt-3 rounded-[12px] border border-[var(--border)] bg-[var(--surface-subtle)]/60 p-3">
            <div className="flex items-center gap-2.5">
              <Button size="sm" variant={micState === "testing" ? "default" : "outline"} onClick={onToggleMicCheck} className="shrink-0 rounded-full">
                {micState === "testing" ? <MicOff className="h-3.5 w-3.5" aria-hidden="true" /> : <Mic className="h-3.5 w-3.5" aria-hidden="true" />}
                {micState === "testing" ? t("iv.mic.stop") : t("iv.mic.check")}
              </Button>
              <div className="flex h-8 flex-1 items-end gap-[2px]" role="img" aria-label={t("iv.mic.level")}>
                {bars.map((b, i) => (
                  <span
                    key={i}
                    className="w-full rounded-full bg-[var(--accent)] transition-[height] duration-75"
                    style={{
                      height: `${Math.max(10, b * 100)}%`,
                      opacity: micState === "testing" ? 1 : 0.28,
                    }}
                  />
                ))}
              </div>
            </div>
            <p className="mt-2 text-[12px] text-[var(--text-secondary)]" aria-live="polite">
              {micState === "testing" || micState === "ok"
                ? t("iv.mic.ok")
                : micState === "denied"
                  ? t("iv.mic.denied")
                  : micState === "unavailable"
                    ? t("iv.mic.unavailable")
                    : t("iv.mic.needCheck")}
            </p>
          </div>
        )}

        {/* Session summary chips */}
        <div className="mt-4 flex flex-wrap gap-1.5 border-t border-[var(--border)] pt-3">
          {summaryPills.map((pill, i) => (
            <span
              key={i}
              className="rounded-full bg-[var(--surface-subtle)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-secondary)]"
            >
              {pill}
            </span>
          ))}
        </div>

        {/* Primary CTA */}
        <Button
          size="lg"
          onClick={onStart}
          disabled={starting || voiceBlocked}
          className="mt-4 h-11 w-full rounded-full bg-[var(--accent)] text-[14px] font-semibold text-white shadow-[0_8px_20px_rgba(224,79,38,0.28)] hover:bg-[var(--accent-hover)]"
        >
          {mode === "voice" ? <Mic className="h-4 w-4" aria-hidden="true" /> : <Keyboard className="h-4 w-4" aria-hidden="true" />}
          {starting ? t("iv.starting") : t("iv.start")}
          <Play className="h-4 w-4" aria-hidden="true" />
        </Button>

        <p className="mt-2.5 text-center text-[11px] text-[var(--muted)]">{t("iv.noPrivacy")}</p>
      </div>
    </aside>
  );
}
