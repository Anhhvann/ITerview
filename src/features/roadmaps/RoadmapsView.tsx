"use client";

import React, { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Lightbulb,
} from "lucide-react";
import { IT_TRACK_LIST } from "@/config/tracks";
import { useAppStore } from "@/core/store/app-store";
import { LEARNING_ROADMAPS } from "@/data/roadmaps";
import { ITTrackId } from "@/types";
import { Badge, Button, ProgressBar, SurfaceCard } from "@/components/ui/primitives";

export function RoadmapsView({ initialTrack: routeTrack }: { initialTrack?: ITTrackId }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { profile, toggleLessonComplete } = useAppStore();

  const initialTrack =
    routeTrack || (searchParams.get("track") as ITTrackId) || profile.targetTrack;
  const [activeTrack, setActiveTrack] = useState<ITTrackId>(
    LEARNING_ROADMAPS.some((r) => r.id === initialTrack)
      ? initialTrack
      : "software"
  );
  const [openLessonId, setOpenLessonId] = useState<string | null>(null);

  const roadmap =
    LEARNING_ROADMAPS.find((r) => r.id === activeTrack) || LEARNING_ROADMAPS[0];

  const allLessonIds = roadmap.modules.flatMap((m) =>
    m.lessons.map((l) => l.id)
  );
  const completedCount = allLessonIds.filter((id) =>
    profile.completedLessons.includes(id)
  ).length;
  const progressPct = Math.round(
    (completedCount / Math.max(allLessonIds.length, 1)) * 100
  );

  return (
    <div className="space-y-6">
      <div className="pb-4 border-b border-[var(--border)]">
        <h1 className="text-[24px] font-semibold text-[var(--text)] tracking-tight">
          Lộ trình kiến thức & ôn phỏng vấn IT
        </h1>
        <p className="text-[14px] text-[var(--muted)] mt-0.5">
          Hệ thống bài học theo chuyên ngành kèm khái niệm cốt lõi, mẹo trả lời và tình huống thực tế.
        </p>
      </div>

      {/* Track Tabs */}
      <div className="flex flex-wrap gap-2">
        {IT_TRACK_LIST.map((t) => (
          <button
            key={t.id}
            onClick={() => {
              setActiveTrack(t.id);
              setOpenLessonId(null);
              router.replace(`/roadmaps/${t.id}`);
            }}
            className={`rounded-[6px] px-3.5 py-1.5 text-[13px] font-medium border transition-colors duration-150 cursor-pointer ${
              activeTrack === t.id
                ? "bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--accent)]"
                : "bg-[var(--surface)] border-[var(--border)] text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)]"
            }`}
          >
            {t.shortName}
          </button>
        ))}
      </div>

      {/* Roadmap Summary */}
      <SurfaceCard className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <Badge variant="neutral">{roadmap.estimatedWeeks} tuần</Badge>
            <Badge variant="success">
              Hoàn thành {completedCount}/{allLessonIds.length} bài
            </Badge>
          </div>
          <h2 className="text-[18px] font-semibold text-[var(--text)]">
            {roadmap.title}
          </h2>
          <p className="text-[13px] text-[var(--muted)]">{roadmap.subtitle}</p>
        </div>
        <div className="w-full md:w-64 space-y-1.5">
          <div className="flex justify-between text-[12px]">
            <span className="text-[var(--muted)]">Tiến độ</span>
            <span className="font-mono font-semibold text-[var(--text)]">
              {progressPct}%
            </span>
          </div>
          <ProgressBar value={progressPct} />
        </div>
      </SurfaceCard>

      {/* Modules */}
      <div className="space-y-4">
        {roadmap.modules.map((mod, mIdx) => (
          <SurfaceCard key={mod.id} className="p-5 space-y-4">
            <div className="border-b border-[var(--border)] pb-3">
              <p className="font-mono text-[11px] font-semibold uppercase text-[var(--muted)]">
                Module 0{mIdx + 1}
              </p>
              <h3 className="text-[16px] font-semibold text-[var(--text)] mt-0.5">
                {mod.title}
              </h3>
              <p className="text-[13px] text-[var(--muted)] mt-0.5">
                {mod.description}
              </p>
            </div>

            <div className="space-y-2.5">
              {mod.lessons.map((lesson) => {
                const isDone = profile.completedLessons.includes(lesson.id);
                const isOpen = openLessonId === lesson.id;

                return (
                  <div
                    key={lesson.id}
                    className={`rounded-[6px] border transition-colors duration-150 ${
                      isDone
                        ? "bg-[var(--success-bg)] border-[var(--success-border)]"
                        : "bg-[var(--surface)] border-[var(--border)]"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() =>
                        setOpenLessonId(isOpen ? null : lesson.id)
                      }
                      className="w-full p-4 flex items-center justify-between gap-4 text-left cursor-pointer"
                    >
                      <div className="flex items-start gap-3">
                        <CheckCircle2
                          strokeWidth={1.75}
                          className={`mt-0.5 h-4 w-4 shrink-0 ${
                            isDone ? "text-[var(--success)]" : "text-[var(--border-strong)]"
                          }`}
                        />
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-[14px] font-medium text-[var(--text)]">
                              {lesson.title}
                            </span>
                            <Badge variant="neutral">{lesson.level}</Badge>
                            <span className="text-[12px] text-[var(--muted)] flex items-center gap-1 font-mono">
                              <Clock strokeWidth={1.75} className="h-3 w-3" />
                              {lesson.durationMin}m
                            </span>
                          </div>
                          <p className="text-[13px] text-[var(--muted)] mt-1 line-clamp-1">
                            {lesson.summary}
                          </p>
                        </div>
                      </div>
                      {isOpen ? (
                        <ChevronUp strokeWidth={1.75} className="h-4 w-4 text-[var(--muted)] shrink-0" />
                      ) : (
                        <ChevronDown strokeWidth={1.75} className="h-4 w-4 text-[var(--muted)] shrink-0" />
                      )}
                    </button>

                    {isOpen && (
                      <div className="px-4 pb-4 pt-3 border-t border-[var(--border)] bg-[var(--surface)] rounded-b-[6px] space-y-4">
                        <p className="text-[14px] text-[var(--text-secondary)] leading-relaxed">
                          {lesson.summary}
                        </p>

                        <div>
                          <p className="text-[12px] font-medium text-[var(--muted)] mb-2 flex items-center gap-1.5">
                            <BookOpen strokeWidth={1.75} className="h-3.5 w-3.5" />
                            Khái niệm cốt lõi:
                          </p>
                          <div className="flex flex-wrap gap-1.5">
                            {lesson.keyConcepts.map((c) => (
                              <Badge key={c} variant="neutral">
                                {c}
                              </Badge>
                            ))}
                          </div>
                        </div>

                        <div className="rounded-[6px] bg-[var(--warning-bg)] border border-[var(--warning-border)] p-3.5 text-[13px] text-[var(--text)]">
                          <p className="text-[12px] font-semibold text-[var(--warning)] mb-1 flex items-center gap-1.5">
                            <Lightbulb strokeWidth={1.75} className="h-3.5 w-3.5" />
                            Lưu ý khi phỏng vấn
                          </p>
                          <p>{lesson.interviewTip}</p>
                        </div>

                        <div className="rounded-[6px] bg-[var(--surface-subtle)] border border-[var(--border)] p-4 space-y-2">
                          <p className="text-[12px] font-semibold uppercase tracking-wider text-[var(--muted)]">
                            Tình huống thực tế (Scenario)
                          </p>
                          <p className="text-[14px] font-medium text-[var(--text)]">
                            {lesson.scenarioQuestion}
                          </p>
                          <p className="text-[13px] text-[var(--text-secondary)] leading-relaxed pt-2 border-t border-[var(--border)]">
                            <strong className="text-[var(--text)]">
                              Hướng xử lý:{" "}
                            </strong>
                            {lesson.scenarioAnswer}
                          </p>
                        </div>

                        <div className="flex justify-end">
                          <Button
                            size="sm"
                            variant={isDone ? "secondary" : "primary"}
                            onClick={() => toggleLessonComplete(lesson.id)}
                          >
                            <CheckCircle2 strokeWidth={1.75} className="h-3.5 w-3.5" />
                            {isDone
                              ? "Đã hoàn thành"
                              : "Đánh dấu hoàn thành (+30 XP)"}
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </SurfaceCard>
        ))}
      </div>
    </div>
  );
}
