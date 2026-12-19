/** Pure translation helpers (no React), so they can be unit tested. */
import en, { type Strings } from './en';
import tr from './tr';

export const LANGUAGES = ['en', 'tr'] as const;
export type Language = (typeof LANGUAGES)[number];
/** English unless the user switches. */
export const DEFAULT_LANGUAGE: Language = 'en';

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

/** Parse a stored setting; anything unknown (including the old 'system' value) means the default. */
export function parseLanguage(stored: string | undefined | null): Language {
  return (LANGUAGES as readonly string[]).includes(stored ?? '') ? (stored as Language) : DEFAULT_LANGUAGE;
}

export function otherLanguage(language: Language): Language {
  return language === 'en' ? 'tr' : 'en';
}
