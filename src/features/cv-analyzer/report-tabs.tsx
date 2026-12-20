"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Check, Copy } from "lucide-react";
import { toast } from "sonner";
import { EmptyState } from "@/components/common/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useI18n } from "@/core/i18n";
import type { MessageKey } from "@/core/i18n/messages";
import { cn } from "@/lib/utils";
import type { CVAnalysis } from "@/types";
import {
  CV_CRITERIA_KEYS,
  buildSegments,
  countPlaceholders,
  fillPlaceholders,
  insertionSpots,
  priorityFixes,
  scoreBand,
  scoreTo4,
  wordDiff,
} from "./lib/cv-utils";

export const critLabel = (key: string, t: (k: MessageKey) => string, fallback: string) =>
  (CV_CRITERIA_KEYS as readonly string[]).includes(key) ? t(`cv.crit.${key}` as MessageKey) : fallback;

/* ------------------------------------------------------------------ Overview */

export function OverviewTab({ a }: { a: CVAnalysis }) {
  const { t } = useI18n();
  const fixes = priorityFixes(a.categoryScores, 3);
  return (
    <div className="space-y-8">
      {a.summary && (
        <section>
          <h3 className="label-mono mb-2">{t("cv.overview.summary")}</h3>
          <p className="text-[16px] leading-[1.65] text-[var(--text)]">{a.summary}</p>
        </section>
      )}
      <section>
        <h3 className="label-mono mb-2">{t("cv.overview.strengths")}</h3>
        <ul className="space-y-1.5">
          {a.strengths.slice(0, 3).map((s, i) => (
            <li key={i} className="flex gap-2 text-[14px] text-[var(--text-secondary)]">
              <Check strokeWidth={2} className="mt-0.5 h-4 w-4 shrink-0 text-[var(--success)]" aria-hidden="true" />
              {s}
            </li>
          ))}
        </ul>
      </section>
      <section>
        <h3 className="label-mono">{t("cv.overview.fixes")}</h3>
        <p className="mb-2 text-[12px] text-[var(--muted)]">{t("cv.overview.fixesNote")}</p>
        <ol className="divide-y divide-[var(--border)] border-y border-[var(--border)]">
          {fixes.map((f, i) => (
            <li key={f.key} className="flex gap-4 py-3">
              <span className="num font-mono text-[13px] text-[var(--accent)]">0{i + 1}</span>
              <div>
                <p className="text-[14px] font-medium">
                  {critLabel(f.key, t, f.label)} <span className="font-mono text-[12px] font-normal text-[var(--muted)]">{scoreTo4(f.score)}/4</span>
                </p>
                <p className="mt-0.5 text-[13px] text-[var(--text-secondary)]">{f.feedback}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>
      {a.detectedProjects.length > 0 && (
        <section>
          <h3 className="label-mono mb-2">{t("cv.overview.projects")}</h3>
          <ul className="list-inside list-disc space-y-1 text-[14px] text-[var(--text-secondary)]">
            {a.detectedProjects.map((p, i) => (
              <li key={i}>{p}</li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ Evidence */

export function EvidenceTab({ a }: { a: CVAnalysis }) {
  const { t } = useI18n();
  const legacy = !a.evidence;
  const [selected, setSelected] = useState<string | null>(() => {
    const firstVerified = a.categoryScores.find((c) => a.evidence?.[c.key]?.verified);
    return firstVerified?.key ?? null;
  });
  const markRef = useRef<HTMLElement | null>(null);

  const quotes = selected ? a.evidence?.[selected]?.quotes : undefined;
  const segments = useMemo(() => buildSegments(a.rawText, quotes ?? []), [a.rawText, quotes]);

  useEffect(() => {
    markRef.current?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [selected]);

  let firstMarkSeen = false;
  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
      <div className="min-w-0 divide-y divide-[var(--border)] border-y border-[var(--border)]">
        {legacy && <p className="border-l-2 border-[var(--warning)] py-2 pl-3 text-[13px] text-[var(--warning)]">{t("cv.evidence.legacy")}</p>}
        {a.categoryScores.map((c) => {
          const ev = a.evidence?.[c.key];
          const verified = !!ev?.verified;
          const active = selected === c.key;
          return (
            <button
              key={c.key}
              type="button"
              onClick={() => setSelected(c.key)}
              aria-pressed={active}
              className={cn(
                "block w-full cursor-pointer border-l-2 border-transparent py-3 pr-1 pl-3 text-left transition-colors duration-150 hover:bg-[var(--surface-subtle)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]",
                active && "border-[var(--accent)] bg-[var(--surface-subtle)]"
              )}
            >
              <span className="flex items-center justify-between gap-2">
                <span className="text-[14px] font-medium">{critLabel(c.key, t, c.label)}</span>
                <span className="flex items-center gap-2">
                  <Badge variant={verified ? "secondary" : "outline"} className={verified ? "text-[var(--success)]" : "text-[var(--warning)]"}>
                    {verified ? t("cv.evidence.verified") : t("cv.evidence.unverified")}
                  </Badge>
                  <span className="font-mono text-[13px]">{scoreTo4(c.score)}/4</span>
                </span>
              </span>
              <span className="mt-1 block text-[13px] text-[var(--text-secondary)]">{c.feedback}</span>
              {verified ? (
                <ul className="mt-2 space-y-1">
                  {ev!.quotes.map((q, i) => (
                    <li key={i} className="rounded-[var(--r-xs)] bg-[var(--highlight)] px-2 py-1 font-mono text-[12px] text-[var(--highlight-ink)]">
                      {q}
                    </li>
                  ))}
                </ul>
              ) : (
                !legacy && <span className="mt-2 block text-[12px] text-[var(--muted)]">{t("cv.evidence.unverifiedNote")}</span>
              )}
            </button>
          );
        })}
      </div>

      <div className="max-h-[560px] self-start overflow-auto rounded-[var(--r-md)] border border-[var(--border)] bg-[var(--surface-subtle)] p-4 xl:sticky xl:top-20">
        <h3 className="label-mono mb-2">{t("cv.evidence.cvTitle")}</h3>
        {!selected && <p className="mb-2 text-[12px] text-[var(--muted)]">{t("cv.evidence.pick")}</p>}
        <pre className="whitespace-pre-wrap break-words font-mono text-[12.5px] leading-relaxed text-[var(--text-secondary)]">
          {segments.map((s, i) => {
            if (s.quote === null) return <React.Fragment key={i}>{s.text}</React.Fragment>;
            const isFirst = !firstMarkSeen;
            firstMarkSeen = true;
            return (
              <mark key={i} ref={isFirst ? markRef : undefined} className="rounded-[2px] bg-[var(--highlight)] px-0.5 text-[var(--highlight-ink)]">
                {s.text}
              </mark>
            );
          })}
        </pre>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ Rewrites */

export type FilledValues = Record<number, string[]>;

export function RewriteTab({ a, values, setValues }: { a: CVAnalysis; values: FilledValues; setValues: (v: FilledValues) => void }) {
  const { t } = useI18n();
  const [copied, setCopied] = useState<number | null>(null);

  if (a.rewriteSuggestions.length === 0) return <EmptyState title={t("cv.rewrite.empty")} />;

  const copy = async (i: number, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(i);
      toast.success(t("cv.rewrite.copied"));
      setTimeout(() => setCopied((c) => (c === i ? null : c)), 1500);
    } catch {
      toast.error(t("cv.rewrite.copy"));
    }
  };

  return (
    <div className="divide-y divide-[var(--border)] border-y border-[var(--border)]">
      {a.rewriteSuggestions.map((r, i) => {
        const slots = countPlaceholders(r.improved);
        const vals = values[i] ?? [];
        const filled = fillPlaceholders(r.improved, vals);
        const left = countPlaceholders(filled);
        const diff = wordDiff(r.original, filled);
        return (
          <article key={i} className="py-6">
            <p className="label-mono mb-3">{r.section}</p>
            <div className="grid gap-3 md:grid-cols-2">
              <div>
                <p className="mb-1 text-[12px] font-medium text-[var(--muted)]">{t("cv.rewrite.before")}</p>
                <p className="rounded-[var(--r-sm)] bg-[var(--surface-subtle)] p-3 text-[14px] leading-relaxed">
                  {diff.map((p, k) =>
                    p.type === "add" ? null : (
                      <span key={k} className={p.type === "del" ? "bg-[var(--danger-bg)] text-[var(--danger)] line-through decoration-1" : undefined}>
                        {p.text}{" "}
                      </span>
                    )
                  )}
                </p>
              </div>
              <div>
                <p className="mb-1 text-[12px] font-medium text-[var(--muted)]">{t("cv.rewrite.after")}</p>
                <p className="rounded-[var(--r-sm)] bg-[var(--surface-subtle)] p-3 text-[14px] leading-relaxed">
                  {diff.map((p, k) =>
                    p.type === "del" ? null : (
                      <span key={k} className={p.type === "add" ? "bg-[var(--success-bg)] text-[var(--success)]" : undefined}>
                        {p.text}{" "}
                      </span>
                    )
                  )}
                </p>
              </div>
            </div>

            {slots > 0 && (
              <div className="mt-4 border-l-2 border-[var(--accent)] pl-4">
                <p className="text-[13px] font-medium">{t("cv.rewrite.fill")}</p>
                <p className="mb-2 text-[12px] text-[var(--muted)]">{t("cv.rewrite.fillHint")}</p>
                {(a.rewriteNeedsInput?.[i] ?? []).length > 0 && (
                  <ul className="mb-2 list-inside list-disc text-[12px] text-[var(--text-secondary)]">
                    {a.rewriteNeedsInput![i].map((n, k) => (
                      <li key={k}>{n}</li>
                    ))}
                  </ul>
                )}
                <div className="grid gap-2 sm:grid-cols-3">
                  {Array.from({ length: slots }).map((_, k) => (
                    <Input
                      key={k}
                      value={vals[k] ?? ""}
                      aria-label={`${t("cv.rewrite.slot", { n: k + 1 })} (${r.section})`}
                      placeholder={t("cv.rewrite.slot", { n: k + 1 })}
                      onChange={(e) => {
                        const next = [...vals];
                        next[k] = e.target.value;
                        setValues({ ...values, [i]: next });
                      }}
                    />
                  ))}
                </div>
                {left > 0 && <p className="mt-2 font-mono text-[12px] text-[var(--warning)]">{t("cv.rewrite.unfilled", { n: left })}</p>}
              </div>
            )}

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <p className="text-[12px] text-[var(--muted)]">
                {t("cv.rewrite.reason")}: {r.reason}
              </p>
              <Button variant="outline" size="sm" onClick={() => copy(i, filled)}>
                {copied === i ? <Check className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" /> : <Copy className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />}
                {copied === i ? t("cv.rewrite.copied") : t("cv.rewrite.copy")}
              </Button>
            </div>
          </article>
        );
      })}
    </div>
  );
}

/* ------------------------------------------------------------------ Keywords */

export function KeywordsTab({ a }: { a: CVAnalysis }) {
  const { t } = useI18n();
  const [kw, setKw] = useState<string | null>(null);
  const spots = useMemo(() => insertionSpots(a.rawText), [a.rawText]);

  return (
    <div className="space-y-7">
      {!a.jdText && <p className="text-[13px] text-[var(--muted)]">{t("cv.kw.noJd")}</p>}
      <section>
        <h3 className="label-mono mb-2">{t("cv.kw.have")}</h3>
        <div className="flex flex-wrap gap-1.5">
          {a.detectedSkills.length ? a.detectedSkills.map((s) => (
            <Badge key={s} variant="secondary" className="font-mono text-[var(--success)]">
              {s}
            </Badge>
          )) : <span className="text-[13px] text-[var(--muted)]">{t("cv.kw.none")}</span>}
        </div>
      </section>
      <section>
        <h3 className="label-mono">{t("cv.kw.missing")}</h3>
        <p className="mb-2 text-[12px] text-[var(--muted)]">{t("cv.kw.hint")}</p>
        <div className="flex flex-wrap gap-1.5">
          {a.missingSkills.length ? a.missingSkills.map((s) => (
            <button
              key={s}
              type="button"
              aria-pressed={kw === s}
              onClick={() => setKw(kw === s ? null : s)}
              className={cn(
                "cursor-pointer rounded-[var(--r-sm)] border px-2 py-0.5 font-mono text-[12px] transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]",
                kw === s ? "border-[var(--danger)] bg-[var(--danger-bg)] text-[var(--danger)]" : "border-[var(--border-strong)] bg-[var(--surface)] text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)]"
              )}
            >
              {s}
            </button>
          )) : <span className="text-[13px] text-[var(--muted)]">{t("cv.kw.none")}</span>}
        </div>
      </section>
      {kw && (
        <section className="border-l-2 border-[var(--accent)] pl-4" aria-live="polite">
          <h3 className="text-[14px] font-semibold">{t("cv.kw.where", { kw })}</h3>
          <p className="mb-2 text-[12px] text-[var(--warning)]">{t("cv.kw.honest")}</p>
          {spots.length === 0 ? (
            <p className="text-[13px] text-[var(--text-secondary)]">{t("cv.kw.noSpots")}</p>
          ) : (
            <ul className="space-y-2">
              {spots.map((s, i) => (
                <li key={i} className="text-[13px]">
                  <span className="text-[12px] font-medium text-[var(--muted)]">{s.kind === "skills" ? t("cv.kw.skillsLine") : t("cv.kw.bulletLine")}</span>
                  <p className="mt-0.5 rounded-[var(--r-xs)] bg-[var(--surface-subtle)] px-2 py-1 font-mono text-[12px]">{s.line}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}

export { scoreBand };
