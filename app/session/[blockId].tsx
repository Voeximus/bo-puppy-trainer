import { Ionicons } from '@expo/vector-icons';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AppState,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { DrillTimer } from '@/src/components/DrillTimer';
import { getBlockTemplateById } from '@/src/data/curriculum';
import { useAppStore } from '@/src/store/useAppStore';
import { Colors, Radii, Spacing, TouchTarget } from '@/src/theme/tokens';
import type { DrillLog, SessionLog, SessionMood } from '@/src/types/models';
import { toLocalDateISO } from '@/src/utils/dates';
import {
  playTrainingChime,
  triggerHardCapHaptic,
  triggerLightHaptic,
  triggerSuccessHaptic,
} from '@/src/utils/feedback';
import {
  createDrillTimerState,
  type DrillTimerState,
  getActualElapsedSeconds,
  getProgressRatio,
  getRemainingSeconds,
  isDrillFinished,
  pauseTimer,
  settleTimerAtNow,
  startTimer,
} from '@/src/utils/timerMath';

const KEEP_AWAKE_TAG = 'puppy-training-session';

export default function SessionRunnerScreen() {
  const { blockId } = useLocalSearchParams<{ blockId: string }>();
  const block = useMemo(
    () => getBlockTemplateById(String(blockId ?? '')),
    [blockId]
  );

  const profile = useAppStore((s) => s.profile);
  const preferences = useAppStore((s) => s.preferences);
  const saveSession = useAppStore((s) => s.saveSession);
  const openBiteProtocol = useAppStore((s) => s.openBiteProtocol);
  const setActiveSessionBiteCallback = useAppStore(
    (s) => s.setActiveSessionBiteCallback
  );

  const startedAtRef = useRef<string>(new Date().toISOString());

  const [drillIndex, setDrillIndex] = useState(0);
  const [drillLogs, setDrillLogs] = useState<DrillLog[]>(() =>
    block
      ? block.drills.map((d) => ({
          drillTemplateId: d.id,
          actualSeconds: 0,
          cleanReps: 0,
          biteRedirects: 0,
          completed: false,
        }))
      : []
  );

  const currentDrill = block?.drills[drillIndex];

  const [timerState, setTimerState] = useState<DrillTimerState>(() =>
    createDrillTimerState(
      currentDrill?.durationSeconds ?? 300,
      currentDrill?.hardCapEnforced ?? false
    )
  );
  const [nowMs, setNowMs] = useState(() => Date.now());

  // Completion / Post-block wrap-up state
  const [phase, setPhase] = useState<'active' | 'summary'>('active');
  const [endedEarlyOvertired, setEndedEarlyOvertired] = useState(false);
  const [selectedMood, setSelectedMood] = useState<SessionMood>('calm');
  const [sessionNotes, setSessionNotes] = useState('');
  const [saving, setSaving] = useState(false);

  // Guard so completion chime fires once per drill index
  const alertedDrillIndexRef = useRef<number | null>(null);

  // Keep screen awake during active training blocks on iOS/Android
  useEffect(() => {
    if (Platform.OS === 'web' || !preferences.keepAwakeEnabled || phase !== 'active') {
      return;
    }
    activateKeepAwakeAsync(KEEP_AWAKE_TAG).catch(() => {});
    return () => {
      deactivateKeepAwake(KEEP_AWAKE_TAG).catch(() => {});
    };
  }, [preferences.keepAwakeEnabled, phase]);

  // Register bite-redirect quick-log callback so the global Bite Protocol modal logs right into this drill
  const incrementBiteRedirect = useCallback(() => {
    triggerLightHaptic(preferences);
    setDrillLogs((prev) =>
      prev.map((log, idx) =>
        idx === drillIndex
          ? { ...log, biteRedirects: log.biteRedirects + 1 }
          : log
      )
    );
  }, [drillIndex, preferences]);

  useEffect(() => {
    if (phase === 'active') {
      setActiveSessionBiteCallback(incrementBiteRedirect);
    } else {
      setActiveSessionBiteCallback(null);
    }
    return () => setActiveSessionBiteCallback(null);
  }, [incrementBiteRedirect, phase, setActiveSessionBiteCallback]);

  // Timestamp-driven tick + AppState foreground sync
  const handleTickSync = useCallback(() => {
    const currentNow = Date.now();
    setNowMs(currentNow);

    setTimerState((prev) => {
      if (prev.runningSinceMs === null) return prev;
      if (isDrillFinished(prev, currentNow)) {
        return settleTimerAtNow(prev, currentNow);
      }
      return prev;
    });
  }, []);

  useEffect(() => {
    if (phase !== 'active' || timerState.runningSinceMs === null) {
      return;
    }
    const interval = setInterval(handleTickSync, 250);
    return () => clearInterval(interval);
  }, [phase, timerState.runningSinceMs, handleTickSync]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        handleTickSync();
      }
    });
    return () => sub.remove();
  }, [handleTickSync]);

  // Fire chime + haptic the moment a drill hits 00:00 (including hard-cap lock on Boring Hands)
  const finished = isDrillFinished(timerState, nowMs);
  useEffect(() => {
    if (phase !== 'active' || !currentDrill || !finished) return;
    if (alertedDrillIndexRef.current === drillIndex) return;

    alertedDrillIndexRef.current = drillIndex;

    if (currentDrill.hardCapEnforced) {
      playTrainingChime('hardCap', preferences);
      triggerHardCapHaptic(preferences);
    } else if (block && drillIndex === block.drills.length - 1) {
      playTrainingChime('complete', preferences);
      triggerSuccessHaptic(preferences);
    } else {
      playTrainingChime('interval', preferences);
      triggerSuccessHaptic(preferences);
    }
  }, [finished, phase, currentDrill, drillIndex, block, preferences]);

  const remainingSeconds = getRemainingSeconds(timerState, nowMs);
  const progressRatio = getProgressRatio(timerState, nowMs);
  const isRunning = timerState.runningSinceMs !== null && !finished;
  const currentLog = drillLogs[drillIndex];

  const commitCurrentDrillSnapshot = useCallback(
    (markCompleted: boolean): DrillLog[] => {
      const currentNow = Date.now();
      const elapsed = getActualElapsedSeconds(timerState, currentNow);
      const nextLogs = drillLogs.map((log, idx) =>
        idx === drillIndex
          ? {
              ...log,
              actualSeconds: Math.max(log.actualSeconds, elapsed),
              completed: markCompleted || elapsed >= (currentDrill?.durationSeconds ?? 300),
            }
          : log
      );
      setDrillLogs(nextLogs);
      return nextLogs;
    },
    [timerState, drillLogs, drillIndex, currentDrill]
  );

  const handleToggleStartPause = () => {
    if (timerState.lockedByHardCap) {
      // Strict 5-minute cap on Boring Hands locks restart/extension
      triggerHardCapHaptic(preferences);
      return;
    }
    const currentNow = Date.now();
    setNowMs(currentNow);
    triggerLightHaptic(preferences);
    setTimerState((prev) =>
      prev.runningSinceMs !== null
        ? pauseTimer(prev, currentNow)
        : startTimer(prev, currentNow)
    );
  };

  const handleIncrementCleanRep = () => {
    triggerLightHaptic(preferences);
    setDrillLogs((prev) =>
      prev.map((log, idx) =>
        idx === drillIndex ? { ...log, cleanReps: log.cleanReps + 1 } : log
      )
    );
  };

  const handleAdvanceDrill = () => {
    if (!block) return;
    triggerLightHaptic(preferences);
    const updatedLogs = commitCurrentDrillSnapshot(true);

    if (drillIndex + 1 < block.drills.length) {
      const nextIndex = drillIndex + 1;
      const nextDrill = block.drills[nextIndex];
      alertedDrillIndexRef.current = null;
      setDrillIndex(nextIndex);
      setNowMs(Date.now());
      setTimerState(
        createDrillTimerState(nextDrill.durationSeconds, nextDrill.hardCapEnforced)
      );
    } else {
      // All 3 drills finished
      setDrillLogs(updatedLogs);
      setEndedEarlyOvertired(false);
      setSelectedMood('calm');
      setPhase('summary');
      playTrainingChime('complete', preferences);
      triggerSuccessHaptic(preferences);
    }
  };

  const handleEndEarlyOvertired = () => {
    triggerHardCapHaptic(preferences);
    const currentNow = Date.now();
    setTimerState((prev) => pauseTimer(prev, currentNow));
    commitCurrentDrillSnapshot(false);
    setEndedEarlyOvertired(true);
    setSelectedMood('overtired');
    setPhase('summary');
  };

  const handleSaveSession = async () => {
    if (!block || saving) return;
    setSaving(true);
    try {
      const now = new Date();
      const session: SessionLog = {
        id: `sess-${block.slot}-${Date.now()}`,
        dateISO: toLocalDateISO(now),
        blockTemplateId: block.id,
        slot: block.slot,
        startedAtISO: startedAtRef.current,
        endedAtISO: now.toISOString(),
        endedEarlyOvertired,
        mood: selectedMood,
        drillLogs,
        notes: sessionNotes.trim() || undefined,
      };
      await saveSession(session);
      triggerSuccessHaptic(preferences);
      router.replace('/(tabs)');
    } finally {
      setSaving(false);
    }
  };

  if (!block || !currentDrill) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.notFoundWrap}>
          <Text style={styles.notFoundTitle}>Training block not found</Text>
          <Pressable
            onPress={() => router.back()}
            style={styles.primaryActionBtn}
          >
            <Text style={styles.primaryActionText}>Back to Today</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  // POST-BLOCK SUMMARY & MOOD RATING VIEW
  if (phase === 'summary') {
    const totalSeconds = drillLogs.reduce((s, d) => s + d.actualSeconds, 0);
    const totalCleanReps = drillLogs.reduce((s, d) => s + d.cleanReps, 0);
    const totalBiteRedirects = drillLogs.reduce((s, d) => s + d.biteRedirects, 0);
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;

    return (
      <SafeAreaView style={styles.safeArea}>
        <ScrollView
          contentContainerStyle={styles.summaryScroll}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.summaryHeader}>
            <View
              style={[
                styles.summaryIconBadge,
                endedEarlyOvertired && styles.summaryIconBadgeAmber,
              ]}
            >
              <Ionicons
                name={endedEarlyOvertired ? 'bed' : 'checkmark-done'}
                size={28}
                color={endedEarlyOvertired ? Colors.amberDark : Colors.primaryDark}
              />
            </View>
            <Text style={styles.summaryTitle}>
              {endedEarlyOvertired
                ? `Ended Early — Crate Nap Time`
                : `${block.title} Complete!`}
            </Text>
            <Text style={styles.summarySubtitle}>
              {endedEarlyOvertired
                ? `Partial credit logged. Great judgment stopping before ${profile.name} escalated.`
                : `Nice work with ${profile.name}. Pick a quick mood rating to save to your weekly tracker.`}
            </Text>
          </View>

          {endedEarlyOvertired && (
            <View style={styles.cratePromptCard}>
              <Text style={styles.cratePromptTitle}>Immediate Crate Nap Protocol</Text>
              <Text style={styles.cratePromptBody}>
                1. Keep the house leash on and walk {profile.name} calmly to the crate.{'\n'}
                2. Offer a safe chew or frozen Kong inside — zero scolding.{'\n'}
                3. Let {profile.name} sleep deeply; overtired puppies bite hardest.
              </Text>
            </View>
          )}

          <View style={styles.statsRow}>
            <View style={styles.statBox}>
              <Text style={styles.statValue}>
                {mins}:{String(secs).padStart(2, '0')}
              </Text>
              <Text style={styles.statLabel}>Trained</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={styles.statValue}>{totalCleanReps}</Text>
              <Text style={styles.statLabel}>Clean Reps</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={styles.statValue}>{totalBiteRedirects}</Text>
              <Text style={styles.statLabel}>Redirects</Text>
            </View>
          </View>

          <Text style={styles.sectionHeading}>How was {profile.name}?</Text>
          <View style={styles.moodRow}>
            {(
              [
                {
                  key: 'calm',
                  label: 'Calm',
                  icon: 'leaf-outline',
                  desc: 'Focused & responsive',
                },
                {
                  key: 'distracted',
                  label: 'Distracted',
                  icon: 'eye-outline',
                  desc: 'Needed extra lures',
                },
                {
                  key: 'overtired',
                  label: 'Overtired',
                  icon: 'moon-outline',
                  desc: 'Mouthy / needs crate',
                },
              ] as const
            ).map((item) => {
              const active = selectedMood === item.key;
              return (
                <Pressable
                  key={item.key}
                  onPress={() => {
                    triggerLightHaptic(preferences);
                    setSelectedMood(item.key);
                  }}
                  style={[
                    styles.moodCard,
                    active && styles.moodCardActive,
                    active && item.key === 'overtired' && styles.moodCardAmber,
                  ]}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: active }}
                >
                  <Ionicons
                    name={item.icon}
                    size={22}
                    color={
                      active
                        ? item.key === 'overtired'
                          ? Colors.amberDark
                          : Colors.primaryDark
                        : Colors.inkSecondary
                    }
                  />
                  <Text
                    style={[
                      styles.moodLabel,
                      active && styles.moodLabelActive,
                    ]}
                  >
                    {item.label}
                  </Text>
                  <Text style={styles.moodDesc}>{item.desc}</Text>
                </Pressable>
              );
            })}
          </View>

          <Text style={styles.sectionHeading}>Quick Note (Optional)</Text>
          <TextInput
            value={sessionNotes}
            onChangeText={setSessionNotes}
            placeholder="e.g., Soft mouth on Boring Hands, held Place for 8s..."
            placeholderTextColor={Colors.inkMuted}
            multiline
            style={styles.noteInput}
          />

          <Pressable
            onPress={handleSaveSession}
            disabled={saving}
            style={({ pressed }) => [
              styles.saveBtn,
              pressed && styles.pressed,
            ]}
            accessibilityRole="button"
            accessibilityLabel="Save Session"
          >
            <Ionicons name="checkmark-circle" size={22} color={Colors.white} />
            <Text style={styles.saveBtnText}>
              {saving ? 'Saving...' : 'Save Session & Finish'}
            </Text>
          </Pressable>
        </ScrollView>
      </SafeAreaView>
    );
  }

  // ACTIVE GUIDED 3x5-MINUTE SESSION VIEW
  const rewardBadgeLabel =
    currentDrill.rewardType === 'food'
      ? block.usesMealKibble
        ? `${block.windowLabel} Kibble`
        : 'Food Reward'
      : currentDrill.rewardType === 'toy'
        ? 'Active Toy Reward'
        : 'Wear-Down Chew';

  const isLastDrill = drillIndex === block.drills.length - 1;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      {/* Top Bar: Close + Block Name + 1-Tap Bite Protocol */}
      <View style={styles.topBar}>
        <Pressable
          onPress={() => router.back()}
          style={styles.backBtn}
          accessibilityRole="button"
          accessibilityLabel="Exit session back to Today"
        >
          <Ionicons name="chevron-back" size={22} color={Colors.ink} />
          <Text style={styles.backText}>Today</Text>
        </Pressable>

        <Text style={styles.topTitle} numberOfLines={1}>
          {block.title}
        </Text>

        <Pressable
          onPress={() => openBiteProtocol(incrementBiteRedirect)}
          style={({ pressed }) => [
            styles.biteQuickBtn,
            pressed && styles.pressed,
          ]}
          accessibilityRole="button"
          accessibilityLabel="Open 6-step Bite Protocol"
        >
          <Ionicons name="alert-circle" size={16} color={Colors.white} />
          <Text style={styles.biteQuickText}>Bite</Text>
        </Pressable>
      </View>

      {/* Upper Glanceable Area: Timer + Live Cue Card */}
      <ScrollView
        style={styles.upperScroll}
        contentContainerStyle={styles.upperContent}
        showsVerticalScrollIndicator={false}
      >
        <DrillTimer
          remainingSeconds={remainingSeconds}
          progressRatio={progressRatio}
          drillIndex={drillIndex}
          totalDrills={block.drills.length}
          isRunning={isRunning}
          hardCapEnforced={currentDrill.hardCapEnforced}
          lockedByHardCap={timerState.lockedByHardCap}
          isDrillComplete={finished}
        />

        {/* Live Cue Card */}
        <View style={styles.cueCard}>
          <View style={styles.cueHeader}>
            <Text style={styles.drillTitle}>{currentDrill.title}</Text>
            <View style={styles.cueTagsRow}>
              {currentDrill.targetCommands.map((cmd) => (
                <View key={cmd} style={styles.cmdChip}>
                  <Text style={styles.cmdChipText}>{cmd}</Text>
                </View>
              ))}
              <View style={styles.rewardChip}>
                <Text style={styles.rewardChipText}>{rewardBadgeLabel}</Text>
              </View>
            </View>
          </View>

          <View style={styles.markerBox}>
            <Text style={styles.markerLabel}>MARKER TIMING</Text>
            <Text style={styles.markerText}>{currentDrill.markerTiming}</Text>
          </View>

          <View style={styles.bulletsList}>
            {currentDrill.cueWordNotes.map((note, idx) => (
              <View key={idx} style={styles.bulletRow}>
                <View style={styles.bulletDot} />
                <Text style={styles.bulletText}>{note}</Text>
              </View>
            ))}
          </View>
        </View>
      </ScrollView>

      {/* Lower Thumb-Zone Dock: Always anchored in bottom half for 1-handed operation */}
      <View style={styles.thumbDock}>
        {/* Quick Rep & Bite Redirect Counters */}
        <View style={styles.counterRow}>
          <Pressable
            onPress={handleIncrementCleanRep}
            style={({ pressed }) => [
              styles.counterBtn,
              styles.cleanRepBtn,
              pressed && styles.pressed,
            ]}
            accessibilityRole="button"
            accessibilityLabel={`Log clean rep. Currently ${currentLog?.cleanReps ?? 0}`}
          >
            <View style={styles.counterLabelRow}>
              <Ionicons name="add-circle" size={20} color={Colors.primaryDark} />
              <Text style={styles.cleanRepText}>Clean Rep</Text>
            </View>
            <View style={styles.countBadgeGreen}>
              <Text style={styles.countBadgeGreenText}>
                {currentLog?.cleanReps ?? 0}
              </Text>
            </View>
          </Pressable>

          <Pressable
            onPress={incrementBiteRedirect}
            style={({ pressed }) => [
              styles.counterBtn,
              styles.biteRepBtn,
              pressed && styles.pressed,
            ]}
            accessibilityRole="button"
            accessibilityLabel={`Log bite redirect. Currently ${currentLog?.biteRedirects ?? 0}`}
          >
            <View style={styles.counterLabelRow}>
              <Ionicons name="hand-left" size={19} color={Colors.dangerDark} />
              <Text style={styles.biteRepText}>Bite Redirect</Text>
            </View>
            <View style={styles.countBadgeRed}>
              <Text style={styles.countBadgeRedText}>
                {currentLog?.biteRedirects ?? 0}
              </Text>
            </View>
          </Pressable>
        </View>

        {/* Transport Controls: Pause/Start + Next/Skip Drill */}
        <View style={styles.transportRow}>
          {timerState.lockedByHardCap ? (
            <View style={styles.lockedCapBox}>
              <Ionicons name="lock-closed" size={18} color={Colors.dangerDark} />
              <Text style={styles.lockedCapText}>5:00 Cap Locked</Text>
            </View>
          ) : (
            <Pressable
              onPress={handleToggleStartPause}
              style={({ pressed }) => [
                styles.primaryActionBtn,
                isRunning && styles.pauseBtn,
                pressed && styles.pressed,
              ]}
              accessibilityRole="button"
              accessibilityLabel={isRunning ? 'Pause timer' : 'Start timer'}
            >
              <Ionicons
                name={isRunning ? 'pause' : 'play'}
                size={20}
                color={Colors.white}
              />
              <Text style={styles.primaryActionText}>
                {isRunning
                  ? 'Pause'
                  : timerState.accumulatedElapsedMs > 0
                    ? 'Resume'
                    : 'Start 5:00'}
              </Text>
            </Pressable>
          )}

          <Pressable
            onPress={handleAdvanceDrill}
            style={({ pressed }) => [
              styles.nextBtn,
              (finished || timerState.lockedByHardCap) && styles.nextBtnHighlighted,
              pressed && styles.pressed,
            ]}
            accessibilityRole="button"
            accessibilityLabel={isLastDrill ? 'Finish block' : 'Skip to next drill'}
          >
            <Text
              style={[
                styles.nextBtnText,
                (finished || timerState.lockedByHardCap) &&
                  styles.nextBtnTextHighlighted,
              ]}
            >
              {isLastDrill
                ? 'Finish Block'
                : finished || timerState.lockedByHardCap
                  ? 'Next Drill →'
                  : 'Skip Drill →'}
            </Text>
          </Pressable>
        </View>

        {/* End Early — Overtired (Crate) */}
        <Pressable
          onPress={handleEndEarlyOvertired}
          style={({ pressed }) => [
            styles.overtiredBtn,
            pressed && styles.pressed,
          ]}
          accessibilityRole="button"
          accessibilityLabel="End Early, Overtired, move Bo to Crate"
        >
          <Ionicons name="moon" size={16} color={Colors.amberDark} />
          <Text style={styles.overtiredBtnText}>
            End Early — Overtired (Crate)
          </Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.canvas,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: TouchTarget.min,
    minWidth: 74,
    paddingRight: 8,
  },
  backText: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.ink,
  },
  topTitle: {
    flex: 1,
    textAlign: 'center',
    fontSize: 16,
    fontWeight: '800',
    color: Colors.ink,
  },
  biteQuickBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    backgroundColor: Colors.danger,
    minHeight: TouchTarget.min,
    paddingHorizontal: 14,
    borderRadius: Radii.pill,
  },
  biteQuickText: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.white,
  },
  upperScroll: {
    flex: 1,
  },
  upperContent: {
    padding: Spacing.md,
    gap: Spacing.md,
    paddingBottom: Spacing.lg,
  },
  cueCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.lg,
    gap: Spacing.md,
  },
  cueHeader: {
    gap: Spacing.sm,
  },
  drillTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.ink,
    lineHeight: 24,
  },
  cueTagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  cmdChip: {
    backgroundColor: Colors.primarySoft,
    borderWidth: 1,
    borderColor: Colors.primaryBorder,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radii.pill,
  },
  cmdChipText: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.primaryDark,
  },
  rewardChip: {
    backgroundColor: Colors.amberSoft,
    borderWidth: 1,
    borderColor: Colors.amberBorder,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radii.pill,
  },
  rewardChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.amberDark,
  },
  markerBox: {
    backgroundColor: Colors.canvas,
    borderLeftWidth: 4,
    borderLeftColor: Colors.primary,
    borderRadius: Radii.sm,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    gap: 3,
  },
  markerLabel: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.9,
    color: Colors.primary,
  },
  markerText: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.ink,
    lineHeight: 20,
  },
  bulletsList: {
    gap: 8,
  },
  bulletRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 9,
  },
  bulletDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.primary,
    marginTop: 7,
  },
  bulletText: {
    flex: 1,
    fontSize: 14,
    color: Colors.inkSecondary,
    lineHeight: 20,
  },
  thumbDock: {
    backgroundColor: Colors.surface,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.md,
    gap: Spacing.sm,
  },
  counterRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  counterBtn: {
    flex: 1,
    minHeight: TouchTarget.comfortable,
    borderRadius: Radii.md,
    paddingHorizontal: Spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
  },
  counterLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  cleanRepBtn: {
    backgroundColor: Colors.primarySoft,
    borderColor: Colors.primaryBorder,
  },
  cleanRepText: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.primaryDark,
  },
  countBadgeGreen: {
    backgroundColor: Colors.primary,
    minWidth: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  countBadgeGreenText: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.white,
    fontVariant: ['tabular-nums'],
  },
  biteRepBtn: {
    backgroundColor: Colors.dangerSoft,
    borderColor: Colors.dangerBorder,
  },
  biteRepText: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.dangerDark,
  },
  countBadgeRed: {
    backgroundColor: Colors.danger,
    minWidth: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  countBadgeRedText: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.white,
    fontVariant: ['tabular-nums'],
  },
  transportRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  primaryActionBtn: {
    flex: 1.15,
    minHeight: TouchTarget.primary,
    borderRadius: Radii.md,
    backgroundColor: Colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  pauseBtn: {
    backgroundColor: Colors.slate,
  },
  primaryActionText: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.white,
  },
  lockedCapBox: {
    flex: 1.15,
    minHeight: TouchTarget.primary,
    borderRadius: Radii.md,
    backgroundColor: Colors.dangerSoft,
    borderWidth: 1,
    borderColor: Colors.dangerBorder,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  lockedCapText: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.dangerDark,
  },
  nextBtn: {
    flex: 1,
    minHeight: TouchTarget.primary,
    borderRadius: Radii.md,
    backgroundColor: Colors.surfaceSoft,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.sm,
  },
  nextBtnHighlighted: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  nextBtnText: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.ink,
  },
  nextBtnTextHighlighted: {
    color: Colors.white,
  },
  overtiredBtn: {
    minHeight: TouchTarget.min,
    borderRadius: Radii.md,
    backgroundColor: Colors.amberSoft,
    borderWidth: 1,
    borderColor: Colors.amberBorder,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  overtiredBtnText: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.amberDark,
  },
  pressed: {
    opacity: 0.84,
  },
  notFoundWrap: {
    flex: 1,
    padding: Spacing.xxl,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.lg,
  },
  notFoundTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.ink,
  },
  // Summary view
  summaryScroll: {
    padding: Spacing.xl,
    gap: Spacing.lg,
  },
  summaryHeader: {
    alignItems: 'center',
    gap: Spacing.sm,
  },
  summaryIconBadge: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: Colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  summaryIconBadgeAmber: {
    backgroundColor: Colors.amberSoft,
  },
  summaryTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: Colors.ink,
    textAlign: 'center',
  },
  summarySubtitle: {
    fontSize: 14,
    color: Colors.inkSecondary,
    textAlign: 'center',
    lineHeight: 20,
  },
  cratePromptCard: {
    backgroundColor: Colors.amberSoft,
    borderWidth: 1,
    borderColor: Colors.amberBorder,
    borderRadius: Radii.lg,
    padding: Spacing.lg,
    gap: 6,
  },
  cratePromptTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.amberDark,
  },
  cratePromptBody: {
    fontSize: 14,
    color: Colors.ink,
    lineHeight: 21,
  },
  statsRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  statBox: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radii.md,
    paddingVertical: Spacing.md,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 22,
    fontWeight: '800',
    color: Colors.ink,
    fontVariant: ['tabular-nums'],
  },
  statLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.inkMuted,
    marginTop: 2,
  },
  sectionHeading: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.ink,
  },
  moodRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  moodCard: {
    flex: 1,
    minHeight: 88,
    backgroundColor: Colors.surface,
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderRadius: Radii.md,
    padding: Spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  moodCardActive: {
    backgroundColor: Colors.primarySoft,
    borderColor: Colors.primary,
  },
  moodCardAmber: {
    backgroundColor: Colors.amberSoft,
    borderColor: Colors.amber,
  },
  moodLabel: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.ink,
  },
  moodLabelActive: {
    color: Colors.ink,
  },
  moodDesc: {
    fontSize: 11,
    color: Colors.inkMuted,
    textAlign: 'center',
  },
  noteInput: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radii.md,
    padding: Spacing.md,
    minHeight: 84,
    fontSize: 14,
    color: Colors.ink,
    textAlignVertical: 'top',
  },
  saveBtn: {
    minHeight: TouchTarget.primary,
    borderRadius: Radii.md,
    backgroundColor: Colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: Spacing.sm,
  },
  saveBtnText: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.white,
  },
});
