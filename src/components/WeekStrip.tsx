import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { BLOCK_SLOT_ORDER } from '@/src/data/curriculum';
import { Fonts, Radii, Spacing, TouchTarget } from '@/src/theme/tokens';
import { useTheme } from '@/src/theme/useTheme';
import type { WeekMatrixDay } from '@/src/utils/analytics';

interface WeekStripProps {
  days: WeekMatrixDay[];
  onPressStrip?: () => void;
}

export function WeekStrip({ days, onPressStrip }: WeekStripProps) {
  const { palette, cardShadow } = useTheme();

  return (
    <Pressable
      onPress={onPressStrip}
      style={({ pressed }) => [
        styles.card,
        { backgroundColor: palette.bgCard },
        cardShadow,
        pressed && styles.cardPressed,
      ]}
      accessibilityRole="button"
      accessibilityLabel="7-day training consistency strip. Tap to view full week breakdown."
    >
      <View style={styles.headerRow}>
        <Text style={[styles.title, { color: palette.inkPrimary }]}>
          This Week
        </Text>
        <Text style={[styles.subtitle, { color: palette.inkMuted }]}>
          Mon–Sun · 4 blocks/day
        </Text>
      </View>

      <View style={styles.daysRow}>
        {days.map((day) => (
          <View
            key={day.dateISO}
            style={[
              styles.dayCell,
              {
                backgroundColor: day.isToday
                  ? palette.accentForestTint
                  : palette.bgSoft,
              },
            ]}
          >
            <Text
              style={[
                styles.dayLabel,
                {
                  color: day.isToday
                    ? palette.accentForestInk
                    : palette.inkMuted,
                },
              ]}
            >
              {day.dayShort}
            </Text>
            <Text
              style={[
                styles.dayNum,
                {
                  color: day.isToday
                    ? palette.accentForestInk
                    : palette.inkPrimary,
                },
              ]}
            >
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
                      {
                        backgroundColor:
                          status === 'completed'
                            ? palette.accentForest
                            : status === 'partial'
                              ? palette.accentOchre
                              : palette.bgSubtleTrack,
                      },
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
    borderRadius: Radii.card,
    padding: Spacing.lg,
    minHeight: TouchTarget.comfortable,
    gap: Spacing.md,
  },
  cardPressed: {
    opacity: 0.9,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    fontFamily: Fonts.sansSemi,
    fontSize: 14,
  },
  subtitle: {
    fontFamily: Fonts.sansMedium,
    fontSize: 12,
  },
  daysRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 5,
  },
  dayCell: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 9,
    paddingHorizontal: 2,
    borderRadius: Radii.inner - 2,
  },
  dayLabel: {
    fontFamily: Fonts.sansSemi,
    fontSize: 10.5,
  },
  dayNum: {
    fontFamily: Fonts.sansBold,
    fontSize: 14,
    marginTop: 1,
    marginBottom: 6,
    fontVariant: ['tabular-nums'],
  },
  dotsRow: {
    flexDirection: 'row',
    gap: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dot: {
    width: 5.5,
    height: 5.5,
    borderRadius: 3,
  },
});
