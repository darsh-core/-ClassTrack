/**
 * LyticLearn Mobile - Modern Crisp Light Theme Design System
 * Crisp white surfaces, soft slate backgrounds, vibrant indigo accents, and refined typography.
 */

export const colors = {
  // Backgrounds
  bgLight: '#F8FAFC',
  bgSecondary: '#F1F5F9',
  bgCard: '#FFFFFF',
  bgCardElevated: '#FFFFFF',
  bgCardHover: '#F8FAFC',
  bgInput: '#F8FAFC',
  bgModal: '#FFFFFF',

  // Primary & Vibrant Accents
  primary: '#4F46E5', // Vibrant Indigo
  primaryDark: '#3730A3',
  primaryLight: '#6366F1',
  primarySubtle: '#EEF2FF',
  primaryGlow: 'rgba(79, 70, 229, 0.15)',

  // Functional Accents (high-contrast for light surfaces)
  accentViolet: '#7C3AED',
  accentCyan: '#0284C7',
  accentEmerald: '#059669',
  accentAmber: '#D97706',
  accentRose: '#E11D48',
  accentSky: '#0284C7',

  // Borders
  border: '#E2E8F0',
  borderLight: '#F1F5F9',
  borderGlow: 'rgba(79, 70, 229, 0.2)',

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
  infoBg: '#E0F2FE',
  infoText: '#0369A1',
};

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
  glowPrimary: {
    shadowColor: '#4F46E5',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 4,
  },
  glowCyan: {
    shadowColor: '#0284C7',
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
