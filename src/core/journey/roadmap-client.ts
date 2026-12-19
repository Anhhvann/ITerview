"use client";

import type { AIConfig, CareerLevel, ITTrackId, LearningRoadmap, SkillAssessment } from "@/types";

export const roadmapStorageKey = (userId?: string | null) =>
  userId ? `intervai_ai_roadmaps_v1_${userId}` : "intervai_ai_roadmaps_v1";

/** The roadmap built from the learner's own assessment lives under this key, apart from per-CV roadmaps. */
export const journeyRoadmapKey = (track: ITTrackId, level: CareerLevel) => `${track}:${level}:journey`;

export function loadRoadmapMap(userId?: string | null): Record<string, LearningRoadmap> {
  try {
    return JSON.parse(localStorage.getItem(roadmapStorageKey(userId)) || "{}");
  } catch {
    return {};
  }
}

/**
 * Generates the roadmap from the assessment's weak areas and stores it. Modules the learner already
 * finished are kept in front so a rebuild never throws away completed work.
 */
export async function buildJourneyRoadmap(opts: {
  assessment: SkillAssessment; userId?: string | null; aiConfig: Partial<AIConfig>;
  skills: string[]; completedLessons: string[]; signal?: AbortSignal;
}): Promise<LearningRoadmap> {
  const { assessment, userId } = opts;
  const weak = assessment.weakAreas.map((w) => w.topic);
  const res = await fetch("/api/v1/roadmap", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      track: assessment.track, level: assessment.level, missingSkills: weak,
      cv: { skills: [...new Set([...(assessment.cv?.detectedSkills ?? []), ...opts.skills])].slice(0, 20), gaps: weak, projects: assessment.cv?.projects ?? [] },
      aiConfig: opts.aiConfig,
    }),
    signal: opts.signal ?? AbortSignal.timeout(180_000),
  });
  const data = (await res.json().catch(() => null)) as { roadmap?: LearningRoadmap; error?: string } | null;
  if (!res.ok || !data?.roadmap) throw new Error(data?.error ?? `HTTP ${res.status}`);
  const map = loadRoadmapMap(userId);
  const key = journeyRoadmapKey(assessment.track, assessment.level);
  const done = new Set(opts.completedLessons);
  const finished = (map[key]?.modules ?? []).filter((m) => m.lessons.length && m.lessons.every((l) => done.has(l.id)));
  const fresh = data.roadmap.modules.filter((m) => !finished.some((f) => f.id === m.id));
  const roadmap = { ...data.roadmap, modules: [...finished, ...fresh] };
  map[key] = roadmap;
  localStorage.setItem(roadmapStorageKey(userId), JSON.stringify(map));
  return roadmap;
}
