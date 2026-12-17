import { NextRequest, NextResponse } from "next/server";
import { callLLMJson, pickModel } from "@/core/ai/llm-client";
import { buildChallengeSystemPrompt, buildChallengeUserPrompt, DIFFICULTIES, sanitizeChallenge, type Difficulty } from "@/core/ai/challenge-gen";
import { verifyChallenge } from "@/core/ai/challenge-verify";
import { IT_TRACKS } from "@/config/tracks";
import type { AIConfig, CodingChallenge, ITTrackId } from "@/types";

export const maxDuration = 120;

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { track: ITTrackId; difficulty: Difficulty; existing?: string[]; aiConfig?: AIConfig };
    if (!(body.track in IT_TRACKS) || !DIFFICULTIES.includes(body.difficulty)) {
      return NextResponse.json({ error: "bad_request" }, { status: 400 });
    }
    const existing = (body.existing ?? []).filter((s) => typeof s === "string").map((s) => s.slice(0, 80)).slice(0, 12);
    const ai = body.aiConfig ?? ({} as Partial<AIConfig>);
    const id = `ai-cc-${Date.now()}`;

    // The model's tests can be wrong, so allow a couple of tries and keep only verified ones.
    for (let attempt = 0; attempt < 3; attempt++) {
      const out = await callLLMJson<CodingChallenge>(
        {
          systemPrompt: buildChallengeSystemPrompt(),
          userPrompt: buildChallengeUserPrompt(body.track, body.difficulty, existing),
          provider: ai.provider,
          apiKey: ai.apiKey,
          baseUrl: ai.baseUrl,
          model: pickModel(ai, "generate"),
          temperature: 0.6,
          timeoutMs: 90000,
        },
        (raw) => sanitizeChallenge(raw, body.track, body.difficulty, id)
      );
      if (!out.ok) {
        if (attempt === 2) return NextResponse.json({ error: out.reason }, { status: 502 });
        continue;
      }
      const verified = verifyChallenge(out.data);
      if (verified) return NextResponse.json({ challenge: verified, engineUsed: out.engineUsed });
    }
    return NextResponse.json({ error: "unverified" }, { status: 502 });
  } catch (err) {
    console.error("Challenge generation error:", err);
    return NextResponse.json({ error: "server_error" }, { status: 500 });
  }
}
