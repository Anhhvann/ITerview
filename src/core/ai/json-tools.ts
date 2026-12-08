// Tolerant coercion helpers for LLM JSON output.
// LLMs often return strings for numbers, extra fields, or missing arrays;
// these helpers turn that into safe, bounded values without extra dependencies.

export function asNumber(
  v: unknown,
  min: number,
  max: number,
  fallback: number
): number {
  const n =
    typeof v === "number"
      ? v
      : typeof v === "string"
      ? parseFloat(v.replace(",", "."))
      : NaN;
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

export function asString(v: unknown, maxLen = 600, fallback = ""): string {
  if (typeof v !== "string") return fallback;
  const s = v.replace(/\s+/g, " ").trim();
  return s.length > maxLen ? s.slice(0, maxLen - 1) + "…" : s;
}

export function asStringArray(
  v: unknown,
  maxItems = 6,
  maxLen = 300
): string[] {
  if (!Array.isArray(v)) return [];
  const out: string[] = [];
  for (const item of v) {
    const s = asString(item, maxLen);
    if (s) out.push(s);
    if (out.length >= maxItems) break;
  }
  return out;
}

export function asBool(v: unknown, fallback = false): boolean {
  if (typeof v === "boolean") return v;
  if (v === "true") return true;
  if (v === "false") return false;
  return fallback;
}

export function asEnum<T extends string>(
  v: unknown,
  allowed: readonly T[],
  fallback: T
): T {
  return typeof v === "string" && (allowed as readonly string[]).includes(v)
    ? (v as T)
    : fallback;
}

export function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

/** Lowercase, strip accents-insensitive noise and collapse whitespace for substring checks. */
export function normalizeForMatch(s: string): string {
  return s
    .toLowerCase()
    .replace(/[​-‏⁠﻿]/g, "")
    .replace(/[“”„‟"'`´‘’]/g, "")
    .replace(/[•·▪●◦\-–—*]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** True when `quote` appears (normalized) inside `source`. Quotes under 8 chars are rejected as too weak. */
export function quoteAppearsIn(quote: string, source: string): boolean {
  const q = normalizeForMatch(quote).replace(/…$/, "").trim();
  if (q.length < 8) return false;
  return normalizeForMatch(source).includes(q);
}
