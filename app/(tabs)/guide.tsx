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
  getLessonById,
  getLessonIdForVocabularyWord,
  TRAINING_LESSONS,
  type TrainingLessonId,
} from '@/src/components/animations/lessons';
import { TrainingAnimationPlayer } from '@/src/components/animations/TrainingAnimationPlayer';
import {
  CHEW_ROTATION,
  CRATE_RULES,
  VOCABULARY_GUIDE,
} from '@/src/data/curriculum';
import { useAppStore } from '@/src/store/useAppStore';
import { Fonts, Radii, Spacing, TouchTarget } from '@/src/theme/tokens';
import { useTheme } from '@/src/theme/useTheme';
import { triggerLightHaptic } from '@/src/utils/feedback';

export default function GuideScreen() {
  const { palette, cardShadow } = useTheme();
  const openBiteProtocol = useAppStore((s) => s.openBiteProtocol);
  const preferences = useAppStore((s) => s.preferences);
  const profile = useAppStore((s) => s.profile);

  const [selectedLessonId, setSelectedLessonId] =
    useState<TrainingLessonId>('sit');
  // Single-open accordion (collapsed on load so only the top Visual Studio mounts & animates!)
  const [expandedWord, setExpandedWord] = useState<string | null>(null);

  const activeLesson = getLessonById(selectedLessonId);

  const handleSelectLesson = (id: TrainingLessonId) => {
    triggerLightHaptic(preferences);
    setSelectedLessonId(id);
  };

  const toggleWord = (word: string) => {
    triggerLightHaptic(preferences);
    setExpandedWord((prev) => (prev === word ? null : word));
  };

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: palette.bgCanvas }]}
      edges={['top']}
    >
      {/* Persistent Pinned Top Bar: keeps 1-tap Bite Help always reachable with zero overlap on Studio captions */}
      <View
        style={[
          styles.pinnedTopBar,
          { backgroundColor: palette.bgCanvas },
        ]}
      >
        <View style={styles.headerTitleCol}>
          <Text style={[styles.pageTitle, { color: palette.inkPrimary }]}>
            Visual Guide
          </Text>
          <Text style={[styles.pageSub, { color: palette.inkMuted }]}>
            {profile.name}’s live hand, leash & marker coach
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
      >
        {/* === VISUAL TRAINING STUDIO (10 Animated Demos) === */}
        <View
          style={[
            styles.studioCard,
            { backgroundColor: palette.bgCard },
            cardShadow,
          ]}
        >
          <View style={styles.studioHeader}>
            <View style={styles.studioEyebrowRow}>
              <View
                style={[
                  styles.studioDot,
                  { backgroundColor: palette.accentForest },
                ]}
              />
              <Text
                style={[
                  styles.studioEyebrow,
                  { color: palette.accentForestInk },
                ]}
              >
                INTERACTIVE VISUAL COACH · 10 DEMOS
              </Text>
            </View>
            <Text style={[styles.studioTitle, { color: palette.inkPrimary }]}>
              {activeLesson.title}
            </Text>
          </View>

          {/* Horizontal Lesson Switcher */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.lessonChipsRow}
          >
            {TRAINING_LESSONS.map((lesson) => {
              const active = lesson.id === selectedLessonId;
              return (
                <Pressable
                  key={lesson.id}
                  onPress={() => handleSelectLesson(lesson.id)}
                  style={[
                    styles.lessonChip,
                    {
                      backgroundColor: active
                        ? palette.accentForest
                        : palette.bgSoft,
                    },
                  ]}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  accessibilityLabel={`Watch ${lesson.shortLabel} animation`}
                >
                  <Text
                    style={[
                      styles.lessonChipText,
                      {
                        color: active ? palette.inkOnAccent : palette.inkPrimary,
                      },
                    ]}
                  >
                    {lesson.shortLabel}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          <TrainingAnimationPlayer lessonId={selectedLessonId} />
        </View>

        {/* Calm Clay Terracotta Hero Card for 6-Step Hand-Biting Leash Protocol */}
        <Pressable
          onPress={() => {
            triggerLightHaptic(preferences);
            openBiteProtocol(null);
          }}
          style={({ pressed }) => [
            styles.biteBanner,
            { backgroundColor: palette.accentTerracottaTint },
            cardShadow,
            pressed && styles.pressed,
          ]}
          accessibilityRole="button"
          accessibilityLabel="Open full 6-Step Hand-Biting Leash Protocol checklist"
        >
          <View
            style={[
              styles.biteIconWrap,
              { backgroundColor: palette.accentTerracotta },
            ]}
          >
            <Ionicons name="shield-checkmark" size={22} color="#FFFDF9" />
          </View>
          <View style={styles.biteTextWrap}>
            <Text
              style={[
                styles.biteEyebrow,
                { color: palette.accentTerracottaInk },
              ]}
            >
              CALM INTERVENTION CHECKLIST
            </Text>
            <Text style={[styles.biteTitle, { color: palette.inkPrimary }]}>
              6-Step Hand-Biting Protocol
            </Text>
            <Text style={[styles.biteDesc, { color: palette.inkBody }]}>
              Tap for interactive checklist + live leash demo.
            </Text>
          </View>
          <Ionicons
            name="chevron-forward"
            size={20}
            color={palette.accentTerracottaInk}
          />
        </Pressable>

        {/* Marker & Cue Cheat Sheet (with inline live visual demo inside every card!) */}
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: palette.inkPrimary }]}>
            Marker & Cue Cards
          </Text>
          <Text style={[styles.sectionSub, { color: palette.inkMuted }]}>
            Tap any cue to watch its live animation & timing
          </Text>
        </View>

        <View style={styles.vocabList}>
          {VOCABULARY_GUIDE.map((entry) => {
            const expanded = expandedWord === entry.word;
            const lessonId = getLessonIdForVocabularyWord(entry.word);
            const tagColor =
              entry.category === 'marker'
                ? palette.accentForestInk
                : entry.category === 'release'
                  ? palette.accentOchreInk
                  : palette.accentSlate;
            const tagBg =
              entry.category === 'marker'
                ? palette.accentForestTint
                : entry.category === 'release'
                  ? palette.accentOchreTint
                  : palette.accentSlateTint;

            return (
              <View
                key={entry.word}
                style={[
                  styles.vocabCard,
                  { backgroundColor: palette.bgCard },
                  cardShadow,
                ]}
              >
                <Pressable
                  onPress={() => toggleWord(entry.word)}
                  style={styles.vocabHeader}
                  accessibilityRole="button"
                  accessibilityState={{ expanded }}
                  accessibilityLabel={`${entry.word} cue card`}
                >
                  <View style={styles.vocabTitleGroup}>
                    <Text
                      style={[styles.vocabWord, { color: palette.inkPrimary }]}
                    >
                      “{entry.word}”
                    </Text>
                    <View
                      style={[styles.catBadge, { backgroundColor: tagBg }]}
                    >
                      <Text
                        style={[styles.catBadgeText, { color: tagColor }]}
                      >
                        {entry.category.toUpperCase()}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.vocabRightGroup}>
                    {!expanded && (
                      <Ionicons
                        name="play-circle-outline"
                        size={18}
                        color={palette.accentForest}
                      />
                    )}
                    <Ionicons
                      name={expanded ? 'chevron-up' : 'chevron-down'}
                      size={19}
                      color={palette.inkMuted}
                    />
                  </View>
                </Pressable>

                {expanded && (
                  <View style={styles.vocabBody}>
                    {lessonId && (
                      <TrainingAnimationPlayer
                        lessonId={lessonId}
                        compact
                        autoPlay={false}
                      />
                    )}

                    <View style={styles.vocabField}>
                      <Text
                        style={[styles.fieldLabel, { color: palette.inkMuted }]}
                      >
                        ROLE
                      </Text>
                      <Text
                        style={[styles.fieldText, { color: palette.inkBody }]}
                      >
                        {entry.role}
                      </Text>
                    </View>
                    <View style={styles.vocabField}>
                      <Text
                        style={[styles.fieldLabel, { color: palette.inkMuted }]}
                      >
                        EXACT TIMING
                      </Text>
                      <Text
                        style={[styles.fieldText, { color: palette.inkBody }]}
                      >
                        {entry.exactTiming}
                      </Text>
                    </View>
                    <View
                      style={[
                        styles.nextActionCallout,
                        { backgroundColor: palette.accentForestCallout },
                      ]}
                    >
                      <View style={styles.eyebrowDotRow}>
                        <View
                          style={[
                            styles.tinyDot,
                            { backgroundColor: palette.accentForest },
                          ]}
                        />
                        <Text
                          style={[
                            styles.fieldLabelAccent,
                            { color: palette.accentForestInk },
                          ]}
                        >
                          IMMEDIATE NEXT ACTION
                        </Text>
                      </View>
                      <Text
                        style={[
                          styles.fieldText,
                          {
                            color: palette.inkPrimary,
                            fontFamily: Fonts.sansMedium,
                          },
                        ]}
                      >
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
          <Text style={[styles.sectionTitle, { color: palette.inkPrimary }]}>
            Crate Rules & Thresholds
          </Text>
        </View>

        <View style={styles.rulesList}>
          {CRATE_RULES.map((rule) => (
            <View
              key={rule.id}
              style={[
                styles.ruleCard,
                { backgroundColor: palette.bgCard },
                cardShadow,
              ]}
            >
              <Text style={[styles.ruleTitle, { color: palette.inkPrimary }]}>
                {rule.title}
              </Text>
              <Text style={[styles.ruleSummary, { color: palette.accentSlate }]}>
                {rule.summary}
              </Text>
              <View style={styles.ruleSteps}>
                {rule.steps.map((step, i) => (
                  <View key={i} style={styles.ruleStepRow}>
                    <View
                      style={[
                        styles.stepCircle,
                        { backgroundColor: palette.bgSoft },
                      ]}
                    >
                      <Text
                        style={[
                          styles.ruleStepNum,
                          { color: palette.inkMuted },
                        ]}
                      >
                        {i + 1}
                      </Text>
                    </View>
                    <Text
                      style={[styles.ruleStepText, { color: palette.inkBody }]}
                    >
                      {step}
                    </Text>
                  </View>
                ))}
              </View>
            </View>
          ))}
        </View>

        {/* Safe Chew Rotation */}
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: palette.inkPrimary }]}>
            Chew Rotation Inventory
          </Text>
        </View>

        <View style={styles.chewList}>
          {CHEW_ROTATION.map((chew) => (
            <View
              key={chew.id}
              style={[
                styles.chewCard,
                { backgroundColor: palette.bgCard },
                cardShadow,
              ]}
            >
              <View style={styles.chewTop}>
                <View
                  style={[
                    styles.chewDot,
                    { backgroundColor: palette.accentOchre },
                  ]}
                />
                <Text style={[styles.chewName, { color: palette.inkPrimary }]}>
                  {chew.name}
                </Text>
              </View>
              <Text style={[styles.chewBest, { color: palette.inkBody }]}>
                {chew.bestFor}
              </Text>
              <View
                style={[
                  styles.safetyBox,
                  { backgroundColor: palette.accentSlateTint },
                ]}
              >
                <Ionicons
                  name="information-circle-outline"
                  size={15}
                  color={palette.accentSlate}
                />
                <Text
                  style={[styles.safetyText, { color: palette.accentSlate }]}
                >
                  {chew.safetyTip}
                </Text>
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
  headerTitleCol: {
    flex: 1,
    gap: 0,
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
  studioCard: {
    borderRadius: Radii.card,
    padding: Spacing.lg,
    gap: 9,
  },
  studioHeader: {
    gap: 2,
  },
  studioEyebrowRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  studioDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  studioEyebrow: {
    fontFamily: Fonts.sansBold,
    fontSize: 10.5,
    letterSpacing: 0.9,
  },
  studioTitle: {
    fontFamily: Fonts.serifBold,
    fontSize: 19,
    lineHeight: 23,
    letterSpacing: -0.25,
  },
  lessonChipsRow: {
    gap: 6,
    paddingVertical: 1,
  },
  lessonChip: {
    minHeight: 35,
    paddingHorizontal: 13,
    borderRadius: Radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lessonChipText: {
    fontFamily: Fonts.sansSemi,
    fontSize: 13,
  },
  biteBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    borderRadius: Radii.card,
    padding: Spacing.xl,
    minHeight: TouchTarget.primary,
  },
  pressed: {
    opacity: 0.88,
  },
  biteIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  biteTextWrap: {
    flex: 1,
    gap: 3,
  },
  biteEyebrow: {
    fontFamily: Fonts.sansBold,
    fontSize: 10.5,
    letterSpacing: 0.9,
  },
  biteTitle: {
    fontFamily: Fonts.serifBold,
    fontSize: 18,
  },
  biteDesc: {
    fontFamily: Fonts.sansRegular,
    fontSize: 13,
    lineHeight: 19,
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
  vocabList: {
    gap: Spacing.sm + 2,
  },
  vocabCard: {
    borderRadius: Radii.card,
    overflow: 'hidden',
  },
  vocabHeader: {
    minHeight: TouchTarget.comfortable + 2,
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  vocabTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm + 2,
  },
  vocabRightGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  vocabWord: {
    fontFamily: Fonts.serifBold,
    fontSize: 19,
  },
  catBadge: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: Radii.pill,
  },
  catBadgeText: {
    fontFamily: Fonts.sansBold,
    fontSize: 10,
    letterSpacing: 0.7,
  },
  vocabBody: {
    paddingHorizontal: Spacing.xl,
    paddingBottom: Spacing.xl,
    gap: Spacing.md,
  },
  vocabField: {
    gap: 4,
  },
  nextActionCallout: {
    padding: Spacing.lg,
    borderRadius: Radii.inner,
    gap: 5,
  },
  eyebrowDotRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  tinyDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  fieldLabel: {
    fontFamily: Fonts.sansBold,
    fontSize: 10.5,
    letterSpacing: 0.9,
  },
  fieldLabelAccent: {
    fontFamily: Fonts.sansBold,
    fontSize: 10.5,
    letterSpacing: 0.9,
  },
  fieldText: {
    fontFamily: Fonts.sansRegular,
    fontSize: 13.8,
    lineHeight: 20.5,
  },
  rulesList: {
    gap: Spacing.md,
  },
  ruleCard: {
    borderRadius: Radii.card,
    padding: Spacing.xl,
    gap: Spacing.sm + 2,
  },
  ruleTitle: {
    fontFamily: Fonts.serifSemi,
    fontSize: 18,
  },
  ruleSummary: {
    fontFamily: Fonts.sansSemi,
    fontSize: 13.5,
    lineHeight: 19.5,
  },
  ruleSteps: {
    gap: 9,
    marginTop: 4,
  },
  ruleStepRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  stepCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  ruleStepNum: {
    fontFamily: Fonts.sansBold,
    fontSize: 11,
  },
  ruleStepText: {
    flex: 1,
    fontFamily: Fonts.sansRegular,
    fontSize: 13.5,
    lineHeight: 20,
  },
  chewList: {
    gap: Spacing.md,
  },
  chewCard: {
    borderRadius: Radii.card,
    padding: Spacing.xl,
    gap: Spacing.sm + 2,
  },
  chewTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  chewDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  chewName: {
    fontFamily: Fonts.serifSemi,
    fontSize: 17.5,
  },
  chewBest: {
    fontFamily: Fonts.sansRegular,
    fontSize: 13.8,
    lineHeight: 20,
  },
  safetyBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 7,
    borderRadius: Radii.inner - 2,
    padding: Spacing.md,
  },
  safetyText: {
    flex: 1,
    fontFamily: Fonts.sansMedium,
    fontSize: 12.5,
    lineHeight: 18,
  },
});
