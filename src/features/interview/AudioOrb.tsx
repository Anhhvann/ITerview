"use client";

import React from "react";
import { cn } from "@/lib/utils";

const WAVE = [18, 34, 52, 74, 48, 86, 100, 68, 92, 60, 78, 44, 62, 36, 22, 40, 70, 54, 30, 20];

interface AudioOrbProps {
  mode: "idle" | "listening" | "thinking" | "speaking";
  bars: number[];
  /** Kept for callers; the stage shows the name itself. */
  name?: string;
  roleLabel?: string;
}

/** A plain level meter: who is talking, and how loud. No glow. */
export function AudioOrb({ mode, bars }: AudioOrbProps) {
  const isListening = mode === "listening";
  const isThinking = mode === "thinking";
  const isSpeaking = mode === "speaking";
  const color = isListening ? "var(--success)" : isSpeaking ? "var(--accent)" : "var(--muted)";

  return (
    <div className="flex h-10 items-center gap-[3px]" aria-hidden="true">
      {WAVE.map((h, i) => {
        const live = bars[i % Math.max(1, bars.length)] ?? 0;
        const pct = isListening ? Math.max(10, Math.min(100, live * 115)) : isSpeaking ? h : isThinking ? 20 + ((i * 17) % 30) : 10;
        return (
          <span
            key={i}
            className={cn(
              "w-[3px] transition-[height] duration-75",
              isSpeaking && "anim-wave motion-reduce:animate-none",
              isThinking && "animate-pulse",
            )}
            style={{ height: `${pct}%`, background: color, opacity: mode === "idle" ? 0.5 : 1, animationDelay: `${i * 0.06}s` }}
          />
        );
      })}
    </div>
  );
}
