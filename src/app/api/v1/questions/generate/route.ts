import { NextRequest, NextResponse } from "next/server";
import { callLLMJson, pickModel } from "@/core/ai/llm-client";
import { buildQuestionGenSystemPrompt, buildQuestionGenUserPrompt, sanitizeGeneratedQuestions } from "@/core/ai/question-gen";
import { IT_TRACKS } from "@/config/tracks";
import { sanitizeStudyContext } from "@/core/cv/study-context";
import { pickSeeds } from "@/core/seeds/seed-bank";
import type { AIConfig, CareerLevel, ITTrackId, QuestionKind } from "@/types";

export const maxDuration = 90;

const LEVELS = ["Intern", "Fresher", "Junior", "Middle", "Senior"];
const KINDS = ["technical", "scenario", "behavioral", "mcq"];

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      track: ITTrackId;
      level: CareerLevel;
      kind?: QuestionKind;
      count?: number;
      existing?: string[];
      cv?: unknown;
      aiConfig?: AIConfig;
    };
    if (!(body.track in IT_TRACKS) || !LEVELS.includes(body.level) || (body.kind && !KINDS.includes(body.kind))) {
      return NextResponse.json({ error: "bad_request" }, { status: 400 });
    }
    const count = Math.max(3, Math.min(8, Math.round(Number(body.count)) || 6));
    const existing = (body.existing ?? []).filter((s) => typeof s === "string").map((s) => s.slice(0, 120)).slice(0, 12);
    const ai = body.aiConfig ?? ({} as Partial<AIConfig>);
    const stamp = Date.now();

    const out = await callLLMJson(
      {
        systemPrompt: buildQuestionGenSystemPrompt(),
        userPrompt: buildQuestionGenUserPrompt({ track: body.track, level: body.level, kind: body.kind, count, existing, cv: sanitizeStudyContext(body.cv),
          seeds: pickSeeds({ track: body.track, level: body.level, behavioral: body.kind === "behavioral", count: 4 }).map((q) => q.question.slice(0, 220)) }),
        provider: ai.provider,
        apiKey: ai.apiKey,
        baseUrl: ai.baseUrl,
        model: pickModel(ai, "generate"),
        temperature: 0.7,
        timeoutMs: 80000,
      },
      (raw) => sanitizeGeneratedQuestions(raw, body.track, body.level, stamp)
    );
    if (!out.ok) return NextResponse.json({ error: out.reason }, { status: 502 });
    return NextResponse.json({ questions: out.data, engineUsed: out.engineUsed });
  } catch (err) {
    console.error("Question generation error:", err);
    return NextResponse.json({ error: "server_error" }, { status: 500 });
  }
}
