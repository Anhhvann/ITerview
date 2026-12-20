/**
 * Normalises the downloaded datasets (data/external, see scripts/fetch-datasets.ts) into
 * data/seeds/<source>.json with one schema:
 *
 *   { id, source, track, levels[], kind, topic, question, answer?, answerUrl?, company? }
 *
 * Seeds are idea prompts only: the app never shows them verbatim. The interviewer model
 * rewrites each one for the role-specific level bar (src/core/interview/level-ladder.ts).
 *
 *   npx tsx scripts/build-seed-questions.ts
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { SeedQuestion } from "../src/core/seeds/types";
import * as more from "./seed-parsers";

const EXT = join(process.cwd(), "data", "external");
const OUT = join(process.cwd(), "data", "seeds");
const ALL = ["Intern", "Fresher", "Junior", "Middle", "Senior"] as const;
type Level = (typeof ALL)[number];

const clean = (s: string) => s.replace(/\*+/g, "").replace(/`/g, "").replace(/\[([^\]]+)\]\([^)]*\)/g, "$1").replace(/\s+/g, " ").trim();
/** Some rows of the source hold an answer instead of a question. */
const ASKS = /\?\s*$|^(what|how|why|when|which|who|where|whom|explain|describe|design|write|discuss|implement|compare|can|could|would|should|is|are|do|does|did|list|let's|imagine|tell|give|define|optimi[sz]e|build|create|walk|name|suppose|have|will|in what)\b/i;
const key = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

const BEHAVIORAL = /\b(tell me about (yourself|a time)|describe a (time|situation)|how did you handle|why should we hire|your (greatest|biggest) (strength|weakness)|disagree|conflict|where do you see yourself|why do you want|who inspires|what motivates|stakeholders?|teammates?|your (boss|manager|team))\b/i;
const TRACK_RULES: [SeedQuestion["track"], RegExp][] = [
  ["frontend", /\b(react|vue|angular|jsx|redux)\b/i],
  ["cyber", /\b(security|xss|csrf|sql injection|owasp|encrypt|authenticat|vulnerab|attack)\b/i],
  ["cloud", /\b(devops|kubernetes|docker|container|ci\/cd|pipeline|terraform|aws|azure|gcp|cloud|load balancer|deploy)/i],
  ["frontend", /\b(react|vue|angular|css|html|dom|jsx|javascript|typescript|browser|props|component|redux|webpack|front-?end|es6|promise|closure|hoisting|event loop)\b/i],
  ["data", /\b(sql|database|index(es)?|query|etl|warehouse|nosql)\b/i],
];

function trackOf(text: string, fallback: SeedQuestion["track"]): SeedQuestion["track"] {
  return TRACK_RULES.find(([, re]) => re.test(text))?.[0] ?? fallback;
}

function fromAliAlkhars(): SeedQuestion[] {
  const file = join(EXT, "hf-ali-alkhars-interviews", "interviews_dataset.json");
  if (!existsSync(file)) return [];
  const rows = JSON.parse(readFileSync(file, "utf8")) as { input: string; response: string }[];
  const seen = new Set<string>();
  const out: SeedQuestion[] = [];
  for (const row of rows) {
    const question = clean(row.response);
    if (question.length < 12 || question.length > 400 || !ASKS.test(question) || seen.has(key(question))) continue;
    seen.add(key(question));
    const category = row.input;
    const behavioral = BEHAVIORAL.test(question);
    const design = /system design/i.test(category) || /^design (a|an|the)\b/i.test(question);
    const backEnd = /back-?end/i.test(category);
    const named = category.match(/\b(JavaScript|React|Vue|Angular|CSS|HTML|Front-end|Java|Back-end|DevOps|Security|System Design|Database and SQL|Data Structures|Version Control|Web Development)\b/i)?.[1];
    const fallback: SeedQuestion["track"] = named && /javascript|react|vue|angular|css|html|front/i.test(named) ? "frontend"
      : named && /devops/i.test(named) ? "cloud" : named && /security/i.test(named) ? "cyber" : "software";
    const track = behavioral ? "any" : named && named !== "Back-end" && named !== "Java" ? fallback : trackOf(question, fallback);
    const levels: Level[] = behavioral ? [...ALL] : design ? ["Middle", "Senior"] : backEnd ? ["Junior", "Middle", "Senior"] : ["Intern", "Fresher", "Junior"];
    out.push({
      id: `ali-${out.length + 1}`, source: "hf-ali-alkhars-interviews", track, levels,
      kind: behavioral ? "behavioral" : design ? "system_design" : "technical",
      topic: behavioral ? "Behavioral" : named ?? "General", question,
    });
  }
  return out;
}

function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [], cell = "", quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ",") { row.push(cell); cell = ""; }
    else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(cell); rows.push(row); row = []; cell = "";
    } else cell += ch;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows;
}

function fromAiman(): SeedQuestion[] {
  const file = join(EXT, "hf-aiman1234-interview-questions", "information.csv");
  if (!existsSync(file)) return [];
  const [header, ...rows] = parseCsv(readFileSync(file, "utf8"));
  const col = (name: string) => header.findIndex((h) => h.trim().toLowerCase() === name);
  const [qi, ai, li] = [col("questions"), col("answers"), col("level")];
  const seen = new Set<string>();
  const out: SeedQuestion[] = [];
  for (const row of rows) {
    const question = clean(row[qi] ?? "");
    if (question.length < 12 || seen.has(key(question))) continue;
    seen.add(key(question));
    const medium = /medium/i.test(row[li] ?? "");
    const behavioral = BEHAVIORAL.test(question);
    const scenario = /^you are\b/i.test(question);
    out.push({
      id: `aiman-${out.length + 1}`, source: "hf-aiman1234-interview-questions",
      track: behavioral ? "any" : scenario ? trackOf(question, "software") : "software",
      levels: behavioral ? [...ALL] : scenario ? ["Middle", "Senior"] : medium ? ["Junior", "Middle"] : ["Intern", "Fresher"],
      kind: behavioral ? "behavioral" : scenario ? "scenario" : "technical",
      topic: scenario ? "Scenario" : "Java", question,
      answer: clean(row[ai] ?? "").slice(0, 600) || undefined,
    });
  }
  return out;
}

/** Common questions first; company sections only add questions not already listed. */
function fromAiEngineering(): SeedQuestion[] {
  const file = join(EXT, "gh-ai-engineering-interview-questions", "README.md");
  if (!existsSync(file)) return [];
  const text = readFileSync(file, "utf8");
  const companyStart = text.search(/^## Frontier AI Labs/m);
  const common = fromAiEngineeringPart(text.slice(0, companyStart), false);
  const companies = fromAiEngineeringPart(text.slice(companyStart), true);
  const seen = new Set(common.map((q) => key(q.question)));
  return [...common, ...companies.filter((q) => !seen.has(key(q.question)))].map((q, i) => ({ ...q, id: `aie-${i + 1}` }));
}

function fromAiEngineeringPart(text: string, companyBlock: boolean): SeedQuestion[] {
  const lines = text.split(/\r?\n/);
  const start = companyBlock ? 0 : Math.max(0, lines.findIndex((l) => /^## Common Questions/i.test(l)));
  let company: string | undefined, topic = "General";
  const seen = new Set<string>();
  const out: SeedQuestion[] = [];
  for (const line of lines.slice(start)) {
    if (/^## /.test(line)) continue;
    const h3 = line.match(/^### (.+)/);
    if (h3) { if (companyBlock) company = clean(h3[1]).replace(/\s*\(.*\)$/, ""); else topic = clean(h3[1]); continue; }
    const h4 = line.match(/^#### (.+)/);
    if (h4) { topic = clean(h4[1]); continue; }
    if (/^>/.test(line)) continue;
    const answer = line.match(/^\s+- Answer: .*?\((https?:[^)]+)\)/);
    if (answer && out.length) { out[out.length - 1].answerUrl ??= answer[1]; continue; }
    const item = line.match(/^- (.+)/);
    if (!item || /^\[/.test(item[1])) continue;
    const question = clean(item[1]);
    if (question.length < 15 || seen.has(key(question))) continue;
    seen.add(key(question));
    const behavioral = /behavioral|culture/i.test(topic);
    const coding = /coding|data structures/i.test(topic);
    out.push({
      id: "", source: "gh-ai-engineering-interview-questions",
      track: behavioral ? "any" : coding ? "software" : "ai",
      levels: behavioral || /fundamentals/i.test(topic) ? ["Junior", "Middle", "Senior"] : ["Middle", "Senior"],
      kind: behavioral ? "behavioral" : coding ? "coding" : /system design/i.test(topic) ? "system_design" : "technical",
      topic, question, ...(company ? { company } : {}),
    });
  }
  return out;
}

/** Numbers parsed items and drops duplicates within a source. */
const numbered = (prefix: string, source: string, parse: () => Omit<SeedQuestion, "id" | "source">[]) => () => {
  const seen = new Set<string>();
  return parse().filter((q) => !seen.has(key(q.question)) && seen.add(key(q.question)))
    .map((q, i): SeedQuestion => ({ id: `${prefix}-${i + 1}`, source, ...q }));
};

mkdirSync(OUT, { recursive: true });
for (const [name, build] of [
  ["hf-mariiazhiv-cybersecurity-qa", numbered("mzh", "hf-mariiazhiv-cybersecurity-qa", more.mariiazhiv)],
  ["gh-webbreacher-offensive", numbered("wb", "gh-webbreacher-offensive", more.webbreacher)],
  ["gh-pbnj-infosec", numbered("pbnj", "gh-pbnj-infosec", more.pbnj)],
  ["gh-0xlucipher-infosec", numbered("lucy", "gh-0xlucipher-infosec", more.lucipher)],
  ["gh-tadwhitaker-security", numbered("tad", "gh-tadwhitaker-security-engineer", more.tadwhitaker)],
  ["gh-jassics-security", numbered("jas", "gh-jassics-security", more.jassics)],
  ["gh-hadess-redteam", numbered("hadess", "gh-hadess-redteam", more.hadess)],
  ["gh-securityprince-appsec", numbered("sp", "gh-securityprince-appsec", more.securityPrince)],
  ["gh-h5bp-frontend", numbered("h5bp", "gh-h5bp-frontend", more.h5bp)],
  ["gh-trimstray-sysadmin", numbered("trim", "gh-trimstray-sysadmin", more.trimstray)],
  ["gh-chassing-linux-sysadmin", numbered("chas", "gh-chassing-linux-sysadmin", more.chassing)],
  ["gh-kehoe-sre", numbered("kehoe", "gh-kehoe-sre", more.kehoe)],
  ["gh-rishiloyola-sre", numbered("rishi", "gh-rishiloyola-sre", more.rishiloyola)],
  ["gh-redteamcaptain-pentest", numbered("rtc", "gh-redteamcaptain-pentest", more.redteamcaptain)],
  ["gh-kh4sh3i-pentest", numbered("kh4", "gh-kh4sh3i-pentest", more.kh4sh3i)],
  ["gh-infosec-behavioral", numbered("beh", "gh-infosec-behavioral", more.infosecBehavioral)],
  ["gh-grigorev-data-science", numbered("grig", "gh-grigorev-data-science", more.grigorev)],
  ["gh-datadriven-data-engineering", numbered("dd", "gh-datadriven-data-engineering", more.datadriven)],
  ["gh-iamtodor-data-science", numbered("todor", "gh-iamtodor-data-science", more.iamtodor)],
  ["gh-obenner-data-engineering", numbered("obn", "gh-obenner-data-engineering", more.obenner)],
  ["hf-ali-alkhars-interviews", fromAliAlkhars],
  ["hf-aiman1234-interview-questions", fromAiman],
  ["gh-ai-engineering-interview-questions", fromAiEngineering],
] as const) {
  const items = build();
  if (!items.length) { console.log(`${name}: source not downloaded, skipped`); continue; }
  writeFileSync(join(OUT, `${name}.json`), JSON.stringify(items, null, 1) + "\n");
  const by = (f: (q: SeedQuestion) => string) => Object.entries(items.reduce<Record<string, number>>((m, q) => ({ ...m, [f(q)]: (m[f(q)] ?? 0) + 1 }), {}));
  console.log(`${name}: ${items.length} | track ${JSON.stringify(by((q) => q.track))} | kind ${JSON.stringify(by((q) => q.kind))}`);
}
