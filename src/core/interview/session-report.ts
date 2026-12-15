import { INTERVIEW_RUBRIC_WEIGHTS } from "@/config/rubrics";
import { computeSpeechMetrics } from "@/core/speech/metrics";
import type { EvaluationStatus, InterviewConfig, InterviewReport, QuestionEvaluation } from "@/types";
import { competencyFramework, LEVEL_RANK } from "./competencies";
import type { InterviewState } from "./orchestrator";

const mean = (items: number[]) => items.length ? items.reduce((sum, n) => sum + n, 0) / items.length : 0;
const round = (n: number) => Math.round(n);
const rubricKeys = Object.keys(INTERVIEW_RUBRIC_WEIGHTS) as (keyof InterviewReport["rubricScores"])[];
const criteriaWeights: Record<string, number> = {
  ...INTERVIEW_RUBRIC_WEIGHTS, completeness: 0.15, reasoning: 0.12, consistency: 0.08,
};

function combinedStatus(statuses: EvaluationStatus[], scored: number): EvaluationStatus {
  if (scored) return statuses.every((status) => status === "ASSESSED") ? "ASSESSED" : "PARTIALLY_ASSESSED";
  if (statuses.includes("PENDING")) return "PENDING";
  if (statuses.includes("EVALUATION_FAILED")) return "EVALUATION_FAILED";
  return statuses.length ? "UNANSWERED" : "NOT_ASKED";
}

export function buildSessionReport(id: string, config: InterviewConfig, state: Pick<InterviewState, "turns">, now: number): InterviewReport {
  const vi = config.language === "vi";
  const superseded = new Set(state.turns.flatMap((turn) => turn.assessment?.supersedesAnswerId ?? []));
  const entries = state.turns.flatMap((turn, i) => {
    if (!turn.asked) return [];
    const next = state.turns[i + 1];
    const answer = next?.speaker === "user" && (!next.questionId || next.questionId === turn.asked.id) ? next : undefined;
    const assessment = answer?.assessment;
    const status: EvaluationStatus = assessment?.status ?? answer?.evaluationStatus ??
      (assessment?.source === "unavailable" ? "EVALUATION_FAILED" : assessment?.score != null
        ? assessment.intent === "partial" ? "PARTIALLY_ASSESSED" : "ASSESSED" : "UNANSWERED");
    return [{ question: turn.asked, answer, assessment, status }];
  });
  const graded = entries.flatMap((item) => item.answer && item.assessment?.score != null && !superseded.has(item.answer.id)
    ? [{ ...item, answer: item.answer, assessment: item.assessment, score: item.assessment.score }] : []);
  const questionEvaluations: QuestionEvaluation[] = entries.map(({ question, assessment, answer, status }) => ({
    question: question.prompt, userAnswer: answer?.text ?? "", status,
    score: assessment?.score ?? null, technicalAccuracy: assessment?.criteria.technicalAccuracy ?? 0,
    depth: assessment?.criteria.knowledgeDepth ?? 0, clarity: assessment?.criteria.communication ?? 0,
    feedback: assessment?.feedback ?? "", evidence: assessment?.evidence.join(" · ") ?? "",
    improvedAnswer: assessment?.referenceAnswer || question.suggestedAnswer || (assessment?.score != null ? question.keyPoints.join(" · ") : ""),
    improvement: assessment?.improvement || assessment?.missingPoints[0],
    failureReason: assessment?.failureReason, skipped: assessment?.intent === "skip",
    topic: question.topic, assisted: assessment?.assisted ?? question.assisted, scored: assessment?.score != null,
    excluded: !!answer && superseded.has(answer.id),
    correctPoints: assessment?.correctPoints, missingPoints: assessment?.missingPoints,
    misconceptions: assessment?.misconceptions, criteria: assessment?.criteria,
  }));
  const knownTopics = ["technical", "hybrid", "system_design", "resume"].includes(config.type)
    ? competencyFramework(config.track, config.language, LEVEL_RANK[config.level]).map((q) => q.topic) : [];
  const topicLabels = new Set([...knownTopics, ...entries.flatMap(({ question }) => question.topic ?? [])]);
  const topics = Array.from(topicLabels, (topic) => {
    const independent = graded.filter(({ question, assessment }) => question.topic === topic && !assessment.assisted);
    const assisted = graded.filter(({ question, assessment }) => question.topic === topic && assessment.assisted);
    const scores = independent.length ? independent : assisted;
    const statuses = entries.filter((row) => row.question.topic === topic && !(row.answer && superseded.has(row.answer.id))).map((row) => row.status);
    return { topic, score: scores.length ? round(mean(scores.map((item) => item.score)) * 10) : null,
      observed: independent.length, assisted: assisted.length, status: combinedStatus(statuses, scores.length) };
  });

  const independent = graded.filter(({ assessment }) => !assessment.assisted);
  const counted = independent.length ? independent : graded;
  // Give each main competency question equal weight even when the interviewer probes it twice.
  const grouped = new Map<string, typeof independent>();
  for (const item of counted) {
    const group = grouped.get(item.question.id) ?? [];
    group.push(item);
    grouped.set(item.question.id, group);
  }
  const independentGroups = [...grouped.values()];
  const availableCriteria = [...new Set(counted.flatMap(({ assessment }) => Object.keys(assessment.criteria)))];
  const criterionScores = Object.fromEntries(availableCriteria.map((key) => [
    key, round(mean(independentGroups.flatMap((group) => {
      const scores = group.flatMap(({ assessment }) => Object.entries(assessment.criteria).flatMap(([name, score]) => name === key ? [score] : []));
      return scores.length ? [mean(scores)] : [];
    })) * 10),
  ]));
  const rubricScores = Object.fromEntries(rubricKeys.map((key) => {
    return [key, criterionScores[key] ?? 0];
  })) as InterviewReport["rubricScores"];
  const communicationScore = rubricScores.communication;
  const weighted = (criteria: string[]) => {
    const denominator = criteria.reduce((sum, key) => sum + criteriaWeights[key], 0);
    return denominator ? round(criteria.reduce((sum, key) => sum + criterionScores[key] * criteriaWeights[key], 0) / denominator) : 0;
  };
  const contentScore = weighted(availableCriteria.filter((key) => key !== "communication"));
  const totalScore = weighted(availableCriteria);
  const readinessLevel = totalScore >= 85 ? "Xuất sắc" : totalScore >= 72 ? "Sẵn sàng" : totalScore >= 58 ? "Cần luyện thêm" : "Cần bổ sung nền tảng";
  const speechMetrics = computeSpeechMetrics(state.turns, config.language);
  speechMetrics.communicationScore = communicationScore;
  const strengths = [...new Set(independent.flatMap(({ assessment }) => assessment.correctPoints))].slice(0, 6);
  const weaknesses = [...new Set(independent.flatMap(({ assessment }) => [...assessment.misconceptions, ...assessment.missingPoints]))].slice(0, 6);
  const weakerTopics = topics.filter((t) => t.score !== null && t.score < 75).sort((a, b) => a.score! - b.score!);
  const topicsToPractice = [...weakerTopics.map((t) => t.topic), ...topics.filter((t) => t.score === null).map((t) => t.topic)].slice(0, 4);
  const nextSteps = weakerTopics.slice(0, 4).map(({ topic }) => {
    const point = independent.find(({ question, assessment }) => question.topic === topic &&
      (assessment.misconceptions.length || assessment.missingPoints.length))?.assessment;
    const gap = point?.misconceptions[0] || point?.missingPoints[0];
    return vi ? `Ôn ${topic}${gap ? ` theo phản hồi “${gap}”` : ""}, rồi tự giải một tình huống và nêu cách kiểm chứng.`
      : `Review ${topic}${gap ? ` using the feedback “${gap}”` : ""}, then work through a scenario and explain how to verify your approach.`;
  });
  const publicConfig = { ...config, candidateProfile: undefined, extraQuestions: undefined, recentQuestions: undefined, cvSkills: undefined, jdText: undefined };
  const coverage = { assessed: topics.filter((topic) => topic.score !== null).length,
    asked: topics.filter((topic) => topic.status !== "NOT_ASKED").length, total: topics.length };
  const statuses = entries.filter((row) => !(row.answer && superseded.has(row.answer.id))).map((row) => row.status);
  const provisional = coverage.assessed < coverage.total || independentGroups.length < 2 || statuses.some((status) => status !== "ASSESSED");
  return {
    sessionId: id, config: publicConfig, createdAt: new Date(now).toISOString(), transcript: state.turns,
    totalScore, contentScore, communicationScore, rubricScores, readinessLevel, speechMetrics,
    starChecklist: { situation: false, task: false, action: false, result: false },
    strengths, weaknesses, nextSteps, questionEvaluations,
    competencyResults: { topics, topicsToPractice, availableCriteria, criterionScores, assessed: graded.length,
      unassessed: statuses.filter((status) => status === "EVALUATION_FAILED").length, noScore: !counted.length,
      status: provisional && counted.length ? "PARTIALLY_ASSESSED" : combinedStatus(statuses, counted.length),
      coverage, provisional, assistedOnly: !independent.length && !!graded.length },
    engineUsed: graded.find(({ assessment }) => assessment.engine)?.assessment.engine ?? "smart-fallback",
  };
}
