import { NextRequest, NextResponse } from "next/server";
import { buildFallbackInterviewReport } from "@/core/ai/fallback-engine";
import { callLLMJson, pickModel } from "@/core/ai/llm-client";
import { asString, asStringArray, isRecord } from "@/core/ai/json-tools";
import { CAREER_LEVELS, IT_TRACKS } from "@/config/tracks";
import { redactContact } from "@/core/cv/profile";
import { gradeSavedAnswer, type AskedQuestion } from "@/core/interview/orchestrator";
import { buildSessionReport } from "@/core/interview/session-report";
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

async function regradeTurn(body: Record<string, unknown>) {
  const { config, question, answer } = body;
  if (!isRecord(config) || !isRecord(question) || !isRecord(answer) ||
    typeof config.track !== "string" || !Object.hasOwn(IT_TRACKS, config.track) ||
    !CAREER_LEVELS.some((level) => level.id === config.level) ||
    (config.language !== "en" && config.language !== "vi") ||
    typeof question.id !== "string" || typeof answer.id !== "string" ||
    typeof answer.text !== "string" || !answer.text.trim() || answer.text.length > 4000) {
    return NextResponse.json({ error: "invalid_answer" }, { status: 400 });
  }
  const prompt = redactContact(asString(question.prompt, 500));
  if (!prompt) return NextResponse.json({ error: "invalid_question" }, { status: 400 });
  const kind = ["theory", "scenario", "troubleshooting", "experience"].find((value) => value === question.kind) as AskedQuestion["kind"];
  const asked: AskedQuestion = {
    id: question.id.slice(0, 90), text: prompt, prompt,
    source: question.source === "cv" ? "cv" : "bank", kind, strategy: "ACKNOWLEDGE",
    assisted: question.assisted === true, keyPoints: asStringArray(question.keyPoints, 5, 160).map(redactContact),
    followups: [], commonMistakes: [],
  };
  const turn: InterviewTurn = {
    id: answer.id.slice(0, 90), speaker: "user", text: answer.text, phase: "MAIN_QUESTION", timestamp: "",
  };
  const candidateAi = isRecord(body.aiConfig) ? body.aiConfig : {};
  const ai: Partial<AIConfig> = {
    provider: (["auto", "local", "gemini", "groq", "openai"] as const).find((provider) => provider === candidateAi.provider),
    apiKey: asString(candidateAi.apiKey, 1000), baseUrl: asString(candidateAi.baseUrl, 500), model: pickModel({ model: asString(candidateAi.model, 200), taskModels: isRecord(candidateAi.taskModels) ? candidateAi.taskModels as AIConfig["taskModels"] : undefined }, "interview"),
  };
  const result = await gradeSavedAnswer(config as unknown as InterviewConfig, asked, turn, ai);
  if (!result.ok) return NextResponse.json({ error: result.reason }, { status: 503 });
  return NextResponse.json({ assessment: { ...result.data, engine: result.engineUsed } });
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      sessionId: string;
      config: InterviewConfig;
      transcript: InterviewTurn[];
      aiConfig?: AIConfig;
      mode?: string;
    };

    if (body.mode === "retry_unavailable_turn" && isRecord(body)) return await regradeTurn(body);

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

    const incomplete = (reason: string) => {
      const turns = transcript.map((turn, index): InterviewTurn => {
        const prior = transcript[index - 1];
        if (turn.speaker === "user" && prior?.speaker === "ai") return {
          ...turn, questionId: prior.questionId ?? prior.id, evaluationStatus: "EVALUATION_FAILED",
          assessment: { version: 1, answerId: turn.id, questionId: prior.questionId ?? prior.id, intent: "answer",
            source: "unavailable", status: "EVALUATION_FAILED", failureReason: reason, score: null, criteria: {}, evidence: [],
            correctPoints: [], missingPoints: [], misconceptions: [], feedback: "", assisted: false,
            nextAction: "ACKNOWLEDGE", difficultyAdjustment: "KEEP" },
        };
        if (turn.speaker !== "ai" || turn.phase === "COMPLETED") return turn;
        const ref = matchQuestion(turn.text, plan);
        const id = turn.questionId ?? turn.id;
        return { ...turn, questionId: id, asked: { ...ref, id, text: turn.text, prompt: turn.text,
          source: ref?.source ?? "generic", keyPoints: ref?.keyPoints ?? [], followups: [], commonMistakes: [],
          strategy: "ACKNOWLEDGE", assisted: false } };
      });
      return NextResponse.json({ ...buildSessionReport(sessionId, config, { turns }, Date.now()), integrityFlags,
        degradedReason: reason } satisfies InterviewReportV2);
    };

    if (pairs.length === 0) {
      return incomplete("no_answers");
    }

    const graded = await callLLMJson(
      {
        systemPrompt: buildDebriefSystemPrompt(config),
        userPrompt: buildDebriefUserPrompt(pairs),
        provider: aiConfig?.provider,
        apiKey: aiConfig?.apiKey,
        baseUrl: aiConfig?.baseUrl,
        model: pickModel(aiConfig, "interview"),
        temperature: 0.1,
        timeoutMs: 80000,
      },
      sanitizeDebrief
    );

    if (!graded.ok) {
      return incomplete(graded.reason);
    }

    const out = graded.data;

    if (!out.evaluations.size) return incomplete("invalid_json");
    const questionEvaluations: QuestionEvaluation[] = pairs.map((p) => {
      const fromModel = out.evaluations.get(p.index);
      return {
        question: p.question,
        userAnswer: p.answer,
        ...(fromModel ? { ...guardQuestionEvaluation(fromModel, p.answer), status: "ASSESSED" as const } : {
          score: null, technicalAccuracy: 0, depth: 0, clarity: 0,
          feedback: "", evidence: "", improvedAnswer: "", status: "EVALUATION_FAILED" as const,
        }),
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
      questionScores: questionEvaluations.flatMap((q) => q.score ?? []),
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
      strengths: out.strengths,
      weaknesses: out.weaknesses,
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
