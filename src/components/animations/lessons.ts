import {
  clamp01,
  easeInOutCubic,
  easeOutBack,
  easeOutCubic,
  lerp,
  phasePulse,
  phaseWindow,
} from './easing.ts';
import {
  computeNaturalBlink,
  lookupPeriodicTable,
  samplePeriodicSecondarySpring,
  type Vec2,
} from './ikAndPhysics.ts';
import {
  type LessonTunedParams,
  OPTIMIZED_LESSON_PARAMS,
} from './optimizedParams.ts';

export type TrainingLessonId =
  | 'sit'
  | 'down'
  | 'place'
  | 'come'
  | 'crate'
  | 'bite-protocol'
  | 'boring-hands'
  | 'yes'
  | 'no'
  | 'break';

export interface LessonBeat {
  start: number; // 0..1
  end: number; // 0..1
  label: string;
  caption: string;
}

export interface TrainingLessonMeta {
  id: TrainingLessonId;
  title: string;
  shortLabel: string;
  category: 'command' | 'protocol' | 'marker';
  cycleSeconds: number;
  summary: string;
  beats: LessonBeat[];
}

export interface BoBoPose {
  x: number; // center ground X in 340x205 viewBox
  y: number; // active support surface Y (floor=162, cot=146, crate pad=156)
  facing: number; // Continuous 2.5D yaw in [-1..+1] (+1 = right, 0 = front-turn, -1 = left)
  hipDrop: number; // 0 = standing, 1 = seated
  chestDrop: number; // 0 = upright, 1 = lying down
  headPitch: number; // deg (-28 up .. +24 down)
  earPerk: number; // 0..1 target perk
  earSpringDeg: number; // dynamic spring-lagged ear angle
  tailWag: number; // primary wag deg
  tailTipLagDeg: number; // secondary whip follow-through deg
  tagSwingDeg: number; // dangling collar tag pendulum deg
  walkCycle01: number; // 0..1 periodic gait phase
  walkAmp: number; // 0 = planted, 1 = full trot
  strideHalfLen: number;
  stepLiftHeight: number;
  squash: number; // -0.12 (stretch) .. +0.12 (squash), volume-preserving
  breath: number; // -1..+1 gentle ribcage expansion
  blink: number; // 0 = open, 1 = closed eyelid
  gazeTarget?: Vec2; // point in SVG space BoBo's eyes actively track
  browLift: number; // -1 (calm soft) .. +1 (curious alert)
  tongueOut: number; // 0..1 happy pink puppy tongue
  mouthOpen: number; // 0..1
  lungeShift: number; // forward/back lean px
  happyEyes: boolean;
  dustPuff?: { x: number; y: number; progress: number };
}

export interface HandState {
  visible: boolean;
  x: number;
  y: number;
  wristAngleDeg: number;
  item: 'none' | 'kibble' | 'toy' | 'leash' | 'open-calm' | 'point';
  trail?: Array<{ x: number; y: number }>;
  dropKibbleProgress?: number; // 0..1 kibble arc to mouth
  toyWiggleDeg?: number;
}

export interface LeashState {
  visible: boolean;
  slack: number; // 0 = taut straight 1ft pressure, 1 = relaxed catenary droop
  tensionAlert: boolean;
  showOneFootGauge?: boolean;
  handX: number;
  handY: number;
}

export interface SpeechBurst {
  text: string;
  x: number;
  y: number;
  tone: 'forest' | 'terracotta' | 'ochre';
  scale: number; // 0..1
  celebrate?: boolean;
}

export interface SceneFrame {
  bobo: BoBoPose;
  hand: HandState;
  leash: LeashState;
  prop: 'none' | 'cot' | 'crate';
  crateDoorOpen: number; // 0..1
  speech?: SpeechBurst;
  calmRing?: { x: number; y: number; progress: number; label: string };
  badgeWarning?: { text: string; tone: 'terracotta' | 'forest' | 'ochre' };
  noHandsIcon?: { x: number; y: number; opacity: number };
  pawChecks?: number; // 0..4 check sparks on Place cot
  trainerX?: number;
}

export const TRAINING_LESSONS: TrainingLessonMeta[] = [
  {
    id: 'sit',
    title: 'Sit — Nose-to-Hips Lure',
    shortLabel: 'Sit',
    category: 'command',
    cycleSeconds: 7.2,
    summary:
      'Lift kibble slowly up and back over BoBo’s nose so his hips settle naturally.',
    beats: [
      {
        start: 0,
        end: 0.24,
        label: '1. Nose Lure',
        caption:
          'Hold kibble right at BoBo’s nose, then glide smoothly up and slightly back.',
      },
      {
        start: 0.24,
        end: 0.52,
        label: '2. Hips Settle',
        caption:
          'As BoBo’s nose tracks upward, his hindquarters fold cleanly onto the floor.',
      },
      {
        start: 0.52,
        end: 0.75,
        label: '3. Mark "Yes!"',
        caption:
          'Say "Yes!" the exact split-second hips touch — before your hand moves to feed.',
      },
      {
        start: 0.75,
        end: 1,
        label: '4. Pay & Reset',
        caption:
          'Pause half a beat, deliver kibble to mouth, then step lightly to reset.',
      },
    ],
  },
  {
    id: 'down',
    title: 'Down — Vertical Nose-to-Paws Lure',
    shortLabel: 'Down',
    category: 'command',
    cycleSeconds: 7.6,
    summary:
      'From Sit, lower kibble straight between BoBo’s front paws until elbows fold.',
    beats: [
      {
        start: 0,
        end: 0.22,
        label: '1. Start in Sit',
        caption:
          'Begin with BoBo seated calmly and kibble held steady near nose level.',
      },
      {
        start: 0.22,
        end: 0.54,
        label: '2. Straight Down',
        caption:
          'Lower kibble straight down between front paws, then glide 2 inches forward.',
      },
      {
        start: 0.54,
        end: 0.76,
        label: '3. Mark "Yes!"',
        caption:
          'Mark "Yes!" the exact moment both elbows touch the floor.',
      },
      {
        start: 0.76,
        end: 1,
        label: '4. Pay Between Paws',
        caption:
          'Feed directly between BoBo’s front paws so he stays grounded.',
      },
    ],
  },
  {
    id: 'bite-protocol',
    title: '6-Step Hand-Biting Leash Protocol',
    shortLabel: 'Bite Protocol',
    category: 'protocol',
    cycleSeconds: 11.0,
    summary:
      'Calm "No", 1 ft leash pressure away (never hands), instant slack, 2s wait, "Yes" + toy.',
    beats: [
      {
        start: 0,
        end: 0.18,
        label: '1. Calm "No"',
        caption:
          'Teeth touch skin → deliver one flat, low-emotion "No". Keep hands off BoBo.',
      },
      {
        start: 0.18,
        end: 0.4,
        label: '2. 1 ft Leash Space',
        caption:
          'Hold leash 1 ft from collar with steady outward pressure — never push with hands.',
      },
      {
        start: 0.4,
        end: 0.56,
        label: '3. Instant Slack',
        caption:
          'The split-second BoBo softens and sits back, drop the leash completely slack.',
      },
      {
        start: 0.56,
        end: 0.78,
        label: '4. Wait 2s Calm',
        caption:
          'Count 2 full seconds of quiet stillness ("one-thousand-one, one-thousand-two").',
      },
      {
        start: 0.78,
        end: 1,
        label: '5. "Yes!" + Tug Toy',
        caption:
          'Mark "Yes!" and present an active braided toy (never food after biting).',
      },
    ],
  },
  {
    id: 'boring-hands',
    title: '"Boring Hands" Touch Desensitization',
    shortLabel: 'Boring Hands',
    category: 'protocol',
    cycleSeconds: 7.4,
    summary:
      'Move hands slow, low, and boring near collar & chest — mark soft calm mouth.',
    beats: [
      {
        start: 0,
        end: 0.28,
        label: '1. Slow Low Glide',
        caption:
          'Glide a relaxed flat hand slowly toward BoBo’s collar — zero fast prey motion.',
      },
      {
        start: 0.28,
        end: 0.58,
        label: '2. 2s Calm Touch',
        caption:
          'Touch collar and shoulder gently while BoBo keeps a soft, closed mouth.',
      },
      {
        start: 0.58,
        end: 0.8,
        label: '3. Mark "Yes!"',
        caption:
          'Mark "Yes!" for 2 seconds of relaxed contact without mouthing.',
      },
      {
        start: 0.8,
        end: 1,
        label: '4. Calm Pay & Cap',
        caption:
          'Deliver calm kibble and always stop at the strict 5:00 cap while winning.',
      },
    ],
  },
  {
    id: 'place',
    title: 'Place — 4 Paws on Cot + "Break"',
    shortLabel: 'Place',
    category: 'command',
    cycleSeconds: 8.8,
    summary:
      'Guide all 4 paws onto the raised cot, mark "Yes", pay on bed, release with "Break".',
    beats: [
      {
        start: 0,
        end: 0.34,
        label: '1. Trot onto Cot',
        caption:
          'Point and guide BoBo smoothly until all 4 paws step onto the raised cot.',
      },
      {
        start: 0.34,
        end: 0.58,
        label: '2. Mark & Pay',
        caption:
          'Say "Yes!" as the 4th paw lands and feed kibble calmly on the mat.',
      },
      {
        start: 0.58,
        end: 0.76,
        label: '3. Calm Hold',
        caption:
          'Build 3–10 seconds of relaxed stay — BoBo waits for your release cue.',
      },
      {
        start: 0.76,
        end: 1,
        label: '4. "Break!" Release',
        caption:
          'Give an upbeat "Break!" so BoBo steps off cleanly on your permission.',
      },
    ],
  },
  {
    id: 'come',
    title: 'Come — Inviting Back-Up Recall',
    shortLabel: 'Come',
    category: 'command',
    cycleSeconds: 7.6,
    summary:
      'Step backward invitingly, say "Come" once, mark commit, pay right at your knees.',
    beats: [
      {
        start: 0,
        end: 0.22,
        label: '1. Step Back & Cue',
        caption:
          'Step backward invitingly and say "Come!" once in a warm, upbeat voice.',
      },
      {
        start: 0.22,
        end: 0.58,
        label: '2. Mark Commit',
        caption:
          'Say "Yes!" the moment BoBo commits and bounds happily toward you.',
      },
      {
        start: 0.58,
        end: 0.82,
        label: '3. Polite Sit at Knees',
        caption:
          'BoBo checks in right at your knees and settles into an eager Sit.',
      },
      {
        start: 0.82,
        end: 1,
        label: '4. Big Payday',
        caption:
          'Feed generously right at your knees so recall is always BoBo’s favorite game.',
      },
    ],
  },
  {
    id: 'crate',
    title: 'Crate — Entry & Open-Door Threshold',
    shortLabel: 'Crate',
    category: 'command',
    cycleSeconds: 9.4,
    summary:
      'Voluntary 4-paw entry, reward inside, swing door wide open — wait for "Break!".',
    beats: [
      {
        start: 0,
        end: 0.3,
        label: '1. Voluntary Entry',
        caption:
          'Cue "Crate" and lure all 4 paws inside; mark "Yes!" deep in the crate.',
      },
      {
        start: 0.3,
        end: 0.54,
        label: '2. Calm Settle',
        caption:
          'BoBo sits calmly on the crate pad while you unlatch without rushing.',
      },
      {
        start: 0.54,
        end: 0.78,
        label: '3. Door Opens — Stay',
        caption:
          'Swing the door wide open — BoBo holds calm stillness instead of bolting.',
      },
      {
        start: 0.78,
        end: 1,
        label: '4. "Break!" Exit',
        caption:
          'Say "Break!" to invite BoBo out calmly on your cue.',
      },
    ],
  },
  {
    id: 'yes',
    title: '"Yes" — Exact 0.5s Bridge Marker',
    shortLabel: '"Yes"',
    category: 'marker',
    cycleSeconds: 6.2,
    summary:
      'Mark within 0.5s of the desired posture, pause half a beat, then deliver kibble.',
    beats: [
      {
        start: 0,
        end: 0.3,
        label: '1. Desired Posture',
        caption:
          'BoBo offers bright eye contact and settles cleanly into Sit.',
      },
      {
        start: 0.3,
        end: 0.58,
        label: '2. Instant "Yes!"',
        caption:
          'Say "Yes!" within 0.5 seconds — keep your reward hand completely still first.',
      },
      {
        start: 0.58,
        end: 1,
        label: '3. Marker Pays',
        caption:
          'Pause half a beat, then glide kibble to mouth — every "Yes" pays.',
      },
    ],
  },
  {
    id: 'no',
    title: '"No" — Calm Neutral Boundary',
    shortLabel: '"No"',
    category: 'marker',
    cycleSeconds: 6.8,
    summary:
      'Flat, low-emotion "No" + steady leash space → instant slack when BoBo softens.',
    beats: [
      {
        start: 0,
        end: 0.28,
        label: '1. Boundary Test',
        caption:
          'BoBo lunges or mouths — keep your shoulders and voice completely calm.',
      },
      {
        start: 0.28,
        end: 0.62,
        label: '2. Flat "No" + Leash',
        caption:
          'Say one neutral "No" and hold steady leash space (hands stay off).',
      },
      {
        start: 0.62,
        end: 1,
        label: '3. Instant Slack',
        caption:
          'Release leash tension the exact split-second BoBo settles back softly.',
      },
    ],
  },
  {
    id: 'break',
    title: '"Break" — Official Release Cue',
    shortLabel: '"Break"',
    category: 'marker',
    cycleSeconds: 7.0,
    summary:
      'Hold calm stillness on Place until you explicitly release with "Break!".',
    beats: [
      {
        start: 0,
        end: 0.42,
        label: '1. Calm Stay on Cot',
        caption:
          'BoBo holds relaxed stillness on Place while breathing calmly.',
      },
      {
        start: 0.42,
        end: 0.66,
        label: '2. Upbeat "Break!"',
        caption:
          'Give one clear "Break!" and invite BoBo off with a reward toss.',
      },
      {
        start: 0.66,
        end: 1,
        label: '3. Joyful Release',
        caption:
          'BoBo springs off cheerfully — teaching him you always end stays clearly.',
      },
    ],
  },
];

export function getLessonById(id: TrainingLessonId): TrainingLessonMeta {
  return TRAINING_LESSONS.find((l) => l.id === id) ?? TRAINING_LESSONS[0];
}

export function getLessonIdForVocabularyWord(
  word: string
): TrainingLessonId | null {
  const map: Record<string, TrainingLessonId> = {
    Yes: 'yes',
    No: 'no',
    Break: 'break',
    Crate: 'crate',
    Sit: 'sit',
    Down: 'down',
    Place: 'place',
    Come: 'come',
  };
  return map[word] ?? null;
}

export function getActiveBeatIndex(
  lesson: TrainingLessonMeta,
  t: number
): number {
  const clamped = clamp01(t);
  const idx = lesson.beats.findIndex(
    (b, i) =>
      clamped >= b.start &&
      (clamped < b.end || i === lesson.beats.length - 1)
  );
  return idx >= 0 ? idx : 0;
}

const BASE_GROUND_Y = 162;
const COT_SURFACE_Y = 145;
const CRATE_PAD_Y = 155;

/** Smoothly returns 0->1->0 across cycle t with C1-zero endpoints at 0 and 1! */
function seamlessHoldCurve(
  t: number,
  riseStart: number,
  riseEnd: number,
  fallStart: number,
  fallEnd: number
): number {
  if (t < riseStart || t >= fallEnd) return 0;
  if (t < riseEnd) return easeInOutCubic((t - riseStart) / (riseEnd - riseStart));
  if (t < fallStart) return 1;
  return 1 - easeInOutCubic((t - fallStart) / (fallEnd - fallStart));
}

interface SecondarySpringCacheEntry {
  key: string;
  earTable: Float64Array;
  tailTipTable: Float64Array;
  tagTable: Float64Array;
}

const springCache = new Map<TrainingLessonId, SecondarySpringCacheEntry>();

function getSecondarySprings(
  lessonId: TrainingLessonId,
  params: LessonTunedParams,
  primaryDriver: (t01: number) => {
    earDrive: number;
    tailDrive: number;
    accelDrive: number;
  }
): SecondarySpringCacheEntry {
  const key = `${params.earOmega.toFixed(2)}_${params.earZeta.toFixed(2)}_${params.tailOmega.toFixed(2)}_${params.tailZeta.toFixed(2)}_${params.tagOmega.toFixed(2)}_${params.tagZeta.toFixed(2)}_${params.anticipationAmp.toFixed(3)}_${params.squashAmp.toFixed(3)}`;
  const cached = springCache.get(lessonId);
  if (cached && cached.key === key) {
    return cached;
  }

  const earTable = samplePeriodicSecondarySpring(
    (u) => primaryDriver(u).earDrive,
    params.earOmega,
    params.earZeta,
    120
  );
  const tailTipTable = samplePeriodicSecondarySpring(
    (u) => primaryDriver(u).tailDrive,
    params.tailOmega,
    params.tailZeta,
    120
  );
  const tagTable = samplePeriodicSecondarySpring(
    (u) => primaryDriver(u).accelDrive,
    params.tagOmega,
    params.tagZeta,
    120
  );

  const entry: SecondarySpringCacheEntry = {
    key,
    earTable,
    tailTipTable,
    tagTable,
  };
  springCache.set(lessonId, entry);
  return entry;
}

/**
 * Pure deterministic Pixar-grade frame generator for all 10 lessons at t in [0..1].
 * Accepts optional `overrideParams` so our 1,000-round optimizer can evaluate candidate
 * parameter vectors directly without mutating global state.
 */
export function computeSceneFrame(
  lessonId: TrainingLessonId,
  rawT: number,
  overrideParams?: LessonTunedParams
): SceneFrame {
  const t = ((rawT % 1) + 1) % 1;
  const p = overrideParams ?? OPTIMIZED_LESSON_PARAMS[lessonId];

  // Living chest breathing (exact 2-cycle harmonic so t=0 and t=1 match C1-continuously!)
  const breath = Math.sin(t * Math.PI * 4);
  const blink = computeNaturalBlink(t, [0.12, 0.92]);

  const noLeash: LeashState = {
    visible: false,
    slack: 1,
    tensionAlert: false,
    handX: 254,
    handY: 96,
  };

  // Helper computing primary kinematics without secondary springs (used to drive 2nd-order springs)
  const evalCore = (u: number) => {
    switch (lessonId) {
      case 'sit': {
        const antic =
          Math.sin(phaseWindow(u, 0.14, 0.25) * Math.PI) * p.anticipationAmp;
        const sitHold = seamlessHoldCurve(u, 0.24, 0.5, 0.89, 0.99);
        const lureArc = seamlessHoldCurve(u, 0.05, 0.46, 0.88, 0.98);
        const impactBell = Math.sin(phaseWindow(u, 0.45, 0.6) * Math.PI);
        const wag = Math.sin(u * Math.PI * 12) * (u > 0.52 && u < 0.88 ? 24 : 11);
        return {
          x: 138,
          y: BASE_GROUND_Y,
          hipDrop: clamp01(sitHold - antic * 0.25),
          chestDrop: antic * 0.35,
          headPitch: lerp(-4, -23, lureArc) + phasePulse(u, 0.76, 0.9) * 10,
          earPerk: lerp(0.45, 0.95, lureArc),
          wag,
          squash: impactBell * p.squashAmp - antic * 0.3,
          earDrive: -12 + lureArc * 20 - impactBell * 14,
          tailDrive: wag * 1.35,
          accelDrive: -impactBell * 18 + antic * 10,
        };
      }

      case 'down': {
        // Starts & ends cleanly in Sit (hipDrop = 1 at u=0 and u=1 -> zero loop pop!)
        const antic =
          Math.sin(phaseWindow(u, 0.12, 0.23) * Math.PI) * p.anticipationAmp;
        const downHold = seamlessHoldCurve(u, 0.22, 0.54, 0.89, 0.99);
        const elbowImpact = Math.sin(phaseWindow(u, 0.48, 0.62) * Math.PI);
        const wag = Math.sin(u * Math.PI * 10) * (u > 0.54 && u < 0.88 ? 18 : 10);
        return {
          x: 132,
          y: BASE_GROUND_Y,
          hipDrop: 1,
          chestDrop: clamp01(downHold - antic * 0.18),
          headPitch: lerp(-7, 17, downHold),
          earPerk: lerp(0.72, 0.35, downHold),
          wag,
          squash: elbowImpact * p.squashAmp,
          earDrive: -6 - downHold * 12 + elbowImpact * 10,
          tailDrive: wag * 1.25,
          accelDrive: elbowImpact * 15,
        };
      }

      case 'bite-protocol': {
        const nipP = phasePulse(u, 0.03, 0.19);
        const backOff = seamlessHoldCurve(u, 0.18, 0.34, 0.91, 0.995);
        const calmSit = seamlessHoldCurve(u, 0.41, 0.55, 0.9, 0.99);
        const toyJoy = seamlessHoldCurve(u, 0.78, 0.86, 0.93, 0.995);
        const wag =
          u < 0.4
            ? Math.sin(u * Math.PI * 20) * 9
            : Math.sin(u * Math.PI * 12) * (12 + toyJoy * 14);
        return {
          x: lerp(152, 118, backOff) + toyJoy * 8,
          y: BASE_GROUND_Y,
          hipDrop: calmSit,
          chestDrop: nipP * p.anticipationAmp * 0.4,
          headPitch: nipP * -15 - toyJoy * 10,
          earPerk: u < 0.4 ? 0.92 : 0.52 + toyJoy * 0.3,
          wag,
          squash:
            Math.sin(phaseWindow(u, 0.48, 0.6) * Math.PI) * p.squashAmp -
            nipP * 0.04,
          earDrive: -8 + nipP * 18 - calmSit * 8 + toyJoy * 12,
          tailDrive: wag * 1.3,
          accelDrive: nipP * 22 - backOff * 16,
        };
      }

      case 'boring-hands': {
        const approach = seamlessHoldCurve(u, 0.06, 0.28, 0.88, 0.98);
        const wag = Math.sin(u * Math.PI * 8) * (u > 0.58 && u < 0.88 ? 17 : 9);
        return {
          x: 132,
          y: BASE_GROUND_Y,
          hipDrop: 1,
          chestDrop: approach * p.anticipationAmp * 0.15,
          headPitch: lerp(-6, -9, approach),
          earPerk: lerp(0.55, 0.32, approach),
          wag,
          squash: Math.sin(phaseWindow(u, 0.56, 0.7) * Math.PI) * p.squashAmp,
          earDrive: -10 - approach * 6,
          tailDrive: wag * 1.2,
          accelDrive: approach * 8,
        };
      }

      case 'place': {
        const toCot = easeInOutCubic(phaseWindow(u, 0.04, 0.32));
        const offCot = easeInOutCubic(phaseWindow(u, 0.74, 0.86));
        const resetLoop = easeInOutCubic(phaseWindow(u, 0.86, 1.0));
        const xForward = lerp(76, 170, toCot) + lerp(0, 68, offCot);
        const x = lerp(xForward, 76, resetLoop);

        const climbArc = seamlessHoldCurve(u, 0.18, 0.31, 0.74, 0.85);
        const hopHop =
          Math.sin(phaseWindow(u, 0.2, 0.32) * Math.PI) * 9 +
          Math.sin(phaseWindow(u, 0.74, 0.86) * Math.PI) * 8;
        const y = lerp(BASE_GROUND_Y, COT_SURFACE_Y, climbArc) - hopHop;

        const sitOnCot = seamlessHoldCurve(u, 0.34, 0.49, 0.71, 0.79);
        const landSquash =
          Math.sin(phaseWindow(u, 0.31, 0.42) * Math.PI) * p.squashAmp;
        const wag = Math.sin(u * Math.PI * 14) * 18;
        return {
          x,
          y,
          hipDrop: sitOnCot,
          chestDrop: 0,
          headPitch: sitOnCot * -8,
          earPerk: 0.75,
          wag,
          squash: landSquash,
          earDrive: -8 + hopHop * 1.4 - landSquash * 90,
          tailDrive: wag * 1.35,
          accelDrive: (toCot - offCot) * 16,
        };
      }

      case 'come': {
        const antic =
          Math.sin(phaseWindow(u, 0.15, 0.24) * Math.PI) * p.anticipationAmp;
        const runIn = easeInOutCubic(phaseWindow(u, 0.22, 0.58));
        const resetBack = easeInOutCubic(phaseWindow(u, 0.86, 1.0));
        const x = lerp(lerp(72, 200, runIn), 72, resetBack);
        const sitAtKnees = seamlessHoldCurve(u, 0.58, 0.72, 0.84, 0.92);
        const brakeSquash =
          Math.sin(phaseWindow(u, 0.57, 0.7) * Math.PI) * p.squashAmp;
        const wag = Math.sin(u * Math.PI * 18) * 24;
        return {
          x,
          y: BASE_GROUND_Y,
          hipDrop: sitAtKnees,
          chestDrop: antic * 0.6,
          headPitch: lerp(-8, -18, sitAtKnees),
          earPerk: 0.95,
          wag,
          squash: brakeSquash - antic * 0.35,
          earDrive: -4 + runIn * 14 - brakeSquash * 80,
          tailDrive: wag * 1.4,
          accelDrive: (runIn - sitAtKnees) * 22,
        };
      }

      case 'crate': {
        const enterP = easeInOutCubic(phaseWindow(u, 0.04, 0.3));
        const exitP = easeInOutCubic(phaseWindow(u, 0.8, 0.93));
        const resetP = easeInOutCubic(phaseWindow(u, 0.93, 1.0));
        const rawX =
          u < 0.8 ? lerp(246, 108, enterP) : lerp(108, 224, exitP);
        const x = lerp(rawX, 246, resetP);
        const inside = seamlessHoldCurve(u, 0.16, 0.3, 0.8, 0.9);
        const y = lerp(BASE_GROUND_Y, CRATE_PAD_Y, inside);
        const sitInside = seamlessHoldCurve(u, 0.31, 0.45, 0.76, 0.84);
        const wag = Math.sin(u * Math.PI * 12) * 15;
        return {
          x,
          y,
          hipDrop: sitInside,
          chestDrop: 0,
          headPitch: sitInside * -8,
          earPerk: 0.68,
          wag,
          squash:
            Math.sin(phaseWindow(u, 0.38, 0.5) * Math.PI) * p.squashAmp,
          earDrive: -8 + sitInside * 8,
          tailDrive: wag * 1.25,
          accelDrive: (enterP - exitP) * 14,
        };
      }

      case 'yes': {
        const sitHold = seamlessHoldCurve(u, 0.05, 0.28, 0.89, 0.99);
        const impact = Math.sin(phaseWindow(u, 0.24, 0.38) * Math.PI);
        const wag = Math.sin(u * Math.PI * 16) * (u > 0.3 && u < 0.88 ? 24 : 12);
        return {
          x: 138,
          y: BASE_GROUND_Y,
          hipDrop: sitHold,
          chestDrop: 0,
          headPitch: lerp(-6, -16, sitHold),
          earPerk: 0.92,
          wag,
          squash: impact * p.squashAmp,
          earDrive: -6 + sitHold * 14 - impact * 12,
          tailDrive: wag * 1.35,
          accelDrive: -impact * 16,
        };
      }

      case 'no': {
        const jumpP = phasePulse(u, 0.05, 0.28);
        const stepBack = seamlessHoldCurve(u, 0.28, 0.46, 0.9, 0.99);
        const calmSit = seamlessHoldCurve(u, 0.62, 0.78, 0.9, 0.99);
        const wag = Math.sin(u * Math.PI * 10) * 11;
        return {
          x: lerp(154, 126, stepBack),
          y: BASE_GROUND_Y - jumpP * 7,
          hipDrop: calmSit,
          chestDrop: 0,
          headPitch: jumpP * -18 - calmSit * 6,
          earPerk: lerp(0.85, 0.48, calmSit),
          wag,
          squash:
            Math.sin(phaseWindow(u, 0.7, 0.84) * Math.PI) * p.squashAmp -
            jumpP * 0.05,
          earDrive: -8 + jumpP * 18 - calmSit * 10,
          tailDrive: wag * 1.2,
          accelDrive: jumpP * 20 - stepBack * 14,
        };
      }

      case 'break': {
        const antic =
          Math.sin(phaseWindow(u, 0.5, 0.61) * Math.PI) * p.anticipationAmp;
        const hopOff = easeInOutCubic(phaseWindow(u, 0.6, 0.84));
        const resetCot = easeInOutCubic(phaseWindow(u, 0.86, 1.0));
        const x = lerp(lerp(144, 236, hopOff), 144, resetCot);
        const onCot = 1 - seamlessHoldCurve(u, 0.6, 0.72, 0.86, 0.985);
        const jumpArc = Math.sin(phaseWindow(u, 0.6, 0.76) * Math.PI) * 11;
        const y = lerp(BASE_GROUND_Y, COT_SURFACE_Y, onCot) - jumpArc;
        const sitHold = 1 - seamlessHoldCurve(u, 0.56, 0.66, 0.89, 0.99);
        const landSquash =
          Math.sin(phaseWindow(u, 0.75, 0.87) * Math.PI) * p.squashAmp;
        const wag = Math.sin(u * Math.PI * 16) * (u > 0.42 ? 24 : 12);
        return {
          x,
          y,
          hipDrop: clamp01(sitHold),
          chestDrop: antic * 0.7,
          headPitch: -8 - jumpArc * 0.6,
          earPerk: u > 0.42 ? 0.98 : 0.58,
          wag,
          squash: landSquash - antic * 0.35,
          earDrive: -8 - jumpArc * 1.3 + landSquash * 90,
          tailDrive: wag * 1.38,
          accelDrive: hopOff * 20,
        };
      }
    }
  };

  const core = evalCore(t);
  const springs = getSecondarySprings(lessonId, p, evalCore);
  const earSpringDeg = lookupPeriodicTable(springs.earTable, t);
  const tailTipLagDeg = lookupPeriodicTable(springs.tailTipTable, t);
  const tagSwingDeg = lookupPeriodicTable(springs.tagTable, t);

  const baseBobo: BoBoPose = {
    x: core.x,
    y: core.y,
    facing: 1,
    hipDrop: core.hipDrop,
    chestDrop: core.chestDrop,
    headPitch: core.headPitch,
    earPerk: core.earPerk,
    earSpringDeg,
    tailWag: core.wag,
    tailTipLagDeg,
    tagSwingDeg,
    walkCycle01: (t * 4) % 1,
    walkAmp: 0,
    strideHalfLen: p.strideHalfLen,
    stepLiftHeight: p.stepLiftHeight,
    squash: core.squash,
    breath,
    blink,
    browLift: 0.2,
    tongueOut: 0,
    mouthOpen: 0,
    lungeShift: 0,
    happyEyes: false,
  };

  switch (lessonId) {
    case 'sit': {
      const lureArc = seamlessHoldCurve(t, 0.05, 0.46, 0.88, 0.98);
      const feedP = phaseWindow(t, 0.76, 0.9);
      const yesScale = phasePulse(t, 0.52, 0.78);
      const dustP = phaseWindow(t, 0.46, 0.64);

      const handX =
        lerp(214, 174, lureArc) +
        Math.sin(feedP * Math.PI) * 10 +
        p.handOffsetX;
      const handY =
        lerp(106, 66, lureArc) +
        Math.sin(feedP * Math.PI) * 24 +
        p.handOffsetY;

      return {
        bobo: {
          ...baseBobo,
          gazeTarget: { x: handX - 12, y: handY + 4 },
          browLift: lureArc * 0.7,
          happyEyes: t >= 0.53 && t < 0.9,
          tongueOut: t >= 0.55 && t < 0.9 ? 0.85 : 0,
          dustPuff:
            dustP > 0 && dustP < 1
              ? { x: 122, y: BASE_GROUND_Y, progress: dustP }
              : undefined,
        },
        hand: {
          visible: true,
          x: handX,
          y: handY,
          wristAngleDeg: lerp(6, -14, lureArc),
          item: 'kibble',
          trail: [
            { x: 214 + p.handOffsetX, y: 106 + p.handOffsetY },
            { x: 194 + p.handOffsetX, y: 76 + p.handOffsetY },
            { x: 174 + p.handOffsetX, y: 66 + p.handOffsetY },
          ],
          dropKibbleProgress: feedP < 1 ? feedP : 0,
        },
        leash: noLeash,
        prop: 'none',
        crateDoorOpen: 0,
        speech:
          yesScale > 0.05
            ? {
                text: 'Yes!',
                x: 236 + p.speechOffsetX,
                y: 29 + p.speechOffsetY,
                tone: 'forest',
                scale: yesScale,
                celebrate: true,
              }
            : undefined,
      };
    }

    case 'down': {
      const downHold = seamlessHoldCurve(t, 0.22, 0.54, 0.89, 0.99);
      const payP = phaseWindow(t, 0.76, 0.9);
      const yesScale = phasePulse(t, 0.54, 0.78);
      const dustP = phaseWindow(t, 0.49, 0.66);

      const handX = lerp(196, 206, downHold) + p.handOffsetX;
      const handY = lerp(94, 150, downHold) + p.handOffsetY;

      return {
        bobo: {
          ...baseBobo,
          gazeTarget: { x: handX - 12, y: handY + 4 },
          browLift: lerp(0.5, -0.2, downHold),
          happyEyes: t >= 0.55 && t < 0.9,
          tongueOut: t >= 0.76 && t < 0.92 ? 0.7 : 0,
          dustPuff:
            dustP > 0 && dustP < 1
              ? { x: 166, y: BASE_GROUND_Y, progress: dustP }
              : undefined,
        },
        hand: {
          visible: true,
          x: handX,
          y: handY,
          wristAngleDeg: lerp(0, 18, downHold),
          item: 'kibble',
          trail: [
            { x: 196 + p.handOffsetX, y: 94 + p.handOffsetY },
            { x: 196 + p.handOffsetX, y: 128 + p.handOffsetY },
            { x: 206 + p.handOffsetX, y: 150 + p.handOffsetY },
          ],
          dropKibbleProgress: payP < 1 ? payP : 0,
        },
        leash: noLeash,
        prop: 'none',
        crateDoorOpen: 0,
        speech:
          yesScale > 0.05
            ? {
                text: 'Yes!',
                x: 236 + p.speechOffsetX,
                y: 56 + p.speechOffsetY,
                tone: 'forest',
                scale: yesScale,
                celebrate: true,
              }
            : undefined,
      };
    }

    case 'bite-protocol': {
      const nipP = phasePulse(t, 0.03, 0.19);
      const pressureIn = easeInOutCubic(phaseWindow(t, 0.18, 0.31));
      const relaxOut = easeInOutCubic(phaseWindow(t, 0.4, 0.52));
      const tensionAmount = clamp01(pressureIn - relaxOut);
      const calmCountP = phaseWindow(t, 0.56, 0.78);
      const toyWindow = seamlessHoldCurve(t, 0.78, 0.85, 0.93, 0.995);

      const noScale = phasePulse(t, 0.05, 0.24);
      const yesScale = phasePulse(t, 0.78, 0.95);

      const handX =
        lerp(244, 266, tensionAmount) - toyWindow * 22 + p.handOffsetX;
      const handY =
        lerp(106, 92, tensionAmount) + toyWindow * 6 + p.handOffsetY;

      let badgeWarning: SceneFrame['badgeWarning'];
      if (t >= 0.18 && t < 0.41) {
        badgeWarning = {
          text: '1 ft steady leash space — hands off',
          tone: 'terracotta',
        };
      } else if (t >= 0.41 && t < 0.56) {
        badgeWarning = {
          text: 'Instant slack the moment BoBo softens',
          tone: 'forest',
        };
      } else if (t >= 0.78 && t < 0.96) {
        badgeWarning = {
          text: 'Active tug toy reward (never food)',
          tone: 'ochre',
        };
      }

      return {
        bobo: {
          ...baseBobo,
          gazeTarget: { x: handX - 18, y: handY },
          browLift: t < 0.4 ? 0.8 : -0.2,
          mouthOpen: clamp01(nipP * 0.9 + toyWindow * 0.45),
          tongueOut: toyWindow * 0.85,
          lungeShift: nipP * 13,
          happyEyes: t >= 0.78 && t < 0.95,
        },
        hand: {
          visible: true,
          x: handX,
          y: handY,
          wristAngleDeg: tensionAmount * -10 + toyWindow * 8,
          item: toyWindow > 0.35 ? 'toy' : 'leash',
          toyWiggleDeg: toyWindow * Math.sin(t * Math.PI * 28) * 9,
        },
        leash: {
          visible: true,
          slack: 1 - tensionAmount,
          tensionAlert: tensionAmount > 0.3,
          showOneFootGauge: tensionAmount > 0.45,
          // When presenting active tug toy, house drag-leash rests calmly on floor (zero sleeve poke!)
          handX: lerp(handX, core.x + 48, toyWindow),
          handY: lerp(handY, BASE_GROUND_Y - 3, toyWindow),
        },
        prop: 'none',
        crateDoorOpen: 0,
        noHandsIcon:
          tensionAmount > 0.35
            ? { x: 186, y: 74, opacity: tensionAmount }
            : undefined,
        speech:
          noScale > 0.05
            ? {
                text: 'No',
                x: 238 + p.speechOffsetX,
                y: 48 + p.speechOffsetY,
                tone: 'terracotta',
                scale: noScale,
              }
            : yesScale > 0.05
              ? {
                  text: 'Yes!',
                  x: 226 + p.speechOffsetX,
                  y: 46 + p.speechOffsetY,
                  tone: 'forest',
                  scale: yesScale,
                  celebrate: true,
                }
              : undefined,
        calmRing:
          calmCountP > 0 && calmCountP < 1
            ? {
                x: 236,
                y: 64,
                progress: calmCountP,
                label: calmCountP < 0.5 ? '1s' : '2s',
              }
            : undefined,
        badgeWarning,
      };
    }

    case 'boring-hands': {
      const approach = seamlessHoldCurve(t, 0.06, 0.28, 0.88, 0.98);
      const calmHoldP = phaseWindow(t, 0.28, 0.58);
      const yesScale = phasePulse(t, 0.58, 0.8);
      const rewardP = phaseWindow(t, 0.8, 0.93);

      const handX =
        lerp(256, 182, approach) +
        Math.sin(Math.min(1, rewardP) * Math.PI) * 8 +
        p.handOffsetX;
      const handY =
        lerp(124, 130, approach) -
        Math.sin(Math.min(1, rewardP) * Math.PI) * 16 +
        p.handOffsetY;

      return {
        bobo: {
          ...baseBobo,
          gazeTarget: { x: handX - 10, y: handY },
          browLift: -0.35,
          happyEyes: t >= 0.58 && t < 0.92,
          tongueOut: t >= 0.8 && t < 0.93 ? 0.65 : 0,
        },
        hand: {
          visible: true,
          x: handX,
          y: handY,
          wristAngleDeg: lerp(-4, 8, approach),
          item: t >= 0.76 && t < 0.95 ? 'kibble' : 'open-calm',
          dropKibbleProgress: rewardP < 1 ? rewardP : 0,
        },
        leash: noLeash,
        prop: 'none',
        crateDoorOpen: 0,
        speech:
          yesScale > 0.05
            ? {
                text: 'Yes!',
                x: 234 + p.speechOffsetX,
                y: 48 + p.speechOffsetY,
                tone: 'forest',
                scale: yesScale,
                celebrate: true,
              }
            : undefined,
        calmRing:
          calmHoldP > 0 && calmHoldP < 1
            ? {
                x: 252,
                y: 66,
                progress: calmHoldP,
                label: calmHoldP < 0.5 ? '1s' : '2s',
              }
            : undefined,
        badgeWarning: {
          text:
            t >= 0.8
              ? 'Strict 5:00 cap — end while calm'
              : 'Slow, low & boring hands',
          tone: t >= 0.8 ? 'terracotta' : 'forest',
        },
      };
    }

    case 'place': {
      // Smooth continuous walk envelopes + smooth 2.5D yaw turn during return (zero 1-frame snap!)
      const toCot = easeInOutCubic(phaseWindow(t, 0.04, 0.32));
      const offCot = easeInOutCubic(phaseWindow(t, 0.74, 0.86));
      const resetP = easeInOutCubic(phaseWindow(t, 0.86, 1.0));
      const walkAmp = Math.max(
        seamlessHoldCurve(t, 0.02, 0.07, 0.28, 0.34),
        seamlessHoldCurve(t, 0.73, 0.78, 0.95, 0.996)
      );
      const turnLeft = seamlessHoldCurve(t, 0.85, 0.905, 0.945, 0.996);
      const facing = 1 - 2 * turnLeft;
      const onCot = t >= 0.31 && t < 0.78;
      const yesScale = phasePulse(t, 0.35, 0.57);
      const breakScale = phasePulse(t, 0.73, 0.89);

      // Smooth cubic hand sweep + graceful high arc over the raised cot so hand stays comfortably above BoBo's head!
      const tossGlide = easeInOutCubic(phaseWindow(t, 0.68, 0.78));
      const activeHandX = lerp(lerp(178, 258, toCot), 288, tossGlide);
      const activeHandY = lerp(58, 84, tossGlide);
      const resetLift = Math.sin(phaseWindow(t, 0.85, 1.0) * Math.PI) * 34;
      const handX = lerp(activeHandX, 178, resetP) + p.handOffsetX;
      const handY = lerp(activeHandY, 58, resetP) - resetLift + p.handOffsetY;

      return {
        bobo: {
          ...baseBobo,
          facing,
          walkCycle01: (t * 5) % 1,
          walkAmp,
          gazeTarget: { x: handX - 10, y: handY + 4 },
          happyEyes: onCot && t > 0.38,
          tongueOut: (t > 0.38 && t < 0.56) || (t > 0.74 && t < 0.88) ? 0.75 : 0,
        },
        hand: {
          visible: true,
          x: handX,
          y: handY,
          wristAngleDeg: onCot ? 6 : -6,
          item: 'kibble',
          dropKibbleProgress:
            t >= 0.42 && t < 0.56 ? phaseWindow(t, 0.42, 0.56) : 0,
        },
        leash: noLeash,
        prop: 'cot',
        crateDoorOpen: 0,
        pawChecks: onCot ? 4 : t > 0.2 ? 2 : 0,
        speech:
          yesScale > 0.05
            ? {
                text: 'Yes!',
                x: 174 + p.speechOffsetX,
                y: 40 + p.speechOffsetY,
                tone: 'forest',
                scale: yesScale,
                celebrate: true,
              }
            : breakScale > 0.05
              ? {
                  text: 'Break!',
                  x: 244 + p.speechOffsetX,
                  y: 35 + p.speechOffsetY,
                  tone: 'ochre',
                  scale: breakScale,
                  celebrate: true,
                }
              : undefined,
      };
    }

    case 'come': {
      const walkAmp = Math.max(
        seamlessHoldCurve(t, 0.2, 0.25, 0.55, 0.6),
        seamlessHoldCurve(t, 0.85, 0.89, 0.955, 0.996)
      );
      const turnLeft = seamlessHoldCurve(t, 0.85, 0.905, 0.945, 0.996);
      const facing = 1 - 2 * turnLeft;
      const sitAtKnees = seamlessHoldCurve(t, 0.58, 0.72, 0.84, 0.92);
      const comeScale = phasePulse(t, 0.04, 0.24);
      const yesScale = phasePulse(t, 0.28, 0.54);
      const payP = phaseWindow(t, 0.76, 0.87);
      const brakeDust = phaseWindow(t, 0.55, 0.7);

      // Position kibble cleanly 18px in front of BoBo's nose at knees (zero skull collision!)
      const handX = lerp(276, 270, sitAtKnees) + p.handOffsetX;
      const handY = lerp(90, 102, sitAtKnees) + p.handOffsetY;

      return {
        bobo: {
          ...baseBobo,
          facing,
          walkCycle01: (t * 6) % 1,
          walkAmp,
          gazeTarget: { x: handX - 10, y: handY },
          happyEyes: t > 0.3 && t < 0.87,
          tongueOut: t > 0.25 && t < 0.87 ? 0.95 : 0,
          dustPuff:
            brakeDust > 0 && brakeDust < 1
              ? { x: 198, y: BASE_GROUND_Y, progress: brakeDust }
              : undefined,
        },
        hand: {
          visible: true,
          x: handX,
          y: handY,
          wristAngleDeg: lerp(-8, 10, sitAtKnees),
          item: 'kibble',
          dropKibbleProgress: payP < 1 ? payP : 0,
        },
        leash: {
          visible: true,
          slack: 1,
          tensionAlert: false,
          // Authentic indoor drag-leash trailing smoothly along the rug behind BoBo!
          handX: core.x - 44 * (1 - 2 * turnLeft),
          handY: BASE_GROUND_Y - 2,
        },
        prop: 'none',
        crateDoorOpen: 0,
        trainerX: 292,
        speech:
          comeScale > 0.05
            ? {
                text: 'Come!',
                x: 244 + p.speechOffsetX,
                y: 44 + p.speechOffsetY,
                tone: 'ochre',
                scale: comeScale,
              }
            : yesScale > 0.05
              ? {
                  text: 'Yes!',
                  x: 168 + p.speechOffsetX,
                  y: 44 + p.speechOffsetY,
                  tone: 'forest',
                  scale: yesScale,
                  celebrate: true,
                }
              : undefined,
      };
    }

    case 'crate': {
      const walkAmp = Math.max(
        seamlessHoldCurve(t, 0.02, 0.06, 0.26, 0.31),
        seamlessHoldCurve(t, 0.78, 0.82, 0.96, 0.998)
      );
      // Starts facing left (-1) entering crate, smoothly turns right (+1) at 0.28..0.37 to face threshold door, turns left (-1) at 0.91..0.99 for seamless loop!
      const faceRightHold = seamlessHoldCurve(t, 0.28, 0.37, 0.91, 0.99);
      const facing = -1 + 2 * faceRightHold;
      const doorClose = seamlessHoldCurve(t, 0.36, 0.46, 0.56, 0.72);
      const yesScale = phasePulse(t, 0.3, 0.5);
      const breakScale = phasePulse(t, 0.78, 0.93);

      const handSweep = seamlessHoldCurve(t, 0.44, 0.52, 0.92, 0.99);
      const handX = lerp(196, 236, handSweep) + p.handOffsetX;
      const handY = lerp(112, 96, handSweep) + p.handOffsetY;

      return {
        bobo: {
          ...baseBobo,
          facing,
          walkCycle01: (t * 5) % 1,
          walkAmp,
          gazeTarget: { x: handX - 10, y: handY },
          happyEyes: t >= 0.32 && t < 0.92,
          tongueOut: t >= 0.8 && t < 0.93 ? 0.75 : 0,
        },
        hand: {
          visible: true,
          x: handX,
          y: handY,
          wristAngleDeg: 4,
          item: t < 0.48 ? 'kibble' : 'open-calm',
        },
        leash: noLeash,
        prop: 'crate',
        crateDoorOpen: 1 - doorClose * 0.85,
        speech:
          yesScale > 0.05
            ? {
                text: 'Yes!',
                x: 116 + p.speechOffsetX,
                y: 38 + p.speechOffsetY,
                tone: 'forest',
                scale: yesScale,
                celebrate: true,
              }
            : breakScale > 0.05
              ? {
                  text: 'Break!',
                  x: 234 + p.speechOffsetX,
                  y: 44 + p.speechOffsetY,
                  tone: 'ochre',
                  scale: breakScale,
                  celebrate: true,
                }
              : undefined,
        badgeWarning:
          t >= 0.56 && t < 0.78
            ? {
                text: 'Door wide open — stays calm until "Break"',
                tone: 'forest',
              }
            : undefined,
      };
    }

    case 'yes': {
      const yesScale = phasePulse(t, 0.3, 0.6);
      const rewardMove = seamlessHoldCurve(t, 0.62, 0.84, 0.9, 0.99);
      const dropP = phaseWindow(t, 0.72, 0.88);

      const handX = lerp(254, 192, rewardMove) + p.handOffsetX;
      const handY = lerp(96, 106, rewardMove) + p.handOffsetY;

      return {
        bobo: {
          ...baseBobo,
          gazeTarget: { x: handX - 12, y: handY },
          browLift: 0.6,
          happyEyes: t > 0.3 && t < 0.92,
          tongueOut: t > 0.6 && t < 0.92 ? 0.85 : 0,
        },
        hand: {
          visible: true,
          x: handX,
          y: handY,
          wristAngleDeg: rewardMove * 10,
          item: 'kibble',
          dropKibbleProgress: dropP < 1 ? dropP : 0,
        },
        leash: noLeash,
        prop: 'none',
        crateDoorOpen: 0,
        speech:
          yesScale > 0.05
            ? {
                text: 'Yes!',
                x: 206 + p.speechOffsetX,
                y: 46 + p.speechOffsetY,
                tone: 'forest',
                scale: yesScale,
                celebrate: true,
              }
            : undefined,
        badgeWarning: {
          text:
            t < 0.6
              ? 'Mark within 0.5s — keep hand still first'
              : 'Half-beat pause → every "Yes" pays',
          tone: 'forest',
        },
      };
    }

    case 'no': {
      const jumpP = phasePulse(t, 0.05, 0.28);
      const tension = seamlessHoldCurve(t, 0.28, 0.42, 0.62, 0.75);
      const noScale = phasePulse(t, 0.24, 0.52);

      const handX = lerp(244, 266, tension) + p.handOffsetX;
      const handY = lerp(104, 92, tension) + p.handOffsetY;

      return {
        bobo: {
          ...baseBobo,
          gazeTarget: { x: handX, y: handY },
          browLift: jumpP * 0.7 - (t > 0.64 ? 0.3 : 0),
          mouthOpen: jumpP * 0.7,
          lungeShift: jumpP * 11,
          happyEyes: t >= 0.72 && t < 0.94,
        },
        hand: {
          visible: true,
          x: handX,
          y: handY,
          wristAngleDeg: tension * -10,
          item: 'leash',
        },
        leash: {
          visible: true,
          slack: 1 - tension,
          tensionAlert: tension > 0.35,
          showOneFootGauge: tension > 0.45,
          handX,
          handY,
        },
        prop: 'none',
        crateDoorOpen: 0,
        speech:
          noScale > 0.05
            ? {
                text: 'No',
                x: 252 + p.speechOffsetX,
                y: 50 + p.speechOffsetY,
                tone: 'terracotta',
                scale: noScale,
              }
            : undefined,
        badgeWarning:
          t >= 0.64
            ? { text: 'Instant slack as soon as BoBo settles', tone: 'forest' }
            : { text: 'Calm, flat voice — zero scolding', tone: 'terracotta' },
      };
    }

    case 'break': {
      const walkAmp = seamlessHoldCurve(t, 0.59, 0.64, 0.955, 0.996);
      const turnLeft = seamlessHoldCurve(t, 0.85, 0.905, 0.945, 0.996);
      const facing = 1 - 2 * turnLeft;
      const breakScale = phasePulse(t, 0.42, 0.66);
      const tossP = seamlessHoldCurve(t, 0.56, 0.74, 0.86, 0.98);

      const breakResetLift = Math.sin(phaseWindow(t, 0.85, 1.0) * Math.PI) * 32;
      const handX = lerp(264, 288, tossP) + p.handOffsetX;
      const handY = lerp(68, 86, tossP) - breakResetLift + p.handOffsetY;

      return {
        bobo: {
          ...baseBobo,
          facing,
          walkCycle01: (t * 5) % 1,
          walkAmp,
          gazeTarget: { x: handX - 10, y: handY },
          happyEyes: t > 0.44 && t < 0.86,
          tongueOut: t > 0.48 && t < 0.86 ? 0.9 : 0,
        },
        hand: {
          visible: true,
          x: handX,
          y: handY,
          wristAngleDeg: tossP * 12,
          item: 'kibble',
          dropKibbleProgress:
            t > 0.74 && t < 0.88 ? phaseWindow(t, 0.74, 0.88) : 0,
        },
        leash: noLeash,
        prop: 'cot',
        crateDoorOpen: 0,
        pawChecks: t < 0.62 ? 4 : 0,
        speech:
          breakScale > 0.05
            ? {
                text: 'Break!',
                x: 214 + p.speechOffsetX,
                y: 34 + p.speechOffsetY,
                tone: 'ochre',
                scale: breakScale,
                celebrate: true,
              }
            : undefined,
      };
    }
  }
}
