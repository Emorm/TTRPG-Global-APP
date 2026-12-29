import { describe, expect, it } from 'vitest';

import { BUILT_IN_PACKS } from '../../content';
import { abilityModifier } from '../abilities';
import { applyBuild, buildLibrary, newBuild, refreshCharacter, type Build } from '../builder';
import { endConcentration } from '../casting';
import { endEffect, featureEffect, spellEffect, startEffect } from '../effects';
import { newCharacter } from '../factory';
import { itemFromDef } from '../items';
import { sumMods } from '../modifiers';
import type { Character, Spell } from '../types';
import { longRest, shortRest } from '../vitals';
import { buildRuleSet } from '../modules';

const lib = buildLibrary(BUILT_IN_PACKS);
const origin = { speciesId: 'human', size: 'medium' as const, backgroundId: 'soldier', bgBonus: { str: 2, con: 1 } };

function make(build: Build, items: string[] = [], spells: Spell[] = []): Character {
  const base = newCharacter({ name: 'Test' });
  const withItems: Character = { ...base, inventory: items.map((id) => ({ ...itemFromDef(lib.items[id]), equipped: true })) };
  const c = applyBuild(withItems, build, lib);
  return { ...c, spells: [...c.spells, ...spells] };
}

const spell = (name: string, spellId: string, concentration = false): Spell => ({ id: `t-${spellId}`, name, spellId, level: 1, prepared: true, notes: '', concentration });
const on = (c: Character, e: ReturnType<typeof spellEffect>) => refreshCharacter(startEffect(c, e!), lib);

describe('active effects', () => {
  const wizard: Build = { ...newBuild(), ...origin, base: { str: 8, dex: 16, con: 14, int: 15, wis: 10, cha: 10 }, classes: [{ classId: 'wizard', level: 1 }] };

  it('Mage Armor sets base AC to 13 + DEX and ends on a Long Rest, not a Short Rest', () => {
    const mageArmor = spell('Mage Armor', 'mage-armor');
    const c = make(wizard, [], [mageArmor]);
    const dex = abilityModifier(c.abilities.dex);
    expect(c.armorClass).toBe(10 + dex);
    const armored = on(c, spellEffect(c, mageArmor));
    expect(armored.armorClass).toBe(13 + dex);
    expect(shortRest(armored).character.effects).toHaveLength(1);
    const rested = longRest(armored, buildRuleSet(), { place: 'standard' });
    expect(rested.ok && refreshCharacter(rested.result.character, lib).armorClass).toBe(10 + dex);
  });

  it('the 2014 Barkskin keeps AC at 16 or more, the 2024 one at 17', () => {
    const c = make(wizard);
    expect(on(c, spellEffect(c, spell('Barkskin (2014)', 'barkskin-2014'))).armorClass).toBe(16);
    expect(on(c, spellEffect(c, spell('Barkskin', 'barkskin'))).armorClass).toBe(17);
  });

  it('Bless ends with its Concentration and adds 1d4 to saves', () => {
    const bless = spell('Bless', 'bless', true);
    const c = make(wizard, [], [bless]);
    const blessed = on({ ...c, concentration: { spellId: bless.id, name: 'Bless' } }, spellEffect(c, bless));
    expect(blessed.effects?.map((e) => e.name)).toEqual(['Bless']);
    expect(sumMods(blessed, 'save', { ability: 'dex' }).dice).toEqual(['1d4']);
    expect(refreshCharacter(endConcentration(blessed), lib).effects).toBeUndefined();
  });

  it('Rage adds damage to STR melee attacks only and gives resistances; it can be ended', () => {
    const b: Build = { ...newBuild(), ...origin, base: { str: 15, dex: 14, con: 14, int: 8, wis: 10, cha: 10 }, classes: [{ classId: 'barbarian', level: 9 }] };
    const c = make(b, ['greataxe', 'shortbow']);
    const raging = on(c, featureEffect(c, { id: 'f1', name: 'Rage' }));
    const row = (x: Character, n: string) => x.attacks.find((a) => a.name === n)!.damage;
    const str = abilityModifier(c.abilities.str);
    expect(row(raging, 'Greataxe')).toBe(`1d12+${str + 3} Slashing`);
    expect(row(raging, 'Shortbow')).toBe(row(c, 'Shortbow'));
    expect(raging.defenses.resistances).toEqual(expect.arrayContaining(['bludgeoning', 'piercing', 'slashing']));
    const calm = refreshCharacter(endEffect(raging, 'feature:f1'), lib);
    expect(row(calm, 'Greataxe')).toBe(row(c, 'Greataxe'));
  });

  it('Pact of the Blade lets weapon attacks use CHA', () => {
    const b: Build = { ...newBuild(), ...origin, base: { str: 8, dex: 10, con: 14, int: 10, wis: 10, cha: 16 }, classes: [{ classId: 'warlock', level: 3 }] };
    const c = make(b, ['longsword']);
    const pact = on(c, featureEffect(c, { id: 'f2', name: 'Pact of the Blade' }));
    const dmg = pact.attacks.find((a) => a.name === 'Longsword')!.damage;
    expect(dmg).toBe(`1d8+${abilityModifier(c.abilities.cha)} Slashing`);
  });
});

describe('choices changed on the sheet', () => {
  it('a Circle of the Land Druid can switch land, and the land spells follow', async () => {
    const { resolve, setChoice, sheetChoices } = await import('../builder');
    const b: Build = { ...newBuild(), ...origin, classes: [{ classId: 'druid', level: 3, subclassId: 'land' }] };
    const choices = sheetChoices(resolve(b, lib));
    const land = choices.find((x) => x.def.id === 'land')!;
    expect(land).toBeDefined();
    const arid = make(setChoice(b, land.key, ['arid']));
    const polar = applyBuild(arid, setChoice(b, land.key, ['polar']), lib);
    expect(arid.spells.some((s) => s.spellId === 'burning-hands')).toBe(true);
    expect(polar.spells.some((s) => s.spellId === 'burning-hands')).toBe(false);
    expect(polar.spells.some((s) => s.spellId === 'ray-of-frost')).toBe(true);
  });
});
