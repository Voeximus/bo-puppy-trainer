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
import { Fonts, Radii, Spacing, TouchTarget } from '@/src/theme/tokens';
import { useTheme } from '@/src/theme/useTheme';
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
  const { palette, cardShadow } = useTheme();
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
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: palette.bgCanvas }]}
      edges={['top']}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.headerBlock}>
          <Text style={[styles.pageTitle, { color: palette.inkPrimary }]}>
            Weekly Review
          </Text>
          <Text style={[styles.pageSub, { color: palette.inkMuted }]}>
            Consistency, command confidence, and bite-control trend for{' '}
            {profile.name}.
          </Text>
        </View>

        {/* Week Navigation Selector */}
        <View
          style={[
            styles.weekNavBar,
            { backgroundColor: palette.bgCard },
            cardShadow,
          ]}
        >
          <Pressable
            onPress={() => {
              triggerLightHaptic(preferences);
              setSelectedWeekStart(addDaysISO(selectedWeekStart, -7));
            }}
            style={[styles.navIconBtn, { backgroundColor: palette.bgSoft }]}
            accessibilityRole="button"
            accessibilityLabel="Previous week"
          >
            <Ionicons
              name="chevron-back"
              size={20}
              color={palette.inkPrimary}
            />
          </Pressable>

          <View style={styles.weekLabelWrap}>
            <Text
              style={[styles.weekRangeText, { color: palette.inkPrimary }]}
            >
              {formatWeekRangeLabel(selectedWeekStart)}
            </Text>
            <Text style={[styles.weekSubText, { color: palette.inkMuted }]}>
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
            style={[
              styles.navIconBtn,
              { backgroundColor: palette.bgSoft },
              isCurrentWeek && styles.navIconDisabled,
            ]}
            accessibilityRole="button"
            accessibilityLabel="Next week"
          >
            <Ionicons
              name="chevron-forward"
              size={20}
              color={isCurrentWeek ? palette.inkMuted : palette.inkPrimary}
            />
          </Pressable>
        </View>

        <WeekMatrix days={matrixDays} />
        <BiteTrendChart stats={biteStats} />

        {/* Command Confidence Tracker */}
        <View
          style={[
            styles.card,
            { backgroundColor: palette.bgCard },
            cardShadow,
          ]}
        >
          <View style={styles.cardHeader}>
            <Text style={[styles.cardTitle, { color: palette.inkPrimary }]}>
              Command Confidence
            </Text>
            <Text style={[styles.cardSubtitle, { color: palette.inkMuted }]}>
              Weighted by logged clean reps & calm session ratings
            </Text>
          </View>

          <View style={styles.cmdList}>
            {commandConfidence.map((item) => {
              const barWidth = `${item.confidenceScore}%` as const;
              const pillBg =
                item.trendLabel === 'Strong'
                  ? palette.accentForestTint
                  : item.trendLabel === 'Steady'
                    ? palette.accentSlateTint
                    : item.trendLabel === 'Building'
                      ? palette.accentOchreTint
                      : palette.bgSoft;
              const pillText =
                item.trendLabel === 'Strong'
                  ? palette.accentForestInk
                  : item.trendLabel === 'Steady'
                    ? palette.accentSlate
                    : item.trendLabel === 'Building'
                      ? palette.accentOchreInk
                      : palette.inkMuted;

              return (
                <View key={item.command} style={styles.cmdRow}>
                  <View style={styles.cmdTopRow}>
                    <View style={styles.cmdNameWrap}>
                      <Text
                        style={[styles.cmdName, { color: palette.inkPrimary }]}
                      >
                        {item.command}
                      </Text>
                      <Text
                        style={[styles.cmdMeta, { color: palette.inkMuted }]}
                      >
                        {item.totalCleanReps} reps · {item.sessionsLogged}{' '}
                        {item.sessionsLogged === 1 ? 'session' : 'sessions'}
                      </Text>
                    </View>

                    <View
                      style={[styles.trendPill, { backgroundColor: pillBg }]}
                    >
                      <Text
                        style={[styles.trendPillText, { color: pillText }]}
                      >
                        {item.trendLabel}
                      </Text>
                    </View>
                  </View>

                  <View
                    style={[
                      styles.barBg,
                      { backgroundColor: palette.bgSoft },
                    ]}
                  >
                    <View
                      style={[
                        styles.barFg,
                        {
                          width: barWidth,
                          backgroundColor:
                            item.trendLabel === 'Building'
                              ? palette.accentOchre
                              : palette.accentForest,
                        },
                      ]}
                    />
                  </View>
                </View>
              );
            })}
          </View>
        </View>

        {/* Weekly Notes */}
        <View
          style={[
            styles.card,
            { backgroundColor: palette.bgCard },
            cardShadow,
          ]}
        >
          <View style={styles.cardHeader}>
            <Text style={[styles.cardTitle, { color: palette.inkPrimary }]}>
              Weekly Breakthroughs
            </Text>
            <Text style={[styles.cardSubtitle, { color: palette.inkMuted }]}>
              Log what clicked for {profile.name} and what to adjust next week.
            </Text>
          </View>

          <TextInput
            value={draftNote}
            onChangeText={(txt) => {
              setDraftNote(txt);
              setNoteSavedToast(false);
            }}
            placeholder="e.g., Afternoon threshold drill improved! Fade Sit lure slightly faster next week."
            placeholderTextColor={palette.inkMuted}
            multiline
            style={[
              styles.noteInput,
              {
                backgroundColor: palette.bgSoft,
                color: palette.inkPrimary,
              },
            ]}
          />

          <Pressable
            onPress={handleSaveNote}
            style={({ pressed }) => [
              styles.saveNoteBtn,
              { backgroundColor: palette.accentForest },
              pressed && styles.pressed,
            ]}
            accessibilityRole="button"
            accessibilityLabel="Save weekly note"
          >
            <Ionicons
              name={noteSavedToast ? 'checkmark-circle' : 'save-outline'}
              size={18}
              color={palette.inkOnAccent}
            />
            <Text
              style={[styles.saveNoteText, { color: palette.inkOnAccent }]}
            >
              {noteSavedToast ? 'Weekly Note Saved' : 'Save Weekly Note'}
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
  },
  scrollContent: {
    padding: Spacing.lg,
    paddingBottom: 112,
    gap: Spacing.lg,
  },
  headerBlock: {
    gap: 4,
    paddingHorizontal: 4,
  },
  pageTitle: {
    fontFamily: Fonts.serifBold,
    fontSize: 28,
    letterSpacing: -0.4,
  },
  pageSub: {
    fontFamily: Fonts.sansRegular,
    fontSize: 14,
    lineHeight: 20,
  },
  weekNavBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: Radii.card,
    padding: 8,
  },
  navIconBtn: {
    width: TouchTarget.min,
    height: TouchTarget.min,
    borderRadius: Radii.inner,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navIconDisabled: {
    opacity: 0.4,
  },
  weekLabelWrap: {
    alignItems: 'center',
    gap: 2,
  },
  weekRangeText: {
    fontFamily: Fonts.sansBold,
    fontSize: 15.5,
  },
  weekSubText: {
    fontFamily: Fonts.sansMedium,
    fontSize: 12,
  },
  card: {
    borderRadius: Radii.card,
    padding: Spacing.xl,
    gap: Spacing.md,
  },
  cardHeader: {
    gap: 2,
  },
  cardTitle: {
    fontFamily: Fonts.serifSemi,
    fontSize: 17,
  },
  cardSubtitle: {
    fontFamily: Fonts.sansRegular,
    fontSize: 12.5,
  },
  cmdList: {
    gap: Spacing.md,
  },
  cmdRow: {
    gap: 7,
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
    fontFamily: Fonts.sansBold,
    fontSize: 15,
  },
  cmdMeta: {
    fontFamily: Fonts.sansMedium,
    fontSize: 12,
  },
  trendPill: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: Radii.pill,
  },
  trendPillText: {
    fontFamily: Fonts.sansSemi,
    fontSize: 11.5,
  },
  barBg: {
    height: 7,
    borderRadius: 4,
    overflow: 'hidden',
  },
  barFg: {
    height: '100%',
    borderRadius: 4,
  },
  noteInput: {
    borderRadius: Radii.inner,
    padding: Spacing.md + 2,
    minHeight: 96,
    fontFamily: Fonts.sansRegular,
    fontSize: 14,
    textAlignVertical: 'top',
  },
  saveNoteBtn: {
    minHeight: TouchTarget.comfortable,
    borderRadius: Radii.inner,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  saveNoteText: {
    fontFamily: Fonts.sansBold,
    fontSize: 15,
  },
  pressed: {
    opacity: 0.86,
  },
});
