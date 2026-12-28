import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';

import { createDefaultDogProfile } from '@/src/data/curriculum';
import { repository } from '@/src/db/repository';
import type {
  AppPreferences,
  DogProfile,
  SessionLog,
  WeeklyNote,
} from '@/src/types/models';
import {
  type NotificationSyncResult,
  syncLocalReminders,
} from '@/src/utils/notifications';

const PROFILE_STORAGE_KEY = 'bo_puppy_trainer_profile_v1';
const PREFS_STORAGE_KEY = 'bo_puppy_trainer_prefs_v1';

const DEFAULT_PREFERENCES: AppPreferences = {
  audioChimesEnabled: true,
  hapticsEnabled: true,
  keepAwakeEnabled: true,
  notificationsEnabled: true,
  themeMode: 'light',
};

interface AppStoreState {
  hydrated: boolean;
  profile: DogProfile;
  preferences: AppPreferences;
  sessions: SessionLog[];
  weeklyNotes: Record<string, WeeklyNote>;
  notificationStatus: NotificationSyncResult | null;

  // Global 1-tap Bite Protocol modal state
  biteProtocolOpen: boolean;
  activeSessionBiteCallback: (() => void) | null;

  // Actions
  initialize: () => Promise<void>;
  saveSession: (session: SessionLog) => Promise<void>;
  deleteSession: (sessionId: string) => Promise<void>;
  updateProfile: (patch: Partial<DogProfile>) => Promise<void>;
  updatePreferences: (patch: Partial<AppPreferences>) => Promise<void>;
  saveWeeklyNote: (weekStartISO: string, note: string) => Promise<void>;
  resyncReminders: () => Promise<NotificationSyncResult>;
  openBiteProtocol: (onLogRedirect?: (() => void) | null) => void;
  closeBiteProtocol: () => void;
  setActiveSessionBiteCallback: (cb: (() => void) | null) => void;
  resetAllLogs: () => Promise<void>;
}

async function persistJSON(key: string, value: unknown): Promise<void> {
  try {
    await AsyncStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage write errors on restricted environments
  }
}

export const useAppStore = create<AppStoreState>((set, get) => ({
  hydrated: false,
  profile: createDefaultDogProfile(),
  preferences: DEFAULT_PREFERENCES,
  sessions: [],
  weeklyNotes: {},
  notificationStatus: null,
  biteProtocolOpen: false,
  activeSessionBiteCallback: null,

  async initialize() {
    if (get().hydrated) return;

    await repository.init();

    let profile = createDefaultDogProfile();
    let preferences = { ...DEFAULT_PREFERENCES };

    try {
      const [rawProfile, rawPrefs] = await Promise.all([
        AsyncStorage.getItem(PROFILE_STORAGE_KEY),
        AsyncStorage.getItem(PREFS_STORAGE_KEY),
      ]);
      if (rawProfile) {
        const parsed = JSON.parse(rawProfile) as Partial<DogProfile>;
        const migratedName =
          parsed.id === 'bo-default' && parsed.name === 'Bo'
            ? 'BoBo'
            : parsed.name;
        profile = {
          ...profile,
          ...parsed,
          ...(migratedName ? { name: migratedName } : {}),
          blockReminderTimes: {
            ...profile.blockReminderTimes,
            ...(parsed.blockReminderTimes ?? {}),
          },
        };
        if (parsed.id === 'bo-default' && parsed.name === 'Bo') {
          await persistJSON(PROFILE_STORAGE_KEY, profile);
        }
      } else {
        await persistJSON(PROFILE_STORAGE_KEY, profile);
      }
      if (rawPrefs) {
        preferences = {
          ...preferences,
          ...(JSON.parse(rawPrefs) as Partial<AppPreferences>),
        };
      } else {
        await persistJSON(PREFS_STORAGE_KEY, preferences);
      }
    } catch {
      // Fall back safely to defaults
    }

    const [sessions, notesList] = await Promise.all([
      repository.getAllSessionLogs(),
      repository.getAllWeeklyNotes(),
    ]);

    const weeklyNotes: Record<string, WeeklyNote> = {};
    for (const note of notesList) {
      weeklyNotes[note.weekStartISO] = note;
    }

    set({
      hydrated: true,
      profile,
      preferences,
      sessions,
      weeklyNotes,
    });
  },

  async saveSession(session: SessionLog) {
    await repository.saveSessionLog(session);
    const sessions = await repository.getAllSessionLogs();
    set({ sessions });
  },

  async deleteSession(sessionId: string) {
    await repository.deleteSessionLog(sessionId);
    const sessions = await repository.getAllSessionLogs();
    set({ sessions });
  },

  async updateProfile(patch: Partial<DogProfile>) {
    const current = get().profile;
    const next: DogProfile = {
      ...current,
      ...patch,
      blockReminderTimes: {
        ...current.blockReminderTimes,
        ...(patch.blockReminderTimes ?? {}),
      },
    };
    set({ profile: next });
    await persistJSON(PROFILE_STORAGE_KEY, next);
  },

  async updatePreferences(patch: Partial<AppPreferences>) {
    const next: AppPreferences = {
      ...get().preferences,
      ...patch,
    };
    set({ preferences: next });
    await persistJSON(PREFS_STORAGE_KEY, next);
  },

  async saveWeeklyNote(weekStartISO: string, note: string) {
    const entry: WeeklyNote = {
      weekStartISO,
      note,
      updatedAtISO: new Date().toISOString(),
    };
    await repository.saveWeeklyNote(entry);
    set((state) => ({
      weeklyNotes: {
        ...state.weeklyNotes,
        [weekStartISO]: entry,
      },
    }));
  },

  async resyncReminders() {
    const { profile, preferences } = get();
    const result = await syncLocalReminders(profile, preferences);
    set({ notificationStatus: result });
    return result;
  },

  openBiteProtocol(onLogRedirect) {
    if (onLogRedirect !== undefined) {
      set({ biteProtocolOpen: true, activeSessionBiteCallback: onLogRedirect });
    } else {
      set({ biteProtocolOpen: true });
    }
  },

  closeBiteProtocol() {
    set({ biteProtocolOpen: false });
  },

  setActiveSessionBiteCallback(cb) {
    set({ activeSessionBiteCallback: cb });
  },

  async resetAllLogs() {
    await repository.clearAllData();
    set({ sessions: [], weeklyNotes: {} });
  },
}));
