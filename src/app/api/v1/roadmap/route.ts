import { NextRequest, NextResponse } from "next/server";
import { callLLMJson, pickModel } from "@/core/ai/llm-client";
import { buildRoadmapSystemPrompt, buildRoadmapUserPrompt, sanitizeRoadmap } from "@/core/ai/roadmap-gen";
import { IT_TRACKS } from "@/config/tracks";
import { sanitizeStudyContext } from "@/core/cv/study-context";
import type { AIConfig, CareerLevel, ITTrackId } from "@/types";

export const maxDuration = 90;

const LEVELS = ["Intern", "Fresher", "Junior", "Middle", "Senior"];

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      track: ITTrackId;
      level: CareerLevel;
      missingSkills?: string[];
      cv?: unknown;
      aiConfig?: AIConfig;
    };
    if (!(body.track in IT_TRACKS) || !LEVELS.includes(body.level)) {
      return NextResponse.json({ error: "bad_request" }, { status: 400 });
    }
    const missing = sanitizeStudyContext({ gaps: body.missingSkills })?.gaps ?? [];
    const cv = sanitizeStudyContext(body.cv);
    const ai = body.aiConfig ?? ({} as Partial<AIConfig>);

    const out = await callLLMJson(
      {
        systemPrompt: buildRoadmapSystemPrompt(),
        userPrompt: buildRoadmapUserPrompt(body.track, body.level, missing, cv),
        provider: ai.provider,
        apiKey: ai.apiKey,
        baseUrl: ai.baseUrl,
        model: pickModel(ai, "generate"),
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
