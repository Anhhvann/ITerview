"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import { ArrowRight, FileSearch, Mic, Upload, FileText } from "lucide-react";
import { LevelBadge } from "@/components/common/track-badge";
import { LEVEL_META, TRACK_IDS, TRACK_META } from "@/components/track/track-meta";
import { BrandMark, ProgressBar, ScoreRing } from "@/components/ui/primitives";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/core/i18n";
import type { MessageKey } from "@/core/i18n/messages";
import { QUESTION_BANK } from "@/data/questions";
import type { CareerLevel, ITTrackId } from "@/types";

/** Sample scores for the illustrative report (clearly labelled "Sample data" in the UI). */
const SAMPLE_CRITERIA = [
  { key: "format", score: 3, quote: null },
  { key: "keywords", score: 2, quote: "Node.js, TypeScript, PostgreSQL, Redis, Docker" },
  { key: "impact", score: 1, quote: "Responsible for fixing bugs and helping the team." },
  { key: "depth", score: 2, quote: "real-time chat with WebSocket, 2000 users" },
  { key: "jdMatch", score: 3, quote: "Deployed services with Docker and GitHub Actions CI/CD" },
] as const;

function SampleTag() {
  const { t } = useI18n();
  return (
    <span className="rounded-[var(--r-xs)] border border-[var(--border-strong)] bg-[var(--surface-subtle)] px-1.5 py-0.5 font-mono text-[11px] text-[var(--text-secondary)]">
      {t("land.sample")}
    </span>
  );
}

function TopBar() {
  const { t, lang, setLang } = useI18n();
  return (
    <header className="border-b border-[var(--border)] bg-[var(--surface)]">
      <div className="mx-auto flex h-14 max-w-[1120px] items-center justify-between gap-3 px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5" aria-label="IntervAI">
          <BrandMark className="h-6 w-6" />
          <span className="text-[15px] font-semibold tracking-tight">IntervAI</span>
        </Link>
        <nav aria-label="Main" className="hidden items-center gap-5 text-[14px] text-[var(--text-secondary)] sm:flex">
          <Link href="/interview" className="hover:text-[var(--text)]">{t("land.nav.interview")}</Link>
          <Link href="/cv-analyzer" className="hover:text-[var(--text)]">{t("land.nav.cv")}</Link>
        </nav>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            className="w-9 border-[var(--border-strong)] bg-[var(--surface)] px-0 font-mono text-[12px]"
            aria-label={`${t("shell.language")}: ${lang === "vi" ? "English" : "Tiếng Việt"}`}
            onClick={() => setLang(lang === "vi" ? "en" : "vi")}
          >
            {lang.toUpperCase()}
          </Button>
          <ThemeToggle />
          <Button asChild size="sm">
            <Link href="/dashboard">{t("land.nav.app")}</Link>
          </Button>
        </div>
      </div>
    </header>
  );
}

/** Built from the real ScoreRing / ProgressBar components with sample data. */
function ReportPreview() {
  const { t } = useI18n();
  return (
    <div className="surface-card overflow-hidden" role="img" aria-label={`${t("land.preview.title")} (${t("land.sample")})`}>
      <div className="flex items-center justify-between border-b border-[var(--border)] bg-[var(--surface-subtle)] px-4 py-2.5">
        <span className="flex items-center gap-2 text-[13px] font-medium">
          <FileText strokeWidth={1.75} className="h-4 w-4 text-[var(--muted)]" aria-hidden="true" />
          {t("land.preview.file")}
        </span>
        <SampleTag />
      </div>
      <div className="grid gap-5 p-4 sm:grid-cols-[auto_1fr]">
        <div className="flex flex-col items-center gap-1">
          <ScoreRing score={62} size={104} strokeWidth={8} />
          <span className="text-[12px] text-[var(--muted)]">{t("land.preview.score")}</span>
        </div>
        <ul className="space-y-2.5">
          {SAMPLE_CRITERIA.map((c) => (
            <li key={c.key} className="grid grid-cols-[84px_1fr_32px] items-center gap-3 text-[13px]">
              <span className="text-[var(--text-secondary)]">{t(`land.rubric.${c.key}` as MessageKey)}</span>
              <ProgressBar value={(c.score / 4) * 100} tone={c.score >= 3 ? "success" : c.score === 2 ? "warning" : "danger"} />
              <span className="text-right font-mono">{c.score}/4</span>
            </li>
          ))}
        </ul>
      </div>
      <div className="border-t border-[var(--border)] p-4">
        <p className="text-[12px] font-medium text-[var(--muted)]">{t("land.preview.quoteLabel")}</p>
        <p className="mt-1 rounded-[var(--r-xs)] bg-[var(--warning-bg)] px-2 py-1 font-mono text-[13px] text-[var(--warning)]">
          {t("land.preview.quote")}
        </p>
        <p className="mt-2 text-[13px] text-[var(--text-secondary)]">{t("land.preview.verdict")}</p>
      </div>
    </div>
  );
}

function TrackGrid() {
  const { t, lang } = useI18n();
  const stats = useMemo(() => {
    const out = {} as Record<ITTrackId, { count: number; levels: CareerLevel[] }>;
    for (const id of TRACK_IDS) {
      const qs = QUESTION_BANK.filter((q) => q.track === id);
      const levels = Array.from(new Set(qs.map((q) => q.level))).sort((a, b) => LEVEL_META[a].rank - LEVEL_META[b].rank);
      out[id] = { count: qs.length, levels };
    }
    return out;
  }, []);

  return (
    <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {TRACK_IDS.map((id) => {
        const m = TRACK_META[id];
        const Icon = m.icon;
        const s = stats[id];
        return (
          <li key={id}>
            <Link
              href={`/questions?track=${id}`}
              className="surface-card flex h-full flex-col gap-3 border-l-[4px] p-4 transition-colors duration-150 hover:bg-[var(--surface-subtle)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
              style={{ borderLeftColor: m.solid }}
            >
              <span className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-[var(--r-sm)]" style={{ background: m.soft }}>
                  <Icon strokeWidth={1.75} className="h-4 w-4" style={{ color: m.solid }} aria-hidden="true" />
                </span>
                <span className="text-[15px] font-semibold text-[var(--text)]">{m.label[lang]}</span>
              </span>
              <span className="font-mono text-[22px] font-semibold" style={{ color: m.ink }}>
                {t("land.tracks.count", { n: s.count })}
              </span>
              <span className="flex flex-wrap items-center gap-1.5 text-[12px] text-[var(--muted)]">
                {t("land.tracks.levels")}
                {s.levels.map((l) => (
                  <LevelBadge key={l} level={l} lang={lang} />
                ))}
              </span>
              <span className="mt-auto flex items-center gap-1 text-[13px] font-medium" style={{ color: m.ink }}>
                {t("land.tracks.open")}
                <ArrowRight strokeWidth={1.75} className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function RubricBlock() {
  const { t } = useI18n();
  return (
    <div className="mt-8 grid gap-6 lg:grid-cols-2">
      <div className="surface-card divide-y divide-[var(--border)]">
        <div className="flex items-center justify-between px-4 py-2.5">
          <span className="text-[13px] font-medium">{t("land.rubric.scale")}</span>
          <SampleTag />
        </div>
        {SAMPLE_CRITERIA.map((c) => (
          <div key={c.key} className="px-4 py-3">
            <div className="flex items-center justify-between text-[14px]">
              <span className="font-medium">{t(`land.rubric.${c.key}` as MessageKey)}</span>
              <span className="font-mono">{c.score}/4</span>
            </div>
            <div className="mt-2 flex gap-1" aria-hidden="true">
              {[1, 2, 3, 4].map((n) => (
                <span key={n} className={`h-1.5 flex-1 rounded-[2px] ${n <= c.score ? "bg-[var(--accent)]" : "bg-[var(--surface-hover)]"}`} />
              ))}
            </div>
            <p className="mt-2 text-[12px] text-[var(--muted)]">
              {t("land.rubric.evidence")}:{" "}
              {c.quote ? (
                <span className="font-mono text-[var(--text-secondary)]">&ldquo;{c.quote}&rdquo;</span>
              ) : (
                <span>{t("land.rubric.unverified")}</span>
              )}
            </p>
          </div>
        ))}
      </div>
      <div className="flex flex-col justify-center gap-4">
        <p className="text-[15px] leading-relaxed text-[var(--text-secondary)]">{t("land.rubric.desc")}</p>
        <Button asChild variant="outline" className="self-start">
          <Link href="/cv-analyzer">
            {t("land.rubric.link")}
            <ArrowRight strokeWidth={1.75} className="h-4 w-4" aria-hidden="true" />
          </Link>
        </Button>
      </div>
    </div>
  );
}

export function LandingView() {
  const { t } = useI18n();
  const steps = [
    { icon: Upload, title: t("land.step1.title"), desc: t("land.step1.desc"), color: "var(--track-software)" },
    { icon: Mic, title: t("land.step2.title"), desc: t("land.step2.desc"), color: "var(--track-ai)" },
    { icon: FileSearch, title: t("land.step3.title"), desc: t("land.step3.desc"), color: "var(--track-data)" },
  ];

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      <TopBar />
      <main>
        <section className="mx-auto grid max-w-[1120px] items-center gap-10 px-4 py-12 sm:px-6 lg:grid-cols-2 lg:py-16">
          <div>
            <h1 className="text-[32px] font-bold leading-[1.15] tracking-tight sm:text-[40px]">{t("land.hero.title")}</h1>
            <p className="mt-4 max-w-xl text-[16px] leading-relaxed text-[var(--text-secondary)]">{t("land.hero.sub")}</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Button asChild size="lg">
                <Link href="/interview">
                  <Mic strokeWidth={1.75} className="h-4 w-4" aria-hidden="true" />
                  {t("land.hero.cta1")}
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link href="/cv-analyzer">
                  <FileSearch strokeWidth={1.75} className="h-4 w-4" aria-hidden="true" />
                  {t("land.hero.cta2")}
                </Link>
              </Button>
            </div>
          </div>
          <ReportPreview />
        </section>

        <section className="border-t border-[var(--border)] bg-[var(--surface)]">
          <div className="mx-auto max-w-[1120px] px-4 py-12 sm:px-6">
            <h2 className="text-[24px] font-bold tracking-tight">{t("land.tracks.title")}</h2>
            <p className="mt-1 max-w-2xl text-[14px] text-[var(--text-secondary)]">{t("land.tracks.desc")}</p>
            <TrackGrid />
          </div>
        </section>

        <section className="border-t border-[var(--border)]">
          <div className="mx-auto max-w-[1120px] px-4 py-12 sm:px-6">
            <h2 className="text-[24px] font-bold tracking-tight">{t("land.rubric.title")}</h2>
            <RubricBlock />
          </div>
        </section>

        <section className="border-t border-[var(--border)] bg-[var(--surface)]">
          <div className="mx-auto max-w-[1120px] px-4 py-12 sm:px-6">
            <h2 className="text-[24px] font-bold tracking-tight">{t("land.steps.title")}</h2>
            <ol className="mt-8 grid gap-4 md:grid-cols-3">
              {steps.map((s, i) => {
                const Icon = s.icon;
                return (
                  <li key={s.title} className="surface-card border-t-[3px] p-4" style={{ borderTopColor: s.color }}>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[13px] text-[var(--muted)]">0{i + 1}</span>
                      <Icon strokeWidth={1.75} className="h-4 w-4 text-[var(--muted)]" aria-hidden="true" />
                    </div>
                    <h3 className="mt-2 text-[16px] font-semibold">{s.title}</h3>
                    <p className="mt-1 text-[14px] text-[var(--text-secondary)]">{s.desc}</p>
                  </li>
                );
              })}
            </ol>
          </div>
        </section>
      </main>

      <footer className="border-t border-[var(--border)]">
        <div className="mx-auto flex max-w-[1120px] flex-wrap items-center justify-between gap-3 px-4 py-6 text-[13px] text-[var(--muted)] sm:px-6">
          <span className="flex items-center gap-2">
            <BrandMark className="h-4 w-4" />
            IntervAI
          </span>
          <span>{t("land.footer.note")}</span>
        </div>
      </footer>
    </div>
  );
}
