import { Platform, useColorScheme } from 'react-native';

const light = {
  background: '#F3F4F6',
  surface: '#FFFFFF',
  surfaceMuted: '#F9FAFB',
  border: '#E5E7EB',
  text: '#111827',
  textMuted: '#6B7280',
  primary: '#2563EB',
  primaryText: '#FFFFFF',
  danger: '#B91C1C',
  dangerSurface: '#FEF2F2',
  success: '#047857',
};

const dark = {
  background: '#0B1120',
  surface: '#111827',
  surfaceMuted: '#1F2937',
  border: '#374151',
  text: '#F9FAFB',
  textMuted: '#9CA3AF',
  primary: '#60A5FA',
  primaryText: '#0B1120',
  danger: '#FCA5A5',
  dangerSurface: '#3B1212',
  success: '#6EE7B7',
};

/** Palette for the phone's current light/dark setting. */
export function useTheme() {
  return useColorScheme() === 'dark' ? dark : light;
}

// Menlo ships only on iOS; Android and web resolve the generic 'monospace'.
export const MONO = {
  fontFamily: Platform.select({ ios: 'Menlo', default: 'monospace' }),
  fontVariant: ['tabular-nums'],
};
