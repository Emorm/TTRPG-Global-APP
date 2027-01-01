import { describe, expect, it } from 'vitest';

import { BUILT_IN_PACKS } from '../../content';
import { abilityModifier } from '../abilities';
import { applyBuild, buildLibrary, newBuild, refreshCharacter, type Build } from '../builder';
import { endConcentration } from '../casting';
import { endEffect, featureEffect, spellEffect, startEffect } from '../effects';
import { newCharacter } from '../factory';
import { huntersMarkDie } from '../ranger';
import { applyItems, itemFromDef } from '../items';
import { bondPactWeapon } from '../pactWeapon';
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

  it('Pact of the Blade lets the pact weapon use CHA', () => {
    const b: Build = { ...newBuild(), ...origin, base: { str: 8, dex: 10, con: 14, int: 10, wis: 10, cha: 16 }, classes: [{ classId: 'warlock', level: 3 }] };
    const c = make(b, ['longsword']);
    const sword = c.inventory.find((i) => i.name === 'Longsword')!;
    const pact = applyItems(bondPactWeapon(c, sword.id), lib);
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

describe('optional class features that change numbers', () => {
  const paladin = (taken: boolean): Build => ({
    ...newBuild(),
    ...origin,
    base: { str: 15, dex: 10, con: 14, int: 8, wis: 16, cha: 10 },
    classes: [{ classId: 'paladin', level: 2 }],
    optional: { enabled: true, taken: taken ? ['oa-tide-devotion'] : [] },
  });

  it('the Ocean Abyss Wisdom Paladin is off until taken, then casts with WIS', async () => {
    const { spellSaveDC } = await import('../abilities');
    const cha = make(paladin(false));
    const wis = make(paladin(true));
    expect(cha.classes?.[0].spellAbility).toBe('cha');
    expect(wis.classes?.[0].spellAbility).toBe('wis');
    expect(spellSaveDC(wis)! - spellSaveDC(cha)!).toBe(abilityModifier(wis.abilities.wis) - abilityModifier(wis.abilities.cha));
  });

  it("Sax's Keen Rover: +10 Speed out of heavy armor and Advantage on Initiative", async () => {
    const { initiativeMods } = await import('../proficiency');
    const b: Build = { ...newBuild(), ...origin, classes: [{ classId: 'ranger', level: 6 }], optional: { enabled: true } };
    const c = make(b);
    expect(initiativeMods(c).advantage).toBe(true);
    expect(c.speed).toBe(40);
    expect(make(b, ['chain-mail']).speed).toBe(30);
  });

  it("Master of the Hunt makes Hunter's Mark a d10", () => {
    const b: Build = { ...newBuild(), ...origin, classes: [{ classId: 'ranger', level: 20 }], optional: { enabled: true } };
    const c = make(b);
    const mark = c.spells.find((s) => s.spellId === 'hunters-mark')!;
    // The die is on the hit line (attacks.ts); the effect itself adds no damage modifier.
    expect(spellEffect(c, mark)?.mods).toBeUndefined();
    expect(huntersMarkDie(c)).toBe('1d10');
  });
});

describe('mechanics that used to be text only', () => {
  it('Monk Unarmed Strike uses the Martial Arts die and DEX; Wraps add their bonus', async () => {
    const b: Build = { ...newBuild(), ...origin, base: { str: 10, dex: 16, con: 12, int: 8, wis: 14, cha: 10 }, classes: [{ classId: 'monk', level: 5 }] };
    const c = make(b, ['wraps-of-unarmed-power-plus-1']);
    const dex = abilityModifier(c.abilities.dex);
    const fist = c.attacks.find((a) => a.name === 'Unarmed Strike')!;
    expect(fist.damage).toBe(`1d8+${dex + 1} Bludgeoning`);
    const plain = make({ ...b, classes: [{ classId: 'fighter', level: 1 }] });
    expect(plain.attacks.find((a) => a.name === 'Unarmed Strike')!.damage).toBe(`${1 + abilityModifier(plain.abilities.str)} Bludgeoning`);
  });

  it('Feral Instinct and a Sentinel Shield give Advantage on Initiative; Danger Sense on DEX saves', async () => {
    const { initiativeMods, savingThrow } = await import('../proficiency');
    const barb = make({ ...newBuild(), ...origin, classes: [{ classId: 'barbarian', level: 7 }] });
    expect(initiativeMods(barb).advantage).toBe(true);
    expect(savingThrow(barb, 'dex').mode).toBe('advantage');
    expect(savingThrow({ ...barb, conditions: ['restrained'] }, 'dex').mode).toBe('normal');
    const shield = make({ ...newBuild(), ...origin, classes: [{ classId: 'fighter', level: 1 }] }, ['sentinel-shield']);
    expect(initiativeMods(shield).advantage).toBe(true);
  });

  it('Reliable Talent raises low d20s on proficient checks only', async () => {
    const { skillCheck } = await import('../proficiency');
    const r = make({ ...newBuild(), ...origin, classes: [{ classId: 'rogue', level: 7 }] });
    const prof = (Object.keys(r.skills) as (keyof typeof r.skills)[]).find((s) => (r.skills[s] ?? 0) > 0)!;
    expect(skillCheck(r, prof).minD20).toBe(10);
    expect(skillCheck(r, prof === 'arcana' ? 'medicine' : 'arcana').minD20).toBeUndefined();
  });

  it('Rage gives Advantage on STR checks; Great Weapon Master adds PB to heavy weapons', async () => {
    const { abilityCheck } = await import('../proficiency');
    const b: Build = { ...newBuild(), ...origin, base: { str: 15, dex: 14, con: 14, int: 8, wis: 10, cha: 10 }, classes: [{ classId: 'barbarian', level: 1 }] };
    const c = make(b, ['greataxe']);
    const raging = on(c, featureEffect(c, { id: 'r', name: 'Rage' }));
    expect(abilityCheck(raging, 'str').mode).toBe('advantage');
    expect(abilityCheck(c, 'str').mode).toBe('normal');
    const gwm = make({ ...b, classes: [{ classId: 'barbarian', level: 4 }], bonusFeats: ['great-weapon-master'] }, ['greataxe']);
    const plain = make({ ...b, classes: [{ classId: 'barbarian', level: 4 }] }, ['greataxe']);
    const dmg = (x: Character) => parseInt(x.attacks.find((a) => a.name === 'Greataxe')!.damage.split('+')[1]);
    expect(dmg(gwm) - dmg(plain)).toBe(2 + (abilityModifier(gwm.abilities.str) - abilityModifier(plain.abilities.str)));
  });

  it('Medium Armor Master lets 3 DEX count in medium armor', () => {
    const base: Build = { ...newBuild(), ...origin, base: { str: 14, dex: 16, con: 14, int: 8, wis: 10, cha: 10 }, classes: [{ classId: 'fighter', level: 4 }] };
    const without = make(base, ['breastplate']);
    const withFeat = make({ ...base, bonusFeats: ['medium-armor-master'] }, ['breastplate']);
    expect(without.armorClass).toBe(14 + 2);
    expect(withFeat.armorClass).toBe(14 + 3);
  });
});

describe('Aid', () => {
  const cleric: Build = { ...newBuild(), ...origin, base: { str: 10, dex: 10, con: 14, int: 10, wis: 15, cha: 10 }, classes: [{ classId: 'cleric', level: 5 }] };

  it('raises the Hit Point maximum and current HP by 5 per slot level above 1, through a rebuild and until a Long Rest', () => {
    const aid = { ...spell('Aid', 'aid'), level: 2 };
    const c = make(cleric, [], [aid]);
    const hurt = { ...c, hp: { ...c.hp, current: c.hp.max - 4 } };
    const aided = on(hurt, spellEffect(hurt, aid, 3));
    expect(aided.hp.max).toBe(c.hp.max + 10);
    expect(aided.hp.current).toBe(c.hp.max + 6);
    // Casting it again replaces the raise rather than stacking it.
    const again = startEffect(aided, spellEffect(aided, aid, 2)!);
    expect(again.hp.max).toBe(c.hp.max + 5);
    const ended = refreshCharacter(endEffect(aided, aided.effects![0].id), lib);
    expect(ended.hp.max).toBe(c.hp.max);
    expect(ended.hp.current).toBe(c.hp.max);
    const rested = longRest(aided, buildRuleSet(), { place: 'standard' });
    expect(rested.ok && refreshCharacter(rested.result.character, lib).hp.max).toBe(c.hp.max);
  });
});
