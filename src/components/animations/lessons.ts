import {
  clamp01,
  easeInOutCubic,
  easeOutBack,
  easeOutCubic,
  lerp,
  phasePulse,
  phaseWindow,
} from './easing.ts';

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
  y: number; // ground baseline Y (default 162)
  facing: 1 | -1; // 1 = right, -1 = left
  hipDrop: number; // 0 = standing, 1 = seated
  chestDrop: number; // 0 = upright, 1 = lying down
  headPitch: number; // deg (-28 up .. +24 down)
  earPerk: number; // 0 = relaxed, 1 = alert
  tailWag: number; // deg (-28 .. +28)
  walkPhase: number; // radians for walking leg cycle
  walkAmp: number; // 0 = still, 1 = full trot
  mouthOpen: number; // 0 = calm closed, 1 = nipping / panting / holding toy
  lungeShift: number; // forward lean px
  happyEyes: boolean;
}

export interface HandState {
  visible: boolean;
  x: number;
  y: number;
  item: 'none' | 'kibble' | 'toy' | 'leash' | 'open-calm';
  trail?: Array<{ x: number; y: number }>;
  dropKibbleProgress?: number; // 0..1 kibble falling to BoBo
}

export interface LeashState {
  visible: boolean;
  slack: number; // 0 = taut pressure, 1 = relaxed slack droop
  tensionAlert: boolean;
  handX: number;
  handY: number;
}

export interface SpeechBurst {
  text: string;
  x: number;
  y: number;
  tone: 'forest' | 'terracotta' | 'ochre';
  scale: number; // 0..1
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
  pawChecks?: number; // 0..4 check sparks on Place cot
  trainerX?: number; // subtle trainer knee/foot silhouette reference
}

export const TRAINING_LESSONS: TrainingLessonMeta[] = [
  {
    id: 'sit',
    title: 'Sit — Nose-to-Hips Lure',
    shortLabel: 'Sit',
    category: 'command',
    cycleSeconds: 6.4,
    summary: 'Lift kibble slowly up and back over BoBo’s nose so his hips drop naturally.',
    beats: [
      {
        start: 0,
        end: 0.25,
        label: '1. Nose Lure',
        caption: 'Hold kibble right at BoBo’s nose, then glide slowly up and back.',
      },
      {
        start: 0.25,
        end: 0.55,
        label: '2. Hips Drop',
        caption: 'As BoBo’s nose tilts up, gravity naturally drops his hips to the floor.',
      },
      {
        start: 0.55,
        end: 0.78,
        label: '3. Mark "Yes!"',
        caption: 'Say "Yes!" the exact split-second hips touch — before feeding.',
      },
      {
        start: 0.78,
        end: 1,
        label: '4. Deliver Kibble',
        caption: 'Pause half a beat, then deliver kibble smoothly to BoBo’s mouth.',
      },
    ],
  },
  {
    id: 'down',
    title: 'Down — Vertical Nose-to-Paws Lure',
    shortLabel: 'Down',
    category: 'command',
    cycleSeconds: 6.8,
    summary: 'From Sit, lower kibble straight between BoBo’s front paws until elbows fold.',
    beats: [
      {
        start: 0,
        end: 0.22,
        label: '1. Start in Sit',
        caption: 'Begin with BoBo seated calmly and kibble right at nose height.',
      },
      {
        start: 0.22,
        end: 0.56,
        label: '2. Straight Down',
        caption: 'Move hand straight down between front paws, then slide slightly forward.',
      },
      {
        start: 0.56,
        end: 0.78,
        label: '3. Mark "Yes!"',
        caption: 'Mark "Yes!" the split-second BoBo’s elbows touch the floor.',
      },
      {
        start: 0.78,
        end: 1,
        label: '4. Pay Between Paws',
        caption: 'Deliver food right between his paws so BoBo stays grounded.',
      },
    ],
  },
  {
    id: 'bite-protocol',
    title: '6-Step Hand-Biting Leash Protocol',
    shortLabel: 'Bite Protocol',
    category: 'protocol',
    cycleSeconds: 10.5,
    summary: 'Calm "No", 1 ft leash pressure away (never hands), instant slack, 2s wait, "Yes" + toy.',
    beats: [
      {
        start: 0,
        end: 0.18,
        label: '1. Calm "No"',
        caption: 'Teeth touch skin → say one flat, calm "No". Keep hands off BoBo.',
      },
      {
        start: 0.18,
        end: 0.4,
        label: '2. 1 ft Leash Away',
        caption: 'Hold house leash 1 ft from collar with steady pressure away — never push.',
      },
      {
        start: 0.4,
        end: 0.56,
        label: '3. Instant Slack',
        caption: 'The split-second BoBo relaxes his weight, release tension completely.',
      },
      {
        start: 0.56,
        end: 0.78,
        label: '4. Wait 2s Calm',
        caption: 'Count 2 full calm seconds ("one-thousand-one, one-thousand-two").',
      },
      {
        start: 0.78,
        end: 1,
        label: '5. "Yes" + Toy',
        caption: 'Mark "Yes!" and immediately offer an active tug toy (never food).',
      },
    ],
  },
  {
    id: 'boring-hands',
    title: '"Boring Hands" Touch Desensitization',
    shortLabel: 'Boring Hands',
    category: 'protocol',
    cycleSeconds: 7.2,
    summary: 'Move hands slow, low, and boring near collar & paws — mark calm soft mouth.',
    beats: [
      {
        start: 0,
        end: 0.28,
        label: '1. Slow Low Hand',
        caption: 'Approach slowly and calmly toward BoBo’s collar and chest — zero fast jerks.',
      },
      {
        start: 0.28,
        end: 0.58,
        label: '2. 2s Neutral Touch',
        caption: 'Rest calm fingers gently near collar while BoBo stays soft and relaxed.',
      },
      {
        start: 0.58,
        end: 0.82,
        label: '3. Mark "Yes!"',
        caption: 'Mark "Yes!" for 2 seconds of calm contact without mouthing.',
      },
      {
        start: 0.82,
        end: 1,
        label: '4. Stop at 5:00 Cap',
        caption: 'Deliver calm kibble and always end by the strict 5:00 cap while winning.',
      },
    ],
  },
  {
    id: 'place',
    title: 'Place — 4 Paws on Cot + "Break"',
    shortLabel: 'Place',
    category: 'command',
    cycleSeconds: 8.2,
    summary: 'Lure all 4 paws onto the raised cot, mark "Yes", pay on bed, release with "Break".',
    beats: [
      {
        start: 0,
        end: 0.34,
        label: '1. Lure to Cot',
        caption: 'Point & guide BoBo up until all 4 paws step cleanly onto the bed.',
      },
      {
        start: 0.34,
        end: 0.58,
        label: '2. Mark & Pay',
        caption: 'Say "Yes!" as the 4th paw lands; feed kibble calmly on the cot.',
      },
      {
        start: 0.58,
        end: 0.76,
        label: '3. Calm Hold',
        caption: 'Hold stillness for 3–10 seconds — BoBo waits for your release word.',
      },
      {
        start: 0.76,
        end: 1,
        label: '4. "Break!" Off',
        caption: 'Say "Break!" and toss a piece off the bed to teach clean release.',
      },
    ],
  },
  {
    id: 'come',
    title: 'Come — Inviting Back-Up Recall',
    shortLabel: 'Come',
    category: 'command',
    cycleSeconds: 7.0,
    summary: 'Step backward invitingly, say "Come" once, mark the turn, pay right at your knees.',
    beats: [
      {
        start: 0,
        end: 0.24,
        label: '1. Step Back & Cue',
        caption: 'Back up cheerfully 2 steps and say "Come!" once in an upbeat tone.',
      },
      {
        start: 0.24,
        end: 0.62,
        label: '2. Mark Commit',
        caption: 'Say "Yes!" the instant BoBo turns and trots straight toward you.',
      },
      {
        start: 0.62,
        end: 0.84,
        label: '3. Arrive at Knees',
        caption: 'BoBo arrives close at your knees and offers a polite Sit.',
      },
      {
        start: 0.84,
        end: 1,
        label: '4. Big Payday',
        caption: 'Reward generously right at your knees so coming back always wins.',
      },
    ],
  },
  {
    id: 'crate',
    title: 'Crate — Entry & Open-Door Threshold',
    shortLabel: 'Crate',
    category: 'command',
    cycleSeconds: 8.8,
    summary: 'Voluntary 4-paw entry, reward deep inside, crack door open — wait for "Break!".',
    beats: [
      {
        start: 0,
        end: 0.3,
        label: '1. Voluntary Entry',
        caption: 'Cue "Crate" and guide all 4 paws inside; mark "Yes!" deep in the back.',
      },
      {
        start: 0.3,
        end: 0.56,
        label: '2. Calm Settle',
        caption: 'BoBo settles calmly inside while you touch the latch with zero rushing.',
      },
      {
        start: 0.56,
        end: 0.8,
        label: '3. Door Opens — Stay',
        caption: 'Open the door smoothly — BoBo holds calm stillness without bolting.',
      },
      {
        start: 0.8,
        end: 1,
        label: '4. "Break!" to Exit',
        caption: 'Give a crisp "Break!" to invite BoBo out calmly on your permission.',
      },
    ],
  },
  {
    id: 'yes',
    title: '"Yes" — Exact 0.5s Bridge Marker',
    shortLabel: '"Yes"',
    category: 'marker',
    cycleSeconds: 5.8,
    summary: 'Mark within 0.5s of eye contact or posture, pause half a beat, then deliver reward.',
    beats: [
      {
        start: 0,
        end: 0.3,
        label: '1. Desired Moment',
        caption: 'BoBo offers calm focus and drops cleanly into a polite Sit.',
      },
      {
        start: 0.3,
        end: 0.58,
        label: '2. Instant "Yes!"',
        caption: 'Mark "Yes!" within 0.5 seconds — BEFORE your hand reaches for kibble.',
      },
      {
        start: 0.58,
        end: 1,
        label: '3. Marker Pays',
        caption: 'Pause half a beat, then deliver kibble — every "Yes" always pays.',
      },
    ],
  },
  {
    id: 'no',
    title: '"No" — Calm Neutral Boundary',
    shortLabel: '"No"',
    category: 'marker',
    cycleSeconds: 6.4,
    summary: 'Flat, low-emotion "No" + steady leash space → instant release when BoBo softens.',
    beats: [
      {
        start: 0,
        end: 0.28,
        label: '1. Boundary Crossed',
        caption: 'BoBo jumps or puts teeth on clothing — stay completely calm.',
      },
      {
        start: 0.28,
        end: 0.62,
        label: '2. Flat "No" + Leash',
        caption: 'Say "No" once neutrally and hold gentle leash space (hands stay off).',
      },
      {
        start: 0.62,
        end: 1,
        label: '3. Instant Release',
        caption: 'Go immediately slack the second BoBo settles all 4 paws softly.',
      },
    ],
  },
  {
    id: 'break',
    title: '"Break" — Official Release Cue',
    shortLabel: '"Break"',
    category: 'marker',
    cycleSeconds: 6.4,
    summary: 'Hold calm stillness on Place until you explicitly release with "Break!".',
    beats: [
      {
        start: 0,
        end: 0.42,
        label: '1. Calm Stationary Hold',
        caption: 'BoBo stays settled on Place — you control when the exercise ends.',
      },
      {
        start: 0.42,
        end: 0.66,
        label: '2. Crisp "Break!"',
        caption: 'Deliver one upbeat "Break!" and toss a kibble slightly off the mat.',
      },
      {
        start: 0.66,
        end: 1,
        label: '3. Happy Release',
        caption: 'BoBo hops off cheerfully — builds rock-solid stay reliability.',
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

/**
 * Pure deterministic frame generator for all 10 animated lessons at cycle t in [0..1].
 */
export function computeSceneFrame(
  lessonId: TrainingLessonId,
  rawT: number
): SceneFrame {
  const t = ((rawT % 1) + 1) % 1;
  const idleWag = Math.sin(t * Math.PI * 10) * 14;

  const baseBobo: BoBoPose = {
    x: 145,
    y: BASE_GROUND_Y,
    facing: 1,
    hipDrop: 0,
    chestDrop: 0,
    headPitch: 0,
    earPerk: 0.5,
    tailWag: idleWag,
    walkPhase: 0,
    walkAmp: 0,
    mouthOpen: 0,
    lungeShift: 0,
    happyEyes: false,
  };

  const noHand: HandState = { visible: false, x: 240, y: 95, item: 'none' };
  const noLeash: LeashState = {
    visible: false,
    slack: 1,
    tensionAlert: false,
    handX: 250,
    handY: 96,
  };

  switch (lessonId) {
    case 'sit': {
      const lureP = easeInOutCubic(phaseWindow(t, 0.06, 0.48));
      const dropP = easeOutBack(phaseWindow(t, 0.24, 0.55));
      const feedP = easeInOutCubic(phaseWindow(t, 0.78, 0.94));
      const yesScale = phasePulse(t, 0.55, 0.8);

      const handX = lerp(218, 174, lureP) + lerp(0, 12, feedP);
      const handY = lerp(108, 66, lureP) + lerp(0, 28, feedP);

      return {
        bobo: {
          ...baseBobo,
          x: 138,
          hipDrop: clamp01(dropP),
          headPitch: lerp(-4, -24, lureP) + lerp(0, 14, feedP),
          earPerk: lerp(0.5, 1, lureP),
          tailWag: Math.sin(t * Math.PI * 12) * (yesScale > 0.1 ? 24 : 12),
          happyEyes: t >= 0.56,
        },
        hand: {
          visible: true,
          x: handX,
          y: handY,
          item: 'kibble',
          trail: [
            { x: 218, y: 108 },
            { x: 196, y: 78 },
            { x: 174, y: 66 },
          ],
          dropKibbleProgress: feedP,
        },
        leash: noLeash,
        prop: 'none',
        crateDoorOpen: 0,
        speech:
          yesScale > 0.05
            ? { text: 'Yes!', x: 224, y: 46, tone: 'forest', scale: yesScale }
            : undefined,
      };
    }

    case 'down': {
      const lowerP = easeInOutCubic(phaseWindow(t, 0.2, 0.54));
      const foldP = easeOutCubic(phaseWindow(t, 0.28, 0.58));
      const payP = easeInOutCubic(phaseWindow(t, 0.78, 0.94));
      const yesScale = phasePulse(t, 0.56, 0.8);

      const handX = lerp(196, 210, lowerP);
      const handY = lerp(92, 152, lowerP);

      return {
        bobo: {
          ...baseBobo,
          x: 132,
          hipDrop: 1,
          chestDrop: foldP,
          headPitch: lerp(-8, 18, lowerP),
          earPerk: lerp(0.7, 0.35, foldP),
          tailWag: Math.sin(t * Math.PI * 10) * 14,
          happyEyes: t >= 0.58,
        },
        hand: {
          visible: true,
          x: handX,
          y: handY,
          item: 'kibble',
          trail: [
            { x: 196, y: 92 },
            { x: 198, y: 126 },
            { x: 210, y: 152 },
          ],
          dropKibbleProgress: payP,
        },
        leash: noLeash,
        prop: 'none',
        crateDoorOpen: 0,
        speech:
          yesScale > 0.05
            ? { text: 'Yes!', x: 222, y: 66, tone: 'forest', scale: yesScale }
            : undefined,
      };
    }

    case 'bite-protocol': {
      const nipP = phasePulse(t, 0.02, 0.22);
      const pressureIn = easeInOutCubic(phaseWindow(t, 0.18, 0.32));
      const relaxOut = easeInOutCubic(phaseWindow(t, 0.4, 0.54));
      const calmCountP = phaseWindow(t, 0.56, 0.78);
      const toyOfferP = easeOutBack(phaseWindow(t, 0.78, 0.94));

      const tensionAmount = clamp01(pressureIn - relaxOut);
      const noScale = phasePulse(t, 0.08, 0.28);
      const yesScale = phasePulse(t, 0.78, 0.96);

      const boboX = lerp(154, 118, pressureIn) + lerp(0, 6, toyOfferP);
      const boboHipDrop = easeOutCubic(phaseWindow(t, 0.44, 0.6));
      const handX = lerp(246, 266, tensionAmount) - lerp(0, 48, toyOfferP);
      const handY = lerp(108, 92, tensionAmount) + lerp(0, 26, toyOfferP);

      let badgeWarning: SceneFrame['badgeWarning'];
      if (t >= 0.18 && t < 0.42) {
        badgeWarning = {
          text: 'Leash space only — hands off',
          tone: 'terracotta',
        };
      } else if (t >= 0.42 && t < 0.56) {
        badgeWarning = {
          text: 'Instant slack on relax!',
          tone: 'forest',
        };
      } else if (t >= 0.78) {
        badgeWarning = {
          text: 'Active toy reward (not food)',
          tone: 'ochre',
        };
      }

      return {
        bobo: {
          ...baseBobo,
          x: boboX,
          hipDrop: boboHipDrop,
          headPitch: nipP * -16 + lerp(0, -10, toyOfferP),
          earPerk: t < 0.42 ? 0.9 : 0.55,
          mouthOpen: clamp01(nipP * 0.95 + toyOfferP * 0.45),
          lungeShift: nipP * 14,
          tailWag:
            t < 0.42
              ? Math.sin(t * Math.PI * 22) * 10
              : Math.sin(t * Math.PI * 12) * 20,
          happyEyes: t >= 0.78,
        },
        hand: {
          visible: true,
          x: handX,
          y: handY,
          item: t >= 0.78 ? 'toy' : 'leash',
        },
        leash: {
          visible: true,
          slack: 1 - tensionAmount,
          tensionAlert: tensionAmount > 0.35,
          handX: t >= 0.78 ? 268 : handX,
          handY: t >= 0.78 ? 104 : handY,
        },
        prop: 'none',
        crateDoorOpen: 0,
        speech:
          noScale > 0.05
            ? { text: 'No', x: 236, y: 50, tone: 'terracotta', scale: noScale }
            : yesScale > 0.05
              ? {
                  text: 'Yes!',
                  x: 222,
                  y: 48,
                  tone: 'forest',
                  scale: yesScale,
                }
              : undefined,
        calmRing:
          calmCountP > 0 && calmCountP < 1
            ? {
                x: 236,
                y: 66,
                progress: calmCountP,
                label: calmCountP < 0.5 ? '1s' : '2s',
              }
            : undefined,
        badgeWarning,
      };
    }

    case 'boring-hands': {
      const approachP = easeInOutCubic(phaseWindow(t, 0.05, 0.3));
      const calmHoldP = phaseWindow(t, 0.3, 0.58);
      const yesScale = phasePulse(t, 0.58, 0.8);
      const rewardP = easeInOutCubic(phaseWindow(t, 0.8, 0.95));

      const handX = lerp(258, 178, approachP) + lerp(0, 14, rewardP);
      const handY = lerp(96, 118, approachP) - lerp(0, 10, rewardP);

      return {
        bobo: {
          ...baseBobo,
          x: 132,
          hipDrop: 1,
          headPitch: lerp(-6, 4, approachP),
          earPerk: 0.35,
          tailWag: Math.sin(t * Math.PI * 8) * 10,
          happyEyes: t >= 0.58,
        },
        hand: {
          visible: true,
          x: handX,
          y: handY,
          item: t >= 0.76 ? 'kibble' : 'open-calm',
          dropKibbleProgress: rewardP,
        },
        leash: noLeash,
        prop: 'none',
        crateDoorOpen: 0,
        speech:
          yesScale > 0.05
            ? { text: 'Yes!', x: 232, y: 50, tone: 'forest', scale: yesScale }
            : undefined,
        calmRing:
          calmHoldP > 0 && calmHoldP < 1
            ? {
                x: 250,
                y: 66,
                progress: calmHoldP,
                label: calmHoldP < 0.5 ? '1s' : '2s',
              }
            : undefined,
        badgeWarning: {
          text: t >= 0.82 ? 'Strict 5:00 cap — end calmly!' : 'Slow, low & boring hands',
          tone: t >= 0.82 ? 'terracotta' : 'forest',
        },
      };
    }

    case 'place': {
      const walkToCotP = easeInOutCubic(phaseWindow(t, 0.04, 0.34));
      const settleOnCotP = easeOutBack(phaseWindow(t, 0.36, 0.54));
      const breakWalkP = easeInOutCubic(phaseWindow(t, 0.8, 0.98));
      const yesScale = phasePulse(t, 0.36, 0.58);
      const breakScale = phasePulse(t, 0.74, 0.94);

      const onCot = walkToCotP > 0.55 && breakWalkP < 0.45;
      const boboX = lerp(74, 174, walkToCotP) + lerp(0, 86, breakWalkP);
      const boboY = onCot ? BASE_GROUND_Y - 14 : BASE_GROUND_Y;
      const walking =
        (t > 0.04 && t < 0.34) || (t > 0.8 && t < 0.98);

      return {
        bobo: {
          ...baseBobo,
          x: boboX,
          y: boboY,
          hipDrop: clamp01(settleOnCotP - breakWalkP * 2),
          headPitch: breakWalkP > 0.1 ? -8 : 0,
          earPerk: walking ? 0.9 : 0.5,
          walkPhase: t * Math.PI * 18,
          walkAmp: walking ? 1 : 0,
          tailWag: Math.sin(t * Math.PI * 14) * 18,
          happyEyes: onCot && t > 0.4,
        },
        hand: {
          visible: true,
          x: t < 0.72 ? lerp(130, 198, walkToCotP) : 272,
          y: t < 0.72 ? 84 : 112,
          item: 'kibble',
        },
        leash: noLeash,
        prop: 'cot',
        crateDoorOpen: 0,
        pawChecks: onCot ? 4 : walkToCotP > 0.25 ? 2 : 0,
        speech:
          yesScale > 0.05
            ? { text: 'Yes!', x: 174, y: 42, tone: 'forest', scale: yesScale }
            : breakScale > 0.05
              ? {
                  text: 'Break!',
                  x: 244,
                  y: 48,
                  tone: 'ochre',
                  scale: breakScale,
                }
              : undefined,
      };
    }

    case 'come': {
      const turnAndRunP = easeInOutCubic(phaseWindow(t, 0.22, 0.66));
      const sitArriveP = easeOutBack(phaseWindow(t, 0.66, 0.84));
      const comeScale = phasePulse(t, 0.05, 0.26);
      const yesScale = phasePulse(t, 0.32, 0.56);
      const running = t > 0.22 && t < 0.66;

      return {
        bobo: {
          ...baseBobo,
          x: lerp(70, 210, turnAndRunP),
          hipDrop: clamp01(sitArriveP),
          headPitch: running ? -10 : -14,
          earPerk: 1,
          walkPhase: t * Math.PI * 22,
          walkAmp: running ? 1 : 0,
          tailWag: Math.sin(t * Math.PI * 18) * 24,
          happyEyes: t > 0.34,
        },
        hand: {
          visible: true,
          x: lerp(266, 250, sitArriveP),
          y: lerp(96, 118, sitArriveP),
          item: 'kibble',
          dropKibbleProgress: phaseWindow(t, 0.84, 0.97),
        },
        leash: {
          visible: true,
          slack: 1,
          tensionAlert: false,
          handX: 282,
          handY: 102,
        },
        prop: 'none',
        crateDoorOpen: 0,
        trainerX: 288,
        speech:
          comeScale > 0.05
            ? {
                text: 'Come!',
                x: 250,
                y: 48,
                tone: 'ochre',
                scale: comeScale,
              }
            : yesScale > 0.05
              ? {
                  text: 'Yes!',
                  x: 170,
                  y: 48,
                  tone: 'forest',
                  scale: yesScale,
                }
              : undefined,
      };
    }

    case 'crate': {
      const enterP = easeInOutCubic(phaseWindow(t, 0.05, 0.32));
      const sitInsideP = easeOutCubic(phaseWindow(t, 0.32, 0.48));
      const doorSwingP = easeInOutCubic(phaseWindow(t, 0.56, 0.74));
      const exitP = easeInOutCubic(phaseWindow(t, 0.84, 0.99));
      const yesScale = phasePulse(t, 0.32, 0.52);
      const breakScale = phasePulse(t, 0.8, 0.96);

      const entering = t > 0.05 && t < 0.32;
      const exiting = t > 0.84;
      const boboX =
        t < 0.84 ? lerp(255, 104, enterP) : lerp(104, 224, exitP);

      return {
        bobo: {
          ...baseBobo,
          x: boboX,
          y: BASE_GROUND_Y,
          facing: t < 0.36 ? -1 : 1,
          hipDrop: clamp01(sitInsideP - exitP * 2),
          headPitch: t >= 0.56 && t < 0.84 ? -8 : 0,
          earPerk: 0.7,
          walkPhase: t * Math.PI * 18,
          walkAmp: entering || exiting ? 1 : 0,
          tailWag: Math.sin(t * Math.PI * 12) * 16,
          happyEyes: t >= 0.36,
        },
        hand: {
          visible: true,
          x: t < 0.5 ? 168 : 226,
          y: t < 0.5 ? 116 : 96,
          item: t < 0.5 ? 'kibble' : 'open-calm',
        },
        leash: noLeash,
        prop: 'crate',
        crateDoorOpen: t < 0.42 ? 1 : lerp(0.12, 1, doorSwingP),
        speech:
          yesScale > 0.05
            ? { text: 'Yes!', x: 122, y: 42, tone: 'forest', scale: yesScale }
            : breakScale > 0.05
              ? {
                  text: 'Break!',
                  x: 224,
                  y: 44,
                  tone: 'ochre',
                  scale: breakScale,
                }
              : undefined,
        badgeWarning:
          t >= 0.56 && t < 0.82
            ? { text: 'Door open — stays calm until "Break"', tone: 'forest' }
            : undefined,
      };
    }

    case 'yes': {
      const sitP = easeOutBack(phaseWindow(t, 0.05, 0.3));
      const yesScale = phasePulse(t, 0.3, 0.62);
      const rewardP = easeInOutCubic(phaseWindow(t, 0.64, 0.92));

      return {
        bobo: {
          ...baseBobo,
          x: 138,
          hipDrop: clamp01(sitP),
          headPitch: -14,
          earPerk: 0.95,
          tailWag: Math.sin(t * Math.PI * 16) * 22,
          happyEyes: t > 0.3,
        },
        hand: {
          visible: true,
          x: lerp(256, 192, rewardP),
          y: lerp(96, 108, rewardP),
          item: 'kibble',
          dropKibbleProgress: rewardP,
        },
        leash: noLeash,
        prop: 'none',
        crateDoorOpen: 0,
        speech:
          yesScale > 0.05
            ? { text: 'Yes!', x: 204, y: 50, tone: 'forest', scale: yesScale }
            : undefined,
        badgeWarning: {
          text:
            t < 0.62
              ? 'Mark within 0.5s — before reaching for food'
              : 'Half-beat pause → every "Yes" pays!',
          tone: 'forest',
        },
      };
    }

    case 'no': {
      const jumpP = phasePulse(t, 0.04, 0.32);
      const tensionIn = easeInOutCubic(phaseWindow(t, 0.28, 0.44));
      const slackOut = easeInOutCubic(phaseWindow(t, 0.62, 0.78));
      const tension = clamp01(tensionIn - slackOut);
      const noScale = phasePulse(t, 0.24, 0.52);

      return {
        bobo: {
          ...baseBobo,
          x: lerp(156, 126, tensionIn),
          hipDrop: easeOutCubic(phaseWindow(t, 0.65, 0.85)),
          headPitch: jumpP * -18,
          earPerk: 0.8,
          mouthOpen: jumpP * 0.75,
          lungeShift: jumpP * 12,
          tailWag: Math.sin(t * Math.PI * 12) * 12,
          happyEyes: t >= 0.72,
        },
        hand: {
          visible: true,
          x: lerp(246, 266, tension),
          y: lerp(104, 92, tension),
          item: 'leash',
        },
        leash: {
          visible: true,
          slack: 1 - tension,
          tensionAlert: tension > 0.35,
          handX: lerp(246, 266, tension),
          handY: lerp(104, 92, tension),
        },
        prop: 'none',
        crateDoorOpen: 0,
        speech:
          noScale > 0.05
            ? { text: 'No', x: 230, y: 50, tone: 'terracotta', scale: noScale }
            : undefined,
        badgeWarning:
          t >= 0.64
            ? { text: 'Instant slack the second BoBo relaxes', tone: 'forest' }
            : { text: 'Calm, flat tone — zero anger', tone: 'terracotta' },
      };
    }

    case 'break': {
      const breakScale = phasePulse(t, 0.42, 0.68);
      const hopOffP = easeInOutCubic(phaseWindow(t, 0.62, 0.94));
      const hopping = t > 0.62 && t < 0.94;

      return {
        bobo: {
          ...baseBobo,
          x: lerp(136, 244, hopOffP),
          y: hopOffP < 0.3 ? BASE_GROUND_Y - 14 : BASE_GROUND_Y,
          hipDrop: clamp01(1 - hopOffP * 2.5),
          headPitch: hopping ? -10 : -6,
          earPerk: hopping ? 1 : 0.6,
          walkPhase: t * Math.PI * 20,
          walkAmp: hopping ? 1 : 0,
          tailWag: Math.sin(t * Math.PI * 16) * 22,
          happyEyes: t > 0.44,
        },
        hand: {
          visible: true,
          x: 266,
          y: lerp(96, 114, hopOffP),
          item: 'kibble',
        },
        leash: noLeash,
        prop: 'cot',
        crateDoorOpen: 0,
        speech:
          breakScale > 0.05
            ? {
                text: 'Break!',
                x: 214,
                y: 48,
                tone: 'ochre',
                scale: breakScale,
              }
            : undefined,
      };
    }
  }
}
