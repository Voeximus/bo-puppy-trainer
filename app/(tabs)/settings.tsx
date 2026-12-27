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
import { Colors, Radii, Spacing, TouchTarget } from '@/src/theme/tokens';
import type { BlockSlot } from '@/src/types/models';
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
  const profile = useAppStore((s) => s.profile);
  const preferences = useAppStore((s) => s.preferences);
  const sessions = useAppStore((s) => s.sessions);
  const notificationStatus = useAppStore((s) => s.notificationStatus);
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
    const cleanName = nameDraft.trim() || 'Bo';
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

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.headerBlock}>
          <Text style={styles.pageTitle}>Profile & Settings</Text>
          <Text style={styles.pageSub}>
            Customize {profile.name}’s schedule, reminders, and hands-free cues.
          </Text>
        </View>

        <InstallAppCard />

        {/* Dog Profile */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Dog Profile</Text>

          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>PUPPY NAME</Text>
            <TextInput
              value={nameDraft}
              onChangeText={(t) => {
                setNameDraft(t);
                setProfileSaved(false);
              }}
              placeholder="Bo"
              placeholderTextColor={Colors.inkMuted}
              style={styles.input}
            />
          </View>

          <View style={styles.fieldGroup}>
            <View style={styles.labelRow}>
              <Text style={styles.fieldLabel}>BIRTHDATE (YYYY-MM-DD)</Text>
              <Text style={styles.ageTag}>
                {age.weeks} wks{age.remainingDays > 0 ? ` ${age.remainingDays}d` : ''} old
              </Text>
            </View>
            <TextInput
              value={birthDraft}
              onChangeText={(t) => {
                setBirthDraft(t);
                setProfileSaved(false);
              }}
              placeholder="YYYY-MM-DD"
              placeholderTextColor={Colors.inkMuted}
              style={styles.input}
            />
            <View style={styles.quickAgeRow}>
              <Pressable
                onPress={() => handleAdjustBirthWeeks(-1)}
                style={styles.smallStepBtn}
              >
                <Text style={styles.smallStepText}>+1 wk older</Text>
              </Pressable>
              <Pressable
                onPress={() => handleAdjustBirthWeeks(1)}
                style={styles.smallStepBtn}
              >
                <Text style={styles.smallStepText}>-1 wk younger</Text>
              </Pressable>
            </View>
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>BREED / TRAINING NOTES</Text>
            <TextInput
              value={breedDraft}
              onChangeText={(t) => {
                setBreedDraft(t);
                setProfileSaved(false);
              }}
              placeholder="Breed, kibble portion, favorite tug toy..."
              placeholderTextColor={Colors.inkMuted}
              multiline
              style={[styles.input, styles.multilineInput]}
            />
          </View>

          <Pressable
            onPress={handleSaveProfile}
            style={({ pressed }) => [styles.primaryBtn, pressed && styles.pressed]}
            accessibilityRole="button"
            accessibilityLabel="Save dog profile"
          >
            <Text style={styles.primaryBtnText}>
              {profileSaved ? 'Profile Saved ✓' : 'Save Profile'}
            </Text>
          </Pressable>
        </View>

        {/* Daily Block Schedule & Local Reminders */}
        <View style={styles.card}>
          <View style={styles.switchRow}>
            <View style={styles.switchTextWrap}>
              <Text style={styles.cardTitle}>Daily Block Reminders</Text>
              <Text style={styles.switchSub}>
                Local offline push alerts for all 4 training blocks
              </Text>
            </View>
            <Switch
              value={preferences.notificationsEnabled}
              onValueChange={(val) =>
                updatePreferences({ notificationsEnabled: val })
              }
              trackColor={{ false: Colors.borderStrong, true: Colors.primary }}
              thumbColor={Colors.white}
            />
          </View>

          <View style={styles.scheduleList}>
            {BLOCK_TEMPLATES.map((block) => (
              <View key={block.id} style={styles.timeRow}>
                <View style={styles.timeInfo}>
                  <Text style={styles.timeTitle}>{block.title}</Text>
                  <Text style={styles.timeSub}>
                    {block.usesMealKibble
                      ? `${block.windowLabel} meal kibble`
                      : block.windowLabel}
                  </Text>
                </View>

                <View style={styles.timeStepper}>
                  <Pressable
                    onPress={() => handleShiftSlotTime(block.slot, -15)}
                    style={styles.stepIconBtn}
                    accessibilityRole="button"
                    accessibilityLabel={`Move ${block.title} 15 minutes earlier`}
                  >
                    <Ionicons name="remove" size={18} color={Colors.ink} />
                  </Pressable>
                  <Text style={styles.timeValue}>
                    {formatTime12h(profile.blockReminderTimes[block.slot])}
                  </Text>
                  <Pressable
                    onPress={() => handleShiftSlotTime(block.slot, 15)}
                    style={styles.stepIconBtn}
                    accessibilityRole="button"
                    accessibilityLabel={`Move ${block.title} 15 minutes later`}
                  >
                    <Ionicons name="add" size={18} color={Colors.ink} />
                  </Pressable>
                </View>
              </View>
            ))}
          </View>

          <View style={styles.divider} />

          {/* 3-in / 3-out Crate & Potty Cycle */}
          <View style={styles.switchRow}>
            <View style={styles.switchTextWrap}>
              <Text style={styles.rowTitle}>3-In / 3-Out Crate & Potty Cycle</Text>
              <Text style={styles.switchSub}>
                Repeating reminder to alternate crate naps and potty breaks
              </Text>
            </View>
            <Switch
              value={profile.enableCrateCycleReminders}
              onValueChange={(val) =>
                updateProfile({ enableCrateCycleReminders: val })
              }
              trackColor={{ false: Colors.borderStrong, true: Colors.primary }}
              thumbColor={Colors.white}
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
                      active && styles.intervalPillActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.intervalPillText,
                        active && styles.intervalPillTextActive,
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
              pressed && styles.pressed,
            ]}
            accessibilityRole="button"
            accessibilityLabel="Apply and sync local reminders"
          >
            <Ionicons
              name="notifications-outline"
              size={18}
              color={Colors.primaryDark}
            />
            <Text style={styles.secondaryBtnText}>Apply Reminder Schedule</Text>
          </Pressable>

          {notificationStatus && (
            <Text style={styles.statusNotice}>{notificationStatus.message}</Text>
          )}
        </View>

        {/* Audio, Haptics & Screen */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Audio, Haptics & Display</Text>

          <View style={styles.switchRow}>
            <View style={styles.switchTextWrap}>
              <Text style={styles.rowTitle}>Interval & 5-Min Cap Chimes</Text>
              <Text style={styles.switchSub}>
                Soft transition chime + distinct alert for Boring Hands cap
              </Text>
            </View>
            <Switch
              value={preferences.audioChimesEnabled}
              onValueChange={(val) =>
                updatePreferences({ audioChimesEnabled: val })
              }
              trackColor={{ false: Colors.borderStrong, true: Colors.primary }}
              thumbColor={Colors.white}
            />
          </View>

          <View style={styles.switchRow}>
            <View style={styles.switchTextWrap}>
              <Text style={styles.rowTitle}>Voice-Free Haptic Taps</Text>
              <Text style={styles.switchSub}>
                Tactile vibration cues so you don’t need to look down
              </Text>
            </View>
            <Switch
              value={preferences.hapticsEnabled}
              onValueChange={(val) =>
                updatePreferences({ hapticsEnabled: val })
              }
              trackColor={{ false: Colors.borderStrong, true: Colors.primary }}
              thumbColor={Colors.white}
            />
          </View>

          <View style={styles.switchRow}>
            <View style={styles.switchTextWrap}>
              <Text style={styles.rowTitle}>Keep Screen Awake in Drills</Text>
              <Text style={styles.switchSub}>
                Prevents auto-lock during active 15-minute training blocks
              </Text>
            </View>
            <Switch
              value={preferences.keepAwakeEnabled}
              onValueChange={(val) =>
                updatePreferences({ keepAwakeEnabled: val })
              }
              trackColor={{ false: Colors.borderStrong, true: Colors.primary }}
              thumbColor={Colors.white}
            />
          </View>

          <View style={styles.testRow}>
            <Pressable
              onPress={() => playTrainingChime('interval', preferences)}
              style={styles.testBtn}
              accessibilityRole="button"
              accessibilityLabel="Test interval chime"
            >
              <Ionicons name="volume-medium-outline" size={16} color={Colors.ink} />
              <Text style={styles.testBtnText}>Test Chime</Text>
            </Pressable>
            <Pressable
              onPress={() => playTrainingChime('hardCap', preferences)}
              style={styles.testBtn}
              accessibilityRole="button"
              accessibilityLabel="Test 5-minute cap alert"
            >
              <Ionicons name="alert-circle-outline" size={16} color={Colors.dangerDark} />
              <Text style={styles.testBtnText}>Test 5m Cap Alert</Text>
            </Pressable>
          </View>
        </View>

        {/* Local Offline Data */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Offline Storage</Text>
          <Text style={styles.switchSub}>
            All training logs are stored locally on this device ({sessions.length}{' '}
            {sessions.length === 1 ? 'session' : 'sessions'} recorded).
          </Text>

          {!confirmClear ? (
            <Pressable
              onPress={() => setConfirmClear(true)}
              style={styles.dangerOutlineBtn}
              accessibilityRole="button"
              accessibilityLabel="Reset Training History"
            >
              <Text style={styles.dangerOutlineText}>Reset Training History</Text>
            </Pressable>
          ) : (
            <View style={styles.confirmRow}>
              <Pressable
                onPress={() => setConfirmClear(false)}
                style={[styles.confirmBtn, styles.confirmCancel]}
                accessibilityRole="button"
                accessibilityLabel="Cancel reset"
              >
                <Text style={styles.confirmCancelText}>Cancel</Text>
              </Pressable>
              <Pressable
                onPress={async () => {
                  await resetAllLogs();
                  setConfirmClear(false);
                }}
                style={[styles.confirmBtn, styles.confirmDelete]}
                accessibilityRole="button"
                accessibilityLabel="Confirm clear training history"
              >
                <Text style={styles.confirmDeleteText}>Confirm Clear</Text>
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
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.lg,
    gap: Spacing.md,
  },
  cardTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: Colors.ink,
  },
  fieldGroup: {
    gap: 6,
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  fieldLabel: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
    color: Colors.inkMuted,
  },
  ageTag: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.primaryDark,
    backgroundColor: Colors.primarySoft,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: Radii.pill,
  },
  input: {
    backgroundColor: Colors.canvas,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radii.md,
    paddingHorizontal: Spacing.md,
    minHeight: TouchTarget.min,
    fontSize: 15,
    fontWeight: '600',
    color: Colors.ink,
  },
  multilineInput: {
    paddingVertical: Spacing.sm,
    minHeight: 72,
    textAlignVertical: 'top',
  },
  quickAgeRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  smallStepBtn: {
    flex: 1,
    minHeight: 40,
    borderRadius: Radii.sm,
    backgroundColor: Colors.surfaceSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  smallStepText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.ink,
  },
  primaryBtn: {
    minHeight: TouchTarget.comfortable,
    borderRadius: Radii.md,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.white,
  },
  secondaryBtn: {
    minHeight: TouchTarget.comfortable,
    borderRadius: Radii.md,
    backgroundColor: Colors.primarySoft,
    borderWidth: 1,
    borderColor: Colors.primaryBorder,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  secondaryBtnText: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.primaryDark,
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
    fontSize: 15,
    fontWeight: '700',
    color: Colors.ink,
  },
  switchSub: {
    fontSize: 12,
    color: Colors.inkMuted,
    lineHeight: 17,
  },
  scheduleList: {
    gap: Spacing.sm,
  },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.canvas,
    borderRadius: Radii.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    gap: Spacing.sm,
  },
  timeInfo: {
    flex: 1,
  },
  timeTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.ink,
  },
  timeSub: {
    fontSize: 12,
    color: Colors.inkMuted,
  },
  timeStepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  stepIconBtn: {
    width: 40,
    height: 40,
    borderRadius: Radii.sm,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timeValue: {
    width: 72,
    textAlign: 'center',
    fontSize: 14,
    fontWeight: '800',
    color: Colors.ink,
    fontVariant: ['tabular-nums'],
  },
  divider: {
    height: 1,
    backgroundColor: Colors.border,
  },
  intervalRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  intervalPill: {
    flex: 1,
    minHeight: TouchTarget.min,
    borderRadius: Radii.md,
    backgroundColor: Colors.canvas,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  intervalPillActive: {
    backgroundColor: Colors.primarySoft,
    borderColor: Colors.primary,
  },
  intervalPillText: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.inkSecondary,
  },
  intervalPillTextActive: {
    color: Colors.primaryDark,
    fontWeight: '800',
  },
  statusNotice: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.slate,
    backgroundColor: Colors.slateSoft,
    padding: Spacing.sm,
    borderRadius: Radii.sm,
  },
  testRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  testBtn: {
    flex: 1,
    minHeight: TouchTarget.min,
    borderRadius: Radii.md,
    backgroundColor: Colors.canvas,
    borderWidth: 1,
    borderColor: Colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  testBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.ink,
  },
  dangerOutlineBtn: {
    minHeight: TouchTarget.min,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.dangerBorder,
    backgroundColor: Colors.dangerSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dangerOutlineText: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.dangerDark,
  },
  confirmRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  confirmBtn: {
    flex: 1,
    minHeight: TouchTarget.min,
    borderRadius: Radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmCancel: {
    backgroundColor: Colors.surfaceSoft,
  },
  confirmCancelText: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.ink,
  },
  confirmDelete: {
    backgroundColor: Colors.danger,
  },
  confirmDeleteText: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.white,
  },
  pressed: {
    opacity: 0.85,
  },
});
