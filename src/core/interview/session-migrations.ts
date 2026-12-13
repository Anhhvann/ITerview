export const sessionMigrations = [
  `CREATE TABLE interview_sessions (
    id TEXT PRIMARY KEY,
    token_hash TEXT NOT NULL,
    config TEXT NOT NULL,
    state TEXT NOT NULL,
    report TEXT,
    lease TEXT,
    lease_until INTEGER,
    expires_at INTEGER NOT NULL
  );
  CREATE INDEX interview_sessions_expiry ON interview_sessions(expires_at);`,
];
