import { buildFallbackCVAnalysis } from "@/core/ai/fallback-engine";
import {
  asNumber,
  asString,
  asStringArray,
  isRecord,
  quoteAppearsIn,
} from "@/core/ai/json-tools";
import { callLLMJson, usesLocalLLM } from "@/core/ai/llm-client";
import {
  CV_CRITERIA,
  CvCriterionId,
  buildCvJudgeSystemPrompt,
  buildCvJudgeUserPrompt,
} from "@/core/ai/prompts-v2";
import { CvFacts, computeCvFacts, sanitizeCvText } from "@/core/cv/facts";
import { extractStructuredCVSignals } from "@/core/cv/parser";
import { buildStructuralProfile, numberedCv, redactContact, validateSemanticProfile } from "./profile";
import { IT_TRACKS } from "@/config/tracks";
import {
  AIProvider,
  CVAnalysis,
  CVCategoryScore,
  CVGeneralFix,
  CVJdRequirement,
  CVPredictedQuestion,
  CVRewriteSuggestion,
  CareerLevel,
  ITTrackId,
} from "@/types";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface JudgedCriterion {
  id: CvCriterionId;
  score: number; // 0-4
  evidence: string[];
  issue: string;
  fix: string;
}

interface JudgeOutput {
  summary: string;
  criteria: JudgedCriterion[];
  strengths: string[];
  weaknesses: string[];
  profile: unknown;
  missingSkills: string[];
  rewrites: JudgedRewrite[];
  generalFixes: CVGeneralFix[];
  questions: CVPredictedQuestion[];
  jdRequirements: CVJdRequirement[];
  suggestedQuestions: string[];
}

interface JudgedRewrite {
  kind: "impact" | "jd";
  section: string;
  original: string;
  improved: string;
  issue: string;
  reason: string;
  jdPhrase: string;
  needsInput: string[];
}

const pick = <T extends string>(v: unknown, allowed: readonly T[], dflt: T): T =>
  typeof v === "string" && (allowed as readonly string[]).includes(v.trim().toLowerCase())
    ? (v.trim().toLowerCase() as T)
    : dflt;

const QUESTION_TYPES = ["deep", "project", "theory", "tradeoff", "behavioral"] as const;
const JD_GROUPS = ["experience", "skills", "domain", "language", "education", "other"] as const;

export interface CvEvidenceEntry {
  quotes: string[];
  verified: boolean;
}

export type CVAnalysisV2 = CVAnalysis & {
  /** Verbatim quotes backing each category score. */
  evidence: Record<string, CvEvidenceEntry>;
  /** Attempts to steer the grader found inside the CV text. */
  integrityFlags: string[];
  /** Set when the AI could not be used and rule-based scoring was returned instead. */
  degradedReason?: string;
  rewriteNeedsInput: string[][];
};

export interface AIRequestParams {
  provider?: AIProvider;
  apiKey?: string;
  baseUrl?: string;
  model?: string;
}

// ---------------------------------------------------------------------------
// Sanitizing the judge output
// ---------------------------------------------------------------------------

/** The shared Ollama server has a ~4k context and CPU speed: keep prompts within it, cutting on line boundaries. */
function fitForLocal(text: string, local: boolean, max: number): string {
  if (!local || text.length <= max) return text;
  const cut = text.slice(0, max);
  const nl = cut.lastIndexOf("\n");
  return nl > max * 0.6 ? cut.slice(0, nl) : cut;
}

function sanitizeJudge(raw: unknown): JudgeOutput | null {
  if (!isRecord(raw) || !Array.isArray(raw.criteria)) return null;

  const criteria: JudgedCriterion[] = [];
  for (const c of raw.criteria) {
    if (!isRecord(c)) continue;
    const id = c.id as CvCriterionId;
    if (!(CV_CRITERIA as readonly string[]).includes(id)) continue;
    if (criteria.some((x) => x.id === id)) continue;
    criteria.push({
      id,
      score: Math.round(asNumber(c.score, 0, 4, 2)),
      evidence: asStringArray(c.evidence, 3, 240),
      issue: asString(c.issue, 260),
      fix: asString(c.fix, 260),
    });
  }
  if (criteria.length < 3) return null;

  const rewrites = Array.isArray(raw.rewrites)
    ? raw.rewrites
        .filter(isRecord)
        .slice(0, 6)
        .map((r): JudgedRewrite => ({
          kind: pick(r.kind, ["impact", "jd"] as const, "impact"),
          section: asString(r.section, 80, "CV"),
          original: asString(r.original, 400),
          improved: asString(r.improved, 500),
          issue: asString(r.issue, 260),
          reason: asString(r.reason, 320),
          jdPhrase: asString(r.jdPhrase, 120),
          needsInput: asStringArray(r.needsInput, 4, 160),
        }))
        .filter((r) => r.original && r.improved)
    : [];

  const generalFixes = Array.isArray(raw.generalFixes)
    ? raw.generalFixes
        .filter(isRecord)
        .map((g) => ({ issue: asString(g.issue, 260), fix: asString(g.fix, 320) }))
        .filter((g) => g.issue)
        .slice(0, 3)
    : [];

  const questions: CVPredictedQuestion[] = Array.isArray(raw.questions)
    ? raw.questions
        .filter(isRecord)
        .map((q) => ({
          question: asString(q.question, 300),
          topic: asString(q.topic, 40),
          type: pick(q.type, QUESTION_TYPES, "deep"),
          difficulty: pick(q.difficulty, ["easy", "medium", "hard"] as const, "medium"),
          reason: asString(q.reason, 320),
        }))
        .filter((q) => q.question)
        .slice(0, 6)
    : [];

  const jdRequirements: CVJdRequirement[] = Array.isArray(raw.jdRequirements)
    ? raw.jdRequirements
        .filter(isRecord)
        .map((j) => ({
          requirement: asString(j.requirement, 200).replace(/^(ưu tiên|bắt buộc|yêu cầu|nice to have|required|preferred)\s*[:\-–]\s*/i, ""),
          group: pick(j.group, JD_GROUPS, "other"),
          mandatory: j.mandatory !== false,
          status: pick(j.status, ["met", "partial", "missing"] as const, "missing"),
          evidence: asString(j.evidence, 360),
          reason: asString(j.reason, 220),
          advice: asString(j.advice, 260),
        }))
        .filter((j) => j.requirement)
        .slice(0, 10)
    : [];

  return {
    generalFixes,
    questions,
    jdRequirements,
    summary: asString(raw.summary, 800),
    criteria,
    strengths: asStringArray(raw.strengths, 5, 320),
    weaknesses: asStringArray(raw.weaknesses, 5, 320),
    profile: raw.profile,
    // Keep a short skill name: drop the model's explanation after a dash, colon or parenthesis.
    missingSkills: asStringArray(raw.missingSkills, 6, 200)
      .map((x) => x.split(/\s[–—-]\s|:|\(/)[0].trim().slice(0, 40))
      .filter(Boolean),
    rewrites,
    suggestedQuestions: asStringArray(raw.suggestedQuestions, 6, 300),
  };
}

// ---------------------------------------------------------------------------
// Deterministic estimates (0-4) used to anchor / replace the LLM judgement
// ---------------------------------------------------------------------------

function deterministicScores(params: {
  facts: CvFacts;
  detectedSkillCount: number;
  trackKeywordCount: number;
  projectCount: number;
  jdCoverage: number | null; // 0-1 or null when there is no usable JD
}): Record<CvCriterionId, number> {
  const { facts, detectedSkillCount, trackKeywordCount, projectCount, jdCoverage } = params;

  const format = Math.min(
    4,
    (facts.hasEmail || facts.hasPhone ? 1 : 0) +
      (facts.hasLink ? 1 : 0) +
      (facts.sectionCount >= 3 ? 1 : 0) +
      (facts.wordCount >= 150 && facts.wordCount <= 900 ? 1 : 0)
  );

  const kwRatio = Math.min(1, detectedSkillCount / Math.max(6, Math.min(10, trackKeywordCount)));
  const keywords = Math.round(kwRatio * 4);

  const impact =
    facts.statementCount < 3
      ? 1
      : facts.metricRatio >= 0.35
      ? 4
      : facts.metricRatio >= 0.2
      ? 3
      : facts.metricRatio >= 0.1
      ? 2
      : facts.metricStatements > 0
      ? 1
      : 0;

  const depth = Math.min(
    4,
    (projectCount >= 2 ? 2 : projectCount >= 1 ? 1 : 0) +
      (facts.actionRatio >= 0.4 ? 1 : 0) +
      (facts.statementCount >= 12 ? 1 : 0)
  );

  const jdMatch = jdCoverage === null ? keywords : Math.round(jdCoverage * 4);

  return { format, keywords, impact, depth, jdMatch };
}

// ---------------------------------------------------------------------------
// Never present invented numbers as if they came from the CV
// ---------------------------------------------------------------------------

export function neutralizeInventedNumbers(
  improved: string,
  cvText: string
): { text: string; replaced: number } {
  const cvDigits = cvText.replace(/\s+/g, "");
  let replaced = 0;
  const text = improved.replace(/\d+(?:[.,]\d+)?/g, (m) => {
    if (cvDigits.includes(m)) return m;
    replaced++;
    return "[X]";
  });
  return { text, replaced };
}

function finalizeRewrite(
  r: { section: string; original: string; improved: string; reason: string; needsInput: string[] } & Partial<JudgedRewrite>,
  cvText: string,
  requireOriginalInCv: boolean
): { suggestion: CVRewriteSuggestion; needsInput: string[] } | null {
  if (requireOriginalInCv && !quoteAppearsIn(r.original, cvText)) return null;
  const { text, replaced } = neutralizeInventedNumbers(r.improved, cvText);
  const needsInput = [...r.needsInput];
  if (replaced > 0) needsInput.push("Thay [X] bằng số liệu thật của bạn (không dùng số bịa).");
  return {
    suggestion: {
      section: r.section,
      original: r.original,
      improved: text,
      reason: r.reason,
      ...(r.kind ? { kind: r.kind } : {}),
      ...(r.issue ? { issue: r.issue } : {}),
      ...(r.kind === "jd" && r.jdPhrase ? { jdPhrase: r.jdPhrase } : {}),
    },
    needsInput: Array.from(new Set(needsInput)),
  };
}

// ---------------------------------------------------------------------------
// Main entry
// ---------------------------------------------------------------------------

const CATEGORY_LABELS: Record<CvCriterionId, string> = {
  format: "Bố cục & Chuẩn ATS",
  keywords: "Từ khóa Kỹ thuật",
  impact: "Tác động & Số liệu",
  depth: "Độ sâu Dự án / Kinh nghiệm",
  jdMatch: "Độ khớp Vị trí / JD",
};

const CATEGORY_WEIGHTS: Record<CvCriterionId, number> = {
  format: 0.2,
  keywords: 0.25,
  impact: 0.25,
  depth: 0.15,
  jdMatch: 0.15,
};

export async function analyzeCv(params: {
  id: string;
  fileName: string;
  rawText: string;
  jdText?: string;
  track: ITTrackId;
  level: CareerLevel;
  ai: AIRequestParams;
}): Promise<CVAnalysisV2> {
  const { id, fileName, jdText, track, level, ai } = params;
  const cvText = sanitizeCvText(redactContact(params.rawText), 12000);
  const structuralProfile = buildStructuralProfile(params.rawText);
  const trackMeta = IT_TRACKS[track];

  const facts = computeCvFacts(sanitizeCvText(params.rawText, 12000));
  const signals = extractStructuredCVSignals(cvText, track);
  const jdUsable = !!jdText && jdText.trim().length > 20;
  const jdSignals = jdUsable ? extractStructuredCVSignals(jdText!, track) : null;

  const jdSkills = jdSignals?.detectedSkills ?? [];
  const jdMissing = jdSkills.filter(
    (s) => !signals.detectedSkills.some((c) => c.toLowerCase() === s.toLowerCase())
  );
  const jdCoverage =
    jdSkills.length > 0 ? (jdSkills.length - jdMissing.length) / jdSkills.length : null;

  const det = deterministicScores({
    facts,
    detectedSkillCount: signals.detectedSkills.length,
    trackKeywordCount: trackMeta.hotKeywords.length,
    projectCount: structuralProfile.projects.length,
    jdCoverage,
  });

  const fallback = buildFallbackCVAnalysis({
    id,
    fileName,
    rawText: params.rawText,
    jdText: jdText || undefined,
    track,
    level,
  });

  // Fallback rewrites contain illustrative numbers; never show them as facts.
  const fallbackRewrites = fallback.rewriteSuggestions.map((r) => ({
    ...r,
    improved: neutralizeInventedNumbers(r.improved, cvText).text,
  }));

  const judged = await callLLMJson<JudgeOutput>(
    {
      systemPrompt: buildCvJudgeSystemPrompt(track, level, jdUsable),
      userPrompt: buildCvJudgeUserPrompt(
        fitForLocal(numberedCv(params.rawText), usesLocalLLM(ai), 4200),
        fitForLocal(redactContact(jdText ?? ""), usesLocalLLM(ai), 1200),
        { email: facts.hasEmail, phone: facts.hasPhone, link: facts.hasLink }
      ),
      provider: ai.provider,
      apiKey: ai.apiKey,
      baseUrl: ai.baseUrl,
      model: ai.model,
      temperature: 0.1,
      // The judge returns scores, evidence, a profile and rewrites; 4k tokens cut it off mid-JSON on long CVs.
      maxOutputTokens: usesLocalLLM(ai) ? undefined : 14000,
      timeoutMs: 120000,
      localTimeoutMs: 230000,
    },
    sanitizeJudge
  );

  if (!judged.ok) {
    const reasonText =
      judged.reason === "no_provider"
        ? "Chưa cấu hình AI nên điểm dưới đây chỉ dựa trên luật kiểm tra tự động."
        : "AI chưa phản hồi hợp lệ nên điểm dưới đây chỉ dựa trên luật kiểm tra tự động.";
    return {
      ...fallback,
      profile: structuralProfile,
      detectedProjects: structuralProfile.projects.flatMap((p) => p.name?.map((c) => c.value) ?? []),
      summary: `${reasonText} ${fallback.summary}`,
      rewriteSuggestions: fallbackRewrites,
      evidence: {},
      integrityFlags: facts.integrityFlags,
      degradedReason: judged.reason,
      rewriteNeedsInput: fallbackRewrites.map(() => [
        "Thay [X] bằng số liệu thật của bạn (không dùng số bịa).",
      ]),
    };
  }

  const out = judged.data;
  const evidence: Record<string, CvEvidenceEntry> = {};
  const categoryScores: CVCategoryScore[] = [];
  const finalScore100: Record<CvCriterionId, number> = {} as Record<CvCriterionId, number>;

  for (const key of CV_CRITERIA) {
    const c = out.criteria.find((x) => x.id === key);
    const validQuotes = (c?.evidence ?? []).filter((q) => quoteAppearsIn(q, cvText));
    const verified = !!c && validQuotes.length > 0;

    // Verified judgement is blended with the rule-based estimate; unverified falls back to rules.
    const s4 = verified ? 0.6 * (Math.round(c!.score * 2) / 2) + 0.4 * det[key] : det[key];
    const s100 = Math.round((Math.max(0, Math.min(4, s4)) / 4) * 100);
    finalScore100[key] = s100;
    evidence[key] = { quotes: validQuotes, verified };

    const text = c
      ? [c.issue, c.fix && `Cách sửa: ${c.fix}`].filter(Boolean).join(" ")
      : "";
    categoryScores.push({
      key,
      label: CATEGORY_LABELS[key],
      score: s100,
      feedback:
        (verified ? text : `${text} (Chưa có trích dẫn xác minh nên điểm theo luật tự động.)`).trim() ||
        "Chưa đủ dữ liệu để nhận xét tiêu chí này.",
    });
  }

  const atsScore = Math.round(
    CV_CRITERIA.reduce((acc, k) => acc + finalScore100[k] * CATEGORY_WEIGHTS[k], 0)
  );

  const rewrites: CVRewriteSuggestion[] = [];
  const rewriteNeedsInput: string[][] = [];
  for (const r of out.rewrites) {
    const f = finalizeRewrite(r, cvText, true);
    if (f) {
      rewrites.push(f.suggestion);
      rewriteNeedsInput.push(f.needsInput);
    }
  }

  const profile = validateSemanticProfile(out.profile, params.rawText, structuralProfile);
  const projects = profile.projects.flatMap((p) => p.name?.map((c) => c.value) ?? []);
  // Never list as missing a skill the CV already shows (the model sometimes repeats known skills).
  const present = new Set(signals.detectedSkills.map((x) => x.toLowerCase()));
  const cvLower = cvText.toLowerCase();
  const missingSkills = Array.from(
    new Set([...jdMissing, ...out.missingSkills, ...signals.missingSkills])
  ).filter((skill) => !present.has(skill.toLowerCase()) && !cvLower.includes(skill.toLowerCase())).slice(0, 6);

  return {
    id,
    fileName,
    uploadedAt: new Date().toISOString(),
    targetTrack: track,
    targetLevel: level,
    rawText: params.rawText,
    jdText: jdText || undefined,
    atsScore,
    jdMatchScore: finalScore100.jdMatch,
    summary: out.summary || fallback.summary,
    detectedSkills:
      signals.detectedSkills.length > 0 ? signals.detectedSkills : fallback.detectedSkills,
    missingSkills,
    detectedProjects: projects,
    profile,
    categoryScores,
    strengths: out.strengths.length > 0 ? out.strengths : fallback.strengths,
    weaknesses: out.weaknesses.length > 0 ? out.weaknesses : fallback.weaknesses,
    rewriteSuggestions: rewrites,
    suggestedQuestions:
      out.questions.length > 0
        ? out.questions.map((q) => q.question)
        : out.suggestedQuestions.length > 0
        ? out.suggestedQuestions
        : fallback.suggestedQuestions,
    ...(out.questions.length > 0 ? { questionDetails: out.questions } : {}),
    ...(out.generalFixes.length > 0 ? { generalFixes: out.generalFixes } : {}),
    ...(jdUsable && out.jdRequirements.length > 0 ? { jdRequirements: out.jdRequirements } : {}),
    engineUsed: judged.engineUsed,
    evidence,
    integrityFlags: facts.integrityFlags,
    rewriteNeedsInput,
  };
}
