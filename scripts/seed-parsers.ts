/**
 * Parsers for the Markdown question lists in data/external (see scripts/fetch-datasets.ts).
 * Each returns SeedQuestion[] without ids; build-seed-questions.ts numbers and writes them.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { SeedQuestion } from "../src/core/seeds/types";

type Seed = Omit<SeedQuestion, "id" | "source">;
type Level = SeedQuestion["levels"][number];

export const EXT = join(process.cwd(), "data", "external");
const ALL: Level[] = ["Intern", "Fresher", "Junior", "Middle", "Senior"];
const read = (...p: string[]) => (existsSync(join(EXT, ...p)) ? readFileSync(join(EXT, ...p), "utf8") : "");

export const clean = (s: string) => s
  .replace(/\u00a0/g, " ").replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"').replace(/\s*\*{3}\s*$/, "")
  .replace(/<[^>]+>/g, " ").replace(/\[([^\]]+)\]\([^)]*\)/g, "$1").replace(/[*`_]+/g, "")
  .replace(/:[a-z_]+:/g, "").replace(/[👶⭐️🚀‍]/gu, "").replace(/\s+/g, " ").trim();

/** For sources without levels: recall questions suit juniors, design/trade-off questions seniors. */
export function levelsByCue(q: string): Level[] {
  if (/trade-?offs?|design|architect|scale|at scale|would you (choose|approach|handle)|strategy|migrat|prioriti[sz]e/i.test(q)) return ["Junior", "Middle", "Senior"];
  if (/^(what is|what are|what does|what's|define|name|which|list|how many|what port|explain what)\b/i.test(q)) return ["Intern", "Fresher", "Junior"];
  return ["Fresher", "Junior", "Middle"];
}
const BEHAVIORAL = /\b(tell me about|describe a time|walk (me|us) through a time|a time when|how did you handle|disagree|conflict|your (biggest|greatest)|what did you learn|why (do you want|should we)|teammate|your manager)\b/i;
const asks = (q: string) => q.length >= 12 && q.length <= 400 && (/\?$/.test(q) || /^(what|how|why|when|which|who|where|explain|describe|design|write|discuss|implement|compare|can|could|would|should|is|are|do|does|did|list|tell|give|define|name|walk|suppose|imagine|identify|find|given|build)\b/i.test(q));

function seed(question: string, track: SeedQuestion["track"], topic: string, levels?: Level[], kind?: SeedQuestion["kind"]): Seed | null {
  const q = clean(question);
  if (!asks(q)) return null;
  const behavioral = BEHAVIORAL.test(q);
  return {
    track: behavioral ? "any" : track, topic, question: q,
    levels: behavioral ? [...ALL] : levels ?? levelsByCue(q),
    kind: kind ?? (behavioral ? "behavioral" : /^design\b|system design/i.test(q) ? "system_design" : "technical"),
  };
}
const ok = (x: Seed | null): x is Seed => !!x;

/** trimstray: <summary><b>Q</b></summary> under "Junior / Regular / Senior / Guru Sysadmin" and "System / Network / Devops / Cyber Security Questions". */
export function trimstray(): Seed[] {
  const levelOf: Record<string, Level[]> = {
    simple: ["Intern", "Fresher"], junior: ["Intern", "Fresher", "Junior"], regular: ["Junior", "Middle"],
    senior: ["Middle", "Senior"], guru: ["Senior"],
  };
  let levels = levelOf.simple, area = "System";
  const out: (Seed | null)[] = [];
  for (const line of read("gh-trimstray-sysadmin", "README.md").split(/\r?\n/)) {
    const tier = line.match(/<a name="(simple|junior|regular|senior|guru)-/);
    if (tier) { levels = levelOf[tier[1]]; area = "System"; continue; }
    const section = line.match(/^###### (\w[\w ]*?) Questions/);
    if (section) { area = section[1]; continue; }
    const q = line.match(/<summary><b>(.+?)<\/b><\/summary>/);
    if (!q) continue;
    const track = /cyber|security/i.test(area) ? "cyber" : "cloud";
    out.push(seed(q[1], track, `Sysadmin ${area}`, levels));
  }
  return out.filter(ok);
}

/** chassing: "* Q" under named sections of increasing difficulty. */
export function chassing(): Seed[] {
  const sections: Record<string, [SeedQuestion["track"], Level[]] | null> = {
    general: ["cloud", ["Intern", "Fresher", "Junior"]], simple: ["cloud", ["Intern", "Fresher"]], medium: ["cloud", ["Fresher", "Junior"]],
    hard: ["cloud", ["Junior", "Middle"]], expert: ["cloud", ["Middle", "Senior"]], network: ["cloud", ["Fresher", "Junior", "Middle"]],
    mysql: ["data", ["Fresher", "Junior", "Middle"]], devop: ["cloud", ["Junior", "Middle"]], fun: null, demo: null, references: null, contributors: null, toc: null,
  };
  let current: [SeedQuestion["track"], Level[]] | null = null, topic = "";
  const out: (Seed | null)[] = [];
  for (const line of read("gh-chassing-linux-sysadmin", "README.md").split(/\r?\n/)) {
    const head = line.match(/<a name='(\w+)'>([^<:]+)/);
    if (head) { current = sections[head[1]] ?? null; topic = head[2].trim(); continue; }
    const item = line.match(/^\* (.+)/);
    if (item && current) out.push(seed(item[1], current[0], topic, current[1]));
  }
  return out.filter(ok);
}

/** Kehoe SRE: "*Q: ...*" lines across topic files. */
export function kehoe(): Seed[] {
  const dir = join(EXT, "gh-kehoe-sre");
  if (!existsSync(dir)) return [];
  const files = [...readdirSync(dir).filter((f) => f.endsWith(".md")), ...readdirSync(join(dir, "linux-by-subsystem")).map((f) => `linux-by-subsystem/${f}`)];
  const out: (Seed | null)[] = [];
  for (const file of files) {
    if (/README|answers|questions-to-ask/i.test(file)) continue;
    const topic = file.replace(/\.md$/, "").replace(/.*\//, "").replace(/-/g, " ");
    const track = /security/i.test(file) ? "cyber" : "cloud";
    const levels: Level[] | undefined = /system-design|incident|observability/.test(file) ? ["Middle", "Senior"] : undefined;
    for (const m of read("gh-kehoe-sre", file).matchAll(/^\*?Q[:?]\s*(.+?)\*?\s*$/gm)) {
      out.push(seed(m[1], track, `SRE ${topic}`, levels, /culture/.test(file) ? "behavioral" : undefined));
    }
  }
  return out.filter(ok);
}

/** rishiloyola SRE: "- text" or "- **Question:** text" under "## Section"; link-only items are LeetCode pointers and skipped. */
export function rishiloyola(): Seed[] {
  let topic = "";
  const out: (Seed | null)[] = [];
  for (const line of read("gh-rishiloyola-sre", "README.md").split(/\r?\n/)) {
    const h = line.match(/^## (.+?):?\s*$/);
    if (h) { topic = h[1]; continue; }
    const item = line.match(/^- (?:\*\*Question:\*\*\s*)?(.+)/);
    if (!item || /^\[[^\]]+\]\([^)]+\)\s*(<img.*)?$/.test(item[1]) || /coding/i.test(topic)) continue;
    out.push(seed(item[1], "cloud", `SRE ${topic}`, /design/i.test(topic) ? ["Middle", "Senior"] : undefined));
  }
  return out.filter(ok);
}

/** redteamcaptain: "### Q" under "# Section". */
export function redteamcaptain(): Seed[] {
  let topic = "";
  const out: (Seed | null)[] = [];
  for (const line of read("gh-redteamcaptain-pentest", "README.md").split(/\r?\n/)) {
    const h = line.match(/^# (.+)/);
    if (h) { topic = h[1].trim(); continue; }
    const q = line.match(/^### (.+)/);
    if (q && !/^resources/i.test(q[1])) out.push(seed(q[1].replace(/^A scenario question about /i, "Walk through a scenario about "), "cyber", topic));
  }
  return out.filter(ok);
}

/** kh4sh3i: "* Q (hint)" under "## Section". */
export function kh4sh3i(): Seed[] {
  let topic = "";
  const out: (Seed | null)[] = [];
  for (const line of read("gh-kh4sh3i-pentest", "README.md").split(/\r?\n/)) {
    const h = line.match(/^## (.+)/);
    if (h) { topic = h[1].trim(); continue; }
    const q = line.match(/^\* (.+)/);
    if (q && topic) out.push(seed(q[1].split("\t")[0].trim(), "cyber", `Pentest ${topic}`, /scenario/i.test(topic) ? ["Junior", "Middle", "Senior"] : undefined));
  }
  return out.filter(ok);
}

/** Infosec behavioural questions grouped by leadership principle. */
export function infosecBehavioral(): Seed[] {
  let topic = "";
  const out: Seed[] = [];
  for (const line of read("gh-infosec-behavioral", "docs", "behavioral.md").split(/\r?\n/)) {
    const h = line.match(/^### (.+?):?\s*$/);
    if (h) { topic = h[1].toLowerCase().replace(/^\w/, (c) => c.toUpperCase()); continue; }
    const q = line.match(/^\* (.+)/);
    const text = q && clean(q[1]);
    if (text && text.length > 20 && /\b(you|your)\b/i.test(text) && !text.includes(" + ") && !/\bamazon\b/i.test(text) && !/uncategori[sz]ed/i.test(topic)) {
      out.push({ track: "any", levels: [...ALL], kind: "behavioral", topic: `Behavioral: ${topic}`, question: /[?.]$/.test(text) ? text : `${text}?` });
    }
  }
  return out;
}

/** Grigorev: theory.md "**Q emoji**" (👶 easy, ⭐ medium, 🚀 expert) and technical.md SQL tasks. */
export function grigorev(): Seed[] {
  const out: (Seed | null)[] = [];
  let topic = "";
  for (const line of read("gh-grigorev-data-science", "theory.md").split(/\r?\n/)) {
    const h = line.match(/^## (.+)/);
    if (h) { topic = h[1]; continue; }
    const q = line.match(/^\*\*(.+?)\*\*\s*$/);
    if (!q || !topic || /table of contents/i.test(topic)) continue;
    const levels: Level[] = q[1].includes("🚀") ? ["Middle", "Senior"] : q[1].includes("⭐") ? ["Junior", "Middle"] : ["Intern", "Fresher", "Junior"];
    const track = /time series|clustering|dimensionality|recommender|ranking/i.test(topic) ? "data" : "ai";
    out.push(seed(q[1], track, topic, levels));
  }
  let section = "";
  for (const line of read("gh-grigorev-data-science", "technical.md").split(/\r?\n/)) {
    const h = line.match(/^## (.+)/);
    if (h) { section = h[1]; continue; }
    const task = line.match(/^\*\*\d+\)\*\*\s*(.+)/);
    if (task && /SQL/.test(section)) out.push(seed(`Using tables of ads, campaigns and events, write a SQL query for: ${task[1]}`, "data", "SQL", ["Fresher", "Junior", "Middle"], "technical"));
    const py = line.match(/^\*\*(.+?)\*\*\s*$/);
    if (py && /Python/.test(section)) out.push(seed(py[1], "data", "Python", ["Intern", "Fresher", "Junior"], "coding"));
  }
  return out.filter(ok);
}

/** datadriven: tables of problem titles with difficulty / what it tests / the common trap. */
export function datadriven(): Seed[] {
  let section = "";
  const out: Seed[] = [];
  for (const line of read("gh-datadriven-data-engineering", "README.md").split(/\r?\n/)) {
    const h = line.match(/^## (.+?) \(/);
    if (h) { section = h[1]; continue; }
    const cells = line.match(/^\| \[([^\]]+)\]\([^)]+\) \| (.+) \|$/);
    if (!cells || !section) continue;
    const parts = cells[2].split(" | ").map(clean);
    const difficulty = ["Easy", "Medium", "Hard"].includes(parts[0]) ? parts.shift() : undefined;
    const levels: Level[] = difficulty === "Easy" ? ["Fresher", "Junior"] : difficulty === "Medium" ? ["Junior", "Middle"]
      : difficulty === "Hard" || /schema|pipeline/i.test(section) ? ["Middle", "Senior"] : ["Junior", "Middle"];
    const tests = parts[0] ? ` (tests: ${parts[0]}${parts[1] ? `; common trap: ${parts[1]}` : ""})` : "";
    const verb = /schema/i.test(section) ? "Design the data model for" : /pipeline/i.test(section) ? "Design the pipeline for" : `Solve this ${section} problem:`;
    out.push({ track: "data", levels, kind: /pipeline|schema/i.test(section) ? "system_design" : section === "Python" ? "coding" : "technical", topic: section, question: `${verb} ${cells[1]}${tests}?` });
  }
  return out;
}

/** iamtodor: numbered table of contents "- [N. Q](#anchor)" (top level only). */
export function iamtodor(): Seed[] {
  const out: (Seed | null)[] = [];
  for (const m of read("gh-iamtodor-data-science", "README.md").matchAll(/^- \[\d+\. (.+?)\]\(#[^)]*\)\s*$/gm)) out.push(seed(m[1].replace(/^Big Data Engineer\s+/i, ""), "ai", "Data science"));
  return out.filter(ok);
}

/** OBenner: one file per technology, "## Question" headings followed by an answer. */
export function obenner(): Seed[] {
  const dir = join(EXT, "gh-obenner-data-engineering", "content");
  if (!existsSync(dir)) return [];
  const out: (Seed | null)[] = [];
  for (const file of readdirSync(dir).filter((f) => f.endsWith(".md"))) {
    const text = readFileSync(join(dir, file), "utf8");
    const topic = text.match(/^# (.+)/m)?.[1].trim() ?? file.replace(/\.md$/, "");
    const track = /^(kubernetes|aws|azure|gcp|observability)\.md$/.test(file) ? "cloud" : "data";
    for (const m of text.matchAll(/^## (?!\[)(.+)$/gm)) out.push(seed(m[1], track, topic));
  }
  return out.filter(ok);
}

/** h5bp: one file per area, "* Q" items. */
export function h5bp(): Seed[] {
  const dir = join(EXT, "gh-h5bp-frontend", "src", "questions");
  if (!existsSync(dir)) return [];
  const out: (Seed | null)[] = [];
  for (const file of readdirSync(dir).filter((f) => f.endsWith(".md") && !/fun|coding/.test(f))) {
    const area = file.replace(/-questions\.md$/, "");
    const topic = area === "general" ? "Frontend general" : area.toUpperCase() === "CSS" || area === "html" ? area.toUpperCase() : area[0].toUpperCase() + area.slice(1);
    for (const m of readFileSync(join(dir, file), "utf8").matchAll(/^\* (.+)$/gm)) {
      out.push(seed(m[1], "frontend", topic, /performance|testing/.test(area) ? ["Junior", "Middle", "Senior"] : undefined));
    }
  }
  return out.filter(ok);
}

/**
 * Generic extractor for Markdown question lists in any of the usual shapes:
 * "1. Q", "* Q", "- Q", "### Q", "**Q**", "**Q.** Q", "**Question**: Q". Topic is the nearest heading.
 * Code blocks, answer lines and table-of-contents links are skipped.
 */
const GENERIC_ASK = /^(what|how|why|when|which|who|where|explain|describe|define|tell me|walk me|name|can you|could you|would you|have you|is|are|do|does|did)\b/i;

function markdownQuestions(text: string, opts: {
  track: SeedQuestion["track"];
  topicPrefix?: string;
  levels?: (topic: string, q: string) => Level[] | undefined;
  skipTopic?: RegExp;
}): Seed[] {
  const out: (Seed | null)[] = [];
  let topic = "", fenced = false;
  for (const raw of text.split(/\r?\n/)) {
    if (/^\s*```/.test(raw)) { fenced = !fenced; continue; }
    if (fenced) continue;
    const heading = raw.match(/^#{1,4}\s+(.+?)\s*#*\s*$/);
    let line = raw.trim();
    if (heading && !/\?\s*$/.test(heading[1]) && !/^Question\s*\d+/i.test(heading[1])) { topic = clean(heading[1]).replace(/:$/, ""); continue; }
    if (/^\s*[-*]\s*\*?answer/i.test(line) || /^\s{4,}/.test(raw) || /^\[.*\]\(#/.test(line.replace(/^(\d+\.|[-*])\s*/, ""))) continue;
    line = line.replace(/^#{1,6}\s+/, "").replace(/^(\d+\.|[-*])\s+/, "").replace(/^#{1,6}\s+/, "")
      .replace(/^\*\*(Q\.|Q:|Question:?)\*\*:?\s*/i, "").replace(/^\*\*(Q\.|Q:)\s*/i, "")
      .replace(/^\*\*(.+?)\*\*$/, "$1").replace(/^\d+\.\s+/, "").replace(/\s*\(→.*?\)\s*$/, "").replace(/\s*\*@[\w.]+.*$/, "");
    if (!line || (opts.skipTopic && opts.skipTopic.test(topic))) continue;
    // Free-form lists mix questions with answer bullets ("Implement…", "Compare…"): keep only real questions.
    const plain = clean(line);
    if (/:$/.test(plain) || !(/\?$/.test(plain) || GENERIC_ASK.test(plain))) continue;
    out.push(seed(line, opts.track, `${opts.topicPrefix ?? ""}${topic}`.trim() || "Security", opts.levels?.(topic, line)));
  }
  return out.filter(ok);
}

const seniorTopics = (topic: string, q: string): Level[] | undefined =>
  /architect|principal|leadership|scenario|strategy|program/i.test(topic) ? ["Middle", "Senior"]
    : /fundamental|basic|common|general/i.test(topic) && /^(what|explain|define|name)/i.test(q) ? ["Intern", "Fresher", "Junior"] : undefined;

/** mariiazhiv: JSONL {instruction, input, output}; instruction is the question, output a reference answer. */
export function mariiazhiv(): Seed[] {
  const out: Seed[] = [];
  for (const line of read("hf-mariiazhiv-cybersecurity-qa", "cybersecurity_qa.jsonl").split(/\r?\n/)) {
    if (!line.trim()) continue;
    try {
      const row = JSON.parse(line) as { instruction?: string; output?: string };
      const s = seed(row.instruction ?? "", "cyber", "Cybersecurity Q&A");
      if (s) out.push({ ...s, answer: clean(row.output ?? "").slice(0, 600) || undefined });
    } catch { /* skip malformed rows */ }
  }
  return out;
}

export function webbreacher(): Seed[] {
  return ["knowledge.md", "open.md", "scenario.md", "other.md"].flatMap((file) =>
    markdownQuestions(read("gh-webbreacher-offensive", file), {
      track: "cyber", topicPrefix: "Offensive ",
      levels: (_t, q) => (file === "scenario.md" || file === "open.md" ? ["Junior", "Middle", "Senior"] : levelsByCue(q)),
    }));
}

export function pbnj(): Seed[] {
  return markdownQuestions(read("gh-pbnj-infosec", "README.md"), { track: "cyber", skipTopic: /contents|credit/i, levels: seniorTopics });
}

export function lucipher(): Seed[] {
  return markdownQuestions(read("gh-0xlucipher-infosec", "README.md"), { track: "cyber", topicPrefix: "Infosec ", levels: seniorTopics });
}

export function tadwhitaker(): Seed[] {
  return [
    ...markdownQuestions(read("gh-tadwhitaker-security-engineer", "security-interview-questions.md"), { track: "cyber", topicPrefix: "Security Engineer: " }),
    ...markdownQuestions(read("gh-tadwhitaker-security-architect", "Security_Architect_and_Principal_Security_Engineer_Interview_Questions.md"), {
      track: "cyber", topicPrefix: "Security Architect: ", levels: () => ["Middle", "Senior"],
    }),
  ];
}

export function jassics(): Seed[] {
  const dir = join(EXT, "gh-jassics-security");
  if (!existsSync(dir)) return [];
  return readdirSync(dir).filter((f) => f.endsWith(".md") && !/^README/i.test(f)).flatMap((file) => {
    const role = file.replace(/(-interview-questions|_Interview|_Scenario_Questions|-questions)?\.md$/i, "").replace(/[_-]/g, " ");
    return markdownQuestions(readFileSync(join(dir, file), "utf8"), {
      track: "cyber", topicPrefix: `${role}: `, skipTopic: /table of contents|scope note|setting up|important note|references|study plan|contribut/i,
      levels: (topic, q) => (/architect|senior|scenario/i.test(file) ? ["Middle", "Senior"] : seniorTopics(topic, q)),
    });
  });
}

export function hadess(): Seed[] {
  return markdownQuestions(read("gh-hadess-redteam", "README.md"), {
    track: "cyber", topicPrefix: "Red team ", skipTopic: /table of contents/i,
  });
}

export function securityPrince(): Seed[] {
  return markdownQuestions(read("gh-securityprince-appsec", "README.md"), { track: "cyber", topicPrefix: "AppSec " });
}
