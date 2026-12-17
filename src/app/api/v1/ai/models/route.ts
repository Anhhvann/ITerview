import { NextRequest, NextResponse } from "next/server";
import { openAiCompatibleTarget } from "@/core/ai/llm-client";
import type { AIConfig } from "@/types";

export const maxDuration = 30;

/** Lists models the configured OpenAI-compatible endpoint (Ollama, LM Studio, Groq, OpenAI) offers. */
export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => ({}))) as { aiConfig?: Partial<AIConfig> };
  const ai = body.aiConfig ?? {};
  const target = openAiCompatibleTarget({ provider: ai.provider, apiKey: ai.apiKey, baseUrl: ai.baseUrl, model: ai.model });
  if (!target) return NextResponse.json({ ok: false, reason: "no_endpoint", models: [] });
  try {
    const res = await fetch(`${target.baseUrl}/models`, {
      headers: { Authorization: `Bearer ${target.apiKey}` },
      signal: AbortSignal.timeout(15000),
      redirect: "error",
    });
    if (!res.ok) return NextResponse.json({ ok: false, reason: `http_${res.status}`, models: [] });
    const data = (await res.json()) as { data?: { id?: string }[] };
    const models = (data.data ?? []).map((m) => m.id).filter((id): id is string => typeof id === "string").slice(0, 100).sort();
    return NextResponse.json({ ok: true, models, current: target.model });
  } catch {
    return NextResponse.json({ ok: false, reason: "network", models: [] });
  }
}
