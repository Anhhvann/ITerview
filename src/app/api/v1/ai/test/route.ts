import { NextRequest, NextResponse } from "next/server";
import { callLLMDetailed, pickModel } from "@/core/ai/llm-client";
import type { AIConfig, AITask } from "@/types";

export const maxDuration = 180;

/** Connection check for the AI settings: runs one tiny prompt with the same resolution the app uses. */
export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => ({}))) as { aiConfig?: Partial<AIConfig>; task?: AITask };
  const ai = body.aiConfig ?? {};
  const started = Date.now();
  const out = await callLLMDetailed({
    systemPrompt: "Trả lời cực ngắn bằng tiếng Việt.",
    userPrompt: "Nói 'OK' nếu bạn nghe rõ.",
    provider: ai.provider,
    apiKey: ai.apiKey,
    baseUrl: ai.baseUrl,
    model: pickModel(ai, body.task ?? "interview"),
    maxOutputTokens: 30,
    timeoutMs: 60000,
  });
  const ms = Date.now() - started;
  if (!out.ok) return NextResponse.json({ ok: false, reason: out.reason, ms });
  return NextResponse.json({ ok: true, engine: out.result.engineUsed, reply: out.result.text.slice(0, 80), ms });
}
