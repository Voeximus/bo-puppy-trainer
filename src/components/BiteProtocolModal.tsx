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

import { BITE_PROTOCOL_STEPS } from '@/src/data/biteProtocol';
import { useAppStore } from '@/src/store/useAppStore';
import { Colors, Radii, Spacing, TouchTarget } from '@/src/theme/tokens';
import { triggerLightHaptic } from '@/src/utils/feedback';

export function BiteProtocolModal() {
  const visible = useAppStore((s) => s.biteProtocolOpen);
  const close = useAppStore((s) => s.closeBiteProtocol);
  const profile = useAppStore((s) => s.profile);
  const preferences = useAppStore((s) => s.preferences);
  const activeSessionBiteCallback = useAppStore(
    (s) => s.activeSessionBiteCallback
  );

  const [checkedSteps, setCheckedSteps] = useState<Record<number, boolean>>({});

  useEffect(() => {
    if (!visible) {
      setCheckedSteps({});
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
      <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <View style={styles.alertBadge}>
              <Ionicons name="shield-checkmark" size={18} color={Colors.white} />
            </View>
            <View style={styles.headerTextWrap}>
              <Text style={styles.eyebrow}>HAND-BITING INTERVENTION</Text>
              <Text style={styles.title}>6-Step Leash Protocol</Text>
            </View>
          </View>

          <Pressable
            onPress={close}
            style={styles.closeBtn}
            accessibilityRole="button"
            accessibilityLabel="Close Bite Protocol"
          >
            <Ionicons name="close" size={24} color={Colors.ink} />
          </Pressable>
        </View>

        <View style={styles.mantraBar}>
          <Ionicons name="hand-left-outline" size={18} color={Colors.dangerDark} />
          <Text style={styles.mantraText}>
            Stay calm & neutral. Use the house leash — never push {profile.name} with your hands.
          </Text>
        </View>

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {BITE_PROTOCOL_STEPS.map((item) => {
            const checked = Boolean(checkedSteps[item.step]);
            return (
              <Pressable
                key={item.step}
                onPress={() => toggleStep(item.step)}
                style={({ pressed }) => [
                  styles.stepCard,
                  checked && styles.stepCardChecked,
                  pressed && styles.pressed,
                ]}
                accessibilityRole="button"
                accessibilityState={{ selected: checked }}
                accessibilityLabel={`Step ${item.step}: ${item.headline}${checked ? ', completed' : ''}`}
              >
                <View
                  style={[
                    styles.stepNumCircle,
                    checked && styles.stepNumCircleChecked,
                  ]}
                >
                  {checked ? (
                    <Ionicons name="checkmark" size={18} color={Colors.white} />
                  ) : (
                    <Text style={styles.stepNumText}>{item.step}</Text>
                  )}
                </View>

                <View style={styles.stepBody}>
                  <Text style={styles.stepHeadline}>{item.headline}</Text>
                  <Text style={styles.stepDetail}>{item.detail}</Text>
                  {item.criticalRule && (
                    <View style={styles.criticalPill}>
                      <Text style={styles.criticalText}>{item.criticalRule}</Text>
                    </View>
                  )}
                </View>

                <Ionicons
                  name={checked ? 'checkmark-circle' : 'ellipse-outline'}
                  size={22}
                  color={checked ? Colors.primary : Colors.borderStrong}
                />
              </Pressable>
            );
          })}
        </ScrollView>

        <View style={styles.footer}>
          {activeSessionBiteCallback && (
            <Pressable
              onPress={handleLogAndClose}
              style={({ pressed }) => [
                styles.logRedirectBtn,
                pressed && styles.pressed,
              ]}
              accessibilityRole="button"
              accessibilityLabel="Log plus one bite redirect and return to drill"
            >
              <Ionicons name="add-circle" size={20} color={Colors.white} />
              <Text style={styles.logRedirectText}>
                +1 Bite Redirect & Return to Drill
              </Text>
            </Pressable>
          )}

          <Pressable
            onPress={close}
            style={({ pressed }) => [
              styles.doneBtn,
              !activeSessionBiteCallback && styles.doneBtnPrimary,
              pressed && styles.pressed,
            ]}
            accessibilityRole="button"
            accessibilityLabel="Close Bite Protocol"
          >
            <Text
              style={[
                styles.doneBtnText,
                !activeSessionBiteCallback && styles.doneBtnTextPrimary,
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
    backgroundColor: Colors.canvas,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    flex: 1,
  },
  alertBadge: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: Colors.danger,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTextWrap: {
    flex: 1,
  },
  eyebrow: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.9,
    color: Colors.danger,
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    color: Colors.ink,
  },
  closeBtn: {
    width: TouchTarget.min,
    height: TouchTarget.min,
    borderRadius: Radii.pill,
    backgroundColor: Colors.surfaceSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mantraBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.dangerSoft,
    borderBottomWidth: 1,
    borderBottomColor: Colors.dangerBorder,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
  },
  mantraText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '700',
    color: Colors.dangerDark,
    lineHeight: 19,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    padding: Spacing.lg,
    gap: Spacing.md,
  },
  stepCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.md,
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    borderWidth: 1.5,
    borderColor: Colors.border,
    padding: Spacing.md,
    minHeight: TouchTarget.comfortable,
  },
  stepCardChecked: {
    backgroundColor: Colors.primarySoft,
    borderColor: Colors.primary,
  },
  stepNumCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: Colors.danger,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  stepNumCircleChecked: {
    backgroundColor: Colors.primary,
  },
  stepNumText: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.white,
  },
  stepBody: {
    flex: 1,
    gap: 4,
  },
  stepHeadline: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.ink,
    lineHeight: 22,
  },
  stepDetail: {
    fontSize: 14,
    color: Colors.inkSecondary,
    lineHeight: 20,
  },
  criticalPill: {
    alignSelf: 'flex-start',
    marginTop: 4,
    backgroundColor: Colors.amberSoft,
    borderWidth: 1,
    borderColor: Colors.amberBorder,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: Radii.pill,
  },
  criticalText: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.amberDark,
  },
  footer: {
    padding: Spacing.lg,
    backgroundColor: Colors.surface,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    gap: Spacing.sm,
  },
  logRedirectBtn: {
    minHeight: TouchTarget.primary,
    borderRadius: Radii.md,
    backgroundColor: Colors.danger,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  logRedirectText: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.white,
  },
  doneBtn: {
    minHeight: TouchTarget.comfortable,
    borderRadius: Radii.md,
    backgroundColor: Colors.surfaceSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  doneBtnPrimary: {
    backgroundColor: Colors.ink,
  },
  doneBtnText: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.ink,
  },
  doneBtnTextPrimary: {
    color: Colors.white,
  },
  pressed: {
    opacity: 0.85,
  },
});
