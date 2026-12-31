import { describe, expect, it } from 'vitest';

import en from '../en';
import tr from '../tr';
import { otherLanguage, parseLanguage, translate } from '../translate';

function keys(obj: object, prefix = ''): string[] {
  return Object.entries(obj).flatMap(([k, v]) => (typeof v === 'string' ? [prefix + k] : keys(v, `${prefix}${k}.`)));
}

function placeholders(s: string): string[] {
  return [...s.matchAll(/\{\{(\w+)\}\}/g)].map((m) => m[1]).sort();
}

describe('i18n', () => {
  it('Turkish has exactly the English keys', () => {
    expect(keys(tr).sort()).toEqual(keys(en).sort());
  });

  it('every translation keeps the same placeholders', () => {
    for (const key of keys(en)) {
      expect(placeholders(translate('tr', key as never)), key).toEqual(placeholders(translate('en', key as never)));
    }
  });

  it('placeholders use double braces: a single {name} is never filled in', () => {
    for (const lang of ['en', 'tr'] as const) {
      for (const key of keys(en)) {
        const single = translate(lang, key as never).match(/(?<!\{)\{\w+\}(?!\})/g);
        expect(single, `${lang} ${key}`).toBeNull();
      }
    }
  });

  it('fills placeholders', () => {
    expect(translate('en', 'common.level', { level: 6 })).toBe('Level 6');
    expect(translate('tr', 'common.level', { level: 6 })).toBe('6. seviye');
  });

  it('defaults to English, including old "system" settings', () => {
    expect(parseLanguage(undefined)).toBe('en');
    expect(parseLanguage('system')).toBe('en');
    expect(parseLanguage('tr')).toBe('tr');
    expect(otherLanguage('en')).toBe('tr');
    expect(otherLanguage('tr')).toBe('en');
  });
});
