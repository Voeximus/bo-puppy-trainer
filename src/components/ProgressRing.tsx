import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G } from 'react-native-svg';

import { Fonts, Radii } from '@/src/theme/tokens';
import { useTheme } from '@/src/theme/useTheme';

interface ProgressRingProps {
  minutesCompleted: number;
  minutesGoal?: number;
  blocksCompleted: number;
  blocksGoal?: number;
  size?: number;
  strokeWidth?: number;
}

export function ProgressRing({
  minutesCompleted,
  minutesGoal = 60,
  blocksCompleted,
  blocksGoal = 4,
  size = 122,
  strokeWidth = 9,
}: ProgressRingProps) {
  const { palette } = useTheme();
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const ratio = Math.max(0, Math.min(1, minutesCompleted / minutesGoal));
  const strokeDashoffset = circumference * (1 - ratio);

  return (
    <View
      style={[styles.container, { width: size, height: size }]}
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: minutesGoal, now: minutesCompleted }}
      accessibilityLabel={`${minutesCompleted} of ${minutesGoal} minutes trained today, ${blocksCompleted} of ${blocksGoal} blocks complete`}
    >
      <Svg width={size} height={size}>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={palette.bgSubtleTrack}
          strokeWidth={strokeWidth}
          fill="none"
        />
        <G transform={`rotate(-90 ${size / 2} ${size / 2})`}>
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke={palette.accentForest}
            strokeWidth={strokeWidth}
            strokeDasharray={`${circumference} ${circumference}`}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            fill="none"
          />
        </G>
      </Svg>
      <View style={styles.center}>
        <Text style={[styles.minutesValue, { color: palette.inkPrimary }]}>
          {minutesCompleted}
          <Text style={[styles.minutesGoal, { color: palette.inkMuted }]}>
            /{minutesGoal}
          </Text>
        </Text>
        <Text style={[styles.minutesUnit, { color: palette.inkMuted }]}>
          MIN
        </Text>
        <View
          style={[
            styles.blocksPill,
            { backgroundColor: palette.accentForestTint },
          ]}
        >
          <Text
            style={[styles.blocksText, { color: palette.accentForestInk }]}
          >
            {blocksCompleted}/{blocksGoal} blocks
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  minutesValue: {
    fontFamily: Fonts.sansBold,
    fontSize: 24,
    fontVariant: ['tabular-nums'],
    lineHeight: 27,
  },
  minutesGoal: {
    fontFamily: Fonts.sansMedium,
    fontSize: 14,
  },
  minutesUnit: {
    fontFamily: Fonts.sansBold,
    fontSize: 9.5,
    letterSpacing: 1.0,
    marginTop: 1,
  },
  blocksPill: {
    marginTop: 4,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: Radii.pill,
  },
  blocksText: {
    fontFamily: Fonts.sansSemi,
    fontSize: 10.5,
    fontVariant: ['tabular-nums'],
  },
});
