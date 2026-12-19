import type { BankQuestion, CareerLevel, CVAnalysis, InterviewReport, ITTrackId, SkillAssessment, WeakArea } from "@/types";

/** A topic counts as weak below this percentage (placement accuracy or interview score). */
export const WEAK_THRESHOLD = 60;
const MAX_WEAK = 8;

const norm = (s: string) => s.normalize("NFC").toLowerCase().replace(/\s+/g, " ").trim();

export function scorePlacement(questions: BankQuestion[], answers: Record<string, number>) {
  const byTopic = new Map<string, { topic: string; correct: number; total: number }>();
  let correct = 0;
  for (const q of questions) {
    if (q.correctOptionIndex === undefined) continue;
    const topic = (q.topic || q.tags[0] || "Kiến thức chung").slice(0, 60);
    const row = byTopic.get(norm(topic)) ?? { topic, correct: 0, total: 0 };
    row.total += 1;
    if (answers[q.id] === q.correctOptionIndex) { row.correct += 1; correct += 1; }
    byTopic.set(norm(topic), row);
  }
  const rows = [...byTopic.values()];
  return { takenAt: new Date().toISOString(), correct, total: rows.reduce((a, r) => a + r.total, 0), byTopic: rows };
}

/**
 * Orders weak areas: measured weaknesses first (lowest score first), then CV gaps, then what the
 * learner said themselves. Duplicate topics keep the entry with the strongest evidence.
 */
export function mergeWeakAreas(...groups: WeakArea[][]): WeakArea[] {
  const rank = { interview: 0, test: 1, cv: 2, self: 3 } as const;
  const seen = new Map<string, WeakArea>();
  for (const item of groups.flat()) {
    const key = norm(item.topic);
    if (!key) continue;
    const prev = seen.get(key);
    if (!prev || rank[item.source] < rank[prev.source]) seen.set(key, item);
  }
  return [...seen.values()]
    .sort((a, b) => rank[a.source] - rank[b.source] || (a.score ?? 100) - (b.score ?? 100))
    .slice(0, MAX_WEAK);
}

export function weakFromPlacement(p: NonNullable<SkillAssessment["placement"]>): WeakArea[] {
  return p.byTopic.flatMap((t) => {
    const score = Math.round((t.correct / Math.max(1, t.total)) * 100);
    return score < WEAK_THRESHOLD ? [{ topic: t.topic, source: "test" as const, score, detail: `${t.correct}/${t.total} câu đúng` }] : [];
  });
}

export function weakFromCv(cv: CVAnalysis): WeakArea[] {
  return cv.missingSkills.slice(0, 5).map((topic) => ({ topic, source: "cv" as const, detail: "CV chưa thể hiện kỹ năng này" }));
}

export function interviewTopics(report: InterviewReport): { topic: string; score: number }[] {
  return (report.competencyResults?.topics ?? []).flatMap((t) => t.score === null ? [] : [{ topic: t.topic, score: Math.round(t.score) }]);
}

export function weakFromInterview(report: InterviewReport): WeakArea[] {
  const scored = interviewTopics(report).filter((t) => t.score < WEAK_THRESHOLD)
    .map((t) => ({ topic: t.topic, source: "interview" as const, score: t.score, detail: `Phỏng vấn: ${t.score}/100` }));
  // Only topics that were actually asked; competencies the interview never reached are not weaknesses.
  const asked = new Set(report.questionEvaluations.flatMap((q) => q.topic ? [q.topic] : []));
  const unscored = (report.competencyResults?.topics ?? []).filter((t) => t.score === null).map((t) => t.topic);
  const practice = [...new Set([...(report.competencyResults?.topicsToPractice ?? []), ...unscored])].filter((topic) => asked.has(topic))
    .map((topic) => ({ topic, source: "interview" as const, detail: "Chưa đủ bằng chứng trong buổi phỏng vấn" }));
  return [...scored, ...practice];
}

export function newAssessment(track: ITTrackId, level: CareerLevel): SkillAssessment {
  return { updatedAt: new Date().toISOString(), track, level, weakAreas: [], history: [] };
}

/** Folds an interview report into the assessment: topics that are now strong drop out, new weak ones come first. */
export function applyInterview(prev: SkillAssessment, report: InterviewReport): SkillAssessment {
  const topics = interviewTopics(report);
  const strong = new Set(topics.filter((t) => t.score >= WEAK_THRESHOLD + 15).map((t) => norm(t.topic)));
  const kept = prev.weakAreas.filter((w) => !strong.has(norm(w.topic)));
  const weakAreas = mergeWeakAreas(weakFromInterview(report), kept);
  return {
    ...prev, updatedAt: new Date().toISOString(), weakAreas,
    interview: { sessionId: report.sessionId, at: report.createdAt, totalScore: report.totalScore, topics },
    history: [...prev.history, { at: new Date().toISOString(), reason: "interview" as const, weakAreas: weakAreas.map((w) => w.topic) }].slice(-12),
  };
}
