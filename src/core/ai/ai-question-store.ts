import type { BankQuestion, ITTrackId } from "@/types";

export const AI_Q_KEY = "intervai_ai_questions_v1";

/** Questions the user generated with AI (browser only). */
export function loadAiQuestions(): BankQuestion[] {
  if (typeof localStorage === "undefined") return [];
  try {
    const v = JSON.parse(localStorage.getItem(AI_Q_KEY) || "[]");
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

export function saveAiQuestions(list: BankQuestion[]): void {
  localStorage.setItem(AI_Q_KEY, JSON.stringify(list.slice(0, 200)));
}

/** Lean copies for a session config: the interviewer only needs the question and its key points. */
export function aiQuestionsForSession(track: ITTrackId, max = 30): BankQuestion[] {
  return loadAiQuestions()
    .filter((q) => q.track === track && q.kind !== "mcq")
    .slice(0, max)
    .map((q) => ({ ...q, sampleAnswer: "", explanation: "" }));
}
