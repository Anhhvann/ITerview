/**
 * Offline content builder for coding challenges: generates per track x difficulty, keeps only
 * those whose reference solution passes the tests (verifyChallenge), appends to src/data/coding-ai-seed.json.
 * Usage: npx tsx scripts/generate-seed-challenges.ts [perCombo] [track ...]
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { callLLMJson } from "@/core/ai/llm-client";
import { buildChallengeSystemPrompt, buildChallengeUserPrompt, DIFFICULTIES, sanitizeChallenge } from "@/core/ai/challenge-gen";
import { verifyChallenge } from "@/core/ai/challenge-verify";
import { CODING_CHALLENGES } from "@/data/coding-challenges";
import { IT_TRACKS } from "@/config/tracks";
import type { CodingChallenge, ITTrackId } from "@/types";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");
const FILE = "src/data/coding-ai-seed.json";

(async () => {
  const per = Number(process.argv[2]) || 2;
  const only = process.argv.slice(3) as ITTrackId[];
  const tracks = only.length ? only : (Object.keys(IT_TRACKS) as ITTrackId[]);
  const seed: { challenges: CodingChallenge[] } = JSON.parse(readFileSync(FILE, "utf8"));
  for (const track of tracks) for (const difficulty of DIFFICULTIES) {
    const have = () => seed.challenges.filter((c) => c.track === track && c.difficulty === difficulty).length;
    for (let tries = 0; have() < per && tries < per * 3; tries++) {
      const existing = [...CODING_CHALLENGES, ...seed.challenges].filter((c) => c.track === track).map((c) => c.title).slice(-12);
      const id = `seed-cc-${track}-${difficulty.toLowerCase()}-${Date.now()}`;
      const t = Date.now();
      const out = await callLLMJson<CodingChallenge>({
        systemPrompt: buildChallengeSystemPrompt(), userPrompt: buildChallengeUserPrompt(track, difficulty, existing),
        temperature: 0.7, timeoutMs: 170000,
      }, (raw) => sanitizeChallenge(raw, track, difficulty, id));
      const verified = out.ok ? verifyChallenge(out.data) : null;
      console.log(`${track}/${difficulty} try ${tries + 1}: ${out.ok ? (verified ? "verified " + verified.title : "unverified") : out.reason} (${Math.round((Date.now() - t) / 1000)}s)`);
      if (verified) { seed.challenges.push(verified); writeFileSync(FILE, JSON.stringify(seed, null, 1), "utf8"); }
    }
  }
})();
