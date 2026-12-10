import { NextRequest, NextResponse } from "next/server";
import { buildFallbackInterviewTurn } from "@/core/ai/fallback-engine";
import { callLLMDetailed, callLLMJson } from "@/core/ai/llm-client";
import {
  buildInterviewerSystemPromptV2,
  buildSpeakUserPrompt,
  buildTurnBrainSystemPrompt,
  buildTurnBrainUserPrompt,
} from "@/core/ai/prompts-v2";
import {
  buildQuestionPlan,
  currentQuestion,
  nextQuestion,
  PlannedQuestion,
} from "@/core/interview/planner";
import {
  TurnEval,
  coversQuestion,
  decideNextStep,
  fallbackClosingReply,
  fallbackNextReply,
  fallbackProbeReply,
  heuristicEvaluate,
  sanitizeTurnBrain,
} from "@/core/interview/turn-engine";
import {
  AIConfig,
  InterviewConfig,
  InterviewPhase,
  InterviewTurn,
} from "@/types";

export const maxDuration = 60;

type Engine = string;

interface TurnResponse {
  reply: string;
  nextPhase: InterviewPhase;
  nextMainQuestionIndex: number;
  nextFollowUpCount: number;
  isFollowUp: boolean;
  engineUsed: Engine;
  evaluation?: TurnEval;
  questionId?: string;
}

/** With a full CV the panel writes its own CV-grounded question; the plan question is only a topic hint. */
const panelFree = (config: InterviewConfig, text: string) =>
  config.type === "resume" && Boolean(config.cvText) && text.includes("?") && text.length > 20;

const clean = (s: string) => s.replace(/[*#`]/g, "").replace(/\s+/g, " ").trim();

/** One short spoken line from the interviewer persona; null if the LLM is unavailable. */
async function speak(
  config: InterviewConfig,
  history: InterviewTurn[],
  directive: string,
  ai: Partial<AIConfig>
): Promise<{ text: string; engine: Engine } | null> {
  const r = await callLLMDetailed({
    systemPrompt: buildInterviewerSystemPromptV2(config),
    userPrompt: buildSpeakUserPrompt(history, directive),
    provider: ai.provider,
    apiKey: ai.apiKey,
    baseUrl: ai.baseUrl,
    model: ai.model,
    temperature: 0.6,
    timeoutMs: 25000,
  });
  if (!r.ok) return null;
  const text = clean(r.result.text);
  return text.length > 10 ? { text, engine: r.result.engineUsed } : null;
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      config: InterviewConfig;
      history: InterviewTurn[];
      currentPhase: InterviewPhase;
      mainQuestionIndex: number;
      followUpCount: number;
      aiConfig?: AIConfig;
    };

    const { config, history, currentPhase, mainQuestionIndex, followUpCount, aiConfig } = body;
    const ai: Partial<AIConfig> = aiConfig ?? {};
    const plan = buildQuestionPlan(config);

    // ---- 1. Greeting -------------------------------------------------------
    if (history.length === 0 || currentPhase === "GREETING") {
      const fb = buildFallbackInterviewTurn({
        config,
        history,
        currentPhase,
        mainQuestionIndex,
        followUpCount,
      });
      const spoken = await speak(
        config,
        history,
        "Chào ứng viên, tự giới thiệu ngắn theo vai của bạn, rồi mời họ giới thiệu bản thân và dự án kỹ thuật tự hào nhất.",
        ai
      );
      return NextResponse.json({
        ...fb,
        reply: spoken?.text ?? fb.reply,
        engineUsed: spoken?.engine ?? "smart-fallback",
      } satisfies TurnResponse);
    }

    const lastUser = [...history].reverse().find((t) => t.speaker === "user");
    const answer = lastUser?.text ?? "";
    const inMain = currentPhase === "MAIN_QUESTION" || currentPhase === "FOLLOW_UP";
    const closing = mainQuestionIndex >= config.questionCount;

    // ---- 2. Not answering a main question yet (intro etc.): ask the next one ---
    if (!inMain) {
      if (closing) {
        const spoken = await speak(
          config,
          history,
          "Cảm ơn ứng viên ngắn gọn, nói buổi phỏng vấn đã đủ câu hỏi và mời họ bấm Kết thúc để xem báo cáo.",
          ai
        );
        return NextResponse.json({
          reply: spoken?.text ?? fallbackClosingReply(config),
          nextPhase: "COMPLETED",
          nextMainQuestionIndex: mainQuestionIndex,
          nextFollowUpCount: 0,
          isFollowUp: false,
          engineUsed: spoken?.engine ?? "smart-fallback",
        } satisfies TurnResponse);
      }
      const next = nextQuestion(plan, mainQuestionIndex)!;
      const spoken = await speak(
        config,
        history,
        `Ghi nhận câu trả lời của ứng viên bằng một câu rất ngắn, rồi hỏi câu sau (${config.type === "resume" && config.cvText ? "đây chỉ là chủ đề gợi ý, KHÔNG chép lại câu này: hãy tự soạn câu hỏi hoàn toàn mới, nêu rõ một chi tiết cụ thể trong CV (tên dự án, công nghệ hoặc con số) và gắn với điều ứng viên vừa nói" : "giữ đúng ý, diễn đạt tự nhiên"}): "${next.text}"`,
        ai
      );
      const reply =
        spoken && (panelFree(config, spoken.text) || coversQuestion(spoken.text, next.text))
          ? spoken.text
          : fallbackNextReply(config, mainQuestionIndex, next);
      return NextResponse.json({
        reply,
        nextPhase: "MAIN_QUESTION",
        nextMainQuestionIndex: mainQuestionIndex + 1,
        nextFollowUpCount: 0,
        isFollowUp: false,
        engineUsed: spoken?.engine ?? "smart-fallback",
        questionId: next.id,
      } satisfies TurnResponse);
    }

    // ---- 3. Answering a main question: evaluate, then let code decide ------------
    const asked: PlannedQuestion | null = currentQuestion(plan, mainQuestionIndex);
    const next: PlannedQuestion | null = closing ? null : nextQuestion(plan, mainQuestionIndex);

    const brain = await callLLMJson(
      {
        systemPrompt: buildTurnBrainSystemPrompt(config),
        userPrompt: buildTurnBrainUserPrompt({
          history,
          question: {
            text: asked?.text ?? "(câu hỏi trước đó)",
            keyPoints: asked?.keyPoints ?? [],
            commonMistakes: asked?.commonMistakes ?? [],
          },
          candidateAnswer: answer,
          nextQuestionText: next?.text ?? null,
          closing,
        }),
        provider: ai.provider,
        apiKey: ai.apiKey,
        baseUrl: ai.baseUrl,
        model: ai.model,
        temperature: 0.4,
        timeoutMs: 45000,
      },
      (raw) => sanitizeTurnBrain(raw, answer)
    );

    const evaluation = brain.ok ? brain.data.evaluation : heuristicEvaluate(answer, asked);
    const engineUsed: Engine = brain.ok ? brain.engineUsed : "smart-fallback";

    const step = decideNextStep({
      evaluation,
      followUpCount,
      pressure: config.pressure,
    });

    if (step === "probe") {
      const spoken = brain.ok ? brain.data.probeReply : "";
      return NextResponse.json({
        reply: spoken.length > 10 ? spoken : fallbackProbeReply(config, evaluation, asked),
        nextPhase: "FOLLOW_UP",
        nextMainQuestionIndex: mainQuestionIndex,
        nextFollowUpCount: followUpCount + 1,
        isFollowUp: true,
        engineUsed,
        evaluation,
        questionId: asked?.id,
      } satisfies TurnResponse);
    }

    if (closing || !next) {
      const spoken = brain.ok ? brain.data.nextReply : "";
      return NextResponse.json({
        reply: spoken.length > 10 ? spoken : fallbackClosingReply(config),
        nextPhase: "COMPLETED",
        nextMainQuestionIndex: mainQuestionIndex,
        nextFollowUpCount: 0,
        isFollowUp: false,
        engineUsed,
        evaluation,
        questionId: asked?.id,
      } satisfies TurnResponse);
    }

    const spoken = brain.ok ? brain.data.nextReply : "";
    return NextResponse.json({
      reply:
        spoken.length > 10 && (panelFree(config, spoken) || coversQuestion(spoken, next.text))
          ? spoken
          : fallbackNextReply(config, mainQuestionIndex, next),
      nextPhase: "MAIN_QUESTION",
      nextMainQuestionIndex: mainQuestionIndex + 1,
      nextFollowUpCount: 0,
      isFollowUp: false,
      engineUsed,
      evaluation,
      questionId: next.id,
    } satisfies TurnResponse);
  } catch (err) {
    console.error("Interview turn error:", err);
    return NextResponse.json(
      { error: "Lỗi xử lý lượt phỏng vấn." },
      { status: 500 }
    );
  }
}
