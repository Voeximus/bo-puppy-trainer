import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Fonts, Radii, Spacing } from '@/src/theme/tokens';
import { useTheme } from '@/src/theme/useTheme';
import type { DailyBiteStat } from '@/src/types/models';

interface BiteTrendChartProps {
  stats: DailyBiteStat[];
}

export function BiteTrendChart({ stats }: BiteTrendChartProps) {
  const { palette, cardShadow } = useTheme();
  const totalRedirects = stats.reduce((s, d) => s + d.biteRedirects, 0);
  const totalOvertired = stats.reduce((s, d) => s + d.overtiredEnds, 0);
  const maxRedirects = Math.max(4, ...stats.map((d) => d.biteRedirects));

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: palette.bgCard },
        cardShadow,
      ]}
    >
      <View style={styles.header}>
        <Text style={[styles.title, { color: palette.inkPrimary }]}>
          Bite-Control Trend
        </Text>
        <Text style={[styles.subtitle, { color: palette.inkMuted }]}>
          Daily leash redirects & overtired crate rests
        </Text>
      </View>

      <View style={styles.summaryRow}>
        <View
          style={[
            styles.metricPill,
            { backgroundColor: palette.accentTerracottaTint },
          ]}
        >
          <View
            style={[
              styles.metricDot,
              { backgroundColor: palette.accentTerracotta },
            ]}
          />
          <Text
            style={[
              styles.metricText,
              { color: palette.accentTerracottaInk },
            ]}
          >
            {totalRedirects} redirects
          </Text>
        </View>
        <View
          style={[
            styles.metricPill,
            { backgroundColor: palette.accentOchreTint },
          ]}
        >
          <Ionicons
            name="moon-outline"
            size={13}
            color={palette.accentOchreInk}
          />
          <Text style={[styles.metricText, { color: palette.accentOchreInk }]}>
            {totalOvertired} overtired rests
          </Text>
        </View>
      </View>

      <View style={styles.chartArea}>
        {stats.map((day) => {
          const barHeight =
            day.biteRedirects > 0
              ? Math.max(
                  10,
                  Math.round((day.biteRedirects / maxRedirects) * 84)
                )
              : 4;
          return (
            <View key={day.dateISO} style={styles.barCol}>
              <Text
                style={[
                  styles.barValue,
                  { color: palette.accentTerracottaInk },
                ]}
              >
                {day.biteRedirects > 0 ? day.biteRedirects : ''}
              </Text>
              <View
                style={[
                  styles.barTrack,
                  { backgroundColor: palette.bgSoft },
                ]}
              >
                <View
                  style={[
                    styles.barFill,
                    {
                      height: barHeight,
                      backgroundColor:
                        day.biteRedirects > 0
                          ? palette.accentTerracotta
                          : palette.bgSubtleTrack,
                    },
                  ]}
                />
              </View>
              <Text style={[styles.barDayLabel, { color: palette.inkMuted }]}>
                {day.dayShort}
              </Text>
              <View style={styles.overtiredRow}>
                {day.overtiredEnds > 0 ? (
                  <View
                    style={[
                      styles.moonBadge,
                      { backgroundColor: palette.accentOchreTint },
                    ]}
                  >
                    <Ionicons
                      name="moon"
                      size={10}
                      color={palette.accentOchreInk}
                    />
                    <Text
                      style={[
                        styles.moonBadgeText,
                        { color: palette.accentOchreInk },
                      ]}
                    >
                      {day.overtiredEnds}
                    </Text>
                  </View>
                ) : (
                  <Text
                    style={[styles.emptyDash, { color: palette.inkMuted }]}
                  >
                    ·
                  </Text>
                )}
              </View>
            </View>
          );
        })}
      </View>

      <Text style={[styles.footerTip, { color: palette.inkMuted }]}>
        Goal: watch terracotta redirect bars shrink week over week as Boring
        Hands & 3-in/3-out crate naps take hold.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: Radii.card,
    padding: Spacing.xl,
    gap: Spacing.md,
  },
  header: {
    gap: 2,
  },
  title: {
    fontFamily: Fonts.serifSemi,
    fontSize: 17,
  },
  subtitle: {
    fontFamily: Fonts.sansRegular,
    fontSize: 12.5,
  },
  summaryRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  metricPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: Radii.pill,
  },
  metricDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  metricText: {
    fontFamily: Fonts.sansSemi,
    fontSize: 12,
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
    gap: 5,
  },
  barValue: {
    fontFamily: Fonts.sansBold,
    fontSize: 11,
    height: 14,
    fontVariant: ['tabular-nums'],
  },
  barTrack: {
    width: '72%',
    height: 88,
    borderRadius: 8,
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  barFill: {
    width: '100%',
    borderRadius: 8,
  },
  barDayLabel: {
    fontFamily: Fonts.sansSemi,
    fontSize: 11,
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
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderRadius: Radii.pill,
  },
  moonBadgeText: {
    fontFamily: Fonts.sansBold,
    fontSize: 10,
  },
  emptyDash: {
    fontFamily: Fonts.sansMedium,
    fontSize: 12,
    opacity: 0.45,
  },
  footerTip: {
    fontFamily: Fonts.sansRegular,
    fontSize: 12.5,
    lineHeight: 19,
  },
});
