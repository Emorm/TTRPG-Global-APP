import { describe, expect, it } from 'vitest';

import { BUILT_IN_PACKS } from '../../content';
import { applyBuild, buildLibrary, newBuild, refreshCharacter, type Build } from '../builder';
import { featureEffect, startEffect } from '../effects';
import { newCharacter } from '../factory';
import { itemFromDef } from '../items';
import { itemUse, consumeItem } from '../itemUse';
import { buildRuleSet } from '../modules';
import type { Character, Item } from '../types';

const lib = buildLibrary(BUILT_IN_PACKS);
const rules = buildRuleSet();
const fighter: Build = {
  ...newBuild(),
  speciesId: 'human',
  size: 'medium',
  backgroundId: 'soldier',
  bgBonus: { con: 2, dex: 1 },
  base: { str: 12, dex: 14, con: 13, int: 10, wis: 10, cha: 8 },
  classes: [{ classId: 'fighter', level: 3 }],
};

function make(build: Build, items: Item[] = []): Character {
  const c = applyBuild({ ...newCharacter({ name: 'Test' }), inventory: items }, build, lib);
  return refreshCharacter(c, lib);
}
const item = (id: string, over: Partial<Item> = {}): Item => ({ ...itemFromDef(lib.items[id]), ...over });
const useFirst = (c: Character, id: string) => {
  const it = c.inventory.find((x) => x.itemId === id)!;
  return refreshCharacter(consumeItem(c, it, rules, () => 0.5)!.character, lib);
};

describe('items that change ability scores, with the real content', () => {
  it('Gauntlets of Ogre Power make STR 19 only when worn and attuned', () => {
    const c = make(fighter, [item('gauntlets-of-ogre-power', { equipped: true })]);
    expect(c.abilities.str).toBe(12);
    const attuned = refreshCharacter({ ...c, inventory: c.inventory.map((x) => ({ ...x, attuned: true })) }, lib);
    expect(attuned.abilities.str).toBe(19);
    const off = refreshCharacter({ ...attuned, inventory: attuned.inventory.map((x) => ({ ...x, equipped: false })) }, lib);
    expect(off.abilities.str).toBe(12);
  });

  it('a Potion of Giant Strength sets STR for an hour and is used up', () => {
    const c = make(fighter, [item('potion-of-giant-strength-hill', { quantity: 2 })]);
    const drunk = useFirst(c, 'potion-of-giant-strength-hill');
    expect(drunk.abilities.str).toBe(21);
    expect(drunk.inventory[0].quantity).toBe(1);
    expect(drunk.effects?.[0].duration).toBe('1 hour');
  });

  it('a Potion of Healing heals and disappears when the last one is drunk', () => {
    const c = make(fighter, [item('potion-of-healing')]);
    const hurt = { ...c, hp: { ...c.hp, current: 1 } };
    const after = useFirst(hurt, 'potion-of-healing');
    expect(after.hp.current).toBeGreaterThan(1);
    expect(after.inventory).toHaveLength(0);
  });

  it('a Manual of Gainful Exercise adds 2 STR for good, even after the build is changed', () => {
    const c = make(fighter, [item('manual-of-gainful-exercise')]);
    const studied = useFirst(c, 'manual-of-gainful-exercise');
    expect(studied.abilities.str).toBe(14);
    const rebuilt = refreshCharacter(applyBuild(studied, { ...fighter, classes: [{ classId: 'fighter', level: 4 }] }, lib), lib);
    expect(rebuilt.abilities.str).toBe(14);
  });

  it('every item with a use is in the content', () => {
    for (const id of ['potion-of-healing', 'potion-of-speed', 'tome-of-understanding', 'manual-of-bodily-health', 'potion-of-giant-strength-storm']) {
      expect(lib.items[id], id).toBeDefined();
      expect(itemUse(id), id).toBeDefined();
    }
  });
});

describe('Ocean Abyss Naga', () => {
  it('Gorging gives STR +2 and DEX −2 while it lasts', () => {
    const c = make({ ...fighter, speciesId: 'naga', bgBonus: { str: 2, con: 1 } });
    const gorging = c.features.find((f) => f.name === 'Gorging')!;
    const e = featureEffect(c, gorging)!;
    const big = refreshCharacter(startEffect(c, e), lib);
    expect(big.abilities.str).toBe(c.abilities.str + 2);
    expect(big.abilities.dex).toBe(c.abilities.dex - 2);
  });
});
