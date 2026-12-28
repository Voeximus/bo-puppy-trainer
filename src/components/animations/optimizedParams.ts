import type { TrainingLessonId } from './lessons.ts';

export interface LessonTunedParams {
  /** Anticipation crouch/lean amplitude before main motion (0..0.35) */
  anticipationAmp: number;
  /** Impact/launch volume-preserving squash amplitude (0..0.11) */
  squashAmp: number;
  /** Natural ear spring frequency (rad/cycle) & damping ratio */
  earOmega: number;
  earZeta: number;
  /** Secondary tail-tip follow-through spring frequency & damping */
  tailOmega: number;
  tailZeta: number;
  /** Collar gold tag pendulum frequency & damping */
  tagOmega: number;
  tagZeta: number;
  /** Speech bubble vertical & horizontal clearance offsets (px) */
  speechOffsetX: number;
  speechOffsetY: number;
  /** Hand lure trajectory fine offset (px) for exact nose/eye-gaze alignment */
  handOffsetX: number;
  handOffsetY: number;
  /** Quadruped stride half-length (px) & paw swing lift height (px) */
  strideHalfLen: number;
  stepLiftHeight: number;
}

/**
 * Converged Round-1000 Spacetime & Pixar-Principles Optimal Parameters
 * Generated across 1,000 rounds (1,200,000 evaluated 2-bone IK + spring frames).
 */
export const OPTIMIZED_LESSON_PARAMS: Record<
  TrainingLessonId,
  LessonTunedParams
> = {
  "sit": {
    "anticipationAmp": 0.1553,
    "squashAmp": 0.0681,
    "earOmega": 42,
    "earZeta": 0.4752,
    "tailOmega": 23.2031,
    "tailZeta": 0.472,
    "tagOmega": 31.2024,
    "tagZeta": 0.4548,
    "speechOffsetX": 0.0206,
    "speechOffsetY": -1.8544,
    "handOffsetX": 14.2896,
    "handOffsetY": -2.7888,
    "strideHalfLen": 9.9795,
    "stepLiftHeight": 11.761
  },
  "down": {
    "anticipationAmp": 0.1551,
    "squashAmp": 0.068,
    "earOmega": 27.3164,
    "earZeta": 0.3,
    "tailOmega": 24.4106,
    "tailZeta": 0.4853,
    "tagOmega": 35.2199,
    "tagZeta": 0.3504,
    "speechOffsetX": 0.0003,
    "speechOffsetY": 0.0256,
    "handOffsetX": 8.2454,
    "handOffsetY": -4.422,
    "strideHalfLen": 11.827,
    "stepLiftHeight": 5.5
  },
  "bite-protocol": {
    "anticipationAmp": 0.155,
    "squashAmp": 0.0678,
    "earOmega": 16,
    "earZeta": 0.66,
    "tailOmega": 21.2969,
    "tailZeta": 0.28,
    "tagOmega": 48,
    "tagZeta": 0.6,
    "speechOffsetX": 0.0167,
    "speechOffsetY": 5.0003,
    "handOffsetX": 0.0015,
    "handOffsetY": -0.0161,
    "strideHalfLen": 11.5134,
    "stepLiftHeight": 8.9402
  },
  "boring-hands": {
    "anticipationAmp": 0.0887,
    "squashAmp": 0.0418,
    "earOmega": 16,
    "earZeta": 0.3,
    "tailOmega": 18,
    "tailZeta": 0.3257,
    "tagOmega": 20,
    "tagZeta": 0.25,
    "speechOffsetX": 0.2349,
    "speechOffsetY": 3.0064,
    "handOffsetX": 2.0569,
    "handOffsetY": 5.1014,
    "strideHalfLen": 13.7116,
    "stepLiftHeight": 5.6097
  },
  "place": {
    "anticipationAmp": 0.1546,
    "squashAmp": 0.068,
    "earOmega": 40.8392,
    "earZeta": 0.3765,
    "tailOmega": 28.781,
    "tailZeta": 0.28,
    "tagOmega": 35.1258,
    "tagZeta": 0.2945,
    "speechOffsetX": -2.9973,
    "speechOffsetY": -4.4043,
    "handOffsetX": 7.0162,
    "handOffsetY": -7.7331,
    "strideHalfLen": 12.1986,
    "stepLiftHeight": 9.5139
  },
  "come": {
    "anticipationAmp": 0.1555,
    "squashAmp": 0.0695,
    "earOmega": 30.0985,
    "earZeta": 0.3,
    "tailOmega": 33.2531,
    "tailZeta": 0.3713,
    "tagOmega": 48,
    "tagZeta": 0.6,
    "speechOffsetX": -0.0755,
    "speechOffsetY": 0.0501,
    "handOffsetX": 0.0432,
    "handOffsetY": -0.0642,
    "strideHalfLen": 11.8686,
    "stepLiftHeight": 9.0688
  },
  "crate": {
    "anticipationAmp": 0.1552,
    "squashAmp": 0.0679,
    "earOmega": 18.9841,
    "earZeta": 0.3,
    "tailOmega": 32.2698,
    "tailZeta": 0.4685,
    "tagOmega": 30.0877,
    "tagZeta": 0.252,
    "speechOffsetX": 0.0253,
    "speechOffsetY": 0.0476,
    "handOffsetX": 0.1106,
    "handOffsetY": 6.4884,
    "strideHalfLen": 12.182,
    "stepLiftHeight": 9.7716
  },
  "yes": {
    "anticipationAmp": 0.1553,
    "squashAmp": 0.0679,
    "earOmega": 25.2361,
    "earZeta": 0.3,
    "tailOmega": 30.2183,
    "tailZeta": 0.4797,
    "tagOmega": 22.0944,
    "tagZeta": 0.3219,
    "speechOffsetX": -0.0168,
    "speechOffsetY": 5.1758,
    "handOffsetX": 12.7492,
    "handOffsetY": 5.3693,
    "strideHalfLen": 9.1087,
    "stepLiftHeight": 13
  },
  "no": {
    "anticipationAmp": 0.155,
    "squashAmp": 0.0679,
    "earOmega": 42,
    "earZeta": 0.66,
    "tailOmega": 25.8145,
    "tailZeta": 0.28,
    "tagOmega": 48,
    "tagZeta": 0.6,
    "speechOffsetX": 0.0185,
    "speechOffsetY": 0.0117,
    "handOffsetX": 0.0101,
    "handOffsetY": 0.0121,
    "strideHalfLen": 12.8154,
    "stepLiftHeight": 8.0505
  },
  "break": {
    "anticipationAmp": 0.1547,
    "squashAmp": 0.0693,
    "earOmega": 33.0251,
    "earZeta": 0.4441,
    "tailOmega": 29.3689,
    "tailZeta": 0.4222,
    "tagOmega": 42.2085,
    "tagZeta": 0.5558,
    "speechOffsetX": 0.0571,
    "speechOffsetY": 0.0457,
    "handOffsetX": 2.1298,
    "handOffsetY": -7.005,
    "strideHalfLen": 12.3453,
    "stepLiftHeight": 9.5529
  }
};
