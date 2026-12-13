"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, BookOpenCheck, FileSearch, Flame, Mic, Target, Trophy } from "lucide-react";
import { Area, AreaChart, CartesianGrid, PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart, XAxis, YAxis } from "recharts";
import { createColumnHelper, flexRender, getCoreRowModel, useReactTable } from "@tanstack/react-table";
import { EmptyState } from "@/components/common/empty-state";
import { ScoreRing } from "@/components/common/score-ring";
import { SkeletonCard, SkeletonList } from "@/components/common/skeleton-card";
import { StatCard } from "@/components/common/stat-card";
import { LevelBadge, TrackBadge } from "@/components/common/track-badge";
import { LEVEL_META, TRACK_IDS, TRACK_META } from "@/components/track/track-meta";
import { Button } from "@/components/ui/button";
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useI18n } from "@/core/i18n";
import type { MessageKey } from "@/core/i18n/messages";
import { useAppStore } from "@/core/store/app-store";
import type { InterviewReport, ITTrackId } from "@/types";
import { lowestAxis, nextActions, practicedCount, recentAverage, recentDelta, type NextAction } from "./insights";

type Filter = ITTrackId | "all";

const AXES = ["technicalAccuracy", "knowledgeDepth", "problemSolving", "communication", "practicalApplication"] as const;

/** Where "view" goes. Updated to /interview/[id]/report once the report route exists. */
const reportHref = (sessionId: string) => `/interview/${sessionId}/report`;

const col = createColumnHelper<InterviewReport>();

function formatDate(iso: string, lang: "vi" | "en") {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "" : d.toLocaleDateString(lang === "vi" ? "vi-VN" : "en-GB");
}

export function DashboardView() {
  const { profile, cvHistory, interviewReports, quizAttempts, hydrated } = useAppStore();
  const { t, lang } = useI18n();
  const [filter, setFilter] = useState<Filter>("all");

  const latestCv = cvHistory[0];
  const filtered = useMemo(
    () => interviewReports.filter((r) => !r.competencyResults?.noScore && (filter === "all" || r.config.track === filter)),
    [interviewReports, filter]
  );

  const avg5 = recentAverage(interviewReports);
  const delta = recentDelta(interviewReports);
  const actions = useMemo(
    () => nextActions({ reports: interviewReports, latestCv, targetTrack: profile.targetTrack }),
    [interviewReports, latestCv, profile.targetTrack]
  );

  const trendData = useMemo(
    () =>
      [...filtered].reverse().map((r) => ({
        date: formatDate(r.createdAt, lang),
        score: r.totalScore,
      })),
    [filtered, lang]
  );

  const spark = useMemo(() => interviewReports.filter((r) => !r.competencyResults?.noScore).slice(0, 8).reverse().map((r) => r.totalScore), [interviewReports]);

  const radarData = useMemo(() => {
    const r = filtered[0];
    return r ? AXES.filter((k) => !r.competencyResults || r.competencyResults.availableCriteria.includes(k))
      .map((k) => ({ axis: t(`dash.axis.${k}` as MessageKey), score: Math.round(r.rubricScores[k]) })) : [];
  }, [filtered, t]);

  const columns = useMemo(
    () => [
      col.accessor("createdAt", { header: () => t("dash.table.date"), cell: (c) => formatDate(c.getValue(), lang) }),
      col.accessor((r) => r.config.track, {
        id: "track",
        header: () => t("dash.table.track"),
        cell: (c) => <TrackBadge track={c.getValue()} lang={lang} />,
      }),
      col.accessor((r) => r.config.level, {
        id: "level",
        header: () => t("dash.table.level"),
        cell: (c) => <LevelBadge level={c.getValue()} lang={lang} />,
      }),
      col.accessor("totalScore", {
        header: () => t("dash.table.score"),
        cell: (c) => c.row.original.competencyResults?.noScore ? "—" : <ScorePill score={Math.round(c.getValue())} />,
      }),
      col.accessor((r) => r.questionEvaluations?.length ?? 0, {
        id: "questions",
        header: () => t("dash.table.questions"),
        cell: (c) => <span className="font-mono">{c.getValue()}</span>,
      }),
      col.display({
        id: "view",
        header: () => <span className="sr-only">{t("dash.table.view")}</span>,
        cell: (c) => (
          <Button asChild variant="ghost" size="sm">
            <Link
              href={reportHref(c.row.original.sessionId)}
              aria-label={t("dash.table.viewLabel", { date: formatDate(c.row.original.createdAt, lang) })}
            >
              {t("dash.table.view")}
              <ArrowRight strokeWidth={1.75} className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </Button>
        ),
      }),
    ],
    [t, lang]
  );

  const table = useReactTable({
    data: interviewReports.slice(0, 5),
    columns,
    getCoreRowModel: getCoreRowModel(),
  });

  const header = (
    <section className="hero-card fade-up p-6 sm:p-8">
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-6">
        <div className="min-w-0 max-w-xl">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--accent-border)] bg-[var(--accent-soft)] px-2.5 py-1 text-[12px] font-medium text-[var(--accent)]">
            <Target strokeWidth={1.75} className="h-3.5 w-3.5" aria-hidden="true" />
            {TRACK_META[profile.targetTrack].label[lang]} · {LEVEL_META[profile.targetLevel][lang]}
          </span>
          <h1 className="mt-3 text-[28px] font-bold leading-tight tracking-tight sm:text-[34px]">
            <span className="text-gradient">{t("dash.title")}</span>
          </h1>
          <p className="mt-1.5 text-[14px] text-[var(--text-secondary)]">
            {t("dash.subtitle", {
              track: TRACK_META[profile.targetTrack].label[lang],
              level: LEVEL_META[profile.targetLevel][lang],
            })}
          </p>
          <div className="mt-5 flex flex-wrap gap-2">
            <Button asChild size="lg" className="shadow-md">
              <Link href="/interview">
                <Mic strokeWidth={1.75} className="h-4 w-4" aria-hidden="true" />
                {t("dash.cta.interview")}
              </Link>
            </Button>
            <Button asChild variant="outline" size="lg" className="bg-[var(--surface)]/70 backdrop-blur">
              <Link href="/cv-analyzer">
                <FileSearch strokeWidth={1.75} className="h-4 w-4" aria-hidden="true" />
                {t("dash.cta.cv")}
              </Link>
            </Button>
          </div>
        </div>
        {avg5 !== null && (
          <div className="flex flex-col items-center gap-1">
            <ScoreRing score={avg5} size={132} strokeWidth={10} />
            <p className="text-[12px] font-medium text-[var(--muted)]">{t("dash.stat.avg5")}</p>
          </div>
        )}
      </div>
    </section>
  );

  // ---- loading: store not yet read from localStorage ----
  if (!hydrated) {
    return (
      <div className="space-y-6" aria-busy="true" aria-label={t("common.loading")}>
        {header}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
        <div className="grid gap-5 lg:grid-cols-12">
          <Skeleton className="h-72 lg:col-span-7" />
          <Skeleton className="h-72 lg:col-span-5" />
        </div>
        <SkeletonList rows={5} />
      </div>
    );
  }

  // ---- empty: brand-new user ----
  if (interviewReports.length === 0) {
    return (
      <div className="space-y-6">
        {header}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard icon={Mic} label={t("dash.stat.sessions")} value={0} hint={t("dash.stat.sessionsHint")} />
          <StatCard icon={Trophy} color="var(--warm)" label={t("dash.stat.avg5")} value="—" hint={t("dash.stat.noData")} />
          <StatCard
            icon={FileSearch}
            color="var(--track-software)"
            label={t("dash.stat.cv")}
            value={latestCv ? latestCv.atsScore : "—"}
            unit={latestCv ? "/100" : undefined}
            hint={latestCv ? latestCv.fileName : t("dash.stat.cvNone")}
          />
          <StatCard icon={BookOpenCheck} color="var(--track-data)" label={t("dash.stat.practiced")} value={practicedCount([], quizAttempts)} hint={t("dash.stat.practicedHint")} />
        </div>
        <EmptyState
          icon={Mic}
          title={t("dash.empty.title")}
          description={t("dash.empty.desc")}
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <Button asChild>
                <Link href="/interview">{t("dash.empty.interview")}</Link>
              </Button>
              <Button asChild variant="outline">
                <Link href="/cv-analyzer">{t("dash.empty.cv")}</Link>
              </Button>
            </div>
          }
        />
        <NextSteps actions={actions} />
      </div>
    );
  }

  const trackColor = filter === "all" ? "var(--accent)" : TRACK_META[filter].solid;
  const chartConfig: ChartConfig = { score: { label: t("dash.radar.score"), color: trackColor } };

  return (
    <div className="space-y-6">
      {header}

      <div className="fade-up grid gap-4 sm:grid-cols-2 lg:grid-cols-4" style={{ "--i": 1 } as React.CSSProperties}>
        <StatCard icon={Flame} label={t("dash.stat.sessions")} value={interviewReports.length} hint={t("dash.stat.sessionsHint")} />
        <StatCard
          icon={Trophy}
          color="var(--warm)"
          spark={spark}
          label={t("dash.stat.avg5")}
          value={avg5 ?? "—"}
          unit={avg5 !== null ? "/100" : undefined}
          delta={delta ?? undefined}
          hint={delta !== null ? t("dash.stat.avg5Hint") : undefined}
        />
        <StatCard
          icon={FileSearch}
          color="var(--track-software)"
          label={t("dash.stat.cv")}
          value={latestCv ? latestCv.atsScore : "—"}
          unit={latestCv ? "/100" : undefined}
          hint={latestCv ? latestCv.fileName : t("dash.stat.cvNone")}
        />
        <StatCard
          icon={BookOpenCheck}
          color="var(--track-data)"
          label={t("dash.stat.practiced")}
          value={practicedCount(interviewReports, quizAttempts)}
          hint={t("dash.stat.practicedHint")}
        />
      </div>

      <div className="fade-up grid gap-5 lg:grid-cols-12" style={{ "--i": 2 } as React.CSSProperties}>
        <section className="surface-card p-5 lg:col-span-7" aria-labelledby="trend-title">
          <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 id="trend-title" className="text-[15px] font-semibold">
                {t("dash.trend.title")}
              </h2>
              <p className="text-[12px] text-[var(--muted)]">{t("dash.trend.desc")}</p>
            </div>
            <Select value={filter} onValueChange={(v) => setFilter(v as Filter)}>
              <SelectTrigger size="sm" aria-label={t("dash.filter.label")} className="w-[190px] border-[var(--border-strong)] bg-[var(--surface)]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("dash.filter.all")}</SelectItem>
                {TRACK_IDS.map((id) => (
                  <SelectItem key={id} value={id}>
                    {TRACK_META[id].label[lang]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {trendData.length > 0 ? (
            <ChartContainer config={chartConfig} className="h-60 w-full">
              <AreaChart data={trendData} margin={{ left: 0, right: 12, top: 8 }}>
                <defs>
                  <linearGradient id="trendFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--color-score)" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="var(--color-score)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="3 4" />
                <XAxis dataKey="date" tickLine={false} axisLine={false} tickMargin={8} />
                <YAxis domain={[0, 100]} tickLine={false} axisLine={false} width={32} />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Area dataKey="score" type="monotone" stroke="var(--color-score)" strokeWidth={2.5} fill="url(#trendFill)" dot={{ r: 3.5, fill: "var(--surface)", stroke: "var(--color-score)", strokeWidth: 2 }} activeDot={{ r: 5 }} />
              </AreaChart>
            </ChartContainer>
          ) : (
            <p className="flex h-60 items-center justify-center text-[14px] text-[var(--muted)]">{t("dash.trend.empty")}</p>
          )}
        </section>

        <section className="surface-card p-5 lg:col-span-5" aria-labelledby="radar-title">
          <h2 id="radar-title" className="text-[15px] font-semibold">
            {t("dash.radar.title")}
          </h2>
          <p className="mb-3 text-[12px] text-[var(--muted)]">{t("dash.radar.desc")}</p>
          {radarData.length > 0 ? (
            <ChartContainer config={chartConfig} className="mx-auto h-60 w-full">
              <RadarChart data={radarData} outerRadius="65%" margin={{ left: 36, right: 36, top: 8, bottom: 8 }}>
                <ChartTooltip content={<ChartTooltipContent />} />
                <PolarGrid stroke="var(--border-strong)" />
                <PolarAngleAxis dataKey="axis" tick={{ fontSize: 11 }} />
                <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
                <Radar dataKey="score" stroke="var(--color-score)" fill="var(--color-score)" fillOpacity={0.28} strokeWidth={2.5} />
              </RadarChart>
            </ChartContainer>
          ) : (
            <p className="flex h-60 items-center justify-center text-[14px] text-[var(--muted)]">{t("dash.trend.empty")}</p>
          )}
          {filtered[0] && (
            <p className="mt-2 text-[12px] text-[var(--muted)]">
              {t("dash.axis." + lowestAxis(filtered[0]).key as MessageKey)}: {Math.round(lowestAxis(filtered[0]).score)}/100
            </p>
          )}
        </section>
      </div>

      <NextSteps actions={actions} />

      <section aria-labelledby="table-title" className="fade-up" style={{ "--i": 4 } as React.CSSProperties}>
        <h2 id="table-title" className="mb-3 text-[15px] font-semibold">
          {t("dash.table.title")}
        </h2>
        <div className="surface-card overflow-x-auto">
          <Table>
            <TableHeader>
              {table.getHeaderGroups().map((hg) => (
                <TableRow key={hg.id}>
                  {hg.headers.map((h) => (
                    <TableHead key={h.id}>{flexRender(h.column.columnDef.header, h.getContext())}</TableHead>
                  ))}
                </TableRow>
              ))}
            </TableHeader>
            <TableBody>
              {table.getRowModel().rows.map((row) => (
                <TableRow key={row.id}>
                  {row.getVisibleCells().map((cell) => (
                    <TableCell key={cell.id}>{flexRender(cell.column.columnDef.cell, cell.getContext())}</TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </section>
    </div>
  );
}

function NextSteps({ actions }: { actions: NextAction[] }) {
  const { t } = useI18n();
  const { profile } = useAppStore();
  const { lang } = useI18n();

  const copy = (a: NextAction): { title: string; desc: string } => {
    switch (a.id) {
      case "noCv":
        return { title: t("dash.next.noCv.title"), desc: t("dash.next.noCv.desc") };
      case "noInterview":
        return { title: t("dash.next.noInterview.title"), desc: t("dash.next.noInterview.desc") };
      case "weakAxis":
        return {
          title: t("dash.next.weakAxis.title", { axis: t(`dash.axis.${a.axis}` as MessageKey) }),
          desc: t("dash.next.weakAxis.desc", a.vars),
        };
      case "trackGap": {
        const track = TRACK_META[profile.targetTrack].label[lang];
        return { title: t("dash.next.trackGap.title", { track }), desc: t("dash.next.trackGap.desc") };
      }
      case "missing":
        return { title: t("dash.next.missing.title"), desc: String(a.vars?.skills ?? "") };
      case "lowCv":
        return { title: t("dash.next.lowCv.title"), desc: t("dash.next.lowCv.desc", a.vars) };
      case "more":
        return { title: t("dash.next.more.title"), desc: t("dash.next.more.desc") };
    }
  };

  return (
    <section aria-labelledby="next-title">
      <h2 id="next-title" className="mb-3 text-[15px] font-semibold">
        {t("dash.next.title")}
      </h2>
      <ul className="fade-up grid gap-3 md:grid-cols-3" style={{ "--i": 3 } as React.CSSProperties}>
        {actions.map((a, idx) => {
          const c = copy(a);
          return (
            <li key={a.id} className="surface-card card-lift flex flex-col justify-between gap-3 p-4">
              <div>
                <span className="mb-2 grid h-6 w-6 place-items-center rounded-full bg-[var(--accent-soft)] font-mono text-[12px] font-semibold text-[var(--accent)]">{idx + 1}</span>
                <p className="text-[14px] font-semibold text-[var(--text)]">{c.title}</p>
                <p className="mt-1 text-[13px] text-[var(--text-secondary)]">{c.desc}</p>
              </div>
              <Button asChild variant="outline" size="sm" className="self-start">
                <Link href={a.href}>
                  {t("dash.next.go")}
                  <ArrowRight strokeWidth={1.75} className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </Button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function ScorePill({ score }: { score: number }) {
  const tone =
    score >= 80 ? "var(--success)" : score >= 65 ? "var(--accent)" : score >= 50 ? "var(--warning)" : "var(--danger)";
  return (
    <span className="flex items-center gap-2">
      <span className="h-1.5 w-16 overflow-hidden rounded-full bg-[var(--surface-subtle)]" aria-hidden="true">
        <span className="block h-full rounded-full" style={{ width: `${score}%`, background: tone }} />
      </span>
      <span
        className="rounded-full px-2 py-0.5 font-mono text-[12px] font-semibold"
        style={{ color: tone, background: `color-mix(in srgb, ${tone} 12%, transparent)` }}
      >
        {score}
      </span>
    </span>
  );
}
