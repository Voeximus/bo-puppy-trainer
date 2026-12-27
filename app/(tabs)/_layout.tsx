import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import React from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAppStore } from '@/src/store/useAppStore';
import { Colors, Radii, Spacing, TouchTarget } from '@/src/theme/tokens';
import { triggerLightHaptic } from '@/src/utils/feedback';

export default function TabLayout() {
  const insets = useSafeAreaInsets();
  const openBiteProtocol = useAppStore((s) => s.openBiteProtocol);
  const preferences = useAppStore((s) => s.preferences);

  const tabBarHeight = 64 + Math.max(insets.bottom, 6);

  return (
    <View style={styles.root}>
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: Colors.primary,
          tabBarInactiveTintColor: Colors.inkMuted,
          tabBarLabelStyle: {
            fontSize: 12,
            fontWeight: '700',
            marginBottom: 4,
          },
          tabBarStyle: {
            height: tabBarHeight,
            paddingTop: 6,
            paddingBottom: Math.max(insets.bottom, 6),
            backgroundColor: Colors.surface,
            borderTopColor: Colors.border,
            borderTopWidth: 1,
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
                size={24}
                color={typeof color === 'string' ? color : Colors.inkMuted}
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
                size={24}
                color={typeof color === 'string' ? color : Colors.inkMuted}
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
                size={24}
                color={typeof color === 'string' ? color : Colors.inkMuted}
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
                size={24}
                color={typeof color === 'string' ? color : Colors.inkMuted}
              />
            ),
          }}
        />
      </Tabs>

      {/* Persistent 1-tap Quick-Action FAB ("Bite Protocol") accessible from any tab */}
      <Pressable
        onPress={() => {
          triggerLightHaptic(preferences);
          openBiteProtocol(null);
        }}
        style={({ pressed }) => [
          styles.fab,
          { bottom: tabBarHeight + 14 },
          pressed && styles.fabPressed,
        ]}
        accessibilityRole="button"
        accessibilityLabel="Open 6-Step Bite Protocol"
      >
        <Ionicons name="shield-checkmark" size={19} color={Colors.white} />
        <Text style={styles.fabText}>Bite Protocol</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.canvas,
  },
  fab: {
    position: 'absolute',
    right: Spacing.lg,
    minHeight: TouchTarget.comfortable,
    paddingHorizontal: 18,
    borderRadius: Radii.pill,
    backgroundColor: Colors.danger,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 2,
    borderColor: Colors.white,
    ...Platform.select({
      ios: {
        shadowColor: '#2B0D0A',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.24,
        shadowRadius: 8,
      },
      android: {
        elevation: 6,
      },
      web: {
        boxShadow: '0px 4px 14px rgba(43, 13, 10, 0.25)',
      },
    }),
  },
  fabPressed: {
    opacity: 0.88,
    transform: [{ scale: 0.97 }],
  },
  fabText: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.white,
    letterSpacing: 0.2,
  },
});
