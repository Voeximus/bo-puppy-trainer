/**
 * Timestamp-accurate drill timer math.
 * Computes remaining and elapsed seconds strictly from wall-clock timestamps
 * rather than counting raw `setInterval` ticks, preserving accuracy across
 * iOS/Android backgrounding and app-state transitions.
 */

export interface DrillTimerState {
  durationSeconds: number;
  hardCapEnforced: boolean;
  accumulatedElapsedMs: number;
  runningSinceMs: number | null;
  lockedByHardCap: boolean;
}

export function createDrillTimerState(
  durationSeconds: number,
  hardCapEnforced: boolean
): DrillTimerState {
  return {
    durationSeconds,
    hardCapEnforced,
    accumulatedElapsedMs: 0,
    runningSinceMs: null,
    lockedByHardCap: false,
  };
}

export function getElapsedMs(state: DrillTimerState, nowMs: number): number {
  const liveDelta =
    state.runningSinceMs !== null ? Math.max(0, nowMs - state.runningSinceMs) : 0;
  const rawElapsed = state.accumulatedElapsedMs + liveDelta;
  const capMs = state.durationSeconds * 1000;
  return state.hardCapEnforced ? Math.min(rawElapsed, capMs) : Math.min(rawElapsed, capMs);
}

export function getRemainingSeconds(state: DrillTimerState, nowMs: number): number {
  const remainingMs = Math.max(0, state.durationSeconds * 1000 - getElapsedMs(state, nowMs));
  return Math.ceil(remainingMs / 1000);
}

export function getActualElapsedSeconds(state: DrillTimerState, nowMs: number): number {
  const elapsedMs = getElapsedMs(state, nowMs);
  return Math.min(state.durationSeconds, Math.floor(elapsedMs / 1000));
}

export function getProgressRatio(state: DrillTimerState, nowMs: number): number {
  if (state.durationSeconds <= 0) return 1;
  return Math.min(1, getElapsedMs(state, nowMs) / (state.durationSeconds * 1000));
}

export function isDrillFinished(state: DrillTimerState, nowMs: number): boolean {
  return getElapsedMs(state, nowMs) >= state.durationSeconds * 1000;
}

export function startTimer(state: DrillTimerState, nowMs: number): DrillTimerState {
  if (state.lockedByHardCap) {
    // Hard cap on "Boring Hands" locks extension/restart past 05:00
    return state;
  }
  if (isDrillFinished(state, nowMs)) {
    return state.hardCapEnforced
      ? {
          ...state,
          accumulatedElapsedMs: state.durationSeconds * 1000,
          runningSinceMs: null,
          lockedByHardCap: true,
        }
      : state;
  }
  if (state.runningSinceMs !== null) {
    return state;
  }
  return {
    ...state,
    runningSinceMs: nowMs,
  };
}

export function pauseTimer(state: DrillTimerState, nowMs: number): DrillTimerState {
  if (state.runningSinceMs === null) {
    return state;
  }
  const elapsed = getElapsedMs(state, nowMs);
  const reachedCap = state.hardCapEnforced && elapsed >= state.durationSeconds * 1000;
  return {
    ...state,
    accumulatedElapsedMs: elapsed,
    runningSinceMs: null,
    lockedByHardCap: state.lockedByHardCap || reachedCap,
  };
}

export function settleTimerAtNow(state: DrillTimerState, nowMs: number): DrillTimerState {
  const elapsed = getElapsedMs(state, nowMs);
  const finished = elapsed >= state.durationSeconds * 1000;
  if (!finished) {
    return state;
  }
  return {
    ...state,
    accumulatedElapsedMs: state.durationSeconds * 1000,
    runningSinceMs: null,
    lockedByHardCap: state.hardCapEnforced ? true : state.lockedByHardCap,
  };
}

/**
 * Only allowed for non-hard-capped drills (e.g., if user wants +1 min extra).
 * Strictly returns the unchanged locked state for "Boring Hands" hard-cap drills.
 */
export function extendTimerSeconds(
  state: DrillTimerState,
  extraSeconds: number
): DrillTimerState {
  if (state.hardCapEnforced || state.lockedByHardCap) {
    return state;
  }
  return {
    ...state,
    durationSeconds: state.durationSeconds + Math.max(0, extraSeconds),
  };
}
