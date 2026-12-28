/**
 * Pure deterministic animation easing & phase math.
 * Drives Pixar-inspired anticipation, overshoot settle, and smooth posture blends.
 */

export function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function easeInOutCubic(t: number): number {
  const x = clamp01(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

export function easeOutCubic(t: number): number {
  const x = clamp01(t);
  return 1 - Math.pow(1 - x, 3);
}

/** Gentle overshoot & natural settle (great for sit-drop, paw landing, burst pop). */
export function easeOutBack(t: number): number {
  const x = clamp01(t);
  const c1 = 1.35;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

/** Smoothly maps global normalized cycle t (0..1) into a local [0..1] window. */
export function phaseWindow(t: number, start: number, end: number): number {
  if (end <= start) return t >= end ? 1 : 0;
  return clamp01((t - start) / (end - start));
}

/** Smooth plateau pulse: pops crisply to 1 in the first 15%, holds solid across the middle, fades gently out. */
export function phasePulse(t: number, start: number, end: number): number {
  const p = phaseWindow(t, start, end);
  if (p <= 0 || p >= 1) return 0;
  if (p < 0.16) return easeOutBack(p / 0.16);
  if (p > 0.84) return 1 - easeInOutCubic((p - 0.84) / 0.16);
  return 1;
}
