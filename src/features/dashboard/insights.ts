import type { CareerLevel, CVAnalysis, InterviewReport, ITTrackId, QuizAttempt } from "@/types";

/** Pure functions: every dashboard number and suggestion is computed here, never by an LLM. */

type RubricKey = keyof InterviewReport["rubricScores"];

const avg = (xs: number[]) => (xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : 0);

/** `reports` must be newest-first (the store order). */
export function recentAverage(reports: InterviewReport[], n = 5): number | null {
  const slice = reports.filter((r) => !r.competencyResults?.noScore).slice(0, n);
  return slice.length ? Math.round(avg(slice.map((r) => r.totalScore))) : null;
}

/** Compare two complete, equally sized windows; otherwise do not show a potentially misleading delta. */
export function recentDelta(reports: InterviewReport[], n = 5): number | null {
  const scored = reports.filter((r) => !r.competencyResults?.noScore);
  if (n < 1 || scored.length < n * 2) return null;
  const prev = scored.slice(n, n * 2);
  return Math.round(avg(scored.slice(0, n).map((r) => r.totalScore)) - avg(prev.map((r) => r.totalScore)));
}

export function practicedCount(reports: InterviewReport[], quizzes: QuizAttempt[]): number {
  return (
    reports.reduce((s, r) => s + (r.questionEvaluations?.length ?? 0), 0) +
    quizzes.reduce((s, q) => s + q.totalQuestions, 0)
  );
}

export function lowestAxis(report: InterviewReport): { key: RubricKey; score: number } {
  const entries = (Object.entries(report.rubricScores) as [RubricKey, number][])
    .filter(([key]) => !report.competencyResults || report.competencyResults.availableCriteria.includes(key));
  const [key, score] = entries.reduce((lo, cur) => (cur[1] < lo[1] ? cur : lo), ["communication", Infinity]);
  return { key, score };
}

export type NextActionId = "noCv" | "noInterview" | "weakAxis" | "trackGap" | "missing" | "lowCv" | "more";

export interface NextAction {
  id: NextActionId;
  href: string;
  vars?: Record<string, string | number>;
  /** Axis key when id === "weakAxis" (the view translates it). */
  axis?: RubricKey;
}

export const LOW_CV_THRESHOLD = 65;

/** At most `limit` suggestions, in priority order. Always returns at least one. */
export function nextActions(input: {
  reports: InterviewReport[];
  latestCv: CVAnalysis | undefined;
  targetTrack: ITTrackId;
  targetLevel?: CareerLevel;
  limit?: number;
}): NextAction[] {
  const { reports, latestCv, targetTrack, targetLevel, limit = 3 } = input;
  const out: NextAction[] = [];

  if (!latestCv) out.push({ id: "noCv", href: "/cv-analyzer" });
  if (reports.length === 0) out.push({ id: "noInterview", href: "/interview" });

  if (reports.length > 0) {
    const scored = reports.find((r) => !r.competencyResults?.noScore);
    if (scored) {
      const w = lowestAxis(scored);
      if (w.score < 70) out.push({ id: "weakAxis", href: "/interview", axis: w.key, vars: { score: Math.round(w.score) } });
    }
    if (!reports.some((r) => r.config.track === targetTrack)) out.push({ id: "trackGap", href: "/interview" });
  }

  if (latestCv) {
    if (latestCv.atsScore < LOW_CV_THRESHOLD)
      out.push({ id: "lowCv", href: "/cv-analyzer", vars: { score: latestCv.atsScore } });
    if ((!targetLevel || latestCv.targetLevel === targetLevel) && latestCv.missingSkills.length > 0)
      out.push({ id: "missing", href: `/roadmaps/${targetTrack}`, vars: { skills: latestCv.missingSkills.slice(0, 4).join(", ") } });
  }

  if (out.length === 0) out.push({ id: "more", href: "/interview" });
  return out.slice(0, limit);
}
