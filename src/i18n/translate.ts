/** Pure translation helpers (no React), so they can be unit tested. */
import en, { type Strings } from './en';
import tr from './tr';

export const LANGUAGES = ['en', 'tr'] as const;
export type Language = (typeof LANGUAGES)[number];
export type LanguageSetting = Language | 'system';

export const DICTIONARIES: Record<Language, Strings> = { en, tr };

/** Dot paths to every string, e.g. "sheet.hitPoints". */
type Paths<T, P extends string = ''> = {
  [K in keyof T & string]: T[K] extends string ? `${P}${K}` : Paths<T[K], `${P}${K}.`>;
}[keyof T & string];
export type TKey = Paths<Strings>;
export type TParams = Record<string, string | number>;

function lookup(dict: unknown, key: string): string | undefined {
  const value = key.split('.').reduce<unknown>((node, part) => (node as Record<string, unknown> | undefined)?.[part], dict);
  return typeof value === 'string' ? value : undefined;
}

export function translate(language: Language, key: TKey, params?: TParams): string {
  const template = lookup(DICTIONARIES[language], key) ?? lookup(en, key) ?? key;
  if (!params) return template;
  return template.replace(/\{\{(\w+)\}\}/g, (_, name: string) => (name in params ? String(params[name]) : `{{${name}}}`));
}

/** Pick a supported language from the device's preferred language codes. */
export function resolveLanguage(setting: LanguageSetting, deviceLanguageCodes: readonly (string | null)[]): Language {
  if (setting !== 'system') return setting;
  for (const code of deviceLanguageCodes) {
    const base = code?.toLowerCase().split('-')[0];
    if (base && (LANGUAGES as readonly string[]).includes(base)) return base as Language;
  }
  return 'en';
}
