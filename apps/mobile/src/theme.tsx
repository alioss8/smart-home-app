import { useColorScheme } from 'react-native';
import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { usePersistentState } from './hooks/usePersistentState';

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

export type ThemeMode = 'system' | 'light' | 'dark';

const THEME_MODES: readonly ThemeMode[] = ['system', 'light', 'dark'];

function isThemeMode(value: unknown): value is ThemeMode {
  return THEME_MODES.includes(value as ThemeMode);
}

type ThemeContextValue = {
  theme: Theme;
  mode: ThemeMode;
  isDark: boolean;
  setMode: (mode: ThemeMode) => void;
};
const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  // The chosen mode is saved on the device, so it survives app restarts.
  const [mode, setMode, ready] = usePersistentState<ThemeMode>('themeMode', 'system', isThemeMode);
  const scheme = useColorScheme();
  const isDark = mode === 'system' ? scheme === 'dark' : mode === 'dark';
  const theme = useMemo(() => (isDark ? dark : light), [isDark]);

  const value = useMemo(() => ({ theme, mode, isDark, setMode }), [theme, mode, isDark, setMode]);

  // Reading storage takes a few milliseconds; rendering nothing until then
  // avoids a flash of the wrong theme on startup.
  if (!ready) return null;
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used inside <ThemeProvider>');
  return ctx;
}