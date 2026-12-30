import { useSQLiteContext } from 'expo-sqlite';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { getSetting, setSetting } from '@/db/db';

import { DEFAULT_LANGUAGE, otherLanguage, parseLanguage, translate, type Language, type TKey, type TParams } from './translate';

export type { Language, TKey } from './translate';

interface I18nValue {
  language: Language;
  setLanguage: (language: Language) => void;
  /** Switch between English and Turkish. */
  toggleLanguage: () => void;
  t: (key: TKey, params?: TParams) => string;
}

const I18nContext = createContext<I18nValue | null>(null);
const SETTING_KEY = 'language';

export function I18nProvider({ children }: { children: ReactNode }) {
  const db = useSQLiteContext();
  const [language, setLanguageState] = useState<Language>(DEFAULT_LANGUAGE);

  useEffect(() => {
    getSetting(db, SETTING_KEY).then((v) => setLanguageState(parseLanguage(v)));
  }, [db]);

  const setLanguage = useCallback(
    (next: Language) => {
      setLanguageState(next);
      void setSetting(db, SETTING_KEY, next);
    },
    [db],
  );

  const value = useMemo<I18nValue>(
    () => ({
      language,
      setLanguage,
      toggleLanguage: () => setLanguage(otherLanguage(language)),
      t: (key, params) => translate(language, key, params),
    }),
    [language, setLanguage],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nValue {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used inside <I18nProvider>');
  return ctx;
}

/** The app's translations when inside <I18nProvider>, else undefined (e.g. the root error screen). */
export function useOptionalI18n(): I18nValue | undefined {
  return useContext(I18nContext) ?? undefined;
}
