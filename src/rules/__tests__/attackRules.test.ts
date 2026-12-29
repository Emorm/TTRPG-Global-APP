import { describe, expect, it } from 'vitest';

import { BUILT_IN_PACKS } from '../../content';
import { rollAttackDamage } from '../attacks';
import { applyBuild, buildLibrary, newBuild, refreshCharacter, setChoice, type Build } from '../builder';
import { newCharacter } from '../factory';
import { itemFromDef } from '../items';
import type { Character, Item } from '../types';

const lib = buildLibrary(BUILT_IN_PACKS);
const fighter = (style: string): Build =>
  setChoice(
    {
      ...newBuild(),
      speciesId: 'human',
      size: 'medium',
      backgroundId: 'soldier', // Savage Attacker
      bgBonus: { str: 2, con: 1 },
      base: { str: 15, dex: 14, con: 13, int: 10, wis: 10, cha: 8 },
      classes: [{ classId: 'fighter', level: 1 }],
    },
    'c:fighter/fighting-style/style',
    [style],
  );
const item = (id: string): Item => ({ ...itemFromDef(lib.items[id]), equipped: true });
const make = (b: Build, items: Item[]): Character => refreshCharacter(applyBuild({ ...newCharacter({ name: 'T' }), inventory: items }, b, lib), lib);
/** A random source that always rolls the lowest face. */
const low = () => 0;

describe('fighting styles and feats on weapon rolls', () => {
  it('Great Weapon Fighting turns 1s and 2s into 3s with a greatsword, and Savage Attacker rolls twice', () => {
    const c = make(fighter('great-weapon-fighting'), [item('greatsword')]);
    expect(c.attackRules).toMatchObject({ greatWeapon: 'min3', savage: true });
    const row = c.attacks.find((a) => a.name === 'Greatsword')!;
    expect(row.rolls).toEqual({ minDie: 3, twice: true });
    const r = rollAttackDamage(row, false, low)!;
    expect(r.dice).toEqual([3, 3]);
    expect(r.total).toBe(6 + 3); // STR 17 → +3
    expect(r.raised).toBe(true);
    expect(r.other).toBe(9);
  });

  it('no Great Weapon Fighting for a one-handed weapon', () => {
    const c = make(fighter('great-weapon-fighting'), [item('shortsword')]);
    expect(c.attacks.find((a) => a.name === 'Shortsword')!.rolls).toEqual({ twice: true });
  });

  it('two Light weapons give an extra attack row; Two-Weapon Fighting adds the modifier to it', () => {
    const plain = make(fighter('defense'), [item('shortsword'), item('dagger')]);
    const extra = plain.attacks.find((a) => a.name.endsWith('(Light)'))!;
    expect(extra.damage).toBe('1d4 Piercing');
    const twf = make(fighter('two-weapon-fighting'), [item('shortsword'), item('dagger')]);
    expect(twf.attacks.find((a) => a.name.endsWith('(Light)'))!.damage).toBe('1d4+3 Piercing');
  });
});
