import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import { Linking, Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { Fonts, Radii, Spacing, TouchTarget } from '@/src/theme/tokens';
import { useTheme } from '@/src/theme/useTheme';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const APK_RELEASE_URL =
  'https://github.com/Voeximus/bo-puppy-trainer/releases/latest';

interface InstallAppCardProps {
  compact?: boolean;
  onDismiss?: () => void;
}

export function InstallAppCard({
  compact = false,
  onDismiss,
}: InstallAppCardProps) {
  const { palette, cardShadow } = useTheme();
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [isStandalone, setIsStandalone] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [isAndroid, setIsAndroid] = useState(false);
  const [installedNow, setInstalledNow] = useState(false);

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;

    const ua = window.navigator.userAgent || '';
    setIsIOS(/iPad|iPhone|iPod/.test(ua));
    setIsAndroid(/Android/i.test(ua));

    const standaloneMatch =
      window.matchMedia?.('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone ===
        true;
    setIsStandalone(Boolean(standaloneMatch));

    const handleBeforeInstall = (event: Event) => {
      event.preventDefault();
      setDeferredPrompt(event as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setInstalledNow(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('appinstalled', handleAppInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  if (Platform.OS !== 'web' || isStandalone || installedNow) {
    return null;
  }

  const handleInstallPrompt = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const choice = await deferredPrompt.userChoice;
    if (choice.outcome === 'accepted') {
      setInstalledNow(true);
    }
    setDeferredPrompt(null);
  };

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: palette.accentForestCallout },
        compact && styles.cardCompact,
        cardShadow,
      ]}
    >
      <View style={styles.topRow}>
        <View
          style={[
            styles.iconWrap,
            { backgroundColor: palette.accentForest },
          ]}
        >
          <Ionicons
            name="download-outline"
            size={18}
            color={palette.inkOnAccent}
          />
        </View>
        <View style={styles.textWrap}>
          <Text style={[styles.title, { color: palette.accentForestInk }]}>
            Install BoBo’s App on Your Phone
          </Text>
          <Text style={[styles.subtitle, { color: palette.inkBody }]}>
            {deferredPrompt
              ? 'One tap adds BoBo Trainer to your Home Screen — works 100% offline.'
              : isIOS
                ? 'In Safari: tap Share (↑) at the bottom, then “Add to Home Screen” for a full-screen offline app.'
                : 'Add to your Home Screen for full-screen offline use, or grab the direct Android APK.'}
          </Text>
        </View>
        {onDismiss && (
          <Pressable
            onPress={onDismiss}
            style={styles.dismissBtn}
            accessibilityRole="button"
            accessibilityLabel="Dismiss install banner"
          >
            <Ionicons name="close" size={18} color={palette.inkMuted} />
          </Pressable>
        )}
      </View>

      <View style={styles.actionsRow}>
        {deferredPrompt && (
          <Pressable
            onPress={handleInstallPrompt}
            style={({ pressed }) => [
              styles.actionBtn,
              { backgroundColor: palette.accentForest },
              pressed && styles.pressed,
            ]}
            accessibilityRole="button"
            accessibilityLabel="Install BoBo Trainer app now"
          >
            <Ionicons
              name="phone-portrait-outline"
              size={17}
              color={palette.inkOnAccent}
            />
            <Text
              style={[styles.actionBtnText, { color: palette.inkOnAccent }]}
            >
              Install App Now
            </Text>
          </Pressable>
        )}

        {(!isIOS || !compact) && (
          <Pressable
            onPress={() => Linking.openURL(APK_RELEASE_URL)}
            style={({ pressed }) => [
              styles.actionBtn,
              {
                backgroundColor:
                  !deferredPrompt && isAndroid
                    ? palette.accentForest
                    : palette.bgCard,
              },
              pressed && styles.pressed,
            ]}
            accessibilityRole="button"
            accessibilityLabel="Download Android APK from GitHub Releases"
          >
            <Ionicons
              name="logo-android"
              size={17}
              color={
                !deferredPrompt && isAndroid
                  ? palette.inkOnAccent
                  : palette.accentForestInk
              }
            />
            <Text
              style={[
                styles.actionBtnText,
                {
                  color:
                    !deferredPrompt && isAndroid
                      ? palette.inkOnAccent
                      : palette.accentForestInk,
                },
              ]}
            >
              Android APK Download
            </Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: Radii.card,
    padding: Spacing.lg,
    gap: Spacing.md,
  },
  cardCompact: {
    padding: Spacing.lg,
    gap: Spacing.sm + 2,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.md,
  },
  iconWrap: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textWrap: {
    flex: 1,
    gap: 3,
  },
  title: {
    fontFamily: Fonts.sansBold,
    fontSize: 14.5,
  },
  subtitle: {
    fontFamily: Fonts.sansRegular,
    fontSize: 13,
    lineHeight: 19,
  },
  dismissBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  actionBtn: {
    flex: 1,
    minHeight: TouchTarget.min,
    borderRadius: Radii.inner,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingHorizontal: Spacing.md,
  },
  actionBtnText: {
    fontFamily: Fonts.sansBold,
    fontSize: 13.5,
  },
  pressed: {
    opacity: 0.86,
  },
});
