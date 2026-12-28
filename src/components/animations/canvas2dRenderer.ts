/**
 * Pure Hardware-Accelerated HTML5 2D Canvas Renderer for BoBo's Visual Training Studio.
 * Zero React Native imports so it runs at <0.2ms/frame in Web/PWA browsers AND can be
 * 100% unit-tested & benchmarked in Node against a strict CanvasRenderingContext2D harness.
 */

import type { ThemePalette } from '../../theme/tokens.ts';
import { lerp } from './easing.ts';
import type { TwoBoneIKSolution } from './ikAndPhysics.ts';
import type { SceneFrame } from './lessons.ts';
import { computeRigGeometry } from './rigGeometry.ts';

export const STAGE_VIEW_W = 340;
export const STAGE_VIEW_H = 205;

const PALM_PATH_2D =
  typeof Path2D !== 'undefined'
    ? new Path2D('M 10 -6 Q 1 -8 -5 -4 Q -9 1 -4 7 Q 3 9 10 5 Z')
    : null;

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rad = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

export function drawStaticBackdrop(
  ctx: CanvasRenderingContext2D,
  prop: SceneFrame['prop'],
  trainerX: number | undefined,
  palette: ThemePalette,
  isDark: boolean
) {
  const wallTop = isDark ? '#1B211E' : '#F6F2E9';
  const wallBot = isDark ? '#151A17' : '#EFE9DC';
  const floorBg = isDark ? '#131715' : '#EAE2D2';
  const trimLine = isDark ? 'rgba(242,239,233,0.09)' : 'rgba(38,31,20,0.08)';
  const contactShadow = isDark ? 'rgba(0,0,0,0.52)' : 'rgba(38,31,20,0.16)';

  const wallGrad = ctx.createLinearGradient(0, 0, 0, 154);
  wallGrad.addColorStop(0, wallTop);
  wallGrad.addColorStop(1, wallBot);
  ctx.fillStyle = wallGrad;
  ctx.fillRect(0, 0, STAGE_VIEW_W, 154);

  const sunGrad = ctx.createLinearGradient(35, 0, 245, 164);
  sunGrad.addColorStop(
    0,
    isDark ? 'rgba(63,164,123,0.05)' : 'rgba(255,253,247,0.52)'
  );
  sunGrad.addColorStop(1, 'rgba(255,253,247,0)');
  ctx.beginPath();
  ctx.moveTo(35, 0);
  ctx.lineTo(165, 0);
  ctx.lineTo(245, 164);
  ctx.lineTo(95, 164);
  ctx.closePath();
  ctx.fillStyle = sunGrad;
  ctx.fill();

  ctx.fillStyle = floorBg;
  ctx.fillRect(0, 154, STAGE_VIEW_W, 51);
  ctx.strokeStyle = trimLine;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 154);
  ctx.lineTo(STAGE_VIEW_W, 154);
  ctx.stroke();

  ctx.beginPath();
  ctx.ellipse(170, 168, 144, 16, 0, 0, Math.PI * 2);
  ctx.fillStyle = isDark ? 'rgba(63,164,123,0.08)' : 'rgba(29,91,67,0.065)';
  ctx.fill();
  ctx.strokeStyle = isDark ? 'rgba(63,164,123,0.16)' : 'rgba(29,91,67,0.12)';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  if (prop === 'crate') {
    drawRoundedRectPath(ctx, 54, 64, 120, 98, 14);
    ctx.fillStyle = isDark ? '#212724' : '#E5DDD0';
    ctx.fill();
    ctx.strokeStyle = isDark ? '#46524B' : '#B7AC97';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.strokeStyle = isDark
      ? 'rgba(242,239,233,0.08)'
      : 'rgba(26,30,27,0.07)';
    ctx.lineWidth = 1.3;
    for (const bx of [78, 102, 126, 150]) {
      ctx.beginPath();
      ctx.moveTo(bx, 68);
      ctx.lineTo(bx, 150);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(58, 108);
    ctx.lineTo(170, 108);
    ctx.stroke();

    drawRoundedRectPath(ctx, 62, 149, 104, 11, 5.5);
    ctx.fillStyle = palette.accentForestTint;
    ctx.fill();
    ctx.strokeStyle = palette.accentForest;
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  if (prop === 'cot') {
    ctx.beginPath();
    ctx.ellipse(171, 164, 64, 5, 0, 0, Math.PI * 2);
    ctx.fillStyle = contactShadow;
    ctx.fill();

    ctx.fillStyle = isDark ? '#5C5044' : '#8A7560';
    drawRoundedRectPath(ctx, 114, 149, 7, 14, 3);
    ctx.fill();
    drawRoundedRectPath(ctx, 220, 149, 7, 14, 3);
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(114, 140);
    ctx.lineTo(228, 140);
    ctx.lineTo(235, 149);
    ctx.lineTo(107, 149);
    ctx.closePath();
    ctx.fillStyle = isDark ? '#274236' : '#CDE3D7';
    ctx.fill();
    ctx.lineJoin = 'round';
    ctx.strokeStyle = palette.accentForest;
    ctx.lineWidth = 1.6;
    ctx.stroke();

    drawRoundedRectPath(ctx, 107, 147, 128, 5, 2.5);
    ctx.fillStyle = palette.accentForest;
    ctx.fill();

    ctx.save();
    ctx.font = '700 9.5px system-ui, -apple-system, sans-serif';
    ctx.fillStyle = palette.inkMuted;
    ctx.textAlign = 'center';
    ctx.fillText('RAISED PLACE COT', 171, 180);
    ctx.restore();
  }

  if (typeof trainerX === 'number') {
    ctx.save();
    ctx.globalAlpha = 0.42;
    ctx.beginPath();
    ctx.moveTo(trainerX + 6, 70);
    ctx.quadraticCurveTo(trainerX - 10, 112, trainerX - 6, 160);
    ctx.strokeStyle = palette.accentForest;
    ctx.lineWidth = 18;
    ctx.lineCap = 'round';
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(trainerX - 12, 161, 13, 5.5, 0, 0, Math.PI * 2);
    ctx.fillStyle = palette.accentForestInk;
    ctx.fill();
    ctx.restore();
  }
}

function drawIKLimb2D(
  ctx: CanvasRenderingContext2D,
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

  ctx.save();
  ctx.globalAlpha = aoOpacity;
  ctx.beginPath();
  ctx.ellipse(
    ik.end.x + 1.5 * facing,
    groundY + 0.5,
    aoRadiusX,
    1.9,
    0,
    0,
    Math.PI * 2
  );
  ctx.fillStyle = shadowColor;
  ctx.fill();
  ctx.restore();

  if (isHind) {
    ctx.save();
    ctx.translate(ik.root.x, ik.root.y);
    ctx.rotate((ik.upperAngleDeg * Math.PI) / 180);
    ctx.beginPath();
    ctx.ellipse(8, 0, 11.5, 7.6, 0, 0, Math.PI * 2);
    ctx.fillStyle = upperColor;
    ctx.fill();
    ctx.restore();
  }

  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(ik.root.x, ik.root.y);
  ctx.lineTo(ik.joint.x, ik.joint.y);
  ctx.strokeStyle = upperColor;
  ctx.lineWidth = isHind ? 9.8 : 8.8;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(ik.joint.x, ik.joint.y);
  ctx.lineTo(ik.end.x, ik.end.y);
  ctx.strokeStyle = lowerColor;
  ctx.lineWidth = 7.6;
  ctx.stroke();

  ctx.beginPath();
  ctx.ellipse(
    ik.end.x + 2.2 * facing,
    ik.end.y + 0.6,
    5.6,
    3.5,
    0,
    0,
    Math.PI * 2
  );
  ctx.fillStyle = pawColor;
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(ik.end.x + 4.4 * facing, ik.end.y + 0.2);
  ctx.lineTo(ik.end.x + 4.4 * facing, ik.end.y + 3.1);
  ctx.strokeStyle = toeLineColor;
  ctx.lineWidth = 0.9;
  ctx.stroke();
}

export function renderDynamicSceneToCanvas(
  ctx: CanvasRenderingContext2D,
  backdropSource: CanvasImageSource,
  pixelW: number,
  pixelH: number,
  frame: SceneFrame,
  palette: ThemePalette,
  isDark: boolean,
  scaleX: number,
  scaleY: number
) {
  const geom = computeRigGeometry(frame);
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
  const contactShadow = isDark ? 'rgba(0,0,0,0.52)' : 'rgba(38,31,20,0.16)';
  const skinMain = isDark ? '#E4B896' : '#EEC6A8';
  const skinShade = isDark ? '#CE9E7B' : '#DBA986';
  const skinStroke = isDark ? '#AD7F5E' : '#C28F6D';

  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, pixelW, pixelH);
  ctx.drawImage(backdropSource, 0, 0);
  ctx.restore();

  ctx.save();
  ctx.setTransform(scaleX, 0, 0, scaleY, 0, 0);

  if (prop === 'cot') {
    for (let i = 0; i < 4; i++) {
      const lit = (pawChecks ?? 0) > i;
      const cx = 147 + i * 16;
      if (lit) {
        ctx.save();
        ctx.globalAlpha = 0.22;
        ctx.beginPath();
        ctx.arc(cx, 144.5, 5.2, 0, Math.PI * 2);
        ctx.fillStyle = palette.accentForest;
        ctx.fill();
        ctx.restore();
      }
      ctx.beginPath();
      ctx.arc(cx, 144.5, 2.6, 0, Math.PI * 2);
      ctx.fillStyle = lit ? palette.accentForest : palette.bgSubtleTrack;
      ctx.fill();
    }
  }

  if (hand.visible && hand.trail && hand.trail.length >= 3) {
    ctx.save();
    ctx.globalAlpha = 0.82;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(hand.trail[0].x, hand.trail[0].y);
    ctx.quadraticCurveTo(
      hand.trail[1].x,
      hand.trail[1].y,
      hand.trail[2].x,
      hand.trail[2].y
    );
    ctx.strokeStyle = palette.accentOchre;
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.save();
    ctx.globalAlpha = 0.42;
    ctx.beginPath();
    ctx.arc(hand.trail[0].x, hand.trail[0].y, 3, 0, Math.PI * 2);
    ctx.fillStyle = palette.accentOchre;
    ctx.fill();
    ctx.restore();

    ctx.beginPath();
    ctx.arc(hand.trail[2].x, hand.trail[2].y, 4, 0, Math.PI * 2);
    ctx.fillStyle = palette.accentOchre;
    ctx.fill();
    ctx.restore();
  }

  ctx.beginPath();
  ctx.ellipse(
    bobo.x,
    geom.groundY + 1.5,
    Math.max(1, (33 + bobo.chestDrop * 8) * geom.scaleX),
    4.6,
    0,
    0,
    Math.PI * 2
  );
  ctx.fillStyle = contactShadow;
  ctx.fill();

  if (bobo.dustPuff) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - bobo.dustPuff.progress);
    ctx.fillStyle = palette.accentOchreTint;
    ctx.beginPath();
    ctx.arc(
      bobo.dustPuff.x - 10 - bobo.dustPuff.progress * 14,
      bobo.dustPuff.y - 2 - bobo.dustPuff.progress * 5,
      Math.max(0.5, 3.5 * (1 - bobo.dustPuff.progress * 0.4)),
      0,
      Math.PI * 2
    );
    ctx.fill();
    ctx.beginPath();
    ctx.arc(
      bobo.dustPuff.x + 12 + bobo.dustPuff.progress * 14,
      bobo.dustPuff.y - 2 - bobo.dustPuff.progress * 5,
      Math.max(0.5, 3.2 * (1 - bobo.dustPuff.progress * 0.4)),
      0,
      Math.PI * 2
    );
    ctx.fill();
    ctx.restore();
  }

  ctx.beginPath();
  ctx.moveTo(geom.tailRoot.x, geom.tailRoot.y);
  ctx.quadraticCurveTo(
    geom.tailMid.x,
    geom.tailMid.y,
    geom.tailTip.x,
    geom.tailTip.y
  );
  ctx.strokeStyle = coatEarOuter;
  ctx.lineWidth = 7.8;
  ctx.lineCap = 'round';
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(geom.tailTip.x, geom.tailTip.y, 3.8, 0, Math.PI * 2);
  ctx.fillStyle = coatCream;
  ctx.fill();

  drawIKLimb2D(
    ctx,
    geom.farHindIK,
    coatFar,
    coatFar,
    '#DFCBB0',
    pawToeLine,
    f,
    geom.groundY,
    contactShadow,
    true
  );
  drawIKLimb2D(
    ctx,
    geom.farFrontIK,
    coatFar,
    coatFar,
    '#DFCBB0',
    pawToeLine,
    f,
    geom.groundY,
    contactShadow,
    false
  );

  const torsoPathD = `M ${geom.hip.x} ${geom.hip.y - geom.hipRadius * 0.94} C ${geom.torsoTopCtrl1.x} ${geom.torsoTopCtrl1.y}, ${geom.torsoTopCtrl2.x} ${geom.torsoTopCtrl2.y}, ${geom.chest.x} ${geom.chest.y - geom.chestRadius * 0.95} A ${geom.chestRadius} ${geom.chestRadius} 0 0 ${fSign === 1 ? 1 : 0} ${geom.chest.x} ${geom.chest.y + geom.chestRadius * 0.96} C ${geom.torsoBotCtrl1.x} ${geom.torsoBotCtrl1.y}, ${geom.torsoBotCtrl2.x} ${geom.torsoBotCtrl2.y}, ${geom.hip.x} ${geom.hip.y + geom.hipRadius * 0.85} A ${geom.hipRadius} ${geom.hipRadius * 0.92} 0 0 ${fSign === 1 ? 1 : 0} ${geom.hip.x} ${geom.hip.y - geom.hipRadius * 0.94} Z`;
  const coatGrad = ctx.createLinearGradient(
    0,
    geom.chest.y - geom.chestRadius,
    0,
    geom.hip.y + geom.hipRadius
  );
  coatGrad.addColorStop(0, coatLight);
  coatGrad.addColorStop(1, coatMain);
  ctx.fillStyle = coatGrad;
  if (typeof Path2D !== 'undefined') {
    ctx.fill(new Path2D(torsoPathD));
  } else {
    ctx.beginPath();
    ctx.moveTo(geom.hip.x, geom.hip.y - geom.hipRadius * 0.94);
    ctx.bezierCurveTo(
      geom.torsoTopCtrl1.x,
      geom.torsoTopCtrl1.y,
      geom.torsoTopCtrl2.x,
      geom.torsoTopCtrl2.y,
      geom.chest.x,
      geom.chest.y - geom.chestRadius * 0.95
    );
    ctx.lineTo(geom.chest.x, geom.chest.y + geom.chestRadius * 0.96);
    ctx.bezierCurveTo(
      geom.torsoBotCtrl1.x,
      geom.torsoBotCtrl1.y,
      geom.torsoBotCtrl2.x,
      geom.torsoBotCtrl2.y,
      geom.hip.x,
      geom.hip.y + geom.hipRadius * 0.85
    );
    ctx.closePath();
    ctx.fill();
  }

  ctx.beginPath();
  ctx.moveTo(
    lerp(geom.hip.x, geom.chest.x, 0.24),
    lerp(geom.hip.y, geom.chest.y, 0.24) + 7
  );
  ctx.quadraticCurveTo(
    (geom.hip.x + geom.chest.x) / 2,
    (geom.hip.y + geom.chest.y) / 2 + 12 + bobo.breath * 0.7,
    geom.chest.x + 5 * f,
    geom.chest.y + 7
  );
  ctx.strokeStyle = coatCream;
  ctx.lineWidth = 8.5;
  ctx.lineCap = 'round';
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(geom.chest.x + 2 * f, geom.chest.y - 3);
  ctx.lineTo(geom.headCenter.x - 4 * f, geom.headCenter.y + 7);
  ctx.strokeStyle = coatMain;
  ctx.lineWidth = 20;
  ctx.lineCap = 'round';
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(geom.chest.x + 11 * f, geom.chest.y + 3, 6.5, 0, Math.PI * 2);
  ctx.fillStyle = coatCream;
  ctx.fill();

  drawIKLimb2D(
    ctx,
    geom.nearHindIK,
    coatMain,
    coatMain,
    coatCream,
    pawToeLine,
    f,
    geom.groundY,
    contactShadow,
    true
  );
  drawIKLimb2D(
    ctx,
    geom.nearFrontIK,
    coatMain,
    coatMain,
    coatCream,
    pawToeLine,
    f,
    geom.groundY,
    contactShadow,
    false
  );

  ctx.beginPath();
  ctx.moveTo(geom.collar.x - 8 * f, geom.collar.y - 3.5);
  ctx.lineTo(geom.collar.x + 7.5 * f, geom.collar.y + 5);
  ctx.strokeStyle = palette.accentForest;
  ctx.lineWidth = 5.8;
  ctx.lineCap = 'round';
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(geom.collar.x + 5 * f, geom.collar.y + 4.5);
  ctx.lineTo(geom.collarTag.x, geom.collarTag.y);
  ctx.strokeStyle = '#C89648';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(geom.collarTag.x, geom.collarTag.y, 3.5, 0, Math.PI * 2);
  ctx.fillStyle = '#E8B872';
  ctx.fill();
  ctx.strokeStyle = '#B98435';
  ctx.lineWidth = 0.8;
  ctx.stroke();

  ctx.save();
  ctx.translate(geom.headCenter.x, geom.headCenter.y);
  ctx.rotate((geom.headAngleDeg * Math.PI) / 180);
  ctx.translate(-geom.headCenter.x, -geom.headCenter.y);

  const headGrad = ctx.createLinearGradient(
    0,
    geom.headCenter.y - 17,
    0,
    geom.headCenter.y + 17
  );
  headGrad.addColorStop(0, coatLight);
  headGrad.addColorStop(1, coatMain);
  ctx.beginPath();
  ctx.ellipse(
    geom.headCenter.x,
    geom.headCenter.y,
    17.8,
    16.8,
    0,
    0,
    Math.PI * 2
  );
  ctx.fillStyle = headGrad;
  ctx.fill();

  if (bobo.mouthOpen > 0.08 || bobo.tongueOut > 0.08) {
    ctx.beginPath();
    ctx.ellipse(
      geom.headCenter.x + 13.5 * f,
      geom.headCenter.y + 7.8 + bobo.mouthOpen * 2,
      6.8,
      3.8,
      0,
      0,
      Math.PI * 2
    );
    ctx.fillStyle = coatEarOuter;
    ctx.fill();

    if (bobo.tongueOut > 0.08) {
      ctx.beginPath();
      ctx.moveTo(geom.headCenter.x + 13 * f, geom.headCenter.y + 6.5);
      ctx.quadraticCurveTo(
        geom.headCenter.x + (17 + bobo.tongueOut * 5) * f,
        geom.headCenter.y + 11 + bobo.tongueOut * 4.5,
        geom.headCenter.x + 11 * f,
        geom.headCenter.y + 10 + bobo.tongueOut * 3.5
      );
      ctx.closePath();
      ctx.fillStyle = tonguePink;
      ctx.fill();
    } else if (bobo.mouthOpen > 0.25) {
      ctx.beginPath();
      ctx.ellipse(
        geom.headCenter.x + 15 * f,
        geom.headCenter.y + 8,
        4.2,
        2.6,
        0,
        0,
        Math.PI * 2
      );
      ctx.fillStyle = palette.accentTerracotta;
      ctx.fill();
    }
  }

  ctx.beginPath();
  ctx.moveTo(geom.headCenter.x + 5 * f, geom.headCenter.y - 2.5);
  ctx.quadraticCurveTo(
    geom.headCenter.x + 22.5 * f,
    geom.headCenter.y - 2.5,
    geom.headCenter.x + 22 * f,
    geom.headCenter.y + 4.5
  );
  ctx.quadraticCurveTo(
    geom.headCenter.x + 20 * f,
    geom.headCenter.y + 10.2,
    geom.headCenter.x + 7 * f,
    geom.headCenter.y + 9.2
  );
  ctx.quadraticCurveTo(
    geom.headCenter.x + 2 * f,
    geom.headCenter.y + 5.5,
    geom.headCenter.x + 5 * f,
    geom.headCenter.y - 2.5
  );
  ctx.closePath();
  ctx.fillStyle = coatCream;
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(geom.headCenter.x + 10.5 * f, geom.headCenter.y + 6.2);
  ctx.quadraticCurveTo(
    geom.headCenter.x + 15 * f,
    geom.headCenter.y + 8.4,
    geom.headCenter.x + 18.5 * f,
    geom.headCenter.y + 5.8
  );
  ctx.strokeStyle = coatEarInner;
  ctx.lineWidth = 1.3;
  ctx.lineCap = 'round';
  ctx.stroke();

  ctx.beginPath();
  ctx.ellipse(
    geom.headCenter.x + 21.5 * f,
    geom.headCenter.y + 1.2,
    3.9,
    2.9,
    0,
    0,
    Math.PI * 2
  );
  ctx.fillStyle = noseInk;
  ctx.fill();

  ctx.save();
  ctx.globalAlpha = 0.75;
  ctx.beginPath();
  ctx.ellipse(
    geom.headCenter.x + 22.2 * f,
    geom.headCenter.y + 0.3,
    1.4,
    0.8,
    0,
    0,
    Math.PI * 2
  );
  ctx.fillStyle = '#FFFDF9';
  ctx.fill();
  ctx.restore();

  if (bobo.happyEyes) {
    ctx.beginPath();
    ctx.ellipse(
      geom.headCenter.x + 9.5 * f,
      geom.headCenter.y + 3.4,
      4.2,
      2.4,
      0,
      0,
      Math.PI * 2
    );
    ctx.fillStyle = blushPink;
    ctx.fill();
  }

  ctx.beginPath();
  ctx.moveTo(
    geom.headCenter.x + 3.8 * f,
    geom.headCenter.y - 7.8 - bobo.browLift * 1.4
  );
  ctx.quadraticCurveTo(
    geom.headCenter.x + 8.2 * f,
    geom.headCenter.y - 10.2 - bobo.browLift * 1.8,
    geom.headCenter.x + 12.2 * f,
    geom.headCenter.y - 7.6 - bobo.browLift * 0.6
  );
  ctx.strokeStyle = coatEarInner;
  ctx.lineWidth = 1.6;
  ctx.lineCap = 'round';
  ctx.stroke();

  if (bobo.happyEyes) {
    ctx.beginPath();
    ctx.moveTo(geom.headCenter.x + 4.4 * f, geom.headCenter.y - 2.6);
    ctx.quadraticCurveTo(
      geom.headCenter.x + 8.4 * f,
      geom.headCenter.y - 7.4,
      geom.headCenter.x + 12.2 * f,
      geom.headCenter.y - 2.6
    );
    ctx.strokeStyle = noseInk;
    ctx.lineWidth = 2.3;
    ctx.lineCap = 'round';
    ctx.stroke();
  } else if (bobo.blink > 0.72) {
    ctx.beginPath();
    ctx.moveTo(geom.headCenter.x + 4.8 * f, geom.headCenter.y - 3.4);
    ctx.lineTo(geom.headCenter.x + 11.6 * f, geom.headCenter.y - 3.4);
    ctx.strokeStyle = noseInk;
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(
      geom.headCenter.x + 8.2 * f,
      geom.headCenter.y - 3.6,
      3.7,
      0,
      Math.PI * 2
    );
    ctx.fillStyle = '#FFFDF9';
    ctx.fill();

    ctx.beginPath();
    ctx.arc(
      geom.headCenter.x + 8.2 * f + geom.pupilOffset.x,
      geom.headCenter.y - 3.6 + geom.pupilOffset.y,
      3.1,
      0,
      Math.PI * 2
    );
    ctx.fillStyle = noseInk;
    ctx.fill();

    ctx.beginPath();
    ctx.arc(
      geom.headCenter.x + 9.2 * f + geom.pupilOffset.x * 0.5,
      geom.headCenter.y - 4.7 + geom.pupilOffset.y * 0.5,
      1.15,
      0,
      Math.PI * 2
    );
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();

    ctx.save();
    ctx.globalAlpha = 0.8;
    ctx.beginPath();
    ctx.arc(
      geom.headCenter.x + 7.1 * f + geom.pupilOffset.x * 0.5,
      geom.headCenter.y - 2.5 + geom.pupilOffset.y * 0.5,
      0.55,
      0,
      Math.PI * 2
    );
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();

  ctx.save();
  ctx.translate(geom.earPivot.x, geom.earPivot.y);
  ctx.rotate((geom.earAngleDeg * Math.PI) / 180);
  ctx.translate(-geom.earPivot.x, -geom.earPivot.y);

  ctx.beginPath();
  ctx.moveTo(geom.earPivot.x - 3 * f, geom.earPivot.y - 1);
  ctx.quadraticCurveTo(
    geom.earPivot.x - 13 * f,
    geom.earPivot.y + 8,
    geom.earPivot.x - 9 * f,
    geom.earPivot.y + 21
  );
  ctx.quadraticCurveTo(
    geom.earPivot.x - 2 * f,
    geom.earPivot.y + 25,
    geom.earPivot.x + 3.5 * f,
    geom.earPivot.y + 18
  );
  ctx.quadraticCurveTo(
    geom.earPivot.x + 5 * f,
    geom.earPivot.y + 7,
    geom.earPivot.x - 3 * f,
    geom.earPivot.y - 1
  );
  ctx.closePath();
  ctx.fillStyle = coatEarOuter;
  ctx.fill();

  ctx.save();
  ctx.globalAlpha = 0.55;
  ctx.beginPath();
  ctx.moveTo(geom.earPivot.x - 3 * f, geom.earPivot.y + 3);
  ctx.quadraticCurveTo(
    geom.earPivot.x - 8 * f,
    geom.earPivot.y + 11,
    geom.earPivot.x - 5.5 * f,
    geom.earPivot.y + 18
  );
  ctx.strokeStyle = coatEarInner;
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();
  ctx.restore();

  if (prop === 'crate') {
    drawRoundedRectPath(ctx, 54, 64, 120, 98, 14);
    ctx.strokeStyle = isDark ? '#65756B' : '#968973';
    ctx.lineWidth = 2.6;
    ctx.stroke();

    const doorRightX = 174 + crateDoorOpen * 34;
    ctx.beginPath();
    ctx.moveTo(174, 68);
    ctx.lineTo(doorRightX, 68 + crateDoorOpen * 5);
    ctx.lineTo(doorRightX, 160 - crateDoorOpen * 4);
    ctx.lineTo(174, 160);
    ctx.closePath();
    ctx.fillStyle = isDark
      ? 'rgba(63, 164, 123, 0.08)'
      : 'rgba(29, 91, 67, 0.06)';
    ctx.fill();
    ctx.lineJoin = 'round';
    ctx.strokeStyle = palette.accentForest;
    ctx.lineWidth = 2.6;
    ctx.stroke();

    ctx.save();
    ctx.globalAlpha = 0.75;
    ctx.lineWidth = 1.6;
    for (const hy of [94, 126]) {
      ctx.beginPath();
      ctx.moveTo(174, hy);
      ctx.lineTo(doorRightX, hy);
      ctx.stroke();
    }
    ctx.restore();

    ctx.save();
    ctx.font = '700 9.5px system-ui, -apple-system, sans-serif';
    ctx.fillStyle = palette.inkMuted;
    ctx.textAlign = 'center';
    ctx.fillText('OPEN-DOOR THRESHOLD', 114, 180);
    ctx.restore();
  }

  if (leash.visible) {
    const leashStartX = geom.collar.x + 5 * f;
    const leashStartY = geom.collar.y + 4;
    const leashMidX = (leashStartX + leash.handX) / 2;
    const leashMidY =
      (leashStartY + leash.handY) / 2 +
      leash.slack * 44 +
      (1 - leash.slack) * 1.5;

    ctx.beginPath();
    ctx.moveTo(leashStartX, leashStartY);
    ctx.quadraticCurveTo(leashMidX, leashMidY, leash.handX, leash.handY);
    ctx.strokeStyle = leash.tensionAlert
      ? palette.accentTerracotta
      : palette.accentForest;
    ctx.lineWidth = leash.tensionAlert ? 3.5 : 2.7;
    ctx.lineCap = 'round';
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(leashStartX, leashStartY, 2.5, 0, Math.PI * 2);
    ctx.fillStyle = '#C89648';
    ctx.fill();

    if (leash.showOneFootGauge) {
      const bx1 = leashStartX + 10;
      const bx2 = leash.handX - 10;
      const by = Math.max(leashStartY, leash.handY) + 18;
      const mid = (bx1 + bx2) / 2;

      ctx.save();
      ctx.globalAlpha = 0.94;
      ctx.strokeStyle = palette.accentTerracottaInk;
      ctx.lineWidth = 1.5;
      ctx.lineCap = 'round';

      ctx.beginPath();
      ctx.moveTo(bx1, by - 3);
      ctx.lineTo(bx1, by + 3);
      ctx.moveTo(bx2, by - 3);
      ctx.lineTo(bx2, by + 3);
      ctx.stroke();

      ctx.setLineDash([3, 3]);
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(bx1, by);
      ctx.lineTo(bx2, by);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.font = '800 9px system-ui, -apple-system, sans-serif';
      ctx.fillStyle = palette.accentTerracottaInk;
      ctx.textAlign = 'center';
      ctx.fillText('1 FT STEADY LEASH', mid, by + 12);
      ctx.restore();
    }
  }

  if (noHandsIcon) {
    ctx.save();
    ctx.globalAlpha = noHandsIcon.opacity * 0.92;
    ctx.translate(noHandsIcon.x, noHandsIcon.y);

    ctx.beginPath();
    ctx.arc(0, 0, 13, 0, Math.PI * 2);
    ctx.fillStyle = palette.accentTerracottaTint;
    ctx.fill();
    ctx.strokeStyle = palette.accentTerracotta;
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.save();
    ctx.globalAlpha *= 0.75;
    drawRoundedRectPath(ctx, -4.5, -5, 9, 10, 3);
    ctx.fillStyle = palette.accentTerracottaInk;
    ctx.fill();
    ctx.restore();

    ctx.beginPath();
    ctx.moveTo(-9, -9);
    ctx.lineTo(9, 9);
    ctx.strokeStyle = palette.accentTerracotta;
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.restore();
  }

  if (hand.visible) {
    if (hand.item === 'kibble') {
      if (!hand.dropKibbleProgress || hand.dropKibbleProgress < 0.15) {
        ctx.beginPath();
        ctx.arc(hand.x - 13, hand.y + 4.5, 4.6, 0, Math.PI * 2);
        ctx.fillStyle = palette.accentOchre;
        ctx.fill();
        ctx.strokeStyle = '#6D4310';
        ctx.lineWidth = 0.8;
        ctx.stroke();
      }
      if (
        typeof hand.dropKibbleProgress === 'number' &&
        hand.dropKibbleProgress >= 0.06 &&
        hand.dropKibbleProgress < 0.96
      ) {
        const kx = lerp(
          hand.x - 13,
          geom.noseTip.x - 3 * f,
          hand.dropKibbleProgress
        );
        const ky =
          lerp(hand.y + 4.5, geom.noseTip.y + 4, hand.dropKibbleProgress) -
          Math.sin(hand.dropKibbleProgress * Math.PI) * 8;
        ctx.beginPath();
        ctx.arc(kx, ky, 4.2, 0, Math.PI * 2);
        ctx.fillStyle = palette.accentOchre;
        ctx.fill();
      }
    }

    if (hand.item === 'toy') {
      ctx.save();
      const pivotX = hand.x - 8;
      const pivotY = hand.y;
      ctx.translate(pivotX, pivotY);
      ctx.rotate(((hand.toyWiggleDeg ?? 0) * Math.PI) / 180);
      ctx.translate(-pivotX, -pivotY);

      ctx.beginPath();
      ctx.moveTo(hand.x - 38, hand.y + 2);
      ctx.quadraticCurveTo(hand.x - 22, hand.y - 4, hand.x - 8, hand.y + 1);
      ctx.strokeStyle = palette.accentOchre;
      ctx.lineWidth = 8.5;
      ctx.lineCap = 'round';
      ctx.stroke();

      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = palette.accentForest;
      ctx.lineWidth = 3.2;
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.beginPath();
      ctx.arc(hand.x - 39, hand.y + 2, 5.8, 0, Math.PI * 2);
      ctx.fillStyle = palette.accentForest;
      ctx.fill();

      ctx.beginPath();
      ctx.arc(hand.x - 9, hand.y + 1, 4.8, 0, Math.PI * 2);
      ctx.fillStyle = palette.accentForest;
      ctx.fill();
      ctx.restore();
    }

    if (hand.item === 'open-calm') {
      ctx.save();
      ctx.globalAlpha = 0.55;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.arc(hand.x - 6, hand.y + 2, 18, 0, Math.PI * 2);
      ctx.strokeStyle = palette.accentForest;
      ctx.lineWidth = 1.3;
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    const armOriginX = STAGE_VIEW_W + 14;
    const armOriginY = Math.min(168, Math.max(82, hand.y + 20));

    ctx.beginPath();
    ctx.moveTo(armOriginX, armOriginY);
    ctx.quadraticCurveTo(
      (armOriginX + hand.x) / 2 + 12,
      (armOriginY + hand.y) / 2 - 4,
      hand.x + 12,
      hand.y - 1
    );
    ctx.strokeStyle = palette.accentForest;
    ctx.lineWidth = 16;
    ctx.lineCap = 'round';
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(hand.x + 11, hand.y - 8);
    ctx.lineTo(hand.x + 11, hand.y + 7);
    ctx.strokeStyle = coatCream;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.stroke();

    ctx.save();
    ctx.translate(hand.x, hand.y);
    ctx.rotate((hand.wristAngleDeg * Math.PI) / 180);

    if (PALM_PATH_2D) {
      ctx.fillStyle = skinMain;
      ctx.fill(PALM_PATH_2D);
      ctx.strokeStyle = skinStroke;
      ctx.lineWidth = 1;
      ctx.stroke(PALM_PATH_2D);
    } else {
      ctx.beginPath();
      ctx.moveTo(10, -6);
      ctx.quadraticCurveTo(1, -8, -5, -4);
      ctx.quadraticCurveTo(-9, 1, -4, 7);
      ctx.quadraticCurveTo(3, 9, 10, 5);
      ctx.closePath();
      ctx.fillStyle = skinMain;
      ctx.fill();
      ctx.strokeStyle = skinStroke;
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    ctx.lineCap = 'round';
    if (hand.item === 'open-calm') {
      ctx.beginPath();
      ctx.moveTo(-3, -4);
      ctx.lineTo(-16, -3);
      ctx.strokeStyle = skinShade;
      ctx.lineWidth = 3.8;
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(-4, -0.5);
      ctx.lineTo(-18, 1);
      ctx.strokeStyle = skinMain;
      ctx.lineWidth = 4;
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(-3, 3.5);
      ctx.lineTo(-15, 5);
      ctx.strokeStyle = skinMain;
      ctx.lineWidth = 3.8;
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(2, 5);
      ctx.quadraticCurveTo(-3, 9, -8, 8);
      ctx.strokeStyle = skinShade;
      ctx.lineWidth = 3.8;
      ctx.stroke();
    } else if (hand.item === 'kibble') {
      ctx.beginPath();
      ctx.moveTo(-3, -4);
      ctx.quadraticCurveTo(-10, -4, -13, 2);
      ctx.strokeStyle = skinMain;
      ctx.lineWidth = 4.2;
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(-1, 5);
      ctx.quadraticCurveTo(-8, 8, -12, 5.5);
      ctx.strokeStyle = skinShade;
      ctx.lineWidth = 4;
      ctx.stroke();
    } else {
      drawRoundedRectPath(ctx, -9, -5.5, 10.5, 11.5, 4.8);
      ctx.fillStyle = skinShade;
      ctx.fill();
      ctx.strokeStyle = skinStroke;
      ctx.lineWidth = 0.9;
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(1, -4);
      ctx.quadraticCurveTo(-5, -5, -7, -1);
      ctx.strokeStyle = skinMain;
      ctx.lineWidth = 3.8;
      ctx.stroke();
    }
    ctx.restore();
  }

  if (calmRing) {
    ctx.beginPath();
    ctx.arc(calmRing.x, calmRing.y, 20, 0, Math.PI * 2);
    ctx.fillStyle = palette.bgCard;
    ctx.fill();
    ctx.strokeStyle = palette.bgSubtleTrack;
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(
      calmRing.x,
      calmRing.y,
      20,
      -Math.PI / 2,
      -Math.PI / 2 + Math.PI * 2 * calmRing.progress
    );
    ctx.strokeStyle = palette.accentForest;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.stroke();

    ctx.font = '800 12px system-ui, -apple-system, sans-serif';
    ctx.fillStyle = palette.accentForestInk;
    ctx.textAlign = 'center';
    ctx.fillText(calmRing.label, calmRing.x, calmRing.y + 4);
  }

  if (speech && speech.scale > 0.05) {
    const burstBg =
      speech.tone === 'forest'
        ? palette.accentForest
        : speech.tone === 'terracotta'
          ? palette.accentTerracotta
          : palette.accentOchre;
    const sc = 0.72 + speech.scale * 0.28;

    ctx.save();
    ctx.globalAlpha = Math.min(1, speech.scale * 1.4);
    ctx.translate(speech.x, speech.y);
    ctx.scale(sc, sc);

    if (speech.celebrate) {
      ctx.save();
      ctx.globalAlpha *= 0.75;
      ctx.strokeStyle = burstBg;
      ctx.lineWidth = 2.2;
      ctx.lineCap = 'round';
      for (const [x1, y1, x2, y2] of [
        [-43, -12, -37, -8],
        [43, -12, 37, -8],
        [-44, 6, -38, 4],
        [44, 6, 38, 4],
        [0, -25, 0, -19],
      ]) {
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      }
      ctx.restore();
    }

    drawRoundedRectPath(ctx, -34, -15, 68, 30, 15);
    ctx.fillStyle = burstBg;
    ctx.fill();
    ctx.strokeStyle = isDark ? '#181D1A' : '#FFFDF9';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(-12, 13);
    ctx.lineTo(-4, 13);
    ctx.lineTo(-15, 21);
    ctx.closePath();
    ctx.fillStyle = burstBg;
    ctx.fill();

    ctx.font = '800 13.5px system-ui, -apple-system, sans-serif';
    ctx.fillStyle = '#FFFDF9';
    ctx.textAlign = 'center';
    ctx.fillText(speech.text, 0, 5);
    ctx.restore();
  }

  ctx.restore();
}
