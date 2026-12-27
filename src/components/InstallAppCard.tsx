import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import { Linking, Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { Colors, Radii, Spacing, TouchTarget } from '@/src/theme/tokens';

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

export function InstallAppCard({ compact = false, onDismiss }: InstallAppCardProps) {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [isStandalone, setIsStandalone] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [isAndroid, setIsAndroid] = useState(false);
  const [installedNow, setInstalledNow] = useState(false);

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;

    const ua = window.navigator.userAgent || '';
    const ios = /iPad|iPhone|iPod/.test(ua);
    const android = /Android/i.test(ua);
    setIsIOS(ios);
    setIsAndroid(android);

    const standaloneMatch =
      window.matchMedia?.('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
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

  // Hide inside native iOS/Android APK builds or once already installed on home screen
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
    <View style={[styles.card, compact && styles.cardCompact]}>
      <View style={styles.topRow}>
        <View style={styles.iconWrap}>
          <Ionicons name="download-outline" size={20} color={Colors.white} />
        </View>
        <View style={styles.textWrap}>
          <Text style={styles.title}>Install Bo’s App on Your Phone</Text>
          <Text style={styles.subtitle}>
            {deferredPrompt
              ? 'One tap adds Bo Trainer to your Home Screen — works 100% offline.'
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
            <Ionicons name="close" size={18} color={Colors.inkMuted} />
          </Pressable>
        )}
      </View>

      <View style={styles.actionsRow}>
        {deferredPrompt && (
          <Pressable
            onPress={handleInstallPrompt}
            style={({ pressed }) => [styles.installBtn, pressed && styles.pressed]}
            accessibilityRole="button"
            accessibilityLabel="Install Bo Trainer app now"
          >
            <Ionicons name="phone-portrait-outline" size={18} color={Colors.white} />
            <Text style={styles.installBtnText}>Install App Now</Text>
          </Pressable>
        )}

        {(!isIOS || !compact) && (
          <Pressable
            onPress={() => Linking.openURL(APK_RELEASE_URL)}
            style={({ pressed }) => [
              styles.apkBtn,
              !deferredPrompt && isAndroid && styles.installBtn,
              pressed && styles.pressed,
            ]}
            accessibilityRole="button"
            accessibilityLabel="Download Android APK from GitHub Releases"
          >
            <Ionicons
              name="logo-android"
              size={18}
              color={!deferredPrompt && isAndroid ? Colors.white : Colors.primaryDark}
            />
            <Text
              style={[
                styles.apkBtnText,
                !deferredPrompt && isAndroid && styles.installBtnText,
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
    backgroundColor: Colors.primarySoft,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Colors.primaryBorder,
    padding: Spacing.lg,
    gap: Spacing.md,
  },
  cardCompact: {
    padding: Spacing.md,
    gap: Spacing.sm,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.md,
  },
  iconWrap: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textWrap: {
    flex: 1,
    gap: 3,
  },
  title: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.primaryDark,
  },
  subtitle: {
    fontSize: 13,
    color: Colors.inkSecondary,
    lineHeight: 18,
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
  installBtn: {
    flex: 1,
    minHeight: TouchTarget.min,
    borderRadius: Radii.md,
    backgroundColor: Colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingHorizontal: Spacing.md,
  },
  installBtnText: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.white,
  },
  apkBtn: {
    flex: 1,
    minHeight: TouchTarget.min,
    borderRadius: Radii.md,
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.primaryBorder,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingHorizontal: Spacing.md,
  },
  apkBtnText: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.primaryDark,
  },
  pressed: {
    opacity: 0.86,
  },
});
