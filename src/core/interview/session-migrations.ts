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
  `CREATE TABLE users (
    id TEXT PRIMARY KEY,
    email TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    created_at INTEGER NOT NULL
  );
  CREATE TABLE user_sessions (
    token_hash TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    expires_at INTEGER NOT NULL
  );
  CREATE INDEX user_sessions_expiry ON user_sessions(expires_at);
  CREATE TABLE user_workspaces (
    user_id TEXT PRIMARY KEY,
    state_json TEXT NOT NULL,
    updated_at INTEGER NOT NULL
  );`,
];
