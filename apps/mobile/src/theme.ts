export const theme = {
  colors: {
    bg: '#09090b',
    surface: '#121215',
    surfaceElevated: '#18181b',
    surfaceHighlight: '#27272a',
    border: '#27272a',
    borderLight: '#3f3f46',
    
    textPrimary: '#fafafa',
    textSecondary: '#a1a1aa',
    textMuted: '#71717a',
    
    accent: '#6366f1',
    accentLight: '#818cf8',
    accentGlow: 'rgba(99, 102, 241, 0.15)',
    
    success: '#10b981',
    successSurface: 'rgba(16, 185, 129, 0.12)',
    successBorder: 'rgba(16, 185, 129, 0.25)',
    
    warning: '#f59e0b',
    warningSurface: 'rgba(245, 158, 11, 0.12)',
    warningBorder: 'rgba(245, 158, 11, 0.25)',
    
    danger: '#ef4444',
    dangerSurface: 'rgba(239, 68, 68, 0.12)',
    dangerBorder: 'rgba(239, 68, 68, 0.25)',
    
    purple: '#a855f7',
    purpleSurface: 'rgba(168, 85, 247, 0.12)',
  },
  typography: {
    hero: { fontSize: 24, fontWeight: '800' as const, letterSpacing: -0.5 },
    title: { fontSize: 18, fontWeight: '700' as const, letterSpacing: -0.3 },
    subtitle: { fontSize: 14, fontWeight: '600' as const },
    body: { fontSize: 14, fontWeight: '400' as const, lineHeight: 20 },
    caption: { fontSize: 12, fontWeight: '500' as const },
    mono: { fontSize: 11, fontWeight: '700' as const, letterSpacing: 0.5 },
  },
  radius: {
    sm: 8,
    md: 12,
    lg: 16,
    xl: 20,
    full: 9999,
  },
};
