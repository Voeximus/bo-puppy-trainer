import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { BLOCK_SLOT_ORDER } from '@/src/data/curriculum';
import { Colors, Radii, Spacing } from '@/src/theme/tokens';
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
  const totalCompleted = days.reduce((sum, d) => sum + d.completedCount, 0);
  const totalPartial = days.reduce((sum, d) => sum + d.partialCount, 0);

  return (
    <View style={styles.card}>
      <View style={styles.topRow}>
        <Text style={styles.title}>7-Day × 4-Block Matrix</Text>
        <Text style={styles.countBadge}>
          {totalCompleted}/28 full
          {totalPartial > 0 ? ` • ${totalPartial} partial` : ''}
        </Text>
      </View>

      {/* Column Headers (Days Mon–Sun) */}
      <View style={styles.gridRow}>
        <View style={styles.slotCol} />
        {days.map((day) => (
          <View
            key={day.dateISO}
            style={[styles.dayHeaderCell, day.isToday && styles.dayHeaderToday]}
          >
            <Text
              style={[
                styles.dayHeaderText,
                day.isToday && styles.dayHeaderTextToday,
              ]}
            >
              {day.dayShort}
            </Text>
            <Text
              style={[
                styles.dayHeaderNum,
                day.isToday && styles.dayHeaderTextToday,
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
            <Text style={styles.slotLabel}>{SLOT_SHORT_LABELS[slot]}</Text>
          </View>
          {days.map((day) => {
            const status = day.slots[slot];
            return (
              <View key={`${slot}-${day.dateISO}`} style={styles.cellWrap}>
                <View
                  style={[
                    styles.cell,
                    status === 'completed' && styles.cellCompleted,
                    status === 'partial' && styles.cellPartial,
                  ]}
                  accessibilityLabel={`${day.dayShort} ${slot}: ${status}`}
                >
                  {status === 'completed' ? (
                    <Ionicons name="checkmark" size={16} color={Colors.white} />
                  ) : status === 'partial' ? (
                    <Ionicons name="time" size={15} color={Colors.amberDark} />
                  ) : (
                    <View style={styles.missedDot} />
                  )}
                </View>
              </View>
            );
          })}
        </View>
      ))}

      {/* Legend */}
      <View style={styles.legendRow}>
        <View style={styles.legendItem}>
          <View style={[styles.legendSwatch, styles.cellCompleted]} />
          <Text style={styles.legendText}>Completed</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendSwatch, styles.cellPartial]} />
          <Text style={styles.legendText}>Partial / Early</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendSwatch, styles.legendMissed]} />
          <Text style={styles.legendText}>Missed</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.lg,
    gap: Spacing.sm,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  title: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.ink,
  },
  countBadge: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.primaryDark,
    backgroundColor: Colors.primarySoft,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: Radii.pill,
  },
  gridRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  slotCol: {
    width: 34,
    alignItems: 'flex-start',
  },
  slotLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.inkSecondary,
  },
  dayHeaderCell: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 4,
    borderRadius: Radii.sm,
  },
  dayHeaderToday: {
    backgroundColor: Colors.primarySoft,
  },
  dayHeaderText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.inkMuted,
  },
  dayHeaderNum: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.ink,
    fontVariant: ['tabular-nums'],
  },
  dayHeaderTextToday: {
    color: Colors.primaryDark,
  },
  cellWrap: {
    flex: 1,
    alignItems: 'center',
  },
  cell: {
    width: '100%',
    height: 32,
    borderRadius: Radii.sm,
    backgroundColor: Colors.canvas,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cellCompleted: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  cellPartial: {
    backgroundColor: Colors.amberSoft,
    borderColor: Colors.amber,
  },
  missedDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: Colors.borderStrong,
  },
  legendRow: {
    flexDirection: 'row',
    justifyContent: 'flex-start',
    gap: Spacing.lg,
    marginTop: 6,
    paddingTop: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendSwatch: {
    width: 12,
    height: 12,
    borderRadius: 4,
    borderWidth: 1,
  },
  legendMissed: {
    backgroundColor: Colors.canvas,
    borderColor: Colors.borderStrong,
  },
  legendText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.inkSecondary,
  },
});
