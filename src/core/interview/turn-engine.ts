import {
  asEnum,
  asNumber,
  asString,
  asStringArray,
  isRecord,
  normalizeForMatch,
  quoteAppearsIn,
} from "@/core/ai/json-tools";
import { PlannedQuestion } from "@/core/interview/planner";
import { InterviewConfig, PressureLevel } from "@/types";

export interface TurnEval {
  answeredQuestion: boolean;
  /** 0 no answer, 1 generic, 2 main idea, 3 mechanism + example, 4 trade-offs / numbers */
  depth: number;
  covered: string[];
  missing: string[];
  cvClaimCheck: "consistent" | "vague" | "contradiction" | "n/a";
  followUpFocus: string;
  evidence: string;
  source: "llm" | "heuristic";
}

export interface TurnBrain {
  evaluation: TurnEval;
  probeReply: string;
  nextReply: string;
}

const stripMarkdown = (s: string) => s.replace(/[*#`_>]/g, "").replace(/\s+/g, " ").trim();

export function sanitizeTurnBrain(raw: unknown, answer: string): TurnBrain | null {
  if (!isRecord(raw) || !isRecord(raw.evaluation)) return null;
  const e = raw.evaluation;

  const depth = Math.round(asNumber(e.depth, 0, 4, NaN));
  if (!Number.isFinite(depth)) return null;

  const evidenceRaw = asString(e.evidence, 240);
  const evaluation: TurnEval = {
    answeredQuestion: e.answeredQuestion === false ? false : true,
    depth,
    covered: asStringArray(e.covered, 6, 140),
    missing: asStringArray(e.missing, 3, 140),
    cvClaimCheck: asEnum(
      e.cvClaimCheck,
      ["consistent", "vague", "contradiction", "n/a"] as const,
      "n/a"
    ),
    followUpFocus: asString(e.followUpFocus, 200),
    // Evidence must be a real quote from the candidate; otherwise drop it.
    evidence: evidenceRaw && quoteAppearsIn(evidenceRaw, answer) ? evidenceRaw : "",
    source: "llm",
  };

  return {
    evaluation,
    probeReply: stripMarkdown(asString(raw.probeReply, 700)),
    nextReply: stripMarkdown(asString(raw.nextReply, 700)),
  };
}

// ---------------------------------------------------------------------------
// Rule-based evaluation, used when the LLM is unavailable or returns garbage
// ---------------------------------------------------------------------------

function contentTokens(s: string): string[] {
  return Array.from(
    new Set(
      normalizeForMatch(s)
        .replace(/[^\p{L}\p{N}\s]/gu, " ")
        .split(/\s+/)
        .filter((w) => w.length >= 4)
    )
  );
}

export function heuristicEvaluate(
  answer: string,
  question: PlannedQuestion | null
): TurnEval {
  const words = answer.trim().split(/\s+/).filter(Boolean);
  const normalized = normalizeForMatch(answer);
  const covered: string[] = [];
  const missing: string[] = [];

  for (const kp of question?.keyPoints ?? []) {
    const toks = contentTokens(kp);
    if (toks.length === 0) continue;
    const hit = toks.filter((t) => normalized.includes(t)).length;
    (hit / toks.length >= 0.5 ? covered : missing).push(kp);
  }

  const total = covered.length + missing.length;
  const ratio = total > 0 ? covered.length / total : 0.5;
  const hasTradeoff = /(đánh đổi|trade-?off|nhược điểm|edge case|ngoại lệ|khi (tải|lỗi)|thay vào đó|so với)/i.test(answer);
  const hasNumber = /\d/.test(answer);

  let depth = words.length < 8 ? 0 : ratio >= 0.75 ? 3 : ratio >= 0.4 ? 2 : 1;
  if (depth >= 2 && (hasTradeoff || hasNumber) && words.length >= 40) depth = Math.min(4, depth + 1);
  if (words.length < 20) depth = Math.min(depth, 1);

  return {
    answeredQuestion: words.length >= 8,
    depth,
    covered,
    missing: missing.slice(0, 3),
    cvClaimCheck: "n/a",
    followUpFocus: missing[0] ?? "",
    evidence: "",
    source: "heuristic",
  };
}

// ---------------------------------------------------------------------------
// Policy: code decides whether to probe or move on (not the LLM)
// ---------------------------------------------------------------------------

export function maxFollowUps(pressure: PressureLevel): number {
  return pressure === "strict" ? 2 : 1;
}

export function decideNextStep(params: {
  evaluation: TurnEval;
  followUpCount: number;
  pressure: PressureLevel;
}): "probe" | "next" {
  const { evaluation: ev, followUpCount, pressure } = params;
  if (followUpCount >= maxFollowUps(pressure)) return "next";
  if (pressure === "friendly") return ev.depth <= 1 ? "probe" : "next";
  if (pressure === "strict") return ev.depth < 4 ? "probe" : "next";
  return ev.depth <= 2 && (ev.missing.length > 0 || !ev.answeredQuestion || ev.depth <= 1)
    ? "probe"
    : "next";
}

// ---------------------------------------------------------------------------
// Deterministic spoken lines (used when the LLM does not produce a usable reply)
// ---------------------------------------------------------------------------

export function fallbackNextReply(
  config: InterviewConfig,
  mainQuestionIndex: number,
  next: PlannedQuestion
): string {
  const isVi = config.language === "vi";
  if (isVi) {
    return mainQuestionIndex === 0
      ? `Cảm ơn phần giới thiệu của bạn. Chúng ta đi vào câu hỏi chuyên môn đầu tiên nhé: ${next.text}`
      : `Ghi nhận câu trả lời của bạn. Chuyển sang câu hỏi tiếp theo: ${next.text}`;
  }
  return mainQuestionIndex === 0
    ? `Thanks for the introduction. Let's dive into our first core question: ${next.text}`
    : `Got it, thanks for sharing. Moving on to our next question: ${next.text}`;
}

export function fallbackProbeReply(
  config: InterviewConfig,
  evaluation: TurnEval,
  question: PlannedQuestion | null
): string {
  const isVi = config.language === "vi";
  const focus = evaluation.followUpFocus || evaluation.missing[0];
  const fromBank = question?.followups?.[0];
  if (isVi) {
    if (focus) {
      return `Mình hiểu hướng của bạn rồi. Bạn nói rõ thêm giúp mình về "${focus}": cơ chế hoạt động ra sao và trade-off là gì?`;
    }
    return fromBank
      ? `Cảm ơn bạn. ${fromBank}`
      : "Mình hiểu hướng của bạn rồi. Nếu gặp edge case hoặc tải cao, phương án này có nhược điểm gì và bạn đo lường hiệu quả bằng chỉ số nào?";
  }
  return focus
    ? `Thanks. Could you go deeper on "${focus}": how does it work and what are the trade-offs?`
    : fromBank ?? "Thanks. What are the main trade-offs or edge cases of this approach under high load, and how would you measure success?";
}

export function fallbackClosingReply(config: InterviewConfig): string {
  return config.language === "vi"
    ? 'Cảm ơn chia sẻ rất rõ ràng của bạn. Chúng ta đã hoàn thành các câu hỏi chính của buổi phỏng vấn! Bạn bấm "Kết thúc & Xem báo cáo" để nhận đánh giá chi tiết và lộ trình cải thiện nhé.'
    : 'Thank you for your thoughtful answers! We have completed the core questions. Click "Finish & View Report" to see your detailed breakdown and improvement plan.';
}

// ---------------------------------------------------------------------------
// Matching helpers
// ---------------------------------------------------------------------------

function overlapRatio(a: string, b: string): number {
  const ta = contentTokens(a);
  if (ta.length === 0) return 0;
  const nb = normalizeForMatch(b);
  return ta.filter((t) => nb.includes(t)).length / ta.length;
}

/** True when a spoken line still contains the substance of the question it should ask. */
export function coversQuestion(reply: string, questionText: string): boolean {
  return overlapRatio(questionText, reply) >= 0.4;
}

/** Finds which planned question an interviewer line was asking (best token overlap, min 40%). */
export function matchQuestion(
  aiText: string,
  plan: PlannedQuestion[]
): PlannedQuestion | null {
  let best: PlannedQuestion | null = null;
  let bestScore = 0.4;
  for (const q of plan) {
    const s = overlapRatio(q.text, aiText);
    if (s > bestScore) {
      best = q;
      bestScore = s;
    }
  }
  return best;
}
