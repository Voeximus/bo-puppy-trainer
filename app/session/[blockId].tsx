import { Ionicons } from '@expo/vector-icons';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  AppState,
  LayoutAnimation,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  UIManager,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { DrillTimer } from '@/src/components/DrillTimer';
import { getBlockTemplateById } from '@/src/data/curriculum';
import { useAppStore } from '@/src/store/useAppStore';
import { Fonts, Radii, Spacing, TouchTarget } from '@/src/theme/tokens';
import { useTheme } from '@/src/theme/useTheme';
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

if (
  Platform.OS === 'android' &&
  UIManager.setLayoutAnimationEnabledExperimental
) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

const KEEP_AWAKE_TAG = 'puppy-training-session';

const CUE_KEYWORD_REGEX =
  /("Yes"|"No"|"Break"|"Crate"|Sit|Down|Place|Come|STRICT 5:00 CAP)/g;

function renderFormattedStep(
  text: string,
  boldColor: string
): React.ReactNode {
  const parts = text.split(CUE_KEYWORD_REGEX);
  return parts.map((part, idx) => {
    if (CUE_KEYWORD_REGEX.test(part)) {
      CUE_KEYWORD_REGEX.lastIndex = 0;
      return (
        <Text
          key={idx}
          style={{ fontFamily: Fonts.sansSemi, color: boldColor }}
        >
          {part}
        </Text>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

export default function SessionRunnerScreen() {
  const { blockId } = useLocalSearchParams<{ blockId: string }>();
  const block = useMemo(
    () => getBlockTemplateById(String(blockId ?? '')),
    [blockId]
  );

  const { palette, cardShadow, dockShadow } = useTheme();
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
  const [stepsExpanded, setStepsExpanded] = useState(true);

  // Tactile spring scales for Clean Rep & Redirect taps (240ms spring bounce)
  const cleanRepScale = useRef(new Animated.Value(1)).current;
  const redirectScale = useRef(new Animated.Value(1)).current;

  // Completion / Post-block wrap-up state
  const [phase, setPhase] = useState<'active' | 'summary'>('active');
  const [endedEarlyOvertired, setEndedEarlyOvertired] = useState(false);
  const [selectedMood, setSelectedMood] = useState<SessionMood>('calm');
  const [sessionNotes, setSessionNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const alertedDrillIndexRef = useRef<number | null>(null);

  const triggerSpringPop = useCallback((anim: Animated.Value) => {
    anim.setValue(0.95);
    Animated.spring(anim, {
      toValue: 1,
      friction: 5,
      tension: 220,
      useNativeDriver: true,
    }).start();
  }, []);

  // Keep screen awake during active training blocks on iOS/Android
  useEffect(() => {
    if (
      Platform.OS === 'web' ||
      !preferences.keepAwakeEnabled ||
      phase !== 'active'
    ) {
      return;
    }
    activateKeepAwakeAsync(KEEP_AWAKE_TAG).catch(() => {});
    return () => {
      deactivateKeepAwake(KEEP_AWAKE_TAG).catch(() => {});
    };
  }, [preferences.keepAwakeEnabled, phase]);

  // Register bite-redirect quick-log callback so the global Bite Help modal logs directly here
  const incrementBiteRedirect = useCallback(() => {
    triggerLightHaptic(preferences);
    triggerSpringPop(redirectScale);
    setDrillLogs((prev) =>
      prev.map((log, idx) =>
        idx === drillIndex
          ? { ...log, biteRedirects: log.biteRedirects + 1 }
          : log
      )
    );
  }, [drillIndex, preferences, redirectScale, triggerSpringPop]);

  useEffect(() => {
    if (phase === 'active') {
      setActiveSessionBiteCallback(incrementBiteRedirect);
    } else {
      setActiveSessionBiteCallback(null);
    }
    return () => setActiveSessionBiteCallback(null);
  }, [incrementBiteRedirect, phase, setActiveSessionBiteCallback]);

  // Timestamp-driven tick + AppState foreground sync (only re-renders when displayed second or completion changes!)
  const lastDisplayedSecRef = useRef<number>(-1);
  const handleTickSync = useCallback(() => {
    const currentNow = Date.now();

    setTimerState((prev) => {
      const nextSec = getRemainingSeconds(prev, currentNow);
      const done = isDrillFinished(prev, currentNow);
      if (nextSec !== lastDisplayedSecRef.current || done) {
        lastDisplayedSecRef.current = nextSec;
        setNowMs(currentNow);
      }
      if (prev.runningSinceMs === null) return prev;
      if (done) {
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

  // Fire chime + haptic once when a drill hits 00:00 (including hard-cap lock on Boring Hands)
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
  const hasStarted = timerState.accumulatedElapsedMs > 0 || isRunning;
  const currentLog = drillLogs[drillIndex];

  const animateLayout = () => {
    if (Platform.OS !== 'web') {
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    }
  };

  const commitCurrentDrillSnapshot = useCallback(
    (markCompleted: boolean): DrillLog[] => {
      const currentNow = Date.now();
      const elapsed = getActualElapsedSeconds(timerState, currentNow);
      const nextLogs = drillLogs.map((log, idx) =>
        idx === drillIndex
          ? {
              ...log,
              actualSeconds: Math.max(log.actualSeconds, elapsed),
              completed:
                markCompleted ||
                elapsed >= (currentDrill?.durationSeconds ?? 300),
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
      triggerHardCapHaptic(preferences);
      return;
    }
    const currentNow = Date.now();
    setNowMs(currentNow);
    triggerLightHaptic(preferences);

    const willStart = timerState.runningSinceMs === null;
    if (willStart && stepsExpanded) {
      // Gently auto-collapse session steps when active handling starts
      animateLayout();
      setStepsExpanded(false);
    }

    setTimerState((prev) =>
      prev.runningSinceMs !== null
        ? pauseTimer(prev, currentNow)
        : startTimer(prev, currentNow)
    );
  };

  const handleToggleSteps = () => {
    triggerLightHaptic(preferences);
    animateLayout();
    setStepsExpanded((prev) => !prev);
  };

  const handleIncrementCleanRep = () => {
    triggerLightHaptic(preferences);
    triggerSpringPop(cleanRepScale);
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
      animateLayout();
      setDrillIndex(nextIndex);
      setStepsExpanded(true);
      setNowMs(Date.now());
      setTimerState(
        createDrillTimerState(
          nextDrill.durationSeconds,
          nextDrill.hardCapEnforced
        )
      );
    } else {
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
      <SafeAreaView
        style={[styles.safeArea, { backgroundColor: palette.bgCanvas }]}
      >
        <View style={styles.notFoundWrap}>
          <Text style={[styles.notFoundTitle, { color: palette.inkPrimary }]}>
            Training block not found
          </Text>
          <Pressable
            onPress={() => router.back()}
            style={[
              styles.saveBtn,
              { backgroundColor: palette.accentForest, paddingHorizontal: 24 },
            ]}
          >
            <Text style={[styles.saveBtnText, { color: palette.inkOnAccent }]}>
              Back to Today
            </Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  // POST-BLOCK SUMMARY & MOOD RATING VIEW
  if (phase === 'summary') {
    const totalSeconds = drillLogs.reduce((s, d) => s + d.actualSeconds, 0);
    const totalCleanReps = drillLogs.reduce((s, d) => s + d.cleanReps, 0);
    const totalBiteRedirects = drillLogs.reduce(
      (s, d) => s + d.biteRedirects,
      0
    );
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;

    return (
      <SafeAreaView
        style={[styles.safeArea, { backgroundColor: palette.bgCanvas }]}
      >
        <ScrollView
          contentContainerStyle={styles.summaryScroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.summaryHeader}>
            <View
              style={[
                styles.summaryIconBadge,
                {
                  backgroundColor: endedEarlyOvertired
                    ? palette.accentOchreTint
                    : palette.accentForestTint,
                },
              ]}
            >
              <Ionicons
                name={endedEarlyOvertired ? 'moon' : 'checkmark-done'}
                size={26}
                color={
                  endedEarlyOvertired
                    ? palette.accentOchreInk
                    : palette.accentForest
                }
              />
            </View>
            <Text style={[styles.summaryTitle, { color: palette.inkPrimary }]}>
              {endedEarlyOvertired
                ? 'Ended Early — Crate Rest'
                : `${block.title} Complete`}
            </Text>
            <Text style={[styles.summarySubtitle, { color: palette.inkMuted }]}>
              {endedEarlyOvertired
                ? `Partial credit logged. Great catch stopping before ${profile.name} escalated.`
                : `Nice calm session with ${profile.name}. Rate how he felt to save to your weekly tracker.`}
            </Text>
          </View>

          {endedEarlyOvertired && (
            <View
              style={[
                styles.cratePromptCard,
                { backgroundColor: palette.accentOchreTint },
              ]}
            >
              <Text
                style={[
                  styles.cratePromptTitle,
                  { color: palette.accentOchreInk },
                ]}
              >
                Immediate Crate Nap Protocol
              </Text>
              <Text
                style={[styles.cratePromptBody, { color: palette.inkBody }]}
              >
                1. Keep the house leash on and walk {profile.name} calmly to the
                crate.{'\n'}
                2. Offer a safe chew or frozen Kong inside — zero scolding.
                {'\n'}
                3. Let {profile.name} sleep deeply; overtired puppies bite
                hardest.
              </Text>
            </View>
          )}

          <View
            style={[
              styles.statsCard,
              { backgroundColor: palette.bgCard },
              cardShadow,
            ]}
          >
            <View style={styles.statBox}>
              <Text style={[styles.statValue, { color: palette.inkPrimary }]}>
                {mins}:{String(secs).padStart(2, '0')}
              </Text>
              <Text style={[styles.statLabel, { color: palette.inkMuted }]}>
                Trained
              </Text>
            </View>
            <View
              style={[
                styles.statDivider,
                { backgroundColor: palette.hairline },
              ]}
            />
            <View style={styles.statBox}>
              <Text style={[styles.statValue, { color: palette.accentForest }]}>
                {totalCleanReps}
              </Text>
              <Text style={[styles.statLabel, { color: palette.inkMuted }]}>
                Clean Reps
              </Text>
            </View>
            <View
              style={[
                styles.statDivider,
                { backgroundColor: palette.hairline },
              ]}
            />
            <View style={styles.statBox}>
              <Text
                style={[
                  styles.statValue,
                  {
                    color:
                      totalBiteRedirects > 0
                        ? palette.accentTerracottaInk
                        : palette.inkPrimary,
                  },
                ]}
              >
                {totalBiteRedirects}
              </Text>
              <Text style={[styles.statLabel, { color: palette.inkMuted }]}>
                Redirects
              </Text>
            </View>
          </View>

          <View style={styles.summarySection}>
            <Text
              style={[styles.sectionEyebrow, { color: palette.inkMuted }]}
            >
              HOW WAS {profile.name.toUpperCase()}?
            </Text>
            <View style={styles.moodRow}>
              {(
                [
                  {
                    key: 'calm',
                    label: 'Calm',
                    icon: 'leaf-outline',
                    desc: 'Focused',
                  },
                  {
                    key: 'distracted',
                    label: 'Distracted',
                    icon: 'eye-outline',
                    desc: 'Extra lures',
                  },
                  {
                    key: 'overtired',
                    label: 'Overtired',
                    icon: 'moon-outline',
                    desc: 'Needs crate',
                  },
                ] as const
              ).map((item) => {
                const active = selectedMood === item.key;
                const activeBg =
                  item.key === 'overtired'
                    ? palette.accentOchreTint
                    : palette.accentForestTint;
                const activeInk =
                  item.key === 'overtired'
                    ? palette.accentOchreInk
                    : palette.accentForestInk;
                return (
                  <Pressable
                    key={item.key}
                    onPress={() => {
                      triggerLightHaptic(preferences);
                      setSelectedMood(item.key);
                    }}
                    style={[
                      styles.moodCard,
                      {
                        backgroundColor: active ? activeBg : palette.bgCard,
                      },
                      !active && cardShadow,
                    ]}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: active }}
                  >
                    <Ionicons
                      name={item.icon}
                      size={22}
                      color={active ? activeInk : palette.inkMuted}
                    />
                    <Text
                      style={[
                        styles.moodLabel,
                        { color: active ? activeInk : palette.inkPrimary },
                      ]}
                    >
                      {item.label}
                    </Text>
                    <Text style={[styles.moodDesc, { color: palette.inkMuted }]}>
                      {item.desc}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={styles.summarySection}>
            <Text
              style={[styles.sectionEyebrow, { color: palette.inkMuted }]}
            >
              QUICK NOTE (OPTIONAL)
            </Text>
            <TextInput
              value={sessionNotes}
              onChangeText={setSessionNotes}
              placeholder="e.g., Soft mouth on Boring Hands, held Place for 8s..."
              placeholderTextColor={palette.inkMuted}
              multiline
              style={[
                styles.noteInput,
                {
                  backgroundColor: palette.bgCard,
                  color: palette.inkPrimary,
                },
                cardShadow,
              ]}
            />
          </View>

          <Pressable
            onPress={handleSaveSession}
            disabled={saving}
            style={({ pressed }) => [
              styles.saveBtn,
              { backgroundColor: palette.accentForest },
              pressed && styles.pressed,
            ]}
            accessibilityRole="button"
            accessibilityLabel="Save Session"
          >
            <Ionicons
              name="checkmark-circle"
              size={20}
              color={palette.inkOnAccent}
            />
            <Text
              style={[styles.saveBtnText, { color: palette.inkOnAccent }]}
            >
              {saving ? 'Saving…' : 'Save Session & Finish'}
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
        ? 'Active Toy'
        : 'Wear-Down Chew';

  const isLastDrill = drillIndex === block.drills.length - 1;
  const isCapLocked = currentDrill.hardCapEnforced && timerState.lockedByHardCap;

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: palette.bgCanvas }]}
      edges={['top', 'bottom']}
    >
      {/* Quiet Top Bar: Soft < Today pill · Centered Block Title · Calm ● Bite Help pill */}
      <View style={styles.topBar}>
        <Pressable
          onPress={() => router.back()}
          style={({ pressed }) => [
            styles.backPill,
            { backgroundColor: palette.bgSoft },
            pressed && styles.pressed,
          ]}
          accessibilityRole="button"
          accessibilityLabel="Exit session back to Today"
        >
          <Ionicons name="chevron-back" size={18} color={palette.inkPrimary} />
          <Text style={[styles.backText, { color: palette.inkPrimary }]}>
            Today
          </Text>
        </Pressable>

        <Text
          style={[styles.topTitle, { color: palette.inkPrimary }]}
          numberOfLines={1}
        >
          {block.title}
        </Text>

        <Pressable
          onPress={() => openBiteProtocol(incrementBiteRedirect)}
          style={({ pressed }) => [
            styles.biteHelpPill,
            { backgroundColor: palette.accentTerracottaTint },
            pressed && styles.pressed,
          ]}
          accessibilityRole="button"
          accessibilityLabel="Open 6-step Bite Help Protocol"
        >
          <View
            style={[
              styles.biteHelpDot,
              { backgroundColor: palette.accentTerracotta },
            ]}
          />
          <Text
            style={[
              styles.biteHelpText,
              { color: palette.accentTerracottaInk },
            ]}
          >
            Bite Help
          </Text>
        </Pressable>
      </View>

      {/* Upper Glanceable Area: Sculptural Timer Hero + Coaching Card */}
      <ScrollView
        style={styles.upperScroll}
        contentContainerStyle={styles.upperContent}
        showsVerticalScrollIndicator={false}
      >
        <DrillTimer
          drillTitle={currentDrill.title}
          targetCommands={currentDrill.targetCommands}
          rewardLabel={rewardBadgeLabel}
          remainingSeconds={remainingSeconds}
          progressRatio={progressRatio}
          drillIndex={drillIndex}
          totalDrills={block.drills.length}
          isRunning={isRunning}
          hasStarted={hasStarted}
          hardCapEnforced={currentDrill.hardCapEnforced}
          lockedByHardCap={timerState.lockedByHardCap}
          isDrillComplete={finished}
        />

        {/* Coaching Card: Concentric Marker Callout + Auto-Collapsible Numbered Steps */}
        <View
          style={[
            styles.coachCard,
            { backgroundColor: palette.bgCard },
            cardShadow,
          ]}
        >
          {/* Full 16px concentric sage callout (no clipped left bar) */}
          <View
            style={[
              styles.markerCallout,
              { backgroundColor: palette.accentForestCallout },
            ]}
          >
            <View style={styles.markerEyebrowRow}>
              <View
                style={[
                  styles.markerDot,
                  { backgroundColor: palette.accentForest },
                ]}
              />
              <Text
                style={[
                  styles.markerEyebrow,
                  { color: palette.accentForestInk },
                ]}
              >
                MARKER TIMING · KEY RULE
              </Text>
            </View>
            <Text style={[styles.markerText, { color: palette.inkPrimary }]}>
              {currentDrill.markerTiming}
            </Text>
          </View>

          {isCapLocked && (
            <View
              style={[
                styles.statusNotice,
                { backgroundColor: palette.accentTerracottaTint },
              ]}
            >
              <Ionicons
                name="hand-left-outline"
                size={17}
                color={palette.accentTerracottaInk}
              />
              <Text
                style={[
                  styles.statusNoticeText,
                  { color: palette.accentTerracottaInk },
                ]}
              >
                5:00 cap reached — extension locked so {profile.name} finishes
                calm. Tap Next → when ready.
              </Text>
            </View>
          )}

          {!isCapLocked && finished && (
            <View
              style={[
                styles.statusNotice,
                { backgroundColor: palette.accentForestTint },
              ]}
            >
              <Ionicons
                name="checkmark-circle"
                size={17}
                color={palette.accentForestInk}
              />
              <Text
                style={[
                  styles.statusNoticeText,
                  { color: palette.accentForestInk },
                ]}
              >
                5 minutes complete — ready for{' '}
                {isLastDrill ? 'your wrap-up.' : 'the next drill.'}
              </Text>
            </View>
          )}

          {/* Auto-collapsible Session Steps */}
          <Pressable
            onPress={handleToggleSteps}
            style={styles.stepsToggleRow}
            accessibilityRole="button"
            accessibilityState={{ expanded: stepsExpanded }}
            accessibilityLabel={`Session Steps, ${currentDrill.cueWordNotes.length} steps`}
          >
            <Text
              style={[styles.stepsToggleTitle, { color: palette.inkPrimary }]}
            >
              Session Steps ({currentDrill.cueWordNotes.length})
            </Text>
            <View style={styles.stepsToggleRight}>
              <Text
                style={[styles.stepsToggleHint, { color: palette.inkMuted }]}
              >
                {stepsExpanded ? 'Hide' : 'Show'}
              </Text>
              <Ionicons
                name={stepsExpanded ? 'chevron-up' : 'chevron-down'}
                size={18}
                color={palette.inkMuted}
              />
            </View>
          </Pressable>

          {stepsExpanded && (
            <View style={styles.stepsList}>
              {currentDrill.cueWordNotes.map((note, idx) => (
                <View key={idx} style={styles.stepRow}>
                  <View
                    style={[
                      styles.stepNumCircle,
                      { backgroundColor: palette.bgSoft },
                    ]}
                  >
                    <Text
                      style={[
                        styles.stepNumText,
                        { color: palette.inkMuted },
                      ]}
                    >
                      {idx + 1}
                    </Text>
                  </View>
                  <Text style={[styles.stepText, { color: palette.inkBody }]}>
                    {renderFormattedStep(note, palette.inkPrimary)}
                  </Text>
                </View>
              ))}
            </View>
          )}
        </View>
      </ScrollView>

      {/* Adaptive One-Thumb Action Dock (Bottom Sheet Style, zero wireframe borders) */}
      <View
        style={[
          styles.thumbDock,
          { backgroundColor: palette.bgCard },
          dockShadow,
        ]}
      >
        {/* Row 1: Asymmetric 7 / 5 Rep & Redirect Counters */}
        <View style={styles.dockRow}>
          <Animated.View
            style={[
              styles.colSeven,
              { transform: [{ scale: cleanRepScale }] },
            ]}
          >
            <Pressable
              onPress={handleIncrementCleanRep}
              style={({ pressed }) => [
                styles.repBtn,
                {
                  backgroundColor: isRunning
                    ? palette.accentForest
                    : palette.accentForestTint,
                },
                pressed && styles.pressed,
              ]}
              accessibilityRole="button"
              accessibilityLabel={`Log clean rep. Currently ${currentLog?.cleanReps ?? 0}`}
            >
              <View style={styles.repLabelGroup}>
                <Ionicons
                  name="add"
                  size={20}
                  color={
                    isRunning ? palette.inkOnAccent : palette.accentForestInk
                  }
                />
                <Text
                  style={[
                    styles.repBtnText,
                    {
                      color: isRunning
                        ? palette.inkOnAccent
                        : palette.accentForestInk,
                    },
                  ]}
                >
                  Clean Rep
                </Text>
              </View>
              <View
                style={[
                  styles.repCountBadge,
                  {
                    backgroundColor: isRunning
                      ? 'rgba(255,253,249,0.22)'
                      : palette.accentForest,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.repCountText,
                    { color: palette.inkOnAccent },
                  ]}
                >
                  {currentLog?.cleanReps ?? 0}
                </Text>
              </View>
            </Pressable>
          </Animated.View>

          <Animated.View
            style={[
              styles.colFive,
              { transform: [{ scale: redirectScale }] },
            ]}
          >
            <Pressable
              onPress={incrementBiteRedirect}
              style={({ pressed }) => [
                styles.repBtn,
                { backgroundColor: palette.accentTerracottaTint },
                pressed && styles.pressed,
              ]}
              accessibilityRole="button"
              accessibilityLabel={`Log bite redirect. Currently ${currentLog?.biteRedirects ?? 0}`}
            >
              <Text
                style={[
                  styles.redirectText,
                  { color: palette.accentTerracottaInk },
                ]}
                numberOfLines={1}
              >
                Redirect
              </Text>
              <View
                style={[
                  styles.repCountBadge,
                  { backgroundColor: palette.accentTerracotta },
                ]}
              >
                <Text style={[styles.repCountText, { color: '#FFFDF9' }]}>
                  {currentLog?.biteRedirects ?? 0}
                </Text>
              </View>
            </Pressable>
          </Animated.View>
        </View>

        {/* Row 2: Asymmetric 8 / 4 Transport Controls (morphs calmly once running) */}
        <View style={styles.dockRow}>
          {isCapLocked ? (
            <View
              style={[
                styles.colEight,
                styles.transportBtn,
                { backgroundColor: palette.accentTerracottaTint },
              ]}
            >
              <Ionicons
                name="lock-closed"
                size={17}
                color={palette.accentTerracottaInk}
              />
              <Text
                style={[
                  styles.transportText,
                  { color: palette.accentTerracottaInk },
                ]}
              >
                5:00 Cap Reached
              </Text>
            </View>
          ) : (
            <Pressable
              onPress={handleToggleStartPause}
              style={({ pressed }) => [
                styles.colEight,
                styles.transportBtn,
                {
                  backgroundColor: isRunning
                    ? palette.bgSoft
                    : palette.accentForest,
                },
                pressed && styles.pressed,
              ]}
              accessibilityRole="button"
              accessibilityLabel={isRunning ? 'Pause timer' : 'Start timer'}
            >
              <Ionicons
                name={isRunning ? 'pause' : 'play'}
                size={18}
                color={isRunning ? palette.inkPrimary : palette.inkOnAccent}
              />
              <Text
                style={[
                  styles.transportText,
                  {
                    color: isRunning ? palette.inkPrimary : palette.inkOnAccent,
                  },
                ]}
              >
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
              styles.colFour,
              styles.transportBtn,
              {
                backgroundColor:
                  finished || isCapLocked
                    ? palette.accentForest
                    : palette.bgSoft,
              },
              pressed && styles.pressed,
            ]}
            accessibilityRole="button"
            accessibilityLabel={isLastDrill ? 'Finish block' : 'Skip to next drill'}
          >
            <Text
              style={[
                styles.transportText,
                {
                  color:
                    finished || isCapLocked
                      ? palette.inkOnAccent
                      : palette.inkPrimary,
                },
              ]}
            >
              {isLastDrill
                ? 'Finish'
                : finished || isCapLocked
                  ? 'Next →'
                  : 'Skip →'}
            </Text>
          </Pressable>
        </View>

        {/* Row 3: Calm, De-emphasized Compassionate Exit */}
        <Pressable
          onPress={handleEndEarlyOvertired}
          style={({ pressed }) => [
            styles.overtiredLink,
            pressed && styles.pressed,
          ]}
          accessibilityRole="button"
          accessibilityLabel="End Early, Overtired, Crate Rest"
        >
          <Ionicons name="moon-outline" size={14} color={palette.inkMuted} />
          <Text style={[styles.overtiredText, { color: palette.inkMuted }]}>
            End Early — Overtired (Crate Rest)
          </Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.sm,
    gap: Spacing.sm,
  },
  backPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    minHeight: 40,
    paddingLeft: 10,
    paddingRight: 14,
    borderRadius: Radii.pill,
  },
  backText: {
    fontFamily: Fonts.sansSemi,
    fontSize: 13.5,
  },
  topTitle: {
    flex: 1,
    textAlign: 'center',
    fontFamily: Fonts.sansSemi,
    fontSize: 15,
  },
  biteHelpPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 40,
    paddingHorizontal: 13,
    borderRadius: Radii.pill,
  },
  biteHelpDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  biteHelpText: {
    fontFamily: Fonts.sansSemi,
    fontSize: 13,
  },
  upperScroll: {
    flex: 1,
  },
  upperContent: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.xl,
    gap: Spacing.md,
  },
  coachCard: {
    borderRadius: Radii.card,
    padding: Spacing.lg,
    gap: Spacing.md,
  },
  markerCallout: {
    borderRadius: Radii.inner,
    padding: Spacing.lg,
    gap: 6,
  },
  markerEyebrowRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  markerDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  markerEyebrow: {
    fontFamily: Fonts.sansBold,
    fontSize: 11,
    letterSpacing: 0.9,
  },
  markerText: {
    fontFamily: Fonts.sansSemi,
    fontSize: 14.5,
    lineHeight: 21,
  },
  statusNotice: {
    borderRadius: Radii.inner,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm + 2,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  statusNoticeText: {
    flex: 1,
    fontFamily: Fonts.sansSemi,
    fontSize: 13,
    lineHeight: 19,
  },
  stepsToggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 44,
    paddingHorizontal: 4,
  },
  stepsToggleTitle: {
    fontFamily: Fonts.sansSemi,
    fontSize: 14,
  },
  stepsToggleRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  stepsToggleHint: {
    fontFamily: Fonts.sansMedium,
    fontSize: 12.5,
  },
  stepsList: {
    gap: 12,
    paddingHorizontal: 2,
    paddingBottom: 2,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  stepNumCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  stepNumText: {
    fontFamily: Fonts.sansBold,
    fontSize: 11.5,
    fontVariant: ['tabular-nums'],
  },
  stepText: {
    flex: 1,
    fontFamily: Fonts.sansRegular,
    fontSize: 13.8,
    lineHeight: 21,
  },
  // Adaptive One-Thumb Bottom Sheet Dock
  thumbDock: {
    borderTopLeftRadius: Radii.dock,
    borderTopRightRadius: Radii.dock,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.sm,
    gap: 10,
  },
  dockRow: {
    flexDirection: 'row',
    gap: 10,
  },
  colSeven: {
    flex: 7,
  },
  colFive: {
    flex: 5,
  },
  colEight: {
    flex: 8,
  },
  colFour: {
    flex: 4,
  },
  repBtn: {
    minHeight: TouchTarget.comfortable,
    borderRadius: Radii.inner,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  repLabelGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  repBtnText: {
    fontFamily: Fonts.sansBold,
    fontSize: 15,
  },
  redirectText: {
    fontFamily: Fonts.sansSemi,
    fontSize: 14,
  },
  repCountBadge: {
    minWidth: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 7,
  },
  repCountText: {
    fontFamily: Fonts.sansBold,
    fontSize: 13,
    fontVariant: ['tabular-nums'],
  },
  transportBtn: {
    minHeight: TouchTarget.comfortable,
    borderRadius: Radii.inner,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingHorizontal: Spacing.md,
  },
  transportText: {
    fontFamily: Fonts.sansBold,
    fontSize: 15,
  },
  overtiredLink: {
    minHeight: 42,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  overtiredText: {
    fontFamily: Fonts.sansMedium,
    fontSize: 13,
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
    fontFamily: Fonts.serifBold,
    fontSize: 20,
  },
  // Summary View
  summaryScroll: {
    padding: Spacing.xl,
    gap: Spacing.xl,
  },
  summaryHeader: {
    alignItems: 'center',
    gap: Spacing.sm,
    paddingTop: Spacing.sm,
  },
  summaryIconBadge: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  summaryTitle: {
    fontFamily: Fonts.serifBold,
    fontSize: 24,
    textAlign: 'center',
    letterSpacing: -0.3,
  },
  summarySubtitle: {
    fontFamily: Fonts.sansRegular,
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 21,
  },
  cratePromptCard: {
    borderRadius: Radii.card,
    padding: Spacing.xl,
    gap: 8,
  },
  cratePromptTitle: {
    fontFamily: Fonts.serifSemi,
    fontSize: 16,
  },
  cratePromptBody: {
    fontFamily: Fonts.sansRegular,
    fontSize: 14,
    lineHeight: 22,
  },
  statsCard: {
    borderRadius: Radii.card,
    paddingVertical: Spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
  },
  statBox: {
    flex: 1,
    alignItems: 'center',
    gap: 3,
  },
  statDivider: {
    width: 1,
    height: 36,
  },
  statValue: {
    fontFamily: Fonts.sansBold,
    fontSize: 22,
    fontVariant: ['tabular-nums'],
  },
  statLabel: {
    fontFamily: Fonts.sansMedium,
    fontSize: 12,
  },
  summarySection: {
    gap: Spacing.sm,
  },
  sectionEyebrow: {
    fontFamily: Fonts.sansBold,
    fontSize: 11,
    letterSpacing: 0.9,
    paddingHorizontal: 4,
  },
  moodRow: {
    flexDirection: 'row',
    gap: 10,
  },
  moodCard: {
    flex: 1,
    minHeight: 88,
    borderRadius: Radii.inner,
    padding: Spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  moodLabel: {
    fontFamily: Fonts.sansBold,
    fontSize: 14,
  },
  moodDesc: {
    fontFamily: Fonts.sansRegular,
    fontSize: 11.5,
  },
  noteInput: {
    borderRadius: Radii.card,
    padding: Spacing.lg,
    minHeight: 92,
    fontFamily: Fonts.sansRegular,
    fontSize: 14,
    textAlignVertical: 'top',
  },
  saveBtn: {
    minHeight: TouchTarget.primary,
    borderRadius: Radii.inner,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  saveBtnText: {
    fontFamily: Fonts.sansBold,
    fontSize: 15.5,
  },
});
