import { Platform } from 'react-native';

import { DB_NAME } from '@/src/db/schema';
import {
  createSQLiteRepository,
  type SessionRepository,
  type SQLiteAdapter,
} from '@/src/db/sqliteCore';
import type { SessionLog, WeeklyNote } from '@/src/types/models';

export { createSQLiteRepository, type SessionRepository, type SQLiteAdapter };

// Web persistence adapter (mirrors the SQLite repository contract using localStorage)
const WEB_SESSIONS_KEY = 'bo_puppy_trainer_sessions_v1';
const WEB_NOTES_KEY = 'bo_puppy_trainer_weekly_notes_v1';

function createWebStorageRepository(): SessionRepository {
  let memorySessions: SessionLog[] = [];
  let memoryNotes: WeeklyNote[] = [];

  function readSessions(): SessionLog[] {
    if (typeof window === 'undefined' || !window.localStorage) {
      return [...memorySessions];
    }
    try {
      const raw = window.localStorage.getItem(WEB_SESSIONS_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [...memorySessions];
    }
  }

  function writeSessions(sessions: SessionLog[]) {
    memorySessions = sessions;
    if (typeof window !== 'undefined' && window.localStorage) {
      try {
        window.localStorage.setItem(WEB_SESSIONS_KEY, JSON.stringify(sessions));
      } catch {
        // Ignore storage quota exceptions
      }
    }
  }

  function readNotes(): WeeklyNote[] {
    if (typeof window === 'undefined' || !window.localStorage) {
      return [...memoryNotes];
    }
    try {
      const raw = window.localStorage.getItem(WEB_NOTES_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [...memoryNotes];
    }
  }

  function writeNotes(notes: WeeklyNote[]) {
    memoryNotes = notes;
    if (typeof window !== 'undefined' && window.localStorage) {
      try {
        window.localStorage.setItem(WEB_NOTES_KEY, JSON.stringify(notes));
      } catch {
        // Ignore storage quota exceptions
      }
    }
  }

  return {
    async init() {
      return;
    },
    async saveSessionLog(session: SessionLog) {
      const existing = readSessions().filter((s) => s.id !== session.id);
      existing.unshift(session);
      writeSessions(existing);
    },
    async getAllSessionLogs() {
      return readSessions().sort((a, b) =>
        b.startedAtISO.localeCompare(a.startedAtISO)
      );
    },
    async getSessionLogsByDateRange(startDateISO: string, endDateISO: string) {
      return readSessions()
        .filter((s) => s.dateISO >= startDateISO && s.dateISO <= endDateISO)
        .sort((a, b) => a.startedAtISO.localeCompare(b.startedAtISO));
    },
    async deleteSessionLog(sessionId: string) {
      writeSessions(readSessions().filter((s) => s.id !== sessionId));
    },
    async saveWeeklyNote(weeklyNote: WeeklyNote) {
      const existing = readNotes().filter(
        (n) => n.weekStartISO !== weeklyNote.weekStartISO
      );
      existing.unshift(weeklyNote);
      writeNotes(existing);
    },
    async getAllWeeklyNotes() {
      return readNotes();
    },
    async clearAllData() {
      writeSessions([]);
      writeNotes([]);
    },
  };
}

let cachedNativeDbPromise: Promise<SQLiteAdapter> | null = null;

function getNativeSQLiteDb(): Promise<SQLiteAdapter> {
  if (!cachedNativeDbPromise) {
    cachedNativeDbPromise = (async () => {
      const SQLite = await import('expo-sqlite');
      const db = await SQLite.openDatabaseAsync(DB_NAME);
      return db as unknown as SQLiteAdapter;
    })();
  }
  return cachedNativeDbPromise;
}

export const repository: SessionRepository =
  Platform.OS === 'web'
    ? createWebStorageRepository()
    : createSQLiteRepository(getNativeSQLiteDb);
