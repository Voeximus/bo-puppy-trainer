import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Colors, Radii, Spacing } from '@/src/theme/tokens';
import { formatClockMMSS } from '@/src/utils/dates';

interface DrillTimerProps {
  remainingSeconds: number;
  progressRatio: number; // 0..1
  drillIndex: number; // 0-based
  totalDrills: number;
  isRunning: boolean;
  hardCapEnforced: boolean;
  lockedByHardCap: boolean;
  isDrillComplete: boolean;
}

export function DrillTimer({
  remainingSeconds,
  progressRatio,
  drillIndex,
  totalDrills,
  isRunning,
  hardCapEnforced,
  lockedByHardCap,
  isDrillComplete,
}: DrillTimerProps) {
  const clockLabel = formatClockMMSS(remainingSeconds);
  const progressPercent = `${Math.round(Math.max(0, Math.min(1, progressRatio)) * 100)}%` as const;

  const isCapLocked = hardCapEnforced && lockedByHardCap;

  return (
    <View
      style={[
        styles.container,
        hardCapEnforced && styles.containerHardCap,
        isCapLocked && styles.containerCapLocked,
      ]}
    >
      {/* 3-interval progress bar */}
      <View style={styles.segmentRow}>
        {Array.from({ length: totalDrills }).map((_, idx) => {
          const isPast = idx < drillIndex;
          const isCurrent = idx === drillIndex;
          return (
            <View key={idx} style={styles.segmentTrack}>
              <View
                style={[
                  styles.segmentFill,
                  isPast && styles.segmentFillDone,
                  isCurrent && {
                    width: progressPercent,
                    backgroundColor: hardCapEnforced
                      ? Colors.danger
                      : Colors.primary,
                  },
                ]}
              />
            </View>
          );
        })}
      </View>

      <View style={styles.metaRow}>
        <Text style={styles.stepLabel}>
          DRILL {drillIndex + 1} OF {totalDrills}
        </Text>

        {hardCapEnforced ? (
          <View
            style={[
              styles.capPill,
              isCapLocked && styles.capPillLocked,
            ]}
          >
            <Ionicons
              name={isCapLocked ? 'lock-closed' : 'shield-checkmark'}
              size={13}
              color={isCapLocked ? Colors.white : Colors.dangerDark}
            />
            <Text
              style={[
                styles.capPillText,
                isCapLocked && styles.capPillTextLocked,
              ]}
            >
              {isCapLocked ? '5:00 CAP LOCKED' : 'STRICT 5:00 CAP'}
            </Text>
          </View>
        ) : (
          <View style={styles.statePill}>
            <View
              style={[
                styles.liveDot,
                isRunning && styles.liveDotRunning,
                isDrillComplete && styles.liveDotDone,
              ]}
            />
            <Text style={styles.stateText}>
              {isDrillComplete ? 'Interval Done' : isRunning ? 'Running' : 'Paused'}
            </Text>
          </View>
        )}
      </View>

      <Text
        style={[
          styles.clockText,
          isCapLocked && styles.clockTextLocked,
        ]}
        accessibilityRole="timer"
        accessibilityLabel={`${clockLabel} remaining`}
      >
        {clockLabel}
      </Text>

      {isCapLocked ? (
        <View style={styles.capBanner}>
          <Ionicons name="hand-left" size={16} color={Colors.dangerDark} />
          <Text style={styles.capBannerText}>
            5:00 cap hit — extension locked so Bo finishes calm. Tap Next Drill.
          </Text>
        </View>
      ) : isDrillComplete ? (
        <View style={styles.doneBanner}>
          <Ionicons name="checkmark-circle" size={16} color={Colors.primaryDark} />
          <Text style={styles.doneBannerText}>
            5 minutes complete — ready for next drill!
          </Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.xl,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.lg,
    alignItems: 'center',
  },
  containerHardCap: {
    borderColor: Colors.dangerBorder,
  },
  containerCapLocked: {
    backgroundColor: Colors.dangerSoft,
    borderColor: Colors.danger,
    borderWidth: 2,
  },
  segmentRow: {
    flexDirection: 'row',
    width: '100%',
    gap: 6,
    marginBottom: Spacing.md,
  },
  segmentTrack: {
    flex: 1,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.surfaceSoft,
    overflow: 'hidden',
  },
  segmentFill: {
    height: '100%',
    borderRadius: 3,
    width: '0%',
  },
  segmentFillDone: {
    width: '100%',
    backgroundColor: Colors.primary,
  },
  metaRow: {
    flexDirection: 'row',
    width: '100%',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  stepLabel: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1,
    color: Colors.inkSecondary,
  },
  statePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.canvas,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radii.pill,
  },
  liveDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: Colors.inkMuted,
  },
  liveDotRunning: {
    backgroundColor: Colors.primary,
  },
  liveDotDone: {
    backgroundColor: Colors.amber,
  },
  stateText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.inkSecondary,
  },
  capPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.dangerSoft,
    borderWidth: 1,
    borderColor: Colors.dangerBorder,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radii.pill,
  },
  capPillLocked: {
    backgroundColor: Colors.danger,
    borderColor: Colors.danger,
  },
  capPillText: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.dangerDark,
    letterSpacing: 0.4,
  },
  capPillTextLocked: {
    color: Colors.white,
  },
  clockText: {
    fontSize: 70,
    fontWeight: '800',
    color: Colors.ink,
    fontVariant: ['tabular-nums'],
    letterSpacing: -1,
    marginTop: 4,
    lineHeight: 78,
  },
  clockTextLocked: {
    color: Colors.dangerDark,
  },
  capBanner: {
    marginTop: Spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.dangerBorder,
    borderRadius: Radii.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    width: '100%',
  },
  capBannerText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '700',
    color: Colors.dangerDark,
    lineHeight: 18,
  },
  doneBanner: {
    marginTop: Spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.primarySoft,
    borderRadius: Radii.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    width: '100%',
  },
  doneBannerText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '700',
    color: Colors.primaryDark,
  },
});
