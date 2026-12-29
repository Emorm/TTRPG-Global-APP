import { describe, expect, it } from 'vitest';

import { BUILT_IN_PACKS } from '../../content';
import { abilityModifier } from '../abilities';
import { applyBuild, buildLibrary, newBuild, setChoice, type Build } from '../builder';
import { newCharacter } from '../factory';
import { itemFromDef } from '../items';
import { initiativeBonus, saveBonus, skillBonus } from '../proficiency';
import type { Character } from '../types';

const lib = buildLibrary(BUILT_IN_PACKS);

function make(build: Build, items: string[] = []): Character {
  const base = newCharacter({ name: 'Test' });
  const withItems: Character = { ...base, inventory: items.map((id) => ({ ...itemFromDef(lib.items[id]), equipped: true, attuned: !!lib.items[id].attunement })) };
  return applyBuild(withItems, build, lib);
}

const origin = { speciesId: 'human', size: 'medium' as const, backgroundId: 'soldier', bgBonus: { str: 2, con: 1 } };

describe('feature and item modifiers', () => {
  it('Gloom Stalker adds WIS to Initiative', () => {
    const b: Build = { ...newBuild(), ...origin, base: { str: 10, dex: 14, con: 12, int: 8, wis: 16, cha: 10 }, classes: [{ classId: 'ranger', level: 3, subclassId: 'gloom-stalker' }] };
    const c = make(b);
    expect(initiativeBonus(c)).toBe(abilityModifier(c.abilities.dex) + abilityModifier(c.abilities.wis));
  });

  it('Archery adds +2 to ranged weapon attacks only, Bracers of Archery +2 damage to bows', () => {
    let b: Build = { ...newBuild(), ...origin, base: { str: 10, dex: 16, con: 14, int: 8, wis: 12, cha: 10 }, classes: [{ classId: 'fighter', level: 1 }] };
    b = setChoice(b, 'c:fighter/fighting-style/style', ['archery']);
    const plain = make({ ...b, choices: { ...b.choices, 'c:fighter/fighting-style/style': ['defense'] } }, ['longbow', 'longsword']);
    const archer = make(b, ['longbow', 'longsword', 'bracers-of-archery']);
    const row = (c: Character, name: string) => c.attacks.find((a) => a.name === name)!;
    expect(parseInt(row(archer, 'Longbow').bonus)).toBe(parseInt(row(plain, 'Longbow').bonus) + 2);
    expect(row(archer, 'Longsword').bonus).toBe(row(plain, 'Longsword').bonus);
    expect(row(archer, 'Longbow').damage).toBe('1d8+5 Piercing'); // DEX +3, Bracers +2
    expect(row(archer, 'Longsword').damage).toBe(row(plain, 'Longsword').damage);
  });

  it('Ring of Candor adds +5 to Insight', () => {
    const b: Build = { ...newBuild(), ...origin, classes: [{ classId: 'fighter', level: 1 }] };
    expect(skillBonus(make(b, ['ring-of-candor']), 'insight') - skillBonus(make(b), 'insight')).toBe(5);
  });

  it('Monk Unarmored Movement grows with Monk level and stops in armor', () => {
    const monk = (level: number): Build => ({ ...newBuild(), ...origin, classes: [{ classId: 'monk', level }] });
    expect(make(monk(2)).speed).toBe(40);
    expect(make(monk(10)).speed).toBe(50);
    expect(make(monk(10), ['chain-mail']).speed).toBe(30);
  });

  it('Aura of Protection adds CHA (minimum 1) to every save', () => {
    const b: Build = { ...newBuild(), ...origin, base: { str: 15, dex: 10, con: 14, int: 8, wis: 10, cha: 8 }, classes: [{ classId: 'paladin', level: 6 }] };
    const c = make(b);
    expect(saveBonus(c, 'dex')).toBe(abilityModifier(c.abilities.dex) + 1);
  });
});
