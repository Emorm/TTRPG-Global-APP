import { useLocales } from 'expo-localization';
import { useSQLiteContext } from 'expo-sqlite';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { getSetting, setSetting } from '@/db/db';

import { resolveLanguage, translate, type Language, type LanguageSetting, type TKey, type TParams } from './translate';

export type { Language, LanguageSetting, TKey } from './translate';

interface I18nValue {
  language: Language;
  setting: LanguageSetting;
  setLanguage: (setting: LanguageSetting) => void;
  t: (key: TKey, params?: TParams) => string;
}

const I18nContext = createContext<I18nValue | null>(null);
const SETTING_KEY = 'language';

export function I18nProvider({ children }: { children: ReactNode }) {
  const db = useSQLiteContext();
  const locales = useLocales();
  const [setting, setSettingState] = useState<LanguageSetting>('system');

  useEffect(() => {
    getSetting(db, SETTING_KEY).then((v) => {
      if (v === 'en' || v === 'tr' || v === 'system') setSettingState(v);
    });
  }, [db]);

  const setLanguage = useCallback(
    (next: LanguageSetting) => {
      setSettingState(next);
      void setSetting(db, SETTING_KEY, next);
    },
    [db],
  );

  const language = resolveLanguage(
    setting,
    locales.map((l) => l.languageCode),
  );

  const value = useMemo<I18nValue>(
    () => ({ language, setting, setLanguage, t: (key, params) => translate(language, key, params) }),
    [language, setting, setLanguage],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nValue {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used inside <I18nProvider>');
  return ctx;
}
