import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { CareerLevel, ITTrackId } from "@/types";
import type { SeedQuestion } from "./types";

/** Server only (reads files).
 * Open-dataset questions (data/seeds/*.json, built by scripts/build-seed-questions.ts).
 * They are handed to the model as ideas to rewrite at the role's level bar; never shown verbatim.
 * Missing files are fine: the app then relies on generation alone.
 */
let cache: SeedQuestion[] | null = null;

function load(): SeedQuestion[] {
  if (cache) return cache;
  const dir = join(process.cwd(), "data", "seeds");
  cache = [];
  if (!existsSync(dir)) return cache;
  for (const file of readdirSync(dir).filter((f) => f.endsWith(".json"))) {
    try {
      const items = JSON.parse(readFileSync(join(dir, file), "utf8"));
      if (Array.isArray(items)) cache.push(...items.filter((q): q is SeedQuestion => typeof q?.question === "string"));
    } catch {
      // A broken seed file must not break question generation.
    }
  }
  return cache;
}

export function pickSeeds(p: {
  track: ITTrackId;
  level: CareerLevel;
  behavioral?: boolean;
  count: number;
  exclude?: string[];
}): SeedQuestion[] {
  const skip = new Set((p.exclude ?? []).map((s) => s.toLowerCase()));
  const pool = load().filter((q) =>
    q.levels.includes(p.level) &&
    (p.behavioral ? q.kind === "behavioral" : q.track === p.track && q.kind !== "behavioral") &&
    !skip.has(q.question.toLowerCase()));
  // Shuffle, then take one per topic first so a batch is not ten variations of the same subject.
  const shuffled = pool.map((q) => [Math.random(), q] as const).sort((a, b) => a[0] - b[0]).map(([, q]) => q);
  const seenTopics = new Set<string>();
  const first = shuffled.filter((q) => (seenTopics.has(q.topic) ? false : (seenTopics.add(q.topic), true)));
  return [...first, ...shuffled.filter((q) => !first.includes(q))].slice(0, p.count);
}

export function seedStats() {
  const items = load();
  return { total: items.length, sources: [...new Set(items.map((q) => q.source))] };
}
