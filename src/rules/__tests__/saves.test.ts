import { describe, expect, it } from 'vitest';

import { BUILT_IN_PACKS } from '../../content';
import { makeBackup, readBackup } from '../backup';
import { applyBuild, buildLibrary, newBuild, resolve, spellFields } from '../builder';
import { CHARACTER_FORMAT, newCharacter, normalizeCharacter } from '../factory';
import type { Character } from '../types';

const lib = buildLibrary(BUILT_IN_PACKS);

describe('saved characters survive updates', () => {
  it('fills nulls and broken lists with defaults, keeps unknown fields and marks the format', () => {
    const c = normalizeCharacter({ id: 'a', name: 'Old', spells: null, features: 'oops', inventory: undefined, futureField: { x: 1 } } as never);
    expect(c.spells).toEqual([]);
    expect(c.features).toEqual([]);
    expect(c.inventory).toEqual([]);
    expect((c as unknown as { futureField: unknown }).futureField).toEqual({ x: 1 });
    expect(c.format).toBe(CHARACTER_FORMAT);
  });

  it('keeps a newer format number from a newer app', () => {
    expect(normalizeCharacter({ id: 'a', name: 'New', format: CHARACTER_FORMAT + 3 }).format).toBe(CHARACTER_FORMAT + 3);
  });

  it('fills a builder build saved before newer build fields existed', () => {
    const c = normalizeCharacter({ id: 'a', name: 'B', build: { speciesId: 'elf', classes: [{ classId: 'ranger', level: 2 }] } as never });
    expect(c.build).toMatchObject({ speciesId: 'elf', choices: {}, bgBonus: {}, equipment: {}, hpMode: 'fixed' });
    expect(() => resolve(c.build!, lib)).not.toThrow();
  });
});

describe('backup files', () => {
  const hero = newCharacter({ name: 'Hero' });

  it('round-trips characters, campaigns and packs', () => {
    const text = makeBackup({ characters: [hero], campaigns: [{ id: 'k', name: 'Ocean Abyss', modules: ['oceanAbyss'], doomClocks: [], createdAt: 1, updatedAt: 2 }], packs: [] });
    const read = readBackup(text);
    expect(read.ok).toBe(true);
    if (!read.ok) return;
    expect(read.data.characters.map((c) => c.name)).toEqual(['Hero']);
    expect(read.data.campaigns[0].name).toBe('Ocean Abyss');
    expect(read.skipped).toBe(0);
  });

  it('skips damaged entries and still reads the rest', () => {
    const read = readBackup(JSON.stringify({ characters: [hero, { name: 'no id' }, 42], campaigns: [null] }));
    expect(read.ok && read.data.characters.length).toBe(1);
    expect(read.ok && read.skipped).toBe(3);
  });

  it('reads one character on its own, and refuses other files', () => {
    const one = readBackup(JSON.stringify(hero));
    expect(one.ok && one.data.characters[0].id).toBe(hero.id);
    expect(readBackup('not json')).toEqual({ ok: false, error: 'notJson' });
    expect(readBackup('{"hello":1}')).toEqual({ ok: false, error: 'notBackup' });
  });
});

describe('adding from the lists on the sheet', () => {
  it('copies a compendium spell onto the sheet', () => {
    const s = spellFields(lib.spells['fireball']);
    expect(s).toMatchObject({ spellId: 'fireball', name: 'Fireball', level: 3, school: 'evocation' });
  });

  it('applies a feat added on the sheet through the build, with its choices', () => {
    const build = { ...newBuild(), speciesId: 'human', size: 'medium' as const, backgroundId: 'soldier', classes: [{ classId: 'fighter', level: 4 }], bonusFeats: ['tough'] };
    const res = resolve(build, lib);
    expect(res.feats.some((f) => f.key === 'extra/feat=tough')).toBe(true);
    const without = resolve({ ...build, bonusFeats: [] }, lib);
    expect(res.maxHp - without.maxHp).toBe(8); // Tough: +2 HP per level
    const ch: Character = applyBuild(newCharacter({ name: 'T' }), build, lib);
    expect(ch.features.some((f) => f.name === 'Tough')).toBe(true);
  });
});

describe('other speeds', () => {
  it('reads Fly, Swim and Climb Speeds from senses and effects', async () => {
    const { newCharacter } = await import('../factory');
    const { otherSpeeds } = await import('../vitals');
    const c = { ...newCharacter({ name: 'S' }), speed: 30, senses: 'Darkvision 60 ft; Fly Speed = Speed (no Medium/Heavy armor); Swim Speed 40 ft' };
    expect(otherSpeeds(c)).toEqual([
      { kind: 'fly', feet: 30 },
      { kind: 'swim', feet: 40 },
    ]);
    expect(otherSpeeds({ ...c, conditions: ['grappled'] })[0].feet).toBe(0);
    const flying = { ...c, senses: '', effects: [{ id: 'f', name: 'Fly', notes: ['flySpeed' as const] }] };
    expect(otherSpeeds(flying)).toEqual([{ kind: 'fly', feet: 60 }]);
  });
});
