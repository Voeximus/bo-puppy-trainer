export const Colors = {
  // Warm outdoor-legible daylight palette ("Field & Hearth")
  canvas: '#F6F2EA',
  surface: '#FFFFFF',
  surfaceSoft: '#EFE9DE',
  border: '#E2D9C9',
  borderStrong: '#CFC3AF',

  // Primary calm forest green (training progress, "Yes" marker)
  primary: '#1E6B52',
  primaryDark: '#144B39',
  primarySoft: '#E3F2EC',
  primaryBorder: '#B7DCCB',

  // Urgent coral-red (Bite Protocol & hard stop alerts)
  danger: '#C63B2F',
  dangerDark: '#99281F',
  dangerSoft: '#FDECEB',
  dangerBorder: '#F2B8B3',

  // Warm honey amber (Breakfast/Dinner kibble, strict 5-min cap, overtired crate)
  amber: '#B56312',
  amberDark: '#87480A',
  amberSoft: '#FDF2E2',
  amberBorder: '#F0CFA0',

  // Cool slate blue (Crate / Rest / Info)
  slate: '#2E5A78',
  slateSoft: '#E7F0F6',
  slateBorder: '#BDD4E4',

  // Typography
  ink: '#17221C',
  inkSecondary: '#4B5A52',
  inkMuted: '#76847B',
  white: '#FFFFFF',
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

export const Radii = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 22,
  pill: 999,
} as const;

/** One-handed ergonomics floor from SPEC.md (min 48x48 pt; we default to >= 52 pt). */
export const TouchTarget = {
  min: 48,
  comfortable: 54,
  primary: 60,
} as const;
