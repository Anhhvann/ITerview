import type { CVAnalysis, CVCategoryScore } from "@/types";

/** Pure, client-safe helpers for the CV report. No network, no LLM. */

// Same weights as core/cv/pipeline.ts (kept here so the client never imports server code).
export const CV_WEIGHTS: Record<string, number> = {
  format: 0.2,
  keywords: 0.25,
  impact: 0.25,
  depth: 0.15,
  jdMatch: 0.15,
};

export const CV_CRITERIA_KEYS = ["format", "keywords", "impact", "depth", "jdMatch"] as const;

// ---------------------------------------------------------------------------
// Scores on the 0-4 scale
// ---------------------------------------------------------------------------

export function scoreTo4(score100: number): number {
  return Math.round((Math.max(0, Math.min(100, score100)) / 25) * 10) / 10;
}

/** 0 = very weak ... 4 = excellent. */
export function scoreBand(score100: number): 0 | 1 | 2 | 3 | 4 {
  return Math.min(4, Math.max(0, Math.round(score100 / 25))) as 0 | 1 | 2 | 3 | 4;
}

/** Top `n` criteria by (weight x points lost): where fixing the CV gains the most ATS score. */
export function priorityFixes(scores: CVCategoryScore[], n = 3): CVCategoryScore[] {
  return [...scores]
    .map((s) => ({ s, gain: (CV_WEIGHTS[s.key] ?? 0.1) * (100 - s.score) }))
    .sort((a, b) => b.gain - a.gain)
    .slice(0, n)
    .map((x) => x.s);
}

// ---------------------------------------------------------------------------
// Locating verbatim quotes inside the CV text (mirrors normalizeForMatch on the server)
// ---------------------------------------------------------------------------

const ZERO_WIDTH = /[​-‏⁠﻿]/;
const QUOTES = /[“”„‟"'`´‘’]/;
const BULLETS = /[•·▪●◦\-–—*]/;

function normalizeWithMap(s: string): { norm: string; map: number[] } {
  let norm = "";
  const map: number[] = [];
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (ZERO_WIDTH.test(ch) || QUOTES.test(ch)) continue;
    const c = BULLETS.test(ch) || /\s/.test(ch) ? " " : ch.toLowerCase()[0];
    if (c === " ") {
      if (norm.length === 0 || norm[norm.length - 1] === " ") continue;
    }
    norm += c;
    map.push(i);
  }
  return { norm, map };
}

export function locateQuote(source: string, quote: string): { start: number; end: number } | null {
  const q = normalizeWithMap(quote.replace(/…$/, "")).norm.trim();
  if (q.length < 8) return null;
  const { norm, map } = normalizeWithMap(source);
  const idx = norm.indexOf(q);
  if (idx < 0) return null;
  const start = map[idx];
  const end = map[idx + q.length - 1] + 1;
  return { start, end };
}

export interface Segment {
  text: string;
  /** Index into `quotes` when this segment is a highlighted quote. */
  quote: number | null;
}

/** Splits `source` into plain / highlighted segments. Overlapping quotes are merged into the first. */
export function buildSegments(source: string, quotes: string[]): Segment[] {
  const ranges = quotes
    .map((q, i) => ({ r: locateQuote(source, q), i }))
    .filter((x): x is { r: { start: number; end: number }; i: number } => x.r !== null)
    .sort((a, b) => a.r.start - b.r.start);

  const out: Segment[] = [];
  let cursor = 0;
  for (const { r, i } of ranges) {
    if (r.start < cursor) continue; // overlaps an earlier highlight
    if (r.start > cursor) out.push({ text: source.slice(cursor, r.start), quote: null });
    out.push({ text: source.slice(r.start, r.end), quote: i });
    cursor = r.end;
  }
  if (cursor < source.length) out.push({ text: source.slice(cursor), quote: null });
  return out.length ? out : [{ text: source, quote: null }];
}

// ---------------------------------------------------------------------------
// Word diff (LCS)
// ---------------------------------------------------------------------------

export interface DiffPart {
  type: "same" | "del" | "add";
  text: string;
}

export function wordDiff(before: string, after: string): DiffPart[] {
  const a = before.split(/\s+/).filter(Boolean);
  const b = after.split(/\s+/).filter(Boolean);
  const n = a.length;
  const m = b.length;
  const dp: number[][] = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--)
    for (let j = m - 1; j >= 0; j--)
      dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);

  const parts: DiffPart[] = [];
  const push = (type: DiffPart["type"], text: string) => {
    const last = parts[parts.length - 1];
    if (last && last.type === type) last.text += " " + text;
    else parts.push({ type, text });
  };
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (a[i] === b[j]) {
      push("same", a[i]);
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      push("del", a[i++]);
    } else {
      push("add", b[j++]);
    }
  }
  while (i < n) push("del", a[i++]);
  while (j < m) push("add", b[j++]);
  return parts;
}

// ---------------------------------------------------------------------------
// [X] placeholders: the user supplies real numbers, we never invent them
// ---------------------------------------------------------------------------

/** The prompt asks for [X], but models also write [số liệu?], [N]... so any short bracketed token counts. */
const PLACEHOLDER = /\[[^\]\n]{1,30}\]/g;

export function countPlaceholders(text: string): number {
  return (text.match(PLACEHOLDER) ?? []).length;
}

/** Replaces the i-th [X] with values[i] when the user typed something; otherwise keeps [X]. */
export function fillPlaceholders(text: string, values: string[]): string {
  let i = 0;
  return text.replace(PLACEHOLDER, (m) => {
    const v = (values[i++] ?? "").trim();
    return v.length > 0 ? v : m;
  });
}

// ---------------------------------------------------------------------------
// Where a missing keyword could be placed (suggestion only, never auto-written)
// ---------------------------------------------------------------------------

export interface InsertionSpot {
  kind: "skills" | "bullet";
  line: string;
}

export function insertionSpots(rawText: string, max = 3): InsertionSpot[] {
  const lines = rawText.split(/\r?\n/).map((l) => l.trim());
  const spots: InsertionSpot[] = [];
  const skillsIdx = lines.findIndex((l) => /^(technical\s+)?skills?\b|^k[ỹy]\s*n[ăa]ng/i.test(l));
  if (skillsIdx >= 0) {
    const next = lines.slice(skillsIdx, skillsIdx + 3).find((l, i) => i > 0 && l.length > 0) ?? lines[skillsIdx];
    spots.push({ kind: "skills", line: next });
  }
  for (const l of lines) {
    if (spots.length >= max) break;
    if (/^[-•*–]\s*\S{12,}/.test(l)) spots.push({ kind: "bullet", line: l.replace(/^[-•*–]\s*/, "") });
  }
  return spots;
}

// ---------------------------------------------------------------------------
// Comparing two analyses of the same CV
// ---------------------------------------------------------------------------

export interface CriterionDelta {
  key: string;
  label: string;
  before: number;
  after: number;
  delta: number;
}

export function compareAnalyses(older: CVAnalysis, newer: CVAnalysis): { ats: number; criteria: CriterionDelta[] } {
  const criteria = newer.categoryScores.map((c) => {
    const prev = older.categoryScores.find((p) => p.key === c.key);
    const before = prev ? prev.score : 0;
    return { key: c.key, label: c.label, before, after: c.score, delta: c.score - before };
  });
  return { ats: newer.atsScore - older.atsScore, criteria };
}

// ---------------------------------------------------------------------------
// Markdown export
// ---------------------------------------------------------------------------

export interface MarkdownLabels {
  title: string;
  score: string;
  strengths: string;
  fixes: string;
  rewrites: string;
  before: string;
  after: string;
  evidence: string;
  unverified: string;
  keywordsMissing: string;
  degraded: string;
}

export function toMarkdown(a: CVAnalysis, filled: Record<number, string>, l: MarkdownLabels): string {
  const lines: string[] = [`# ${l.title}: ${a.fileName}`, "", `**${l.score}:** ${a.atsScore}/100`, ""];
  if (a.degradedReason) lines.push(`> ${l.degraded}`, "");
  if (a.summary) lines.push(a.summary, "");
  lines.push(`## ${l.strengths}`, ...a.strengths.slice(0, 3).map((s) => `- ${s}`), "");
  lines.push(`## ${l.fixes}`);
  for (const c of priorityFixes(a.categoryScores)) {
    lines.push(`- **${c.label}** (${scoreTo4(c.score)}/4): ${c.feedback}`);
    const ev = a.evidence?.[c.key];
    if (ev?.verified && ev.quotes[0]) lines.push(`  - ${l.evidence}: "${ev.quotes[0]}"`);
    else if (a.evidence) lines.push(`  - ${l.unverified}`);
  }
  lines.push("");
  if (a.missingSkills.length) lines.push(`## ${l.keywordsMissing}`, a.missingSkills.join(", "), "");
  if (a.rewriteSuggestions.length) {
    lines.push(`## ${l.rewrites}`);
    a.rewriteSuggestions.forEach((r, i) => {
      lines.push(`**${r.section}**`, `- ${l.before}: ${r.original}`, `- ${l.after}: ${filled[i] ?? r.improved}`, "");
    });
  }
  return lines.join("\n").trim() + "\n";
}
