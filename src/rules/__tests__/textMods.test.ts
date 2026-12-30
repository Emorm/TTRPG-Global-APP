import { describe, expect, it } from 'vitest';

import { BUILT_IN_PACKS } from '../../content';
import { applyBuild, buildLibrary, newBuild, refreshCharacter, type Build } from '../builder';
import { newCharacter } from '../factory';
import { itemFromDef } from '../items';
import { deathSaveMods, savingThrow } from '../proficiency';
import { noteMods, textMods } from '../textMods';

const lib = buildLibrary(BUILT_IN_PACKS);
const base: Build = { ...newBuild(), size: 'medium', backgroundId: 'soldier', bgBonus: { str: 2, con: 1 }, classes: [{ classId: 'fighter', level: 3 }] };
const make = (b: Build) => refreshCharacter(applyBuild(newCharacter({ name: 'T' }), b, lib), lib);

describe('bonuses read from rules text', () => {
  it('reads conditional save Advantage, Death Save Advantage, Luck and Precise Hunter', () => {
    expect(textMods('You have Advantage on saving throws to avoid or end the Charmed and Frightened conditions.').map((m) => m.vs)).toEqual(['charmed', 'frightened']);
    expect(textMods('You have Advantage on saving throws against spells and Resistance to the damage of spells.')[0]).toMatchObject({ target: 'save', vs: 'spells' });
    expect(textMods('Defy Death: you have Advantage on Death Saving Throws, and a roll of 18–20 counts as a 20.')).toEqual([{ target: 'deathSave', value: 0, advantage: true }]);
    expect(textMods('When you roll a 1 on the d20 of a D20 Test, you can reroll the die and must use the new roll.').every((m) => m.rerollOnes)).toBe(true);
    // Allies' benefits are not yours.
    expect(textMods('Up to five creatures regain 1d10 HP and have Advantage on saves to avoid or end Frightened.')).toEqual([]);
  });

  it('reads Advantage on Initiative, but not "when you roll Initiative"', () => {
    expect(textMods('You have Advantage on Initiative rolls. The first creature you hit...')).toEqual([{ target: 'initiative', value: 0, advantage: true }]);
    expect(textMods('While holding it, you have Advantage on Wisdom (Perception) checks and Initiative rolls.')[0]).toMatchObject({ target: 'initiative', advantage: true });
    expect(textMods('When you roll Initiative and aren\u2019t Incapacitated, you can spend a Bardic Inspiration use.')).toEqual([]);
  });

  it('an elf is reminded of Fey Ancestry on saves, without Advantage on every save', () => {
    const elf = make({ ...base, speciesId: 'elf' });
    const wis = savingThrow(elf, 'wis');
    expect(wis.mode).toBe('normal');
    expect(wis.reminders?.map((r) => r.vs)).toContain('charmed');
  });

  it('a halfling rerolls 1s', () => {
    expect(savingThrow(make({ ...base, speciesId: 'halfling', size: 'small' }), 'dex').rerollOnes).toBe(true);
  });

  it('a Champion 18 (Survivor) has Advantage on Death Saving Throws', () => {
    const champ = make({ ...base, speciesId: 'human', classes: [{ classId: 'fighter', level: 18, subclassId: 'champion' }] });
    expect(deathSaveMods(champ).advantage).toBe(true);
  });

  it('a worn item text counts too (Advantage against Poisoned)', () => {
    const def = Object.values(lib.items).find((d) => /you have Advantage on saving throws to avoid or end the Poisoned/.test(d.text))!;
    expect(def).toBeDefined();
    const c = make({ ...base, speciesId: 'human' });
    const worn = refreshCharacter({ ...c, inventory: [{ ...itemFromDef(def), equipped: true, attuned: true }] }, lib);
    expect(savingThrow(worn, 'con').reminders?.map((r) => r.vs)).toContain('poisoned');
  });
});

describe('item notes that do something', () => {
  it('turns short item notes into bonuses', () => {
    expect(noteMods(['Advantage on Initiative rolls'])).toEqual([{ target: 'initiative', value: 0, advantage: true }]);
    expect(noteMods(['+2 damage with ranged weapons', '+1 damage with melee weapon attacks'])).toEqual([
      { target: 'damage', value: 2, weapon: 'ranged' },
      { target: 'damage', value: 1, weapon: 'melee' },
    ]);
    expect(noteMods(['Advantage on Dexterity (Stealth) checks'])).toEqual([{ target: 'check', value: 0, advantage: true, skill: 'stealth' }]);
    expect(noteMods(['+1 to Intelligence saving throws'])).toEqual([{ target: 'save', value: 1, ability: 'int' }]);
    expect(noteMods(['Advantage on INT, WIS and CHA saving throws'])).toEqual([{ target: 'save', value: 0, advantage: true, ability: ['int', 'wis', 'cha'] }]);
    expect(noteMods(['Advantage on saves against spells and magical effects'])).toEqual([{ target: 'save', value: 0, advantage: true, vs: 'magic' }]);
    expect(noteMods(['Spellcasting focus', 'Breathe water'])).toEqual([]);
  });

  it('an Ashen Band of Might adds +1 to melee damage on the sheet', () => {
    const c0 = make(base);
    const g = { ...itemFromDef(lib.items['ashen-band-of-might']), equipped: true, attuned: true };
    const c = refreshCharacter({ ...c0, inventory: [...c0.inventory, g] }, lib);
    expect(c.itemEffects?.mods?.some((m) => m.target === 'damage' && m.value === 1 && m.weapon === 'melee')).toBe(true);
  });
});
