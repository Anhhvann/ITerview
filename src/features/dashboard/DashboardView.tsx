"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, BookOpenCheck, CheckCircle2, FileSearch, Mic, Sparkles, Target, Trophy } from "lucide-react";
import { CartesianGrid, Line, LineChart, XAxis, YAxis } from "recharts";
import { createColumnHelper, flexRender, getCoreRowModel, useReactTable } from "@tanstack/react-table";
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
import { selectStudyCv, studyContextFromCv } from "@/core/cv/study-context";
import type { InterviewReport, ITTrackId } from "@/types";
import { nextActions, practicedCount, recentAverage, recentDelta, type NextAction } from "./insights";
import { OccupationSkills } from "./OccupationSkills";
import { JourneyCard } from "./JourneyCard";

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
  const studyCv = selectStudyCv(cvHistory, profile.targetTrack, profile.targetLevel);
  const study = studyContextFromCv(studyCv, profile.targetLevel);
  const vi = lang === "vi";
  const filtered = useMemo(
    () => interviewReports.filter((r) => !r.competencyResults?.noScore && (filter === "all" || r.config.track === filter)),
    [interviewReports, filter]
  );

  // Compare scores from the same role, level and assessment method.
  const comparable = interviewReports.filter((r) =>
    r.config.track === profile.targetTrack && r.config.level === profile.targetLevel &&
    r.competencyResults && !r.competencyResults.noScore && !r.competencyResults.assistedOnly &&
    (r.competencyResults.coverage?.assessed ?? 0) >= 2
  );
  const avg5 = recentAverage(comparable);
  const delta = comparable.slice(0, 10).every((r) => !r.competencyResults?.provisional)
    ? recentDelta(comparable)
    : null;
  const actions = useMemo(
    () => nextActions({ reports: interviewReports, latestCv: studyCv, targetTrack: profile.targetTrack, targetLevel: profile.targetLevel }),
    [interviewReports, studyCv, profile.targetTrack, profile.targetLevel]
  );

  const trendData = useMemo(
    () =>
      [...filtered].reverse().map((r) => ({
        date: formatDate(r.createdAt, lang),
        score: r.totalScore,
      })),
    [filtered, lang]
  );

  const latest = filtered[0];
  const coverage = latest?.competencyResults?.coverage;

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
    <div className="space-y-4">
      {hydrated && <JourneyCard vi={vi} />}
      {hydrated && (
        profile.onboarding ? (
          <section className="surface-card border-[var(--accent-border)] bg-gradient-to-br from-[var(--accent-soft)]/70 via-[var(--surface)] to-[var(--surface)] p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="min-w-0 max-w-3xl space-y-2">
                <div className="flex flex-wrap items-center gap-2 text-[12px] font-semibold text-[var(--accent)]">
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {vi ? `Kế hoạch ôn của ${profile.name}` : `${profile.name}'s study plan`}
                  </span>
                  <span className="rounded-full bg-[var(--surface)] px-2.5 py-0.5 text-[11px] text-[var(--text-secondary)] border border-[var(--border)]">
                    {profile.onboarding.timelineWeeks} {vi ? "tuần" : "wks"} · {profile.onboarding.dailyMinutes} {vi ? "phút/ngày" : "min/day"}
                  </span>
                </div>
                {profile.onboarding.aiPlanSummary && (
                  <p className="text-[14px] leading-relaxed text-[var(--text)]">
                    {profile.onboarding.aiPlanSummary}
                  </p>
                )}
              </div>
              <Button asChild variant="outline" size="sm" className="rounded-full shrink-0">
                <Link href="/onboarding">{vi ? "Làm lại khảo sát" : "Retake survey"}</Link>
              </Button>
            </div>

            {profile.onboarding.aiWeeklyFocus && profile.onboarding.aiWeeklyFocus.length > 0 && (
              <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
                {profile.onboarding.aiWeeklyFocus.slice(0, 4).map((item, idx) => (
                  <div
                    key={idx}
                    className="flex items-start gap-2.5 rounded-[12px] border border-[var(--border)] bg-[var(--surface)]/90 px-3.5 py-2.5 text-[12.5px] leading-snug text-[var(--text-secondary)]"
                  >
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#10b981]" aria-hidden="true" />
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            )}
          </section>
        ) : (
          <section className="surface-card flex flex-wrap items-center justify-between gap-4 border-[var(--accent-border)] bg-[var(--accent-soft)]/55 px-5 py-4">
            <div className="min-w-0 max-w-2xl">
              <p className="flex items-center gap-2 text-[14px] font-bold text-[var(--text)]">
                <Sparkles className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
                {vi
                  ? "Cho biết bạn đang chuẩn bị cho vị trí nào"
                  : "Tell us which role you are preparing for"}
              </p>
              <p className="mt-0.5 text-[12.5px] text-[var(--text-secondary)]">
                {vi
                  ? "Bốn câu hỏi ngắn về thời gian còn lại, mục tiêu và phần bạn thấy yếu. Từ đó có kế hoạch ôn theo tuần và bộ câu hỏi đầu tiên."
                  : "Four short questions about your timeline, goal and weak spots. You get a weekly plan and a first set of questions."}
              </p>
            </div>
            <Button asChild size="sm" className="rounded-full bg-[var(--accent)] text-white hover:bg-[var(--accent-hover)]">
              <Link href="/onboarding">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                {vi ? "Bắt đầu khảo sát AI" : "Start AI Survey"}
              </Link>
            </Button>
          </section>
        )
      )}

      <section className="hero-card grid lg:grid-cols-[minmax(0,1fr)_minmax(0,0.85fr)]">
        <div className="min-w-0 p-6 sm:p-8">
          <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[var(--muted)]">
            <Target strokeWidth={1.75} className="h-3.5 w-3.5" aria-hidden="true" />
            {TRACK_META[profile.targetTrack].label[lang]} · {LEVEL_META[profile.targetLevel][lang]}
          </span>
          <h1 className="mt-3 text-[28px] font-semibold leading-tight sm:text-[34px]">
            {vi ? "Tiến độ phỏng vấn" : "Interview progress"}
          </h1>
          <p className="mt-1.5 text-[14px] text-[var(--text-secondary)]">
            {vi ? "Xem kết quả và chọn nội dung ôn cho buổi tiếp theo." : "Review your results and choose what to study for your next interview."}
          </p>
          <div className="mt-5 flex flex-wrap gap-2">
            <Button asChild size="lg">
              <Link href="/interview">
                <Mic strokeWidth={1.75} className="h-4 w-4" aria-hidden="true" />
                {t("dash.cta.interview")}
              </Link>
            </Button>
            <Button asChild variant="outline" size="lg">
              <Link href="/cv-analyzer">
                <FileSearch strokeWidth={1.75} className="h-4 w-4" aria-hidden="true" />
                {t("dash.cta.cv")}
              </Link>
            </Button>
          </div>
        </div>
        <aside className="flex min-w-0 flex-col justify-center gap-3 border-t border-[var(--border)] bg-[var(--surface-subtle)] p-6 sm:p-8 lg:border-l lg:border-t-0">
          <h2 className="text-base font-semibold">{vi ? "Ôn tập theo CV" : "Study from your CV"}</h2>
          {hydrated && study && studyCv ? (
            <>
              <p className="break-words text-sm text-[var(--muted)]">{studyCv.fileName}</p>
              {study.gaps.length > 0 && <p className="text-sm text-[var(--text-secondary)]">{vi ? "Nên ôn tiếp" : "Review next"} · {study.gaps.slice(0, 4).join(", ")}</p>}
              <div className="flex flex-wrap gap-4 text-sm font-medium text-[var(--accent)]">
                <Link className="hover:underline" href={`/roadmaps/${profile.targetTrack}`}>{vi ? "Mở lộ trình" : "Open roadmap"}</Link>
                <Link className="hover:underline" href={`/questions?track=${profile.targetTrack}`}>{vi ? "Mở ngân hàng câu hỏi" : "Open question bank"}</Link>
              </div>
            </>
          ) : hydrated && (
            <p className="max-w-sm text-sm leading-relaxed text-[var(--text-secondary)]">
              {vi ? "Chấm CV theo hướng mục tiêu để tạo câu hỏi từ kỹ năng, dự án và chọn nội dung cần ôn." : "Analyze a CV for your target track to generate questions from your skills and projects and identify what to review."}
            </p>
          )}
        </aside>
      </section>
    </div>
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
        <section className="surface-card p-5" aria-labelledby="dashboard-empty-title">
          <h2 id="dashboard-empty-title" className="font-semibold">{t("dash.empty.title")}</h2>
          <p className="mt-1 text-sm text-[var(--muted)]">
            {vi ? "Hoàn thành buổi đầu tiên để xem điểm theo từng năng lực và theo dõi tiến bộ." : "Complete your first session to see scores by skill and track your progress."}
          </p>
        </section>
        <OccupationSkills key={profile.targetTrack} track={profile.targetTrack} lang={lang} />
      </div>
    );
  }

  const chartConfig: ChartConfig = { score: { label: t("dash.radar.score"), color: "var(--accent)" } };

  return (
    <div className="space-y-6">
      {header}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={Mic} label={t("dash.stat.sessions")} value={interviewReports.length} hint={t("dash.stat.sessionsHint")} />
        <StatCard
          icon={Trophy}
          color="var(--warm)"
          label={t("dash.stat.avg5")}
          value={avg5 ?? "—"}
          unit={avg5 !== null ? "/100" : undefined}
          delta={delta ?? undefined}
          hint={delta !== null ? t("dash.stat.avg5Hint") : t("dash.stat.comparable", { count: Math.min(5, comparable.length) })}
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

      <div className="grid gap-5 lg:grid-cols-12">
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
              <LineChart data={trendData} margin={{ left: 0, right: 12, top: 8 }}>
                <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="3 4" />
                <XAxis dataKey="date" tickLine={false} axisLine={false} tickMargin={8} />
                <YAxis domain={[0, 100]} tickLine={false} axisLine={false} width={32} />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Line dataKey="score" stroke="var(--color-score)" strokeWidth={2} dot={{ r: 3, fill: "var(--surface)", stroke: "var(--color-score)", strokeWidth: 2 }} isAnimationActive={false} />
              </LineChart>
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
          {latest ? (
            <div className="space-y-4">
              <dl className="space-y-3">
                {AXES.map((axis) => {
                  const available = !latest.competencyResults || latest.competencyResults.availableCriteria.includes(axis);
                  const score = Math.round(latest.rubricScores[axis]);
                  return (
                    <div key={axis}>
                      <div className="mb-1 flex justify-between gap-2 text-xs">
                        <dt>{t(`dash.axis.${axis}`)}</dt>
                        <dd className="tabular-nums text-[var(--muted)]">{available ? `${score}/100` : t("dash.unassessed")}</dd>
                      </div>
                      <div aria-hidden="true" className="h-1 rounded bg-[var(--surface-subtle)]">
                        {available && <div className="h-full rounded bg-[var(--accent)]" style={{ width: `${score}%` }} />}
                      </div>
                    </div>
                  );
                })}
              </dl>
              {coverage && <p className="text-xs text-[var(--muted)]">{t("dash.coverage", coverage)}</p>}
              <Link className="inline-flex text-xs font-medium text-[var(--accent)] hover:underline" href={reportHref(latest.sessionId)}>
                {t("dash.table.view")}
              </Link>
            </div>
          ) : (
            <p className="flex h-60 items-center justify-center text-[14px] text-[var(--muted)]">{t("dash.trend.empty")}</p>
          )}
        </section>
      </div>

      <NextSteps actions={actions} />
      <OccupationSkills key={profile.targetTrack} track={profile.targetTrack} lang={lang} />

      <section aria-labelledby="table-title">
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
      <ul className="grid gap-3 md:grid-cols-3">
        {actions.map((a) => {
          const c = copy(a);
          return (
            <li key={a.id} className="surface-card card-lift flex flex-col justify-between gap-3 p-4">
              <div>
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
