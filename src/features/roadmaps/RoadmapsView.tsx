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
  Compass,
} from "lucide-react";
import { IT_TRACK_LIST } from "@/config/tracks";
import { useAppStore } from "@/core/store/app-store";
import { selectStudyCv, studyContextFromCv } from "@/core/cv/study-context";
import { LEARNING_ROADMAPS } from "@/data/roadmaps";
import { dueSrsCards, loadSrsMap, scheduleSrsReview, type RecallRating, type SrsCardState } from "@/core/study/spaced-repetition";
import { ActiveStudyLab } from "./ActiveStudyLab";
import { buildJourneyRoadmap, journeyRoadmapKey, loadRoadmapMap } from "@/core/journey/roadmap-client";
import { CareerLevel, ITTrackId, LearningRoadmap } from "@/types";
import { PageHeader } from "@/components/common/page-header";
import { Button } from "@/components/ui/primitives";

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

  const trackMeta = IT_TRACK_LIST.find((t) => t.id === activeTrack);

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader
        eyebrow={`Lộ trình · ${trackMeta?.shortName ?? activeTrack} · ${level}`}
        title={authUser ? `Lộ trình của ${profile.name}` : "Lộ trình ôn phỏng vấn"}
        description={
          authUser
            ? `${IT_TRACK_LIST.find((t) => t.id === profile.targetTrack)?.name ?? profile.targetTrack} · ${profile.targetLevel}. Tiến độ được lưu theo tài khoản.`
            : "Mỗi bài có khái niệm cần nắm, mẹo khi trả lời và một tình huống phỏng vấn để tự luyện."
        }
        className="mb-0 border-b-0 pb-6"
        actions={
          !authUser && (
            <Button size="sm" variant="secondary" onClick={() => router.push("/login")}>
              Đăng nhập để lưu lộ trình riêng
            </Button>
          )
        }
      />

      {/* Track Tabs */}
      <nav aria-label="Hướng IT" className="flex gap-6 overflow-x-auto border-b border-[var(--border)] [scrollbar-width:none]">
        {IT_TRACK_LIST.map((t) => (
          <button
            key={t.id}
            aria-current={activeTrack === t.id}
            onClick={() => {
              setActiveTrack(t.id);
              setOpenLessonId(null);
              router.replace(`/roadmaps/${t.id}`);
            }}
            className={`-mb-px shrink-0 cursor-pointer border-b-2 pb-3 text-[13.5px] transition-colors duration-150 ${
              activeTrack === t.id
                ? "border-[var(--accent)] font-medium text-[var(--text)]"
                : "border-transparent text-[var(--muted)] hover:text-[var(--text)]"
            }`}
          >
            {t.shortName}
          </button>
        ))}
      </nav>

      {/* Spaced repetition queue */}
      {dueCards.length > 0 && (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-l-2 border-[var(--warning)] py-1 pl-4">
          <div className="flex min-w-0 items-start gap-2.5">
            <Brain className="mt-0.5 h-4 w-4 shrink-0 text-[var(--warning)]" aria-hidden="true" />
            <div className="min-w-0">
              <p className="text-[13.5px] text-[var(--text)]">
                {dueCards.length} bài đến hạn ôn lại hôm nay
              </p>
              <p className="truncate text-[12.5px] text-[var(--muted)]">
                {dueCards.slice(0, 3).map((d) => d.lessonTitle).join(" · ")}
              </p>
            </div>
          </div>
          <Button size="sm" variant="secondary" onClick={() => setOpenLessonId(dueCards[0].lessonId)}>
            Ôn ngay bài đầu tiên
          </Button>
        </div>
      )}

      {/* Where this roadmap comes from: the learner's own assessment */}
      {assessment ? (
        <section className="mt-6 grid gap-4 border-b border-[var(--border)] pb-6 md:grid-cols-[minmax(0,1fr)_auto] md:items-end">
          <div className="min-w-0">
            <p className="label-mono">Dựng từ kết quả đánh giá của bạn</p>
            <p className="mt-1.5 text-[13px] text-[var(--text-secondary)]">
              {assessment.placement ? `Bài test ${assessment.placement.correct}/${assessment.placement.total} câu đúng` : "Chưa làm bài test"}
              {assessment.cv ? ` · CV ATS ${assessment.cv.atsScore}/100` : ""}
              {assessment.interview ? ` · phỏng vấn gần nhất ${assessment.interview.totalScore}/100` : ""}
              {` · cập nhật ${new Date(assessment.updatedAt).toLocaleDateString("vi-VN")}`}
            </p>
            {assessment.weakAreas.length > 0 && (
              <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[13px]">
                <span className="text-[var(--muted)]">Phần còn yếu:</span>
                {assessment.weakAreas.map((w) => (
                  <span key={w.topic} className="text-[var(--text)]">
                    {w.topic}
                    {w.score !== undefined && <span className="num ml-1 font-mono text-[11px] text-[var(--accent)]">{w.score}%</span>}
                  </span>
                ))}
              </p>
            )}
            {!journeyRoadmap && (
              <p className="mt-2 text-[12.5px] text-[var(--muted)]">Lộ trình theo đánh giá chưa được dựng xong. Bấm “Soạn lại” bên dưới để dựng.</p>
            )}
          </div>
          <Button size="sm" onClick={() => router.push("/interview?focus=assessment")}>
            <Mic className="h-3.5 w-3.5" /> Phỏng vấn AI về các phần này
          </Button>
        </section>
      ) : authUser && profile.targetTrack === activeTrack ? (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] pb-6">
          <p className="text-[13.5px] text-[var(--text-secondary)]">Chưa có đánh giá đầu vào. Làm bài test ngắn và gửi CV để lộ trình bám đúng phần bạn còn yếu.</p>
          <Button size="sm" onClick={() => router.push("/onboarding")}>Làm đánh giá đầu vào</Button>
        </div>
      ) : null}

      {/* Roadmap summary + personalise */}
      <section className="mt-10 grid gap-8 md:grid-cols-[minmax(0,1fr)_260px] md:items-end">
        <div className="min-w-0">
          <p className="label-mono num">
            {roadmap.estimatedWeeks} tuần · {allLessonIds.length} bài{aiRoadmap && useAi ? " · bản soạn riêng" : ""}
          </p>
          <h2 className="font-display mt-2 text-[30px] leading-[1.15] text-[var(--text)]">{roadmap.title}</h2>
          <p className="mt-2 max-w-2xl text-[14px] leading-relaxed text-[var(--text-secondary)]">{roadmap.subtitle}</p>
        </div>
        <div>
          <p className="flex items-baseline justify-between">
            <span className="label-mono">Tiến độ</span>
            <span className="num text-[12px] text-[var(--muted)]">{completedCount}/{allLessonIds.length} bài</span>
          </p>
          <p className="font-display num mt-1 text-[44px] leading-none text-[var(--text)]">{progressPct}%</p>
          <div className="mt-3 h-[3px] w-full bg-[var(--border)]" role="progressbar" aria-valuenow={progressPct} aria-valuemin={0} aria-valuemax={100}>
            <div className="h-full bg-[var(--accent)] transition-all" style={{ width: `${progressPct}%` }} />
          </div>
        </div>
      </section>

      <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-3 border-y border-[var(--border)] py-3">
        <Compass strokeWidth={1.75} className="h-4 w-4 shrink-0 text-[var(--accent)]" aria-hidden="true" />
        <p className="min-w-0 flex-1 text-[13px] text-[var(--text-secondary)]">
          {assessment ? "Kết quả đánh giá thay đổi? Soạn lại để lộ trình bám các phần yếu hiện tại; bài đã học xong được giữ lại."
            : cv && cvSource ? `CV dùng để tạo lộ trình: ${cvSource.fileName}` : `Muốn lộ trình sát hơn? Soạn một bản riêng cho cấp ${level}, ưu tiên phần CV của bạn còn thiếu.`}
        </p>
        <div className="flex flex-wrap items-center gap-2">
          {aiRoadmap && (
            <Button size="sm" variant="ghost" onClick={() => setUseAi(!useAi)}>
              {useAi ? "Xem lộ trình chung" : "Xem bản soạn riêng"}
            </Button>
          )}
          <Button size="sm" variant="secondary" onClick={generate} disabled={gen === "loading"}>
            {gen === "loading" ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" /> : <Compass strokeWidth={1.75} className="h-3.5 w-3.5" aria-hidden="true" />}
            {gen === "loading" ? "Đang soạn…" : aiRoadmap ? "Soạn lại" : cv ? "Soạn theo CV" : "Soạn lộ trình riêng"}
          </Button>
          <Button size="sm" variant="primary" onClick={() => router.push(`/interview?topic=${encodeURIComponent(roadmap.title)}`)}>
            <Mic className="h-3.5 w-3.5" />
            Phỏng vấn thử chủ đề này
          </Button>
        </div>
        {gen === "error" && <p role="alert" className="w-full text-[12px] text-[var(--danger)]">Chưa tạo được lộ trình. Thử lại sau ít phút.</p>}
      </div>

      {/* Modules */}
      <div className="mt-4">
        {roadmap.modules.map((mod, mIdx) => (
          <section key={mod.id} className="grid gap-4 border-b border-[var(--border)] py-8 last:border-b-0 xl:grid-cols-[240px_minmax(0,1fr)] xl:gap-10">
            <div>
              <p className="label-mono num text-[var(--accent)]">Phần {String(mIdx + 1).padStart(2, "0")}</p>
              <h3 className="font-display mt-1.5 text-[22px] leading-tight text-[var(--text)]">{mod.title}</h3>
              <p className="mt-1.5 text-[13px] leading-relaxed text-[var(--muted)]">{mod.description}</p>
            </div>

            <ul className="min-w-0 divide-y divide-[var(--border)] border-y border-[var(--border)]">
              {mod.lessons.map((lesson) => {
                const isDone = profile.completedLessons.includes(lesson.id);
                const isOpen = openLessonId === lesson.id;
                return (
                  <li key={lesson.id}>
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setOpenLessonId(isOpen ? null : lesson.id)}
                      className="group flex w-full cursor-pointer items-start justify-between gap-4 py-3.5 text-left"
                    >
                      <div className="flex min-w-0 items-start gap-3">
                        <CheckCircle2
                          strokeWidth={1.75}
                          aria-label={isDone ? "Đã học" : undefined}
                          className={`mt-0.5 h-4 w-4 shrink-0 ${isDone ? "text-[var(--success)]" : "text-[var(--border-strong)]"}`}
                        />
                        <div className="min-w-0">
                          <p className={`text-[14.5px] font-medium group-hover:text-[var(--accent)] ${isDone ? "text-[var(--text-secondary)]" : "text-[var(--text)]"}`}>
                            {lesson.title}
                          </p>
                          <p className="mt-0.5 line-clamp-1 text-[13px] text-[var(--muted)]">{lesson.summary}</p>
                        </div>
                      </div>
                      <span className="flex shrink-0 items-center gap-3">
                        <span className="label-mono num hidden items-center gap-1 sm:flex">
                          {lesson.level} · <Clock strokeWidth={1.75} className="h-3 w-3" aria-hidden="true" />
                          {lesson.durationMin}m
                        </span>
                        {isOpen ? (
                          <ChevronUp strokeWidth={1.75} className="h-4 w-4 text-[var(--muted)]" />
                        ) : (
                          <ChevronDown strokeWidth={1.75} className="h-4 w-4 text-[var(--muted)]" />
                        )}
                      </span>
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
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
