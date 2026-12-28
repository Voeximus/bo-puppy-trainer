import React, { useMemo } from 'react';
import Svg, {
  Circle,
  Defs,
  Ellipse,
  G,
  Line,
  LinearGradient,
  Path,
  Polygon,
  Rect,
  Stop,
  Text as SvgText,
} from 'react-native-svg';

import type { ThemePalette } from '@/src/theme/tokens';
import { lerp } from './easing';
import type { TwoBoneIKSolution } from './ikAndPhysics';
import type { SceneFrame } from './lessons';
import { computeRigGeometry } from './rigGeometry';

interface PuppyRigProps {
  frame: SceneFrame;
  palette: ThemePalette;
  isDark: boolean;
}

const VIEW_W = 340;
const VIEW_H = 205;

function renderIKLimb(
  key: string,
  ik: TwoBoneIKSolution,
  upperColor: string,
  lowerColor: string,
  pawColor: string,
  toeLineColor: string,
  facing: number,
  groundY: number,
  shadowColor: string,
  isHind: boolean
) {
  const pawAirGap = Math.max(0, groundY - 3.2 - ik.end.y);
  const aoOpacity = Math.max(0.05, 1 - pawAirGap / 14);
  const aoRadiusX = Math.max(3, 6.8 - pawAirGap * 0.25);

  return (
    <G key={key}>
      {/* Individual paw ambient-occlusion contact shadow */}
      <Ellipse
        cx={ik.end.x + 1.5 * facing}
        cy={groundY + 0.5}
        rx={aoRadiusX}
        ry={1.9}
        fill={shadowColor}
        opacity={aoOpacity}
      />

      {/* Sculpted upper thigh / shoulder drumstick */}
      {isHind && (
        <G
          transform={`rotate(${ik.upperAngleDeg} ${ik.root.x} ${ik.root.y})`}
        >
          <Ellipse
            cx={ik.root.x + 8}
            cy={ik.root.y}
            rx={11.5}
            ry={7.6}
            fill={upperColor}
          />
        </G>
      )}

      {/* Upper bone (femur / humerus) */}
      <Line
        x1={ik.root.x}
        y1={ik.root.y}
        x2={ik.joint.x}
        y2={ik.joint.y}
        stroke={upperColor}
        strokeWidth={isHind ? 9.8 : 8.8}
        strokeLinecap="round"
      />

      {/* Lower bone (tibia-hock / forearm) */}
      <Line
        x1={ik.joint.x}
        y1={ik.joint.y}
        x2={ik.end.x}
        y2={ik.end.y}
        stroke={lowerColor}
        strokeWidth={7.6}
        strokeLinecap="round"
      />

      {/* Rounded puppy paw sock + subtle toe division */}
      <Ellipse
        cx={ik.end.x + 2.2 * facing}
        cy={ik.end.y + 0.6}
        rx={5.6}
        ry={3.5}
        fill={pawColor}
      />
      <Line
        x1={ik.end.x + 4.4 * facing}
        y1={ik.end.y + 0.2}
        x2={ik.end.x + 4.4 * facing}
        y2={ik.end.y + 3.1}
        stroke={toeLineColor}
        strokeWidth={0.9}
        strokeLinecap="round"
      />
    </G>
  );
}

export function PuppyRig({ frame, palette, isDark }: PuppyRigProps) {
  const geom = useMemo(() => computeRigGeometry(frame), [frame]);
  const {
    bobo,
    hand,
    leash,
    prop,
    crateDoorOpen,
    speech,
    calmRing,
    pawChecks,
    noHandsIcon,
  } = frame;
  const f = geom.facing;
  const fSign = geom.facingSign;

  // Rich storybook Pixar-inspired golden-caramel palette for BoBo
  const coatLight = '#E2A568';
  const coatMain = '#D59252';
  const coatFar = '#AA6B34';
  const coatEarOuter = '#B57339';
  const coatEarInner = '#8E5323';
  const coatCream = '#F8EAD2';
  const pawToeLine = 'rgba(138, 92, 48, 0.35)';
  const noseInk = '#251D18';
  const tonguePink = '#E57A77';
  const blushPink = 'rgba(208, 94, 82, 0.20)';

  const wallTop = isDark ? '#1B211E' : '#F6F2E9';
  const wallBot = isDark ? '#151A17' : '#EFE9DC';
  const floorBg = isDark ? '#131715' : '#EAE2D2';
  const trimLine = isDark ? 'rgba(242,239,233,0.09)' : 'rgba(38,31,20,0.08)';
  const contactShadow = isDark ? 'rgba(0,0,0,0.52)' : 'rgba(38,31,20,0.16)';

  const skinMain = isDark ? '#E4B896' : '#EEC6A8';
  const skinShade = isDark ? '#CE9E7B' : '#DBA986';
  const skinStroke = isDark ? '#AD7F5E' : '#C28F6D';

  // Shaped organic torso silhouette path (rump -> dorsal withers -> chest -> brisket -> tummy tuck)
  const torsoPath = `
    M ${geom.hip.x} ${geom.hip.y - geom.hipRadius * 0.94}
    C ${geom.torsoTopCtrl1.x} ${geom.torsoTopCtrl1.y},
      ${geom.torsoTopCtrl2.x} ${geom.torsoTopCtrl2.y},
      ${geom.chest.x} ${geom.chest.y - geom.chestRadius * 0.95}
    A ${geom.chestRadius} ${geom.chestRadius} 0 0 ${fSign === 1 ? 1 : 0} ${geom.chest.x} ${geom.chest.y + geom.chestRadius * 0.96}
    C ${geom.torsoBotCtrl1.x} ${geom.torsoBotCtrl1.y},
      ${geom.torsoBotCtrl2.x} ${geom.torsoBotCtrl2.y},
      ${geom.hip.x} ${geom.hip.y + geom.hipRadius * 0.85}
    A ${geom.hipRadius} ${geom.hipRadius * 0.92} 0 0 ${fSign === 1 ? 1 : 0} ${geom.hip.x} ${geom.hip.y - geom.hipRadius * 0.94}
    Z
  `;

  // House leash catenary curve (taut straight terracotta vs soft drooping green U-curve)
  const leashStartX = geom.collar.x + 5 * f;
  const leashStartY = geom.collar.y + 4;
  const leashMidX = (leashStartX + leash.handX) / 2;
  const leashMidY =
    (leashStartY + leash.handY) / 2 +
    leash.slack * 44 +
    (1 - leash.slack) * 1.5;

  const burstBg =
    speech?.tone === 'forest'
      ? palette.accentForest
      : speech?.tone === 'terracotta'
        ? palette.accentTerracotta
        : palette.accentOchre;

  // Natural trainer forearm angled gently from lower-right so upper stage stays open for marker bubbles
  const armOriginX = VIEW_W + 14;
  const armOriginY = Math.min(168, Math.max(82, hand.y + 20));

  return (
    <Svg
      width="100%"
      height="100%"
      viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
      preserveAspectRatio="xMidYMid meet"
    >
      <Defs>
        <LinearGradient id="wallGrad" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0%" stopColor={wallTop} />
          <Stop offset="100%" stopColor={wallBot} />
        </LinearGradient>
        <LinearGradient id="sunBeam" x1="0" y1="0" x2="1" y2="1">
          <Stop
            offset="0%"
            stopColor={isDark ? '#3FA47B' : '#FFFDF7'}
            stopOpacity={isDark ? '0.05' : '0.52'}
          />
          <Stop
            offset="100%"
            stopColor={isDark ? '#3FA47B' : '#FFFDF7'}
            stopOpacity="0"
          />
        </LinearGradient>
        <LinearGradient id="coatGrad" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0%" stopColor={coatLight} />
          <Stop offset="100%" stopColor={coatMain} />
        </LinearGradient>
      </Defs>

      {/* === 2.5D WARM LIVING-ROOM STAGE === */}
      <Rect x={0} y={0} width={VIEW_W} height={154} fill="url(#wallGrad)" />
      <Polygon points="35,0 165,0 245,164 95,164" fill="url(#sunBeam)" />
      <Rect x={0} y={154} width={VIEW_W} height={51} fill={floorBg} />
      {/* Baseboard architectural molding */}
      <Line
        x1={0}
        y1={154}
        x2={VIEW_W}
        y2={154}
        stroke={trimLine}
        strokeWidth={2}
      />
      {/* Woven oval botanical training rug */}
      <Ellipse
        cx={170}
        cy={168}
        rx={144}
        ry={16}
        fill={isDark ? 'rgba(63,164,123,0.08)' : 'rgba(29,91,67,0.065)'}
        stroke={isDark ? 'rgba(63,164,123,0.16)' : 'rgba(29,91,67,0.12)'}
        strokeWidth={1.2}
      />

      {/* === PROP BACK LAYER: CRATE INTERIOR (Rendered BEHIND BoBo!) === */}
      {prop === 'crate' && (
        <G>
          {/* Crate back housing */}
          <Rect
            x={54}
            y={64}
            width={120}
            height={98}
            rx={14}
            fill={isDark ? '#212724' : '#E5DDD0'}
            stroke={isDark ? '#46524B' : '#B7AC97'}
            strokeWidth={2}
          />
          {/* Rear wire mesh */}
          {[78, 102, 126, 150].map((bx) => (
            <Line
              key={`rear-${bx}`}
              x1={bx}
              y1={68}
              x2={bx}
              y2={150}
              stroke={
                isDark ? 'rgba(242,239,233,0.08)' : 'rgba(26,30,27,0.07)'
              }
              strokeWidth={1.3}
            />
          ))}
          <Line
            x1={58}
            y1={108}
            x2={170}
            y2={108}
            stroke={isDark ? 'rgba(242,239,233,0.08)' : 'rgba(26,30,27,0.07)'}
            strokeWidth={1.3}
          />
          {/* Plush sage crate bolster pad */}
          <Rect
            x={62}
            y={149}
            width={104}
            height={11}
            rx={5.5}
            fill={palette.accentForestTint}
            stroke={palette.accentForest}
            strokeWidth={1}
          />
        </G>
      )}

      {/* === PROP: SCULPTED 2.5D RAISED PLACE COT === */}
      {prop === 'cot' && (
        <G>
          {/* Cot shadow */}
          <Ellipse
            cx={171}
            cy={164}
            rx={64}
            ry={5}
            fill={contactShadow}
          />
          {/* Timber legs */}
          <Rect
            x={114}
            y={149}
            width={7}
            height={14}
            rx={3}
            fill={isDark ? '#5C5044' : '#8A7560'}
          />
          <Rect
            x={220}
            y={149}
            width={7}
            height={14}
            rx={3}
            fill={isDark ? '#5C5044' : '#8A7560'}
          />
          {/* Perspective cot sleeping deck */}
          <Path
            d="M 114 140 L 228 140 L 235 149 L 107 149 Z"
            fill={isDark ? '#274236' : '#CDE3D7'}
            stroke={palette.accentForest}
            strokeWidth={1.6}
            strokeLinejoin="round"
          />
          <Rect
            x={107}
            y={147}
            width={128}
            height={5}
            rx={2.5}
            fill={palette.accentForest}
          />
          {/* 4 Illuminated Paw-Contact Indicators */}
          {[0, 1, 2, 3].map((i) => {
            const lit = (pawChecks ?? 0) > i;
            return (
              <G key={`cot-paw-${i}`}>
                {lit && (
                  <Circle
                    cx={147 + i * 16}
                    cy={144.5}
                    r={5.2}
                    fill={palette.accentForest}
                    opacity={0.22}
                  />
                )}
                <Circle
                  cx={147 + i * 16}
                  cy={144.5}
                  r={2.6}
                  fill={lit ? palette.accentForest : palette.bgSubtleTrack}
                />
              </G>
            );
          })}
          <SvgText
            x={171}
            y={180}
            fontSize={9.5}
            fontWeight="700"
            letterSpacing={0.8}
            fill={palette.inkMuted}
            textAnchor="middle"
          >
            RAISED PLACE COT
          </SvgText>
        </G>
      )}

      {/* Subtle Trainer Knee Silhouette Reference (Come Recall) */}
      {typeof frame.trainerX === 'number' && (
        <G opacity={0.42}>
          <Path
            d={`M ${frame.trainerX + 6} 70 Q ${frame.trainerX - 10} 112 ${frame.trainerX - 6} 160`}
            stroke={palette.accentForest}
            strokeWidth={18}
            strokeLinecap="round"
            fill="none"
          />
          <Ellipse
            cx={frame.trainerX - 12}
            cy={161}
            rx={13}
            ry={5.5}
            fill={palette.accentForestInk}
          />
        </G>
      )}

      {/* Tapered Lure Motion Ribbon + Directional Arrowhead */}
      {hand.visible && hand.trail && hand.trail.length >= 3 && (
        <G opacity={0.82}>
          <Path
            d={`M ${hand.trail[0].x} ${hand.trail[0].y} Q ${hand.trail[1].x} ${hand.trail[1].y} ${hand.trail[2].x} ${hand.trail[2].y}`}
            stroke={palette.accentOchre}
            strokeWidth={2.4}
            strokeDasharray="5 4"
            strokeLinecap="round"
            fill="none"
          />
          <Circle
            cx={hand.trail[0].x}
            cy={hand.trail[0].y}
            r={3}
            fill={palette.accentOchre}
            opacity={0.5}
          />
          <Circle
            cx={hand.trail[2].x}
            cy={hand.trail[2].y}
            r={4}
            fill={palette.accentOchre}
          />
        </G>
      )}

      {/* Soft Body Ground Ambient-Occlusion Shadow */}
      <Ellipse
        cx={bobo.x}
        cy={geom.groundY + 1.5}
        rx={(33 + bobo.chestDrop * 8) * geom.scaleX}
        ry={4.6}
        fill={contactShadow}
      />

      {/* Tactile Settle Dust Wisps on Sit / Down / Recall Landing */}
      {bobo.dustPuff && (
        <G opacity={1 - bobo.dustPuff.progress}>
          <Circle
            cx={bobo.dustPuff.x - 10 - bobo.dustPuff.progress * 14}
            cy={bobo.dustPuff.y - 2 - bobo.dustPuff.progress * 5}
            r={3.5 * (1 - bobo.dustPuff.progress * 0.4)}
            fill={palette.accentOchreTint}
          />
          <Circle
            cx={bobo.dustPuff.x + 12 + bobo.dustPuff.progress * 14}
            cy={bobo.dustPuff.y - 2 - bobo.dustPuff.progress * 5}
            r={3.2 * (1 - bobo.dustPuff.progress * 0.4)}
            fill={palette.accentOchreTint}
          />
        </G>
      )}

      {/* === ARTICULATED PIXAR-GRADE BOBO THE PUPPY === */}
      <G>
        {/* 2-Segment Curved Wagging Tail with Secondary Whip Follow-Through & Cream Tip */}
        <Path
          d={`M ${geom.tailRoot.x} ${geom.tailRoot.y} Q ${geom.tailMid.x} ${geom.tailMid.y} ${geom.tailTip.x} ${geom.tailTip.y}`}
          stroke={coatEarOuter}
          strokeWidth={7.8}
          strokeLinecap="round"
          fill="none"
        />
        <Circle cx={geom.tailTip.x} cy={geom.tailTip.y} r={3.8} fill={coatCream} />

        {/* Far-Side 2-Bone IK Limbs (Depth Shaded) */}
        {renderIKLimb(
          'far-hind',
          geom.farHindIK,
          coatFar,
          coatFar,
          '#DFCBB0',
          pawToeLine,
          f,
          geom.groundY,
          contactShadow,
          true
        )}
        {renderIKLimb(
          'far-front',
          geom.farFrontIK,
          coatFar,
          coatFar,
          '#DFCBB0',
          pawToeLine,
          f,
          geom.groundY,
          contactShadow,
          false
        )}

        {/* Organic Shaped Ribcage, Withers & Tummy-Tuck Torso */}
        <Path d={torsoPath} fill="url(#coatGrad)" />

        {/* Soft Cream Brisket & Belly Patch */}
        <Path
          d={`M ${lerp(geom.hip.x, geom.chest.x, 0.24)} ${lerp(geom.hip.y, geom.chest.y, 0.24) + 7}
              Q ${(geom.hip.x + geom.chest.x) / 2} ${(geom.hip.y + geom.chest.y) / 2 + 12 + bobo.breath * 0.7}
                ${geom.chest.x + 5 * f} ${geom.chest.y + 7}`}
          stroke={coatCream}
          strokeWidth={8.5}
          strokeLinecap="round"
          fill="none"
        />

        {/* Fluffy Chest Fur Tuft & Sculpted Neck Bridge */}
        <Line
          x1={geom.chest.x + 2 * f}
          y1={geom.chest.y - 3}
          x2={geom.headCenter.x - 4 * f}
          y2={geom.headCenter.y + 7}
          stroke={coatMain}
          strokeWidth={20}
          strokeLinecap="round"
        />
        <Circle
          cx={geom.chest.x + 11 * f}
          cy={geom.chest.y + 3}
          r={6.5}
          fill={coatCream}
        />

        {/* Near-Side 2-Bone IK Limbs (Rich Caramel + Cream Socks) */}
        {renderIKLimb(
          'near-hind',
          geom.nearHindIK,
          coatMain,
          coatMain,
          coatCream,
          pawToeLine,
          f,
          geom.groundY,
          contactShadow,
          true
        )}
        {renderIKLimb(
          'near-front',
          geom.nearFrontIK,
          coatMain,
          coatMain,
          coatCream,
          pawToeLine,
          f,
          geom.groundY,
          contactShadow,
          false
        )}

        {/* Forest-Green Collar + Physics-Swinging Gold ID Tag */}
        <Line
          x1={geom.collar.x - 8 * f}
          y1={geom.collar.y - 3.5}
          x2={geom.collar.x + 7.5 * f}
          y2={geom.collar.y + 5}
          stroke={palette.accentForest}
          strokeWidth={5.8}
          strokeLinecap="round"
        />
        <Line
          x1={geom.collar.x + 5 * f}
          y1={geom.collar.y + 4.5}
          x2={geom.collarTag.x}
          y2={geom.collarTag.y}
          stroke="#C89648"
          strokeWidth={1.4}
        />
        <Circle
          cx={geom.collarTag.x}
          cy={geom.collarTag.y}
          r={3.5}
          fill="#E8B872"
          stroke="#B98435"
          strokeWidth={0.8}
        />

        {/* === EXPRESSIVE LAYERED PUPPY HEAD === */}
        <G
          transform={`rotate(${geom.headAngleDeg} ${geom.headCenter.x} ${geom.headCenter.y})`}
        >
          {/* Cranium & warm brow crown */}
          <Ellipse
            cx={geom.headCenter.x}
            cy={geom.headCenter.y}
            rx={17.8}
            ry={16.8}
            fill="url(#coatGrad)"
          />

          {/* Lower Jaw & Happy Pink Puppy Tongue */}
          {(bobo.mouthOpen > 0.08 || bobo.tongueOut > 0.08) && (
            <G>
              <Ellipse
                cx={geom.headCenter.x + 13.5 * f}
                cy={geom.headCenter.y + 7.8 + bobo.mouthOpen * 2}
                rx={6.8}
                ry={3.8}
                fill={coatEarOuter}
              />
              {bobo.tongueOut > 0.08 && (
                <Path
                  d={`M ${geom.headCenter.x + 13 * f} ${geom.headCenter.y + 6.5}
                      Q ${geom.headCenter.x + (17 + bobo.tongueOut * 5) * f} ${geom.headCenter.y + 11 + bobo.tongueOut * 4.5}
                        ${geom.headCenter.x + 11 * f} ${geom.headCenter.y + 10 + bobo.tongueOut * 3.5}`}
                  fill={tonguePink}
                />
              )}
              {bobo.mouthOpen > 0.25 && bobo.tongueOut <= 0.08 && (
                <Ellipse
                  cx={geom.headCenter.x + 15 * f}
                  cy={geom.headCenter.y + 8}
                  rx={4.2}
                  ry={2.6}
                  fill={palette.accentTerracotta}
                />
              )}
            </G>
          )}

          {/* Sculpted Cream Snout & Smiling Cheek Puff */}
          <Path
            d={`M ${geom.headCenter.x + 5 * f} ${geom.headCenter.y - 2.5}
                Q ${geom.headCenter.x + 22.5 * f} ${geom.headCenter.y - 2.5}
                  ${geom.headCenter.x + 22 * f} ${geom.headCenter.y + 4.5}
                Q ${geom.headCenter.x + 20 * f} ${geom.headCenter.y + 10.2}
                  ${geom.headCenter.x + 7 * f} ${geom.headCenter.y + 9.2}
                Q ${geom.headCenter.x + 2 * f} ${geom.headCenter.y + 5.5}
                  ${geom.headCenter.x + 5 * f} ${geom.headCenter.y - 2.5} Z`}
            fill={coatCream}
          />

          {/* Subtle Smiling Mouth Corner */}
          <Path
            d={`M ${geom.headCenter.x + 10.5 * f} ${geom.headCenter.y + 6.2}
                Q ${geom.headCenter.x + 15 * f} ${geom.headCenter.y + 8.4}
                  ${geom.headCenter.x + 18.5 * f} ${geom.headCenter.y + 5.8}`}
            stroke={coatEarInner}
            strokeWidth={1.3}
            strokeLinecap="round"
            fill="none"
          />

          {/* Glossy Dark Nose + Specular Catchlight */}
          <Ellipse
            cx={geom.headCenter.x + 21.5 * f}
            cy={geom.headCenter.y + 1.2}
            rx={3.9}
            ry={2.9}
            fill={noseInk}
          />
          <Ellipse
            cx={geom.headCenter.x + 22.2 * f}
            cy={geom.headCenter.y + 0.3}
            rx={1.4}
            ry={0.8}
            fill="#FFFDF9"
            opacity={0.75}
          />

          {/* Warm Joyful Cheek Blush on Payoff */}
          {bobo.happyEyes && (
            <Ellipse
              cx={geom.headCenter.x + 9.5 * f}
              cy={geom.headCenter.y + 3.4}
              rx={4.2}
              ry={2.4}
              fill={blushPink}
            />
          )}

          {/* Expressive Eyebrow Arc */}
          <Path
            d={`M ${geom.headCenter.x + 3.8 * f} ${geom.headCenter.y - 7.8 - bobo.browLift * 1.4}
                Q ${geom.headCenter.x + 8.2 * f} ${geom.headCenter.y - 10.2 - bobo.browLift * 1.8}
                  ${geom.headCenter.x + 12.2 * f} ${geom.headCenter.y - 7.6 - bobo.browLift * 0.6}`}
            stroke={coatEarInner}
            strokeWidth={1.6}
            strokeLinecap="round"
            fill="none"
          />

          {/* Gaze-Tracking Eye + Dual Pixar Catchlights + Natural Periodic Blink */}
          {bobo.happyEyes ? (
            <Path
              d={`M ${geom.headCenter.x + 4.4 * f} ${geom.headCenter.y - 2.6}
                  Q ${geom.headCenter.x + 8.4 * f} ${geom.headCenter.y - 7.4}
                    ${geom.headCenter.x + 12.2 * f} ${geom.headCenter.y - 2.6}`}
              stroke={noseInk}
              strokeWidth={2.3}
              strokeLinecap="round"
              fill="none"
            />
          ) : bobo.blink > 0.72 ? (
            <Line
              x1={geom.headCenter.x + 4.8 * f}
              y1={geom.headCenter.y - 3.4}
              x2={geom.headCenter.x + 11.6 * f}
              y2={geom.headCenter.y - 3.4}
              stroke={noseInk}
              strokeWidth={2}
              strokeLinecap="round"
            />
          ) : (
            <G>
              {/* Sclera rim */}
              <Circle
                cx={geom.headCenter.x + 8.2 * f}
                cy={geom.headCenter.y - 3.6}
                r={3.7}
                fill="#FFFDF9"
              />
              {/* Gaze-tracking iris/pupil */}
              <Circle
                cx={geom.headCenter.x + 8.2 * f + geom.pupilOffset.x}
                cy={geom.headCenter.y - 3.6 + geom.pupilOffset.y}
                r={3.1}
                fill={noseInk}
              />
              {/* Dual Pixar specular catchlights */}
              <Circle
                cx={geom.headCenter.x + 9.2 * f + geom.pupilOffset.x * 0.5}
                cy={geom.headCenter.y - 4.7 + geom.pupilOffset.y * 0.5}
                r={1.15}
                fill="#FFFFFF"
              />
              <Circle
                cx={geom.headCenter.x + 7.1 * f + geom.pupilOffset.x * 0.5}
                cy={geom.headCenter.y - 2.5 + geom.pupilOffset.y * 0.5}
                r={0.55}
                fill="#FFFFFF"
                opacity={0.8}
              />
            </G>
          )}
        </G>

        {/* 2-Layer Floppy Puppy Ear Driven by 2nd-Order Damped Spring Follow-Through */}
        <G
          transform={`rotate(${geom.earAngleDeg} ${geom.earPivot.x} ${geom.earPivot.y})`}
        >
          <Path
            d={`M ${geom.earPivot.x - 3 * f} ${geom.earPivot.y - 1}
                Q ${geom.earPivot.x - 13 * f} ${geom.earPivot.y + 8}
                  ${geom.earPivot.x - 9 * f} ${geom.earPivot.y + 21}
                Q ${geom.earPivot.x - 2 * f} ${geom.earPivot.y + 25}
                  ${geom.earPivot.x + 3.5 * f} ${geom.earPivot.y + 18}
                Q ${geom.earPivot.x + 5 * f} ${geom.earPivot.y + 7}
                  ${geom.earPivot.x - 3 * f} ${geom.earPivot.y - 1} Z`}
            fill={coatEarOuter}
          />
          <Path
            d={`M ${geom.earPivot.x - 3 * f} ${geom.earPivot.y + 3}
                Q ${geom.earPivot.x - 8 * f} ${geom.earPivot.y + 11}
                  ${geom.earPivot.x - 5.5 * f} ${geom.earPivot.y + 18}`}
            stroke={coatEarInner}
            strokeWidth={2.2}
            strokeLinecap="round"
            fill="none"
            opacity={0.55}
          />
        </G>
      </G>

      {/* === PROP FOREGROUND LAYER: CRATE FRONT WIRE ARCH & 3D SWINGING DOOR (In FRONT of BoBo!) === */}
      {prop === 'crate' && (
        <G>
          {/* Front frame arch */}
          <Rect
            x={54}
            y={64}
            width={120}
            height={98}
            rx={14}
            fill="none"
            stroke={isDark ? '#65756B' : '#968973'}
            strokeWidth={2.6}
          />
          {/* Hinged Threshold Door at x=174 (3D foreshortened swing) */}
          <G>
            <Path
              d={`M 174 68
                  L ${174 + crateDoorOpen * 34} ${68 + crateDoorOpen * 5}
                  L ${174 + crateDoorOpen * 34} ${160 - crateDoorOpen * 4}
                  L 174 160 Z`}
              fill={
                isDark
                  ? 'rgba(63, 164, 123, 0.08)'
                  : 'rgba(29, 91, 67, 0.06)'
              }
              stroke={palette.accentForest}
              strokeWidth={2.6}
              strokeLinejoin="round"
            />
            {/* Horizontal door grid bars */}
            {[94, 126].map((hy) => (
              <Line
                key={`door-bar-${hy}`}
                x1={174}
                y1={hy}
                x2={174 + crateDoorOpen * 34}
                y2={hy}
                stroke={palette.accentForest}
                strokeWidth={1.6}
                opacity={0.75}
              />
            ))}
          </G>
          <SvgText
            x={114}
            y={180}
            fontSize={9.5}
            fontWeight="700"
            letterSpacing={0.8}
            fill={palette.inkMuted}
            textAnchor="middle"
          >
            OPEN-DOOR THRESHOLD
          </SvgText>
        </G>
      )}

      {/* === HOUSE LEASH + 1 FT STEADY SPACE GAUGE === */}
      {leash.visible && (
        <G>
          <Path
            d={`M ${leashStartX} ${leashStartY} Q ${leashMidX} ${leashMidY} ${leash.handX} ${leash.handY}`}
            stroke={
              leash.tensionAlert
                ? palette.accentTerracotta
                : palette.accentForest
            }
            strokeWidth={leash.tensionAlert ? 3.5 : 2.7}
            strokeLinecap="round"
            fill="none"
          />
          {/* Snap swivel clip at collar */}
          <Circle
            cx={leashStartX}
            cy={leashStartY}
            r={2.5}
            fill="#C89648"
          />
          {leash.showOneFootGauge && (
            <G opacity={0.94}>
              {/* Clean horizontal dimension bracket below leash — zero text strike-through! */}
              {(() => {
                const bx1 = leashStartX + 10;
                const bx2 = leash.handX - 10;
                const by = Math.max(leashStartY, leash.handY) + 18;
                const mid = (bx1 + bx2) / 2;
                return (
                  <G>
                    <Line
                      x1={bx1}
                      y1={by - 3}
                      x2={bx1}
                      y2={by + 3}
                      stroke={palette.accentTerracottaInk}
                      strokeWidth={1.5}
                      strokeLinecap="round"
                    />
                    <Line
                      x1={bx2}
                      y1={by - 3}
                      x2={bx2}
                      y2={by + 3}
                      stroke={palette.accentTerracottaInk}
                      strokeWidth={1.5}
                      strokeLinecap="round"
                    />
                    <Line
                      x1={bx1}
                      y1={by}
                      x2={bx2}
                      y2={by}
                      stroke={palette.accentTerracottaInk}
                      strokeWidth={1.3}
                      strokeDasharray="3 3"
                    />
                    <SvgText
                      x={mid}
                      y={by + 12}
                      fontSize={9}
                      fontWeight="800"
                      letterSpacing={0.6}
                      fill={palette.accentTerracottaInk}
                      textAnchor="middle"
                    >
                      1 FT STEADY LEASH
                    </SvgText>
                  </G>
                );
              })()}
            </G>
          )}
        </G>
      )}

      {/* Diegetic "Hands Off" Crossed-Palm Visual Cue during Bite Protocol */}
      {noHandsIcon && (
        <G
          opacity={noHandsIcon.opacity * 0.92}
          transform={`translate(${noHandsIcon.x}, ${noHandsIcon.y})`}
        >
          <Circle
            cx={0}
            cy={0}
            r={13}
            fill={palette.accentTerracottaTint}
            stroke={palette.accentTerracotta}
            strokeWidth={1.6}
          />
          <Rect
            x={-4.5}
            y={-5}
            width={9}
            height={10}
            rx={3}
            fill={palette.accentTerracottaInk}
            opacity={0.75}
          />
          <Line
            x1={-9}
            y1={-9}
            x2={9}
            y2={9}
            stroke={palette.accentTerracotta}
            strokeWidth={2.2}
            strokeLinecap="round"
          />
        </G>
      )}

      {/* === ARTICULATED TRAINER FOREARM, SLEEVE & SCULPTED MULTI-FINGER HAND === */}
      {hand.visible && (
        <G>
          {/* Kibble morsel & parabolic delivery arc */}
          {hand.item === 'kibble' && (
            <G>
              {(!hand.dropKibbleProgress || hand.dropKibbleProgress < 0.15) && (
                <Circle
                  cx={hand.x - 13}
                  cy={hand.y + 4.5}
                  r={4.6}
                  fill={palette.accentOchre}
                  stroke="#6D4310"
                  strokeWidth={0.8}
                />
              )}
              {typeof hand.dropKibbleProgress === 'number' &&
                hand.dropKibbleProgress >= 0.06 &&
                hand.dropKibbleProgress < 0.96 && (
                  <Circle
                    cx={lerp(
                      hand.x - 13,
                      geom.noseTip.x - 3 * f,
                      hand.dropKibbleProgress
                    )}
                    cy={
                      lerp(
                        hand.y + 4.5,
                        geom.noseTip.y + 4,
                        hand.dropKibbleProgress
                      ) -
                      Math.sin(hand.dropKibbleProgress * Math.PI) * 8
                    }
                    r={4.2}
                    fill={palette.accentOchre}
                  />
                )}
            </G>
          )}

          {/* Braided Two-Knot Active Tug Toy */}
          {hand.item === 'toy' && (
            <G
              transform={`rotate(${hand.toyWiggleDeg ?? 0} ${hand.x - 8} ${hand.y})`}
            >
              <Path
                d={`M ${hand.x - 38} ${hand.y + 2} Q ${hand.x - 22} ${hand.y - 4} ${hand.x - 8} ${hand.y + 1}`}
                stroke={palette.accentOchre}
                strokeWidth={8.5}
                strokeLinecap="round"
                fill="none"
              />
              <Path
                d={`M ${hand.x - 38} ${hand.y + 2} Q ${hand.x - 22} ${hand.y - 4} ${hand.x - 8} ${hand.y + 1}`}
                stroke={palette.accentForest}
                strokeWidth={3.2}
                strokeDasharray="4 4"
                strokeLinecap="round"
                fill="none"
              />
              <Circle
                cx={hand.x - 39}
                cy={hand.y + 2}
                r={5.8}
                fill={palette.accentForest}
              />
              <Circle
                cx={hand.x - 9}
                cy={hand.y + 1}
                r={4.8}
                fill={palette.accentForest}
              />
            </G>
          )}

          {/* Calm touch ripples for Boring Hands */}
          {hand.item === 'open-calm' && (
            <G opacity={0.55}>
              <Circle
                cx={hand.x - 6}
                cy={hand.y + 2}
                r={18}
                stroke={palette.accentForest}
                strokeWidth={1.3}
                strokeDasharray="3 3"
                fill="none"
              />
            </G>
          )}

          {/* Graceful Forearm & Botanical Knit Sleeve extending from right frame edge */}
          <Path
            d={`M ${armOriginX} ${armOriginY} Q ${(armOriginX + hand.x) / 2 + 12} ${(armOriginY + hand.y) / 2 - 4} ${hand.x + 12} ${hand.y - 1}`}
            stroke={palette.accentForest}
            strokeWidth={16}
            strokeLinecap="round"
            fill="none"
          />
          {/* Rolled cream cuff */}
          <Line
            x1={hand.x + 11}
            y1={hand.y - 8}
            x2={hand.x + 11}
            y2={hand.y + 7}
            stroke={coatCream}
            strokeWidth={4}
            strokeLinecap="round"
          />

          {/* Sculpted Multi-Finger Hand rotated around wrist */}
          <G
            transform={`translate(${hand.x}, ${hand.y}) rotate(${hand.wristAngleDeg})`}
          >
            {/* Warm sculpted palm */}
            <Path
              d="M 10 -6 Q 1 -8 -5 -4 Q -9 1 -4 7 Q 3 9 10 5 Z"
              fill={skinMain}
              stroke={skinStroke}
              strokeWidth={1}
            />

            {hand.item === 'open-calm' ? (
              /* Relaxed, low, flat open hand with gentle layered fingers */
              <G>
                <Path
                  d="M -3 -4 L -16 -3"
                  stroke={skinShade}
                  strokeWidth={3.8}
                  strokeLinecap="round"
                />
                <Path
                  d="M -4 -0.5 L -18 1"
                  stroke={skinMain}
                  strokeWidth={4}
                  strokeLinecap="round"
                />
                <Path
                  d="M -3 3.5 L -15 5"
                  stroke={skinMain}
                  strokeWidth={3.8}
                  strokeLinecap="round"
                />
                <Path
                  d="M 2 5 Q -3 9 -8 8"
                  stroke={skinShade}
                  strokeWidth={3.8}
                  strokeLinecap="round"
                  fill="none"
                />
              </G>
            ) : hand.item === 'kibble' ? (
              /* Precision thumb + forefinger lure pinch */
              <G>
                <Path
                  d="M -3 -4 Q -10 -4 -13 2"
                  stroke={skinMain}
                  strokeWidth={4.2}
                  strokeLinecap="round"
                  fill="none"
                />
                <Path
                  d="M -1 5 Q -8 8 -12 5.5"
                  stroke={skinShade}
                  strokeWidth={4}
                  strokeLinecap="round"
                  fill="none"
                />
              </G>
            ) : (
              /* Firm ergonomic grip around leash handle or tug toy */
              <G>
                <Rect
                  x={-9}
                  y={-5.5}
                  width={10.5}
                  height={11.5}
                  rx={4.8}
                  fill={skinShade}
                  stroke={skinStroke}
                  strokeWidth={0.9}
                />
                <Path
                  d="M 1 -4 Q -5 -5 -7 -1"
                  stroke={skinMain}
                  strokeWidth={3.8}
                  strokeLinecap="round"
                  fill="none"
                />
              </G>
            )}
          </G>
        </G>
      )}

      {/* === 2-SECOND CALM COUNTDOWN RING === */}
      {calmRing && (
        <G>
          <Circle
            cx={calmRing.x}
            cy={calmRing.y}
            r={20}
            fill={palette.bgCard}
            stroke={palette.bgSubtleTrack}
            strokeWidth={4}
          />
          <G transform={`rotate(-90 ${calmRing.x} ${calmRing.y})`}>
            <Circle
              cx={calmRing.x}
              cy={calmRing.y}
              r={20}
              fill="none"
              stroke={palette.accentForest}
              strokeWidth={4}
              strokeLinecap="round"
              strokeDasharray={`${2 * Math.PI * 20} ${2 * Math.PI * 20}`}
              strokeDashoffset={2 * Math.PI * 20 * (1 - calmRing.progress)}
            />
          </G>
          <SvgText
            x={calmRing.x}
            y={calmRing.y + 4}
            fontSize={12}
            fontWeight="800"
            fill={palette.accentForestInk}
            textAnchor="middle"
          >
            {calmRing.label}
          </SvgText>
        </G>
      )}

      {/* === DIEGETIC MARKER / CUE SPEECH BURST + PIXAR CELEBRATION RAYS === */}
      {speech && speech.scale > 0.05 && (
        <G
          opacity={Math.min(1, speech.scale * 1.4)}
          transform={`translate(${speech.x}, ${speech.y}) scale(${0.72 + speech.scale * 0.28})`}
        >
          {/* Joyful radiating marker rays on "Yes!" and "Break!" */}
          {speech.celebrate && (
            <G opacity={0.75}>
              {[
                [-43, -12, -37, -8],
                [43, -12, 37, -8],
                [-44, 6, -38, 4],
                [44, 6, 38, 4],
                [0, -25, 0, -19],
              ].map(([x1, y1, x2, y2], idx) => (
                <Line
                  key={`ray-${idx}`}
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke={burstBg}
                  strokeWidth={2.2}
                  strokeLinecap="round"
                />
              ))}
            </G>
          )}
          <Rect
            x={-34}
            y={-15}
            width={68}
            height={30}
            rx={15}
            fill={burstBg}
            stroke={isDark ? '#181D1A' : '#FFFDF9'}
            strokeWidth={2}
          />
          {/* Subtle speech tail pointing toward BoBo */}
          <Polygon
            points="-12,13 -4,13 -15,21"
            fill={burstBg}
          />
          <SvgText
            x={0}
            y={5}
            fontSize={13.5}
            fontWeight="800"
            fill="#FFFDF9"
            textAnchor="middle"
          >
            {speech.text}
          </SvgText>
        </G>
      )}
    </Svg>
  );
}
