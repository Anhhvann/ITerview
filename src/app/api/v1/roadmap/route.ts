import { NextRequest, NextResponse } from "next/server";
import { callLLMJson } from "@/core/ai/llm-client";
import { buildRoadmapSystemPrompt, buildRoadmapUserPrompt, sanitizeRoadmap } from "@/core/ai/roadmap-gen";
import { IT_TRACKS } from "@/config/tracks";
import type { AIConfig, CareerLevel, ITTrackId } from "@/types";

export const maxDuration = 90;

const LEVELS = ["Intern", "Fresher", "Junior", "Middle", "Senior"];

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      track: ITTrackId;
      level: CareerLevel;
      missingSkills?: string[];
      aiConfig?: AIConfig;
    };
    if (!(body.track in IT_TRACKS) || !LEVELS.includes(body.level)) {
      return NextResponse.json({ error: "bad_request" }, { status: 400 });
    }
    const missing = (body.missingSkills ?? []).filter((s) => typeof s === "string").map((s) => s.slice(0, 40)).slice(0, 8);
    const ai = body.aiConfig ?? ({} as Partial<AIConfig>);

    const out = await callLLMJson(
      {
        systemPrompt: buildRoadmapSystemPrompt(),
        userPrompt: buildRoadmapUserPrompt(body.track, body.level, missing),
        provider: ai.provider,
        apiKey: ai.apiKey,
        baseUrl: ai.baseUrl,
        model: ai.model,
        temperature: 0.4,
        timeoutMs: 80000,
      },
      (raw) => sanitizeRoadmap(raw, body.track, body.level)
    );
    if (!out.ok) return NextResponse.json({ error: out.reason }, { status: 502 });
    return NextResponse.json({ roadmap: out.data, engineUsed: out.engineUsed });
  } catch (err) {
    console.error("Roadmap generation error:", err);
    return NextResponse.json({ error: "server_error" }, { status: 500 });
  }
}
