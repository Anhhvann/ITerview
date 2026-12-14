import { analyzeTextFillers } from "@/core/speech/metrics";
import type { InterviewLanguage, InterviewPhase, InterviewTurn } from "@/types";

/**
 * Typed state machine for the interview room. Pure: no timers, no network, no DOM.
 * The room hook performs side effects (STT, TTS, fetch) by reacting to `status` / `request`.
 *
 *   thinking --AI_REPLY--> asking --AI_SPOKEN--> waiting <--TOGGLE_MIC--> listening
 *        ^                    |  (Esc / mic / typing cuts the voice)          |
 *        |                    v                                               | SEND
 *        +------ SEND --------+-------------------------------------------<---+
 *   any failure -> error (answer kept) --RETRY--> thinking
 *   FINISH -> finishing -> done
 */

export type RoomStatus = "asking" | "waiting" | "listening" | "thinking" | "error" | "finishing" | "done";
export type RequestKind = "turn" | "evaluate";

export interface RoomState {
  status: RoomStatus;
  language: InterviewLanguage;
  turns: InterviewTurn[];
  phase: InterviewPhase;
  mainIdx: number;
  followUps: number;
  /** Editable text of the answer being composed. */
  draft: string;
  /** Not-yet-final speech recognition text. */
  interim: string;
  /** In-flight request. Responses carrying another id are stale and ignored. */
  request: { id: number; kind: RequestKind } | null;
  nextRequestId: number;
  error: { kind: RequestKind; message: string } | null;
  micError: string | null;
  finishAfterTurn?: boolean;
  // ---- per-answer speech metrics, measured in code ----
  usedVoice: boolean;
  listenStartedAt: number | null;
  listenMs: number;
  lastActivityAt: number | null;
  silenceMs: number;
}

export const SILENCE_GAP_MS = 1500;

export type RoomAction =
  | { type: "START"; t: number }
  | { type: "AI_REPLY"; requestId: number; reply: string; nextPhase: InterviewPhase; nextIdx: number; nextFollowUps: number; isFollowUp: boolean; questionId?: string; evaluation?: unknown; t: number }
  | { type: "AI_SPOKEN" }
  | { type: "STOP_AI" }
  | { type: "TOGGLE_MIC"; t: number }
  | { type: "SPEECH"; t: number; interim: string; final?: string }
  | { type: "MIC_ERROR"; message: string }
  | { type: "EDIT_DRAFT"; text: string }
  | { type: "SEND"; t: number }
  | { type: "PRACTICE_RETRY"; t: number; text: string }
  | { type: "SKIP_QUESTION"; t: number }
  | { type: "SERVER_ROOM"; requestId?: number; saved: PersistedRoom; speak?: boolean }
  | { type: "REQUEST_FAILED"; requestId: number; message: string }
  | { type: "RETRY" }
  | { type: "FINISH"; t?: number }
  | { type: "FINISHED"; requestId: number }
  | { type: "RESTORE"; saved: PersistedRoom };

export interface PersistedRoom {
  language: InterviewLanguage;
  turns: InterviewTurn[];
  phase: InterviewPhase;
  mainIdx: number;
  followUps: number;
  draft: string;
  finishAfterTurn?: boolean;
}

const freshAnswer = {
  usedVoice: false,
  listenStartedAt: null,
  listenMs: 0,
  lastActivityAt: null,
  silenceMs: 0,
} as const;

export function initialRoomState(language: InterviewLanguage): RoomState {
  return {
    status: "thinking",
    language,
    turns: [],
    phase: "GREETING",
    mainIdx: 0,
    followUps: 0,
    draft: "",
    interim: "",
    request: null,
    nextRequestId: 1,
    error: null,
    micError: null,
    ...freshAnswer,
  };
}

const withRequest = (s: RoomState, kind: RequestKind): RoomState => ({
  ...s,
  request: { id: s.nextRequestId, kind },
  nextRequestId: s.nextRequestId + 1,
  error: null,
});

/** Adds the open listening interval up to `t` to listenMs. */
function closeListening(s: RoomState, t: number): RoomState {
  if (s.listenStartedAt === null) return s;
  return { ...s, listenMs: s.listenMs + Math.max(0, t - s.listenStartedAt), listenStartedAt: null };
}

export const canCompose = (s: RoomState) => (s.status === "asking" || s.status === "waiting" || s.status === "listening") && s.phase !== "COMPLETED";

export function roomReducer(s: RoomState, a: RoomAction): RoomState {
  switch (a.type) {
    case "START": {
      if (s.request || s.turns.length > 0) return s;
      return withRequest({ ...s, status: "thinking" }, "turn");
    }

    case "AI_REPLY": {
      if (!s.request || s.request.id !== a.requestId || s.request.kind !== "turn") return s; // stale
      const turn: InterviewTurn = {
        id: `t_ai_${a.t}_${s.turns.length}`,
        speaker: "ai",
        text: a.reply,
        timestamp: new Date(a.t).toISOString(),
        phase: a.nextPhase,
        isFollowUp: a.isFollowUp,
        questionId: a.questionId,
        evaluation: a.evaluation,
      };
      const updated: RoomState = {
        ...s,
        turns: [...s.turns, turn],
        phase: a.nextPhase,
        mainIdx: a.nextIdx,
        followUps: a.nextFollowUps,
        request: null,
        status: "asking",
        error: null,
        ...freshAnswer,
      };
      return s.finishAfterTurn ? withRequest({ ...updated, status: "finishing", finishAfterTurn: false }, "evaluate") : updated;
    }

    case "AI_SPOKEN":
      return s.status === "asking" ? { ...s, status: "waiting" } : s;

    case "STOP_AI":
      return s.status === "asking" ? { ...s, status: "waiting" } : s;

    case "TOGGLE_MIC": {
      if (!canCompose(s) && s.status !== "listening") return s;
      if (s.status === "listening") {
        return { ...closeListening(s, a.t), status: "waiting", interim: "" };
      }
      // asking (barge-in) or waiting -> listening
      if (s.phase === "COMPLETED") return s;
      return { ...s, status: "listening", usedVoice: true, listenStartedAt: a.t, lastActivityAt: null, micError: null };
    }

    case "SPEECH": {
      // A final phrase can still arrive just after the user pressed stop: keep it in the draft.
      if (s.status === "waiting" && a.final) return { ...s, draft: `${s.draft} ${a.final}`.trim(), interim: "" };
      if (s.status !== "listening") return s;
      const ref = s.lastActivityAt ?? s.listenStartedAt ?? a.t;
      const gap = a.t - ref;
      const silenceMs = gap > SILENCE_GAP_MS ? s.silenceMs + gap : s.silenceMs;
      const draft = a.final ? `${s.draft} ${a.final}`.trim() : s.draft;
      return { ...s, draft, interim: a.interim, silenceMs, lastActivityAt: a.t };
    }

    case "MIC_ERROR":
      if (s.status !== "listening") return { ...s, micError: a.message };
      return { ...s, status: "waiting", interim: "", micError: a.message, listenStartedAt: null };

    case "EDIT_DRAFT": {
      if (!canCompose(s)) return s;
      // typing while the interviewer talks cuts the voice (status asking -> waiting)
      return { ...s, draft: a.text, status: s.status === "asking" ? "waiting" : s.status };
    }

    case "PRACTICE_RETRY": {
      if (!["waiting", "asking"].includes(s.status) || s.draft.trim()) return s;
      const turn: InterviewTurn = {
        id: `t_user_${a.t}_${s.turns.length}`, speaker: "user", text: a.text,
        timestamp: new Date(a.t).toISOString(), phase: s.phase, retryPrevious: true, inputMode: "text",
      };
      return withRequest({ ...s, status: "thinking", turns: [...s.turns, turn] }, "turn");
    }

    case "SKIP_QUESTION": {
      if (!["MAIN_QUESTION", "FOLLOW_UP"].includes(s.phase) || !["asking", "waiting"].includes(s.status) ||
          s.draft.trim() || s.interim.trim()) return s;
      const draft = s.language === "vi" ? "Cho em bỏ qua câu này." : "Skip this question.";
      return roomReducer({ ...s, draft }, { type: "SEND", t: a.t });
    }

    case "SEND": {
      if (s.status !== "waiting" && s.status !== "listening" && s.status !== "asking") return s;
      if (s.phase === "COMPLETED") return s;
      const text = `${s.draft} ${s.interim}`.trim().slice(0, 4000);
      if (!text) return s;

      const closed = closeListening(s, a.t);
      const trailing = s.status === "listening" && s.lastActivityAt !== null ? Math.max(0, a.t - s.lastActivityAt) : 0;
      const voice = s.usedVoice;
      const speechMs = Math.max(0, closed.listenMs - trailing - closed.silenceMs);
      const fillers = analyzeTextFillers(text, s.language);

      const userTurn: InterviewTurn = {
        id: `t_user_${a.t}_${s.turns.length}`,
        speaker: "user",
        text,
        timestamp: new Date(a.t).toISOString(),
        phase: s.phase,
        wordCount: fillers.wordCount,
        fillerCount: fillers.count,
        inputMode: voice ? "voice" : "text",
        ...(voice ? { durationSec: Math.max(1, Math.round(speechMs / 1000)), silenceSec: Math.round(closed.silenceMs / 1000) } : {}),
      };
      return withRequest(
        { ...closed, status: "thinking", turns: [...s.turns, userTurn], draft: "", interim: "", ...freshAnswer },
        "turn"
      );
    }

    case "REQUEST_FAILED": {
      if (!s.request || s.request.id !== a.requestId) return s; // stale
      return { ...s, status: "error", request: null, error: { kind: s.request.kind, message: a.message } };
    }

    case "RETRY": {
      if (s.status !== "error" || !s.error) return s;
      const kind = s.error.kind;
      return withRequest({ ...s, status: kind === "evaluate" ? "finishing" : "thinking" }, kind);
    }

    case "FINISH": {
      if (s.status === "finishing" || s.status === "done" || s.status === "thinking") return s;
      if (s.status === "error" && s.error?.kind === "turn" && s.turns.at(-1)?.speaker === "user") {
        return withRequest({ ...s, finishAfterTurn: true, status: "thinking" }, "turn");
      }
      const submitted = roomReducer(s, { type: "SEND", t: a.t ?? Date.now() });
      if (submitted !== s) return { ...submitted, finishAfterTurn: true };
      return withRequest({ ...closeListening(s, a.t ?? Date.now()), status: "finishing", interim: "" }, "evaluate");
    }

    case "FINISHED":
      if (!s.request || s.request.id !== a.requestId || s.request.kind !== "evaluate") return s;
      return { ...s, status: "done", request: null };

    case "SERVER_ROOM": {
      if (a.requestId !== undefined && s.request?.id !== a.requestId) return s;
      const updated: RoomState = {
        ...s, turns: a.saved.turns, phase: a.saved.phase, mainIdx: a.saved.mainIdx, followUps: a.saved.followUps,
        draft: a.saved.draft, interim: "", request: null, status: a.speak ? "asking" : "waiting", error: null, ...freshAnswer,
      };
      return (s.finishAfterTurn || a.saved.finishAfterTurn) && !updated.draft && updated.turns.at(-1)?.speaker !== "user"
        ? withRequest({ ...updated, status: "finishing", finishAfterTurn: false }, "evaluate") : updated;
    }

    case "RESTORE": {
      const last = a.saved.turns[a.saved.turns.length - 1];
      const base: RoomState = {
        ...initialRoomState(a.saved.language),
        turns: a.saved.turns,
        phase: a.saved.phase,
        mainIdx: a.saved.mainIdx,
        followUps: a.saved.followUps,
        draft: a.saved.draft,
        finishAfterTurn: a.saved.finishAfterTurn,
      };
      if (!last) return withRequest({ ...base, status: "thinking" }, "turn");
      if (last.speaker === "user") {
        // The page was closed while the answer was being sent: keep the answer, let the user resend.
        return { ...base, status: "error", error: { kind: "turn", message: "interrupted" } };
      }
      return { ...base, status: "waiting" };
    }
  }
}

export const statusLabelKey = (s: RoomStatus): "listening" | "thinking" | "asking" | "waiting" =>
  s === "listening" ? "listening" : s === "thinking" || s === "finishing" ? "thinking" : s === "asking" ? "asking" : "waiting";
