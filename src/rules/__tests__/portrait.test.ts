import { describe, expect, it } from 'vitest';
import { buildSheetHtml, defaultPrintOptions } from '../../print/sheet';
import { newCharacter, normalizeCharacter } from '../factory';
import { isPortrait, PORTRAIT_MAX_CHARS, portraitFromBase64, portraitProblem } from '../portrait';

const PNG = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

describe('portraits', () => {
  it('makes a data URI from the picker base64', () => {
    expect(portraitFromBase64(PNG, 'image/png')).toBe(`data:image/png;base64,${PNG}`);
    expect(portraitFromBase64('QUJD\n', null)).toBe('data:image/jpeg;base64,QUJD');
    expect(isPortrait(portraitFromBase64(PNG, 'image/png'))).toBe(true);
  });
  it('refuses big pictures and anything that is not an image', () => {
    expect(portraitProblem(`data:image/jpeg;base64,${'A'.repeat(PORTRAIT_MAX_CHARS)}`)).toBe('tooBig');
    expect(portraitProblem('data:text/html;base64,PHNjcmlwdD4=')).toBe('notImage');
    expect(isPortrait('data:image/png;base64,AAA" onerror="alert(1)')).toBe(false);
    expect(isPortrait('https://example.com/a.png')).toBe(false);
  });
  it('drops a portrait from a shared file that is not a real picture, keeps a good one', () => {
    const base = newCharacter({ name: 'Luna' });
    const bad = normalizeCharacter({ ...base, profile: { portrait: '"><script>alert(1)</script>' } });
    expect(bad.profile.portrait).toBeUndefined();
    const good = normalizeCharacter({ ...base, profile: { portrait: `data:image/png;base64,${PNG}`, age: '20' } });
    expect(good.profile.portrait).toBe(`data:image/png;base64,${PNG}`);
    expect(good.profile.age).toBe('20');
  });
  it('prints the picture in the portrait box', () => {
    const ch = { ...newCharacter({ name: 'Luna' }), profile: { portrait: `data:image/png;base64,${PNG}` } };
    const opts = defaultPrintOptions(ch);
    const html = buildSheetHtml(ch, { ...opts, sections: Object.fromEntries(Object.keys(opts.sections).map((k) => [k, true])) as typeof opts.sections });
    expect(html).toContain(`data-src="data:image/png;base64,${PNG}"`);
    expect(opts.portrait).toBe(true);
    const off = buildSheetHtml(ch, { ...opts, portrait: false });
    expect(off).not.toContain(`data:image/png;base64,${PNG}`);
  });
});
