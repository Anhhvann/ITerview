"use client";

import React, { useMemo } from "react";
import Image from "next/image";
import { Loader2, Mic, MicOff } from "lucide-react";
import { INTERVIEW_PERSONAS } from "@/config/tracks";
import { cn } from "@/lib/utils";

type Persona = (typeof INTERVIEW_PERSONAS)[number];

const ROLE_LABEL: Record<string, { vi: string; en: string }> = {
  lead: { vi: "Chủ trì", en: "Chair" },
  tech: { vi: "Chuyên gia kỹ thuật", en: "Technical" },
  hr: { vi: "Tuyển dụng", en: "Hiring" },
};

const kindOf = (p: Persona): "tech" | "hr" => (/recruiter|manager|hr/i.test(p.role) ? "hr" : "tech");

/** Which panel member is speaking: named in the line, otherwise rotate by question. */
export function pickSpeaker(roster: Persona[], text: string | undefined, idx: number, completed: boolean): number {
  if (completed || idx === 0) return 0;
  const t = (text ?? "").toLowerCase();
  if (/bên kỹ thuật|technical side|from a technical/.test(t)) return Math.max(0, roster.findIndex((p) => kindOf(p) === "tech" && p !== roster[0]));
  if (/bên tuyển dụng|quản lý|hiring|from a people/.test(t)) return Math.max(0, roster.findIndex((p) => kindOf(p) === "hr"));
  return idx % roster.length;
}

const SKIN = ["#e8c4a8", "#d9a98a", "#f0cdb4"];
const HAIR = ["#2b2623", "#3a2a22", "#1f1b1a"];
const SHIRT = ["#3b4a63", "#4b3b52", "#2f4f4a"];

function Silhouette({ i, female }: { i: number; female: boolean }) {
  return (
    <svg viewBox="0 0 200 200" className="h-full w-full" aria-hidden="true">
      <defs>
        <linearGradient id={`bg${i}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#262c36" />
          <stop offset="1" stopColor="#14171d" />
        </linearGradient>
      </defs>
      <rect width="200" height="200" fill={`url(#bg${i})`} />
      <path d="M20 200c4-44 36-62 80-62s76 18 80 62z" fill={SHIRT[i % 3]} />
      <rect x="86" y="108" width="28" height="34" rx="12" fill={SKIN[i % 3]} />
      {female && <path d="M62 84c0-34 18-48 38-48s38 14 38 48v40c-10-8-14-24-14-40H76c0 16-4 32-14 40z" fill={HAIR[i % 3]} />}
      <ellipse cx="100" cy="84" rx="30" ry="36" fill={SKIN[i % 3]} />
      {!female && <path d="M70 80c0-26 14-40 30-40s30 14 30 40c-6-14-16-20-30-20s-24 6-30 20z" fill={HAIR[i % 3]} />}
      <circle cx="89" cy="86" r="2.6" fill="#2b2623" />
      <circle cx="111" cy="86" r="2.6" fill="#2b2623" />
      <path d="M92 102q8 5 16 0" stroke="#7a4a3a" strokeWidth="2.4" fill="none" strokeLinecap="round" />
    </svg>
  );
}

function Face({ p, i, className }: { p: Persona; i: number; className?: string }) {
  const female = p.voiceGender === "female";
  return (
    <div className={cn("relative overflow-hidden bg-[var(--surface-2,var(--bg))]", className)}>
      {i === 0 && female ? (
        <Image src="/images/interviewer.webp" alt="" fill sizes="(min-width:768px) 560px, 100vw" className="object-cover" priority />
      ) : (
        <Silhouette i={i} female={female} />
      )}
    </div>
  );
}

function Wave({ on }: { on: boolean }) {
  return (
    <span className="flex h-4 items-end gap-[2px]" aria-hidden="true">
      {[0, 0.2, 0.4, 0.1, 0.3].map((d, k) => (
        <span
          key={k}
          className={cn("w-[3px] rounded-full bg-[var(--accent)] motion-reduce:animate-none", on ? "anim-wave h-full" : "h-1 opacity-40")}
          style={{ animationDelay: `${d}s` }}
        />
      ))}
    </span>
  );
}

export interface PanelStageProps {
  lead: Persona;
  lang: "vi" | "en";
  status: string;
  statusText: string;
  aiText?: string;
  showSubtitles: boolean;
  mainIdx: number;
  total: number;
  completed: boolean;
  listening: boolean;
  speaking: boolean;
  thinking: boolean;
  bars: number[];
  elapsed: string;
  youLabel: string;
  micOn: boolean;
}

export function PanelStage(props: PanelStageProps) {
  const { lead, lang, aiText, mainIdx, total, completed, listening, speaking, thinking, bars } = props;
  const roster = useMemo(() => [lead, ...INTERVIEW_PERSONAS.filter((p) => p.id !== lead.id)].slice(0, 3), [lead]);
  const active = pickSpeaker(roster, aiText, mainIdx, completed);
  const main = roster[active];
  const others = roster.map((p, i) => ({ p, i })).filter(({ i }) => i !== active);
  const label = (p: Persona, i: number) => (i === 0 ? ROLE_LABEL.lead[lang] : ROLE_LABEL[kindOf(p)][lang]);
  const done = Math.min(mainIdx, total);

  return (
    <section className="overflow-hidden rounded-[var(--r-lg)] border border-[var(--border)] bg-[var(--surface)]" aria-label="panel">
      {/* top bar */}
      <div className="flex items-center justify-between gap-3 border-b border-[var(--border)] px-4 py-2.5">
        <span className="flex items-center gap-2 text-[12px] font-semibold text-[var(--text)]">
          <span className="h-2 w-2 animate-pulse rounded-full bg-[var(--danger,#ef4444)] motion-reduce:animate-none" aria-hidden="true" />
          REC <span className="font-mono tabular-nums text-[var(--text-secondary)]">{props.elapsed}</span>
        </span>
        <div className="flex items-center gap-1.5" role="img" aria-label={`${done}/${total}`}>
          {Array.from({ length: total }).map((_, k) => (
            <span key={k} className={cn("h-1.5 w-6 rounded-full transition-colors", k < done ? "bg-[var(--accent)]" : k === done && !completed ? "bg-[var(--accent)]/40" : "bg-[var(--border-strong)]")} />
          ))}
        </div>
        <span className="text-[12px] text-[var(--text-secondary)]" role="status" aria-live="polite">
          {props.statusText}
        </span>
      </div>

      <div className="grid gap-3 p-3 md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        {/* active speaker */}
        <div
          className={cn(
            "relative aspect-video overflow-hidden rounded-[var(--r-md)] border-2 transition-shadow duration-300 motion-reduce:transition-none",
            speaking ? "border-[var(--accent)] shadow-[0_0_0_4px_color-mix(in_srgb,var(--accent)_22%,transparent)]" : "border-[var(--border)]"
          )}
        >
          <Face p={main} i={active} className="absolute inset-0" />
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 to-transparent p-3">
            <div className="flex items-center gap-2 text-white">
              <span className="text-[14px] font-semibold">{main.name}</span>
              <span className="rounded-[var(--r-sm)] bg-white/15 px-1.5 py-0.5 text-[11px]">{label(main, active)}</span>
              <span className="ml-auto flex items-center gap-1.5 text-[11px]">
                {thinking ? <Loader2 className="h-3.5 w-3.5 animate-spin motion-reduce:animate-none" aria-hidden="true" /> : <Wave on={speaking} />}
              </span>
            </div>
          </div>
        </div>

        {/* side column */}
        <div className="grid grid-cols-2 gap-3 md:grid-cols-1 md:grid-rows-3">
          {others.map(({ p, i }) => (
            <div key={p.id} className="relative aspect-video overflow-hidden rounded-[var(--r-md)] border border-[var(--border)] md:aspect-auto">
              <Face p={p} i={i} className="absolute inset-0 opacity-90" />
              <div className="absolute inset-x-0 bottom-0 flex items-center gap-1.5 bg-gradient-to-t from-black/75 to-transparent px-2.5 py-1.5 text-white">
                <span className="truncate text-[12px] font-semibold">{p.name}</span>
                <span className="truncate text-[10px] opacity-80">{label(p, i)}</span>
              </div>
            </div>
          ))}
          {/* self view */}
          <div className={cn("relative flex items-center justify-center overflow-hidden rounded-[var(--r-md)] border bg-[var(--bg)]", listening ? "border-[var(--accent)]" : "border-[var(--border)]")}>
            <div className="flex h-10 items-center gap-[2px]" aria-hidden="true">
              {bars.slice(0, 16).map((b, k) => (
                <span key={k} className={cn("w-1 rounded-full transition-[height]", listening ? "bg-[var(--accent)]" : "bg-[var(--border-strong)]")} style={{ height: `${Math.max(10, (listening ? b : 0.1) * 100)}%` }} />
              ))}
            </div>
            <div className="absolute inset-x-0 bottom-0 flex items-center gap-1.5 bg-gradient-to-t from-black/60 to-transparent px-2.5 py-1.5 text-white">
              {props.micOn ? <Mic className="h-3 w-3" aria-hidden="true" /> : <MicOff className="h-3 w-3 opacity-70" aria-hidden="true" />}
              <span className="text-[12px] font-semibold">{props.youLabel}</span>
            </div>
          </div>
        </div>
      </div>

      {/* live caption */}
      {props.showSubtitles && aiText && (
        <div className="border-t border-[var(--border)] bg-[var(--bg)] px-5 py-3.5">
          <p className="mx-auto max-w-3xl text-center text-[15px] leading-relaxed text-[var(--text)]" aria-live="off">
            “{aiText}”
          </p>
        </div>
      )}
    </section>
  );
}
