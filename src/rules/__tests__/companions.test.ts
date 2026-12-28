import { describe, expect, it } from 'vitest';
import { BUILT_IN_PACKS } from '../../content';
import { applyBuild, buildLibrary, newBuild, type Build } from '../builder';
import {
  addCompanion,
  companionStats,
  damageCompanion,
  familiarForms,
  healCompanion,
  otherworldlySteed,
  primalCompanion,
  refreshCompanions,
  removeCompanion,
  restCompanions,
  setCompanionTempHp,
  suggestedCompanions,
} from '../companions';
import { newCharacter } from '../factory';
import type { Character } from '../types';

const lib = buildLibrary(BUILT_IN_PACKS);

function make(classId: string, level: number, subclassId?: string): Character {
  const b: Build = {
    ...newBuild(),
    speciesId: 'human',
    size: 'medium',
    backgroundId: 'acolyte',
    base: { str: 8, dex: 14, con: 14, int: 10, wis: 16, cha: 16 },
    classes: [{ classId, level, subclassId }],
  };
  return applyBuild(newCharacter({ name: 'Test' }), b, lib);
}

describe('companions', () => {
  it('builds the 2024 Primal Companion from the Ranger', () => {
    const c = make('ranger', 5, 'beast-master');
    const wis = Math.floor((c.abilities.wis - 10) / 2);
    const land = primalCompanion(c, 'land');
    expect(land.hp).toBe(5 + 5 * 5);
    expect(land.ac).toBe(13 + wis);
    expect(land.actions[0].damage).toBe(`1d8 + ${2 + wis} Bludgeoning, Piercing or Slashing`);
    expect(primalCompanion(c, 'sky').hp).toBe(4 + 4 * 5);
    expect(primalCompanion(c, 'sea').speed.swim).toBe(60);
    expect(suggestedCompanions(c)).toContain('primal');
  });

  it('builds the Otherworldly Steed by slot level', () => {
    const c = make('paladin', 5);
    const low = otherworldlySteed(c, 2, 'celestial');
    expect(low).toMatchObject({ ac: 12, hp: 25 });
    expect(low.speed.fly).toBeUndefined();
    const high = otherworldlySteed(c, 4, 'fiend');
    expect(high).toMatchObject({ ac: 14, hp: 45 });
    expect(high.speed.fly).toBe(60);
    expect(high.actions[0].damage).toBe('1d8 + 4 Necrotic');
    expect(suggestedCompanions(c)).toContain('steed');
  });

  it('offers CR 0 Beasts as familiar forms', () => {
    const forms = familiarForms(Object.values(lib.beasts));
    expect(forms.length).toBeGreaterThan(5);
    expect(forms.every((b) => b.cr === 0)).toBe(true);
    expect(forms.some((b) => /^owl$/i.test(b.name))).toBe(true);
  });

  it('tracks companion Hit Points, Temporary HP and rests', () => {
    let c = make('ranger', 3, 'beast-master');
    c = addCompanion(c, { id: 'p', name: 'Fang', kind: 'primal', primalForm: 'land' }, lib.beasts);
    expect(c.companions?.[0].hp).toEqual({ current: 20, max: 20, temp: 0 });
    c = setCompanionTempHp(c, 'p', 5);
    c = damageCompanion(c, 'p', 8);
    expect(c.companions?.[0].hp).toEqual({ current: 17, max: 20, temp: 0 });
    c = healCompanion(c, 'p', 50);
    expect(c.companions?.[0].hp.current).toBe(20);
    c = damageCompanion(c, 'p', 30);
    expect(c.companions?.[0].hp.current).toBe(0);
    c = restCompanions(c);
    expect(c.companions?.[0].hp.current).toBe(20);
    c = removeCompanion(c, 'p');
    expect(c.companions).toEqual([]);
  });

  it('grows the companion when the Ranger levels up', () => {
    let c = make('ranger', 3, 'beast-master');
    c = addCompanion(c, { id: 'p', name: 'Fang', kind: 'primal', primalForm: 'land' }, lib.beasts);
    c = damageCompanion(c, 'p', 5);
    const up = { ...c, classes: c.classes?.map((x) => ({ ...x, level: 4 })), level: 4 };
    const next = refreshCompanions(up, lib.beasts);
    expect(next.companions?.[0].hp).toEqual({ current: 20, max: 25, temp: 0 });
  });

  it('uses a library beast for a familiar', () => {
    let c = make('wizard', 1);
    const owl = familiarForms(Object.values(lib.beasts)).find((b) => /^owl$/i.test(b.name));
    expect(owl).toBeDefined();
    c = addCompanion(c, { id: 'f', name: 'Hoot', kind: 'familiar', beastId: owl!.id }, lib.beasts);
    expect(c.companions?.[0].hp.max).toBe(owl!.hp);
    expect(companionStats(c, c.companions![0], lib.beasts)?.name).toBe(owl!.name);
  });
});
