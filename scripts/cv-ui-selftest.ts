// Run: npx tsx --tsconfig tsconfig.json scripts/cv-ui-selftest.ts
import assert from "node:assert/strict";
import {
  buildSegments, compareAnalyses, countPlaceholders, fillPlaceholders, insertionSpots,
  locateQuote, priorityFixes, scoreTo4, wordDiff,
} from "../src/features/cv-analyzer/lib/cv-utils";
import { quoteAppearsIn } from "../src/core/ai/json-tools";
import type { CVAnalysis } from "../src/types";

let n = 0;
const test = (name: string, fn: () => void) => { fn(); n++; console.log("ok  -", name); };

const CV = `Nguyen Van A\nEXPERIENCE\n- Built order service in “Node.js” and PostgreSQL, reduced p95 latency from 800ms to 300ms.\n•  Deployed   services with Docker.\nSKILLS\nNode.js, Redis, Docker`;

test("locateQuote finds quotes the server accepts, with the right original slice", () => {
  const q = "built order service in node.js and postgresql";
  assert.ok(quoteAppearsIn(q, CV));
  const r = locateQuote(CV, q)!;
  assert.match(CV.slice(r.start, r.end), /^Built order service in “Node\.js” and PostgreSQL$/);
});

test("locateQuote tolerates bullets and repeated whitespace; rejects short or absent quotes", () => {
  const r = locateQuote(CV, "Deployed services with Docker")!;
  assert.equal(CV.slice(r.start, r.end).replace(/\s+/g, " "), "Deployed services with Docker");
  assert.equal(locateQuote(CV, "short"), null);
  assert.equal(locateQuote(CV, "this sentence is not in the cv at all"), null);
});

test("every highlighted segment is a substring of the CV and text is preserved", () => {
  const segs = buildSegments(CV, ["reduced p95 latency from 800ms to 300ms", "Deployed services with Docker", "nope nope nope nope"]);
  assert.equal(segs.map((s) => s.text).join(""), CV);
  assert.equal(segs.filter((s) => s.quote !== null).length, 2);
});

test("word diff marks removed and added words", () => {
  const d = wordDiff("Responsible for fixing bugs", "Fixed 40 bugs");
  assert.ok(d.some((p) => p.type === "del" && /Responsible/.test(p.text)));
  assert.ok(d.some((p) => p.type === "add" && /Fixed/.test(p.text)));
  assert.equal(wordDiff("a b c", "a b c").every((p) => p.type === "same"), true);
});

test("[X] placeholders are counted and only replaced with user-typed values", () => {
  const t = "Cut latency by [X]% for [X] users";
  assert.equal(countPlaceholders(t), 2);
  assert.equal(fillPlaceholders(t, ["35", ""]), "Cut latency by 35% for [X] users");
  assert.equal(fillPlaceholders(t, []), t);
});

test("0-4 conversion and priority fixes weigh by criterion weight", () => {
  assert.equal(scoreTo4(50), 2);
  assert.equal(scoreTo4(62), 2.5);
  const fixes = priorityFixes([
    { key: "format", label: "f", score: 50, feedback: "" },
    { key: "impact", label: "i", score: 50, feedback: "" },
    { key: "depth", label: "d", score: 50, feedback: "" },
    { key: "jdMatch", label: "j", score: 90, feedback: "" },
  ], 2);
  assert.deepEqual(fixes.map((f) => f.key), ["impact", "format"]);
});

test("insertion spots come from the user's own CV lines", () => {
  const spots = insertionSpots(CV);
  assert.equal(spots[0].kind, "skills");
  assert.ok(spots.every((s) => CV.includes(s.line.slice(0, 20))));
});

test("compare computes per-criterion deltas", () => {
  const mk = (ats: number, s: number) => ({ atsScore: ats, categoryScores: [{ key: "impact", label: "Impact", score: s, feedback: "" }] }) as unknown as CVAnalysis;
  const c = compareAnalyses(mk(50, 40), mk(62, 70));
  assert.equal(c.ats, 12);
  assert.equal(c.criteria[0].delta, 30);
});

test("any short bracket token is a placeholder and unfilled ones keep their text", () => {
  const t = "Improved stability by [số liệu?] across [N] services";
  assert.equal(countPlaceholders(t), 2);
  assert.equal(fillPlaceholders(t, ["20%"]), "Improved stability by 20% across [N] services");
});

console.log(`\n${n} tests passed`);
