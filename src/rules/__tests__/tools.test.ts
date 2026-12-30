import { describe, expect, it } from 'vitest';

import { BUILT_IN_PACKS } from '../../content';
import { buildLibrary } from '../builder';
import { newCharacter } from '../factory';
import { craftCost, craftItem, toolCheck, toolEntries } from '../tools';

const lib = buildLibrary(BUILT_IN_PACKS);
const tools = Object.values(lib.items).filter((d) => d.category === 'tool');

describe('tool checks (2024)', () => {
  it('finds the ability each trained tool uses', () => {
    const c = newCharacter({ name: 'T' });
    const entries = toolEntries({ training: { ...c.training, tools: "Thieves’ Tools, Lute, Gaming Set (dice), Mystery Kit" } }, tools);
    expect(entries).toEqual([
      { name: 'Thieves’ Tools', ability: 'dex' },
      { name: 'Lute', ability: 'cha' },
      { name: 'Gaming Set (dice)', ability: 'wis' },
      { name: 'Mystery Kit', ability: undefined },
    ]);
  });

  it('adds the Proficiency Bonus to the ability check', () => {
    const c = { ...newCharacter({ name: 'T' }), level: 5 };
    const dex = { ...c, abilities: { ...c.abilities, dex: 16 } };
    expect(toolCheck(dex, 'dex').modifier).toBe(3 + 3);
  });
});

describe('crafting (2024)', () => {
  it('half the price in materials, a day per 10 GP', () => {
    expect(craftCost(25)).toEqual({ gp: 12.5, days: 3 });
    expect(craftCost(1)).toEqual({ gp: 0.5, days: 1 });
    expect(craftCost(50, 2)).toEqual({ gp: 25, days: 3 });
  });

  it('finds what a Craft list means and lists it on the tool', () => {
    const items = Object.values(lib.items);
    expect(craftItem('Arrows', items)?.id).toBe('arrows');
    expect(craftItem('Bullseye Lantern', items)?.name).toBe('Lantern, Bullseye');
    expect(craftItem('Hooded Lantern', items)?.name).toBe('Lantern, Hooded');
    const c = newCharacter({ name: 'T' });
    const [alch] = toolEntries({ training: { ...c.training, tools: "Alchemist's Supplies" } }, tools);
    expect(alch.crafts).toContain('Acid');
  });
});
