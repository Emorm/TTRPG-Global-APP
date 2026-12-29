import { describe, expect, it } from 'vitest';
import { BUILT_IN_PACKS } from '../../content';
import { buildLibrary } from '../builder';
import { entryTags, matchesTagFilter, tagChoices } from '../tags';

const lib = buildLibrary(BUILT_IN_PACKS);

describe('content tags', () => {
  it('reads the version from the book, the world from the entry or its pack', () => {
    expect(entryTags(lib.spells['summon-greater-demon'], lib.packs)).toMatchObject({ version: '2014' });
    expect(entryTags(lib.spells['summon-greater-demon'], lib.packs).tags).toContain('summon');
    expect(entryTags(lib.spells.fireball, lib.packs)).toMatchObject({ version: '2024', setting: undefined });
    const eberron = Object.values(lib.subclasses).find((s) => s.source === 'eberron');
    if (eberron) expect(entryTags(eberron, lib.packs).setting).toBe('eberron');
  });

  it('filters by version, world (or none) and tag', () => {
    const t = { version: '2014' as const, setting: 'ravenloft', tags: ['summon'] };
    expect(matchesTagFilter(t, { version: '2014', tag: 'summon' })).toBe(true);
    expect(matchesTagFilter(t, { setting: 'none' })).toBe(false);
    expect(matchesTagFilter({ version: '2024', tags: [] }, { setting: 'none' })).toBe(true);
    expect(tagChoices([t, { version: '2024', tags: ['damage'] }])).toEqual({ versions: ['2024', '2014'], settings: ['ravenloft'], tags: ['damage', 'summon'] });
  });
});
