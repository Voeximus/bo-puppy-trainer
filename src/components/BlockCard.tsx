import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Fonts, Radii, Spacing, TouchTarget } from '@/src/theme/tokens';
import { useTheme } from '@/src/theme/useTheme';
import type {
  BlockCompletionStatus,
  BlockTemplate,
  SessionLog,
} from '@/src/types/models';
import { formatTime12h } from '@/src/utils/dates';

interface BlockCardProps {
  block: BlockTemplate;
  scheduledTimeHHMM: string;
  status: BlockCompletionStatus;
  latestSession?: SessionLog;
  onStart: () => void;
}

export function BlockCard({
  block,
  scheduledTimeHHMM,
  status,
  latestSession,
  onStart,
}: BlockCardProps) {
  const { palette, cardShadow } = useTheme();
  const hasHardCap = block.drills.some((d) => d.hardCapEnforced);
  const isDone = status === 'completed';
  const isPartial = status === 'partial';

  const loggedReps = latestSession
    ? latestSession.drillLogs.reduce((sum, d) => sum + d.cleanReps, 0)
    : 0;
  const loggedRedirects = latestSession
    ? latestSession.drillLogs.reduce((sum, d) => sum + d.biteRedirects, 0)
    : 0;

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: palette.bgCard },
        cardShadow,
      ]}
    >
      <View style={styles.topRow}>
        <View style={styles.titleWrap}>
          <Text style={[styles.eyebrow, { color: palette.inkMuted }]}>
            BLOCK {block.order}  ·  {formatTime12h(scheduledTimeHHMM)}
          </Text>
          <Text style={[styles.title, { color: palette.inkPrimary }]}>
            {block.title}
          </Text>
        </View>

        <View
          style={[
            styles.statusPill,
            {
              backgroundColor: isDone
                ? palette.accentForestTint
                : isPartial
                  ? palette.accentOchreTint
                  : palette.bgSoft,
            },
          ]}
        >
          <Ionicons
            name={
              isDone
                ? 'checkmark-circle'
                : isPartial
                  ? 'time'
                  : 'time-outline'
            }
            size={14}
            color={
              isDone
                ? palette.accentForestInk
                : isPartial
                  ? palette.accentOchreInk
                  : palette.inkMuted
            }
          />
          <Text
            style={[
              styles.statusText,
              {
                color: isDone
                  ? palette.accentForestInk
                  : isPartial
                    ? palette.accentOchreInk
                    : palette.inkMuted,
              },
            ]}
          >
            {isDone ? 'Done' : isPartial ? 'Partial' : '15 min'}
          </Text>
        </View>
      </View>

      {(block.usesMealKibble || hasHardCap) && (
        <View style={styles.badgesRow}>
          {block.usesMealKibble && (
            <View
              style={[
                styles.mealBadge,
                { backgroundColor: palette.accentOchreTint },
              ]}
            >
              <Text
                style={[styles.mealBadgeText, { color: palette.accentOchreInk }]}
              >
                {block.windowLabel} Kibble
              </Text>
            </View>
          )}
          {hasHardCap && (
            <View style={styles.capInline}>
              <View
                style={[
                  styles.capDot,
                  { backgroundColor: palette.accentTerracotta },
                ]}
              />
              <Text
                style={[
                  styles.capText,
                  { color: palette.accentTerracottaInk },
                ]}
              >
                Strict 5m Cap
              </Text>
            </View>
          )}
        </View>
      )}

      {/* Concentric 16px soft inset drill preview */}
      <View style={[styles.drillList, { backgroundColor: palette.bgSoft }]}>
        {block.drills.map((drill, idx) => (
          <View key={drill.id} style={styles.drillRow}>
            <Text style={[styles.drillIndex, { color: palette.accentForest }]}>
              {idx + 1}
            </Text>
            <Text
              style={[styles.drillText, { color: palette.inkBody }]}
              numberOfLines={1}
            >
              {drill.shortTitle}
            </Text>
            <Text style={[styles.drillMins, { color: palette.inkMuted }]}>
              {Math.round(drill.durationSeconds / 60)}m
            </Text>
          </View>
        ))}
      </View>

      {latestSession && (
        <View
          style={[
            styles.lastLogBar,
            { backgroundColor: palette.accentForestCallout },
          ]}
        >
          <Text
            style={[styles.lastLogText, { color: palette.accentForestInk }]}
          >
            Logged: {latestSession.mood} · {loggedReps} clean reps
            {loggedRedirects > 0 ? ` · ${loggedRedirects} redirects` : ''}
            {latestSession.endedEarlyOvertired ? ' · Crate rest' : ''}
          </Text>
        </View>
      )}

      <Pressable
        onPress={onStart}
        style={({ pressed }) => [
          styles.startBtn,
          {
            backgroundColor: isDone
              ? palette.accentForestTint
              : palette.accentForest,
          },
          pressed && styles.startBtnPressed,
        ]}
        accessibilityRole="button"
        accessibilityLabel={`${isDone ? 'Run' : 'Start'} ${block.title}`}
      >
        <Ionicons
          name={isDone ? 'refresh' : 'play'}
          size={17}
          color={isDone ? palette.accentForestInk : palette.inkOnAccent}
        />
        <Text
          style={[
            styles.startBtnText,
            {
              color: isDone ? palette.accentForestInk : palette.inkOnAccent,
            },
          ]}
        >
          {isDone
            ? 'Run Block Again'
            : isPartial
              ? 'Resume / Redo Block'
              : 'Start Block'}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: Radii.card,
    padding: Spacing.xl,
    gap: Spacing.md,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: Spacing.sm,
  },
  titleWrap: {
    flex: 1,
    gap: 3,
  },
  eyebrow: {
    fontFamily: Fonts.sansBold,
    fontSize: 11,
    letterSpacing: 0.9,
  },
  title: {
    fontFamily: Fonts.serifBold,
    fontSize: 21,
    lineHeight: 26,
    letterSpacing: -0.25,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: Radii.pill,
  },
  statusText: {
    fontFamily: Fonts.sansSemi,
    fontSize: 12,
  },
  badgesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: -4,
  },
  mealBadge: {
    paddingHorizontal: 11,
    paddingVertical: 4,
    borderRadius: Radii.pill,
  },
  mealBadgeText: {
    fontFamily: Fonts.sansSemi,
    fontSize: 12,
  },
  capInline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  capDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  capText: {
    fontFamily: Fonts.sansSemi,
    fontSize: 12,
  },
  drillList: {
    borderRadius: Radii.inner,
    paddingHorizontal: Spacing.md + 2,
    paddingVertical: Spacing.sm + 3,
    gap: 7,
  },
  drillRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  drillIndex: {
    fontFamily: Fonts.sansBold,
    fontSize: 12.5,
    width: 14,
  },
  drillText: {
    flex: 1,
    fontFamily: Fonts.sansMedium,
    fontSize: 13.5,
  },
  drillMins: {
    fontFamily: Fonts.sansSemi,
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  lastLogBar: {
    borderRadius: Radii.inner - 4,
    paddingHorizontal: Spacing.md,
    paddingVertical: 8,
  },
  lastLogText: {
    fontFamily: Fonts.sansMedium,
    fontSize: 12.5,
  },
  startBtn: {
    minHeight: TouchTarget.comfortable,
    borderRadius: Radii.inner,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  startBtnPressed: {
    opacity: 0.86,
  },
  startBtnText: {
    fontFamily: Fonts.sansBold,
    fontSize: 15,
  },
});
