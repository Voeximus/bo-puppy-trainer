import type {
  BlockSlot,
  DrillLog,
  SessionLog,
  SessionMood,
  WeeklyNote,
} from '../types/models.ts';
import { migrateDatabase } from './schema.ts';

export interface SessionRepository {
  init(): Promise<void>;
  saveSessionLog(session: SessionLog): Promise<void>;
  getAllSessionLogs(): Promise<SessionLog[]>;
  getSessionLogsByDateRange(
    startDateISO: string,
    endDateISO: string
  ): Promise<SessionLog[]>;
  deleteSessionLog(sessionId: string): Promise<void>;
  saveWeeklyNote(weeklyNote: WeeklyNote): Promise<void>;
  getAllWeeklyNotes(): Promise<WeeklyNote[]>;
  clearAllData(): Promise<void>;
}

interface SessionRow {
  id: string;
  date_iso: string;
  block_template_id: string;
  slot: string;
  started_at_iso: string;
  ended_at_iso: string;
  ended_early_overtired: number;
  mood: string;
  notes: string | null;
}

interface DrillRow {
  session_id: string;
  drill_template_id: string;
  actual_seconds: number;
  clean_reps: number;
  bite_redirects: number;
  completed: number;
}

interface WeeklyNoteRow {
  week_start_iso: string;
  note: string;
  updated_at_iso: string;
}

export interface SQLiteAdapter {
  execAsync(source: string): Promise<void>;
  runAsync(source: string, ...params: unknown[]): Promise<unknown>;
  getFirstAsync<T>(source: string, ...params: unknown[]): Promise<T | null>;
  getAllAsync<T>(source: string, ...params: unknown[]): Promise<T[]>;
  withTransactionAsync(task: () => Promise<void>): Promise<void>;
}

function hydrateSessions(
  sessionRows: SessionRow[],
  drillRows: DrillRow[]
): SessionLog[] {
  const drillsBySession = new Map<string, DrillLog[]>();
  for (const row of drillRows) {
    const list = drillsBySession.get(row.session_id) ?? [];
    list.push({
      drillTemplateId: row.drill_template_id,
      actualSeconds: row.actual_seconds,
      cleanReps: row.clean_reps,
      biteRedirects: row.bite_redirects,
      completed: Boolean(row.completed),
    });
    drillsBySession.set(row.session_id, list);
  }

  return sessionRows.map((row) => ({
    id: row.id,
    dateISO: row.date_iso,
    blockTemplateId: row.block_template_id,
    slot: row.slot as BlockSlot,
    startedAtISO: row.started_at_iso,
    endedAtISO: row.ended_at_iso,
    endedEarlyOvertired: Boolean(row.ended_early_overtired),
    mood: row.mood as SessionMood,
    drillLogs: drillsBySession.get(row.id) ?? [],
    notes: row.notes ?? undefined,
  }));
}

export function createSQLiteRepository(
  getDb: () => Promise<SQLiteAdapter>
): SessionRepository {
  let initialized = false;

  async function ensureInit(): Promise<SQLiteAdapter> {
    const db = await getDb();
    if (!initialized) {
      await migrateDatabase(db);
      initialized = true;
    }
    return db;
  }

  return {
    async init() {
      await ensureInit();
    },

    async saveSessionLog(session: SessionLog) {
      const db = await ensureInit();
      await db.withTransactionAsync(async () => {
        await db.runAsync(
          `INSERT OR REPLACE INTO session_logs (
            id, date_iso, block_template_id, slot,
            started_at_iso, ended_at_iso, ended_early_overtired, mood, notes
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          session.id,
          session.dateISO,
          session.blockTemplateId,
          session.slot,
          session.startedAtISO,
          session.endedAtISO,
          session.endedEarlyOvertired ? 1 : 0,
          session.mood,
          session.notes ?? null
        );

        await db.runAsync('DELETE FROM drill_logs WHERE session_id = ?', session.id);

        for (const drill of session.drillLogs) {
          await db.runAsync(
            `INSERT INTO drill_logs (
              session_id, drill_template_id, actual_seconds,
              clean_reps, bite_redirects, completed
            ) VALUES (?, ?, ?, ?, ?, ?)`,
            session.id,
            drill.drillTemplateId,
            drill.actualSeconds,
            drill.cleanReps,
            drill.biteRedirects,
            drill.completed ? 1 : 0
          );
        }
      });
    },

    async getAllSessionLogs() {
      const db = await ensureInit();
      const sessionRows = await db.getAllAsync<SessionRow>(
        'SELECT * FROM session_logs ORDER BY date_iso DESC, started_at_iso DESC'
      );
      if (sessionRows.length === 0) return [];
      const drillRows = await db.getAllAsync<DrillRow>(
        'SELECT * FROM drill_logs ORDER BY id ASC'
      );
      return hydrateSessions(sessionRows, drillRows);
    },

    async getSessionLogsByDateRange(startDateISO: string, endDateISO: string) {
      const db = await ensureInit();
      const sessionRows = await db.getAllAsync<SessionRow>(
        `SELECT * FROM session_logs
         WHERE date_iso >= ? AND date_iso <= ?
         ORDER BY date_iso ASC, started_at_iso ASC`,
        startDateISO,
        endDateISO
      );
      if (sessionRows.length === 0) return [];
      const drillRows = await db.getAllAsync<DrillRow>(
        `SELECT dl.* FROM drill_logs dl
         INNER JOIN session_logs sl ON sl.id = dl.session_id
         WHERE sl.date_iso >= ? AND sl.date_iso <= ?
         ORDER BY dl.id ASC`,
        startDateISO,
        endDateISO
      );
      return hydrateSessions(sessionRows, drillRows);
    },

    async deleteSessionLog(sessionId: string) {
      const db = await ensureInit();
      await db.runAsync('DELETE FROM session_logs WHERE id = ?', sessionId);
    },

    async saveWeeklyNote(weeklyNote: WeeklyNote) {
      const db = await ensureInit();
      await db.runAsync(
        `INSERT OR REPLACE INTO weekly_notes (week_start_iso, note, updated_at_iso)
         VALUES (?, ?, ?)`,
        weeklyNote.weekStartISO,
        weeklyNote.note,
        weeklyNote.updatedAtISO
      );
    },

    async getAllWeeklyNotes() {
      const db = await ensureInit();
      const rows = await db.getAllAsync<WeeklyNoteRow>(
        'SELECT * FROM weekly_notes ORDER BY week_start_iso DESC'
      );
      return rows.map((row) => ({
        weekStartISO: row.week_start_iso,
        note: row.note,
        updatedAtISO: row.updated_at_iso,
      }));
    },

    async clearAllData() {
      const db = await ensureInit();
      await db.withTransactionAsync(async () => {
        await db.runAsync('DELETE FROM drill_logs');
        await db.runAsync('DELETE FROM session_logs');
        await db.runAsync('DELETE FROM weekly_notes');
      });
    },
  };
}
