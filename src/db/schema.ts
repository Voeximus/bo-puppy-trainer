import type { SQLiteDatabase } from 'expo-sqlite';

export const DB_NAME = 'bo_puppy_trainer.db';
export const CURRENT_SCHEMA_VERSION = 1;

export const SCHEMA_V1_SQL = `
PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS session_logs (
  id TEXT PRIMARY KEY NOT NULL,
  date_iso TEXT NOT NULL,
  block_template_id TEXT NOT NULL,
  slot TEXT NOT NULL,
  started_at_iso TEXT NOT NULL,
  ended_at_iso TEXT NOT NULL,
  ended_early_overtired INTEGER NOT NULL DEFAULT 0,
  mood TEXT NOT NULL,
  notes TEXT
);

CREATE INDEX IF NOT EXISTS idx_session_logs_date
  ON session_logs (date_iso);

CREATE INDEX IF NOT EXISTS idx_session_logs_date_slot
  ON session_logs (date_iso, slot);

CREATE TABLE IF NOT EXISTS drill_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  session_id TEXT NOT NULL,
  drill_template_id TEXT NOT NULL,
  actual_seconds INTEGER NOT NULL DEFAULT 0,
  clean_reps INTEGER NOT NULL DEFAULT 0,
  bite_redirects INTEGER NOT NULL DEFAULT 0,
  completed INTEGER NOT NULL DEFAULT 0,
  FOREIGN KEY (session_id) REFERENCES session_logs(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_drill_logs_session
  ON drill_logs (session_id);

CREATE TABLE IF NOT EXISTS weekly_notes (
  week_start_iso TEXT PRIMARY KEY NOT NULL,
  note TEXT NOT NULL,
  updated_at_iso TEXT NOT NULL
);
`;

export interface MinimalSQLiteExecutor {
  execAsync(source: string): Promise<void>;
  getFirstAsync<T>(source: string, ...params: unknown[]): Promise<T | null>;
}

export async function migrateDatabase(
  db: Pick<SQLiteDatabase, 'execAsync' | 'getFirstAsync'> | MinimalSQLiteExecutor
): Promise<void> {
  const versionRow = await db.getFirstAsync<{ user_version: number }>(
    'PRAGMA user_version'
  );
  const currentVersion = versionRow?.user_version ?? 0;

  if (currentVersion < 1) {
    await db.execAsync(SCHEMA_V1_SQL);
    await db.execAsync(`PRAGMA user_version = ${CURRENT_SCHEMA_VERSION};`);
  }
}
