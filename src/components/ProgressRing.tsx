import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G } from 'react-native-svg';

import { Colors } from '@/src/theme/tokens';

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
  size = 132,
  strokeWidth = 11,
}: ProgressRingProps) {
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
          stroke={Colors.surfaceSoft}
          strokeWidth={strokeWidth}
          fill="none"
        />
        <G transform={`rotate(-90 ${size / 2} ${size / 2})`}>
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke={ratio >= 1 ? Colors.primaryDark : Colors.primary}
            strokeWidth={strokeWidth}
            strokeDasharray={`${circumference} ${circumference}`}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            fill="none"
          />
        </G>
      </Svg>
      <View style={styles.center}>
        <Text style={styles.minutesValue}>
          {minutesCompleted}
          <Text style={styles.minutesGoal}>/{minutesGoal}</Text>
        </Text>
        <Text style={styles.minutesUnit}>min</Text>
        <View style={styles.blocksPill}>
          <Text style={styles.blocksText}>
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
    fontSize: 26,
    fontWeight: '800',
    color: Colors.ink,
    fontVariant: ['tabular-nums'],
    lineHeight: 28,
  },
  minutesGoal: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.inkMuted,
  },
  minutesUnit: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.inkSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginTop: 1,
  },
  blocksPill: {
    marginTop: 4,
    backgroundColor: Colors.primarySoft,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
  },
  blocksText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.primaryDark,
    fontVariant: ['tabular-nums'],
  },
});
