import { Platform, type ViewStyle } from 'react-native';

export interface ThemePalette {
  // 60% Canvas & Surfaces
  bgCanvas: string;
  bgCard: string;
  bgSoft: string;
  bgSubtleTrack: string;
  hairline: string;

  // 30% Ink Hierarchy
  inkPrimary: string;
  inkBody: string;
  inkMuted: string;
  inkOnAccent: string;

  // 10% Primary Forest Accent
  accentForest: string;
  accentForestTint: string;
  accentForestCallout: string;
  accentForestInk: string;

  // Calm Redirect Clay Terracotta
  accentTerracotta: string;
  accentTerracottaTint: string;
  accentTerracottaInk: string;

  // Warm Honey Ochre (Meal Kibble / Final 30s / Overtired)
  accentOchre: string;
  accentOchreTint: string;
  accentOchreInk: string;

  // Cool Slate (Quiet Crate / Info)
  accentSlate: string;
  accentSlateTint: string;
}

/** Light Mode — “Warm Botanical Tactile” (Default) */
export const LightPalette: ThemePalette = {
  bgCanvas: '#F3EFE7',
  bgCard: '#FFFDF9',
  bgSoft: '#F2EFE8',
  bgSubtleTrack: 'rgba(26, 30, 27, 0.09)',
  hairline: 'rgba(38, 31, 20, 0.07)',

  inkPrimary: '#1A1E1B',
  inkBody: '#3E423E',
  inkMuted: '#69655C',
  inkOnAccent: '#FFFDF9',

  accentForest: '#1D5B43',
  accentForestTint: '#E8F4EE',
  accentForestCallout: '#EEF5F1',
  accentForestInk: '#144532',

  accentTerracotta: '#C44B3B',
  accentTerracottaTint: '#FBF0EE',
  accentTerracottaInk: '#A33B2E',

  accentOchre: '#8E5B1C',
  accentOchreTint: '#F6ECDC',
  accentOchreInk: '#784B14',

  accentSlate: '#355A6B',
  accentSlateTint: '#EAF1F4',
};

/** Optional Dark Mode — “Evening Calm” (Night & Crate Wind-Down) */
export const DarkPalette: ThemePalette = {
  bgCanvas: '#141715',
  bgCard: '#1D221F',
  bgSoft: '#262C28',
  bgSubtleTrack: 'rgba(242, 239, 233, 0.13)',
  hairline: 'rgba(242, 239, 233, 0.08)',

  inkPrimary: '#F2EFE9',
  inkBody: '#D5D1C8',
  inkMuted: '#9D998F',
  inkOnAccent: '#111613',

  accentForest: '#3FA47B',
  accentForestTint: '#1F362C',
  accentForestCallout: '#1B2E26',
  accentForestInk: '#7AD3AE',

  accentTerracotta: '#E06D5B',
  accentTerracottaTint: '#34221F',
  accentTerracottaInk: '#F19B8D',

  accentOchre: '#E8B872',
  accentOchreTint: '#332A1C',
  accentOchreInk: '#F0CA8E',

  accentSlate: '#7FAAC0',
  accentSlateTint: '#1F2D34',
};

export const Fonts = {
  serifSemi: 'Fraunces_600SemiBold',
  serifBold: 'Fraunces_700Bold',
  sansRegular: 'PlusJakartaSans_400Regular',
  sansMedium: 'PlusJakartaSans_500Medium',
  sansSemi: 'PlusJakartaSans_600SemiBold',
  sansBold: 'PlusJakartaSans_700Bold',
} as const;

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

/** Concentric Corner Radii Law: R_outer (24) = R_inner (16) + Padding (8-16) */
export const Radii = {
  sm: 10,
  inner: 16,
  card: 24,
  dock: 28,
  pill: 9999,
} as const;

/** One-handed thumb target floor (>= 48 pt minimum across live buttons) */
export const TouchTarget = {
  min: 48,
  comfortable: 54,
  primary: 58,
} as const;

export function getCardShadow(isDark: boolean): ViewStyle {
  if (Platform.OS === 'web') {
    return {
      boxShadow: isDark
        ? '0 4px 16px rgba(0, 0, 0, 0.32), 0 12px 30px rgba(0, 0, 0, 0.28)'
        : '0 2px 8px rgba(38, 31, 20, 0.04), 0 12px 28px rgba(38, 31, 20, 0.05)',
    } as ViewStyle;
  }
  return {
    shadowColor: isDark ? '#000000' : '#261F14',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: isDark ? 0.28 : 0.06,
    shadowRadius: 16,
    elevation: isDark ? 4 : 2,
  };
}

export function getDockShadow(isDark: boolean): ViewStyle {
  if (Platform.OS === 'web') {
    return {
      boxShadow: isDark
        ? '0 -6px 24px rgba(0, 0, 0, 0.42)'
        : '0 -4px 20px rgba(38, 31, 20, 0.06)',
    } as ViewStyle;
  }
  return {
    shadowColor: isDark ? '#000000' : '#261F14',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: isDark ? 0.34 : 0.07,
    shadowRadius: 16,
    elevation: 8,
  };
}

export function getFabShadow(isDark: boolean): ViewStyle {
  if (Platform.OS === 'web') {
    return {
      boxShadow: isDark
        ? '0 6px 20px rgba(0, 0, 0, 0.45)'
        : '0 6px 20px rgba(196, 75, 59, 0.26)',
    } as ViewStyle;
  }
  return {
    shadowColor: isDark ? '#000000' : '#6E2218',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: isDark ? 0.4 : 0.24,
    shadowRadius: 12,
    elevation: 6,
  };
}
