import { NextRequest, NextResponse } from "next/server";
import { buildFallbackInterviewReport } from "@/core/ai/fallback-engine";
import { callLLMJson } from "@/core/ai/llm-client";
import {
  DebriefPair,
  buildDebriefSystemPrompt,
  buildDebriefUserPrompt,
} from "@/core/ai/prompts-v2";
import { computeCvFacts } from "@/core/cv/facts";
import {
  aggregateScores,
  guardQuestionEvaluation,
  sanitizeDebrief,
} from "@/core/interview/debrief";
import { buildQuestionPlan } from "@/core/interview/planner";
import { matchQuestion } from "@/core/interview/turn-engine";
import { computeSpeechMetrics } from "@/core/speech/metrics";
import {
  AIConfig,
  InterviewConfig,
  InterviewReport,
  InterviewTurn,
  QuestionEvaluation,
} from "@/types";

export const maxDuration = 90;

type InterviewReportV2 = InterviewReport & {
  /** Attempts to steer the grader found inside the candidate's answers. */
  integrityFlags: string[];
  /** Set when AI grading was not used. */
  degradedReason?: string;
};

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      sessionId: string;
      config: InterviewConfig;
      transcript: InterviewTurn[];
      aiConfig?: AIConfig;
    };

    const { sessionId, config, transcript, aiConfig } = body;

    const fallback = buildFallbackInterviewReport({ sessionId, config, transcript });
    const speechMetrics = computeSpeechMetrics(transcript, config.language);

    // Pair every interviewer line with the candidate answer that follows it,
    // and attach the reference key points of the matching planned question.
    const plan = buildQuestionPlan(config);
    const pairs: DebriefPair[] = [];
    for (let i = 0; i < transcript.length - 1; i++) {
      if (transcript[i].speaker === "ai" && transcript[i + 1].speaker === "user") {
        const ref = matchQuestion(transcript[i].text, plan);
        pairs.push({
          index: pairs.length + 1,
          question: transcript[i].text,
          answer: transcript[i + 1].text,
          keyPoints: ref?.keyPoints ?? [],
          commonMistakes: ref?.commonMistakes ?? [],
        });
      }
    }

    const integrityFlags = computeCvFacts(
      pairs.map((p) => p.answer).join("\n")
    ).integrityFlags;

    if (pairs.length === 0) {
      return NextResponse.json({
        ...fallback,
        integrityFlags,
        degradedReason: "no_answers",
      } satisfies InterviewReportV2);
    }

    const graded = await callLLMJson(
      {
        systemPrompt: buildDebriefSystemPrompt(config),
        userPrompt: buildDebriefUserPrompt(pairs),
        provider: aiConfig?.provider,
        apiKey: aiConfig?.apiKey,
        baseUrl: aiConfig?.baseUrl,
        model: aiConfig?.model,
        temperature: 0.1,
        timeoutMs: 80000,
      },
      sanitizeDebrief
    );

    if (!graded.ok) {
      return NextResponse.json({
        ...fallback,
        integrityFlags,
        degradedReason: graded.reason,
      } satisfies InterviewReportV2);
    }

    const out = graded.data;

    const questionEvaluations: QuestionEvaluation[] = pairs.map((p, i) => {
      const fromModel = out.evaluations.get(p.index);
      const base = fromModel ?? {
        score: Math.min(5, fallback.questionEvaluations[i]?.score ?? 5),
        technicalAccuracy: 5,
        depth: 5,
        clarity: 5,
        evidence: "",
        feedback: "Chưa nhận được đánh giá chi tiết cho câu này; điểm chỉ mang tính tham khảo.",
        improvedAnswer: "",
      };
      return {
        question: p.question,
        userAnswer: p.answer,
        ...guardQuestionEvaluation(base, p.answer),
      };
    });

    const avgAnswerWords =
      pairs.reduce((a, p) => a + p.answer.trim().split(/\s+/).filter(Boolean).length, 0) /
      pairs.length;

    // Typed answers have no measured pace/fillers, so the speech score would be
    // meaningless (and flatteringly high). Use the model's communication rubric,
    // capped by the same short-answer ceiling. For voice, never let delivery
    // outrun the content by more than 15 points.
    const isVoice = transcript.some((t) => t.speaker === "user" && t.durationSec != null);
    const ceiling = avgAnswerWords < 10 ? 45 : avgAnswerWords < 20 ? 70 : 100;
    const modelComm = Math.min(ceiling, out.rubricScores.communication);
    const communicationScore = isVoice
      ? Math.min(speechMetrics.communicationScore, modelComm + 15)
      : modelComm;
    speechMetrics.communicationScore = communicationScore;

    const agg = aggregateScores({
      rubricScores: out.rubricScores,
      questionScores: questionEvaluations.map((q) => q.score),
      communicationScore,
      avgAnswerWords,
    });

    const report: InterviewReportV2 = {
      ...fallback,
      sessionId,
      createdAt: new Date().toISOString(),
      config,
      totalScore: agg.totalScore,
      contentScore: agg.contentScore,
      communicationScore,
      readinessLevel: agg.readinessLevel,
      rubricScores: agg.rubricScores,
      starChecklist: out.starChecklist,
      speechMetrics,
      strengths: out.strengths.length > 0 ? out.strengths : fallback.strengths,
      weaknesses: out.weaknesses.length > 0 ? out.weaknesses : fallback.weaknesses,
      questionEvaluations,
      nextSteps: out.nextSteps.length > 0 ? out.nextSteps : fallback.nextSteps,
      transcript,
      engineUsed: graded.engineUsed,
      integrityFlags,
    };

    return NextResponse.json(report);
  } catch (err) {
    console.error("Evaluate interview error:", err);
    return NextResponse.json(
      { error: "Lỗi chấm điểm buổi phỏng vấn." },
      { status: 500 }
    );
  }
}
