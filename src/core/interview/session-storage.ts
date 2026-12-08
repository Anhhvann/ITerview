import type { InterviewConfig } from "@/types";
import type { PersistedRoom } from "./room-machine";

/**
 * The in-progress interview lives in its own localStorage key (not the big app store) so
 * every keystroke does not re-serialize the whole app state. Included in "delete all my data".
 */
export const ACTIVE_SESSION_KEY = "intervai_active_session_v1";

export type InputMode = "voice" | "text";

export interface ActiveSession {
  id: string;
  config: InterviewConfig;
  inputMode: InputMode;
  startedAt: number;
  elapsedSec: number;
  room: PersistedRoom;
}

export function loadActiveSession(): ActiveSession | null {
  try {
    const raw = localStorage.getItem(ACTIVE_SESSION_KEY);
    if (!raw) return null;
    const s = JSON.parse(raw) as ActiveSession;
    if (!s?.id || !s.config || !s.room || !Array.isArray(s.room.turns)) return null;
    return s;
  } catch {
    return null;
  }
}

export function saveActiveSession(s: ActiveSession) {
  try {
    localStorage.setItem(ACTIVE_SESSION_KEY, JSON.stringify(s));
  } catch {
    /* quota or private mode: the interview still works, it just cannot be resumed */
  }
}

export function clearActiveSession(id?: string) {
  try {
    if (id) {
      const cur = loadActiveSession();
      if (cur && cur.id !== id) return;
    }
    localStorage.removeItem(ACTIVE_SESSION_KEY);
  } catch {
    /* ignore */
  }
}

export function newSessionId() {
  return `sess_${Date.now()}`;
}
