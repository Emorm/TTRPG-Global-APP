import { describe, expect, it } from 'vitest';

import { BUILT_IN_PACKS } from '../../content';
import { PREMADES } from '../../content/premades';
import { applyStartingEquipment, buildLibrary, premadeBuild, refreshCharacter } from '../builder';
import { hitExtras } from '../attacks';
import { artificerConstruct, artificerConstructs } from '../companions';
import { abilityModifier, pbOf } from '../abilities';
import { featureFoci } from '../components';
import { itemFromDef, summarizeItems } from '../items';
import { newCharacter } from '../factory';
import { spellNumbers } from '../spellMath';
import type { Character } from '../types';

// Legacy (Tasha's 2014 and UA) Artificer subclasses.
const lib = buildLibrary(BUILT_IN_PACKS);
const artificer = (subclassId: string, level: number): Character => {
  const p = { ...PREMADES.find((x) => x.id === 'artificer')!, subclassId };
  return refreshCharacter(applyStartingEquipment(newCharacter({ name: p.name, premade: p.id }), premadeBuild(p, lib, level), lib), lib);
};
const feature = (c: Character, id: string) => c.features.find((f) => f.id.endsWith(`/${id}`));

describe('Artificer 2014 subclasses', { timeout: 60_000 }, () => {
  it('Battle Smith 2014: the 2014 steel defender (AC 15, HP 2 + INT + 5 × level, Rend 1d8 + PB)', () => {
    const c = artificer('battle-smith-2014', 6);
    const int = abilityModifier(c.abilities.int);
    const pb = pbOf(c);
    expect(artificerConstructs(c)).toEqual(['defender']);
    const d = artificerConstruct(c, 'defender');
    expect(d.ac).toBe(15);
    expect(d.hp).toBe(2 + int + 30);
    expect(d.actions[0].damage).toBe(`1d8 + ${pb} Force`);
    expect(d.actions[1].text).toMatch(`2d8 + ${pb}`);
    expect(d.senses).toMatch(`Passive Perception ${10 + 2 * pb}`);
    const top = artificerConstruct(artificer('battle-smith-2014', 15), 'defender');
    expect(top.ac).toBe(17);
    expect(top.reactions?.[0].text).toMatch(/1d4 \+/);
    // The 2024 Battle Smith keeps its own block.
    expect(artificerConstruct(artificer('battle-smith', 6), 'defender').ac).toBe(12 + int);
  });

  it('Battle Smith 2014: Arcane Jolt only on magic weapon hits; command roll 1d8 + PB', () => {
    const c = artificer('battle-smith-2014', 9);
    const sword = lib.items['longsword'];
    const magic = { ...itemFromDef(lib.items['weapon-plus-1'], sword), equipped: true };
    const plain = { ...itemFromDef(sword), equipped: true };
    const jolt = (it: typeof magic) => {
      const ch = { ...c, inventory: [it] };
      return hitExtras(ch, summarizeItems(ch, lib).attacks[0]).some((x) => x.name === 'Arcane Jolt');
    };
    expect(jolt(magic)).toBe(true);
    expect(jolt(plain)).toBe(false);
    expect(feature(c, 'command-steel-defender')?.roll?.dice).toBe('1d8+{pb}');
    // Battle Ready: INT with magic weapons.
    const smart = { ...c, abilities: { ...c.abilities, str: 8, dex: 10, int: 18 }, inventory: [magic] };
    // +4 INT, +4 PB, +1 magic.
    expect(summarizeItems(smart, lib).attacks[0].bonus).toBe('+9');
  });

  it('Artillerist 2014: the 2014 cannon detonates as an action for 3d8; activation roll', () => {
    const c = artificer('artillerist-2014', 9);
    expect(artificerConstructs(c)).toEqual(['cannon']);
    const cannon = artificerConstruct(c, 'cannon');
    expect(cannon.hp).toBe(45);
    expect(cannon.bonusActions?.[0].damage).toBe('3d8 Fire');
    expect(cannon.actions[0].damage).toBe('3d8 Force');
    expect(cannon.reactions ?? []).toHaveLength(0);
    expect(feature(c, 'activate-cannon')?.roll?.dice).toBe('3d8');
    expect(feature(c, 'explosive-cannon')?.roll?.dice).toBe('3d8');
    expect(artificerConstruct(artificer('artillerist-2014', 3), 'cannon').actions).toHaveLength(0);
  });

  it('Armorer 2014 and UA: Thunder Gauntlets 1d8 with no +1, Arcane Armor is a focus', () => {
    const c0 = artificer('armorer-2014', 15);
    const c = { ...c0, abilities: { ...c0.abilities, str: 10, int: 18 } };
    const mail = { ...itemFromDef(lib.items['chain-mail']), equipped: true };
    const row = summarizeItems({ ...c, inventory: [mail] }, lib).attacks.find((a) => a.name === 'Thunder Gauntlets')!;
    // +4 INT, +5 PB.
    expect(row.bonus).toBe('+9');
    expect(row.damage).toBe('1d8+4 Thunder');
    expect(featureFoci(c.features).armor.length).toBeGreaterThan(0);
    expect(feature(c, 'defensive-field')?.uses?.max).toBe(5);
    const ua = artificer('armorer-ua2014', 9);
    expect(feature(ua, 'defensive-field')?.roll?.dice).toBe('9');
    expect(featureFoci(ua.features).armor.length).toBeGreaterThan(0);
  });

  it('Alchemist 2014: elixir healing, Savant on healing, free Lesser, Greater Restoration and Heal', () => {
    const c = artificer('alchemist-2014', 15);
    expect(feature(c, 'experimental-elixir')?.roll?.dice).toBe('2d4+{mod:int}');
    expect(feature(c, 'experimental-elixir')?.uses?.max).toBe(3);
    // The Temporary HP roll does not spend Lesser Restoration uses.
    expect(feature(c, 'restorative-reagents')?.roll).toBeUndefined();
    expect(feature(c, 'reagents-temp-hp')?.roll?.kind).toBe('temp');
    const sp = (id: string) => c.spells.find((s) => s.spellId === id)!;
    expect(sp('lesser-restoration').cast?.mode).toBe('free');
    expect(sp('greater-restoration').cast?.mode).toBe('free');
    expect(sp('heal').cast?.mode).toBe('free');
    const int = Math.max(1, abilityModifier(c.abilities.int));
    const hw = c.spells.find((s) => s.spellId === 'healing-word')!;
    expect(spellNumbers(c, hw)[0].parts.some((p) => p.label === 'Alchemical Savant' && p.value === int)).toBe(true);
  });
});
