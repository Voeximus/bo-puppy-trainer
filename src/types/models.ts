export type BlockSlot = 'morning' | 'midday' | 'afternoon' | 'evening';
export type SessionMood = 'calm' | 'distracted' | 'overtired';
export type RewardType = 'food' | 'toy' | 'chew';
export type ThemeMode = 'light' | 'dark';

export interface DogProfile {
  id: string;
  name: string; // Default: "BoBo"
  birthDateISO: string; // "YYYY-MM-DD", used to auto-display age in weeks
  breedNotes?: string;
  blockReminderTimes: Record<BlockSlot, string>; // "HH:mm"
  enableCrateCycleReminders: boolean;
  crateCycleIntervalMinutes: number; // Default: 180 (3 hours)
}

export interface AppPreferences {
  audioChimesEnabled: boolean;
  hapticsEnabled: boolean;
  keepAwakeEnabled: boolean;
  notificationsEnabled: boolean;
  themeMode: ThemeMode;
}

export interface DrillTemplate {
  id: string;
  title: string;
  shortTitle: string;
  durationSeconds: number; // Default: 300 (5 min)
  hardCapEnforced: boolean; // True for "Boring Hands"
  targetCommands: string[]; // e.g., ["Sit", "Down"]
  markerTiming: string; // Concise exact marker word cue shown on live card
  cueWordNotes: string[]; // Bullet tips shown on active timer screen
  rewardType: RewardType;
}

export interface BlockTemplate {
  id: string;
  slot: BlockSlot;
  order: number;
  title: string;
  windowLabel: string; // e.g., "Breakfast", "Midday", "Afternoon", "Dinner"
  usesMealKibble: boolean;
  subtitle: string;
  drills: DrillTemplate[]; // 3 drills x 5 min = 15 min
}

export interface DrillLog {
  drillTemplateId: string;
  actualSeconds: number;
  cleanReps: number;
  biteRedirects: number;
  completed: boolean;
}

export interface SessionLog {
  id: string;
  dateISO: string; // "YYYY-MM-DD"
  blockTemplateId: string;
  slot: BlockSlot;
  startedAtISO: string;
  endedAtISO: string;
  endedEarlyOvertired: boolean;
  mood: SessionMood;
  drillLogs: DrillLog[];
  notes?: string;
}

export interface WeeklyNote {
  weekStartISO: string; // Monday "YYYY-MM-DD"
  note: string;
  updatedAtISO: string;
}

export interface VocabularyEntry {
  word: string;
  category: 'marker' | 'release' | 'command';
  role: string;
  exactTiming: string;
  immediateNextAction: string;
}

export interface BiteProtocolStep {
  step: number;
  headline: string;
  detail: string;
  criticalRule?: string;
}

export interface CrateRule {
  id: string;
  title: string;
  summary: string;
  steps: string[];
}

export interface ChewItem {
  id: string;
  name: string;
  bestFor: string;
  safetyTip: string;
}

export type BlockCompletionStatus = 'completed' | 'partial' | 'missed';

export interface CommandConfidenceStat {
  command: string;
  totalCleanReps: number;
  sessionsLogged: number;
  calmRatio: number; // 0..1
  confidenceScore: number; // 0..100
  trendLabel: 'Building' | 'Steady' | 'Strong' | 'No Data';
}

export interface DailyBiteStat {
  dateISO: string;
  dayShort: string;
  biteRedirects: number;
  overtiredEnds: number;
  sessionsCount: number;
}
