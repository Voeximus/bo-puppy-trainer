import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  type GestureResponderEvent,
  type LayoutChangeEvent,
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
  computeSceneFrame,
  getActiveBeatIndex,
  getLessonById,
  type TrainingLessonId,
} from './lessons';
import { PuppyRig } from './PuppyRig';

interface TrainingAnimationPlayerProps {
  lessonId: TrainingLessonId;
  compact?: boolean;
}

export function TrainingAnimationPlayer({
  lessonId,
  compact = false,
}: TrainingAnimationPlayerProps) {
  const { palette, isDark } = useTheme();
  const preferences = useAppStore((s) => s.preferences);

  const lesson = useMemo(() => getLessonById(lessonId), [lessonId]);
  const [progress, setProgress] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [slowMo, setSlowMo] = useState(false);
  const [scrubberWidth, setScrubberWidth] = useState(280);

  const rafRef = useRef<number | null>(null);
  const lastTsRef = useRef<number | null>(null);

  useEffect(() => {
    setProgress(0);
    setPlaying(true);
    lastTsRef.current = null;
  }, [lessonId]);

  // Smooth 60 FPS requestAnimationFrame loop
  useEffect(() => {
    if (!playing) {
      lastTsRef.current = null;
      return;
    }

    let cancelled = false;
    const step = (ts: number) => {
      if (cancelled) return;
      if (lastTsRef.current !== null) {
        const dtSec = Math.min(
          0.08,
          Math.max(0, (ts - lastTsRef.current) / 1000)
        );
        const speed = slowMo ? 0.5 : 1.0;
        const delta = (dtSec * speed) / lesson.cycleSeconds;
        setProgress((prev) => (prev + delta) % 1);
      }
      lastTsRef.current = ts;
      rafRef.current = requestAnimationFrame(step);
    };

    rafRef.current = requestAnimationFrame(step);
    return () => {
      cancelled = true;
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
      }
    };
  }, [playing, slowMo, lesson.cycleSeconds]);

  const frame = useMemo(
    () => computeSceneFrame(lesson.id, progress),
    [lesson.id, progress]
  );

  const activeBeatIndex = getActiveBeatIndex(lesson, progress);
  const activeBeat = lesson.beats[activeBeatIndex];

  const handleJumpBeat = (beatStart: number, beatEnd: number) => {
    triggerLightHaptic(preferences);
    const target = beatStart + (beatEnd - beatStart) * 0.32;
    setProgress(Math.min(0.995, target));
    lastTsRef.current = null;
  };

  const handleTogglePlay = () => {
    triggerLightHaptic(preferences);
    setPlaying((p) => !p);
  };

  const handleToggleSlowMo = () => {
    triggerLightHaptic(preferences);
    setSlowMo((s) => !s);
  };

  const handleStepFrame = (deltaFrames: number) => {
    triggerLightHaptic(preferences);
    setPlaying(false);
    // 120 virtual frames per cycle for silky inspection of anticipation & follow-through
    setProgress((prev) => (((prev + deltaFrames / 120) % 1) + 1) % 1);
    lastTsRef.current = null;
  };

  const handleRestart = () => {
    triggerLightHaptic(preferences);
    setProgress(0);
    setPlaying(true);
    lastTsRef.current = null;
  };

  const handleScrubberLayout = (e: LayoutChangeEvent) => {
    const w = e.nativeEvent.layout.width;
    if (w > 20) setScrubberWidth(w);
  };

  const handleScrubPress = (e: GestureResponderEvent) => {
    const locX = e.nativeEvent.locationX;
    if (typeof locX === 'number' && scrubberWidth > 0) {
      triggerLightHaptic(preferences);
      const nextP = Math.max(0, Math.min(0.998, locX / scrubberWidth));
      setProgress(nextP);
      lastTsRef.current = null;
    }
  };

  const badgeColors =
    frame.badgeWarning?.tone === 'terracotta'
      ? {
          bg: palette.accentTerracottaTint,
          ink: palette.accentTerracottaInk,
          dot: palette.accentTerracotta,
        }
      : frame.badgeWarning?.tone === 'ochre'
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
      {/* Animated 2.5D Stage */}
      <View
        style={[
          styles.stageFrame,
          compact && styles.stageFrameCompact,
          { backgroundColor: isDark ? '#151A17' : '#EFE9DC' },
        ]}
      >
        <PuppyRig frame={frame} palette={palette} isDark={isDark} />

        {/* Live Context Chip inside stage top-left */}
        {frame.badgeWarning && (
          <View
            style={[styles.stagePill, { backgroundColor: badgeColors.bg }]}
          >
            <View
              style={[styles.stageDot, { backgroundColor: badgeColors.dot }]}
            />
            <Text style={[styles.stagePillText, { color: badgeColors.ink }]}>
              {frame.badgeWarning.text}
            </Text>
          </View>
        )}
      </View>

      {/* Tap-to-Scrub Timeline Bar */}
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
          <View
            style={[
              styles.scrubberFill,
              {
                width: `${Math.round(progress * 100)}%` as const,
                backgroundColor: palette.accentForest,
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
