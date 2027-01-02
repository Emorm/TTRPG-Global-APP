/**
 * Disadvantage and minus dice in the modifiers (Reduce, Sunlight Sensitivity, Potion of Diminution),
 * Advantage and Disadvantage cancelling, Great Weapon Master (2024) on every Heavy hit, and Tree of
 * Life's bonuses for Druid spells only.
 */
import { describe, expect, it } from 'vitest';

import { BUILT_IN_PACKS } from '../../content';
import { applyBuild, buildLibrary, newBuild, refreshCharacter, type Build } from '../builder';
import { attackTest, damageRoll, parseAttackBonus, rollAttackDamage } from '../attacks';
import { rollD20, type Rng } from '../dice';
import { featureEffect, spellEffect, startEffect } from '../effects';
import { newCharacter } from '../factory';
import { featButtons, featLines } from '../feats';
import { itemFromDef } from '../items';
import { itemUse } from '../itemUse';
import { modParts, sumMods } from '../modifiers';
import { abilityCheck, passiveScore, savingThrow, skillCheck, withForcedMode } from '../proficiency';
import { spellAttackEdge, spellDcFor, spellAttackFor } from '../spellLines';
import { spellSaveDC } from '../abilities';
import type { Character, Feature, Spell } from '../types';

const lib = buildLibrary(BUILT_IN_PACKS);
const origin = { speciesId: 'human', size: 'medium' as const, backgroundId: 'soldier', bgBonus: { str: 2, con: 1 } };
const fighter: Build = { ...newBuild(), ...origin, base: { str: 15, dex: 14, con: 14, int: 8, wis: 10, cha: 10 }, classes: [{ classId: 'fighter', level: 4 }] };

function make(build: Build, items: string[] = []): Character {
  const base = newCharacter({ name: 'Test' });
  return applyBuild({ ...base, inventory: items.map((id) => ({ ...itemFromDef(lib.items[id]), equipped: true })) }, build, lib);
}
const on = (c: Character, e: ReturnType<typeof spellEffect>) => refreshCharacter(startEffect(c, e!), lib);
const spell = (name: string, spellId: string, classId?: string, level = 1): Spell => ({ id: `t-${spellId}`, name, spellId, level, prepared: true, notes: '', classId });
const reduce = (c: Character) => on(c, spellEffect(c, spell('Enlarge/Reduce', 'enlarge-reduce', undefined, 2), 2, ['reduce']));
const row = (c: Character, name: string) => c.attacks.find((a) => a.name === name)!;

describe('Disadvantage and minus dice in modifiers', () => {
  it('sumMods returns Disadvantage with its source and minus dice', () => {
    const c = reduce(make(fighter, ['longsword']));
    const str = sumMods(c, 'save', { ability: 'str' });
    expect(str.disadvantage).toBe(true);
    expect(str.disadvantageFrom).toEqual(['Enlarge/Reduce']);
    expect(sumMods(c, 'save', { ability: 'dex' }).disadvantage).toBeUndefined();
    const dmg = sumMods(c, 'damage', { ctx: { weapon: { ranged: false, thrown: false, name: 'Longsword', oneHanded: true } } });
    expect(dmg.dice).toEqual(['-1d4']);
    expect(modParts(dmg)).toBe('-1d4 (Enlarge/Reduce)');
  });

  it('Reduce: Disadvantage on STR checks, Athletics and STR saves; weapon damage loses 1d4', () => {
    const plain = make(fighter, ['longsword']);
    const c = reduce(plain);
    expect(abilityCheck(c, 'str').mode).toBe('disadvantage');
    expect(abilityCheck(c, 'str').disadvantageFrom).toEqual(['Enlarge/Reduce']);
    expect(skillCheck(c, 'athletics').mode).toBe('disadvantage');
    expect(savingThrow(c, 'str').mode).toBe('disadvantage');
    expect(savingThrow(c, 'dex').mode).toBe('normal');
    expect(abilityCheck(plain, 'str').mode).toBe('normal');
    const dmg = row(c, 'Longsword').damage;
    expect(dmg).toBe(`${row(plain, 'Longsword').damage.replace(' Slashing', '')} -1d4 Slashing`);
    expect(damageRoll(dmg)!.expression).toBe('1d8+3-1d4');
    // Crits double the damage dice, not the minus die; the total never drops below 1.
    expect(damageRoll(dmg, true)!.expression).toBe('2d8+3-1d4');
    const low: Rng = () => 0; // every die rolls 1
    const high: Rng = () => 0.999; // every die rolls its maximum
    expect(rollAttackDamage({ damage: '1d4 -1d4 Slashing' }, false, () => 0.999)!.total).toBe(1);
    expect(rollAttackDamage({ damage: dmg }, false, low)!.total).toBe(1 + 3 - 1);
    expect(rollAttackDamage({ damage: dmg }, false, high)!.total).toBe(8 + 3 - 4);
    // Great Weapon Fighting's floor leaves the minus die alone.
    expect(rollAttackDamage({ damage: dmg, rolls: { minDie: 3 } }, false, low)!.total).toBe(3 + 3 - 1);
  });

  it('a Disadvantage roll rolls 2d20 and keeps the lower; minus dice are subtracted', () => {
    const rolls = [0.9, 0.1, 0.5]; // d20 19, d20 3, d4 3
    let i = 0;
    const r = rollD20(5, 'disadvantage', () => rolls[i++], ['-1d4']);
    expect(r.expression).toBe('2d20kl1-1d4+5');
    expect(r.terms[0].rolls).toEqual([19, 3]);
    expect(r.total).toBe(3 - 3 + 5);
    expect(parseAttackBonus('+7 -1d4')).toEqual({ modifier: 7, dice: ['-1d4'] });
  });

  it('Advantage and Disadvantage cancel to a straight roll, and the roll says so', () => {
    const c = reduce(make(fighter, ['longsword']));
    const enlargedToo = on(c, { id: 'x', name: 'Large Form', mods: [{ target: 'check', value: 0, ability: 'str', advantage: true }] });
    const test = abilityCheck(enlargedToo, 'str');
    expect(test.mode).toBe('normal');
    expect(test.cancelled).toBe(true);
    expect(abilityCheck(c, 'str').cancelled).toBeUndefined();
    // Pressing Advantage on a roll with Disadvantage: straight, and cancelled.
    expect(withForcedMode(savingThrow(c, 'str'), 'advantage')).toMatchObject({ mode: 'normal', cancelled: true });
  });

  it('Sunlight Sensitivity is a switch: Disadvantage on attack rolls; sight-based Perception is a reminder', () => {
    const c = make(fighter, ['longsword']);
    const trait = { id: 'species:sunlight', name: 'Sunlight Sensitivity', origin: 'species' } as Feature;
    const sun = refreshCharacter(startEffect(c, featureEffect(c, trait)!), lib);
    const sword = row(sun, 'Longsword');
    expect(sword.disadvantage).toEqual(['Sunlight Sensitivity']);
    expect(attackTest(sun, sword)).toMatchObject({ mode: 'disadvantage', disadvantageFrom: ['Sunlight Sensitivity'] });
    // A row not made from a weapon (a spell attack typed in) has it too.
    expect(attackTest(sun, { bonus: '+5' })!.mode).toBe('disadvantage');
    // Only Perception that relies on sight: the app can't tell, so the roll carries a reminder.
    const perception = skillCheck(sun, 'perception');
    expect(perception.mode).toBe('normal');
    expect(perception.reminders).toEqual([expect.objectContaining({ vs: 'sight', disadvantage: true })]);
    expect(skillCheck(sun, 'insight').reminders ?? []).toEqual([]);
    expect(passiveScore(sun, 'perception')).toBe(passiveScore(c, 'perception'));
    expect(attackTest(c, row(c, 'Longsword'))!.mode).toBe('normal');
  });

  it('the Potion of Diminution gives the Reduce modifiers', () => {
    const mods = itemUse('potion-of-diminution')?.effect?.mods ?? [];
    expect(mods).toContainEqual({ target: 'damage', value: '-1d4', weapon: 'any' });
    expect(mods).toContainEqual({ target: 'save', value: 0, ability: 'str', disadvantage: true });
  });
});

describe('Great Weapon Master (2024)', () => {
  it('adds PB to every Heavy weapon hit (no once-per-turn cap) and has a Use for Hew', () => {
    const gwm = make({ ...fighter, bonusFeats: ['great-weapon-master'] }, ['greatsword']);
    const plain = make(fighter, ['greatsword']);
    const flat = (c: Character) => parseInt(row(c, 'Greatsword').damage.split('+')[1]);
    expect(flat(gwm) - flat(plain)).toBe(2 + (Math.floor((gwm.abilities.str - 10) / 2) - Math.floor((plain.abilities.str - 10) / 2)));
    const feat = gwm.features.find((f) => f.name === 'Great Weapon Master')!;
    expect(featLines(gwm, feat)[0]).toMatchObject({ key: 'gwm', params: { pb: 2 } });
    expect(String(featLines(gwm, feat)[0].params!.list)).toContain('Greatsword');
    expect(featButtons(gwm, feat)).toEqual([{ kind: 'announce' }]);
  });
});

describe('Tree of Life', () => {
  const multi: Build = { ...newBuild(), ...origin, base: { str: 8, dex: 14, con: 14, int: 15, wis: 15, cha: 10 }, classes: [{ classId: 'druid', level: 5 }, { classId: 'wizard', level: 3 }] };

  it('raises the DC and gives Advantage on attacks of Druid spells only', () => {
    const c = make(multi);
    const druidSpell = spell('Thorn Whip', 'thorn-whip', 'druid', 0);
    const wizardSpell = spell('Ray of Frost', 'ray-of-frost', 'wizard', 0);
    const tree = on(c, spellEffect(c, spell('Tree of Life', 'tree-of-life', 'druid', 8)));
    expect(spellDcFor(tree, druidSpell)).toBe(spellDcFor(c, druidSpell)! + 1);
    expect(spellDcFor(tree, wizardSpell)).toBe(spellDcFor(c, wizardSpell));
    expect(spellAttackFor(tree, wizardSpell)).toBe(spellAttackFor(c, wizardSpell));
    expect(spellAttackEdge(tree, druidSpell)).toEqual({ mode: 'advantage', from: ['Tree of Life'] });
    expect(spellAttackEdge(tree, wizardSpell)).toBeUndefined();
    // The sheet's own spell DC is the Druid's (the first casting class).
    expect(spellSaveDC(tree)).toBe(spellSaveDC(c)! + 1);
  });
});
