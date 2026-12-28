import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G } from 'react-native-svg';

import { Fonts, Radii, Spacing } from '@/src/theme/tokens';
import { useTheme } from '@/src/theme/useTheme';
import { formatClockMMSS } from '@/src/utils/dates';

interface DrillTimerProps {
  drillTitle: string;
  targetCommands: string[];
  rewardLabel: string;
  remainingSeconds: number;
  progressRatio: number; // 0..1 elapsed
  drillIndex: number; // 0-based
  totalDrills: number;
  isRunning: boolean;
  hasStarted: boolean;
  hardCapEnforced: boolean;
  lockedByHardCap: boolean;
  isDrillComplete: boolean;
}

const DIAL_SIZE = 108;
const DIAL_STROKE = 7.5;
const DIAL_RADIUS = (DIAL_SIZE - DIAL_STROKE) / 2;
const DIAL_CIRCUMFERENCE = 2 * Math.PI * DIAL_RADIUS;

export const DrillTimer = React.memo(function DrillTimer({
  drillTitle,
  targetCommands,
  rewardLabel,
  remainingSeconds,
  progressRatio,
  drillIndex,
  totalDrills,
  isRunning,
  hasStarted,
  hardCapEnforced,
  lockedByHardCap,
  isDrillComplete,
}: DrillTimerProps) {
  const { palette, cardShadow } = useTheme();
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const liveDotAnim = useRef(new Animated.Value(1)).current;

  const isCapLocked = hardCapEnforced && lockedByHardCap;
  const isFinalThirty =
    !isCapLocked && !isDrillComplete && remainingSeconds <= 30 && remainingSeconds > 0;

  // Gentle pulsing live dot when timer is running
  useEffect(() => {
    if (!isRunning) {
      liveDotAnim.setValue(1);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(liveDotAnim, {
          toValue: 0.3,
          duration: 750,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(liveDotAnim, {
          toValue: 1,
          duration: 750,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [isRunning, liveDotAnim]);

  // Soft celebratory ring pulse when a 5:00 interval finishes
  useEffect(() => {
    if (!isDrillComplete && !isCapLocked) return;
    Animated.sequence([
      Animated.spring(pulseAnim, {
        toValue: 1.07,
        friction: 5,
        tension: 140,
        useNativeDriver: true,
      }),
      Animated.spring(pulseAnim, {
        toValue: 1,
        friction: 6,
        tension: 120,
        useNativeDriver: true,
      }),
    ]).start();
  }, [isDrillComplete, isCapLocked, pulseAnim]);

  const clockLabel = formatClockMMSS(remainingSeconds);
  const clampedProgress = Math.max(0, Math.min(1, progressRatio));
  // Show remaining arc shrinking cleanly as seconds tick down (full ring at 05:00 -> empty at 00:00)
  const remainingRatio = Math.max(0, 1 - clampedProgress);
  const strokeDashoffset = DIAL_CIRCUMFERENCE * (1 - remainingRatio);

  const dialStrokeColor = isCapLocked
    ? palette.accentTerracotta
    : isFinalThirty
      ? palette.accentOchre
      : palette.accentForest;

  const progressBarFillWidth = `${Math.round(clampedProgress * 100)}%` as const;

  const statusLabel = isCapLocked
    ? '5:00 Cap Locked'
    : isDrillComplete
      ? 'Complete'
      : isRunning
        ? 'Live'
        : hasStarted
          ? 'Paused'
          : 'Ready';

  const statusBg = isCapLocked
    ? palette.accentTerracottaTint
    : isRunning || isDrillComplete
      ? palette.accentForestTint
      : palette.bgSoft;

  const statusTextColor = isCapLocked
    ? palette.accentTerracottaInk
    : isRunning || isDrillComplete
      ? palette.accentForestInk
      : palette.inkMuted;

  const dialCaption = isCapLocked
    ? 'LOCKED'
    : isDrillComplete
      ? 'DONE'
      : isRunning
        ? 'LEFT'
        : hasStarted
          ? 'PAUSED'
          : 'READY';

  return (
    <View style={styles.wrapper}>
      {/* Segmented 3-Drill Progress Strip */}
      <View style={styles.progressWrap}>
        <View style={styles.metaRow}>
          <Text style={[styles.eyebrow, { color: palette.inkMuted }]}>
            DRILL {drillIndex + 1} OF {totalDrills}
          </Text>

          <View style={[styles.statusPill, { backgroundColor: statusBg }]}>
            {isRunning && (
              <Animated.View
                style={[
                  styles.liveDot,
                  {
                    backgroundColor: palette.accentForest,
                    opacity: liveDotAnim,
                  },
                ]}
              />
            )}
            {isCapLocked && (
              <Ionicons
                name="lock-closed"
                size={11}
                color={palette.accentTerracottaInk}
              />
            )}
            <Text style={[styles.statusText, { color: statusTextColor }]}>
              {statusLabel}
            </Text>
          </View>
        </View>

        <View style={styles.segmentRow}>
          {Array.from({ length: totalDrills }).map((_, idx) => {
            const isPast = idx < drillIndex;
            const isCurrent = idx === drillIndex;
            return (
              <View
                key={idx}
                style={[
                  styles.segmentTrack,
                  { backgroundColor: palette.bgSubtleTrack },
                ]}
              >
                <View
                  style={[
                    styles.segmentFill,
                    isPast && {
                      width: '100%',
                      backgroundColor: palette.accentForest,
                    },
                    isCurrent && {
                      width: hasStarted || isDrillComplete ? progressBarFillWidth : '12%',
                      backgroundColor: dialStrokeColor,
                    },
                  ]}
                />
              </View>
            );
          })}
        </View>
      </View>

      {/* Combined Sculptural Hero Card (saves ~140 px, borderless tonal depth) */}
      <View
        style={[
          styles.heroCard,
          { backgroundColor: palette.bgCard },
          cardShadow,
        ]}
      >
        <View style={styles.leftCol}>
          <View style={styles.badgeRow}>
            <View
              style={[
                styles.rewardBadge,
                { backgroundColor: palette.accentOchreTint },
              ]}
            >
              <Text
                style={[
                  styles.rewardBadgeText,
                  { color: palette.accentOchreInk },
                ]}
              >
                {rewardLabel}
              </Text>
            </View>

            {hardCapEnforced && (
              <View style={styles.capInline}>
                <View
                  style={[
                    styles.capDot,
                    { backgroundColor: palette.accentTerracotta },
                  ]}
                />
                <Text
                  style={[
                    styles.capInlineText,
                    { color: palette.accentTerracottaInk },
                  ]}
                >
                  5m Cap
                </Text>
              </View>
            )}
          </View>

          <Text style={[styles.drillHeadline, { color: palette.inkPrimary }]}>
            {drillTitle}
          </Text>

          <Text style={[styles.cueLine, { color: palette.inkMuted }]}>
            {targetCommands.join('  ·  ')}
          </Text>
        </View>

        {/* Right Column: Live 108x108 SVG Circular Timer Dial */}
        <Animated.View
          style={[
            styles.dialContainer,
            { transform: [{ scale: pulseAnim }] },
          ]}
          accessibilityRole="timer"
          accessibilityLabel={`${clockLabel} remaining`}
        >
          <Svg width={DIAL_SIZE} height={DIAL_SIZE}>
            <Circle
              cx={DIAL_SIZE / 2}
              cy={DIAL_SIZE / 2}
              r={DIAL_RADIUS}
              stroke={palette.bgSubtleTrack}
              strokeWidth={DIAL_STROKE}
              fill="none"
            />
            <G transform={`rotate(-90 ${DIAL_SIZE / 2} ${DIAL_SIZE / 2})`}>
              <Circle
                cx={DIAL_SIZE / 2}
                cy={DIAL_SIZE / 2}
                r={DIAL_RADIUS}
                stroke={dialStrokeColor}
                strokeWidth={DIAL_STROKE}
                strokeDasharray={`${DIAL_CIRCUMFERENCE} ${DIAL_CIRCUMFERENCE}`}
                strokeDashoffset={strokeDashoffset}
                strokeLinecap="round"
                fill="none"
              />
            </G>
          </Svg>

          <View style={styles.dialCenter}>
            <Text
              style={[
                styles.dialTime,
                {
                  color: isCapLocked
                    ? palette.accentTerracottaInk
                    : palette.inkPrimary,
                },
              ]}
            >
              {clockLabel}
            </Text>
            <Text style={[styles.dialCaption, { color: palette.inkMuted }]}>
              {dialCaption}
            </Text>
          </View>
        </Animated.View>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  wrapper: {
    gap: Spacing.md,
  },
  progressWrap: {
    gap: 8,
    paddingHorizontal: 2,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  eyebrow: {
    fontFamily: Fonts.sansBold,
    fontSize: 11,
    letterSpacing: 1.0,
    textTransform: 'uppercase',
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radii.pill,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusText: {
    fontFamily: Fonts.sansSemi,
    fontSize: 12,
  },
  segmentRow: {
    flexDirection: 'row',
    gap: 7,
  },
  segmentTrack: {
    flex: 1,
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
  },
  segmentFill: {
    height: '100%',
    borderRadius: 3,
    width: '0%',
  },
  heroCard: {
    borderRadius: Radii.card,
    padding: Spacing.xl,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.md,
  },
  leftCol: {
    flex: 1,
    gap: 8,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  rewardBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radii.pill,
  },
  rewardBadgeText: {
    fontFamily: Fonts.sansSemi,
    fontSize: 11.5,
  },
  capInline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  capDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  capInlineText: {
    fontFamily: Fonts.sansBold,
    fontSize: 11.5,
  },
  drillHeadline: {
    fontFamily: Fonts.serifBold,
    fontSize: 21,
    lineHeight: 25,
    letterSpacing: -0.3,
  },
  cueLine: {
    fontFamily: Fonts.sansMedium,
    fontSize: 13,
    letterSpacing: 0.1,
  },
  dialContainer: {
    width: DIAL_SIZE,
    height: DIAL_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dialCenter: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dialTime: {
    fontFamily: Fonts.sansBold,
    fontSize: 24,
    lineHeight: 28,
    fontVariant: ['tabular-nums'],
    letterSpacing: -0.4,
  },
  dialCaption: {
    fontFamily: Fonts.sansBold,
    fontSize: 9.5,
    letterSpacing: 1.0,
    marginTop: 1,
  },
});
