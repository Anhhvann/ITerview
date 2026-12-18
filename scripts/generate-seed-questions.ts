/**
 * Offline content builder: asks the configured LLM for interview questions per track x level x kind
 * and appends them to src/data/questions-ai-seed.json (resumable, deduplicated).
 * Usage: npx tsx scripts/generate-seed-questions.ts [track ...]
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { callLLMJson } from "@/core/ai/llm-client";
import { buildQuestionGenSystemPrompt, buildQuestionGenUserPrompt, sanitizeGeneratedQuestions } from "@/core/ai/question-gen";
import { QUESTION_BANK } from "@/data/questions";
import { IT_TRACKS } from "@/config/tracks";
import type { BankQuestion, CareerLevel, ITTrackId, QuestionKind } from "@/types";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");
const FILE = "src/data/questions-ai-seed.json";
const LEVELS: CareerLevel[] = ["Intern", "Fresher", "Junior", "Middle", "Senior"];
const KINDS = (process.env.SEED_KINDS || "technical,scenario").split(",") as QuestionKind[];
const PER = Number(process.env.SEED_PER) || 5;
const norm = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();

(async () => {
  const only = process.argv.slice(2) as ITTrackId[];
  const tracks = (only.length ? only : (Object.keys(IT_TRACKS) as ITTrackId[]));
  const seed: { questions: BankQuestion[] } = JSON.parse(readFileSync(FILE, "utf8"));
  const seen = new Set([...QUESTION_BANK, ...seed.questions].map((q) => norm(q.question)));
  let n = seed.questions.length;
  for (const track of tracks) for (const level of LEVELS) for (const kind of KINDS) {
    const have = seed.questions.filter((q) => q.track === track && q.level === level && q.kind === kind).length;
    if (have >= PER) continue;
    const pool = [...QUESTION_BANK, ...seed.questions].filter((q) => q.track === track);
    const existing = pool.sort(() => Math.random() - 0.5).slice(0, 12).map((q) => q.question.slice(0, 120));
    const t = Date.now();
    const out = await callLLMJson({
      systemPrompt: buildQuestionGenSystemPrompt(),
      userPrompt: buildQuestionGenUserPrompt({ track, level, kind, count: 6, existing }),
      temperature: 0.8, timeoutMs: 170000,
    }, (raw) => sanitizeGeneratedQuestions(raw, track, level, Date.now()));
    if (!out.ok) { console.log(`FAIL ${track}/${level}/${kind}: ${out.reason}`); continue; }
    let added = 0;
    for (const q of out.data) {
      if (q.kind !== kind || seen.has(norm(q.question))) continue;
      if (kind === "mcq" && (!Array.isArray(q.options) || q.options.length !== 4 || typeof q.correctOptionIndex !== "number")) continue;
      seen.add(norm(q.question));
      seed.questions.push({ ...q, id: `seed-${track}-${level.toLowerCase()}-${kind.slice(0, 2)}-${++n}` });
      added++;
    }
    writeFileSync(FILE, JSON.stringify(seed, null, 1), "utf8");
    console.log(`${track}/${level}/${kind}: +${added} (total ${seed.questions.length}) in ${Math.round((Date.now() - t) / 1000)}s`);
  }
})();
