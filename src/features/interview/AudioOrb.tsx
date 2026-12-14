"use client";

import React from "react";
import { cn } from "@/lib/utils";

const WAVE = [18, 34, 52, 74, 48, 86, 100, 68, 92, 60, 78, 44, 62, 36, 22];

interface AudioOrbProps {
  mode: "idle" | "listening" | "thinking" | "speaking";
  bars: number[];
  name: string;
  roleLabel: string;
}

export function AudioOrb({ mode, bars, name, roleLabel }: AudioOrbProps) {
  const isListening = mode === "listening";
  const isThinking = mode === "thinking";
  const isSpeaking = mode === "speaking";

  return (
    <div className="flex flex-col items-center justify-center gap-4 py-6 text-center">
      <div className="relative flex h-36 w-36 items-center justify-center sm:h-40 sm:w-40">
        {/* Outer ambient glow */}
        <div
          aria-hidden="true"
          className={cn(
            "absolute inset-0 rounded-full blur-2xl transition-all duration-500",
            isListening && "bg-[#10b981]/35 anim-orb-pulse",
            isSpeaking && "bg-[#ff7a59]/45 anim-orb-pulse",
            isThinking && "bg-[#f59e0b]/35 anim-orb-pulse",
            mode === "idle" && "bg-[#ff7a59]/18"
          )}
        />

        {/* Rotating conic ring when thinking or speaking */}
        <div
          aria-hidden="true"
          className={cn(
            "absolute inset-2 rounded-full p-[2px] transition-opacity duration-300",
            isThinking && "anim-orb-spin opacity-100",
            isSpeaking && "anim-orb-pulse opacity-90",
            isListening && "opacity-95",
            mode === "idle" && "opacity-40"
          )}
          style={{
            background: isListening
              ? "conic-gradient(from 0deg, #10b981, #34d399, #059669, #10b981)"
              : isThinking
                ? "conic-gradient(from 0deg, #e04f26, #ff9276, #fbbf24, transparent, #e04f26)"
                : "conic-gradient(from 0deg, #e04f26, #ff7a59, #f59e0b, #e04f26)",
          }}
        >
          <div className="h-full w-full rounded-full bg-[#13151f]" />
        </div>

        {/* Core orb with waveform */}
        <div
          className={cn(
            "relative z-10 flex h-28 w-28 items-center justify-center rounded-full border border-white/10 shadow-inner sm:h-32 sm:w-32",
            isListening
              ? "bg-gradient-to-br from-[#0d2822] via-[#121923] to-[#0e141c]"
              : "bg-gradient-to-br from-[#2b1812] via-[#1a1518] to-[#121319]"
          )}
        >
          <div className="flex h-12 items-center justify-center gap-[3px]" aria-hidden="true">
            {WAVE.map((h, i) => {
              const liveBar = bars[i] ?? 0;
              const pct = isListening
                ? Math.max(14, Math.min(100, liveBar * 115))
                : isSpeaking
                  ? h
                  : isThinking
                    ? 24 + ((i * 17) % 36)
                    : 18;
              return (
                <span
                  key={i}
                  className={cn(
                    "w-[3px] rounded-full transition-[height] duration-75",
                    isListening ? "bg-[#34d399]" : "bg-[#ff8c6b]",
                    isSpeaking && "anim-wave motion-reduce:animate-none",
                    isThinking && "animate-pulse opacity-80",
                    mode === "idle" && "opacity-45"
                  )}
                  style={{
                    height: `${pct}%`,
                    animationDelay: `${i * 0.06}s`,
                  }}
                />
              );
            })}
          </div>
        </div>
      </div>

      <div>
        <p className="text-[16px] font-semibold tracking-tight text-white">{name}</p>
        <p className="text-[12px] text-[#a5acc0]">{roleLabel}</p>
      </div>
    </div>
  );
}
