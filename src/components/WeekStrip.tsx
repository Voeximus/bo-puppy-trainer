import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { BLOCK_SLOT_ORDER } from '@/src/data/curriculum';
import { Colors, Radii, Spacing, TouchTarget } from '@/src/theme/tokens';
import type { WeekMatrixDay } from '@/src/utils/analytics';

interface WeekStripProps {
  days: WeekMatrixDay[];
  onPressStrip?: () => void;
}

export function WeekStrip({ days, onPressStrip }: WeekStripProps) {
  return (
    <Pressable
      onPress={onPressStrip}
      style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
      accessibilityRole="button"
      accessibilityLabel="7-day training consistency strip. Tap to view full week breakdown."
    >
      <View style={styles.headerRow}>
        <Text style={styles.title}>This Week</Text>
        <Text style={styles.subtitle}>Mon–Sun • 4 blocks/day</Text>
      </View>

      <View style={styles.daysRow}>
        {days.map((day) => (
          <View
            key={day.dateISO}
            style={[styles.dayCell, day.isToday && styles.dayCellToday]}
          >
            <Text style={[styles.dayLabel, day.isToday && styles.dayLabelToday]}>
              {day.dayShort}
            </Text>
            <Text style={[styles.dayNum, day.isToday && styles.dayNumToday]}>
              {day.dayNumber}
            </Text>
            <View style={styles.dotsRow}>
              {BLOCK_SLOT_ORDER.map((slot) => {
                const status = day.slots[slot];
                return (
                  <View
                    key={slot}
                    style={[
                      styles.dot,
                      status === 'completed' && styles.dotCompleted,
                      status === 'partial' && styles.dotPartial,
                    ]}
                  />
                );
              })}
            </View>
          </View>
        ))}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
    minHeight: TouchTarget.comfortable,
  },
  cardPressed: {
    opacity: 0.9,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  title: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.ink,
  },
  subtitle: {
    fontSize: 12,
    fontWeight: '500',
    color: Colors.inkMuted,
  },
  daysRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 4,
  },
  dayCell: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 2,
    borderRadius: Radii.md,
    backgroundColor: Colors.canvas,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  dayCellToday: {
    backgroundColor: Colors.primarySoft,
    borderColor: Colors.primary,
  },
  dayLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.inkMuted,
  },
  dayLabelToday: {
    color: Colors.primaryDark,
    fontWeight: '800',
  },
  dayNum: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.ink,
    marginTop: 1,
    marginBottom: 5,
    fontVariant: ['tabular-nums'],
  },
  dayNumToday: {
    color: Colors.primaryDark,
  },
  dotsRow: {
    flexDirection: 'row',
    gap: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.border,
  },
  dotCompleted: {
    backgroundColor: Colors.primary,
  },
  dotPartial: {
    backgroundColor: Colors.amber,
  },
});
