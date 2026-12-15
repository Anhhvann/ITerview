import { createHash, randomBytes, randomUUID, scryptSync, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { getAppDatabase } from "@/core/db/sqlite";
import type { CareerLevel, ITTrackId, UserProfile } from "@/types";

export const AUTH_COOKIE = "intervai_session";
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  createdAt: number;
}

const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const derived = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

function verifyPassword(password: string, stored: string): boolean {
  const [salt, expectedHex] = stored.split(":");
  if (!salt || !expectedHex) return false;
  const derived = scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHex, "hex");
  if (derived.length !== expected.length) return false;
  return timingSafeEqual(derived, expected);
}

function createSessionToken(userId: string): { token: string; expiresAt: number } {
  const db = getAppDatabase();
  const now = Date.now();
  db.prepare("DELETE FROM user_sessions WHERE expires_at <= ?").run(now);
  const token = randomBytes(32).toString("hex");
  const expiresAt = now + SESSION_TTL_MS;
  db.prepare("INSERT INTO user_sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)")
    .run(hashToken(token), userId, expiresAt);
  return { token, expiresAt };
}

export function registerUser(input: {
  email: string;
  password: string;
  name: string;
  targetTrack: ITTrackId;
  targetLevel: CareerLevel;
  university?: string;
  skills?: string[];
}): { ok: true; user: AuthUser; token: string; expiresAt: number; workspace: Record<string, unknown> } | { ok: false; error: string } {
  const email = input.email.trim().toLowerCase();
  const name = input.name.trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, error: "invalid_email" };
  if (input.password.length < 6) return { ok: false, error: "weak_password" };
  if (name.length < 2) return { ok: false, error: "invalid_name" };

  const db = getAppDatabase();
  const existing = db.prepare("SELECT id FROM users WHERE email = ?").get(email) as { id: string } | undefined;
  if (existing) return { ok: false, error: "email_exists" };

  const userId = `usr_${randomUUID().replace(/-/g, "").slice(0, 16)}`;
  const now = Date.now();
  const passwordHash = hashPassword(input.password);

  const initialProfile: UserProfile = {
    name,
    email,
    university: (input.university ?? "").trim() || "Tự học / Doanh nghiệp",
    targetTrack: input.targetTrack,
    targetLevel: input.targetLevel,
    skills: input.skills?.length ? input.skills : [],
    xp: 0,
    streakDays: 1,
    completedLessons: [],
    solvedChallenges: [],
    favoriteQuestions: [],
    wrongQuestions: [],
  };

  const initialWorkspace = {
    profile: initialProfile,
    cvHistory: [],
    activeCvId: null,
    interviewReports: [],
    quizAttempts: [],
    questionNotes: {},
    aiConfig: { provider: "auto", apiKey: "" },
  };

  db.exec("BEGIN IMMEDIATE");
  try {
    db.prepare("INSERT INTO users (id, email, name, password_hash, created_at) VALUES (?, ?, ?, ?, ?)")
      .run(userId, email, name, passwordHash, now);
    db.prepare("INSERT INTO user_workspaces (user_id, state_json, updated_at) VALUES (?, ?, ?)")
      .run(userId, JSON.stringify(initialWorkspace), now);
    db.exec("COMMIT");
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }

  const { token, expiresAt } = createSessionToken(userId);
  return {
    ok: true,
    user: { id: userId, email, name, createdAt: now },
    token,
    expiresAt,
    workspace: initialWorkspace,
  };
}

export function loginUser(emailRaw: string, password: string):
  | { ok: true; user: AuthUser; token: string; expiresAt: number; workspace: Record<string, unknown> | null }
  | { ok: false; error: string } {
  const email = emailRaw.trim().toLowerCase();
  const db = getAppDatabase();
  const row = db.prepare("SELECT id, email, name, password_hash, created_at FROM users WHERE email = ?")
    .get(email) as { id: string; email: string; name: string; password_hash: string; created_at: number } | undefined;

  if (!row || !verifyPassword(password, row.password_hash)) {
    return { ok: false, error: "invalid_credentials" };
  }

  const { token, expiresAt } = createSessionToken(row.id);
  const workspace = getUserWorkspace(row.id);
  return {
    ok: true,
    user: { id: row.id, email: row.email, name: row.name, createdAt: row.created_at },
    token,
    expiresAt,
    workspace,
  };
}

export function getUserByToken(token: string): AuthUser | null {
  if (!token) return null;
  const db = getAppDatabase();
  const row = db
    .prepare(
      `SELECT u.id, u.email, u.name, u.created_at
       FROM user_sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = ? AND s.expires_at > ?`
    )
    .get(hashToken(token), Date.now()) as { id: string; email: string; name: string; created_at: number } | undefined;

  if (!row) return null;
  return { id: row.id, email: row.email, name: row.name, createdAt: row.created_at };
}

export async function getCurrentAuthUser(): Promise<AuthUser | null> {
  try {
    const store = await cookies();
    const token = store.get(AUTH_COOKIE)?.value;
    if (!token) return null;
    return getUserByToken(token);
  } catch {
    return null;
  }
}

export function deleteSessionByToken(token: string) {
  if (!token) return;
  getAppDatabase().prepare("DELETE FROM user_sessions WHERE token_hash = ?").run(hashToken(token));
}

export function getUserWorkspace(userId: string): Record<string, unknown> | null {
  const row = getAppDatabase()
    .prepare("SELECT state_json FROM user_workspaces WHERE user_id = ?")
    .get(userId) as { state_json: string } | undefined;
  if (!row) return null;
  try {
    return JSON.parse(row.state_json) as Record<string, unknown>;
  } catch {
    return null;
  }
}

export function saveUserWorkspace(userId: string, state: Record<string, unknown>) {
  getAppDatabase()
    .prepare(
      `INSERT INTO user_workspaces (user_id, state_json, updated_at)
       VALUES (?, ?, ?)
       ON CONFLICT(user_id) DO UPDATE SET state_json = excluded.state_json, updated_at = excluded.updated_at`
    )
    .run(userId, JSON.stringify(state), Date.now());
}
