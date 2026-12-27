import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BiteTrendChart } from '@/src/components/BiteTrendChart';
import { WeekMatrix } from '@/src/components/WeekMatrix';
import { useAppStore } from '@/src/store/useAppStore';
import { Colors, Radii, Spacing, TouchTarget } from '@/src/theme/tokens';
import {
  computeCommandConfidence,
  computeDailyBiteTrend,
  computeWeekMatrix,
} from '@/src/utils/analytics';
import {
  addDaysISO,
  formatWeekRangeLabel,
  getWeekStartISO,
  toLocalDateISO,
} from '@/src/utils/dates';
import { triggerLightHaptic, triggerSuccessHaptic } from '@/src/utils/feedback';

export default function WeekScreen() {
  const sessions = useAppStore((s) => s.sessions);
  const weeklyNotes = useAppStore((s) => s.weeklyNotes);
  const saveWeeklyNote = useAppStore((s) => s.saveWeeklyNote);
  const profile = useAppStore((s) => s.profile);
  const preferences = useAppStore((s) => s.preferences);

  const todayISO = toLocalDateISO();
  const currentWeekStart = getWeekStartISO(todayISO);
  const [selectedWeekStart, setSelectedWeekStart] = useState(currentWeekStart);

  const existingNote = weeklyNotes[selectedWeekStart]?.note ?? '';
  const [draftNote, setDraftNote] = useState(existingNote);
  const [noteSavedToast, setNoteSavedToast] = useState(false);

  useEffect(() => {
    setDraftNote(weeklyNotes[selectedWeekStart]?.note ?? '');
    setNoteSavedToast(false);
  }, [selectedWeekStart, weeklyNotes]);

  const matrixDays = useMemo(
    () => computeWeekMatrix(sessions, selectedWeekStart, todayISO),
    [sessions, selectedWeekStart, todayISO]
  );

  const biteStats = useMemo(
    () => computeDailyBiteTrend(sessions, selectedWeekStart, todayISO),
    [sessions, selectedWeekStart, todayISO]
  );

  const commandConfidence = useMemo(
    () => computeCommandConfidence(sessions, selectedWeekStart),
    [sessions, selectedWeekStart]
  );

  const isCurrentWeek = selectedWeekStart === currentWeekStart;

  const handleSaveNote = async () => {
    await saveWeeklyNote(selectedWeekStart, draftNote.trim());
    triggerSuccessHaptic(preferences);
    setNoteSavedToast(true);
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.headerBlock}>
          <Text style={styles.pageTitle}>Weekly Review</Text>
          <Text style={styles.pageSub}>
            Consistency, command confidence, and bite-control progress for {profile.name}.
          </Text>
        </View>

        {/* Week Navigation Selector */}
        <View style={styles.weekNavBar}>
          <Pressable
            onPress={() => {
              triggerLightHaptic(preferences);
              setSelectedWeekStart(addDaysISO(selectedWeekStart, -7));
            }}
            style={styles.navIconBtn}
            accessibilityRole="button"
            accessibilityLabel="Previous week"
          >
            <Ionicons name="chevron-back" size={22} color={Colors.ink} />
          </Pressable>

          <View style={styles.weekLabelWrap}>
            <Text style={styles.weekRangeText}>
              {formatWeekRangeLabel(selectedWeekStart)}
            </Text>
            <Text style={styles.weekSubText}>
              {isCurrentWeek ? 'Current Week' : 'Past Week'}
            </Text>
          </View>

          <Pressable
            onPress={() => {
              if (isCurrentWeek) return;
              triggerLightHaptic(preferences);
              setSelectedWeekStart(addDaysISO(selectedWeekStart, 7));
            }}
            disabled={isCurrentWeek}
            style={[styles.navIconBtn, isCurrentWeek && styles.navIconDisabled]}
            accessibilityRole="button"
            accessibilityLabel="Next week"
          >
            <Ionicons
              name="chevron-forward"
              size={22}
              color={isCurrentWeek ? Colors.borderStrong : Colors.ink}
            />
          </Pressable>
        </View>

        {/* 7-Day x 4-Block Matrix */}
        <WeekMatrix days={matrixDays} />

        {/* Bite-Control Trend Chart */}
        <BiteTrendChart stats={biteStats} />

        {/* Command Confidence Tracker */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Command Confidence Tracker</Text>
          <Text style={styles.cardSubtitle}>
            Based on logged clean reps & session calm ratings this week
          </Text>

          <View style={styles.cmdList}>
            {commandConfidence.map((item) => {
              const barWidth = `${item.confidenceScore}%` as const;
              const pillBg =
                item.trendLabel === 'Strong'
                  ? Colors.primarySoft
                  : item.trendLabel === 'Steady'
                    ? Colors.slateSoft
                    : item.trendLabel === 'Building'
                      ? Colors.amberSoft
                      : Colors.surfaceSoft;
              const pillText =
                item.trendLabel === 'Strong'
                  ? Colors.primaryDark
                  : item.trendLabel === 'Steady'
                    ? Colors.slate
                    : item.trendLabel === 'Building'
                      ? Colors.amberDark
                      : Colors.inkMuted;

              return (
                <View key={item.command} style={styles.cmdRow}>
                  <View style={styles.cmdTopRow}>
                    <View style={styles.cmdNameWrap}>
                      <Text style={styles.cmdName}>{item.command}</Text>
                      <Text style={styles.cmdMeta}>
                        {item.totalCleanReps} reps • {item.sessionsLogged}{' '}
                        {item.sessionsLogged === 1 ? 'session' : 'sessions'}
                      </Text>
                    </View>

                    <View style={[styles.trendPill, { backgroundColor: pillBg }]}>
                      <Text style={[styles.trendPillText, { color: pillText }]}>
                        {item.trendLabel}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.barBg}>
                    <View
                      style={[
                        styles.barFg,
                        { width: barWidth },
                        item.trendLabel === 'Building' && styles.barFgAmber,
                      ]}
                    />
                  </View>
                </View>
              );
            })}
          </View>
        </View>

        {/* Weekly Notes */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Weekly Breakthroughs & Adjustments</Text>
          <Text style={styles.cardSubtitle}>
            Log what clicked for {profile.name} and what to adjust next week.
          </Text>

          <TextInput
            value={draftNote}
            onChangeText={(txt) => {
              setDraftNote(txt);
              setNoteSavedToast(false);
            }}
            placeholder="e.g., Afternoon threshold drill improved! Fade Sit lure slightly faster next week."
            placeholderTextColor={Colors.inkMuted}
            multiline
            style={styles.noteInput}
          />

          <Pressable
            onPress={handleSaveNote}
            style={({ pressed }) => [styles.saveNoteBtn, pressed && styles.pressed]}
            accessibilityRole="button"
            accessibilityLabel="Save weekly note"
          >
            <Ionicons name="save-outline" size={18} color={Colors.white} />
            <Text style={styles.saveNoteText}>
              {noteSavedToast ? 'Weekly Note Saved ✓' : 'Save Weekly Note'}
            </Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.canvas,
  },
  scrollContent: {
    padding: Spacing.lg,
    paddingBottom: 112,
    gap: Spacing.lg,
  },
  headerBlock: {
    gap: 4,
  },
  pageTitle: {
    fontSize: 26,
    fontWeight: '800',
    color: Colors.ink,
  },
  pageSub: {
    fontSize: 14,
    color: Colors.inkSecondary,
    lineHeight: 20,
  },
  weekNavBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 6,
  },
  navIconBtn: {
    width: TouchTarget.min,
    height: TouchTarget.min,
    borderRadius: Radii.md,
    backgroundColor: Colors.canvas,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navIconDisabled: {
    opacity: 0.45,
  },
  weekLabelWrap: {
    alignItems: 'center',
  },
  weekRangeText: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.ink,
  },
  weekSubText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.inkMuted,
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.lg,
    gap: Spacing.md,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.ink,
  },
  cardSubtitle: {
    fontSize: 12,
    color: Colors.inkMuted,
    marginTop: -8,
  },
  cmdList: {
    gap: Spacing.md,
  },
  cmdRow: {
    gap: 6,
  },
  cmdTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cmdNameWrap: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 8,
  },
  cmdName: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.ink,
  },
  cmdMeta: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.inkMuted,
  },
  trendPill: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: Radii.pill,
  },
  trendPillText: {
    fontSize: 11,
    fontWeight: '800',
  },
  barBg: {
    height: 8,
    backgroundColor: Colors.surfaceSoft,
    borderRadius: 4,
    overflow: 'hidden',
  },
  barFg: {
    height: '100%',
    backgroundColor: Colors.primary,
    borderRadius: 4,
  },
  barFgAmber: {
    backgroundColor: Colors.amber,
  },
  noteInput: {
    backgroundColor: Colors.canvas,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radii.md,
    padding: Spacing.md,
    minHeight: 96,
    fontSize: 14,
    color: Colors.ink,
    textAlignVertical: 'top',
  },
  saveNoteBtn: {
    minHeight: TouchTarget.comfortable,
    borderRadius: Radii.md,
    backgroundColor: Colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  saveNoteText: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.white,
  },
  pressed: {
    opacity: 0.86,
  },
});
