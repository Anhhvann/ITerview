import { createHash, randomUUID } from "node:crypto";
import { getAppDatabase } from "@/core/db/sqlite";
import type { InterviewConfig, InterviewReport } from "@/types";
import type { InterviewState } from "./orchestrator";

const ACTIVE_TTL = 7 * 24 * 60 * 60 * 1000;
const REPORT_TTL = 60 * 60 * 1000;
const LEASE_MS = 95_000;
let cleanupAfter = 0;

function database() {
  return getAppDatabase();
}

export function validSessionAccess(id: string, token: string) {
  return /^sess_[a-zA-Z0-9_-]{16,64}$/.test(id) && /^[a-f0-9]{64}$/.test(token);
}

const tokenHash = (token: string) => createHash("sha256").update(token).digest("hex");
export type SessionSnapshot = { config: InterviewConfig; state: InterviewState; report?: InterviewReport };
type SessionRow = { config: string; state: string; report: string | null };

export function getInterview(id: string, token: string, now = Date.now()): SessionSnapshot | undefined {
  const db = database();
  // Lazy cleanup also covers sessions abandoned when the browser crashes or loses its token.
  if (now >= cleanupAfter) {
    db.prepare("DELETE FROM interview_sessions WHERE expires_at <= ?").run(now);
    cleanupAfter = now + 60_000;
  }
  const row = db.prepare("SELECT config, state, report FROM interview_sessions WHERE id = ? AND token_hash = ? AND expires_at > ?")
    .get(id, tokenHash(token), now) as SessionRow | undefined;
  if (!row) return;
  return { config: JSON.parse(row.config), state: JSON.parse(row.state), report: row.report ? JSON.parse(row.report) : undefined };
}

export function createInterview(id: string, token: string, config: InterviewConfig, state: InterviewState) {
  database().prepare(`INSERT OR IGNORE INTO interview_sessions (id, token_hash, config, state, expires_at)
    VALUES (?, ?, ?, ?, ?)`).run(id, tokenHash(token), JSON.stringify(config), JSON.stringify(state), Date.now() + ACTIVE_TTL);
}

export function claimInterview(id: string, token: string, now = Date.now()): string | undefined {
  const lease = randomUUID();
  const result = database().prepare(`UPDATE interview_sessions SET lease = ?, lease_until = ?
    WHERE id = ? AND token_hash = ? AND expires_at > ? AND (lease IS NULL OR lease_until <= ?)`)
    .run(lease, now + LEASE_MS, id, tokenHash(token), now, now);
  if (result.changes === 1) return lease;
}

export function saveInterview(id: string, token: string, lease: string, state: InterviewState, report?: InterviewReport, keepLease = false) {
  const expiry = Date.now() + (report ? REPORT_TTL : ACTIVE_TTL);
  return database().prepare(`UPDATE interview_sessions SET state = ?, report = ?, expires_at = ?,
    lease = CASE WHEN ? THEN lease ELSE NULL END, lease_until = CASE WHEN ? THEN lease_until ELSE NULL END
    WHERE id = ? AND token_hash = ? AND lease = ?`)
    .run(JSON.stringify(state), report ? JSON.stringify(report) : null, expiry, Number(keepLease), Number(keepLease), id, tokenHash(token), lease).changes === 1;
}

export function releaseInterview(id: string, token: string, lease: string) {
  database().prepare("UPDATE interview_sessions SET lease = NULL, lease_until = NULL WHERE id = ? AND token_hash = ? AND lease = ?")
    .run(id, tokenHash(token), lease);
}

export function deleteInterview(id: string, token: string) {
  database().prepare("DELETE FROM interview_sessions WHERE id = ? AND token_hash = ?").run(id, tokenHash(token));
}
