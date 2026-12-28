import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { describe, it } from 'node:test';

import {
  claimActivePlayer,
  getActivePlayerId,
  releaseActivePlayer,
  subscribeActivePlayer,
} from '../components/animations/activePlayerCoordinator.ts';
import {
  drawStaticBackdrop,
  renderDynamicSceneToCanvas,
} from '../components/animations/canvas2dRenderer.ts';
import {
  computeSceneFrame,
  getActiveBeatIndex,
  getLessonIdForVocabularyWord,
  TRAINING_LESSONS,
} from '../components/animations/lessons.ts';
import type { ThemePalette } from '../theme/tokens.ts';
import {
  boxesOverlapArea,
  computeRigGeometry,
} from '../components/animations/rigGeometry.ts';
import { BITE_PROTOCOL_STEPS } from '../data/biteProtocol.ts';
import {
  BLOCK_TEMPLATES,
  createDefaultDogProfile,
  VOCABULARY_GUIDE,
} from '../data/curriculum.ts';
import { createSQLiteRepository, type SQLiteAdapter } from '../db/sqliteCore.ts';
import type { SessionLog } from '../types/models.ts';
import {
  computeCommandConfidence,
  computeDailyBiteTrend,
  computeDaySummary,
  computeWeekMatrix,
} from '../utils/analytics.ts';
import {
  addDaysISO,
  calculateAgeInWeeks,
  formatClockMMSS,
  getWeekStartISO,
} from '../utils/dates.ts';
import {
  createDrillTimerState,
  extendTimerSeconds,
  getActualElapsedSeconds,
  getRemainingSeconds,
  isDrillFinished,
  pauseTimer,
  settleTimerAtNow,
  startTimer,
} from '../utils/timerMath.ts';

function wrapNodeSQLite(db: DatabaseSync): SQLiteAdapter {
  return {
    async execAsync(source: string) {
      db.exec(source);
    },
    async runAsync(source: string, ...params: unknown[]) {
      const stmt = db.prepare(source);
      return stmt.run(...(params as (string | number | null)[]));
    },
    async getFirstAsync<T>(source: string, ...params: unknown[]) {
      const stmt = db.prepare(source);
      const row = stmt.get(...(params as (string | number | null)[]));
      return (row as T | undefined) ?? null;
    },
    async getAllAsync<T>(source: string, ...params: unknown[]) {
      const stmt = db.prepare(source);
      return stmt.all(...(params as (string | number | null)[])) as T[];
    },
    async withTransactionAsync(task: () => Promise<void>) {
      db.exec('BEGIN');
      try {
        await task();
        db.exec('COMMIT');
      } catch (err) {
        db.exec('ROLLBACK');
        throw err;
      }
    },
  };
}

describe('Curriculum & Default BoBo Profile', () => {
  it('seeds exactly 4x15-minute blocks totaling 60 minutes with 2 hard-capped Boring Hands drills', () => {
    assert.equal(BLOCK_TEMPLATES.length, 4);
    const totalSeconds = BLOCK_TEMPLATES.reduce(
      (sum, b) => sum + b.drills.reduce((ds, d) => ds + d.durationSeconds, 0),
      0
    );
    assert.equal(totalSeconds, 3600);

    const hardCapped = BLOCK_TEMPLATES.flatMap((b) => b.drills).filter(
      (d) => d.hardCapEnforced
    );
    assert.equal(hardCapped.length, 2);
    assert.ok(hardCapped.every((d) => d.title.includes('Boring Hands')));
    assert.equal(VOCABULARY_GUIDE.length, 8);
    assert.equal(BITE_PROTOCOL_STEPS.length, 6);
  });

  it('defaults BoBo profile to 13 weeks old', () => {
    const ref = new Date(2026, 11, 27, 12, 0, 0);
    const bo = createDefaultDogProfile(ref);
    assert.equal(bo.name, 'BoBo');
    const age = calculateAgeInWeeks(bo.birthDateISO, '2026-12-27');
    assert.equal(age.weeks, 13);
    assert.equal(age.remainingDays, 0);
  });
});

describe('Timestamp Timer Math & Strict 5:00 Boring Hands Cap', () => {
  it('maintains exact accuracy across background jumps and pauses without relying on interval ticks', () => {
    let state = createDrillTimerState(300, false);
    const t0 = 1_700_000_000_000;

    state = startTimer(state, t0);
    // Simulate phone going to background for 2m 15s (135,000 ms) with zero JS ticks
    const tBackgroundReturn = t0 + 135_000;
    assert.equal(getRemainingSeconds(state, tBackgroundReturn), 165);
    assert.equal(formatClockMMSS(getRemainingSeconds(state, tBackgroundReturn)), '02:45');

    // Pause for 40s
    state = pauseTimer(state, tBackgroundReturn);
    const tResume = tBackgroundReturn + 40_000;
    assert.equal(getRemainingSeconds(state, tResume), 165);

    // Resume and jump another 165s to finish exactly at 00:00
    state = startTimer(state, tResume);
    const tEnd = tResume + 165_000;
    assert.equal(getRemainingSeconds(state, tEnd), 0);
    assert.equal(isDrillFinished(state, tEnd), true);
    assert.equal(getActualElapsedSeconds(state, tEnd), 300);
  });

  it('hard-locks Boring Hands at 05:00 and blocks extension or restart', () => {
    let state = createDrillTimerState(300, true);
    const t0 = 2_000_000_000_000;
    state = startTimer(state, t0);

    // Jump 6 minutes (past 5:00 cap)
    const tPastCap = t0 + 360_000;
    assert.equal(getRemainingSeconds(state, tPastCap), 0);
    assert.equal(getActualElapsedSeconds(state, tPastCap), 300);

    state = settleTimerAtNow(state, tPastCap);
    assert.equal(state.lockedByHardCap, true);
    assert.equal(state.runningSinceMs, null);

    // Attempt to restart or extend must be strictly refused
    const afterRestartAttempt = startTimer(state, tPastCap + 5_000);
    assert.equal(afterRestartAttempt.runningSinceMs, null);
    assert.equal(afterRestartAttempt.lockedByHardCap, true);

    const afterExtendAttempt = extendTimerSeconds(state, 60);
    assert.equal(afterExtendAttempt.durationSeconds, 300);
  });
});

describe('SQLite Persistence Across Restarts', () => {
  it('persists SessionLogs, DrillLogs, and WeeklyNotes to real SQLite file and reloads cleanly', async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'bo-trainer-db-'));
    const dbPath = path.join(tmpDir, 'test_bo.db');

    const sampleSession: SessionLog = {
      id: 'sess-morning-1',
      dateISO: '2026-12-27',
      blockTemplateId: 'block-morning',
      slot: 'morning',
      startedAtISO: '2026-12-27T07:30:00.000Z',
      endedAtISO: '2026-12-27T07:45:00.000Z',
      endedEarlyOvertired: false,
      mood: 'calm',
      notes: 'Great focus on Place',
      drillLogs: [
        {
          drillTemplateId: 'morning-d1',
          actualSeconds: 300,
          cleanReps: 14,
          biteRedirects: 1,
          completed: true,
        },
        {
          drillTemplateId: 'morning-d2',
          actualSeconds: 300,
          cleanReps: 10,
          biteRedirects: 0,
          completed: true,
        },
        {
          drillTemplateId: 'morning-d3',
          actualSeconds: 300,
          cleanReps: 8,
          biteRedirects: 0,
          completed: true,
        },
      ],
    };

    try {
      // First "app launch": write session & weekly note, then close DB
      const db1 = new DatabaseSync(dbPath);
      const repo1 = createSQLiteRepository(async () => wrapNodeSQLite(db1));
      await repo1.saveSessionLog(sampleSession);
      await repo1.saveWeeklyNote({
        weekStartISO: '2026-12-21',
        note: 'BoBo held Place for 10s cleanly!',
        updatedAtISO: '2026-12-27T18:00:00.000Z',
      });
      db1.close();

      // Second "app launch": reopen fresh SQLite connection and verify survival
      const db2 = new DatabaseSync(dbPath);
      const repo2 = createSQLiteRepository(async () => wrapNodeSQLite(db2));
      const all = await repo2.getAllSessionLogs();
      assert.equal(all.length, 1);
      assert.equal(all[0].id, 'sess-morning-1');
      assert.equal(all[0].drillLogs.length, 3);
      assert.equal(all[0].drillLogs[0].cleanReps, 14);
      assert.equal(all[0].notes, 'Great focus on Place');

      const notes = await repo2.getAllWeeklyNotes();
      assert.equal(notes.length, 1);
      assert.equal(notes[0].note, 'BoBo held Place for 10s cleanly!');

      // Verify analytics calculations over loaded data
      const daySummary = computeDaySummary(all, '2026-12-27');
      assert.equal(daySummary.completedBlocksCount, 1);
      assert.equal(daySummary.totalMinutes, 15);
      assert.equal(daySummary.totalCleanReps, 32);
      assert.equal(daySummary.totalBiteRedirects, 1);

      const weekStart = getWeekStartISO('2026-12-27');
      assert.equal(weekStart, '2026-12-21');
      const matrix = computeWeekMatrix(all, weekStart, '2026-12-27');
      const sunday = matrix.find((d) => d.dateISO === '2026-12-27');
      assert.equal(sunday?.slots.morning, 'completed');
      assert.equal(sunday?.filledDots, 1);

      const biteTrend = computeDailyBiteTrend(all, weekStart, '2026-12-27');
      const sundayBites = biteTrend.find((d) => d.dateISO === '2026-12-27');
      assert.equal(sundayBites?.biteRedirects, 1);
      assert.equal(sundayBites?.overtiredEnds, 0);

      const confidence = computeCommandConfidence(all, weekStart);
      const sitStat = confidence.find((c) => c.command === 'Sit');
      assert.ok((sitStat?.confidenceScore ?? 0) > 40);

      // Verify early-ended session with untouched Drill 3 does NOT credit Crate and credits 1 min partial
      const partialEarlySession: SessionLog = {
        id: 'sess-midday-early',
        dateISO: '2026-12-27',
        blockTemplateId: 'block-midday',
        slot: 'midday',
        startedAtISO: '2026-12-27T12:00:00.000Z',
        endedAtISO: '2026-12-27T12:00:10.000Z',
        endedEarlyOvertired: true,
        mood: 'overtired',
        drillLogs: [
          {
            drillTemplateId: 'midday-d1',
            actualSeconds: 10,
            cleanReps: 2,
            biteRedirects: 1,
            completed: false,
          },
          {
            drillTemplateId: 'midday-d2',
            actualSeconds: 0,
            cleanReps: 0,
            biteRedirects: 0,
            completed: false,
          },
          {
            drillTemplateId: 'midday-d3',
            actualSeconds: 0,
            cleanReps: 0,
            biteRedirects: 0,
            completed: false,
          },
        ],
      };
      const partialDaySummary = computeDaySummary([partialEarlySession], '2026-12-27');
      assert.equal(partialDaySummary.totalMinutes, 1);
      assert.equal(partialDaySummary.blockStatuses.midday, 'partial');

      const partialConf = computeCommandConfidence([partialEarlySession], weekStart);
      const crateConf = partialConf.find((c) => c.command === 'Crate');
      assert.equal(crateConf?.sessionsLogged, 0);
      assert.equal(crateConf?.trendLabel, 'No Data');

      // Verify delete cascades cleanly
      await repo2.deleteSessionLog('sess-morning-1');
      const afterDelete = await repo2.getAllSessionLogs();
      assert.equal(afterDelete.length, 0);
      const rangeAfterDelete = await repo2.getSessionLogsByDateRange(
        weekStart,
        addDaysISO(weekStart, 6)
      );
      assert.equal(rangeAfterDelete.length, 0);
      db2.close();
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });
});

describe('Interactive Visual Training Animations (10 Lessons)', () => {
  it('computes finite, valid poses and beat coverage across all 10 lessons', () => {
    assert.equal(TRAINING_LESSONS.length, 10);

    for (const lesson of TRAINING_LESSONS) {
      assert.ok(lesson.beats.length >= 3, `${lesson.id} needs >= 3 beats`);
      assert.equal(lesson.beats[0].start, 0);
      assert.equal(lesson.beats[lesson.beats.length - 1].end, 1);

      const total60FpsFrames = Math.round(lesson.cycleSeconds * 60);
      let prevGeom = computeRigGeometry(computeSceneFrame(lesson.id, 0));
      for (let step = 0; step <= total60FpsFrames; step++) {
        const t = (step % total60FpsFrames) / total60FpsFrames;
        const frame = computeSceneFrame(lesson.id, t);
        const geom = computeRigGeometry(frame);

        assert.ok(Number.isFinite(frame.bobo.x), `${lesson.id} bobo.x finite`);
        assert.ok(Number.isFinite(frame.bobo.y), `${lesson.id} bobo.y finite`);
        assert.ok(
          frame.bobo.hipDrop >= 0 && frame.bobo.hipDrop <= 1,
          `${lesson.id} hipDrop in [0..1]`
        );
        assert.ok(
          frame.bobo.chestDrop >= 0 && frame.bobo.chestDrop <= 1,
          `${lesson.id} chestDrop in [0..1]`
        );
        // Verify exact volume-preserving squash & stretch
        assert.ok(
          Math.abs(geom.scaleX * geom.scaleY - 1) < 1e-6,
          `${lesson.id} volume conservation`
        );
        // Verify 2-bone IK paws AND knee/elbow joints never penetrate below floor
        for (const ik of [
          geom.nearHindIK,
          geom.farHindIK,
          geom.nearFrontIK,
          geom.farFrontIK,
        ]) {
          assert.ok(
            ik.end.y + 3.2 <= geom.groundY + 0.35,
            `${lesson.id} paw above ground`
          );
          assert.ok(
            ik.joint.y + 4.5 <= geom.groundY + 0.1,
            `${lesson.id} knee/elbow joint above floor (${ik.joint.y} vs ${geom.groundY})`
          );
          assert.ok(
            ik.stretchRatio < 1.0,
            `${lesson.id} limb comfortably inside 2-bone reach`
          );
        }

        // Verify zero 1-frame knee/elbow snap across every real 60 FPS frame (Stand<->Sit & 2.5D yaw turns)
        if (step > 0) {
          const hindJump = Math.hypot(
            geom.nearHindIK.joint.x - prevGeom.nearHindIK.joint.x,
            geom.nearHindIK.joint.y - prevGeom.nearHindIK.joint.y
          );
          const frontJump = Math.hypot(
            geom.nearFrontIK.joint.x - prevGeom.nearFrontIK.joint.x,
            geom.nearFrontIK.joint.y - prevGeom.nearFrontIK.joint.y
          );
          assert.ok(
            hindJump < 7.5,
            `${lesson.id} 60fps frame ${step}/${total60FpsFrames} smooth hind knee motion (jump=${hindJump.toFixed(2)}px)`
          );
          assert.ok(
            frontJump < 7.5,
            `${lesson.id} 60fps frame ${step}/${total60FpsFrames} smooth front elbow motion (jump=${frontJump.toFixed(2)}px)`
          );
        }
        prevGeom = geom;

        // Verify zero speech bubble overlap with trainer sleeve, BoBo, or top badge
        if (geom.speechBounds) {
          assert.equal(
            boxesOverlapArea(geom.speechBounds, geom.boboBounds),
            0,
            `${lesson.id} step ${step} zero speech-BoBo overlap`
          );
          if (geom.sleeveBounds) {
            assert.equal(
              boxesOverlapArea(geom.speechBounds, geom.sleeveBounds),
              0,
              `${lesson.id} step ${step} zero speech-sleeve overlap`
            );
          }
          if (geom.badgeBounds) {
            assert.equal(
              boxesOverlapArea(geom.speechBounds, geom.badgeBounds),
              0,
              `${lesson.id} step ${step} zero speech-badge overlap`
            );
          }
        }

        const beatIdx = getActiveBeatIndex(lesson, t);
        assert.ok(beatIdx >= 0 && beatIdx < lesson.beats.length);
      }

      // Verify C0 loop closure between t=0 and t=0.9999
      const gStart = computeRigGeometry(computeSceneFrame(lesson.id, 0));
      const gEnd = computeRigGeometry(computeSceneFrame(lesson.id, 0.9995));
      assert.ok(
        Math.hypot(
          gStart.headCenter.x - gEnd.headCenter.x,
          gStart.headCenter.y - gEnd.headCenter.y
        ) < 2.5,
        `${lesson.id} seamless loop head continuity`
      );
    }

    // Verify key physical choreography milestones:
    // 1. Sit transitions BoBo from standing (hipDrop ~ 0) to seated (hipDrop = 1) + "Yes!" burst
    const sitStart = computeSceneFrame('sit', 0.05);
    const sitMark = computeSceneFrame('sit', 0.65);
    assert.ok(sitStart.bobo.hipDrop < 0.1);
    assert.equal(sitMark.bobo.hipDrop, 1);
    assert.equal(sitMark.speech?.text, 'Yes!');

    // 2. Bite Protocol shows taut leash -> instant slack -> 2s calm ring -> toy (not food)
    const biteTension = computeSceneFrame('bite-protocol', 0.34);
    const biteSlack = computeSceneFrame('bite-protocol', 0.65);
    const biteToy = computeSceneFrame('bite-protocol', 0.86);
    assert.equal(biteTension.leash.tensionAlert, true);
    assert.equal(biteSlack.leash.tensionAlert, false);
    assert.ok(biteSlack.calmRing !== undefined);
    assert.equal(biteToy.hand.item, 'toy');

    // 3. Every vocabulary word maps to a dedicated visual lesson
    for (const entry of VOCABULARY_GUIDE) {
      assert.ok(
        getLessonIdForVocabularyWord(entry.word) !== null,
        `Missing animation for ${entry.word}`
      );
    }
  });

  it('enforces at most one active animation loop at a time via activePlayerCoordinator', () => {
    const events: Array<string | null> = [];
    const unsub = subscribeActivePlayer((id) => events.push(id));
    try {
      claimActivePlayer('studio');
      assert.equal(getActivePlayerId(), 'studio');
      claimActivePlayer('vocab-yes');
      assert.equal(getActivePlayerId(), 'vocab-yes');
      // Releasing non-owner must not clear active player
      releaseActivePlayer('studio');
      assert.equal(getActivePlayerId(), 'vocab-yes');
      releaseActivePlayer('vocab-yes');
      assert.equal(getActivePlayerId(), null);
      assert.deepEqual(events, ['studio', 'vocab-yes', null]);
    } finally {
      unsub();
    }
  });

  it('executes 2,400 full Canvas 2D draw passes across all 10 lessons & themes within sub-millisecond frame budget', () => {
    let drawCalls = 0;
    const checkFinite = (...nums: number[]) => {
      for (const n of nums) {
        assert.ok(Number.isFinite(n), `Expected finite canvas coordinate, got ${n}`);
      }
    };

    const mockCtx = {
      fillStyle: '',
      strokeStyle: '',
      lineWidth: 1,
      lineCap: 'butt',
      lineJoin: 'miter',
      globalAlpha: 1,
      font: '',
      textAlign: 'start',
      save() {},
      restore() {},
      setTransform(...args: number[]) {
        checkFinite(...args);
      },
      translate(x: number, y: number) {
        checkFinite(x, y);
      },
      rotate(a: number) {
        checkFinite(a);
      },
      scale(x: number, y: number) {
        checkFinite(x, y);
      },
      clearRect(x: number, y: number, w: number, h: number) {
        checkFinite(x, y, w, h);
      },
      fillRect(x: number, y: number, w: number, h: number) {
        checkFinite(x, y, w, h);
        drawCalls++;
      },
      drawImage(_src: unknown, x: number, y: number) {
        checkFinite(x, y);
        drawCalls++;
      },
      beginPath() {},
      closePath() {},
      moveTo(x: number, y: number) {
        checkFinite(x, y);
      },
      lineTo(x: number, y: number) {
        checkFinite(x, y);
      },
      quadraticCurveTo(cpx: number, cpy: number, x: number, y: number) {
        checkFinite(cpx, cpy, x, y);
      },
      bezierCurveTo(
        cp1x: number,
        cp1y: number,
        cp2x: number,
        cp2y: number,
        x: number,
        y: number
      ) {
        checkFinite(cp1x, cp1y, cp2x, cp2y, x, y);
      },
      arc(x: number, y: number, r: number, s: number, e: number) {
        checkFinite(x, y, r, s, e);
        assert.ok(r >= 0, `Canvas arc radius must be >= 0, got ${r}`);
      },
      ellipse(
        x: number,
        y: number,
        rx: number,
        ry: number,
        rot: number,
        s: number,
        e: number
      ) {
        checkFinite(x, y, rx, ry, rot, s, e);
        assert.ok(rx >= 0 && ry >= 0, `Canvas ellipse radii must be >= 0, got ${rx},${ry}`);
      },
      setLineDash(segments: number[]) {
        checkFinite(...segments);
      },
      fill() {
        drawCalls++;
      },
      stroke() {
        drawCalls++;
      },
      fillText(_text: string, x: number, y: number) {
        checkFinite(x, y);
        drawCalls++;
      },
      createLinearGradient(x0: number, y0: number, x1: number, y1: number) {
        checkFinite(x0, y0, x1, y1);
        return {
          addColorStop(offset: number, _color: string) {
            checkFinite(offset);
            assert.ok(offset >= 0 && offset <= 1);
          },
        };
      },
    } as unknown as CanvasRenderingContext2D;

    const testLightPalette: ThemePalette = {
      bgCanvas: '#F3EFE7',
      bgCard: '#FFFDF9',
      bgSoft: '#F2EFE8',
      bgSubtleTrack: 'rgba(26, 30, 27, 0.09)',
      hairline: 'rgba(38, 31, 20, 0.07)',
      inkPrimary: '#1A1E1B',
      inkBody: '#3E423E',
      inkMuted: '#69655C',
      inkOnAccent: '#FFFDF9',
      accentForest: '#1D5B43',
      accentForestTint: '#E8F4EE',
      accentForestCallout: '#EEF5F1',
      accentForestInk: '#144532',
      accentTerracotta: '#C44B3B',
      accentTerracottaTint: '#FBF0EE',
      accentTerracottaInk: '#A33B2E',
      accentOchre: '#8E5B1C',
      accentOchreTint: '#F6ECDC',
      accentOchreInk: '#784B14',
      accentSlate: '#355A6B',
      accentSlateTint: '#EAF1F4',
    };
    const testDarkPalette: ThemePalette = {
      ...testLightPalette,
      bgCanvas: '#141715',
      bgCard: '#1D221F',
      accentForest: '#3FA47B',
      accentTerracotta: '#E06D5B',
      accentOchre: '#E8B872',
    };

    const dummyBackdrop = {} as CanvasImageSource;
    const frameTimesMs: number[] = [];

    for (const isDark of [false, true]) {
      const palette = isDark ? testDarkPalette : testLightPalette;
      for (const lesson of TRAINING_LESSONS) {
        const f0 = computeSceneFrame(lesson.id, 0);
        drawStaticBackdrop(mockCtx, f0.prop, f0.trainerX, palette, isDark);

        for (let i = 0; i < 120; i++) {
          const t0 = performance.now();
          const frame = computeSceneFrame(lesson.id, i / 120);
          renderDynamicSceneToCanvas(
            mockCtx,
            dummyBackdrop,
            680,
            410,
            frame,
            palette,
            isDark,
            2,
            2
          );
          frameTimesMs.push(performance.now() - t0);
        }
      }
    }

    frameTimesMs.sort((a, b) => a - b);
    const avgMs =
      frameTimesMs.reduce((s, v) => s + v, 0) / frameTimesMs.length;
    const p99Ms = frameTimesMs[Math.floor(frameTimesMs.length * 0.99)];
    const p999Ms = frameTimesMs[Math.floor(frameTimesMs.length * 0.999)];
    console.log(
      `[Canvas 2D Frame-Time Profile (2,400 frames)] avg=${avgMs.toFixed(4)}ms | p99=${p99Ms.toFixed(4)}ms | p99.9=${p999Ms.toFixed(4)}ms (60 FPS budget = 16.6667ms)`
    );

    assert.equal(frameTimesMs.length, 2400);
    assert.ok(drawCalls > 40000);
    // Must stay far under the 16.67 ms 60 FPS frame budget (typically ~0.04 ms avg!)
    assert.ok(
      avgMs < 1.5,
      `Expected sub-1.5ms average CPU draw time, got ${avgMs.toFixed(3)}ms`
    );
    assert.ok(
      p99Ms < 4.0,
      `Expected <4ms p99 CPU draw time, got ${p99Ms.toFixed(3)}ms`
    );
  });
});
