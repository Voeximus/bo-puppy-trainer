import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { BLOCK_SLOT_ORDER } from '@/src/data/curriculum';
import { Fonts, Radii, Spacing } from '@/src/theme/tokens';
import { useTheme } from '@/src/theme/useTheme';
import type { BlockSlot } from '@/src/types/models';
import type { WeekMatrixDay } from '@/src/utils/analytics';

const SLOT_SHORT_LABELS: Record<BlockSlot, string> = {
  morning: 'AM',
  midday: 'Mid',
  afternoon: 'PM',
  evening: 'Eve',
};

interface WeekMatrixProps {
  days: WeekMatrixDay[];
}

export function WeekMatrix({ days }: WeekMatrixProps) {
  const { palette, cardShadow } = useTheme();
  const totalCompleted = days.reduce((sum, d) => sum + d.completedCount, 0);
  const totalPartial = days.reduce((sum, d) => sum + d.partialCount, 0);

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: palette.bgCard },
        cardShadow,
      ]}
    >
      <View style={styles.topRow}>
        <Text style={[styles.title, { color: palette.inkPrimary }]}>
          7-Day × 4-Block Matrix
        </Text>
        <View
          style={[
            styles.countBadge,
            { backgroundColor: palette.accentForestTint },
          ]}
        >
          <Text
            style={[
              styles.countBadgeText,
              { color: palette.accentForestInk },
            ]}
          >
            {totalCompleted}/28 full
            {totalPartial > 0 ? ` · ${totalPartial} partial` : ''}
          </Text>
        </View>
      </View>

      {/* Column Headers (Mon–Sun) */}
      <View style={styles.gridRow}>
        <View style={styles.slotCol} />
        {days.map((day) => (
          <View
            key={day.dateISO}
            style={[
              styles.dayHeaderCell,
              day.isToday && { backgroundColor: palette.accentForestTint },
            ]}
          >
            <Text
              style={[
                styles.dayHeaderText,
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
                styles.dayHeaderNum,
                {
                  color: day.isToday
                    ? palette.accentForestInk
                    : palette.inkPrimary,
                },
              ]}
            >
              {day.dayNumber}
            </Text>
          </View>
        ))}
      </View>

      {/* 4 Block Rows */}
      {BLOCK_SLOT_ORDER.map((slot) => (
        <View key={slot} style={styles.gridRow}>
          <View style={styles.slotCol}>
            <Text style={[styles.slotLabel, { color: palette.inkMuted }]}>
              {SLOT_SHORT_LABELS[slot]}
            </Text>
          </View>
          {days.map((day) => {
            const status = day.slots[slot];
            return (
              <View key={`${slot}-${day.dateISO}`} style={styles.cellWrap}>
                <View
                  style={[
                    styles.cell,
                    {
                      backgroundColor:
                        status === 'completed'
                          ? palette.accentForest
                          : status === 'partial'
                            ? palette.accentOchreTint
                            : palette.bgSoft,
                    },
                  ]}
                  accessibilityLabel={`${day.dayShort} ${slot}: ${status}`}
                >
                  {status === 'completed' ? (
                    <Ionicons
                      name="checkmark"
                      size={15}
                      color={palette.inkOnAccent}
                    />
                  ) : status === 'partial' ? (
                    <Ionicons
                      name="time"
                      size={14}
                      color={palette.accentOchreInk}
                    />
                  ) : (
                    <View
                      style={[
                        styles.missedDot,
                        { backgroundColor: palette.bgSubtleTrack },
                      ]}
                    />
                  )}
                </View>
              </View>
            );
          })}
        </View>
      ))}

      {/* Legend */}
      <View style={[styles.legendRow, { borderTopColor: palette.hairline }]}>
        <View style={styles.legendItem}>
          <View
            style={[
              styles.legendSwatch,
              { backgroundColor: palette.accentForest },
            ]}
          />
          <Text style={[styles.legendText, { color: palette.inkMuted }]}>
            Completed
          </Text>
        </View>
        <View style={styles.legendItem}>
          <View
            style={[
              styles.legendSwatch,
              { backgroundColor: palette.accentOchreTint },
            ]}
          />
          <Text style={[styles.legendText, { color: palette.inkMuted }]}>
            Partial
          </Text>
        </View>
        <View style={styles.legendItem}>
          <View
            style={[
              styles.legendSwatch,
              { backgroundColor: palette.bgSoft },
            ]}
          />
          <Text style={[styles.legendText, { color: palette.inkMuted }]}>
            Missed
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: Radii.card,
    padding: Spacing.xl,
    gap: Spacing.sm + 2,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
    gap: Spacing.sm,
  },
  title: {
    fontFamily: Fonts.serifSemi,
    fontSize: 17,
  },
  countBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radii.pill,
  },
  countBadgeText: {
    fontFamily: Fonts.sansSemi,
    fontSize: 11.5,
  },
  gridRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  slotCol: {
    width: 32,
    alignItems: 'flex-start',
  },
  slotLabel: {
    fontFamily: Fonts.sansSemi,
    fontSize: 11.5,
  },
  dayHeaderCell: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 5,
    borderRadius: Radii.sm,
  },
  dayHeaderText: {
    fontFamily: Fonts.sansSemi,
    fontSize: 10.5,
  },
  dayHeaderNum: {
    fontFamily: Fonts.sansBold,
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  cellWrap: {
    flex: 1,
    alignItems: 'center',
  },
  cell: {
    width: '100%',
    height: 32,
    borderRadius: Radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  missedDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
  },
  legendRow: {
    flexDirection: 'row',
    gap: Spacing.lg,
    marginTop: 6,
    paddingTop: Spacing.md,
    borderTopWidth: 1,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendSwatch: {
    width: 11,
    height: 11,
    borderRadius: 4,
  },
  legendText: {
    fontFamily: Fonts.sansMedium,
    fontSize: 12,
  },
});
