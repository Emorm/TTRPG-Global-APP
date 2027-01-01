import { describe, expect, it } from 'vitest';

import { BUILT_IN_PACKS } from '../../content';
import { bookName } from '../../content/sources';
import { castTimeKind, filterCount, matchesSpellFilter, materialOf, sortSpells, type SpellSortKey } from '../spellInfo';

const spells = BUILT_IN_PACKS.flatMap((p) => p.spells);
const byId = (id: string) => spells.find((s) => s.id === id)!;

describe('spell tags and filters', () => {
  it('reads material costs', () => {
    expect(materialOf('a diamond worth 300+ GP, consumed')).toEqual({ text: 'a diamond worth 300+ GP, consumed', gp: 300, consumed: true });
    expect(materialOf('a feather')?.gp).toBeUndefined();
    expect(materialOf(true)).toBeUndefined();
  });

  it('sorts casting times', () => {
    expect(castTimeKind('Bonus Action')).toBe('bonus');
    expect(castTimeKind('Reaction, which you take when you are hit')).toBe('reaction');
    expect(castTimeKind('1 minute')).toBe('longer');
    expect(castTimeKind('Action or Ritual')).toBe('action');
  });

  it('filters spells', () => {
    const revivify = byId('revivify');
    expect(matchesSpellFilter(revivify, { noCost: true })).toBe(false);
    expect(matchesSpellFilter(byId('detect-magic'), { ritual: true, concentration: true })).toBe(true);
    expect(matchesSpellFilter(byId('shield'), { time: 'reaction' })).toBe(true);
    expect(matchesSpellFilter(byId('fireball'), { time: 'bonus' })).toBe(false);
  });

  it('names the 2024 core book for SRD content', () => {
    expect(bookName(BUILT_IN_PACKS, 'srd', 'spell')).toBe("Player's Handbook (2024)");
    expect(bookName(BUILT_IN_PACKS, 'srd', 'item', true)).toBe("Dungeon Master's Guide (2024)");
    expect(bookName(BUILT_IN_PACKS, 'srd', 'beast')).toBe('Monster Manual (2024)');
    expect(bookName(BUILT_IN_PACKS, 'xge2014', 'spell')).toBe("Xanathar's Guide to Everything (2014)");
  });

  it('gives every spell a book with a name', () => {
    const named = new Set(['srd', ...BUILT_IN_PACKS.map((p) => p.id)]);
    for (const s of spells) expect(named.has(s.source), `${s.id} (${s.source})`).toBe(true);
    // 2014 copies of a 2024 spell carry "(2014)" in their name.
    const names2024 = new Set(spells.filter((s) => s.source === 'srd' || s.source === 'phb2024').map((s) => s.name));
    for (const s of spells.filter((x) => /2014$/.test(x.source))) expect(names2024.has(s.name), `${s.name} (${s.source})`).toBe(false);
  });
});

describe('app-wide books', () => {
  it('adds the books switched off in Settings to the character\'s own', async () => {
    const { offSources, sourceEnabled } = await import('../builder');
    const lib = { off: ['phb2014'] };
    expect(offSources({ disabledSources: ['wow'] }, lib).sort()).toEqual(['phb2014', 'wow']);
    expect(sourceEnabled({ disabledSources: [] }, 'phb2014', lib)).toBe(false);
    expect(sourceEnabled({ disabledSources: [] }, 'xge2014', lib)).toBe(true);
    expect(sourceEnabled(undefined, 'wow')).toBe(true);
  });
});

it('treats SRD spells as part of the 2024 Player\'s Handbook in the book filter', () => {
  expect(matchesSpellFilter(byId('fireball'), { book: 'phb2024' })).toBe(true);
});

it('False Life and Armor of Agathys give Temporary Hit Points that grow with the slot', async () => {
  const { parseEffect } = await import('../spellMath');
  expect(parseEffect('2d4+4 Temp HP').temp).toMatchObject({ kind: 'temp', count: 2, sides: 4, flat: 4 });
  const agathys = parseEffect('5 Temp HP, 5 Cold');
  expect(agathys.temp).toMatchObject({ flat: 5 });
  expect(agathys.damage).toBeUndefined();
});

describe('sortSpells', () => {
  const list: SpellSortKey[] = [
    { name: 'Shield', level: 1, school: 'abjuration' },
    { name: 'Detect Magic', level: 1, school: 'divination', ritual: true, concentration: true },
    { name: 'Fireball', level: 3, school: 'evocation' },
    { name: 'Alarm', level: 1, school: 'abjuration', ritual: true },
    { name: 'Light', level: 0, school: 'evocation' },
    { name: 'Haste', level: 3, school: 'transmutation', concentration: true },
  ];
  const names = (sort?: Parameters<typeof sortSpells>[2]) => sortSpells(list, (x) => x, sort).map((x) => x.name);

  it('orders by level then name by default, and by the other orders on request', () => {
    expect(names()).toEqual(['Light', 'Alarm', 'Detect Magic', 'Shield', 'Fireball', 'Haste']);
    expect(names('name')).toEqual(['Alarm', 'Detect Magic', 'Fireball', 'Haste', 'Light', 'Shield']);
    expect(names('levelDesc')).toEqual(['Fireball', 'Haste', 'Alarm', 'Detect Magic', 'Shield', 'Light']);
    expect(names('ritual')).toEqual(['Alarm', 'Detect Magic', 'Light', 'Shield', 'Fireball', 'Haste']);
    expect(names('concentration')).toEqual(['Detect Magic', 'Haste', 'Light', 'Alarm', 'Shield', 'Fireball']);
    expect(names('school')).toEqual(['Alarm', 'Shield', 'Detect Magic', 'Light', 'Fireball', 'Haste']);
  });

  it('the order is not counted as a filter, but "no Concentration" is', () => {
    expect(filterCount({ sort: 'name' })).toBe(0);
    expect(filterCount({ concentration: false })).toBe(1);
  });
});
