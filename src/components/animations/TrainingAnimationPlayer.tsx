import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from 'expo-router';
import React, {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  Animated,
  AppState,
  type GestureResponderEvent,
  type LayoutChangeEvent,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { useAppStore } from '@/src/store/useAppStore';
import { Fonts, Radii, Spacing } from '@/src/theme/tokens';
import { useTheme } from '@/src/theme/useTheme';
import { triggerLightHaptic } from '@/src/utils/feedback';
import {
  claimActivePlayer,
  releaseActivePlayer,
  subscribeActivePlayer,
} from './activePlayerCoordinator';
import {
  computeSceneFrame,
  getActiveBeatIndex,
  getLessonById,
  type SceneFrame,
  type TrainingLessonId,
} from './lessons';
import { PuppyCanvasWeb, type PuppyCanvasWebHandle } from './PuppyCanvasWeb';
import { NativePuppyStage, type NativePuppyStageHandle } from './PuppyRig';

interface TrainingAnimationPlayerProps {
  lessonId: TrainingLessonId;
  compact?: boolean;
  autoPlay?: boolean;
  inModal?: boolean;
}

// Cap Native SVG bridge updates cleanly so 90Hz/120Hz mobile displays never flood the UI bridge
const NATIVE_FRAME_INTERVAL_MS =
  Platform.OS === 'android' ? 1000 / 36 : 1000 / 45;

export function TrainingAnimationPlayer({
  lessonId,
  compact = false,
  autoPlay = true,
  inModal = false,
}: TrainingAnimationPlayerProps) {
  const instanceId = useId();
  const [isRouteFocused, setIsRouteFocused] = useState(true);
  useFocusEffect(
    useCallback(() => {
      setIsRouteFocused(true);
      return () => {
        setIsRouteFocused(false);
      };
    }, [])
  );
  const { palette, isDark } = useTheme();
  const preferences = useAppStore((s) => s.preferences);
  const biteProtocolOpen = useAppStore((s) => s.biteProtocolOpen);

  const lesson = useMemo(() => getLessonById(lessonId), [lessonId]);
  const initialFrame = useMemo(
    () => computeSceneFrame(lesson.id, 0),
    [lesson.id]
  );

  // Continuous progress lives in a ref (ZERO 60Hz React tree re-renders!)
  const progressRef = useRef(0);
  const scrubberWidthRef = useRef(280);
  const scrubberTranslateX = useRef(new Animated.Value(-280)).current;

  const webCanvasRef = useRef<PuppyCanvasWebHandle | null>(null);
  const nativeStageRef = useRef<NativePuppyStageHandle | null>(null);

  const [playing, setPlaying] = useState(autoPlay);
  const [slowMo, setSlowMo] = useState(false);
  const [appIsActive, setAppIsActive] = useState(
    () => AppState.currentState === 'active'
  );
  const [activeBeatIndex, setActiveBeatIndex] = useState(0);
  const [badgeWarning, setBadgeWarning] = useState<
    SceneFrame['badgeWarning']
  >(initialFrame.badgeWarning);

  const beatIndexRef = useRef(0);
  const badgeKeyRef = useRef(
    initialFrame.badgeWarning
      ? `${initialFrame.badgeWarning.tone}:${initialFrame.badgeWarning.text}`
      : ''
  );

  const syncScrubber = useCallback(
    (p01: number) => {
      const w = scrubberWidthRef.current;
      scrubberTranslateX.setValue((Math.max(0, Math.min(1, p01)) - 1) * w);
    },
    [scrubberTranslateX]
  );

  const pushFrameToStage = useCallback(
    (p01: number) => {
      const nextFrame = computeSceneFrame(lesson.id, p01);

      if (Platform.OS === 'web') {
        webCanvasRef.current?.drawFrame(nextFrame);
      } else {
        nativeStageRef.current?.setFrame(nextFrame);
      }

      syncScrubber(p01);

      // Only trigger React state updates on discrete beat transitions (~0.4 Hz) or badge changes!
      const nextBeat = getActiveBeatIndex(lesson, p01);
      if (nextBeat !== beatIndexRef.current) {
        beatIndexRef.current = nextBeat;
        setActiveBeatIndex(nextBeat);
      }

      const nextBadgeKey = nextFrame.badgeWarning
        ? `${nextFrame.badgeWarning.tone}:${nextFrame.badgeWarning.text}`
        : '';
      if (nextBadgeKey !== badgeKeyRef.current) {
        badgeKeyRef.current = nextBadgeKey;
        setBadgeWarning(nextFrame.badgeWarning);
      }
    },
    [lesson, syncScrubber]
  );

  // Track OS foreground/background state so backgrounded apps burn 0% CPU
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      setAppIsActive(state === 'active');
    });
    return () => sub.remove();
  }, []);

  // Coordinate single active player across the entire app
  useEffect(() => {
    return subscribeActivePlayer((activeId) => {
      if (activeId !== null && activeId !== instanceId) {
        setPlaying(false);
      }
    });
  }, [instanceId]);

  // Reset cleanly when lessonId changes
  useEffect(() => {
    progressRef.current = 0;
    beatIndexRef.current = 0;
    setActiveBeatIndex(0);
    const frame0 = computeSceneFrame(lesson.id, 0);
    badgeKeyRef.current = frame0.badgeWarning
      ? `${frame0.badgeWarning.tone}:${frame0.badgeWarning.text}`
      : '';
    setBadgeWarning(frame0.badgeWarning);

    if (autoPlay) {
      claimActivePlayer(instanceId);
      setPlaying(true);
    } else {
      setPlaying(false);
    }
    pushFrameToStage(0);
  }, [lesson.id, autoPlay, instanceId, pushFrameToStage]);

  useEffect(() => {
    return () => {
      releaseActivePlayer(instanceId);
    };
  }, [instanceId]);

  // Effective visibility gate:
  // - Background tabs (`!isRouteFocused`), covered screens (`biteProtocolOpen && !inModal`),
  //   and backgrounded apps (`!appIsActive`) halt 100% of RAF ticks immediately!
  const isEffectivelyVisible =
    appIsActive &&
    (inModal ? biteProtocolOpen : isRouteFocused && !biteProtocolOpen);

  useEffect(() => {
    if (!playing || !isEffectivelyVisible) {
      return;
    }

    claimActivePlayer(instanceId);

    let cancelled = false;
    let rafId: number | null = null;
    let lastStepTs: number | null = null;
    let lastNativePaintTs = 0;

    const step = (ts: number) => {
      if (cancelled) return;

      if (lastStepTs !== null) {
        const dtSec = Math.min(0.08, Math.max(0, (ts - lastStepTs) / 1000));
        const speed = slowMo ? 0.5 : 1.0;
        progressRef.current =
          (progressRef.current + (dtSec * speed) / lesson.cycleSeconds) % 1;

        if (Platform.OS === 'web') {
          pushFrameToStage(progressRef.current);
        } else if (ts - lastNativePaintTs >= NATIVE_FRAME_INTERVAL_MS) {
          lastNativePaintTs = ts;
          pushFrameToStage(progressRef.current);
        }
      } else {
        lastNativePaintTs = ts;
        pushFrameToStage(progressRef.current);
      }

      lastStepTs = ts;
      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => {
      cancelled = true;
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
      }
    };
  }, [
    playing,
    isEffectivelyVisible,
    slowMo,
    lesson.cycleSeconds,
    instanceId,
    pushFrameToStage,
  ]);

  const activeBeat = lesson.beats[activeBeatIndex] ?? lesson.beats[0];

  const handleJumpBeat = (beatStart: number, beatEnd: number) => {
    triggerLightHaptic(preferences);
    const target = Math.min(0.995, beatStart + (beatEnd - beatStart) * 0.32);
    progressRef.current = target;
    pushFrameToStage(target);
  };

  const handleTogglePlay = () => {
    triggerLightHaptic(preferences);
    setPlaying((prev) => {
      const next = !prev;
      if (next) {
        claimActivePlayer(instanceId);
      } else {
        releaseActivePlayer(instanceId);
      }
      return next;
    });
  };

  const handleToggleSlowMo = () => {
    triggerLightHaptic(preferences);
    setSlowMo((s) => !s);
  };

  const handleStepFrame = (deltaFrames: number) => {
    triggerLightHaptic(preferences);
    releaseActivePlayer(instanceId);
    setPlaying(false);
    const nextP =
      (((progressRef.current + deltaFrames / 120) % 1) + 1) % 1;
    progressRef.current = nextP;
    pushFrameToStage(nextP);
  };

  const handleRestart = () => {
    triggerLightHaptic(preferences);
    progressRef.current = 0;
    claimActivePlayer(instanceId);
    setPlaying(true);
    pushFrameToStage(0);
  };

  const handleScrubberLayout = (e: LayoutChangeEvent) => {
    const w = e.nativeEvent.layout.width;
    if (w > 20) {
      scrubberWidthRef.current = w;
      syncScrubber(progressRef.current);
    }
  };

  const handleScrubPress = (e: GestureResponderEvent) => {
    const locX = e.nativeEvent.locationX;
    const w = scrubberWidthRef.current;
    if (typeof locX === 'number' && w > 0) {
      triggerLightHaptic(preferences);
      const nextP = Math.max(0, Math.min(0.998, locX / w));
      progressRef.current = nextP;
      pushFrameToStage(nextP);
    }
  };

  const badgeColors =
    badgeWarning?.tone === 'terracotta'
      ? {
          bg: palette.accentTerracottaTint,
          ink: palette.accentTerracottaInk,
          dot: palette.accentTerracotta,
        }
      : badgeWarning?.tone === 'ochre'
        ? {
            bg: palette.accentOchreTint,
            ink: palette.accentOchreInk,
            dot: palette.accentOchre,
          }
        : {
            bg: palette.accentForestTint,
            ink: palette.accentForestInk,
            dot: palette.accentForest,
          };

  return (
    <View style={styles.container}>
      {/* Hardware-Accelerated 2.5D Stage (Canvas 2D on Web/PWA, Split Static/Actor SVG on Native) */}
      <View
        style={[
          styles.stageFrame,
          compact && styles.stageFrameCompact,
          { backgroundColor: isDark ? '#151A17' : '#EFE9DC' },
        ]}
      >
        {Platform.OS === 'web' ? (
          <PuppyCanvasWeb
            ref={webCanvasRef}
            initialFrame={initialFrame}
            palette={palette}
            isDark={isDark}
          />
        ) : (
          <NativePuppyStage
            ref={nativeStageRef}
            initialFrame={initialFrame}
            palette={palette}
            isDark={isDark}
          />
        )}

        {badgeWarning && (
          <View
            style={[styles.stagePill, { backgroundColor: badgeColors.bg }]}
            pointerEvents="none"
          >
            <View
              style={[styles.stageDot, { backgroundColor: badgeColors.dot }]}
            />
            <Text style={[styles.stagePillText, { color: badgeColors.ink }]}>
              {badgeWarning.text}
            </Text>
          </View>
        )}
      </View>

      {/* GPU-Translated Tap-to-Scrub Timeline Bar (Zero Yoga Layout Reflows!) */}
      <Pressable
        onLayout={handleScrubberLayout}
        onPress={handleScrubPress}
        style={styles.scrubberHitBox}
        accessibilityRole="adjustable"
        accessibilityLabel="Tap timeline to scrub animation"
      >
        <View
          style={[
            styles.scrubberTrack,
            { backgroundColor: palette.bgSubtleTrack },
          ]}
        >
          <Animated.View
            style={[
              styles.scrubberFill,
              {
                backgroundColor: palette.accentForest,
                transform: [{ translateX: scrubberTranslateX }],
              },
            ]}
          />
        </View>
      </Pressable>

      {/* Interactive Beat Scrubber Pills */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.beatsRow}
      >
        {lesson.beats.map((beat, idx) => {
          const active = idx === activeBeatIndex;
          return (
            <Pressable
              key={beat.label}
              onPress={() => handleJumpBeat(beat.start, beat.end)}
              style={[
                styles.beatPill,
                {
                  backgroundColor: active
                    ? palette.accentForest
                    : palette.bgSoft,
                },
              ]}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              accessibilityLabel={`Jump to ${beat.label}`}
            >
              <Text
                style={[
                  styles.beatPillText,
                  {
                    color: active ? palette.inkOnAccent : palette.inkMuted,
                  },
                ]}
              >
                {beat.label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* Live Synced Caption Callout */}
      <View
        style={[
          styles.captionBox,
          { backgroundColor: palette.accentForestCallout },
        ]}
      >
        <View style={styles.captionHeaderRow}>
          <View
            style={[
              styles.captionDot,
              { backgroundColor: palette.accentForest },
            ]}
          />
          <Text
            style={[
              styles.captionEyebrow,
              { color: palette.accentForestInk },
            ]}
          >
            {activeBeat.label.toUpperCase()}
          </Text>
        </View>
        <Text style={[styles.captionText, { color: palette.inkPrimary }]}>
          {activeBeat.caption}
        </Text>
      </View>

      {/* One-Handed Playback + Frame-Step Controls */}
      <View style={styles.controlsRow}>
        <Pressable
          onPress={handleTogglePlay}
          style={({ pressed }) => [
            styles.controlBtn,
            styles.playBtn,
            { backgroundColor: palette.bgSoft },
            pressed && styles.pressed,
          ]}
          accessibilityRole="button"
          accessibilityLabel={
            playing ? 'Pause demonstration' : 'Play demonstration'
          }
        >
          <Ionicons
            name={playing ? 'pause' : 'play'}
            size={16}
            color={palette.inkPrimary}
          />
          <Text style={[styles.controlText, { color: palette.inkPrimary }]}>
            {playing ? 'Pause' : 'Play'}
          </Text>
        </Pressable>

        {!playing && !compact && (
          <>
            <Pressable
              onPress={() => handleStepFrame(-3)}
              style={({ pressed }) => [
                styles.iconOnlyBtn,
                { backgroundColor: palette.bgSoft },
                pressed && styles.pressed,
              ]}
              accessibilityRole="button"
              accessibilityLabel="Step backward"
            >
              <Ionicons
                name="play-back"
                size={15}
                color={palette.inkPrimary}
              />
            </Pressable>
            <Pressable
              onPress={() => handleStepFrame(3)}
              style={({ pressed }) => [
                styles.iconOnlyBtn,
                { backgroundColor: palette.bgSoft },
                pressed && styles.pressed,
              ]}
              accessibilityRole="button"
              accessibilityLabel="Step forward"
            >
              <Ionicons
                name="play-forward"
                size={15}
                color={palette.inkPrimary}
              />
            </Pressable>
          </>
        )}

        <Pressable
          onPress={handleToggleSlowMo}
          style={({ pressed }) => [
            styles.controlBtn,
            {
              backgroundColor: slowMo
                ? palette.accentOchreTint
                : palette.bgSoft,
            },
            pressed && styles.pressed,
          ]}
          accessibilityRole="button"
          accessibilityState={{ selected: slowMo }}
          accessibilityLabel={
            slowMo
              ? 'Disable half speed slow motion'
              : 'Enable half speed slow motion'
          }
        >
          <Ionicons
            name="speedometer-outline"
            size={16}
            color={slowMo ? palette.accentOchreInk : palette.inkMuted}
          />
          <Text
            style={[
              styles.controlText,
              {
                color: slowMo ? palette.accentOchreInk : palette.inkPrimary,
              },
            ]}
          >
            {slowMo ? '0.5× Slow' : '1× Speed'}
          </Text>
        </Pressable>

        <Pressable
          onPress={handleRestart}
          style={({ pressed }) => [
            styles.iconOnlyBtn,
            { backgroundColor: palette.bgSoft },
            pressed && styles.pressed,
          ]}
          accessibilityRole="button"
          accessibilityLabel="Restart animation"
        >
          <Ionicons name="refresh" size={17} color={palette.inkPrimary} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 8,
  },
  stageFrame: {
    width: '100%',
    aspectRatio: 340 / 200,
    borderRadius: Radii.inner,
    overflow: 'hidden',
    position: 'relative',
  },
  stageFrameCompact: {
    aspectRatio: 340 / 195,
  },
  stagePill: {
    position: 'absolute',
    top: 10,
    left: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radii.pill,
  },
  stageDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  stagePillText: {
    fontFamily: Fonts.sansBold,
    fontSize: 11,
  },
  scrubberHitBox: {
    paddingVertical: 5,
    marginVertical: -3,
  },
  scrubberTrack: {
    width: '100%',
    height: 5,
    borderRadius: 3,
    overflow: 'hidden',
  },
  scrubberFill: {
    width: '100%',
    height: '100%',
    borderRadius: 3,
  },
  beatsRow: {
    gap: 7,
    paddingVertical: 2,
  },
  beatPill: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: Radii.pill,
  },
  beatPillText: {
    fontFamily: Fonts.sansSemi,
    fontSize: 12,
  },
  captionBox: {
    borderRadius: Radii.inner,
    paddingHorizontal: Spacing.md + 2,
    paddingVertical: 9,
    gap: 3,
  },
  captionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  captionDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  captionEyebrow: {
    fontFamily: Fonts.sansBold,
    fontSize: 10.5,
    letterSpacing: 0.9,
  },
  captionText: {
    fontFamily: Fonts.sansMedium,
    fontSize: 13.8,
    lineHeight: 20,
  },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  controlBtn: {
    flex: 1,
    minHeight: 40,
    borderRadius: Radii.inner - 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 10,
  },
  playBtn: {
    flex: 1.05,
  },
  controlText: {
    fontFamily: Fonts.sansSemi,
    fontSize: 13,
  },
  iconOnlyBtn: {
    width: 40,
    height: 40,
    borderRadius: Radii.inner - 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.84,
  },
});
