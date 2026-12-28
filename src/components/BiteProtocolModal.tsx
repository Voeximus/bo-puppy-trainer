import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { TrainingAnimationPlayer } from '@/src/components/animations/TrainingAnimationPlayer';
import { BITE_PROTOCOL_STEPS } from '@/src/data/biteProtocol';
import { useAppStore } from '@/src/store/useAppStore';
import { Fonts, Radii, Spacing, TouchTarget } from '@/src/theme/tokens';
import { useTheme } from '@/src/theme/useTheme';
import { triggerLightHaptic } from '@/src/utils/feedback';

export function BiteProtocolModal() {
  const { palette, cardShadow, dockShadow } = useTheme();
  const visible = useAppStore((s) => s.biteProtocolOpen);
  const close = useAppStore((s) => s.closeBiteProtocol);
  const profile = useAppStore((s) => s.profile);
  const preferences = useAppStore((s) => s.preferences);
  const activeSessionBiteCallback = useAppStore(
    (s) => s.activeSessionBiteCallback
  );

  const [checkedSteps, setCheckedSteps] = useState<Record<number, boolean>>({});
  const [showVisualDemo, setShowVisualDemo] = useState(false);

  useEffect(() => {
    if (!visible) {
      setCheckedSteps({});
      setShowVisualDemo(false);
    }
  }, [visible]);

  const toggleStep = (stepNumber: number) => {
    triggerLightHaptic(preferences);
    setCheckedSteps((prev) => ({
      ...prev,
      [stepNumber]: !prev[stepNumber],
    }));
  };

  const handleLogAndClose = () => {
    if (activeSessionBiteCallback) {
      activeSessionBiteCallback();
    }
    close();
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={close}
    >
      <SafeAreaView
        style={[styles.safeArea, { backgroundColor: palette.bgCanvas }]}
        edges={['top', 'bottom']}
      >
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <View
              style={[
                styles.alertBadge,
                { backgroundColor: palette.accentTerracottaTint },
              ]}
            >
              <Ionicons
                name="shield-checkmark"
                size={20}
                color={palette.accentTerracotta}
              />
            </View>
            <View style={styles.headerTextWrap}>
              <Text
                style={[
                  styles.eyebrow,
                  { color: palette.accentTerracottaInk },
                ]}
              >
                CALM LEASH INTERVENTION
              </Text>
              <Text style={[styles.title, { color: palette.inkPrimary }]}>
                6-Step Bite Protocol
              </Text>
            </View>
          </View>

          <Pressable
            onPress={close}
            style={[styles.closeBtn, { backgroundColor: palette.bgSoft }]}
            accessibilityRole="button"
            accessibilityLabel="Close Bite Protocol"
          >
            <Ionicons name="close" size={22} color={palette.inkPrimary} />
          </Pressable>
        </View>

        <View
          style={[
            styles.mantraBar,
            { backgroundColor: palette.accentTerracottaTint },
          ]}
        >
          <View
            style={[
              styles.mantraDot,
              { backgroundColor: palette.accentTerracotta },
            ]}
          />
          <Text
            style={[
              styles.mantraText,
              { color: palette.accentTerracottaInk },
            ]}
          >
            Stay calm and neutral. Use the house leash — never push{' '}
            {profile.name} with your hands.
          </Text>
        </View>

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Toggleable Live 6-Step Leash Animation */}
          <View
            style={[
              styles.demoCard,
              { backgroundColor: palette.bgCard },
              cardShadow,
            ]}
          >
            <Pressable
              onPress={() => {
                triggerLightHaptic(preferences);
                setShowVisualDemo((v) => !v);
              }}
              style={styles.demoToggleRow}
              accessibilityRole="button"
              accessibilityState={{ expanded: showVisualDemo }}
              accessibilityLabel="Toggle animated leash demonstration"
            >
              <View style={styles.demoTitleGroup}>
                <Ionicons
                  name="play-circle"
                  size={20}
                  color={palette.accentForest}
                />
                <Text style={[styles.demoTitle, { color: palette.inkPrimary }]}>
                  Watch Leash Pressure & Release Demo
                </Text>
              </View>
              <Ionicons
                name={showVisualDemo ? 'chevron-up' : 'chevron-down'}
                size={18}
                color={palette.inkMuted}
              />
            </Pressable>

            {showVisualDemo && (
              <TrainingAnimationPlayer
                lessonId="bite-protocol"
                compact
                inModal
              />
            )}
          </View>

          {BITE_PROTOCOL_STEPS.map((item) => {
            const checked = Boolean(checkedSteps[item.step]);
            return (
              <Pressable
                key={item.step}
                onPress={() => toggleStep(item.step)}
                style={({ pressed }) => [
                  styles.stepCard,
                  {
                    backgroundColor: checked
                      ? palette.accentForestCallout
                      : palette.bgCard,
                  },
                  !checked && cardShadow,
                  pressed && styles.pressed,
                ]}
                accessibilityRole="button"
                accessibilityState={{ selected: checked }}
                accessibilityLabel={`Step ${item.step}: ${item.headline}${checked ? ', completed' : ''}`}
              >
                <View
                  style={[
                    styles.stepNumCircle,
                    {
                      backgroundColor: checked
                        ? palette.accentForest
                        : palette.accentTerracottaTint,
                    },
                  ]}
                >
                  {checked ? (
                    <Ionicons
                      name="checkmark"
                      size={17}
                      color={palette.inkOnAccent}
                    />
                  ) : (
                    <Text
                      style={[
                        styles.stepNumText,
                        { color: palette.accentTerracottaInk },
                      ]}
                    >
                      {item.step}
                    </Text>
                  )}
                </View>

                <View style={styles.stepBody}>
                  <Text
                    style={[
                      styles.stepHeadline,
                      { color: palette.inkPrimary },
                    ]}
                  >
                    {item.headline}
                  </Text>
                  <Text style={[styles.stepDetail, { color: palette.inkBody }]}>
                    {item.detail}
                  </Text>
                  {item.criticalRule && (
                    <View
                      style={[
                        styles.criticalPill,
                        { backgroundColor: palette.accentOchreTint },
                      ]}
                    >
                      <Text
                        style={[
                          styles.criticalText,
                          { color: palette.accentOchreInk },
                        ]}
                      >
                        {item.criticalRule}
                      </Text>
                    </View>
                  )}
                </View>

                <Ionicons
                  name={checked ? 'checkmark-circle' : 'ellipse-outline'}
                  size={21}
                  color={checked ? palette.accentForest : palette.bgSubtleTrack}
                />
              </Pressable>
            );
          })}
        </ScrollView>

        <View
          style={[
            styles.footer,
            { backgroundColor: palette.bgCard },
            dockShadow,
          ]}
        >
          {activeSessionBiteCallback && (
            <Pressable
              onPress={handleLogAndClose}
              style={({ pressed }) => [
                styles.logRedirectBtn,
                { backgroundColor: palette.accentTerracotta },
                pressed && styles.pressed,
              ]}
              accessibilityRole="button"
              accessibilityLabel="Log plus one bite redirect and return to drill"
            >
              <Ionicons name="add-circle" size={19} color="#FFFDF9" />
              <Text style={styles.logRedirectText}>
                +1 Redirect & Return to Drill
              </Text>
            </Pressable>
          )}

          <Pressable
            onPress={close}
            style={({ pressed }) => [
              styles.doneBtn,
              {
                backgroundColor: activeSessionBiteCallback
                  ? palette.bgSoft
                  : palette.accentForest,
              },
              pressed && styles.pressed,
            ]}
            accessibilityRole="button"
            accessibilityLabel="Close Bite Protocol"
          >
            <Text
              style={[
                styles.doneBtnText,
                {
                  color: activeSessionBiteCallback
                    ? palette.inkPrimary
                    : palette.inkOnAccent,
                },
              ]}
            >
              Done — Back to Training
            </Text>
          </Pressable>
        </View>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    flex: 1,
  },
  alertBadge: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTextWrap: {
    flex: 1,
    gap: 2,
  },
  eyebrow: {
    fontFamily: Fonts.sansBold,
    fontSize: 10.5,
    letterSpacing: 0.9,
  },
  title: {
    fontFamily: Fonts.serifBold,
    fontSize: 22,
    letterSpacing: -0.3,
  },
  closeBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mantraBar: {
    marginHorizontal: Spacing.lg,
    marginBottom: Spacing.sm,
    borderRadius: Radii.inner,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
  },
  mantraDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  mantraText: {
    flex: 1,
    fontFamily: Fonts.sansSemi,
    fontSize: 13.5,
    lineHeight: 19,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    padding: Spacing.lg,
    gap: Spacing.md,
  },
  demoCard: {
    borderRadius: Radii.card,
    padding: Spacing.lg,
    gap: Spacing.md,
  },
  demoToggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 36,
  },
  demoTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  demoTitle: {
    fontFamily: Fonts.sansSemi,
    fontSize: 14,
  },
  stepCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.md,
    borderRadius: Radii.card,
    padding: Spacing.lg,
    minHeight: TouchTarget.comfortable,
  },
  stepNumCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  stepNumText: {
    fontFamily: Fonts.sansBold,
    fontSize: 14,
  },
  stepBody: {
    flex: 1,
    gap: 5,
  },
  stepHeadline: {
    fontFamily: Fonts.sansSemi,
    fontSize: 15.5,
    lineHeight: 21,
  },
  stepDetail: {
    fontFamily: Fonts.sansRegular,
    fontSize: 13.5,
    lineHeight: 20,
  },
  criticalPill: {
    alignSelf: 'flex-start',
    marginTop: 3,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radii.pill,
  },
  criticalText: {
    fontFamily: Fonts.sansSemi,
    fontSize: 11.5,
  },
  footer: {
    borderTopLeftRadius: Radii.dock,
    borderTopRightRadius: Radii.dock,
    padding: Spacing.lg,
    gap: 10,
  },
  logRedirectBtn: {
    minHeight: TouchTarget.primary,
    borderRadius: Radii.inner,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  logRedirectText: {
    fontFamily: Fonts.sansBold,
    fontSize: 15,
    color: '#FFFDF9',
  },
  doneBtn: {
    minHeight: TouchTarget.comfortable,
    borderRadius: Radii.inner,
    alignItems: 'center',
    justifyContent: 'center',
  },
  doneBtnText: {
    fontFamily: Fonts.sansBold,
    fontSize: 15,
  },
  pressed: {
    opacity: 0.85,
  },
});
