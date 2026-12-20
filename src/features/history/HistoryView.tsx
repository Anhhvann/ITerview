"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowDown, ArrowUp, GitCompare, History as HistoryIcon, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { EmptyState } from "@/components/common/empty-state";
import { PageHeader } from "@/components/common/page-header";
import { SkeletonList } from "@/components/common/skeleton-card";
import { LEVEL_META, TRACK_IDS, TRACK_META } from "@/components/track/track-meta";
import { INTERVIEW_RUBRIC_LABELS } from "@/config/rubrics";
import { useI18n } from "@/core/i18n";
import { useAppStore } from "@/core/store/app-store";
import { scoreTone } from "@/features/interview/InterviewReportLoader";
import type { InterviewReport, ITTrackId } from "@/types";

const COPY = {
  vi: {
    title: "Lịch sử phỏng vấn",
    desc: "Các buổi đã làm trên máy này.",
    emptyT: "Chưa có buổi phỏng vấn nào",
    emptyD: "Làm một buổi để xem điểm và theo dõi tiến bộ ở đây.",
    start: "Phỏng vấn thử",
    all: "Tất cả hướng",
    date: "Ngày",
    track: "Hướng",
    score: "Điểm",
    level: "Mức",
    answers: "Câu trả lời",
    open: "Xem",
    del: "Xóa",
    delAll: "Xóa tất cả",
    delTitle: "Xóa báo cáo?",
    delDesc: "Không khôi phục được.",
    delAllDesc: "Toàn bộ báo cáo phỏng vấn trên máy này sẽ bị xóa và không khôi phục được.",
    cancel: "Hủy",
    compare: "So sánh 2 buổi",
    pick: "Chọn đúng 2 buổi để so sánh",
    cmpTitle: "So sánh hai buổi",
    older: "Cũ",
    newer: "Mới",
    total: "Tổng",
    close: "Đóng",
    select: "Chọn",
  },
  en: {
    title: "Interview history",
    desc: "Sessions done on this device.",
    emptyT: "No interviews yet",
    emptyD: "Do one session to see scores and track progress here.",
    start: "Start a mock interview",
    all: "All tracks",
    date: "Date",
    track: "Track",
    score: "Score",
    level: "Level",
    answers: "Answers",
    open: "View",
    del: "Delete",
    delAll: "Delete all",
    delTitle: "Delete report?",
    delDesc: "This cannot be undone.",
    delAllDesc: "Every interview report on this device will be deleted. This cannot be undone.",
    cancel: "Cancel",
    compare: "Compare 2 sessions",
    pick: "Select exactly 2 sessions to compare",
    cmpTitle: "Compare two sessions",
    older: "Older",
    newer: "Newer",
    total: "Total",
    close: "Close",
    select: "Select",
  },
} as const;

type SortKey = "date" | "score";
const reportScore = (r: InterviewReport) => r.competencyResults?.noScore ? null : r.totalScore;
const rubricScore = (r: InterviewReport, key: keyof InterviewReport["rubricScores"]) =>
  !r.competencyResults || r.competencyResults.availableCriteria.includes(key) ? r.rubricScores[key] : null;

export function HistoryView() {
  const { lang } = useI18n();
  const c = COPY[lang === "en" ? "en" : "vi"];
  const { interviewReports, hydrated, deleteInterviewReport, clearInterviewReports } = useAppStore();
  const [track, setTrack] = useState<ITTrackId | "all">("all");
  const [sort, setSort] = useState<{ key: SortKey; dir: "asc" | "desc" }>({ key: "date", dir: "desc" });
  const [picked, setPicked] = useState<string[]>([]);
  const [toDelete, setToDelete] = useState<string | "all" | null>(null);
  const [comparing, setComparing] = useState(false);

  const rows = useMemo(() => {
    const list = interviewReports.filter((r) => track === "all" || r.config.track === track);
    const sign = sort.dir === "asc" ? 1 : -1;
    return [...list].sort((a, b) =>
      sort.key === "score" ? sign * ((reportScore(a) ?? -1) - (reportScore(b) ?? -1)) : sign * (new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
    );
  }, [interviewReports, track, sort]);

  if (!hydrated) return <SkeletonList rows={5} />;

  const toggleSort = (key: SortKey) => setSort((s) => (s.key === key ? { key, dir: s.dir === "asc" ? "desc" : "asc" } : { key, dir: "desc" }));
  const togglePick = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : p.length >= 2 ? [p[1], id] : [...p, id]));
  const SortIcon = sort.dir === "asc" ? ArrowUp : ArrowDown;
  const cmp = picked.map((id) => interviewReports.find((r) => r.sessionId === id)).filter(Boolean) as InterviewReport[];
  const [older, newer] = [...cmp].sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
  const sharedTopics = older && newer && older.config.track === newer.config.track && older.config.level === newer.config.level
    ? (older.competencyResults?.topics ?? []).filter((topic) => topic.score !== null).flatMap((topic) => {
      const matching = newer.competencyResults?.topics.find((row) => row.topic === topic.topic);
      return matching?.score != null ? [{ label: topic.topic, a: topic.score, b: matching.score }] : [];
    }) : [];

  return (
    <div>
      <PageHeader
        eyebrow={lang === "en" ? `History · ${interviewReports.length} sessions` : `Lịch sử · ${interviewReports.length} buổi phỏng vấn`}
        title={c.title}
        description={c.desc}
        actions={
          interviewReports.length > 0 ? (
            <Button variant="outline" size="sm" onClick={() => setToDelete("all")}>
              <Trash2 aria-hidden="true" /> {c.delAll}
            </Button>
          ) : undefined
        }
      />

      {interviewReports.length === 0 ? (
        <EmptyState
          icon={HistoryIcon}
          title={c.emptyT}
          description={c.emptyD}
          action={
            <Button asChild>
              <Link href="/interview">{c.start}</Link>
            </Button>
          }
        />
      ) : (
        <>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <select
              value={track}
              onChange={(e) => setTrack(e.target.value as ITTrackId | "all")}
              aria-label={c.track}
              className="h-9 rounded-[var(--r-sm)] border border-[var(--border-strong)] bg-[var(--surface)] px-3 text-[13px]"
            >
              <option value="all">{c.all}</option>
              {TRACK_IDS.map((id) => (
                <option key={id} value={id}>
                  {TRACK_META[id].label[lang]}
                </option>
              ))}
            </select>
            <div className="flex items-center gap-3">
              <span className="text-[12px] text-[var(--muted)]">{picked.length === 2 ? "" : c.pick}</span>
              <Button size="sm" variant="outline" disabled={picked.length !== 2} onClick={() => setComparing(true)}>
                <GitCompare aria-hidden="true" /> {c.compare}
              </Button>
            </div>
          </div>

          <div className="overflow-x-auto rounded-[var(--r-lg)] border border-[var(--border)] bg-[var(--surface)]">
            <table className="w-full min-w-[640px] text-left text-[14px]">
              <thead className="border-b border-[var(--border)] text-[12px] uppercase text-[var(--muted)]">
                <tr>
                  <th className="w-10 px-3 py-3"><span className="sr-only">{c.select}</span></th>
                  <th className="px-3 py-3">
                    <button className="inline-flex items-center gap-1 uppercase" onClick={() => toggleSort("date")}>
                      {c.date} {sort.key === "date" && <SortIcon className="h-3 w-3" aria-hidden="true" />}
                    </button>
                  </th>
                  <th className="px-3 py-3">{c.track}</th>
                  <th className="px-3 py-3">{c.answers}</th>
                  <th className="px-3 py-3">
                    <button className="inline-flex items-center gap-1 uppercase" onClick={() => toggleSort("score")}>
                      {c.score} {sort.key === "score" && <SortIcon className="h-3 w-3" aria-hidden="true" />}
                    </button>
                  </th>
                  <th className="px-3 py-3"><span className="sr-only">{c.open}</span></th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.sessionId} className="border-b border-[var(--border)] last:border-0 hover:bg-[var(--surface-subtle)]">
                    <td className="px-3 py-3">
                      <input type="checkbox" aria-label={c.select} checked={picked.includes(r.sessionId)} onChange={() => togglePick(r.sessionId)} className="h-4 w-4 accent-[var(--accent)]" />
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap text-[var(--text-secondary)]">{new Date(r.createdAt).toLocaleDateString(lang === "en" ? "en-US" : "vi-VN")}</td>
                    <td className="px-3 py-3">
                      {TRACK_META[r.config.track].short[lang]} <span className="text-[var(--muted)]">· {LEVEL_META[r.config.level][lang]}</span>
                    </td>
                    <td className="px-3 py-3 font-mono">{r.questionEvaluations.length}</td>
                    <td className="px-3 py-3 font-mono font-semibold" style={{ color: reportScore(r) === null ? undefined : scoreTone(r.totalScore) }}>{reportScore(r) ?? "—"}</td>
                    <td className="px-3 py-3 text-right whitespace-nowrap">
                      <Button asChild size="sm" variant="ghost">
                        <Link href={`/interview/${r.sessionId}/report`}>{c.open}</Link>
                      </Button>
                      <Button size="icon-sm" variant="ghost" aria-label={c.del} onClick={() => setToDelete(r.sessionId)}>
                        <Trash2 aria-hidden="true" />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      <Dialog open={toDelete !== null} onOpenChange={(o) => !o && setToDelete(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{toDelete === "all" ? c.delAll : c.delTitle}</DialogTitle>
            <DialogDescription>{toDelete === "all" ? c.delAllDesc : c.delDesc}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setToDelete(null)}>{c.cancel}</Button>
            <Button
              variant="destructive"
              onClick={() => {
                if (toDelete === "all") clearInterviewReports();
                else if (toDelete) deleteInterviewReport(toDelete);
                setPicked([]);
                setToDelete(null);
              }}
            >
              {c.del}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={comparing && cmp.length === 2} onOpenChange={setComparing}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{c.cmpTitle}</DialogTitle>
            <DialogDescription>
              {c.older}: {older && new Date(older.createdAt).toLocaleDateString()} → {c.newer}: {newer && new Date(newer.createdAt).toLocaleDateString()}
            </DialogDescription>
          </DialogHeader>
          {older && newer && (
            <ul className="space-y-2 text-[14px]">
              {[{ label: c.total, a: reportScore(older), b: reportScore(newer) }, ...INTERVIEW_RUBRIC_LABELS.map((r) => ({ label: r.label, a: rubricScore(older, r.key), b: rubricScore(newer, r.key) })), ...sharedTopics].map((row) => {
                const d = row.a === null || row.b === null ? null : row.b - row.a;
                return (
                  <li key={row.label} className="grid grid-cols-[1fr_auto_auto_auto] items-center gap-3">
                    <span>{row.label}</span>
                    <span className="font-mono text-[var(--muted)]">{row.a ?? "—"}</span>
                    <span className="font-mono font-semibold">{row.b ?? "—"}</span>
                    <span className="w-10 text-right font-mono" style={{ color: d != null && d > 0 ? "var(--success)" : d != null && d < 0 ? "var(--danger)" : "var(--muted)" }}>
                      {d == null ? "—" : d > 0 ? `+${d}` : d}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
          <DialogFooter>
            <Button onClick={() => setComparing(false)}>{c.close}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
