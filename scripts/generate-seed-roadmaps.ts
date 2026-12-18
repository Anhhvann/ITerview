/**
 * Offline content builder for roadmaps: generates extra modules per track at a few levels and stores
 * them in src/data/roadmaps-ai-seed.json, skipping lessons whose title already exists.
 * Usage: npx tsx scripts/generate-seed-roadmaps.ts [track ...]
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { callLLMJson } from "@/core/ai/llm-client";
import { buildRoadmapSystemPrompt, buildRoadmapUserPrompt, sanitizeRoadmap } from "@/core/ai/roadmap-gen";
import { LEARNING_ROADMAPS } from "@/data/roadmaps";
import { IT_TRACKS } from "@/config/tracks";
import type { CareerLevel, ITTrackId, RoadmapModule } from "@/types";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");
const FILE = "src/data/roadmaps-ai-seed.json";
const LEVELS: CareerLevel[] = ["Fresher", "Junior", "Middle"];
const norm = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();

(async () => {
  const only = process.argv.slice(2) as ITTrackId[];
  const tracks = only.length ? only : (Object.keys(IT_TRACKS) as ITTrackId[]);
  const seed: Record<string, RoadmapModule[]> = JSON.parse(readFileSync(FILE, "utf8"));
  for (const track of tracks) for (const level of LEVELS) {
    const existing = [...(LEARNING_ROADMAPS.find((r) => r.id === track)?.modules ?? []), ...(seed[track] ?? [])];
    if ((seed[track] ?? []).some((m) => m.id.includes(`-${level.toLowerCase()}-`))) continue;
    const titles = new Set(existing.flatMap((m) => m.lessons).map((l) => norm(l.title)));
    const t = Date.now();
    const out = await callLLMJson({
      systemPrompt: buildRoadmapSystemPrompt(),
      userPrompt: buildRoadmapUserPrompt(track, level, []) + `\nĐã có các bài: ${[...titles].slice(0, 20).join("; ")}. Viết các bài KHÁC những bài này.`,
      temperature: 0.7, timeoutMs: 200000,
    }, (raw) => sanitizeRoadmap(raw, track, level));
    if (!out.ok) { console.log(`FAIL ${track}/${level}: ${out.reason}`); continue; }
    const fresh = out.data.modules.map((m, mi) => ({
      ...m,
      id: `seed-${track}-${level.toLowerCase()}-m${mi + 1}`,
      lessons: m.lessons.filter((l) => !titles.has(norm(l.title))).map((l, li) => ({ ...l, id: `seed-${track}-${level.toLowerCase()}-m${mi + 1}-l${li + 1}` })),
    })).filter((m) => m.lessons.length);
    seed[track] = [...(seed[track] ?? []), ...fresh];
    writeFileSync(FILE, JSON.stringify(seed, null, 1), "utf8");
    console.log(`${track}/${level}: +${fresh.length} modules, ${fresh.reduce((n, m) => n + m.lessons.length, 0)} lessons in ${Math.round((Date.now() - t) / 1000)}s`);
  }
})();
