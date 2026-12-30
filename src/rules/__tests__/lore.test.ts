import { describe, expect, it } from 'vitest';
import { OCEAN_ABYSS } from '../../content/oceanAbyss';
import { loreFullText, loreLink, loreLinkTranslated } from '../lore';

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

describe('full lore texts in the app', () => {
  const lore = OCEAN_ABYSS.lore ?? [];
  const byId = (id: string) => lore.find((l) => l.id === id)!;
  it('every story, introduction and the Player\'s Guide can be read in full', () => {
    for (const l of lore.filter((x) => x.id.startsWith('oa-doc-'))) {
      expect(loreFullText(l, 'en')?.paragraphs.join(' ').split(/\s+/).length, l.id).toBeGreaterThan(300);
    }
    const guide = loreFullText(byId('oa-doc-guide'), 'en')!;
    expect(guide.paragraphs).toContain('## Part 1. The Must-Read Page');
    expect(guide.paragraphs.some((p) => p.startsWith('Cover: Half cover'))).toBe(true);
    const guideTr = loreFullText(byId('oa-doc-guide'), 'tr')!;
    expect(guideTr.english).toBe(false);
    expect(guideTr.paragraphs).toContain('## 1. Bölüm: Mutlaka Okunacak Sayfa');
    expect(loreFullText(byId('oa-god-zea'), 'en')?.paragraphs[0]).toMatch(/First Generation/);
  });
  it('reads the Turkish translation in Turkish, else the original with a note', () => {
    const tears2 = loreFullText(byId('oa-doc-tears-2'), 'tr')!;
    expect(tears2.english).toBe(false);
    expect(loreFullText(byId('oa-doc-tears-3'), 'tr')!.english).toBe(true);
    expect(loreFullText(byId('oa-doc-tears-3'), 'en')!.english).toBe(false);
  });
  it('Book of Fears V signs off as Chapter V in both languages', () => {
    const d = byId('oa-doc-fears-5');
    expect(loreFullText(d, 'en')!.paragraphs.at(-1)).toMatch(/Chapter V, The Book of Fears$/);
    expect(loreFullText(d, 'tr')!.paragraphs.at(-1)).toMatch(/Bölüm V, Korkular Kitabı$/);
  });
});

