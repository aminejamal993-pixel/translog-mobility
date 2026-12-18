export const COLORS = {
  primary: '#1E40AF',
  primaryLight: '#2563EB',
  primarySoft: '#EFF6FF',
  navy: '#0F172A',
  slate: '#334155',
  muted: '#64748B',
  border: '#E2E8F0',
  background: '#F8FAFC',
  surface: '#FFFFFF',
  surfaceAlt: '#F1F5F9',
  success: '#10B981',
  successSoft: '#ECFDF5',
  warning: '#F59E0B',
  warningSoft: '#FFFBEB',
  danger: '#EF4444',
  dangerSoft: '#FEF2F2',
  info: '#0EA5E9',
  infoSoft: '#F0F9FF',

  services: {
    voiture: {
      main: '#2563EB',
      soft: '#EFF6FF',
      gradient: ['#1E3A8A', '#2563EB'] as const,
    },
    moto: {
      main: '#F97316',
      soft: '#FFF7ED',
      gradient: ['#C2410C', '#F97316'] as const,
    },
    camion: {
      main: '#0D9488',
      soft: '#F0FDFA',
      gradient: ['#115E59', '#0D9488'] as const,
    },
    demenagement: {
      main: '#7C3AED',
      soft: '#F5F3FF',
      gradient: ['#5B21B6', '#7C3AED'] as const,
    },
  },
};

export const RADIUS = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 22,
  pill: 999,
};

export const SHADOWS = {
  sm: {
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  md: {
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 14,
    elevation: 4,
  },
};
