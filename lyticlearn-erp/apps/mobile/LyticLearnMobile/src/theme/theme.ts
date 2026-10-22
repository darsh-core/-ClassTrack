/**
 * LyticLearn Mobile - Ultra-Modern Sleek & Vibrant Design System
 * Deep obsidian/indigo palette, glassmorphism tokens, and vibrant gradient accents.
 */

export const colors = {
  // Backgrounds
  bgDark: '#0B0F19',
  bgSecondary: '#111827',
  bgCard: 'rgba(22, 31, 48, 0.88)',
  bgCardElevated: '#1A243A',
  bgCardHover: '#23304B',
  bgInput: '#101726',
  bgModal: '#0F1626',

  // Primary & Vibrant Accents
  primary: '#6366F1', // Indigo
  primaryDark: '#4F46E5',
  primaryLight: '#818CF8',
  primaryGlow: 'rgba(99, 102, 241, 0.35)',

  // Secondary & Functional Accents
  accentViolet: '#8B5CF6',
  accentCyan: '#06B6D4',
  accentEmerald: '#10B981',
  accentAmber: '#F59E0B',
  accentRose: '#F43F5E',
  accentSky: '#38BDF8',

  // Borders & Glass
  border: 'rgba(255, 255, 255, 0.08)',
  borderLight: 'rgba(255, 255, 255, 0.14)',
  borderGlow: 'rgba(99, 102, 241, 0.3)',
  glassOverlay: 'rgba(255, 255, 255, 0.03)',

  // Typography
  textWhite: '#FFFFFF',
  textPrimary: '#F8FAFC',
  textSecondary: '#94A3B8',
  textMuted: '#64748B',
  textDark: '#0F172A',

  // Statuses
  successBg: 'rgba(16, 185, 129, 0.15)',
  successText: '#34D399',
  warningBg: 'rgba(245, 158, 11, 0.15)',
  warningText: '#FBBF24',
  dangerBg: 'rgba(244, 63, 94, 0.15)',
  dangerText: '#FB7185',
  infoBg: 'rgba(6, 182, 212, 0.15)',
  infoText: '#38BDF8',
};

export const shadows = {
  subtle: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 3,
  },
  card: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 6,
  },
  glowPrimary: {
    shadowColor: '#6366F1',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 8,
  },
  glowCyan: {
    shadowColor: '#06B6D4',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 6,
  },
};

export const typography = {
  heading1: { fontSize: 24, fontWeight: '800' as const, color: colors.textPrimary, letterSpacing: -0.5 },
  heading2: { fontSize: 20, fontWeight: '700' as const, color: colors.textPrimary, letterSpacing: -0.3 },
  heading3: { fontSize: 16, fontWeight: '700' as const, color: colors.textPrimary },
  subtitle: { fontSize: 13, color: colors.textSecondary, lineHeight: 18 },
  body: { fontSize: 14, color: colors.textPrimary, lineHeight: 20 },
  bodySmall: { fontSize: 12, color: colors.textSecondary },
  caption: { fontSize: 11, color: colors.textMuted },
  badge: { fontSize: 11, fontWeight: '700' as const, letterSpacing: 0.4 },
};

export const layout = {
  radiusSm: 8,
  radiusMd: 14,
  radiusLg: 20,
  radiusFull: 9999,
  paddingHorizontal: 16,
};
