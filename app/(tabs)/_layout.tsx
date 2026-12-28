import { Ionicons } from '@expo/vector-icons';
import { Tabs, usePathname } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAppStore } from '@/src/store/useAppStore';
import { Fonts, Radii, Spacing, TouchTarget } from '@/src/theme/tokens';
import { useTheme } from '@/src/theme/useTheme';
import { triggerLightHaptic } from '@/src/utils/feedback';

export default function TabLayout() {
  const insets = useSafeAreaInsets();
  const pathname = usePathname();
  const { palette, dockShadow, fabShadow } = useTheme();
  const openBiteProtocol = useAppStore((s) => s.openBiteProtocol);
  const preferences = useAppStore((s) => s.preferences);

  const tabBarHeight = 64 + Math.max(insets.bottom, 6);
  // Guide and Settings pin a dedicated 1-tap "Bite Help" pill in their sticky top bar so studio controls & inputs never overlap
  const isGuideScreen =
    pathname === '/guide' ||
    pathname.endsWith('/guide') ||
    pathname === '/settings' ||
    pathname.endsWith('/settings');

  return (
    <View style={[styles.root, { backgroundColor: palette.bgCanvas }]}>
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: palette.accentForest,
          tabBarInactiveTintColor: palette.inkMuted,
          tabBarLabelStyle: {
            fontFamily: Fonts.sansSemi,
            fontSize: 11.5,
            marginBottom: 4,
          },
          tabBarStyle: {
            height: tabBarHeight,
            paddingTop: 6,
            paddingBottom: Math.max(insets.bottom, 6),
            backgroundColor: palette.bgCard,
            borderTopWidth: 0,
            ...dockShadow,
          },
        }}
      >
        <Tabs.Screen
          name="index"
          options={{
            title: 'Today',
            tabBarIcon: ({ color, focused }) => (
              <Ionicons
                name={focused ? 'today' : 'today-outline'}
                size={23}
                color={typeof color === 'string' ? color : palette.inkMuted}
              />
            ),
          }}
        />
        <Tabs.Screen
          name="week"
          options={{
            title: 'Week',
            tabBarIcon: ({ color, focused }) => (
              <Ionicons
                name={focused ? 'calendar' : 'calendar-outline'}
                size={23}
                color={typeof color === 'string' ? color : palette.inkMuted}
              />
            ),
          }}
        />
        <Tabs.Screen
          name="guide"
          options={{
            title: 'Guide',
            tabBarIcon: ({ color, focused }) => (
              <Ionicons
                name={focused ? 'book' : 'book-outline'}
                size={23}
                color={typeof color === 'string' ? color : palette.inkMuted}
              />
            ),
          }}
        />
        <Tabs.Screen
          name="settings"
          options={{
            title: 'Settings',
            tabBarIcon: ({ color, focused }) => (
              <Ionicons
                name={focused ? 'settings' : 'settings-outline'}
                size={23}
                color={typeof color === 'string' ? color : palette.inkMuted}
              />
            ),
          }}
        />
      </Tabs>

      {/* Calm Clay Terracotta Quick-Action FAB ("Bite Help") */}
      {!isGuideScreen && (
        <Pressable
          onPress={() => {
            triggerLightHaptic(preferences);
            openBiteProtocol(null);
          }}
          style={({ pressed }) => [
            styles.fab,
            {
              bottom: tabBarHeight + 14,
              backgroundColor: palette.accentTerracotta,
            },
            fabShadow,
            pressed && styles.fabPressed,
          ]}
          accessibilityRole="button"
          accessibilityLabel="Open 6-Step Bite Protocol"
        >
          <Ionicons name="shield-checkmark" size={17} color="#FFFDF9" />
          <Text style={styles.fabText}>Bite Help</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  fab: {
    position: 'absolute',
    right: Spacing.lg,
    minHeight: TouchTarget.min + 2,
    paddingHorizontal: 18,
    borderRadius: Radii.pill,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  fabPressed: {
    opacity: 0.88,
    transform: [{ scale: 0.97 }],
  },
  fabText: {
    fontFamily: Fonts.sansBold,
    fontSize: 14,
    color: '#FFFDF9',
    letterSpacing: 0.1,
  },
});
