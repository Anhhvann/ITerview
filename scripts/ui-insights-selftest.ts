// Run: npx tsx --tsconfig tsconfig.json scripts/ui-insights-selftest.ts
import assert from "node:assert/strict";
import { selectStudyCv, studyContextFromCv } from "../src/core/cv/study-context";
import {
  lowestAxis,
  nextActions,
  practicedCount,
  recentAverage,
  recentDelta,
} from "../src/features/dashboard/insights";
import type { CVAnalysis, InterviewReport } from "../src/types";

const rep = (score: number, track = "software", axes = 70): InterviewReport =>
  ({
    sessionId: `s${score}`,
    totalScore: score,
    config: { track },
    rubricScores: {
      technicalAccuracy: axes,
      knowledgeDepth: axes,
      problemSolving: axes,
      communication: axes,
      practicalApplication: axes,
    },
    questionEvaluations: [{}, {}],
  }) as unknown as InterviewReport;

const cv = (ats: number, missing: string[] = []) => ({ atsScore: ats, missingSkills: missing }) as unknown as CVAnalysis;

let n = 0;
const test = (name: string, fn: () => void) => {
  fn();
  n++;
  console.log("ok  -", name);
};

test("average of newest 5, null when empty", () => {
  assert.equal(recentAverage([]), null);
  assert.equal(recentAverage([rep(80), rep(60)]), 70);
  assert.equal(recentAverage([rep(10), rep(20), rep(30), rep(40), rep(50), rep(100)]), 30);
});

test("delta compares two complete groups of 5", () => {
  assert.equal(recentDelta([rep(80)]), null);
  assert.equal(recentDelta([rep(80), rep(80), rep(80), rep(80), rep(80), rep(60), rep(60)]), null);
  const reports = [rep(80), rep(80), rep(80), rep(80), rep(80), rep(60), rep(60), rep(60), rep(60), rep(60)];
  assert.equal(recentDelta(reports), 20);
});

test("practiced count = answered questions + quiz questions", () => {
  assert.equal(practicedCount([rep(50), rep(60)], [{ totalQuestions: 5 } as never]), 9);
});

test("lowest axis", () => {
  const r = rep(50);
  r.rubricScores.communication = 31;
  assert.deepEqual(lowestAxis(r), { key: "communication", score: 31 });
});

test("newcomer gets CV + interview suggestions, capped at 3, never empty", () => {
  const a = nextActions({ reports: [], latestCv: undefined, targetTrack: "software" });
  assert.deepEqual(a.map((x) => x.id), ["noCv", "noInterview"]);
  const b = nextActions({ reports: [rep(90, "software", 95)], latestCv: cv(90), targetTrack: "software" });
  assert.deepEqual(b.map((x) => x.id), ["more"]);
});

test("track gap, weak axis, low CV and missing skills are detected from data", () => {
  const a = nextActions({ reports: [rep(60, "cloud", 40)], latestCv: cv(50, ["Kafka"]), targetTrack: "software", limit: 10 });
  assert.deepEqual(a.map((x) => x.id), ["weakAxis", "trackGap", "lowCv", "missing"]);
  assert.equal(a[3].vars?.skills, "Kafka");
});

test("study context prefers the intended role and level and excludes unrelated gaps", () => {
  const junior = { ...cv(72, ["Redis"]), targetTrack: "software", targetLevel: "Junior",
    detectedSkills: ["TypeScript"], detectedProjects: ["Order Ledger"], rawText: "private CV content" } satisfies CVAnalysis;
  const senior = { ...junior, targetLevel: "Senior", missingSkills: ["Kubernetes"] } satisfies CVAnalysis;
  const data = { ...junior, targetTrack: "data" } satisfies CVAnalysis;
  assert.equal(selectStudyCv([data, senior, junior], "software", "Junior"), junior);
  assert.equal(selectStudyCv([data], "software", "Junior"), undefined);
  assert.deepEqual(studyContextFromCv(senior, "Junior"), {
    skills: ["TypeScript"], gaps: [], projects: ["Order Ledger"],
  });
});

console.log(`\n${n} tests passed`);
