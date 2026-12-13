import {
  asBool,
  asNumber,
  asString,
  asStringArray,
  isRecord,
  quoteAppearsIn,
} from "@/core/ai/json-tools";
import { INTERVIEW_RUBRIC_WEIGHTS, OVERALL_SCORE_WEIGHTS } from "@/config/rubrics";
import { InterviewReport, QuestionEvaluation, StarChecklist } from "@/types";

type ScoredQuestion = Omit<QuestionEvaluation, "question" | "userAnswer" | "score"> & { score: number };

export interface DebriefModelOutput {
  rubricScores: InterviewReport["rubricScores"];
  starChecklist: StarChecklist;
  strengths: string[];
  weaknesses: string[];
  nextSteps: string[];
  evaluations: Map<number, ScoredQuestion>;
}

const RUBRIC_KEYS = [
  "technicalAccuracy",
  "knowledgeDepth",
  "problemSolving",
  "communication",
  "practicalApplication",
] as const;

export function sanitizeDebrief(raw: unknown): DebriefModelOutput | null {
  if (!isRecord(raw) || !isRecord(raw.rubricScores)) return null;
  const rs = raw.rubricScores;

  const rubricScores = {} as InterviewReport["rubricScores"];
  for (const k of RUBRIC_KEYS) {
    const n = asNumber(rs[k], 0, 100, NaN);
    if (!Number.isFinite(n)) return null;
    rubricScores[k] = Math.round(n);
  }

  const star = isRecord(raw.starChecklist) ? raw.starChecklist : {};
  const evaluations = new Map<number, ScoredQuestion>();
  if (Array.isArray(raw.questionEvaluations)) {
    for (const q of raw.questionEvaluations) {
      if (!isRecord(q)) continue;
      const index = Math.round(asNumber(q.index, 1, 99, NaN));
      if (!Number.isFinite(index) || evaluations.has(index)) continue;
      const score = asNumber(q.score, 0, 10, NaN);
      if (!Number.isFinite(score)) continue;
      evaluations.set(index, {
        score,
        technicalAccuracy: asNumber(q.technicalAccuracy, 0, 10, 5),
        depth: asNumber(q.depth, 0, 10, 5),
        clarity: asNumber(q.clarity, 0, 10, 5),
        evidence: asString(q.evidence, 240),
        feedback: asString(q.feedback, 500),
        improvedAnswer: asString(q.improvedAnswer, 700),
      });
    }
  }

  return {
    rubricScores,
    starChecklist: {
      situation: asBool(star.situation),
      task: asBool(star.task),
      action: asBool(star.action),
      result: asBool(star.result),
    },
    strengths: asStringArray(raw.strengths, 4, 260),
    weaknesses: asStringArray(raw.weaknesses, 4, 260),
    nextSteps: asStringArray(raw.nextSteps, 4, 260),
    evaluations,
  };
}

const wordCount = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

/** Applies hard limits so a generous model cannot inflate the score. */
export function guardQuestionEvaluation(
  e: ScoredQuestion,
  answer: string
): ScoredQuestion {
  const words = wordCount(answer);
  const cap = words < 10 ? 3 : words < 20 ? 6 : 10;
  const clip = (n: number) => Math.round(Math.min(n, cap) * 10) / 10;

  // Evidence must be a real quote from the candidate.
  const evidence =
    e.evidence && quoteAppearsIn(e.evidence, answer)
      ? e.evidence
      : answer.length > 90
      ? `${answer.slice(0, 90)}…`
      : answer;

  return {
    ...e,
    score: clip(e.score),
    technicalAccuracy: clip(e.technicalAccuracy),
    depth: clip(e.depth),
    clarity: clip(e.clarity),
    evidence: `"${evidence}"`,
  };
}

export function aggregateScores(params: {
  rubricScores: InterviewReport["rubricScores"];
  questionScores: number[]; // 0-10
  communicationScore: number; // 0-100 (from speech metrics)
  avgAnswerWords: number;
}): {
  rubricScores: InterviewReport["rubricScores"];
  contentScore: number;
  totalScore: number;
  readinessLevel: InterviewReport["readinessLevel"];
} {
  const { questionScores, communicationScore, avgAnswerWords } = params;

  // Very short answers cannot justify high rubric scores.
  const ceiling = avgAnswerWords < 10 ? 45 : avgAnswerWords < 20 ? 70 : 100;
  const rubricScores = {} as InterviewReport["rubricScores"];
  for (const k of RUBRIC_KEYS) {
    rubricScores[k] = Math.min(ceiling, params.rubricScores[k]);
  }

  let contentScore = RUBRIC_KEYS.reduce(
    (acc, k) => acc + rubricScores[k] * INTERVIEW_RUBRIC_WEIGHTS[k],
    0
  );

  // Keep the headline score consistent with the per-question evidence.
  if (questionScores.length > 0) {
    const meanQ = (questionScores.reduce((a, b) => a + b, 0) / questionScores.length) * 10;
    if (Math.abs(contentScore - meanQ) > 20) contentScore = (contentScore + meanQ) / 2;
  }
  contentScore = Math.round(Math.max(0, Math.min(100, contentScore)));

  const totalScore = Math.round(
    contentScore * OVERALL_SCORE_WEIGHTS.content +
      communicationScore * OVERALL_SCORE_WEIGHTS.communication
  );

  const readinessLevel =
    totalScore >= 85
      ? "Xuất sắc"
      : totalScore >= 72
      ? "Sẵn sàng"
      : totalScore >= 58
      ? "Cần luyện thêm"
      : "Cần bổ sung nền tảng";

  return { rubricScores, contentScore, totalScore, readinessLevel };
}
