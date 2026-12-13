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
  token?: string;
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
    const cur = loadActiveSession();
    if (id) {
      if (cur && cur.id !== id) return;
    }
    if (cur?.token) {
      void sessionRequest(cur, { method: "DELETE", keepalive: true }).catch(() => {});
    }
    localStorage.removeItem(ACTIVE_SESSION_KEY);
  } catch {
    /* ignore */
  }
}

export function newSessionId() {
  return `sess_${createSessionToken().slice(0, 32)}`;
}

export function createSessionToken() {
  return Array.from(crypto.getRandomValues(new Uint8Array(32)), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export function sessionRequest(session: ActiveSession, init?: RequestInit) {
  const headers = new Headers(init?.headers);
  headers.set("Authorization", `Bearer ${session.token}`);
  const id = encodeURIComponent(session.id);
  return fetch(`/api/v1/interview/session?id=${id}`, { ...init, headers, cache: "no-store" });
}
