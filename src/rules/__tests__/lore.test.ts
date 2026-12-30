import { describe, expect, it } from 'vitest';
import { OCEAN_ABYSS } from '../../content/oceanAbyss';
import { loreLink, loreLinkTranslated } from '../lore';

describe('loreLink', () => {
  it('prefers the Turkish translation in Turkish', () => {
    const def = { url: 'https://a.example/en', tr: { url: 'https://a.example/tr' } };
    expect(loreLink(def, 'en')).toBe('https://a.example/en');
    expect(loreLink(def, 'tr')).toBe('https://a.example/tr');
    expect(loreLinkTranslated(def, 'tr')).toBe(true);
  });
  it('falls back to the original and ignores non-web links', () => {
    expect(loreLink({ url: 'https://a.example/en' }, 'tr')).toBe('https://a.example/en');
    expect(loreLink({ url: 'javascript:alert(1)' }, 'en')).toBeUndefined();
    expect(loreLink({}, 'en')).toBeUndefined();
  });
  it('links every Ocean Abyss writing and god to a Google Doc', () => {
    const lore = OCEAN_ABYSS.lore ?? [];
    expect(lore.filter((l) => l.id.startsWith('oa-doc-')).length).toBeGreaterThan(10);
    for (const l of lore) expect(loreLink(l, 'en')).toMatch(/^https:\/\/docs\.google\.com\/document\/d\/[\w-]+\/view$/);
  });
});
