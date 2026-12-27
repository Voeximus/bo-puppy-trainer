import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  CHEW_ROTATION,
  CRATE_RULES,
  VOCABULARY_GUIDE,
} from '@/src/data/curriculum';
import { useAppStore } from '@/src/store/useAppStore';
import { Colors, Radii, Spacing, TouchTarget } from '@/src/theme/tokens';
import { triggerLightHaptic } from '@/src/utils/feedback';

export default function GuideScreen() {
  const openBiteProtocol = useAppStore((s) => s.openBiteProtocol);
  const preferences = useAppStore((s) => s.preferences);
  const profile = useAppStore((s) => s.profile);

  // Start with "Yes" and "No" expanded so key markers are immediately glanceable
  const [expandedWords, setExpandedWords] = useState<Record<string, boolean>>({
    Yes: true,
    No: true,
  });

  const toggleWord = (word: string) => {
    triggerLightHaptic(preferences);
    setExpandedWords((prev) => ({
      ...prev,
      [word]: !prev[word],
    }));
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.headerBlock}>
          <Text style={styles.pageTitle}>Protocols & Vocabulary</Text>
          <Text style={styles.pageSub}>
            Exact timing, neutral leash rules, and crate habits for {profile.name}.
          </Text>
        </View>

        {/* 1-Tap Hero Card for 6-Step Hand-Biting Leash Protocol */}
        <Pressable
          onPress={() => {
            triggerLightHaptic(preferences);
            openBiteProtocol(null);
          }}
          style={({ pressed }) => [styles.biteBanner, pressed && styles.pressed]}
          accessibilityRole="button"
          accessibilityLabel="Open full 6-Step Hand-Biting Leash Protocol checklist"
        >
          <View style={styles.biteIconWrap}>
            <Ionicons name="shield-checkmark" size={24} color={Colors.white} />
          </View>
          <View style={styles.biteTextWrap}>
            <Text style={styles.biteEyebrow}>EMERGENCY CHECKLIST</Text>
            <Text style={styles.biteTitle}>6-Step Hand-Biting Leash Protocol</Text>
            <Text style={styles.biteDesc}>
              Tap for full high-contrast checklist: house leash, calm “No”, 1 ft pressure, release, 2s wait, “Yes” + toy.
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={22} color={Colors.dangerDark} />
        </Pressable>

        {/* Marker & Cue Cheat Sheet */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Marker & Cue Cheat Sheet</Text>
          <Text style={styles.sectionSub}>Tap any word to expand</Text>
        </View>

        <View style={styles.vocabList}>
          {VOCABULARY_GUIDE.map((entry) => {
            const expanded = Boolean(expandedWords[entry.word]);
            const tagColor =
              entry.category === 'marker'
                ? Colors.primary
                : entry.category === 'release'
                  ? Colors.amber
                  : Colors.slate;
            const tagBg =
              entry.category === 'marker'
                ? Colors.primarySoft
                : entry.category === 'release'
                  ? Colors.amberSoft
                  : Colors.slateSoft;

            return (
              <View key={entry.word} style={styles.vocabCard}>
                <Pressable
                  onPress={() => toggleWord(entry.word)}
                  style={styles.vocabHeader}
                  accessibilityRole="button"
                  accessibilityState={{ expanded }}
                  accessibilityLabel={`${entry.word} cue card`}
                >
                  <View style={styles.vocabTitleGroup}>
                    <Text style={styles.vocabWord}>“{entry.word}”</Text>
                    <View style={[styles.catBadge, { backgroundColor: tagBg }]}>
                      <Text style={[styles.catBadgeText, { color: tagColor }]}>
                        {entry.category.toUpperCase()}
                      </Text>
                    </View>
                  </View>

                  <Ionicons
                    name={expanded ? 'chevron-up' : 'chevron-down'}
                    size={20}
                    color={Colors.inkSecondary}
                  />
                </Pressable>

                {expanded && (
                  <View style={styles.vocabBody}>
                    <View style={styles.vocabField}>
                      <Text style={styles.fieldLabel}>ROLE</Text>
                      <Text style={styles.fieldText}>{entry.role}</Text>
                    </View>
                    <View style={styles.vocabField}>
                      <Text style={styles.fieldLabel}>EXACT TIMING</Text>
                      <Text style={styles.fieldText}>{entry.exactTiming}</Text>
                    </View>
                    <View style={[styles.vocabField, styles.nextActionField]}>
                      <Text style={styles.fieldLabelAccent}>
                        IMMEDIATE NEXT ACTION
                      </Text>
                      <Text style={styles.fieldText}>
                        {entry.immediateNextAction}
                      </Text>
                    </View>
                  </View>
                )}
              </View>
            );
          })}
        </View>

        {/* Crate Rules */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Crate Rules & Thresholds</Text>
        </View>

        <View style={styles.rulesList}>
          {CRATE_RULES.map((rule) => (
            <View key={rule.id} style={styles.ruleCard}>
              <Text style={styles.ruleTitle}>{rule.title}</Text>
              <Text style={styles.ruleSummary}>{rule.summary}</Text>
              <View style={styles.ruleSteps}>
                {rule.steps.map((step, i) => (
                  <View key={i} style={styles.ruleStepRow}>
                    <Text style={styles.ruleStepNum}>{i + 1}.</Text>
                    <Text style={styles.ruleStepText}>{step}</Text>
                  </View>
                ))}
              </View>
            </View>
          ))}
        </View>

        {/* Safe Chew Rotation */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Chew Rotation Inventory</Text>
        </View>

        <View style={styles.chewList}>
          {CHEW_ROTATION.map((chew) => (
            <View key={chew.id} style={styles.chewCard}>
              <View style={styles.chewTop}>
                <Ionicons name="nutrition-outline" size={18} color={Colors.amberDark} />
                <Text style={styles.chewName}>{chew.name}</Text>
              </View>
              <Text style={styles.chewBest}>{chew.bestFor}</Text>
              <View style={styles.safetyBox}>
                <Ionicons
                  name="information-circle-outline"
                  size={15}
                  color={Colors.slate}
                />
                <Text style={styles.safetyText}>{chew.safetyTip}</Text>
              </View>
            </View>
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
  biteBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    backgroundColor: Colors.dangerSoft,
    borderWidth: 1.5,
    borderColor: Colors.dangerBorder,
    borderRadius: Radii.lg,
    padding: Spacing.lg,
    minHeight: TouchTarget.primary,
  },
  pressed: {
    opacity: 0.88,
  },
  biteIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: Colors.danger,
    alignItems: 'center',
    justifyContent: 'center',
  },
  biteTextWrap: {
    flex: 1,
    gap: 2,
  },
  biteEyebrow: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.9,
    color: Colors.danger,
  },
  biteTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.dangerDark,
  },
  biteDesc: {
    fontSize: 13,
    color: Colors.inkSecondary,
    lineHeight: 18,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginBottom: -Spacing.sm,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.ink,
  },
  sectionSub: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.inkMuted,
  },
  vocabList: {
    gap: Spacing.sm,
  },
  vocabCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: 'hidden',
  },
  vocabHeader: {
    minHeight: TouchTarget.comfortable,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  vocabTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  vocabWord: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.ink,
  },
  catBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radii.pill,
  },
  catBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.7,
  },
  vocabBody: {
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    padding: Spacing.lg,
    gap: Spacing.md,
    backgroundColor: '#FCFBF8',
  },
  vocabField: {
    gap: 3,
  },
  nextActionField: {
    backgroundColor: Colors.primarySoft,
    padding: Spacing.md,
    borderRadius: Radii.md,
  },
  fieldLabel: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.9,
    color: Colors.inkMuted,
  },
  fieldLabelAccent: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.9,
    color: Colors.primaryDark,
  },
  fieldText: {
    fontSize: 14,
    color: Colors.ink,
    lineHeight: 20,
    fontWeight: '500',
  },
  rulesList: {
    gap: Spacing.md,
  },
  ruleCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.lg,
    gap: Spacing.sm,
  },
  ruleTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.ink,
  },
  ruleSummary: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.slate,
    lineHeight: 19,
  },
  ruleSteps: {
    gap: 6,
    marginTop: 2,
  },
  ruleStepRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 7,
  },
  ruleStepNum: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.primary,
    width: 16,
  },
  ruleStepText: {
    flex: 1,
    fontSize: 13,
    color: Colors.inkSecondary,
    lineHeight: 19,
  },
  chewList: {
    gap: Spacing.md,
  },
  chewCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.lg,
    gap: Spacing.sm,
  },
  chewTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  chewName: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.ink,
  },
  chewBest: {
    fontSize: 14,
    color: Colors.inkSecondary,
    lineHeight: 20,
  },
  safetyBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
    backgroundColor: Colors.slateSoft,
    borderRadius: Radii.sm,
    padding: Spacing.sm,
  },
  safetyText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: Colors.slate,
    lineHeight: 18,
  },
});
