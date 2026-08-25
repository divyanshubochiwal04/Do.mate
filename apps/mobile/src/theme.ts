export const theme = {
  colors: {
    // 1. App Backgrounds & Canvas
    bg: '#FBF4F4',
    bgCanvas: '#FBEFEF',
    surface: '#FFFFFF',
    surfaceElevated: '#FFFFFF',
    surfaceMuted: '#F6ECEC',
    surfaceHighlight: '#FFE8E8',

    // 2. Core Brand Tokens
    brandBg: '#FBEFEF',
    brandSurface: '#FFE2E2',
    brandAccentSoft: '#F5CBCB',
    brandSignature: '#C5B3D3',
    brandSignatureSurface: '#F4EFF8',

    // 3. Borders & Dividers
    border: '#EEDCDC',
    borderLight: '#F5EBEB',
    borderStrong: '#D7C2C0',
    borderSignature: '#D8CCE3',

    // 4. High-Contrast Accessible Text Tokens
    textPrimary: '#1C1917',
    textSecondary: '#57534E',
    textMuted: '#8C827E',
    textInverse: '#FFFFFF',
    textSignature: '#513670',

    // 5. Signature & Accent Interactions
    signature: '#6E4D94',
    signatureLight: '#8C6BB3',
    signatureGlow: 'rgba(197, 179, 211, 0.28)',
    accent: '#6E4D94',
    accentLight: '#6E4D94',
    accentGlow: 'rgba(245, 203, 203, 0.35)',

    // 6. Semantic Status Colors (Accessible, High Readability)
    success: '#15803D',
    successSurface: '#ECFDF5',
    successBorder: '#A7F3D0',
    successText: '#14532D',

    warning: '#B45309',
    warningSurface: '#FFFBEB',
    warningBorder: '#FDE68A',
    warningText: '#78350F',

    danger: '#DC2626',
    dangerSurface: '#FEF2F2',
    dangerBorder: '#FECACA',
    dangerText: '#7F1D1D',

    info: '#4338CA',
    infoSurface: '#EEF2FF',
    infoBorder: '#C7D2FE',
    infoText: '#312E81',

    purple: '#6E4D94',
    purpleSurface: '#F4EFF8',
    purpleBorder: '#D8CCE3',
  },
  typography: {
    hero: { fontSize: 24, fontWeight: '800' as const, letterSpacing: -0.5, color: '#1C1917' },
    title: { fontSize: 18, fontWeight: '700' as const, letterSpacing: -0.3, color: '#1C1917' },
    subtitle: { fontSize: 14, fontWeight: '600' as const, color: '#57534E' },
    body: { fontSize: 14, fontWeight: '400' as const, lineHeight: 20, color: '#1C1917' },
    caption: { fontSize: 12, fontWeight: '500' as const, color: '#8C827E' },
    mono: { fontSize: 11, fontWeight: '700' as const, letterSpacing: 0.5, color: '#513670' },
  },
  radius: {
    xs: 4,
    sm: 8,
    md: 12,
    lg: 16,
    xl: 20,
    full: 9999,
  },
  shadows: {
    subtle: {
      shadowColor: '#1C1917',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.04,
      shadowRadius: 3,
      elevation: 1,
    },
    card: {
      shadowColor: '#1C1917',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.06,
      shadowRadius: 6,
      elevation: 2,
    },
  },
};
