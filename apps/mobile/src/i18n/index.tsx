import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { usePersistentState } from '../hooks/usePersistentState';
import { en, tr, type Strings } from './strings';

export type Language = 'tr' | 'en';
export type LanguageSetting = Language | 'system';

const DICTIONARIES: Record<Language, Strings> = { tr, en };
const SETTINGS: readonly LanguageSetting[] = ['system', 'tr', 'en'];

function isLanguageSetting(value: unknown): value is LanguageSetting {
  return SETTINGS.includes(value as LanguageSetting);
}

/** Phone language via the built-in Intl API (no extra package): Turkish if the phone is Turkish, otherwise English. */
export function deviceLanguage(): Language {
  const locale = Intl.DateTimeFormat().resolvedOptions().locale ?? '';
  return locale.toLowerCase().startsWith('tr') ? 'tr' : 'en';
}

type LanguageContextValue = {
  /** The dictionary for the active language, e.g. `t.home.title`. */
  t: Strings;
  language: Language;
  setting: LanguageSetting;
  setLanguage: (setting: LanguageSetting) => void;
};

const LanguageContext = createContext<LanguageContextValue | null>(null);

/**
 * Picks the dictionary from the saved setting ("system" follows the phone).
 * `force` pins a language, which tests use so they don't depend on the
 * machine's locale.
 */
export function LanguageProvider({ children, force }: { children: ReactNode; force?: Language }) {
  const [setting, setLanguage, ready] = usePersistentState<LanguageSetting>('language', 'system', isLanguageSetting);
  const language: Language = force ?? (setting === 'system' ? deviceLanguage() : setting);

  const value = useMemo(
    () => ({ t: DICTIONARIES[language], language, setting, setLanguage }),
    [language, setting, setLanguage],
  );

  if (!ready) return null;
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useT() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useT must be used inside <LanguageProvider>');
  return ctx;
}
