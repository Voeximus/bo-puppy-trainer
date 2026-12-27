import {
  BLOCK_SLOT_ORDER,
  BLOCK_TEMPLATES,
  TRACKED_COMMANDS,
} from '../data/curriculum.ts';
import type {
  BlockCompletionStatus,
  BlockSlot,
  CommandConfidenceStat,
  DailyBiteStat,
  SessionLog,
} from '../types/models.ts';
import { addDaysISO, getWeekDays, toLocalDateISO } from './dates.ts';

export interface DaySummary {
  dateISO: string;
  totalMinutes: number; // capped cleanly to display against 60 min goal
  rawSeconds: number;
  completedBlocksCount: number; // full or logged blocks today (0..4)
  blockStatuses: Record<BlockSlot, BlockCompletionStatus>;
  latestBySlot: Partial<Record<BlockSlot, SessionLog>>;
  totalCleanReps: number;
  totalBiteRedirects: number;
}

export function classifySessionStatus(session: SessionLog): BlockCompletionStatus {
  const completedDrills = session.drillLogs.filter((d) => d.completed).length;
  const totalSeconds = session.drillLogs.reduce((acc, d) => acc + d.actualSeconds, 0);
  if (!session.endedEarlyOvertired && (completedDrills >= 3 || totalSeconds >= 720)) {
    return 'completed';
  }
  if (totalSeconds > 0 || session.drillLogs.length > 0) {
    return 'partial';
  }
  return 'missed';
}

export function getSessionTotalSeconds(session: SessionLog): number {
  return session.drillLogs.reduce((acc, d) => acc + d.actualSeconds, 0);
}

export function computeDaySummary(
  sessions: SessionLog[],
  dateISO: string
): DaySummary {
  const daySessions = sessions.filter((s) => s.dateISO === dateISO);
  const blockStatuses: Record<BlockSlot, BlockCompletionStatus> = {
    morning: 'missed',
    midday: 'missed',
    afternoon: 'missed',
    evening: 'missed',
  };
  const latestBySlot: Partial<Record<BlockSlot, SessionLog>> = {};

  let rawSeconds = 0;
  let totalCleanReps = 0;
  let totalBiteRedirects = 0;

  for (const session of daySessions) {
    const status = classifySessionStatus(session);
    const currentStatus = blockStatuses[session.slot];
    if (
      status === 'completed' ||
      (status === 'partial' && currentStatus === 'missed')
    ) {
      blockStatuses[session.slot] = status;
    }

    const prev = latestBySlot[session.slot];
    if (!prev || session.endedAtISO >= prev.endedAtISO) {
      latestBySlot[session.slot] = session;
    }

    for (const drill of session.drillLogs) {
      rawSeconds += drill.actualSeconds;
      totalCleanReps += drill.cleanReps;
      totalBiteRedirects += drill.biteRedirects;
    }
  }

  // Count completed blocks (completed = 1, partial still shows visibly on cards/matrix)
  const completedBlocksCount = BLOCK_SLOT_ORDER.filter(
    (slot) => blockStatuses[slot] === 'completed'
  ).length;

  // Credit at least 1 minute when partial session time was logged, and full 15m per completed block
  const roundedMinutes =
    rawSeconds > 0 ? Math.max(1, Math.round(rawSeconds / 60)) : 0;
  const creditedMinutes = Math.max(roundedMinutes, completedBlocksCount * 15);

  return {
    dateISO,
    totalMinutes: Math.min(60, creditedMinutes),
    rawSeconds,
    completedBlocksCount,
    blockStatuses,
    latestBySlot,
    totalCleanReps,
    totalBiteRedirects,
  };
}

export interface WeekMatrixDay {
  dateISO: string;
  dayShort: string;
  dayNumber: number;
  isToday: boolean;
  slots: Record<BlockSlot, BlockCompletionStatus>;
  filledDots: number; // 0..4 (counts completed + partial for at-a-glance consistency)
  completedCount: number;
  partialCount: number;
}

export function computeWeekMatrix(
  sessions: SessionLog[],
  weekStartISO: string,
  todayISO: string = toLocalDateISO()
): WeekMatrixDay[] {
  const days = getWeekDays(weekStartISO, todayISO);
  return days.map((day) => {
    const summary = computeDaySummary(sessions, day.dateISO);
    const completedCount = BLOCK_SLOT_ORDER.filter(
      (slot) => summary.blockStatuses[slot] === 'completed'
    ).length;
    const partialCount = BLOCK_SLOT_ORDER.filter(
      (slot) => summary.blockStatuses[slot] === 'partial'
    ).length;
    return {
      dateISO: day.dateISO,
      dayShort: day.dayShort,
      dayNumber: day.dayNumber,
      isToday: day.isToday,
      slots: summary.blockStatuses,
      filledDots: Math.min(4, completedCount + partialCount),
      completedCount,
      partialCount,
    };
  });
}

export function computeDailyBiteTrend(
  sessions: SessionLog[],
  weekStartISO: string,
  todayISO: string = toLocalDateISO()
): DailyBiteStat[] {
  const days = getWeekDays(weekStartISO, todayISO);
  return days.map((day) => {
    const daySessions = sessions.filter((s) => s.dateISO === day.dateISO);
    let biteRedirects = 0;
    let overtiredEnds = 0;
    for (const session of daySessions) {
      if (session.endedEarlyOvertired) overtiredEnds += 1;
      for (const drill of session.drillLogs) {
        biteRedirects += drill.biteRedirects;
      }
    }
    return {
      dateISO: day.dateISO,
      dayShort: day.dayShort,
      biteRedirects,
      overtiredEnds,
      sessionsCount: daySessions.length,
    };
  });
}

const DRILL_COMMANDS_BY_ID = new Map<string, string[]>();
for (const block of BLOCK_TEMPLATES) {
  for (const drill of block.drills) {
    DRILL_COMMANDS_BY_ID.set(drill.id, drill.targetCommands);
  }
}

export function computeCommandConfidence(
  sessions: SessionLog[],
  weekStartISO: string
): CommandConfidenceStat[] {
  const weekEndISO = addDaysISO(weekStartISO, 6);
  const weekSessions = sessions.filter(
    (s) => s.dateISO >= weekStartISO && s.dateISO <= weekEndISO
  );

  return TRACKED_COMMANDS.map((command) => {
    let totalCleanReps = 0;
    let sessionsLogged = 0;
    let moodPoints = 0;

    for (const session of weekSessions) {
      let sessionMatched = false;
      for (const drill of session.drillLogs) {
        const practiced =
          drill.actualSeconds > 0 ||
          drill.cleanReps > 0 ||
          drill.biteRedirects > 0 ||
          drill.completed;
        if (!practiced) continue;
        const cmds = DRILL_COMMANDS_BY_ID.get(drill.drillTemplateId) ?? [];
        if (cmds.includes(command)) {
          sessionMatched = true;
          totalCleanReps += drill.cleanReps;
        }
      }
      if (sessionMatched) {
        sessionsLogged += 1;
        if (session.mood === 'calm') moodPoints += 1;
        else if (session.mood === 'distracted') moodPoints += 0.6;
        else moodPoints += 0.3;
      }
    }

    if (sessionsLogged === 0) {
      return {
        command,
        totalCleanReps: 0,
        sessionsLogged: 0,
        calmRatio: 0,
        confidenceScore: 0,
        trendLabel: 'No Data',
      };
    }

    const calmRatio = moodPoints / sessionsLogged;
    // Blend repetition volume (up to 45 pts) + session frequency (up to 25 pts) + calm mood quality (up to 30 pts)
    const repScore = Math.min(45, totalCleanReps * 2.5);
    const freqScore = Math.min(25, sessionsLogged * 5);
    const moodScore = Math.round(calmRatio * 30);
    const confidenceScore = Math.min(100, Math.round(repScore + freqScore + moodScore));

    const trendLabel =
      confidenceScore >= 75
        ? 'Strong'
        : confidenceScore >= 45
          ? 'Steady'
          : 'Building';

    return {
      command,
      totalCleanReps,
      sessionsLogged,
      calmRatio,
      confidenceScore,
      trendLabel,
    };
  });
}
