/**
 * Pixar-Principled 2D Character Kinematics & Secondary Physics Engine
 * - Analytical 2-bone Inverse Kinematics (shoulder->elbow->paw, hip->stifle/hock->paw)
 * - Cycloid D-curve foot-stepping trajectories with zero stance foot-skate
 * - Periodic steady-state 2nd-order damped spring solver for overlapping follow-through
 *   (floppy puppy ears, curved tail wag + drag, collar gold tag pendulum, leash catenary)
 * - Volume-preserving squash & stretch (sx * sy = 1)
 */

import { clamp01, easeInOutCubic, lerp } from './easing.ts';

export interface Vec2 {
  x: number;
  y: number;
}

export interface TwoBoneIKSolution {
  root: Vec2;
  joint: Vec2;
  end: Vec2;
  upperAngleDeg: number;
  lowerAngleDeg: number;
  stretchRatio: number; // <= 1 means comfortably inside reach
}

/**
 * Solves 2-bone planar Inverse Kinematics from `root` to `target` with bone lengths `L1`, `L2`.
 * `bendDir` (+1 or -1) selects natural anatomical knee/elbow bend direction.
 */
export function solveTwoBoneIK(
  root: Vec2,
  target: Vec2,
  L1: number,
  L2: number,
  bendDir: 1 | -1
): TwoBoneIKSolution {
  const dx = target.x - root.x;
  const dy = target.y - root.y;
  const rawDist = Math.hypot(dx, dy);
  const maxReach = (L1 + L2) * 0.992;
  const minReach = Math.abs(L1 - L2) + 1.5;

  const d = Math.max(minReach, Math.min(maxReach, rawDist || minReach));
  const stretchRatio = rawDist / (L1 + L2);

  const baseAngle = Math.atan2(dy, dx);
  const cosAngle1 = Math.max(
    -1,
    Math.min(1, (d * d + L1 * L1 - L2 * L2) / (2 * d * L1))
  );
  const offsetAngle = Math.acos(cosAngle1) * bendDir;
  const theta1 = baseAngle + offsetAngle;

  const joint: Vec2 = {
    x: root.x + Math.cos(theta1) * L1,
    y: root.y + Math.sin(theta1) * L1,
  };

  const end: Vec2 =
    rawDist <= maxReach && rawDist >= minReach
      ? { x: target.x, y: target.y }
      : {
          x: root.x + Math.cos(baseAngle) * d,
          y: root.y + Math.sin(baseAngle) * d,
        };

  const theta2 = Math.atan2(end.y - joint.y, end.x - joint.x);

  return {
    root,
    joint,
    end,
    upperAngleDeg: (theta1 * 180) / Math.PI,
    lowerAngleDeg: (theta2 * 180) / Math.PI,
    stretchRatio,
  };
}

/**
 * Solves 2.5D foreshortened 2-bone planar Inverse Kinematics with continuous `bendScale` in [-1..+1].
 * - At `bendScale = +1` or `-1`, matches exact analytical 2-bone IK (`|root-joint| = L1`, `|joint-end| = L2`).
 * - Across continuous posture folds (Stand <-> Sit) or 2.5D yaw turns (`facing: +1 -> 0 -> -1`),
 *   smoothly projects the sagittal knee/elbow across the limb chord with zero 1-frame sign-flip snap.
 */
export function solveTwoBoneIK25D(
  root: Vec2,
  target: Vec2,
  L1: number,
  L2: number,
  bendScale: number,
  maxJointY?: number
): TwoBoneIKSolution {
  const ikPlus = solveTwoBoneIK(root, target, L1, L2, 1);
  const ikMinus = solveTwoBoneIK(root, target, L1, L2, -1);
  const w = clamp01((bendScale + 1) * 0.5);

  const rawJointX = lerp(ikMinus.joint.x, ikPlus.joint.x, w);
  const rawJointY = lerp(ikMinus.joint.y, ikPlus.joint.y, w);
  const joint: Vec2 = {
    x: rawJointX,
    y: typeof maxJointY === 'number' ? Math.min(rawJointY, maxJointY) : rawJointY,
  };
  const end = ikPlus.end;

  const theta1 = Math.atan2(joint.y - root.y, joint.x - root.x);
  const theta2 = Math.atan2(end.y - joint.y, end.x - joint.x);

  return {
    root,
    joint,
    end,
    upperAngleDeg: (theta1 * 180) / Math.PI,
    lowerAngleDeg: (theta2 * 180) / Math.PI,
    stretchRatio: ikPlus.stretchRatio,
  };
}

/**
 * Computes a natural quadruped paw target during locomotion:
 * - Stance phase (0..0.55): paw stays planted firmly on `groundY` while sweeping backward relative to body
 * - Swing phase (0.55..1.0): paw lifts smoothly in a D-shaped cycloid arc and reaches forward
 */
export function computeQuadrupedPawCycle(
  anchorX: number,
  groundY: number,
  phase01: number,
  strideHalfLen: number,
  stepLiftHeight: number,
  amp: number,
  facing: number
): Vec2 {
  if (amp <= 0.001) {
    return { x: anchorX, y: groundY };
  }
  const p = ((phase01 % 1) + 1) % 1;
  const stanceSplit = 0.56;

  let offsetX: number;
  let liftY: number;

  if (p < stanceSplit) {
    // Stance: linear backward sweep relative to hip/shoulder so ground contact looks locked
    const u = p / stanceSplit;
    offsetX = lerp(strideHalfLen, -strideHalfLen, u);
    liftY = 0;
  } else {
    // Swing: smooth forward reach + asymmetric bell lift peaking slightly early
    const u = (p - stanceSplit) / (1 - stanceSplit);
    offsetX = lerp(-strideHalfLen, strideHalfLen, easeInOutCubic(u));
    const liftBell = Math.sin(Math.pow(u, 0.85) * Math.PI);
    liftY = liftBell * stepLiftHeight;
  }

  return {
    x: anchorX + offsetX * amp * facing,
    y: groundY - liftY * amp,
  };
}

/**
 * Integrates a 2nd-order damped harmonic oscillator over 2 full periodic cycles
 * so secondary parts (ears, tail tip, collar tag, leash slack) exhibit true inertia,
 * drag, and overshoot while wrapping seamlessly at t = 1 -> 0 with ZERO seam pop!
 */
export function samplePeriodicSecondarySpring(
  driverFn: (t01: number) => number,
  omega: number,
  zeta: number,
  samplesPerCycle = 120
): Float64Array {
  const dt = 1 / samplesPerCycle;
  const out = new Float64Array(samplesPerCycle + 1);

  let x = driverFn(0);
  let v = 0;

  // Run 2 warm-up cycles + 1 capture cycle so periodic boundary state converges cleanly
  const totalSteps = samplesPerCycle * 3;
  for (let i = 0; i <= totalSteps; i++) {
    const t = (i % samplesPerCycle) / samplesPerCycle;
    if (i >= samplesPerCycle * 2) {
      out[i - samplesPerCycle * 2] = x;
    }
    const target = driverFn(t);
    // Semi-implicit Euler step for stability
    const accel = -omega * omega * (x - target) - 2 * zeta * omega * v;
    v += accel * dt;
    x += v * dt;
  }

  // Enforce exact C0 endpoint closure across the final 3 samples
  const seamErr = out[samplesPerCycle] - out[0];
  for (let i = 0; i <= samplesPerCycle; i++) {
    const u = i / samplesPerCycle;
    out[i] -= seamErr * (u * u * (3 - 2 * u) - u);
  }
  out[samplesPerCycle] = out[0];
  return out;
}

export function lookupPeriodicTable(table: Float64Array, t01: number): number {
  const n = table.length - 1;
  const wrapped = ((t01 % 1) + 1) % 1;
  const pos = wrapped * n;
  const idx = Math.min(n - 1, Math.floor(pos));
  const frac = pos - idx;
  return table[idx] * (1 - frac) + table[idx + 1] * frac;
}

/**
 * Volume-preserving 2D squash & stretch around ground/contact anchor.
 * Positive `squash` widens X and compresses Y while preserving sx * sy = 1.000.
 */
export function computeVolumePreservingScale(squash: number): {
  scaleX: number;
  scaleY: number;
} {
  const clamped = Math.max(-0.14, Math.min(0.14, squash));
  const scaleY = 1 - clamped;
  const scaleX = 1 / scaleY;
  return { scaleX, scaleY };
}

/**
 * Natural periodic puppy eye blink (0 = wide open, 1 = gently closed).
 * Blinks softly twice per ~8s cycle without colliding with key "Yes!" payoff moments.
 */
export function computeNaturalBlink(
  t01: number,
  blinkCenters: number[] = [0.14, 0.89]
): number {
  const t = ((t01 % 1) + 1) % 1;
  let blink = 0;
  const halfWidth = 0.024;
  for (const c of blinkCenters) {
    let dist = Math.abs(t - c);
    dist = Math.min(dist, 1 - dist);
    if (dist < halfWidth) {
      const local = 1 - dist / halfWidth;
      blink = Math.max(blink, Math.sin((local * Math.PI) / 2));
    }
  }
  return clamp01(blink);
}
