import { NextRequest, NextResponse } from "next/server";
import { callLLMJson, pickModel } from "@/core/ai/llm-client";
import { IT_TRACKS } from "@/config/tracks";
import type { AIConfig, CareerLevel, ITTrackId } from "@/types";

export const runtime = "nodejs";
export const maxDuration = 45;

export interface StudyCheckResult {
  score: number;
  mastery: "needs_review" | "good" | "mastered";
  coveredConcepts: string[];
  missingConcepts: string[];
  coachFeedback: string;
  polishedAnswer: string;
}

function heuristicCheck(input: {
  userAttempt: string;
  keyConcepts: string[];
  scenarioAnswer: string;
  summary: string;
}): StudyCheckResult {
  const text = input.userAttempt.trim().toLowerCase();
  const words = text.split(/\s+/).filter(Boolean).length;

  const covered: string[] = [];
  const missing: string[] = [];

  for (const concept of input.keyConcepts) {
    const tokens = concept
      .toLowerCase()
      .split(/[\s/&,()]+/)
      .filter((t) => t.length >= 2);
    const hit = tokens.some((tok) => text.includes(tok));
    if (hit) covered.push(concept);
    else missing.push(concept);
  }

  const conceptRatio = input.keyConcepts.length > 0 ? covered.length / input.keyConcepts.length : 0.5;
  const lengthScore = Math.min(1, words / 35);
  const rawScore = Math.round(conceptRatio * 65 + lengthScore * 35);
  const score = Math.max(15, Math.min(95, words < 8 ? 25 : rawScore));

  const mastery: StudyCheckResult["mastery"] =
    score >= 75 ? "mastered" : score >= 50 ? "good" : "needs_review";

  const coachFeedback =
    words < 12
      ? "Câu giải thích của bạn còn quá ngắn. Hãy thử diễn đạt đầy đủ bản chất, lý do tồn tại và 1 ví dụ thực tế theo phương pháp Feynman."
      : missing.length > 0
        ? `Bạn đã chạm tới ${covered.length}/${input.keyConcepts.length} ý cốt lõi. Hãy bổ sung thêm về: ${missing.slice(0, 3).join(", ")} và nêu rõ trade-off khi trả lời phỏng vấn.`
        : "Rất tốt! Bạn đã bao quát đầy đủ các khái niệm chính bằng ngôn ngữ rõ ràng. Hãy thử vào phòng Mock AI để luyện phản xạ hỏi xoáy.";

  return {
    score,
    mastery,
    coveredConcepts: covered,
    missingConcepts: missing,
    coachFeedback,
    polishedAnswer: input.scenarioAnswer || input.summary,
  };
}

function sanitizeResult(raw: unknown): StudyCheckResult | null {
  const o = raw as Record<string, unknown> | null;
  if (!o || typeof o !== "object") return null;
  const score = Math.max(0, Math.min(100, Math.round(Number(o.score) || 0)));
  const mastery =
    o.mastery === "mastered" || o.mastery === "good" || o.mastery === "needs_review"
      ? o.mastery
      : score >= 75
        ? "mastered"
        : score >= 50
          ? "good"
          : "needs_review";
  const strArr = (v: unknown) =>
    Array.isArray(v)
      ? v.filter((x): x is string => typeof x === "string").map((x) => x.trim().slice(0, 80)).filter(Boolean).slice(0, 6)
      : [];
  const coachFeedback = typeof o.coachFeedback === "string" ? o.coachFeedback.trim().slice(0, 600) : "";
  const polishedAnswer = typeof o.polishedAnswer === "string" ? o.polishedAnswer.trim().slice(0, 900) : "";
  if (!coachFeedback) return null;
  return {
    score,
    mastery,
    coveredConcepts: strArr(o.coveredConcepts),
    missingConcepts: strArr(o.missingConcepts),
    coachFeedback,
    polishedAnswer,
  };
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      lessonTitle: string;
      summary: string;
      keyConcepts: string[];
      scenarioQuestion?: string;
      scenarioAnswer?: string;
      userAttempt: string;
      mode?: "feynman" | "scenario";
      track: ITTrackId;
      level: CareerLevel;
      aiConfig?: AIConfig;
    };

    const attempt = (body.userAttempt ?? "").trim();
    if (attempt.length < 5) {
      return NextResponse.json({ error: "too_short" }, { status: 400 });
    }

    const keyConcepts = Array.isArray(body.keyConcepts)
      ? body.keyConcepts.filter((x): x is string => typeof x === "string").slice(0, 8)
      : [];
    const trackName = IT_TRACKS[body.track]?.name ?? body.track;
    const ai = body.aiConfig ?? ({} as Partial<AIConfig>);

    const systemPrompt = `Bạn là Mentor chấm bài ôn tập theo phương pháp Feynman & Active Recall cho ứng viên IT (${trackName} - ${body.level}).
Hãy đánh giá phần tự giải thích của học viên bằng tiếng Việt. Chỉ ra họ đã hiểu đúng ý nào, còn thiếu khái niệm gì và gợi ý cách trả lời gãy gọn khi đi phỏng vấn thật.
Trả về DUY NHẤT JSON:
{
  "score": 0-100,
  "mastery": "needs_review" | "good" | "mastered",
  "coveredConcepts": ["các ý đã nói đúng"],
  "missingConcepts": ["các ý còn thiếu hoặc nói mơ hồ"],
  "coachFeedback": "nhận xét trực diện, khích lệ và chỉ rõ chỗ cần sửa",
  "polishedAnswer": "câu trả lời mẫu chuẩn phỏng vấn (3-4 câu súc tích)"
}`;

    const userPrompt = `Bài học: ${body.lessonTitle}
Tóm tắt chuẩn: ${body.summary}
Các khái niệm cốt lõi: ${keyConcepts.join(", ")}
${body.mode === "scenario" && body.scenarioQuestion ? `Câu hỏi tình huống: ${body.scenarioQuestion}\nHướng xử lý chuẩn: ${body.scenarioAnswer ?? ""}` : ""}
Phần tự giải thích của học viên:
"""
${attempt.slice(0, 2000)}
"""`;

    const out = await callLLMJson<StudyCheckResult>(
      {
        systemPrompt,
        userPrompt,
        provider: ai.provider,
        apiKey: ai.apiKey,
        baseUrl: ai.baseUrl,
        model: pickModel(ai, "generate"),
        temperature: 0.3,
        timeoutMs: 25_000,
      },
      sanitizeResult
    );

    if (out.ok) {
      return NextResponse.json({ result: out.data, engineUsed: out.engineUsed });
    }

    const fallback = heuristicCheck({
      userAttempt: attempt,
      keyConcepts,
      scenarioAnswer: body.scenarioAnswer ?? "",
      summary: body.summary ?? "",
    });
    return NextResponse.json({ result: fallback, engineUsed: "concept-rubric" });
  } catch (err) {
    console.error("Study check error:", err);
    return NextResponse.json({ error: "server_error" }, { status: 500 });
  }
}
