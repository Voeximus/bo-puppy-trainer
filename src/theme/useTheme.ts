import { useMemo } from 'react';

import { useAppStore } from '@/src/store/useAppStore';
import {
  DarkPalette,
  getCardShadow,
  getDockShadow,
  getFabShadow,
  LightPalette,
  type ThemePalette,
} from '@/src/theme/tokens';
import type { ThemeMode } from '@/src/types/models';

export interface ActiveTheme {
  mode: ThemeMode;
  isDark: boolean;
  palette: ThemePalette;
  cardShadow: ReturnType<typeof getCardShadow>;
  dockShadow: ReturnType<typeof getDockShadow>;
  fabShadow: ReturnType<typeof getFabShadow>;
}

export function useTheme(): ActiveTheme {
  const mode = useAppStore((s) => s.preferences.themeMode ?? 'light');
  return useMemo(() => {
    const isDark = mode === 'dark';
    return {
      mode,
      isDark,
      palette: isDark ? DarkPalette : LightPalette,
      cardShadow: getCardShadow(isDark),
      dockShadow: getDockShadow(isDark),
      fabShadow: getFabShadow(isDark),
    };
  }, [mode]);
}
