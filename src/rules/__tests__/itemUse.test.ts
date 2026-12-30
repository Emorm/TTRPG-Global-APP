import { describe, expect, it } from 'vitest';

import { BUILT_IN_PACKS } from '../../content';
import { applyBuild, buildLibrary, newBuild, refreshCharacter, type Build } from '../builder';
import { featureEffect, startEffect } from '../effects';
import { addGorgingMeal, currentSize, gorgingStage, removeGorgingMeal, setGorgingStage } from '../gorging';
import { carryingCapacity, loadState } from '../inventory';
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
  const naga = () => make({ ...fighter, speciesId: 'naga', bgBonus: { str: 2, con: 1 } });

  it('Gorging starts Hulking: STR +1, DEX −1, still Medium but carries as Large', () => {
    const c = naga();
    const gorging = c.features.find((f) => f.name === 'Gorging')!;
    const big = refreshCharacter(startEffect(c, featureEffect(c, gorging)!), lib);
    expect(gorgingStage(big)).toBe(1);
    expect(big.abilities.str).toBe(c.abilities.str + 1);
    expect(big.abilities.dex).toBe(c.abilities.dex - 1);
    expect(currentSize(big)).toBe('Medium');
    expect(carryingCapacity(big)).toBe(big.abilities.str * 30);
  });

  it('grows stage by stage to Huge, with Jaws growing too, and shrinks back', () => {
    const c = naga();
    const gorging = c.features.find((f) => f.name === 'Gorging')!;
    const at = (n: number) => refreshCharacter(setGorgingStage(c, gorging, n), lib);
    const jaws = (x: Character) => x.attacks.find((a) => a.name === 'Jaws');
    expect(jaws(at(0))).toBeUndefined();
    const large = at(2);
    expect(large.abilities.str).toBe(c.abilities.str + 2);
    expect(currentSize(large)).toBe('Large');
    expect(jaws(large)!.damage).toMatch(/^1d8/);
    const huge = at(4);
    expect(huge.abilities.str).toBe(c.abilities.str + 4);
    expect(huge.abilities.dex).toBe(c.abilities.dex - 4);
    expect(currentSize(huge)).toBe('Huge');
    expect(carryingCapacity(huge)).toBe(huge.abilities.str * 60);
    expect(jaws(huge)).toMatchObject({ range: '10 ft' });
    expect(jaws(huge)!.damage).toMatch(/^1d12.*Piercing$/);
    // Only one Gorging effect at a time; shrinking to 0 ends it.
    expect((huge.effects ?? []).filter((e) => e.stage).length).toBe(1);
    const back = refreshCharacter(setGorgingStage(huge, gorging, 0), lib);
    expect(gorgingStage(back)).toBe(0);
    expect(back.abilities.str).toBe(c.abilities.str);
  });

  it('reads a Gorging effect saved before stages as Large', () => {
    const c = naga();
    const old = { ...c, effects: [{ id: 'feature:x', name: 'Gorging', source: 'Gorging', scores: { str: 2, dex: -2 } }] };
    expect(gorgingStage(old)).toBe(2);
  });
});

describe('Naga meals', () => {
  it('logs each kind of creature once', () => {
    const c = make({ ...fighter, speciesId: 'naga', bgBonus: { str: 2, con: 1 } });
    let x = addGorgingMeal(c, 'Goblin');
    x = addGorgingMeal(x, ' goblin ');
    x = addGorgingMeal(x, 'Owlbear');
    expect(x.gorgingMeals).toEqual(['Goblin', 'Owlbear']);
    expect(removeGorgingMeal(x, 'Goblin').gorgingMeals).toEqual(['Owlbear']);
  });
});

describe('carrying capacity (2024)', () => {
  it('past capacity you can only drag (Speed 5 ft), past twice it not at all', () => {
    expect(loadState(150, 150)).toBe('ok');
    expect(loadState(151, 150)).toBe('drag');
    expect(loadState(300, 150)).toBe('drag');
    expect(loadState(301, 150)).toBe('tooHeavy');
  });
});
