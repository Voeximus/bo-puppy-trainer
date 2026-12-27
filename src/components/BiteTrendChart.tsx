import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Colors, Radii, Spacing } from '@/src/theme/tokens';
import type { DailyBiteStat } from '@/src/types/models';

interface BiteTrendChartProps {
  stats: DailyBiteStat[];
}

export function BiteTrendChart({ stats }: BiteTrendChartProps) {
  const totalRedirects = stats.reduce((s, d) => s + d.biteRedirects, 0);
  const totalOvertired = stats.reduce((s, d) => s + d.overtiredEnds, 0);
  const maxRedirects = Math.max(4, ...stats.map((d) => d.biteRedirects));

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View>
          <Text style={styles.title}>Bite-Control Trend</Text>
          <Text style={styles.subtitle}>
            Daily bite redirects & overtired crate ends
          </Text>
        </View>
      </View>

      <View style={styles.summaryRow}>
        <View style={styles.metricPillRed}>
          <Ionicons name="hand-left" size={14} color={Colors.dangerDark} />
          <Text style={styles.metricRedText}>
            {totalRedirects} redirects
          </Text>
        </View>
        <View style={styles.metricPillAmber}>
          <Ionicons name="moon" size={14} color={Colors.amberDark} />
          <Text style={styles.metricAmberText}>
            {totalOvertired} overtired stops
          </Text>
        </View>
      </View>

      <View style={styles.chartArea}>
        {stats.map((day) => {
          const barHeight =
            day.biteRedirects > 0
              ? Math.max(10, Math.round((day.biteRedirects / maxRedirects) * 86))
              : 4;
          return (
            <View key={day.dateISO} style={styles.barCol}>
              <Text style={styles.barValue}>
                {day.biteRedirects > 0 ? day.biteRedirects : ''}
              </Text>
              <View style={styles.barTrack}>
                <View
                  style={[
                    styles.barFill,
                    { height: barHeight },
                    day.biteRedirects === 0 && styles.barFillZero,
                  ]}
                />
              </View>
              <Text style={styles.barDayLabel}>{day.dayShort}</Text>
              <View style={styles.overtiredRow}>
                {day.overtiredEnds > 0 ? (
                  <View style={styles.moonBadge}>
                    <Ionicons name="moon" size={10} color={Colors.amberDark} />
                    <Text style={styles.moonBadgeText}>
                      {day.overtiredEnds}
                    </Text>
                  </View>
                ) : (
                  <Text style={styles.emptyDash}>–</Text>
                )}
              </View>
            </View>
          );
        })}
      </View>

      <Text style={styles.footerTip}>
        Goal: watch coral redirect bars shrink week over week as Boring Hands & 3-in/3-out crate naps take hold.
      </Text>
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
    gap: Spacing.md,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  title: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.ink,
  },
  subtitle: {
    fontSize: 12,
    color: Colors.inkMuted,
    marginTop: 2,
  },
  summaryRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  metricPillRed: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.dangerSoft,
    borderWidth: 1,
    borderColor: Colors.dangerBorder,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radii.pill,
  },
  metricRedText: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.dangerDark,
  },
  metricPillAmber: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.amberSoft,
    borderWidth: 1,
    borderColor: Colors.amberBorder,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radii.pill,
  },
  metricAmberText: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.amberDark,
  },
  chartArea: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    paddingTop: Spacing.sm,
    paddingHorizontal: 4,
    gap: 6,
  },
  barCol: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
  },
  barValue: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.dangerDark,
    height: 14,
    fontVariant: ['tabular-nums'],
  },
  barTrack: {
    width: '72%',
    height: 90,
    backgroundColor: Colors.canvas,
    borderRadius: 6,
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  barFill: {
    width: '100%',
    backgroundColor: Colors.danger,
    borderRadius: 6,
  },
  barFillZero: {
    backgroundColor: Colors.border,
  },
  barDayLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.inkSecondary,
  },
  overtiredRow: {
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  moonBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    backgroundColor: Colors.amberSoft,
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderRadius: Radii.pill,
  },
  moonBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: Colors.amberDark,
  },
  emptyDash: {
    fontSize: 11,
    color: Colors.borderStrong,
  },
  footerTip: {
    fontSize: 12,
    color: Colors.inkSecondary,
    lineHeight: 18,
  },
});
