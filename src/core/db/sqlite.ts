import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { sessionMigrations } from "@/core/interview/session-migrations";

let current: { file: string; db: DatabaseSync } | undefined;

export function getAppDatabase(): DatabaseSync {
  const file = resolve(process.env.INTERVIEW_DB_PATH || ".data/interviews.sqlite");
  if (current?.file === file) return current.db;
  mkdirSync(dirname(file), { recursive: true, mode: 0o700 });
  const db = new DatabaseSync(file);
  db.exec("PRAGMA busy_timeout = 5000; PRAGMA journal_mode = WAL; PRAGMA secure_delete = ON; BEGIN IMMEDIATE");
  try {
    const row = db.prepare("PRAGMA user_version").get() as { user_version: number };
    for (const [i, migration] of sessionMigrations.entries()) {
      if (i < row.user_version) continue;
      db.exec(migration);
      db.exec(`PRAGMA user_version = ${i + 1}`);
    }
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    db.close();
    throw error;
  }
  current?.db.close();
  current = { file, db };
  return db;
}
