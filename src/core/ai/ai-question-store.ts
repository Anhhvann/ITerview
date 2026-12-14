import type { BankQuestion, ITTrackId } from "@/types";

export const AI_Q_KEY = "intervai_ai_questions_v1";
const keyFor = (userId?: string | null) => (userId ? `${AI_Q_KEY}_${userId}` : AI_Q_KEY);

/** Questions the user generated with AI (isolated per user account in browser storage). */
export function loadAiQuestions(userId?: string | null): BankQuestion[] {
  if (typeof localStorage === "undefined") return [];
  try {
    const v = JSON.parse(localStorage.getItem(keyFor(userId)) || "[]");
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

export function saveAiQuestions(list: BankQuestion[], userId?: string | null): void {
  localStorage.setItem(keyFor(userId), JSON.stringify(list.slice(0, 200)));
}

/** Lean copies for a session config: the interviewer only needs the question and its key points. */
export function aiQuestionsForSession(track: ITTrackId, max = 30, userId?: string | null): BankQuestion[] {
  return loadAiQuestions(userId)
    .filter((q) => q.track === track && q.kind !== "mcq")
    .slice(0, max)
    .map((q) => ({ ...q, sampleAnswer: "", explanation: "" }));
}
