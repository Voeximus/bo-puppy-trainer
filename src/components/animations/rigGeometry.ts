/**
 * Pure 2D Anatomical & IK Geometry Solver for BoBo + Trainer + Props.
 * Shared 1:1 between `PuppyRig.tsx` (SVG renderer) and the 1,000-Round
 * Spacetime Animation Optimizer (`scripts/run_1000_round_animation_loop.mjs`).
 */

import { clamp01, easeInOutCubic, lerp } from './easing.ts';
import {
  computeQuadrupedPawCycle,
  computeVolumePreservingScale,
  solveTwoBoneIK25D,
  type TwoBoneIKSolution,
  type Vec2,
} from './ikAndPhysics.ts';
import type { SceneFrame } from './lessons.ts';

export interface BoundingBox {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

export interface ComputedRigGeometry {
  facing: number; // Continuous 2.5D yaw in [-1..+1] (+1 right, 0 front-turn, -1 left)
  facingSign: 1 | -1;
  groundY: number;
  scaleX: number;
  scaleY: number;

  // Spine & torso anchors
  hip: Vec2;
  chest: Vec2;
  neckBase: Vec2;
  collar: Vec2;
  collarTag: Vec2;
  torsoTopCtrl1: Vec2;
  torsoTopCtrl2: Vec2;
  torsoBotCtrl1: Vec2;
  torsoBotCtrl2: Vec2;
  hipRadius: number;
  chestRadius: number;

  // Head & facial features (world space)
  headCenter: Vec2;
  headAngleDeg: number;
  noseTip: Vec2;
  eyeCenter: Vec2;
  pupilOffset: Vec2;
  earPivot: Vec2;
  earAngleDeg: number;

  // 2-segment curved tail
  tailRoot: Vec2;
  tailMid: Vec2;
  tailTip: Vec2;

  // 4 Analytical 2-Bone IK Quadruped Limbs
  nearHindIK: TwoBoneIKSolution;
  farHindIK: TwoBoneIKSolution;
  nearFrontIK: TwoBoneIKSolution;
  farFrontIK: TwoBoneIKSolution;

  // Bounding boxes for overlap/containment checks
  boboBounds: BoundingBox;
  handBounds?: BoundingBox;
  sleeveBounds?: BoundingBox;
  speechBounds?: BoundingBox;
  badgeBounds?: BoundingBox;
}

const HIND_L1 = 18.5;
const HIND_L2 = 17.5;
const FRONT_L1 = 17.5;
const FRONT_L2 = 17.5;
const PAW_PAD_RADIUS_Y = 3.2;

export function boxesOverlapArea(a: BoundingBox, b: BoundingBox): number {
  const ox = Math.max(0, Math.min(a.maxX, b.maxX) - Math.max(a.minX, b.minX));
  const oy = Math.max(0, Math.min(a.maxY, b.maxY) - Math.max(a.minY, b.minY));
  return ox * oy;
}

export function computeRigGeometry(frame: SceneFrame): ComputedRigGeometry {
  const { bobo, hand, speech, badgeWarning } = frame;
  const f = bobo.facing;
  const fSign: 1 | -1 = f >= 0 ? 1 : -1;
  const groundY = bobo.y;
  const pawCenterY = groundY - PAW_PAD_RADIUS_Y;

  const { scaleX, scaleY } = computeVolumePreservingScale(bobo.squash);

  // Spine anchors shaped by hipDrop (Sit), chestDrop (Down), squash/stretch, and breathing
  // Standing stands proud & athletic (-35.5 / -38.0); Sit settles rump (-15.5); Down lowers chest into flat sphinx (-18.5)
  const hipBaseY = groundY - 35.5 + bobo.hipDrop * 20.0;
  const chestBaseY =
    groundY -
    38.0 +
    bobo.chestDrop * 19.5 +
    bobo.hipDrop * (1 - bobo.chestDrop) * 4.0 -
    bobo.breath * 0.8;

  const hip: Vec2 = {
    x: bobo.x - (17 * scaleX - bobo.hipDrop * 3) * f,
    y: groundY - (groundY - hipBaseY) * scaleY,
  };

  const chest: Vec2 = {
    x: bobo.x + (16 * scaleX + bobo.lungeShift) * f,
    y: groundY - (groundY - chestBaseY) * scaleY,
  };

  const hipRadius = 13.5 * scaleY;
  const chestRadius = (15.2 + bobo.breath * 0.65) * scaleY;

  // Organic shaped dorsal (withers + slight lumbar dip) & ventral (deep brisket + tummy tuck) Beziers
  const spineMidX = (hip.x + chest.x) / 2;
  const spineMidY = (hip.y + chest.y) / 2;

  const torsoTopCtrl1: Vec2 = {
    x: lerp(hip.x, spineMidX, 0.55),
    y: hip.y - hipRadius * 0.96 + 1.2,
  };
  const torsoTopCtrl2: Vec2 = {
    x: lerp(spineMidX, chest.x, 0.55),
    y: chest.y - chestRadius * 1.04,
  };
  const torsoBotCtrl1: Vec2 = {
    x: lerp(chest.x, spineMidX, 0.45),
    y: chest.y + chestRadius * 1.05 + bobo.breath * 0.8,
  };
  const torsoBotCtrl2: Vec2 = {
    x: lerp(spineMidX, hip.x, 0.45),
    y: hip.y + hipRadius * 0.72, // natural puppy tummy tuck!
  };

  const neckBase: Vec2 = {
    x: chest.x + 8 * f,
    y: chest.y - 9 + bobo.chestDrop * 3.5,
  };

  const collar: Vec2 = {
    x: chest.x + 10.5 * f,
    y: chest.y - 7.5 + bobo.chestDrop * 3.5,
  };

  const tagRad = ((bobo.tagSwingDeg * f) * Math.PI) / 180;
  const collarTag: Vec2 = {
    x: collar.x + 5 * f + Math.sin(tagRad) * 6,
    y: collar.y + 6.5 + Math.cos(tagRad) * 4.5,
  };

  const headCenter: Vec2 = {
    x: chest.x + (18.5 - bobo.hipDrop * 1.5) * f,
    y: chest.y - 21.5 + bobo.chestDrop * 7.5,
  };
  const headAngleDeg = bobo.headPitch * f;
  const headRad = (headAngleDeg * Math.PI) / 180;
  const cosH = Math.cos(headRad);
  const sinH = Math.sin(headRad);

  const rotateAroundHead = (lx: number, ly: number): Vec2 => ({
    x: headCenter.x + lx * cosH - ly * sinH,
    y: headCenter.y + lx * sinH + ly * cosH,
  });

  const noseTip = rotateAroundHead(22.5 * f, 1.5);
  const eyeCenter = rotateAroundHead(8.2 * f, -3.6);
  const earPivot = rotateAroundHead(-6.5 * f, -7.5);

  // Active pupil gaze tracking toward kibble / toy / trainer
  let pupilOffset: Vec2 = { x: 0.6 * f, y: -0.2 };
  if (bobo.gazeTarget) {
    const gdx = bobo.gazeTarget.x - eyeCenter.x;
    const gdy = bobo.gazeTarget.y - eyeCenter.y;
    const gLen = Math.hypot(gdx, gdy) || 1;
    pupilOffset = {
      x: (gdx / gLen) * 1.35,
      y: (gdy / gLen) * 1.15,
    };
  }

  const earAngleDeg = (bobo.earSpringDeg + (-10 + bobo.earPerk * 16)) * f;

  // 2-segment curved wagging tail with secondary whip lag
  const tailRoot: Vec2 = {
    x: hip.x - 10.5 * f,
    y: hip.y - 4.5,
  };
  const baseTailAngle = ((-115 + bobo.tailWag) * Math.PI) / 180;
  const tipTailAngle =
    ((-128 + bobo.tailWag * 0.65 + bobo.tailTipLagDeg * 0.55) * Math.PI) / 180;

  const tailMid: Vec2 = {
    x: tailRoot.x + Math.cos(baseTailAngle) * 14 * f,
    y: tailRoot.y + Math.sin(baseTailAngle) * 14,
  };
  const tailTip: Vec2 = {
    x: tailMid.x + Math.cos(tipTailAngle) * 13 * f,
    y: tailMid.y + Math.sin(tipTailAngle) * 13,
  };

  // === 4 ANALYTICAL 2-BONE IK LIMBS ===
  // Diagonal trot phase offsets: NearFront (0.0), FarHind (0.08), FarFront (0.5), NearHind (0.58)
  const hindStandAnchorNear = hip.x - 2 * f + bobo.hipDrop * 15.5 * f;
  const hindStandAnchorFar = hip.x - 7 * f + bobo.hipDrop * 11.5 * f;

  // In Down (chestDrop -> 1), extend front paws cleanly forward into true canine sphinx posture!
  const frontStandAnchorNear =
    chest.x + 3.5 * f + bobo.chestDrop * 22.5 * f;
  const frontStandAnchorFar =
    chest.x - 2.5 * f + bobo.chestDrop * 18.5 * f;

  const nearHindTarget = computeQuadrupedPawCycle(
    hindStandAnchorNear,
    pawCenterY,
    bobo.walkCycle01 + 0.56,
    bobo.strideHalfLen,
    bobo.stepLiftHeight,
    bobo.walkAmp,
    f
  );
  const farHindTarget = computeQuadrupedPawCycle(
    hindStandAnchorFar,
    pawCenterY,
    bobo.walkCycle01 + 0.06,
    bobo.strideHalfLen,
    bobo.stepLiftHeight,
    bobo.walkAmp,
    f
  );
  const nearFrontTarget = computeQuadrupedPawCycle(
    frontStandAnchorNear,
    pawCenterY,
    bobo.walkCycle01,
    bobo.strideHalfLen,
    bobo.stepLiftHeight,
    bobo.walkAmp,
    f
  );
  const farFrontTarget = computeQuadrupedPawCycle(
    frontStandAnchorFar,
    pawCenterY,
    bobo.walkCycle01 + 0.5,
    bobo.strideHalfLen,
    bobo.stepLiftHeight,
    bobo.walkAmp,
    f
  );

  // True mammalian quadruped joint anatomy + continuous 2.5D yaw foreshortening (zero 1-frame snap!):
  // - Hind limb (Femur -> Stifle/Knee -> Tibia/Paw): stifle ALWAYS bends forward (-f) both standing and sitting,
  //   so sitting folds the knee naturally upward toward the belly with zero sign flip and zero floor penetration!
  // - Front limb (Humerus -> Elbow -> Forearm/Paw): elbow bends backward (+f), resting flat in sphinx Down!
  const hindBendScale = -f;
  const frontBendScale = f;
  const maxJointY = groundY - 4.8;

  const nearHindIK = solveTwoBoneIK25D(
    { x: hip.x + 1 * f, y: hip.y + 3 },
    nearHindTarget,
    HIND_L1,
    HIND_L2,
    hindBendScale,
    maxJointY
  );
  const farHindIK = solveTwoBoneIK25D(
    { x: hip.x - 3 * f, y: hip.y + 3 },
    farHindTarget,
    HIND_L1,
    HIND_L2,
    hindBendScale,
    maxJointY
  );
  const nearFrontIK = solveTwoBoneIK25D(
    { x: chest.x + 2 * f, y: chest.y + 4 },
    nearFrontTarget,
    FRONT_L1,
    FRONT_L2,
    frontBendScale,
    maxJointY
  );
  const farFrontIK = solveTwoBoneIK25D(
    { x: chest.x - 2.5 * f, y: chest.y + 4 },
    farFrontTarget,
    FRONT_L1,
    FRONT_L2,
    frontBendScale,
    maxJointY
  );

  const allX = [
    hip.x - hipRadius,
    hip.x + hipRadius,
    chest.x - chestRadius,
    chest.x + chestRadius,
    headCenter.x - 19,
    headCenter.x + 19,
    noseTip.x,
    tailTip.x,
    nearFrontIK.end.x,
    nearHindIK.end.x,
  ];
  const allY = [
    headCenter.y - 20,
    tailTip.y,
    groundY,
    nearFrontIK.end.y + PAW_PAD_RADIUS_Y,
  ];

  const boboBounds: BoundingBox = {
    minX: Math.min(...allX),
    maxX: Math.max(...allX),
    minY: Math.min(...allY),
    maxY: Math.max(...allY),
  };

  const handBounds: BoundingBox | undefined = hand.visible
    ? {
        minX: hand.x - (hand.item === 'toy' ? 38 : 16),
        maxX: hand.x + 24,
        minY: hand.y - 12,
        maxY: hand.y + 12,
      }
    : undefined;

  const speechBounds: BoundingBox | undefined =
    speech && speech.scale > 0.05
      ? {
          minX: speech.x - 36,
          maxX: speech.x + 36,
          minY: speech.y - 17,
          maxY: speech.y + 23,
        }
      : undefined;

  const armOriginY = Math.min(168, Math.max(82, hand.y + 20));
  const sleeveBounds: BoundingBox | undefined = hand.visible
    ? {
        minX: hand.x + 8,
        maxX: 342,
        minY: Math.min(hand.y, armOriginY) - 13,
        maxY: Math.max(hand.y, armOriginY) + 13,
      }
    : undefined;
  const badgeBounds: BoundingBox | undefined = badgeWarning
    ? {
        minX: 8,
        maxX: 214,
        minY: 8,
        maxY: 34,
      }
    : undefined;

  return {
    facing: f,
    facingSign: fSign,
    groundY,
    scaleX,
    scaleY,
    hip,
    chest,
    neckBase,
    collar,
    collarTag,
    torsoTopCtrl1,
    torsoTopCtrl2,
    torsoBotCtrl1,
    torsoBotCtrl2,
    hipRadius,
    chestRadius,
    headCenter,
    headAngleDeg,
    noseTip,
    eyeCenter,
    pupilOffset,
    earPivot,
    earAngleDeg,
    tailRoot,
    tailMid,
    tailTip,
    nearHindIK,
    farHindIK,
    nearFrontIK,
    farFrontIK,
    boboBounds,
    handBounds,
    sleeveBounds,
    speechBounds,
    badgeBounds,
  };
}
