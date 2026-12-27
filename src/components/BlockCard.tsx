import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Colors, Radii, Spacing, TouchTarget } from '@/src/theme/tokens';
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
        isDone && styles.cardDone,
        isPartial && styles.cardPartial,
      ]}
    >
      <View style={styles.topRow}>
        <View style={styles.titleWrap}>
          <View style={styles.orderRow}>
            <Text style={styles.slotNumber}>BLOCK {block.order}</Text>
            <Text style={styles.timeText}>• {formatTime12h(scheduledTimeHHMM)}</Text>
          </View>
          <Text style={styles.title}>{block.title}</Text>
        </View>

        <View
          style={[
            styles.statusPill,
            isDone && styles.statusPillDone,
            isPartial && styles.statusPillPartial,
          ]}
        >
          <Ionicons
            name={
              isDone
                ? 'checkmark-circle'
                : isPartial
                  ? 'time'
                  : 'ellipse-outline'
            }
            size={15}
            color={
              isDone
                ? Colors.primaryDark
                : isPartial
                  ? Colors.amberDark
                  : Colors.inkMuted
            }
          />
          <Text
            style={[
              styles.statusText,
              isDone && styles.statusTextDone,
              isPartial && styles.statusTextPartial,
            ]}
          >
            {isDone ? 'Done' : isPartial ? 'Partial' : '15 min'}
          </Text>
        </View>
      </View>

      <View style={styles.badgesRow}>
        {block.usesMealKibble && (
          <View style={styles.mealBadge}>
            <Ionicons name="restaurant-outline" size={13} color={Colors.amberDark} />
            <Text style={styles.mealBadgeText}>
              {block.windowLabel} Kibble
            </Text>
          </View>
        )}
        {hasHardCap && (
          <View style={styles.capBadge}>
            <Ionicons name="shield-checkmark-outline" size={13} color={Colors.dangerDark} />
            <Text style={styles.capBadgeText}>Strict 5m Cap</Text>
          </View>
        )}
        {!block.usesMealKibble && (
          <View style={styles.windowBadge}>
            <Text style={styles.windowBadgeText}>{block.windowLabel}</Text>
          </View>
        )}
      </View>

      <View style={styles.drillList}>
        {block.drills.map((drill, idx) => (
          <View key={drill.id} style={styles.drillRow}>
            <Text style={styles.drillIndex}>{idx + 1}.</Text>
            <Text style={styles.drillText} numberOfLines={1}>
              {drill.shortTitle}
            </Text>
            <Text style={styles.drillMins}>
              {Math.round(drill.durationSeconds / 60)}m
            </Text>
          </View>
        ))}
      </View>

      {latestSession && (
        <View style={styles.lastLogBar}>
          <Text style={styles.lastLogText}>
            Logged: {latestSession.mood.toUpperCase()} • {loggedReps} clean reps
            {loggedRedirects > 0 ? ` • ${loggedRedirects} bite redirects` : ''}
            {latestSession.endedEarlyOvertired ? ' • Crate nap' : ''}
          </Text>
        </View>
      )}

      <Pressable
        onPress={onStart}
        style={({ pressed }) => [
          styles.startBtn,
          isDone && styles.startBtnSecondary,
          pressed && styles.startBtnPressed,
        ]}
        accessibilityRole="button"
        accessibilityLabel={`${isDone ? 'Run' : 'Start'} ${block.title}`}
      >
        <Ionicons
          name={isDone ? 'refresh' : 'play'}
          size={18}
          color={isDone ? Colors.primaryDark : Colors.white}
        />
        <Text
          style={[
            styles.startBtnText,
            isDone && styles.startBtnTextSecondary,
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
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.lg,
    gap: Spacing.sm,
  },
  cardDone: {
    borderColor: Colors.primaryBorder,
    backgroundColor: '#FAFDFB',
  },
  cardPartial: {
    borderColor: Colors.amberBorder,
    backgroundColor: '#FFFDF9',
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: Spacing.sm,
  },
  titleWrap: {
    flex: 1,
  },
  orderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginBottom: 2,
  },
  slotNumber: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.9,
    color: Colors.primary,
  },
  timeText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.inkMuted,
  },
  title: {
    fontSize: 19,
    fontWeight: '800',
    color: Colors.ink,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radii.pill,
    backgroundColor: Colors.surfaceSoft,
  },
  statusPillDone: {
    backgroundColor: Colors.primarySoft,
  },
  statusPillPartial: {
    backgroundColor: Colors.amberSoft,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.inkSecondary,
  },
  statusTextDone: {
    color: Colors.primaryDark,
  },
  statusTextPartial: {
    color: Colors.amberDark,
  },
  badgesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  mealBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.amberSoft,
    borderWidth: 1,
    borderColor: Colors.amberBorder,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: Radii.pill,
  },
  mealBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.amberDark,
  },
  capBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.dangerSoft,
    borderWidth: 1,
    borderColor: Colors.dangerBorder,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: Radii.pill,
  },
  capBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.dangerDark,
  },
  windowBadge: {
    backgroundColor: Colors.surfaceSoft,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: Radii.pill,
  },
  windowBadgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.inkSecondary,
  },
  drillList: {
    backgroundColor: Colors.canvas,
    borderRadius: Radii.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    gap: 5,
  },
  drillRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  drillIndex: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.primary,
    width: 16,
  },
  drillText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    color: Colors.ink,
  },
  drillMins: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.inkMuted,
    fontVariant: ['tabular-nums'],
  },
  lastLogBar: {
    backgroundColor: Colors.primarySoft,
    borderRadius: Radii.sm,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 6,
  },
  lastLogText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.primaryDark,
  },
  startBtn: {
    marginTop: 2,
    minHeight: TouchTarget.comfortable,
    borderRadius: Radii.md,
    backgroundColor: Colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  startBtnSecondary: {
    backgroundColor: Colors.primarySoft,
    borderWidth: 1,
    borderColor: Colors.primaryBorder,
  },
  startBtnPressed: {
    opacity: 0.86,
  },
  startBtnText: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.white,
  },
  startBtnTextSecondary: {
    color: Colors.primaryDark,
  },
});
