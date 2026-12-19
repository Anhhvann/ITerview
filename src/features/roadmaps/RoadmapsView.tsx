"use client";

import React, { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Brain,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Loader2,
  Mic,
  Sparkles,
} from "lucide-react";
import { IT_TRACK_LIST } from "@/config/tracks";
import { useAppStore } from "@/core/store/app-store";
import { selectStudyCv, studyContextFromCv } from "@/core/cv/study-context";
import { LEARNING_ROADMAPS } from "@/data/roadmaps";
import { dueSrsCards, loadSrsMap, scheduleSrsReview, type RecallRating, type SrsCardState } from "@/core/study/spaced-repetition";
import { ActiveStudyLab } from "./ActiveStudyLab";
import { buildJourneyRoadmap, journeyRoadmapKey, loadRoadmapMap } from "@/core/journey/roadmap-client";
import { CareerLevel, ITTrackId, LearningRoadmap } from "@/types";
import { Badge, Button, ProgressBar, SurfaceCard } from "@/components/ui/primitives";

const aiStorageKey = (userId?: string | null) =>
  userId ? `intervai_ai_roadmaps_v1_${userId}` : "intervai_ai_roadmaps_v1";

const loadAi = (userId?: string | null): Record<string, LearningRoadmap> => {
  try {
    return JSON.parse(localStorage.getItem(aiStorageKey(userId)) || "{}");
  } catch {
    return {};
  }
};

export function RoadmapsView({ initialTrack: routeTrack }: { initialTrack?: ITTrackId }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { authUser, profile, toggleLessonComplete, aiConfig, cvHistory } = useAppStore();
  const [aiMap, setAiMap] = useState<Record<string, LearningRoadmap>>({});
  const [srsMap, setSrsMap] = useState<Record<string, SrsCardState>>({});
  const [useAi, setUseAi] = useState(true);
  const [gen, setGen] = useState<"idle" | "loading" | "error">("idle");
  useEffect(() => {
    setAiMap(loadAi(authUser?.id));
    setSrsMap(loadSrsMap(authUser?.id));
  }, [authUser?.id]);

  const initialTrack =
    routeTrack || (searchParams.get("track") as ITTrackId) || profile.targetTrack;
  const [activeTrack, setActiveTrack] = useState<ITTrackId>(
    LEARNING_ROADMAPS.some((r) => r.id === initialTrack)
      ? initialTrack
      : "software"
  );
  useEffect(() => {
    if (!routeTrack && !searchParams.get("track") && LEARNING_ROADMAPS.some((r) => r.id === profile.targetTrack)) {
      setActiveTrack(profile.targetTrack);
    }
  }, [profile.targetTrack, routeTrack, searchParams]);
  const [openLessonId, setOpenLessonId] = useState<string | null>(null);

  const level = (profile.targetLevel as CareerLevel) || "Junior";
  const cvSource = selectStudyCv(cvHistory, activeTrack, level);
  const cv = studyContextFromCv(cvSource, level);
  const aiKey = cv ? `${activeTrack}:${level}:${cvSource?.id}` : `${activeTrack}:${level}`;
  const assessment = profile.assessment?.track === activeTrack ? profile.assessment : undefined;
  const journeyRoadmap = assessment ? aiMap[journeyRoadmapKey(activeTrack, assessment.level)] : undefined;
  const aiRoadmap = journeyRoadmap ?? aiMap[aiKey];
  const roadmap =
    (useAi && aiRoadmap) || LEARNING_ROADMAPS.find((r) => r.id === activeTrack) || LEARNING_ROADMAPS[0];

  const generate = async () => {
    setGen("loading");
    if (assessment) {
      try {
        await buildJourneyRoadmap({ assessment, userId: authUser?.id, aiConfig, skills: profile.skills, completedLessons: profile.completedLessons });
        setAiMap(loadRoadmapMap(authUser?.id));
        setUseAi(true);
        setGen("idle");
      } catch {
        setGen("error");
      }
      return;
    }
    try {
      const res = await fetch("/api/v1/roadmap", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ track: activeTrack, level, cv, aiConfig }),
      });
      const j = await res.json();
      if (!res.ok || !j.roadmap) throw new Error("gen");
      const generated = j.roadmap as LearningRoadmap;
      const scoped = cvSource && cv ? {
        ...generated,
        modules: generated.modules.map((module) => ({
          ...module,
          id: `${module.id}-${cvSource.id}`,
          lessons: module.lessons.map((lesson) => ({ ...lesson, id: `${lesson.id}-${cvSource.id}` })),
        })),
      } : generated;
      const next = { ...loadAi(authUser?.id), [aiKey]: scoped };
      localStorage.setItem(aiStorageKey(authUser?.id), JSON.stringify(next));
      setAiMap(next);
      setUseAi(true);
      setGen("idle");
    } catch {
      setGen("error");
    }
  };

  const allLessonIds = roadmap.modules.flatMap((m) =>
    m.lessons.map((l) => l.id)
  );
  const completedCount = allLessonIds.filter((id) =>
    profile.completedLessons.includes(id)
  ).length;
  const progressPct = Math.round(
    (completedCount / Math.max(allLessonIds.length, 1)) * 100
  );

  const dueCards = dueSrsCards(srsMap, activeTrack);

  const handleRateRecall = (lessonId: string, lessonTitle: string, rating: RecallRating) => {
    const next = scheduleSrsReview(srsMap[lessonId], { lessonId, lessonTitle, track: activeTrack, rating }, authUser?.id);
    setSrsMap(next);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-[var(--border)]">
        <div>
          <h1 className="text-[24px] font-semibold text-[var(--text)] tracking-tight">
            {authUser ? `Lộ trình của ${profile.name}` : "Lộ trình ôn phỏng vấn"}
          </h1>
          <p className="text-[14px] text-[var(--muted)] mt-0.5">
            {authUser
              ? `${IT_TRACK_LIST.find((t) => t.id === profile.targetTrack)?.name ?? profile.targetTrack} · ${profile.targetLevel}. Tiến độ được lưu theo tài khoản.`
              : "Mỗi bài có khái niệm cần nắm, mẹo khi trả lời và một tình huống phỏng vấn để tự luyện."}
          </p>
        </div>
        {!authUser && (
          <Button size="sm" variant="secondary" onClick={() => router.push("/login")}>
            Đăng nhập để lưu lộ trình riêng
          </Button>
        )}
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

      {/* Spaced Repetition Queue + Personalised AI Roadmap Bar */}
      {dueCards.length > 0 && (
        <div className="surface-card flex flex-wrap items-center justify-between gap-3 border-[var(--warning-border)] bg-[var(--warning-bg)]/55 px-4 py-3">
          <div className="flex items-center gap-2.5">
            <Brain className="h-4 w-4 shrink-0 text-[var(--warning)]" aria-hidden="true" />
            <div>
              <p className="text-[13px] font-semibold text-[var(--text)]">
                Spaced Repetition: {dueCards.length} bài đến hạn ôn lại ngay hôm nay
              </p>
              <p className="text-[12px] text-[var(--text-secondary)]">
                Đang cần nhắc lại: {dueCards.slice(0, 3).map((d) => d.lessonTitle).join(" · ")}
              </p>
            </div>
          </div>
          <Button
            size="sm"
            variant="secondary"
            className="rounded-full"
            onClick={() => setOpenLessonId(dueCards[0].lessonId)}
          >
            Ôn ngay bài đầu tiên
          </Button>
        </div>
      )}

      {/* Where this roadmap comes from: the learner's own assessment */}
      {assessment ? (
        <div className="surface-card space-y-3 px-4 py-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-[14px] font-semibold text-[var(--text)]">Lộ trình này dựng từ kết quả đánh giá của bạn</p>
              <p className="text-[12.5px] text-[var(--muted)]">
                {assessment.placement ? `Bài test ${assessment.placement.correct}/${assessment.placement.total} câu đúng` : "Chưa làm bài test"}
                {assessment.cv ? ` · CV ATS ${assessment.cv.atsScore}/100` : ""}
                {assessment.interview ? ` · phỏng vấn gần nhất ${assessment.interview.totalScore}/100` : ""}
                {` · cập nhật ${new Date(assessment.updatedAt).toLocaleDateString("vi-VN")}`}
              </p>
            </div>
            <Button size="sm" className="rounded-full" onClick={() => router.push("/interview?focus=assessment")}>
              <Mic className="h-3.5 w-3.5" /> Phỏng vấn AI về các phần này
            </Button>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {assessment.weakAreas.map((w) => (
              <span key={w.topic} className="rounded-full border border-[var(--border)] bg-[var(--surface-subtle)] px-2.5 py-1 text-[12px] text-[var(--text-secondary)]">
                {w.topic}{w.score !== undefined ? ` · ${w.score}%` : ""}
              </span>
            ))}
          </div>
          {!journeyRoadmap && (
            <p className="text-[12.5px] text-[var(--text-secondary)]">Lộ trình theo đánh giá chưa được dựng xong. Bấm “Soạn lại” bên dưới để dựng.</p>
          )}
        </div>
      ) : authUser && profile.targetTrack === activeTrack ? (
        <div className="surface-card flex flex-wrap items-center justify-between gap-3 px-4 py-3">
          <p className="text-[13px] text-[var(--text-secondary)]">Chưa có đánh giá đầu vào. Làm bài test ngắn và gửi CV để lộ trình bám đúng phần bạn còn yếu.</p>
          <Button size="sm" className="rounded-full" onClick={() => router.push("/onboarding")}>Làm đánh giá đầu vào</Button>
        </div>
      ) : null}

      {/* Personalised roadmap */}
      <div className="flex flex-wrap items-center gap-2 rounded-[14px] border border-[var(--border)] bg-[var(--surface)] px-4 py-3">
        <Sparkles strokeWidth={1.75} className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
        <p className="text-[13px] text-[var(--text-secondary)]">
          {assessment ? "Kết quả đánh giá thay đổi? Soạn lại để lộ trình bám các phần yếu hiện tại; bài đã học xong được giữ lại."
            : cv && cvSource ? `CV dùng để tạo lộ trình: ${cvSource.fileName}` : `Muốn lộ trình sát hơn? Soạn một bản riêng cho cấp ${level}, ưu tiên phần CV của bạn còn thiếu.`}
        </p>
        <div className="ml-auto flex items-center gap-2">
          {aiRoadmap && (
            <Button size="sm" variant="secondary" className="rounded-full" onClick={() => setUseAi(!useAi)}>
              {useAi ? "Xem lộ trình chung" : "Xem bản soạn riêng"}
            </Button>
          )}
          <Button size="sm" className="rounded-full" onClick={generate} disabled={gen === "loading"}>
            {gen === "loading" ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" /> : <Sparkles strokeWidth={1.75} className="h-3.5 w-3.5" aria-hidden="true" />}
            {gen === "loading" ? "Đang soạn…" : aiRoadmap ? "Soạn lại" : cv ? "Soạn theo CV" : "Soạn lộ trình riêng"}
          </Button>
          <Button
            size="sm"
            variant="primary"
            className="rounded-full"
            onClick={() => router.push(`/interview?topic=${encodeURIComponent(roadmap.title)}`)}
          >
            <Mic className="h-3.5 w-3.5" />
            Phỏng vấn thử chủ đề này
          </Button>
        </div>
        {gen === "error" && <p role="alert" className="w-full text-[12px] text-[var(--danger)]">Chưa tạo được lộ trình. Thử lại sau ít phút.</p>}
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
                Phần {mIdx + 1}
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

                const dueCards = dueSrsCards(srsMap, activeTrack);

  const handleRateRecall = (lessonId: string, lessonTitle: string, rating: RecallRating) => {
    const next = scheduleSrsReview(srsMap[lessonId], { lessonId, lessonTitle, track: activeTrack, rating }, authUser?.id);
    setSrsMap(next);
  };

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
                      <ActiveStudyLab
                        lesson={lesson}
                        track={activeTrack}
                        level={level}
                        isDone={isDone}
                        srsCard={srsMap[lesson.id]}
                        onRateRecall={(rating) => handleRateRecall(lesson.id, lesson.title, rating)}
                        onToggleComplete={() => toggleLessonComplete(lesson.id)}
                      />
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
