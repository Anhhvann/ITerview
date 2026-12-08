"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertTriangle, ArrowRight, Copy, FileSearch, Mic, Printer, RefreshCw, ShieldAlert, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { EmptyState } from "@/components/common/empty-state";
import { PageHeader } from "@/components/common/page-header";
import { LevelBadge, TrackBadge } from "@/components/common/track-badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ProgressBar, ScoreRing } from "@/components/ui/primitives";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useI18n } from "@/core/i18n";
import type { MessageKey } from "@/core/i18n/messages";
import { useAppStore } from "@/core/store/app-store";
import type { CVAnalysis } from "@/types";
import { useCvAnalyze } from "./hooks/use-cv-analyze";
import { compareAnalyses, countPlaceholders, fillPlaceholders, priorityFixes, scoreBand, scoreTo4, toMarkdown } from "./lib/cv-utils";
import { EvidenceTab, KeywordsTab, OverviewTab, RewriteTab, critLabel, type FilledValues } from "./report-tabs";

const tone = (score100: number): "success" | "accent" | "warning" | "danger" =>
  score100 >= 75 ? "success" : score100 >= 55 ? "accent" : score100 >= 35 ? "warning" : "danger";

function ReportSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true">
      <Skeleton className="h-14 w-2/3" />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <Skeleton className="h-96 lg:col-span-4" />
        <Skeleton className="h-96 lg:col-span-8" />
      </div>
    </div>
  );
}

function CompareCard({ current, all }: { current: CVAnalysis; all: CVAnalysis[] }) {
  const { t, lang } = useI18n();
  const same = useMemo(() => all.filter((c) => c.fileName === current.fileName), [all, current.fileName]);
  const currentIdx = same.findIndex((c) => c.id === current.id);
  const [newerId, setNewerId] = useState(current.id);
  const [olderId, setOlderId] = useState(same[currentIdx + 1]?.id ?? same.find((c) => c.id !== current.id)?.id ?? "");

  if (same.length < 2) {
    return <p className="text-[13px] text-[var(--muted)]">{t("cv.compare.none")}</p>;
  }
  const older = same.find((c) => c.id === olderId);
  const newer = same.find((c) => c.id === newerId);
  const date = (c: CVAnalysis) => new Date(c.uploadedAt).toLocaleString(lang === "vi" ? "vi-VN" : "en-GB");
  const cmp = older && newer ? compareAnalyses(older, newer) : null;
  const sign = (n: number) => (n > 0 ? `+${n}` : String(n));
  const deltaClass = (n: number) => (n > 0 ? "text-[var(--success)]" : n < 0 ? "text-[var(--danger)]" : "text-[var(--muted)]");

  const picker = (label: string, value: string, set: (v: string) => void) => (
    <div>
      <span className="mb-1 block text-[12px] text-[var(--muted)]">{label}</span>
      <Select value={value} onValueChange={set}>
        <SelectTrigger size="sm" aria-label={`${t("cv.compare.pick")}: ${label}`} className="w-full border-[var(--border-strong)] bg-[var(--surface)]">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {same.map((c) => (
            <SelectItem key={c.id} value={c.id}>
              {date(c)} · {c.atsScore}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );

  return (
    <div className="space-y-3">
      <p className="text-[12px] text-[var(--muted)]">{t("cv.compare.desc")}</p>
      <div className="grid gap-3 sm:grid-cols-2">
        {picker(t("cv.compare.older"), olderId, setOlderId)}
        {picker(t("cv.compare.newer"), newerId, setNewerId)}
      </div>
      {cmp && (
        <table className="w-full text-[13px]">
          <thead>
            <tr className="text-left text-[12px] text-[var(--muted)]">
              <th className="py-1 font-medium">{t("cv.criteria")}</th>
              <th className="py-1 text-right font-medium">{t("cv.compare.older")}</th>
              <th className="py-1 text-right font-medium">{t("cv.compare.newer")}</th>
              <th className="py-1 text-right font-medium">Δ</th>
            </tr>
          </thead>
          <tbody className="font-mono">
            <tr className="border-t border-[var(--border)] font-semibold">
              <td className="py-1.5 font-sans">{t("cv.compare.total")}</td>
              <td className="text-right">{older!.atsScore}</td>
              <td className="text-right">{newer!.atsScore}</td>
              <td className={`text-right ${deltaClass(cmp.ats)}`}>{sign(cmp.ats)}</td>
            </tr>
            {cmp.criteria.map((c) => (
              <tr key={c.key} className="border-t border-[var(--border)]">
                <td className="py-1.5 font-sans">{critLabel(c.key, t, c.label)}</td>
                <td className="text-right">{scoreTo4(c.before)}</td>
                <td className="text-right">{scoreTo4(c.after)}</td>
                <td className={`text-right ${deltaClass(c.delta)}`}>{sign(Math.round((c.delta / 25) * 10) / 10)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

/** Print-only full report: window.print() shows this and hides the interactive UI. */
function PrintReport({ a, filled }: { a: CVAnalysis; filled: Record<number, string> }) {
  const { t } = useI18n();
  return (
    <div className="hidden print:block text-[12px] text-black">
      <h1 className="text-[20px] font-bold">
        {t("cv.md.title")}: {a.fileName}
      </h1>
      <p className="mt-1 font-mono">
        {t("cv.md.score")}: {a.atsScore}/100 · {new Date(a.uploadedAt).toLocaleDateString()}
      </p>
      {a.degradedReason && <p className="mt-2 border border-black p-2">{t("cv.md.degraded")}</p>}
      <p className="mt-3">{a.summary}</p>
      <h2 className="mt-4 text-[14px] font-bold">{t("cv.criteria")}</h2>
      <ul className="mt-1 space-y-1.5">
        {a.categoryScores.map((c) => {
          const ev = a.evidence?.[c.key];
          return (
            <li key={c.key}>
              <b>{critLabel(c.key, t, c.label)}</b> {scoreTo4(c.score)}/4 · {c.feedback}
              {ev?.verified && ev.quotes[0] && <div className="font-mono">&ldquo;{ev.quotes[0]}&rdquo;</div>}
              {a.evidence && !ev?.verified && <div className="italic">{t("cv.evidence.unverified")}</div>}
            </li>
          );
        })}
      </ul>
      <h2 className="mt-4 text-[14px] font-bold">{t("cv.md.fixes")}</h2>
      <ul className="list-inside list-disc">
        {priorityFixes(a.categoryScores).map((c) => (
          <li key={c.key}>{critLabel(c.key, t, c.label)}</li>
        ))}
      </ul>
      {a.rewriteSuggestions.length > 0 && <h2 className="mt-4 text-[14px] font-bold">{t("cv.md.rewrites")}</h2>}
      {a.rewriteSuggestions.map((r, i) => (
        <div key={i} className="mt-2">
          <div>
            {t("cv.rewrite.before")}: {r.original}
          </div>
          <div>
            {t("cv.rewrite.after")}: {filled[i] ?? r.improved}
          </div>
        </div>
      ))}
      {a.missingSkills.length > 0 && (
        <>
          <h2 className="mt-4 text-[14px] font-bold">{t("cv.md.keywords")}</h2>
          <p>{a.missingSkills.join(", ")}</p>
        </>
      )}
    </div>
  );
}

export function CVReportView({ id }: { id: string }) {
  const { t, lang } = useI18n();
  const router = useRouter();
  const { cvHistory, hydrated, deleteCVAnalysis, addCVAnalysis } = useAppStore();
  const retry = useCvAnalyze();
  const [values, setValues] = useState<FilledValues>({});
  const [confirmOpen, setConfirmOpen] = useState(false);

  const a = cvHistory.find((c) => c.id === id);

  const filledTexts = useMemo(() => {
    const out: Record<number, string> = {};
    if (!a) return out;
    a.rewriteSuggestions.forEach((r, i) => {
      out[i] = fillPlaceholders(r.improved, values[i] ?? []);
    });
    return out;
  }, [a, values]);

  if (!hydrated) return <ReportSkeleton />;

  if (!a) {
    return (
      <EmptyState
        icon={FileSearch}
        title={t("cv.report.notFound.title")}
        description={t("cv.report.notFound.desc")}
        action={
          <Button asChild>
            <Link href="/cv-analyzer">{t("cv.report.back")}</Link>
          </Button>
        }
      />
    );
  }

  const doRetry = async () => {
    const res = await retry.run({ cvText: a.rawText, jdText: a.jdText, track: a.targetTrack, level: a.targetLevel, fileName: a.fileName });
    if (res) {
      addCVAnalysis(res);
      retry.finish();
      router.replace(`/cv-analyzer/${res.id}`);
    }
  };

  const copyMarkdown = async () => {
    const md = toMarkdown(a, filledTexts, {
      title: t("cv.md.title"),
      score: t("cv.md.score"),
      strengths: t("cv.md.strengths"),
      fixes: t("cv.md.fixes"),
      rewrites: t("cv.md.rewrites"),
      before: t("cv.rewrite.before"),
      after: t("cv.rewrite.after"),
      evidence: t("cv.tab.evidence"),
      unverified: t("cv.evidence.unverified"),
      keywordsMissing: t("cv.md.keywords"),
      degraded: t("cv.md.degraded"),
    });
    try {
      await navigator.clipboard.writeText(md);
      toast.success(t("cv.export.copied"));
    } catch {
      toast.error(t("cv.export.md"));
    }
  };

  const unfilledTotal = a.rewriteSuggestions.reduce((s, _r, i) => s + countPlaceholders(filledTexts[i] ?? ""), 0);

  return (
    <>
      <div className="space-y-5 print:hidden">
        <PageHeader
          title={a.fileName}
          description={`${t("cv.report.title")} · ${new Date(a.uploadedAt).toLocaleString(lang === "vi" ? "vi-VN" : "en-GB")}`}
          actions={
            <>
              <TrackBadge track={a.targetTrack} lang={lang} />
              <LevelBadge level={a.targetLevel} lang={lang} />
            </>
          }
        />

        {a.integrityFlags && a.integrityFlags.length > 0 && (
          <div role="alert" className="flex gap-3 rounded-[var(--r-md)] border border-[var(--danger-border)] bg-[var(--danger-bg)] p-4">
            <ShieldAlert strokeWidth={1.75} className="mt-0.5 h-5 w-5 shrink-0 text-[var(--danger)]" aria-hidden="true" />
            <div>
              <p className="text-[14px] font-semibold">{t("cv.flag.title")}</p>
              <p className="text-[13px] text-[var(--text-secondary)]">{t("cv.flag.body")}</p>
              <ul className="mt-1 list-inside list-disc font-mono text-[12px] text-[var(--danger)]">
                {a.integrityFlags.map((f) => (
                  <li key={f}>{f}</li>
                ))}
              </ul>
            </div>
          </div>
        )}

        {a.degradedReason && (
          <div role="status" className="flex flex-wrap items-center gap-3 rounded-[var(--r-md)] border border-[var(--warning-border)] bg-[var(--warning-bg)] p-4">
            <AlertTriangle strokeWidth={1.75} className="h-5 w-5 shrink-0 text-[var(--warning)]" aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <p className="text-[14px] font-semibold">{t("cv.degraded.title")}</p>
              <p className="text-[13px] text-[var(--text-secondary)]">{t("cv.degraded.body")}</p>
              {retry.error && <p className="mt-1 text-[12px] text-[var(--danger)]">{retry.error.detail ?? t("cv.err.network")}</p>}
            </div>
            <Button variant="outline" size="sm" onClick={doRetry} disabled={retry.busy}>
              <RefreshCw strokeWidth={1.75} className={`h-3.5 w-3.5 ${retry.busy ? "animate-spin" : ""}`} aria-hidden="true" />
              {retry.busy ? t("cv.degraded.retrying") : t("cv.degraded.retry")}
            </Button>
          </div>
        )}

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <aside className="surface-card space-y-5 self-start p-5 lg:sticky lg:top-20 lg:col-span-4">
            <div className="flex flex-col items-center gap-1">
              <ScoreRing score={a.atsScore} size={128} strokeWidth={9} />
              <span className="text-[13px] text-[var(--muted)]">{t("cv.report.ats")}</span>
              {a.degradedReason && <span className="font-mono text-[11px] text-[var(--warning)]">{t("cv.evidence.unverified")}</span>}
            </div>

            <ul className="space-y-3" aria-label={t("cv.criteria")}>
              {a.categoryScores.map((c) => (
                <li key={c.key}>
                  <div className="mb-1 flex items-baseline justify-between text-[13px]">
                    <span>{critLabel(c.key, t, c.label)}</span>
                    <span className="font-mono">
                      {scoreTo4(c.score)}/4 <span className="font-sans text-[11px] text-[var(--muted)]">{t(`cv.band.${scoreBand(c.score)}` as MessageKey)}</span>
                    </span>
                  </div>
                  <ProgressBar value={c.score} tone={tone(c.score)} />
                </li>
              ))}
            </ul>

            <p className="text-[12px] text-[var(--muted)]">
              {t("cv.engine")}: <span className="font-mono">{a.engineUsed}</span>
            </p>

            <div className="flex flex-col gap-2">
              <Button asChild>
                <Link href={`/cv-analyzer?from=${a.id}`}>
                  <RefreshCw strokeWidth={1.75} className="h-4 w-4" aria-hidden="true" />
                  {t("cv.report.rescore")}
                </Link>
              </Button>
              <Button asChild variant="outline">
                <Link href={`/interview?cvId=${a.id}`}>
                  <Mic strokeWidth={1.75} className="h-4 w-4" aria-hidden="true" />
                  {t("land.nav.interview")}
                  <ArrowRight strokeWidth={1.75} className="h-4 w-4" aria-hidden="true" />
                </Link>
              </Button>
              <div className="grid grid-cols-2 gap-2">
                <Button variant="outline" size="sm" onClick={() => window.print()}>
                  <Printer strokeWidth={1.75} className="h-3.5 w-3.5" aria-hidden="true" />
                  {t("cv.export.pdf")}
                </Button>
                <Button variant="outline" size="sm" onClick={copyMarkdown}>
                  <Copy strokeWidth={1.75} className="h-3.5 w-3.5" aria-hidden="true" />
                  {t("cv.export.md")}
                </Button>
              </div>
              <Button variant="ghost" size="sm" className="text-[var(--danger)] hover:text-[var(--danger)]" onClick={() => setConfirmOpen(true)}>
                <Trash2 strokeWidth={1.75} className="h-3.5 w-3.5" aria-hidden="true" />
                {t("cv.report.delete")}
              </Button>
            </div>
          </aside>

          <div className="min-w-0 space-y-5 lg:col-span-8">
            <Tabs defaultValue="overview" className="surface-card gap-4 p-5">
              <TabsList className="w-full justify-start overflow-x-auto">
                <TabsTrigger value="overview">{t("cv.tab.overview")}</TabsTrigger>
                <TabsTrigger value="evidence">{t("cv.tab.evidence")}</TabsTrigger>
                <TabsTrigger value="rewrite">
                  {t("cv.tab.rewrite")}
                  {a.rewriteSuggestions.length > 0 && <span className="ml-1.5 font-mono text-[11px] text-[var(--muted)]">{a.rewriteSuggestions.length}</span>}
                </TabsTrigger>
                <TabsTrigger value="keywords">{t("cv.tab.keywords")}</TabsTrigger>
              </TabsList>
              <TabsContent value="overview">
                <OverviewTab a={a} />
              </TabsContent>
              <TabsContent value="evidence">
                <EvidenceTab a={a} />
              </TabsContent>
              <TabsContent value="rewrite">
                <RewriteTab a={a} values={values} setValues={setValues} />
                {unfilledTotal > 0 && <p className="mt-3 font-mono text-[12px] text-[var(--muted)]">{t("cv.rewrite.unfilled", { n: unfilledTotal })}</p>}
              </TabsContent>
              <TabsContent value="keywords">
                <KeywordsTab a={a} />
              </TabsContent>
            </Tabs>

            <section className="surface-card p-5" aria-labelledby="cmp-title">
              <h2 id="cmp-title" className="mb-2 text-[15px] font-semibold">
                {t("cv.compare.title")}
              </h2>
              <CompareCard current={a} all={cvHistory} />
            </section>
          </div>
        </div>

        <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{t("cv.report.deleteTitle")}</DialogTitle>
              <DialogDescription>{t("cv.report.deleteDesc")}</DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="outline" onClick={() => setConfirmOpen(false)}>
                {t("cv.report.cancel")}
              </Button>
              <Button
                variant="destructive"
                onClick={() => {
                  deleteCVAnalysis(a.id);
                  router.push("/cv-analyzer");
                }}
              >
                {t("cv.report.deleteConfirm")}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <PrintReport a={a} filled={filledTexts} />
    </>
  );
}

