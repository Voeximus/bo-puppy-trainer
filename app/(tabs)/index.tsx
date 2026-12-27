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
import { Colors, Radii, Spacing } from '@/src/theme/tokens';
import { computeDaySummary, computeWeekMatrix } from '@/src/utils/analytics';
import {
  calculateAgeInWeeks,
  getWeekStartISO,
  toLocalDateISO,
} from '@/src/utils/dates';

export default function TodayScreen() {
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
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Daily Progress Header */}
        <View style={styles.heroCard}>
          <View style={styles.heroTextCol}>
            <Text style={styles.dateEyebrow}>{todayDisplay}</Text>
            <Text style={styles.heroName}>{profile.name}’s Daily Plan</Text>

            <View style={styles.agePill}>
              <Ionicons name="paw" size={14} color={Colors.primaryDark} />
              <Text style={styles.agePillText}>
                {age.weeks} wks
                {age.remainingDays > 0 ? ` ${age.remainingDays}d` : ''} old
              </Text>
            </View>

            <View style={styles.heroMetaList}>
              <Text style={styles.heroMetaLine}>
                Next up:{' '}
                <Text style={styles.heroMetaBold}>{nextRecommendedSlot}</Text>
              </Text>
              <Text style={styles.heroMetaLine}>
                Today:{' '}
                <Text style={styles.heroMetaBold}>
                  {daySummary.totalCleanReps} reps
                </Text>
                {' • '}
                <Text style={styles.heroMetaBold}>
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

        {/* One-tap Install Banner (shown only in browser tab, auto-hidden once installed) */}
        {!hideInstallBanner && (
          <InstallAppCard
            compact
            onDismiss={() => setHideInstallBanner(true)}
          />
        )}

        {/* Section Header */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>4 × 15-Minute Training Blocks</Text>
          <Text style={styles.sectionSub}>One-handed • 3 drills × 5 min each</Text>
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
    backgroundColor: Colors.canvas,
  },
  scrollContent: {
    padding: Spacing.lg,
    paddingBottom: 112, // Clearance above persistent Bite Protocol FAB
    gap: Spacing.lg,
  },
  heroCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.xl,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.md,
  },
  heroTextCol: {
    flex: 1,
    gap: 6,
  },
  dateEyebrow: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.inkMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  heroName: {
    fontSize: 23,
    fontWeight: '800',
    color: Colors.ink,
    lineHeight: 28,
  },
  agePill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.primarySoft,
    borderWidth: 1,
    borderColor: Colors.primaryBorder,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radii.pill,
  },
  agePillText: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.primaryDark,
  },
  heroMetaList: {
    marginTop: 2,
    gap: 3,
  },
  heroMetaLine: {
    fontSize: 13,
    color: Colors.inkSecondary,
  },
  heroMetaBold: {
    fontWeight: '800',
    color: Colors.ink,
  },
  sectionHeader: {
    gap: 2,
    marginBottom: -Spacing.sm,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: Colors.ink,
  },
  sectionSub: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.inkMuted,
  },
  blocksList: {
    gap: Spacing.md,
  },
});
