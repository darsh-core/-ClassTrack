/**
 * LyticLearn Mobile - Blue Color Theme Design System
 * Based on the official design palette:
 * - Base Light: #0085FF
 * - Base Dark: #168FFF
 * - D60: #013566
 * - D40: #005099
 * - D20: #1372CD
 * - L20: #46A5FF
 * - L40: #73BCFF
 * - L60: #A2D2FF
 * - Light Background: #FFFFFF / #F8FAFC
 * - Dark Background: #111111
 */

export const palette = {
  d60: '#013566',
  d40: '#005099',
  d20: '#1372CD',
  baseLight: '#0085FF',
  baseDark: '#168FFF',
  l20: '#46A5FF',
  l40: '#73BCFF',
  l60: '#A2D2FF',
  bgLight: '#FFFFFF',
  bgDark: '#111111',
};

export const lightColors = {
  isDark: false,

  // Backgrounds
  bgLight: '#F8FAFC',
  bgSecondary: '#F1F5F9',
  bgCard: '#FFFFFF',
  bgCardElevated: '#FFFFFF',
  bgCardHover: '#F8FAFC',
  bgInput: '#F8FAFC',
  bgModal: '#FFFFFF',
  bgHeader: '#013566',

  // Primary & Vibrant Accents (Base Light #0085FF)
  primary: '#0085FF',
  primaryDark: '#005099', // D40
  primaryDeep: '#013566', // D60
  primaryLight: '#1372CD', // D20
  primarySubtle: '#EBF5FF',
  primaryGlow: 'rgba(0, 133, 255, 0.2)',

  // Palette tokens
  d60: '#013566',
  d40: '#005099',
  d20: '#1372CD',
  baseLight: '#0085FF',
  baseDark: '#168FFF',
  l20: '#46A5FF',
  l40: '#73BCFF',
  l60: '#A2D2FF',

  // Functional Accents (high-contrast for light surfaces)
  accentViolet: '#7C3AED',
  accentCyan: '#0085FF',
  accentEmerald: '#059669',
  accentAmber: '#D97706',
  accentRose: '#E11D48',
  accentSky: '#1372CD',

  // Borders
  border: '#E2E8F0',
  borderLight: '#F1F5F9',
  borderGlow: 'rgba(0, 133, 255, 0.25)',

  // Typography
  textPrimary: '#0F172A', // Deep slate
  textSecondary: '#475569', // Muted slate
  textMuted: '#94A3B8', // Light hint text
  textWhite: '#FFFFFF', // Text on primary/dark buttons
  textDark: '#0F172A',

  // Statuses
  successBg: '#DCFCE7',
  successText: '#15803D',
  warningBg: '#FEF3C7',
  warningText: '#B45309',
  dangerBg: '#FEE2E2',
  dangerText: '#B91C1C',
  infoBg: '#EBF5FF',
  infoText: '#005099',
};

export const darkColors = {
  isDark: true,

  // Backgrounds (Exact #111111 dark background from specification)
  bgLight: '#111111',
  bgSecondary: '#181818',
  bgCard: '#1E1E1E',
  bgCardElevated: '#252525',
  bgCardHover: '#2A2A2A',
  bgInput: '#181818',
  bgModal: '#1E1E1E',
  bgHeader: '#013566',

  // Primary & Vibrant Accents (Base Dark #168FFF)
  primary: '#168FFF',
  primaryDark: '#1372CD', // D20
  primaryDeep: '#013566', // D60
  primaryLight: '#46A5FF', // L20
  primarySubtle: 'rgba(22, 143, 255, 0.16)',
  primaryGlow: 'rgba(22, 143, 255, 0.35)',

  // Palette tokens
  d60: '#013566',
  d40: '#005099',
  d20: '#1372CD',
  baseLight: '#0085FF',
  baseDark: '#168FFF',
  l20: '#46A5FF',
  l40: '#73BCFF',
  l60: '#A2D2FF',

  // Functional Accents
  accentViolet: '#A78BFA',
  accentCyan: '#46A5FF',
  accentEmerald: '#34D399',
  accentAmber: '#FBBF24',
  accentRose: '#FB7185',
  accentSky: '#73BCFF',

  // Borders
  border: '#2C2C2E',
  borderLight: '#222222',
  borderGlow: 'rgba(22, 143, 255, 0.3)',

  // Typography
  textPrimary: '#FFFFFF',
  textSecondary: '#CBD5E1',
  textMuted: '#8E8E93',
  textWhite: '#FFFFFF',
  textDark: '#0F172A',

  // Statuses
  successBg: 'rgba(5, 150, 105, 0.2)',
  successText: '#34D399',
  warningBg: 'rgba(217, 119, 6, 0.2)',
  warningText: '#FBBF24',
  dangerBg: 'rgba(225, 29, 72, 0.2)',
  dangerText: '#FB7185',
  infoBg: 'rgba(22, 143, 255, 0.2)',
  infoText: '#73BCFF',
};

// Default export (Light Colors)
export const colors = lightColors;

export const shadows = {
  subtle: {
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  card: {
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.07,
    shadowRadius: 8,
    elevation: 3,
  },
  elevated: {
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.12,
    shadowRadius: 14,
    elevation: 6,
  },
  glowPrimary: {
    shadowColor: '#0085FF',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 4,
  },
  glowCyan: {
    shadowColor: '#168FFF',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 3,
  },
};

export const fonts = {
  regular: 'PlusJakartaSans-Regular',
  medium: 'PlusJakartaSans-Medium',
  semiBold: 'PlusJakartaSans-SemiBold',
  bold: 'PlusJakartaSans-Bold',
  extraBold: 'PlusJakartaSans-ExtraBold',
  light: 'PlusJakartaSans-Light',
  italic: 'PlusJakartaSans-Italic',
  boldItalic: 'PlusJakartaSans-BoldItalic',
  family: 'PlusJakartaSans-Regular',
};

export const typography = {
  heading1: { fontFamily: fonts.extraBold, fontSize: 24, fontWeight: '800' as const, color: colors.textPrimary, letterSpacing: -0.5 },
  heading2: { fontFamily: fonts.bold, fontSize: 20, fontWeight: '700' as const, color: colors.textPrimary, letterSpacing: -0.3 },
  heading3: { fontFamily: fonts.semiBold, fontSize: 16, fontWeight: '700' as const, color: colors.textPrimary },
  subtitle: { fontFamily: fonts.medium, fontSize: 13, color: colors.textSecondary, lineHeight: 18 },
  body: { fontFamily: fonts.regular, fontSize: 14, color: colors.textPrimary, lineHeight: 20 },
  bodySmall: { fontFamily: fonts.regular, fontSize: 12, color: colors.textSecondary },
  caption: { fontFamily: fonts.regular, fontSize: 11, color: colors.textMuted },
  badge: { fontFamily: fonts.bold, fontSize: 11, fontWeight: '700' as const, letterSpacing: 0.4 },
};

export const layout = {
  radiusSm: 8,
  radiusMd: 14,
  radiusLg: 20,
  radiusFull: 9999,
  paddingHorizontal: 16,
};
