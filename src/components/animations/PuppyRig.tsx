import React from 'react';
import Svg, {
  Circle,
  Ellipse,
  G,
  Line,
  Path,
  Rect,
  Text as SvgText,
} from 'react-native-svg';

import type { ThemePalette } from '@/src/theme/tokens';
import type { SceneFrame } from './lessons';

interface PuppyRigProps {
  frame: SceneFrame;
  palette: ThemePalette;
  isDark: boolean;
}

const VIEW_W = 340;
const VIEW_H = 205;

export function PuppyRig({ frame, palette, isDark }: PuppyRigProps) {
  const { bobo, hand, leash, prop, crateDoorOpen, speech, calmRing, pawChecks } =
    frame;

  // Warm golden-caramel BoBo puppy coat colors
  const coatMain = '#D49456';
  const coatDark = '#AE6F36';
  const coatCream = '#F5E4CA';
  const noseInk = '#2A211B';
  const collarColor = palette.accentForest;
  const tagGold = '#E8B872';
  const floorLine = isDark ? 'rgba(242,239,233,0.12)' : 'rgba(26,30,27,0.10)';
  const stageBg = isDark ? '#181D1A' : '#F4EFE6';

  // Articulated puppy kinematics from continuous hipDrop (0..1) and chestDrop (0..1)
  const f = bobo.facing;
  const hipY = bobo.y - 34 + bobo.hipDrop * 20;
  const chestY = bobo.y - 38 + bobo.chestDrop * 22 + bobo.hipDrop * 3;
  const hipX = bobo.x - 18 * f;
  const chestX = bobo.x + 16 * f + bobo.lungeShift * f;

  const headX = chestX + 18 * f;
  const headY = chestY - 22 + bobo.chestDrop * 8;
  const collarX = chestX + 11 * f;
  const collarY = chestY - 9 + bobo.chestDrop * 4;

  // Walking strides
  const frontStride = Math.sin(bobo.walkPhase) * 10 * bobo.walkAmp;
  const backStride = Math.sin(bobo.walkPhase + Math.PI) * 10 * bobo.walkAmp;

  // Hind leg bend (standing vs sitting tucked haunch)
  const backFootX = hipX - 4 * f + backStride * f + bobo.hipDrop * 12 * f;
  const backFootY = bobo.y - 2;

  // Front leg (standing straight vs elbows folded forward in Down)
  const frontFootX =
    chestX + 4 * f + frontStride * f + bobo.chestDrop * 18 * f;
  const frontFootY = bobo.y - 2;

  // Quadratic curve for realistic House Leash (taut straight line vs slack U-droop)
  const leashMidX = (collarX + leash.handX) / 2;
  const leashMidY =
    (collarY + leash.handY) / 2 + leash.slack * 42 + (1 - leash.slack) * 2;

  const burstBg =
    speech?.tone === 'forest'
      ? palette.accentForest
      : speech?.tone === 'terracotta'
        ? palette.accentTerracotta
        : palette.accentOchre;

  return (
    <Svg
      width="100%"
      height="100%"
      viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
      preserveAspectRatio="xMidYMid meet"
    >
      {/* Subtle botanical room backdrop */}
      <Rect x={0} y={0} width={VIEW_W} height={VIEW_H} fill={stageBg} />
      <Ellipse
        cx={170}
        cy={176}
        rx={142}
        ry={16}
        fill={isDark ? 'rgba(63,164,123,0.06)' : 'rgba(29,91,67,0.05)'}
      />
      <Line
        x1={22}
        y1={164}
        x2={318}
        y2={164}
        stroke={floorLine}
        strokeWidth={2}
        strokeLinecap="round"
      />

      {/* PROP: Raised Place Cot */}
      {prop === 'cot' && (
        <G>
          {/* Cot legs */}
          <Rect
            x={116}
            y={150}
            width={7}
            height={14}
            rx={3}
            fill={isDark ? '#544B41' : '#8C7A66'}
          />
          <Rect
            x={218}
            y={150}
            width={7}
            height={14}
            rx={3}
            fill={isDark ? '#544B41' : '#8C7A66'}
          />
          {/* Cot frame & sage bed mat */}
          <Rect
            x={108}
            y={144}
            width={126}
            height={12}
            rx={6}
            fill={isDark ? '#2B463A' : '#CBE2D6'}
            stroke={palette.accentForest}
            strokeWidth={1.5}
          />
          <SvgText
            x={171}
            y={178}
            fontSize={10}
            fontWeight="700"
            fill={palette.inkMuted}
            textAnchor="middle"
          >
            PLACE COT
          </SvgText>
          {typeof pawChecks === 'number' && pawChecks > 0 && (
            <G>
              {[0, 1, 2, 3].map((i) => (
                <Circle
                  key={i}
                  cx={146 + i * 16}
                  cy={150}
                  r={3}
                  fill={
                    i < pawChecks
                      ? palette.accentForest
                      : palette.bgSubtleTrack
                  }
                />
              ))}
            </G>
          )}
        </G>
      )}

      {/* PROP: Open Crate with animated threshold door */}
      {prop === 'crate' && (
        <G>
          {/* Crate interior back wall */}
          <Rect
            x={58}
            y={68}
            width={116}
            height={96}
            rx={14}
            fill={isDark ? '#242A27' : '#EAE3D5'}
            stroke={isDark ? '#4B5650' : '#B9AE9A'}
            strokeWidth={2}
          />
          {/* Soft crate cushion */}
          <Rect
            x={66}
            y={152}
            width={100}
            height={10}
            rx={5}
            fill={palette.accentForestTint}
          />
          {/* Crate vertical bars (subtle depth) */}
          {[84, 108, 132, 152].map((bx) => (
            <Line
              key={bx}
              x1={bx}
              y1={72}
              x2={bx}
              y2={152}
              stroke={isDark ? 'rgba(242,239,233,0.12)' : 'rgba(26,30,27,0.08)'}
              strokeWidth={1.5}
            />
          ))}
          {/* Animated Hinged Door at right opening (x=174) */}
          <G>
            <Line
              x1={174}
              y1={72}
              x2={174 + crateDoorOpen * 32}
              y2={72 + (1 - crateDoorOpen) * 4}
              stroke={palette.accentForest}
              strokeWidth={3}
              strokeLinecap="round"
            />
            <Line
              x1={174}
              y1={160}
              x2={174 + crateDoorOpen * 32}
              y2={160 - (1 - crateDoorOpen) * 2}
              stroke={palette.accentForest}
              strokeWidth={3}
              strokeLinecap="round"
            />
            <Line
              x1={174 + crateDoorOpen * 32}
              y1={72 + (1 - crateDoorOpen) * 4}
              x2={174 + crateDoorOpen * 32}
              y2={160 - (1 - crateDoorOpen) * 2}
              stroke={palette.accentForest}
              strokeWidth={2.5}
              strokeLinecap="round"
            />
          </G>
          <SvgText
            x={116}
            y={180}
            fontSize={10}
            fontWeight="700"
            fill={palette.inkMuted}
            textAnchor="middle"
          >
            CRATE THRESHOLD
          </SvgText>
        </G>
      )}

      {/* Optional Trainer Knee Reference (Come recall) */}
      {typeof frame.trainerX === 'number' && (
        <G opacity={0.35}>
          <Rect
            x={frame.trainerX - 10}
            y={94}
            width={20}
            height={70}
            rx={10}
            fill={palette.accentForest}
          />
          <SvgText
            x={frame.trainerX}
            y={180}
            fontSize={10}
            fontWeight="700"
            fill={palette.inkMuted}
            textAnchor="middle"
          >
            YOU
          </SvgText>
        </G>
      )}

      {/* Dotted Lure Motion Arc Trail */}
      {hand.visible && hand.trail && hand.trail.length >= 2 && (
        <Path
          d={`M ${hand.trail[0].x} ${hand.trail[0].y} Q ${hand.trail[1].x} ${hand.trail[1].y} ${hand.trail[hand.trail.length - 1].x} ${hand.trail[hand.trail.length - 1].y}`}
          stroke={palette.accentOchre}
          strokeWidth={2}
          strokeDasharray="4 4"
          fill="none"
          opacity={0.7}
        />
      )}

      {/* Soft Shadow directly under BoBo */}
      <Ellipse
        cx={bobo.x}
        cy={bobo.y + 1}
        rx={34 + bobo.chestDrop * 8}
        ry={5}
        fill={isDark ? 'rgba(0,0,0,0.45)' : 'rgba(38,31,20,0.12)'}
      />

      {/* === ARTICULATED BOBO THE PUPPY === */}
      <G>
        {/* Expressive Wagging Tail */}
        <G transform={`rotate(${bobo.tailWag * f} ${hipX - 12 * f} ${hipY - 4})`}>
          <Path
            d={`M ${hipX - 10 * f} ${hipY - 4} Q ${hipX - 28 * f} ${hipY - 18} ${hipX - 24 * f} ${hipY - 30}`}
            stroke={coatDark}
            strokeWidth={7}
            strokeLinecap="round"
            fill="none"
          />
        </G>

        {/* Far Back Leg */}
        <Path
          d={`M ${hipX - 2 * f} ${hipY + 6} Q ${hipX - 8 * f} ${(hipY + backFootY) / 2} ${backFootX - 6 * f} ${backFootY}`}
          stroke={coatDark}
          strokeWidth={8.5}
          strokeLinecap="round"
          fill="none"
        />

        {/* Far Front Leg */}
        <Path
          d={`M ${chestX - 2 * f} ${chestY + 6} Q ${chestX + bobo.chestDrop * 10 * f} ${(chestY + frontFootY) / 2 + 4} ${frontFootX - 6 * f} ${frontFootY}`}
          stroke={coatDark}
          strokeWidth={8.5}
          strokeLinecap="round"
          fill="none"
        />

        {/* Torso (Smooth organic pill spanning hip -> chest) */}
        <Line
          x1={hipX}
          y1={hipY}
          x2={chestX}
          y2={chestY}
          stroke={coatMain}
          strokeWidth={28}
          strokeLinecap="round"
        />
        {/* Warm Cream Belly Highlight */}
        <Line
          x1={hipX + 4 * f}
          y1={hipY + 6}
          x2={chestX - 2 * f}
          y2={chestY + 6}
          stroke={coatCream}
          strokeWidth={11}
          strokeLinecap="round"
        />

        {/* Near Hind Haunch & Leg */}
        <Circle cx={hipX} cy={hipY + 4} r={14} fill={coatMain} />
        <Path
          d={`M ${hipX + 2 * f} ${hipY + 8} Q ${hipX - 4 * f + bobo.hipDrop * 8 * f} ${(hipY + backFootY) / 2 + 2} ${backFootX + 3 * f} ${backFootY}`}
          stroke={coatMain}
          strokeWidth={9.5}
          strokeLinecap="round"
          fill="none"
        />
        <Circle cx={backFootX + 3 * f} cy={backFootY} r={4.5} fill={coatCream} />

        {/* Near Front Leg */}
        <Path
          d={`M ${chestX + 2 * f} ${chestY + 6} Q ${chestX + 3 * f + bobo.chestDrop * 12 * f} ${(chestY + frontFootY) / 2 + 3} ${frontFootX + 3 * f} ${frontFootY}`}
          stroke={coatMain}
          strokeWidth={9.5}
          strokeLinecap="round"
          fill="none"
        />
        <Circle cx={frontFootX + 3 * f} cy={frontFootY} r={4.5} fill={coatCream} />

        {/* Forest-Green Training Collar + Gold Tag */}
        <Line
          x1={collarX - 8 * f}
          y1={collarY - 3}
          x2={collarX + 8 * f}
          y2={collarY + 5}
          stroke={collarColor}
          strokeWidth={5.5}
          strokeLinecap="round"
        />
        <Circle cx={collarX + 6 * f} cy={collarY + 8} r={3.5} fill={tagGold} />

        {/* Articulated Head (Pitches naturally toward lures & eye contact) */}
        <G transform={`rotate(${bobo.headPitch * f} ${headX} ${headY})`}>
          {/* Main skull */}
          <Circle cx={headX} cy={headY} r={17.5} fill={coatMain} />
          {/* Soft cream muzzle */}
          <Ellipse
            cx={headX + 13 * f}
            cy={headY + 4}
            rx={9.5}
            ry={7}
            fill={coatCream}
          />
          {/* Cute dark puppy nose */}
          <Ellipse
            cx={headX + 20.5 * f}
            cy={headY + 1.5}
            rx={3.6}
            ry={2.8}
            fill={noseInk}
          />
          {/* Open mouth / panting / nipping animation */}
          {bobo.mouthOpen > 0.15 && (
            <Ellipse
              cx={headX + 14.5 * f}
              cy={headY + 8.5}
              rx={4.2}
              ry={2.2 + bobo.mouthOpen * 2.5}
              fill={palette.accentTerracotta}
            />
          )}
          {/* Expressive Eye (Happy arc vs alert sparkle) */}
          {bobo.happyEyes ? (
            <Path
              d={`M ${headX + 4 * f} ${headY - 3} Q ${headX + 7.5 * f} ${headY - 7} ${headX + 11 * f} ${headY - 3}`}
              stroke={noseInk}
              strokeWidth={2.2}
              strokeLinecap="round"
              fill="none"
            />
          ) : (
            <G>
              <Circle cx={headX + 7.5 * f} cy={headY - 3.5} r={2.8} fill={noseInk} />
              <Circle cx={headX + 8.5 * f} cy={headY - 4.5} r={1} fill="#FFFDF9" />
            </G>
          )}
          {/* Floppy Puppy Ear (lifts softly with earPerk) */}
          <G
            transform={`rotate(${(-14 + bobo.earPerk * 18) * f} ${headX - 6 * f} ${headY - 8})`}
          >
            <Ellipse
              cx={headX - 8 * f}
              cy={headY + 3}
              rx={7}
              ry={12.5}
              fill={coatDark}
            />
          </G>
        </G>
      </G>

      {/* === HOUSE LEASH (Taut Terracotta vs Relaxed Sage Catenary) === */}
      {leash.visible && (
        <Path
          d={`M ${collarX + 6 * f} ${collarY + 6} Q ${leashMidX} ${leashMidY} ${leash.handX} ${leash.handY}`}
          stroke={
            leash.tensionAlert
              ? palette.accentTerracotta
              : palette.accentForest
          }
          strokeWidth={leash.tensionAlert ? 3.5 : 2.8}
          strokeLinecap="round"
          fill="none"
        />
      )}

      {/* === TRAINER HAND & REWARD PROP (Stylized Warm Human Hand + Wrist) === */}
      {hand.visible && (
        <G>
          {/* Kibble reward held at fingertips + falling kibble during delivery */}
          {hand.item === 'kibble' && (
            <G>
              <Circle
                cx={hand.x - 13}
                cy={hand.y + 5}
                r={4.8}
                fill={palette.accentOchre}
              />
              {typeof hand.dropKibbleProgress === 'number' &&
                hand.dropKibbleProgress > 0.05 &&
                hand.dropKibbleProgress < 0.95 && (
                  <Circle
                    cx={
                      hand.x -
                      13 +
                      (headX + 14 * f - (hand.x - 13)) *
                        hand.dropKibbleProgress
                    }
                    cy={
                      hand.y +
                      5 +
                      (headY + 6 - (hand.y + 5)) * hand.dropKibbleProgress
                    }
                    r={4.2}
                    fill={palette.accentOchre}
                  />
                )}
            </G>
          )}

          {/* Active braided tug toy held forward away from fingers */}
          {hand.item === 'toy' && (
            <G>
              <Rect
                x={hand.x - 36}
                y={hand.y - 4}
                width={28}
                height={10}
                rx={5}
                fill={palette.accentOchre}
              />
              <Circle
                cx={hand.x - 37}
                cy={hand.y + 1}
                r={5.5}
                fill={palette.accentForest}
              />
              <Circle
                cx={hand.x - 10}
                cy={hand.y + 1}
                r={4.5}
                fill={palette.accentForest}
              />
            </G>
          )}

          {/* Calm touch aura for "Boring Hands" */}
          {hand.item === 'open-calm' && (
            <Circle
              cx={hand.x - 2}
              cy={hand.y + 1}
              r={19}
              stroke={palette.accentForest}
              strokeWidth={1.3}
              strokeDasharray="3 3"
              fill="none"
              opacity={0.5}
            />
          )}

          {/* Stylized Warm Trainer Hand & Sleeve Cuff */}
          <G transform={`translate(${hand.x}, ${hand.y})`}>
            {/* Subtle forearm sleeve cuff coming from right */}
            <Rect
              x={10}
              y={-7}
              width={16}
              height={14}
              rx={5}
              fill={palette.accentForest}
            />
            {/* Palm */}
            <Ellipse
              cx={2}
              cy={1}
              rx={10.5}
              ry={8.5}
              fill={isDark ? '#E4B896' : '#EBC3A4'}
              stroke={isDark ? '#B98C6C' : '#C99C7C'}
              strokeWidth={1.2}
            />
            {/* Fingers shaped by hand posture */}
            {hand.item === 'open-calm' ? (
              <G>
                <Rect
                  x={-13}
                  y={-5}
                  width={13}
                  height={4.2}
                  rx={2.1}
                  fill={isDark ? '#E4B896' : '#EBC3A4'}
                />
                <Rect
                  x={-15}
                  y={-0.5}
                  width={14}
                  height={4.2}
                  rx={2.1}
                  fill={isDark ? '#E4B896' : '#EBC3A4'}
                />
                <Rect
                  x={-12}
                  y={4}
                  width={12}
                  height={4}
                  rx={2}
                  fill={isDark ? '#E4B896' : '#EBC3A4'}
                />
              </G>
            ) : hand.item === 'kibble' ? (
              <G>
                {/* Gentle thumb + index pinch holding kibble */}
                <Path
                  d="M -3 -4 Q -10 -3 -12 3"
                  stroke={isDark ? '#E4B896' : '#EBC3A4'}
                  strokeWidth={4.5}
                  strokeLinecap="round"
                  fill="none"
                />
                <Path
                  d="M -2 5 Q -8 8 -11 5"
                  stroke={isDark ? '#D6A684' : '#DFB291'}
                  strokeWidth={4.2}
                  strokeLinecap="round"
                  fill="none"
                />
              </G>
            ) : (
              /* Calm closed grip for leash or tug toy */
              <G>
                <Rect
                  x={-9}
                  y={-5}
                  width={10}
                  height={11}
                  rx={4.5}
                  fill={isDark ? '#D9AA88' : '#E3B695'}
                />
                <Circle
                  cx={-4}
                  cy={-3}
                  r={3.2}
                  fill={isDark ? '#E4B896' : '#EBC3A4'}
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

      {/* === DIEGETIC MARKER / CUE SPEECH BURST ("Yes!" / "No" / "Break!") === */}
      {speech && speech.scale > 0.05 && (
        <G
          opacity={Math.min(1, speech.scale * 1.4)}
          transform={`translate(${speech.x}, ${speech.y}) scale(${0.7 + speech.scale * 0.3})`}
        >
          <Rect
            x={-34}
            y={-15}
            width={68}
            height={30}
            rx={15}
            fill={burstBg}
          />
          <SvgText
            x={0}
            y={5}
            fontSize={13}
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
