"use client";

import React from "react";
import { Loader2, Mic, Volume2 } from "lucide-react";
import { InterviewPersona } from "@/types";
import { Badge, cn } from "@/components/ui/primitives";

export function VoiceOrb({
  persona,
  status,
  audioLevels,
}: {
  persona: InterviewPersona;
  status: "speaking" | "listening" | "thinking" | "idle";
  audioLevels: number[];
}) {
  const statusConfig = {
    speaking: {
      label: "Interviewer đang nói",
      variant: "accent" as const,
    },
    listening: {
      label: "Đang ghi âm câu trả lời",
      variant: "success" as const,
    },
    thinking: {
      label: "Đang phân tích câu trả lời",
      variant: "warning" as const,
    },
    idle: {
      label: "Sẵn sàng nhận câu trả lời",
      variant: "neutral" as const,
    },
  }[status];

  return (
    <div className="flex flex-col items-center justify-center py-6 space-y-4">
      {/* Crisp Solid Avatar */}
      <div
        className={cn(
          "flex h-20 w-20 items-center justify-center rounded-full border-2 text-[20px] font-semibold transition-colors duration-150",
          status === "listening"
            ? "bg-[var(--success-bg)] border-[var(--success)] text-[var(--success)]"
            : status === "speaking"
            ? "bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--accent)]"
            : "bg-[var(--surface-subtle)] border-[var(--border-strong)] text-[var(--text)]"
        )}
      >
        {status === "thinking" ? (
          <Loader2 strokeWidth={1.75} className="h-7 w-7 animate-spin text-[var(--muted)]" />
        ) : status === "listening" ? (
          <Mic strokeWidth={1.75} className="h-7 w-7" />
        ) : status === "speaking" ? (
          <Volume2 strokeWidth={1.75} className="h-7 w-7" />
        ) : (
          <span>{persona.avatarGradient}</span>
        )}
      </div>

      <div className="text-center space-y-1">
        <p className="text-[16px] font-semibold text-[var(--text)]">
          {persona.name}
        </p>
        <p className="text-[12px] text-[var(--muted)]">
          {persona.role} · {persona.company}
        </p>
        <div className="pt-1">
          <Badge variant={statusConfig.variant}>{statusConfig.label}</Badge>
        </div>
      </div>

      {/* Real-time Audio Level Meter (driven strictly by Web Audio API) */}
      <div
        className="flex items-end justify-center gap-1 h-9 w-full max-w-[220px] pt-2"
        aria-label="Mức âm thanh micro"
      >
        {audioLevels.map((lvl, idx) => (
          <div
            key={idx}
            className={cn(
              "w-1.5 rounded-[2px] transition-[height] duration-100",
              status === "listening"
                ? "bg-[var(--success)]"
                : status === "speaking"
                ? "bg-[var(--accent)]"
                : "bg-[var(--border-strong)]"
            )}
            style={{
              height:
                status === "listening"
                  ? `${Math.max(12, lvl)}%`
                  : status === "speaking"
                  ? `${20 + ((idx * 17) % 55)}%`
                  : "14%",
            }}
          />
        ))}
      </div>
    </div>
  );
}
