import { describe, expect, it } from 'vitest';

import { BUILT_IN_PACKS } from '../../content';
import { PREMADES } from '../../content/premades';
import { applyStartingEquipment, buildLibrary, premadeBuild, refreshCharacter } from '../builder';
import { hitExtras } from '../attacks';
import { artificerConstruct, artificerConstructs, suggestedCompanions } from '../companions';
import { abilityModifier } from '../abilities';
import { featureFoci, focusClasses } from '../components';
import { itemFromDef, summarizeItems } from '../items';
import { newCharacter } from '../factory';
import type { Character, Feature } from '../types';

const lib = buildLibrary(BUILT_IN_PACKS);
const artificer = (subclassId: string, level: number): Character => {
  const p = { ...PREMADES.find((x) => x.id === 'artificer')!, subclassId };
  return refreshCharacter(applyStartingEquipment(newCharacter({ name: p.name, premade: p.id }), premadeBuild(p, lib, level), lib), lib);
};
const spell = (c: Character, id: string) => c.spells.find((s) => s.spellId === id);
const feat = (text: string): Feature => ({ id: 'f', name: 'F', source: 'x', description: text }) as Feature;

describe('Artificer', { timeout: 60_000 }, () => {
  it("any Artisan's Tools or Thieves' Tools are an Artificer focus", () => {
    const smith = Object.values(lib.items).find((d) => /^Smith's Tools/.test(d.name))!;
    expect(focusClasses(itemFromDef(smith), smith)).toEqual(['artificer']);
    const thieves = Object.values(lib.items).find((d) => /^Thieves' Tools/.test(d.name))!;
    expect(focusClasses(itemFromDef(thieves), thieves)).toEqual(['artificer']);
  });

  it('feature foci: only features that make a weapon or armor a focus count', () => {
    expect(featureFoci([feat('You can store a spell in a Simple or Martial weapon or a Spellcasting Focus you touch.')]).weapon).toHaveLength(0);
    expect(featureFoci([feat('You can use a weapon as a Spellcasting Focus for your Artificer spells.')]).weapon).toHaveLength(1);
    expect(featureFoci([feat('The armor works as a Spellcasting Focus for your Artificer spells.')]).armor).toHaveLength(1);
  });

  it('Flash of Genius regains one use on a Short Rest only from level 14, all of them from 20', () => {
    const uses = (lvl: number) => artificer('alchemist', lvl).features.find((f) => f.id.endsWith('flash-of-genius'))!.uses!;
    expect(uses(13).shortRest).toBeUndefined();
    expect(uses(14).shortRest).toBe(1);
    expect(uses(20).recharge).toBe('short');
  });

  it('free casts from subclass features, also on spells that are always prepared', () => {
    const ff = spell(artificer('cartographer', 3), 'faerie-fire')!;
    expect(ff.cast?.mode).toBe('free');
    expect(ff.cast?.slots).toBe(true);
    expect(ff.alwaysPrepared).toBe(true);
    const rd = spell(artificer('reanimator', 17), 'raise-dead')!;
    expect(rd.cast?.mode).toBe('free');
    expect(rd.cast?.slots).toBe(true);
    const lr = spell(artificer('alchemist', 9), 'lesser-restoration')!;
    expect(lr.cast?.mode).toBe('free');
  });

  it('Battle Ready: INT for attack and damage rolls with a magic weapon, not with a mundane one', () => {
    const c0 = artificer('battle-smith', 5);
    const c = { ...c0, abilities: { ...c0.abilities, str: 8, dex: 10, int: 18 } };
    const plus = lib.items['weapon-plus-1'];
    const sword = lib.items['longsword'];
    const magic = { ...itemFromDef(plus, sword), equipped: true };
    const plain = { ...itemFromDef(sword), equipped: true };
    const atk = (it: typeof magic) => summarizeItems({ ...c, inventory: [it] }, lib).attacks[0];
    // +4 INT, +3 PB, +1 magic.
    expect(atk(magic).bonus).toBe('+8');
    // -1 STR, +3 PB.
    expect(atk(plain).bonus).toBe('+2');
  });

  it('Arcane Jolt: offered on hits with a magic weapon only', () => {
    const c = artificer('battle-smith', 9);
    const sword = lib.items['longsword'];
    const magic = { ...itemFromDef(lib.items['weapon-plus-1'], sword), equipped: true };
    const plain = { ...itemFromDef(sword), equipped: true };
    const jolt = (it: typeof magic) => {
      const ch = { ...c, inventory: [it] };
      return hitExtras(ch, summarizeItems(ch, lib).attacks[0]).some((x) => x.name === 'Arcane Jolt');
    };
    expect(jolt(magic)).toBe(true);
    expect(jolt(plain)).toBe(false);
  });

  it('constructs: stat blocks grow with the Artificer level and INT', () => {
    const smith = artificer('battle-smith', 6);
    const int = abilityModifier(smith.abilities.int);
    expect(artificerConstructs(smith)).toEqual(['defender']);
    expect(suggestedCompanions(smith)).toContain('construct');
    const d = artificerConstruct(smith, 'defender');
    expect(d.ac).toBe(12 + int);
    expect(d.hp).toBe(35);
    expect(d.actions[0].damage).toBe(`1d8 + ${2 + int} Force`);
    const gunner = artificer('artillerist', 9);
    const cannon = artificerConstruct(gunner, 'cannon');
    expect(cannon.hp).toBe(45);
    expect(cannon.bonusActions?.[0].damage).toBe('3d8 Fire');
    expect(cannon.reactions?.[0].name).toBe('Detonate');
    const doc = artificer('reanimator', 9);
    const z = artificerConstruct(doc, 'reanimated');
    expect(z.hp).toBe(50);
    expect(z.traits?.find((t) => t.name === 'Death Burst')?.text).toMatch(/4d4/);
    // The modifications picked in the builder change the block (Ferocity: d6 Dreadful Swipe).
    const ferocity = doc.features.some((f) => f.name.endsWith(': Ferocity'));
    expect(z.actions[0].damage).toMatch(ferocity ? /^1d6/ : /^1d4/);
  });

  it('Armorer: the armor model weapon is an attack while wearing armor, with INT and +1 from level 9', () => {
    const c0 = artificer('armorer', 9);
    const c = { ...c0, abilities: { ...c0.abilities, str: 10, int: 18 } };
    const model = c.features.find((f) => f.name.startsWith('Armor Model: '))!.name;
    expect(model).toBe('Armor Model: Dreadnaught');
    const mail = { ...itemFromDef(lib.items['chain-mail']), equipped: true };
    const row = summarizeItems({ ...c, inventory: [mail] }, lib).attacks.find((a) => a.name === 'Force Demolisher')!;
    // +4 INT, +1 Improved Arsenal, +4 PB.
    expect(row.bonus).toBe('+9');
    expect(row.damage).toBe('1d10+5 Force');
    expect(row.range).toBe('10 ft');
    expect(summarizeItems({ ...c, inventory: [] }, lib).attacks.some((a) => a.name === 'Force Demolisher')).toBe(false);
  });
});
