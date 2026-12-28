import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useMemo } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BlockCard } from '@/src/components/BlockCard';
import { InstallAppCard } from '@/src/components/InstallAppCard';
import { ProgressRing } from '@/src/components/ProgressRing';
import { WeekStrip } from '@/src/components/WeekStrip';
import { BLOCK_TEMPLATES } from '@/src/data/curriculum';
import { useAppStore } from '@/src/store/useAppStore';
import { Fonts, Radii, Spacing } from '@/src/theme/tokens';
import { useTheme } from '@/src/theme/useTheme';
import { computeDaySummary, computeWeekMatrix } from '@/src/utils/analytics';
import {
  calculateAgeInWeeks,
  getWeekStartISO,
  toLocalDateISO,
} from '@/src/utils/dates';

export default function TodayScreen() {
  const { palette, cardShadow } = useTheme();
  const profile = useAppStore((s) => s.profile);
  const sessions = useAppStore((s) => s.sessions);
  const [hideInstallBanner, setHideInstallBanner] = React.useState(false);

  const todayISO = toLocalDateISO();
  const weekStartISO = getWeekStartISO(todayISO);

  const age = useMemo(
    () => calculateAgeInWeeks(profile.birthDateISO, todayISO),
    [profile.birthDateISO, todayISO]
  );

  const daySummary = useMemo(
    () => computeDaySummary(sessions, todayISO),
    [sessions, todayISO]
  );

  const weekDays = useMemo(
    () => computeWeekMatrix(sessions, weekStartISO, todayISO),
    [sessions, weekStartISO, todayISO]
  );

  const todayDisplay = useMemo(() => {
    const now = new Date();
    return now.toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'short',
      day: 'numeric',
    });
  }, []);

  const nextRecommendedSlot = useMemo(() => {
    const next = BLOCK_TEMPLATES.find(
      (b) => daySummary.blockStatuses[b.slot] === 'missed'
    );
    return next?.title ?? 'All 4 Blocks Complete';
  }, [daySummary.blockStatuses]);

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: palette.bgCanvas }]}
      edges={['top']}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Daily Progress Sculptural Hero Card */}
        <View
          style={[
            styles.heroCard,
            { backgroundColor: palette.bgCard },
            cardShadow,
          ]}
        >
          <View style={styles.heroTextCol}>
            <Text style={[styles.dateEyebrow, { color: palette.inkMuted }]}>
              {todayDisplay.toUpperCase()}
            </Text>
            <Text style={[styles.heroName, { color: palette.inkPrimary }]}>
              {profile.name}’s Daily Plan
            </Text>

            <View
              style={[
                styles.agePill,
                { backgroundColor: palette.accentForestTint },
              ]}
            >
              <Ionicons
                name="paw"
                size={13}
                color={palette.accentForestInk}
              />
              <Text
                style={[styles.agePillText, { color: palette.accentForestInk }]}
              >
                {age.weeks} wks
                {age.remainingDays > 0 ? ` ${age.remainingDays}d` : ''} old
              </Text>
            </View>

            <View style={styles.heroMetaList}>
              <Text style={[styles.heroMetaLine, { color: palette.inkMuted }]}>
                Next:{' '}
                <Text
                  style={[styles.heroMetaBold, { color: palette.inkPrimary }]}
                >
                  {nextRecommendedSlot}
                </Text>
              </Text>
              <Text style={[styles.heroMetaLine, { color: palette.inkMuted }]}>
                Today:{' '}
                <Text
                  style={[styles.heroMetaBold, { color: palette.inkPrimary }]}
                >
                  {daySummary.totalCleanReps} reps
                </Text>
                {'  ·  '}
                <Text
                  style={[styles.heroMetaBold, { color: palette.inkPrimary }]}
                >
                  {daySummary.totalBiteRedirects} redirects
                </Text>
              </Text>
            </View>
          </View>

          <ProgressRing
            minutesCompleted={daySummary.totalMinutes}
            minutesGoal={60}
            blocksCompleted={daySummary.completedBlocksCount}
            blocksGoal={4}
          />
        </View>

        {/* Compact 7-Day Mon-Sun Week Strip */}
        <WeekStrip
          days={weekDays}
          onPressStrip={() => router.push('/(tabs)/week')}
        />

        {/* One-tap Install Banner (browser tab only, hidden once installed) */}
        {!hideInstallBanner && (
          <InstallAppCard
            compact
            onDismiss={() => setHideInstallBanner(true)}
          />
        )}

        {/* Section Header */}
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: palette.inkPrimary }]}>
            Daily Training Blocks
          </Text>
          <Text style={[styles.sectionSub, { color: palette.inkMuted }]}>
            4 × 15 min · One-handed · 3 drills each
          </Text>
        </View>

        {/* 4 Chronological Daily Training Block Cards */}
        <View style={styles.blocksList}>
          {BLOCK_TEMPLATES.map((block) => (
            <BlockCard
              key={block.id}
              block={block}
              scheduledTimeHHMM={profile.blockReminderTimes[block.slot]}
              status={daySummary.blockStatuses[block.slot]}
              latestSession={daySummary.latestBySlot[block.slot]}
              onStart={() => router.push(`/session/${block.id}`)}
            />
          ))}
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
  heroCard: {
    borderRadius: Radii.card,
    padding: Spacing.xl,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.md,
  },
  heroTextCol: {
    flex: 1,
    gap: 7,
  },
  dateEyebrow: {
    fontFamily: Fonts.sansBold,
    fontSize: 11,
    letterSpacing: 0.9,
  },
  heroName: {
    fontFamily: Fonts.serifBold,
    fontSize: 24,
    lineHeight: 29,
    letterSpacing: -0.35,
  },
  agePill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radii.pill,
  },
  agePillText: {
    fontFamily: Fonts.sansSemi,
    fontSize: 12,
  },
  heroMetaList: {
    marginTop: 2,
    gap: 3,
  },
  heroMetaLine: {
    fontFamily: Fonts.sansRegular,
    fontSize: 13,
  },
  heroMetaBold: {
    fontFamily: Fonts.sansSemi,
  },
  sectionHeader: {
    gap: 2,
    paddingHorizontal: 4,
    marginBottom: -Spacing.sm,
  },
  sectionTitle: {
    fontFamily: Fonts.serifBold,
    fontSize: 20,
    letterSpacing: -0.25,
  },
  sectionSub: {
    fontFamily: Fonts.sansMedium,
    fontSize: 12.5,
  },
  blocksList: {
    gap: Spacing.md + 2,
  },
});
