import { Ionicons } from '@expo/vector-icons';
import React, { useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { InstallAppCard } from '@/src/components/InstallAppCard';
import { BLOCK_TEMPLATES } from '@/src/data/curriculum';
import { useAppStore } from '@/src/store/useAppStore';
import { Fonts, Radii, Spacing, TouchTarget } from '@/src/theme/tokens';
import { useTheme } from '@/src/theme/useTheme';
import type { BlockSlot, ThemeMode } from '@/src/types/models';
import {
  addDaysISO,
  calculateAgeInWeeks,
  formatTime12h,
  toLocalDateISO,
} from '@/src/utils/dates';
import {
  playTrainingChime,
  triggerLightHaptic,
  triggerSuccessHaptic,
} from '@/src/utils/feedback';

function shiftHHMM(hhmm: string, deltaMinutes: number): string {
  const [hRaw, mRaw] = hhmm.split(':');
  const total =
    ((Number(hRaw) || 0) * 60 + (Number(mRaw) || 0) + deltaMinutes + 24 * 60) %
    (24 * 60);
  const h = Math.floor(total / 60);
  const m = total % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export default function SettingsScreen() {
  const { palette, cardShadow, mode } = useTheme();
  const profile = useAppStore((s) => s.profile);
  const preferences = useAppStore((s) => s.preferences);
  const sessions = useAppStore((s) => s.sessions);
  const notificationStatus = useAppStore((s) => s.notificationStatus);
  const openBiteProtocol = useAppStore((s) => s.openBiteProtocol);
  const updateProfile = useAppStore((s) => s.updateProfile);
  const updatePreferences = useAppStore((s) => s.updatePreferences);
  const resyncReminders = useAppStore((s) => s.resyncReminders);
  const resetAllLogs = useAppStore((s) => s.resetAllLogs);

  const [nameDraft, setNameDraft] = useState(profile.name);
  const [birthDraft, setBirthDraft] = useState(profile.birthDateISO);
  const [breedDraft, setBreedDraft] = useState(profile.breedNotes ?? '');
  const [profileSaved, setProfileSaved] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);

  const age = useMemo(
    () => calculateAgeInWeeks(birthDraft, toLocalDateISO()),
    [birthDraft]
  );

  const handleSaveProfile = async () => {
    const cleanName = nameDraft.trim() || 'BoBo';
    const validBirth = /^\d{4}-\d{2}-\d{2}$/.test(birthDraft.trim())
      ? birthDraft.trim()
      : profile.birthDateISO;
    setNameDraft(cleanName);
    setBirthDraft(validBirth);

    await updateProfile({
      name: cleanName,
      birthDateISO: validBirth,
      breedNotes: breedDraft.trim(),
    });
    triggerSuccessHaptic(preferences);
    setProfileSaved(true);
  };

  const handleAdjustBirthWeeks = async (weeksDelta: number) => {
    triggerLightHaptic(preferences);
    const nextBirth = addDaysISO(birthDraft, weeksDelta * 7);
    setBirthDraft(nextBirth);
    setProfileSaved(false);
    await updateProfile({ birthDateISO: nextBirth });
  };

  const handleShiftSlotTime = async (slot: BlockSlot, deltaMin: number) => {
    triggerLightHaptic(preferences);
    const nextTime = shiftHHMM(profile.blockReminderTimes[slot], deltaMin);
    await updateProfile({
      blockReminderTimes: {
        ...profile.blockReminderTimes,
        [slot]: nextTime,
      },
    });
  };

  const handleSyncReminders = async () => {
    triggerLightHaptic(preferences);
    await resyncReminders();
  };

  const handleSelectTheme = async (nextMode: ThemeMode) => {
    triggerLightHaptic(preferences);
    await updatePreferences({ themeMode: nextMode });
  };

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: palette.bgCanvas }]}
      edges={['top']}
    >
      <View
        style={[
          styles.pinnedTopBar,
          { backgroundColor: palette.bgCanvas },
        ]}
      >
        <View style={styles.headerBlock}>
          <Text style={[styles.pageTitle, { color: palette.inkPrimary }]}>
            Profile & Settings
          </Text>
          <Text style={[styles.pageSub, { color: palette.inkMuted }]}>
            {profile.name}’s schedule, appearance & cues
          </Text>
        </View>

        <Pressable
          onPress={() => {
            triggerLightHaptic(preferences);
            openBiteProtocol(null);
          }}
          hitSlop={6}
          style={({ pressed }) => [
            styles.topBitePill,
            { backgroundColor: palette.accentTerracottaTint },
            pressed && styles.pressed,
          ]}
          accessibilityRole="button"
          accessibilityLabel="Open 6-Step Bite Protocol"
        >
          <View
            style={[
              styles.topBiteDot,
              { backgroundColor: palette.accentTerracotta },
            ]}
          />
          <Text
            style={[
              styles.topBiteText,
              { color: palette.accentTerracottaInk },
            ]}
          >
            Bite Help
          </Text>
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <InstallAppCard />

        {/* Appearance Mode: Warm Botanical Light vs Evening Calm Dark */}
        <View
          style={[
            styles.card,
            { backgroundColor: palette.bgCard },
            cardShadow,
          ]}
        >
          <View style={styles.cardHeader}>
            <Text style={[styles.cardTitle, { color: palette.inkPrimary }]}>
              Appearance
            </Text>
            <Text style={[styles.switchSub, { color: palette.inkMuted }]}>
              Switch to Evening Calm for low-light crate wind-downs
            </Text>
          </View>

          <View style={styles.themeRow}>
            {(
              [
                {
                  key: 'light',
                  label: 'Warm Botanical',
                  sub: 'Daylight linen',
                  icon: 'sunny-outline',
                },
                {
                  key: 'dark',
                  label: 'Evening Calm',
                  sub: 'Crate dark mode',
                  icon: 'moon-outline',
                },
              ] as const
            ).map((opt) => {
              const active = mode === opt.key;
              return (
                <Pressable
                  key={opt.key}
                  onPress={() => handleSelectTheme(opt.key)}
                  style={({ pressed }) => [
                    styles.themeOption,
                    {
                      backgroundColor: active
                        ? palette.accentForestTint
                        : palette.bgSoft,
                    },
                    pressed && styles.pressed,
                  ]}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: active }}
                  accessibilityLabel={`${opt.label} theme`}
                >
                  <Ionicons
                    name={opt.icon}
                    size={20}
                    color={
                      active ? palette.accentForestInk : palette.inkMuted
                    }
                  />
                  <Text
                    style={[
                      styles.themeOptionLabel,
                      {
                        color: active
                          ? palette.accentForestInk
                          : palette.inkPrimary,
                      },
                    ]}
                  >
                    {opt.label}
                  </Text>
                  <Text
                    style={[styles.themeOptionSub, { color: palette.inkMuted }]}
                  >
                    {opt.sub}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Dog Profile */}
        <View
          style={[
            styles.card,
            { backgroundColor: palette.bgCard },
            cardShadow,
          ]}
        >
          <Text style={[styles.cardTitle, { color: palette.inkPrimary }]}>
            Dog Profile
          </Text>

          <View style={styles.fieldGroup}>
            <Text style={[styles.fieldLabel, { color: palette.inkMuted }]}>
              PUPPY NAME
            </Text>
            <TextInput
              value={nameDraft}
              onChangeText={(t) => {
                setNameDraft(t);
                setProfileSaved(false);
              }}
              placeholder="BoBo"
              placeholderTextColor={palette.inkMuted}
              style={[
                styles.input,
                { backgroundColor: palette.bgSoft, color: palette.inkPrimary },
              ]}
            />
          </View>

          <View style={styles.fieldGroup}>
            <View style={styles.labelRow}>
              <Text style={[styles.fieldLabel, { color: palette.inkMuted }]}>
                BIRTHDATE (YYYY-MM-DD)
              </Text>
              <View
                style={[
                  styles.ageTag,
                  { backgroundColor: palette.accentForestTint },
                ]}
              >
                <Text
                  style={[
                    styles.ageTagText,
                    { color: palette.accentForestInk },
                  ]}
                >
                  {age.weeks} wks
                  {age.remainingDays > 0 ? ` ${age.remainingDays}d` : ''} old
                </Text>
              </View>
            </View>
            <TextInput
              value={birthDraft}
              onChangeText={(t) => {
                setBirthDraft(t);
                setProfileSaved(false);
              }}
              placeholder="YYYY-MM-DD"
              placeholderTextColor={palette.inkMuted}
              style={[
                styles.input,
                { backgroundColor: palette.bgSoft, color: palette.inkPrimary },
              ]}
            />
            <View style={styles.quickAgeRow}>
              <Pressable
                onPress={() => handleAdjustBirthWeeks(-1)}
                style={[
                  styles.smallStepBtn,
                  { backgroundColor: palette.bgSoft },
                ]}
                accessibilityRole="button"
                accessibilityLabel="Make puppy 1 week older"
              >
                <Text
                  style={[styles.smallStepText, { color: palette.inkPrimary }]}
                >
                  +1 wk older
                </Text>
              </Pressable>
              <Pressable
                onPress={() => handleAdjustBirthWeeks(1)}
                style={[
                  styles.smallStepBtn,
                  { backgroundColor: palette.bgSoft },
                ]}
                accessibilityRole="button"
                accessibilityLabel="Make puppy 1 week younger"
              >
                <Text
                  style={[styles.smallStepText, { color: palette.inkPrimary }]}
                >
                  -1 wk younger
                </Text>
              </Pressable>
            </View>
          </View>

          <View style={styles.fieldGroup}>
            <Text style={[styles.fieldLabel, { color: palette.inkMuted }]}>
              BREED / TRAINING NOTES
            </Text>
            <TextInput
              value={breedDraft}
              onChangeText={(t) => {
                setBreedDraft(t);
                setProfileSaved(false);
              }}
              placeholder="Breed, kibble portion, favorite tug toy..."
              placeholderTextColor={palette.inkMuted}
              multiline
              style={[
                styles.input,
                styles.multilineInput,
                { backgroundColor: palette.bgSoft, color: palette.inkPrimary },
              ]}
            />
          </View>

          <Pressable
            onPress={handleSaveProfile}
            style={({ pressed }) => [
              styles.primaryBtn,
              { backgroundColor: palette.accentForest },
              pressed && styles.pressed,
            ]}
            accessibilityRole="button"
            accessibilityLabel="Save dog profile"
          >
            <Text
              style={[styles.primaryBtnText, { color: palette.inkOnAccent }]}
            >
              {profileSaved ? 'Profile Saved' : 'Save Profile'}
            </Text>
          </Pressable>
        </View>

        {/* Daily Block Schedule & Local Reminders */}
        <View
          style={[
            styles.card,
            { backgroundColor: palette.bgCard },
            cardShadow,
          ]}
        >
          <View style={styles.switchRow}>
            <View style={styles.switchTextWrap}>
              <Text style={[styles.cardTitle, { color: palette.inkPrimary }]}>
                Daily Block Reminders
              </Text>
              <Text style={[styles.switchSub, { color: palette.inkMuted }]}>
                Local offline push alerts for all 4 training blocks
              </Text>
            </View>
            <Switch
              value={preferences.notificationsEnabled}
              onValueChange={(val) =>
                updatePreferences({ notificationsEnabled: val })
              }
              trackColor={{
                false: palette.bgSubtleTrack,
                true: palette.accentForest,
              }}
              thumbColor="#FFFDF9"
            />
          </View>

          <View style={styles.scheduleList}>
            {BLOCK_TEMPLATES.map((block) => (
              <View
                key={block.id}
                style={[styles.timeRow, { backgroundColor: palette.bgSoft }]}
              >
                <View style={styles.timeInfo}>
                  <Text
                    style={[styles.timeTitle, { color: palette.inkPrimary }]}
                  >
                    {block.title}
                  </Text>
                  <Text style={[styles.timeSub, { color: palette.inkMuted }]}>
                    {block.usesMealKibble
                      ? `${block.windowLabel} meal kibble`
                      : block.windowLabel}
                  </Text>
                </View>

                <View style={styles.timeStepper}>
                  <Pressable
                    onPress={() => handleShiftSlotTime(block.slot, -15)}
                    style={[
                      styles.stepIconBtn,
                      { backgroundColor: palette.bgCard },
                    ]}
                    accessibilityRole="button"
                    accessibilityLabel={`Move ${block.title} 15 minutes earlier`}
                  >
                    <Ionicons
                      name="remove"
                      size={17}
                      color={palette.inkPrimary}
                    />
                  </Pressable>
                  <Text
                    style={[styles.timeValue, { color: palette.inkPrimary }]}
                  >
                    {formatTime12h(profile.blockReminderTimes[block.slot])}
                  </Text>
                  <Pressable
                    onPress={() => handleShiftSlotTime(block.slot, 15)}
                    style={[
                      styles.stepIconBtn,
                      { backgroundColor: palette.bgCard },
                    ]}
                    accessibilityRole="button"
                    accessibilityLabel={`Move ${block.title} 15 minutes later`}
                  >
                    <Ionicons name="add" size={17} color={palette.inkPrimary} />
                  </Pressable>
                </View>
              </View>
            ))}
          </View>

          <View
            style={[styles.divider, { backgroundColor: palette.hairline }]}
          />

          {/* 3-in / 3-out Crate & Potty Cycle */}
          <View style={styles.switchRow}>
            <View style={styles.switchTextWrap}>
              <Text style={[styles.rowTitle, { color: palette.inkPrimary }]}>
                3-In / 3-Out Crate & Potty Cycle
              </Text>
              <Text style={[styles.switchSub, { color: palette.inkMuted }]}>
                Repeating reminder to alternate crate naps and potty breaks
              </Text>
            </View>
            <Switch
              value={profile.enableCrateCycleReminders}
              onValueChange={(val) =>
                updateProfile({ enableCrateCycleReminders: val })
              }
              trackColor={{
                false: palette.bgSubtleTrack,
                true: palette.accentForest,
              }}
              thumbColor="#FFFDF9"
            />
          </View>

          {profile.enableCrateCycleReminders && (
            <View style={styles.intervalRow}>
              {[120, 150, 180, 210].map((mins) => {
                const active = profile.crateCycleIntervalMinutes === mins;
                return (
                  <Pressable
                    key={mins}
                    onPress={() => {
                      triggerLightHaptic(preferences);
                      updateProfile({ crateCycleIntervalMinutes: mins });
                    }}
                    style={[
                      styles.intervalPill,
                      {
                        backgroundColor: active
                          ? palette.accentForestTint
                          : palette.bgSoft,
                      },
                    ]}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: active }}
                  >
                    <Text
                      style={[
                        styles.intervalPillText,
                        {
                          color: active
                            ? palette.accentForestInk
                            : palette.inkMuted,
                        },
                      ]}
                    >
                      {mins / 60}h
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          )}

          <Pressable
            onPress={handleSyncReminders}
            style={({ pressed }) => [
              styles.secondaryBtn,
              { backgroundColor: palette.accentForestTint },
              pressed && styles.pressed,
            ]}
            accessibilityRole="button"
            accessibilityLabel="Apply and sync local reminders"
          >
            <Ionicons
              name="notifications-outline"
              size={18}
              color={palette.accentForestInk}
            />
            <Text
              style={[
                styles.secondaryBtnText,
                { color: palette.accentForestInk },
              ]}
            >
              Apply Reminder Schedule
            </Text>
          </Pressable>

          {notificationStatus && (
            <View
              style={[
                styles.statusNoticeBox,
                { backgroundColor: palette.accentSlateTint },
              ]}
            >
              <Text
                style={[styles.statusNotice, { color: palette.accentSlate }]}
              >
                {notificationStatus.message}
              </Text>
            </View>
          )}
        </View>

        {/* Audio, Haptics & Screen */}
        <View
          style={[
            styles.card,
            { backgroundColor: palette.bgCard },
            cardShadow,
          ]}
        >
          <Text style={[styles.cardTitle, { color: palette.inkPrimary }]}>
            Audio, Haptics & Screen
          </Text>

          <View style={styles.switchRow}>
            <View style={styles.switchTextWrap}>
              <Text style={[styles.rowTitle, { color: palette.inkPrimary }]}>
                Interval & 5-Min Cap Chimes
              </Text>
              <Text style={[styles.switchSub, { color: palette.inkMuted }]}>
                Soft transition chime + distinct alert for Boring Hands cap
              </Text>
            </View>
            <Switch
              value={preferences.audioChimesEnabled}
              onValueChange={(val) =>
                updatePreferences({ audioChimesEnabled: val })
              }
              trackColor={{
                false: palette.bgSubtleTrack,
                true: palette.accentForest,
              }}
              thumbColor="#FFFDF9"
            />
          </View>

          <View style={styles.switchRow}>
            <View style={styles.switchTextWrap}>
              <Text style={[styles.rowTitle, { color: palette.inkPrimary }]}>
                Voice-Free Haptic Taps
              </Text>
              <Text style={[styles.switchSub, { color: palette.inkMuted }]}>
                Tactile vibration cues so you don’t need to look down
              </Text>
            </View>
            <Switch
              value={preferences.hapticsEnabled}
              onValueChange={(val) =>
                updatePreferences({ hapticsEnabled: val })
              }
              trackColor={{
                false: palette.bgSubtleTrack,
                true: palette.accentForest,
              }}
              thumbColor="#FFFDF9"
            />
          </View>

          <View style={styles.switchRow}>
            <View style={styles.switchTextWrap}>
              <Text style={[styles.rowTitle, { color: palette.inkPrimary }]}>
                Keep Screen Awake in Drills
              </Text>
              <Text style={[styles.switchSub, { color: palette.inkMuted }]}>
                Prevents auto-lock during active 15-minute training blocks
              </Text>
            </View>
            <Switch
              value={preferences.keepAwakeEnabled}
              onValueChange={(val) =>
                updatePreferences({ keepAwakeEnabled: val })
              }
              trackColor={{
                false: palette.bgSubtleTrack,
                true: palette.accentForest,
              }}
              thumbColor="#FFFDF9"
            />
          </View>

          <View style={styles.testRow}>
            <Pressable
              onPress={() => playTrainingChime('interval', preferences)}
              style={[styles.testBtn, { backgroundColor: palette.bgSoft }]}
              accessibilityRole="button"
              accessibilityLabel="Test interval chime"
            >
              <Ionicons
                name="volume-medium-outline"
                size={16}
                color={palette.inkPrimary}
              />
              <Text style={[styles.testBtnText, { color: palette.inkPrimary }]}>
                Test Chime
              </Text>
            </Pressable>
            <Pressable
              onPress={() => playTrainingChime('hardCap', preferences)}
              style={[
                styles.testBtn,
                { backgroundColor: palette.accentTerracottaTint },
              ]}
              accessibilityRole="button"
              accessibilityLabel="Test 5-minute cap alert"
            >
              <Ionicons
                name="alert-circle-outline"
                size={16}
                color={palette.accentTerracottaInk}
              />
              <Text
                style={[
                  styles.testBtnText,
                  { color: palette.accentTerracottaInk },
                ]}
              >
                Test 5m Cap
              </Text>
            </Pressable>
          </View>
        </View>

        {/* Local Offline Data */}
        <View
          style={[
            styles.card,
            { backgroundColor: palette.bgCard },
            cardShadow,
          ]}
        >
          <Text style={[styles.cardTitle, { color: palette.inkPrimary }]}>
            Offline Storage
          </Text>
          <Text style={[styles.switchSub, { color: palette.inkMuted }]}>
            All training logs are stored locally on this device (
            {sessions.length} {sessions.length === 1 ? 'session' : 'sessions'}{' '}
            recorded).
          </Text>

          {!confirmClear ? (
            <Pressable
              onPress={() => setConfirmClear(true)}
              style={[
                styles.dangerBtn,
                { backgroundColor: palette.accentTerracottaTint },
              ]}
              accessibilityRole="button"
              accessibilityLabel="Reset Training History"
            >
              <Text
                style={[
                  styles.dangerBtnText,
                  { color: palette.accentTerracottaInk },
                ]}
              >
                Reset Training History
              </Text>
            </Pressable>
          ) : (
            <View style={styles.confirmRow}>
              <Pressable
                onPress={() => setConfirmClear(false)}
                style={[styles.confirmBtn, { backgroundColor: palette.bgSoft }]}
                accessibilityRole="button"
                accessibilityLabel="Cancel reset"
              >
                <Text
                  style={[styles.confirmText, { color: palette.inkPrimary }]}
                >
                  Cancel
                </Text>
              </Pressable>
              <Pressable
                onPress={async () => {
                  await resetAllLogs();
                  setConfirmClear(false);
                }}
                style={[
                  styles.confirmBtn,
                  { backgroundColor: palette.accentTerracotta },
                ]}
                accessibilityRole="button"
                accessibilityLabel="Confirm clear training history"
              >
                <Text style={[styles.confirmText, { color: '#FFFDF9' }]}>
                  Confirm Clear
                </Text>
              </Pressable>
            </View>
          )}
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
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.xs,
    paddingBottom: 96,
    gap: Spacing.lg,
  },
  pinnedTopBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.md,
    paddingHorizontal: Spacing.lg + 2,
    paddingTop: 4,
    paddingBottom: 6,
  },
  headerBlock: {
    flex: 1,
    gap: 1,
  },
  pageTitle: {
    fontFamily: Fonts.serifBold,
    fontSize: 23,
    letterSpacing: -0.35,
  },
  pageSub: {
    fontFamily: Fonts.sansMedium,
    fontSize: 12.2,
    lineHeight: 16,
  },
  topBitePill: {
    minHeight: 40,
    paddingHorizontal: 13,
    borderRadius: Radii.pill,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  topBiteDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  topBiteText: {
    fontFamily: Fonts.sansBold,
    fontSize: 13,
    letterSpacing: 0.1,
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
    fontSize: 18,
  },
  themeRow: {
    flexDirection: 'row',
    gap: 10,
  },
  themeOption: {
    flex: 1,
    minHeight: 82,
    borderRadius: Radii.inner,
    padding: Spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  themeOptionLabel: {
    fontFamily: Fonts.sansBold,
    fontSize: 13.5,
  },
  themeOptionSub: {
    fontFamily: Fonts.sansRegular,
    fontSize: 11.5,
  },
  fieldGroup: {
    gap: 7,
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  fieldLabel: {
    fontFamily: Fonts.sansBold,
    fontSize: 10.5,
    letterSpacing: 0.9,
  },
  ageTag: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: Radii.pill,
  },
  ageTagText: {
    fontFamily: Fonts.sansSemi,
    fontSize: 11.5,
  },
  input: {
    borderRadius: Radii.inner,
    paddingHorizontal: Spacing.md + 2,
    minHeight: TouchTarget.min,
    fontFamily: Fonts.sansMedium,
    fontSize: 14.5,
  },
  multilineInput: {
    paddingVertical: Spacing.md,
    minHeight: 74,
    textAlignVertical: 'top',
  },
  quickAgeRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  smallStepBtn: {
    flex: 1,
    minHeight: 40,
    borderRadius: Radii.sm + 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  smallStepText: {
    fontFamily: Fonts.sansSemi,
    fontSize: 12.5,
  },
  primaryBtn: {
    minHeight: TouchTarget.comfortable,
    borderRadius: Radii.inner,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: {
    fontFamily: Fonts.sansBold,
    fontSize: 15,
  },
  secondaryBtn: {
    minHeight: TouchTarget.comfortable,
    borderRadius: Radii.inner,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  secondaryBtnText: {
    fontFamily: Fonts.sansBold,
    fontSize: 14.5,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.md,
  },
  switchTextWrap: {
    flex: 1,
    gap: 2,
  },
  rowTitle: {
    fontFamily: Fonts.sansSemi,
    fontSize: 14.5,
  },
  switchSub: {
    fontFamily: Fonts.sansRegular,
    fontSize: 12.5,
    lineHeight: 17.5,
  },
  scheduleList: {
    gap: Spacing.sm,
  },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: Radii.inner,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm + 2,
    gap: Spacing.sm,
  },
  timeInfo: {
    flex: 1,
  },
  timeTitle: {
    fontFamily: Fonts.sansSemi,
    fontSize: 14,
  },
  timeSub: {
    fontFamily: Fonts.sansRegular,
    fontSize: 12,
  },
  timeStepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  stepIconBtn: {
    width: 38,
    height: 38,
    borderRadius: Radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timeValue: {
    width: 72,
    textAlign: 'center',
    fontFamily: Fonts.sansBold,
    fontSize: 13.5,
    fontVariant: ['tabular-nums'],
  },
  divider: {
    height: 1,
  },
  intervalRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  intervalPill: {
    flex: 1,
    minHeight: TouchTarget.min,
    borderRadius: Radii.inner,
    alignItems: 'center',
    justifyContent: 'center',
  },
  intervalPillText: {
    fontFamily: Fonts.sansBold,
    fontSize: 14,
  },
  statusNoticeBox: {
    padding: Spacing.md,
    borderRadius: Radii.inner - 2,
  },
  statusNotice: {
    fontFamily: Fonts.sansMedium,
    fontSize: 12.5,
  },
  testRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  testBtn: {
    flex: 1,
    minHeight: TouchTarget.min,
    borderRadius: Radii.inner,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  testBtnText: {
    fontFamily: Fonts.sansSemi,
    fontSize: 13,
  },
  dangerBtn: {
    minHeight: TouchTarget.min,
    borderRadius: Radii.inner,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dangerBtnText: {
    fontFamily: Fonts.sansBold,
    fontSize: 14,
  },
  confirmRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  confirmBtn: {
    flex: 1,
    minHeight: TouchTarget.min,
    borderRadius: Radii.inner,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmText: {
    fontFamily: Fonts.sansBold,
    fontSize: 14,
  },
  pressed: {
    opacity: 0.85,
  },
});
