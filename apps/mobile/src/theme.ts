import { useColorScheme } from 'react-native';

const light = {
  bg: '#f4f5f7',
  surface: '#ffffff',
  text: '#15171c',
  muted: '#6b7280',
  border: '#e3e5ea',
  accent: '#f59e0b',
  accentSoft: '#fff4dc',
  ok: '#16a34a',
  warn: '#d97706',
  danger: '#dc2626',
};

const dark: typeof light = {
  ...light,
  bg: '#0f1115',
  surface: '#181b21',
  text: '#eef0f4',
  muted: '#9aa1ad',
  border: '#262a33',
  accent: '#fbbf24',
  accentSoft: '#3a2d10',
};

export type Theme = typeof light;

export function useTheme(): Theme {
  return useColorScheme() === 'dark' ? dark : light;
}
