import { describe, expect, it } from 'vitest';

import { BUILT_IN_PACKS } from '../../content';
import { buildLibrary } from '../builder';
import { bakeTreats, cancelCraft, craftPlan, payCoins, startCraft, toolUses, workOnCraft, CHEF_TREAT_ID } from '../crafting';
import { newCharacter } from '../factory';
import { wealthInGp } from '../inventory';
import { consumeItem, itemUse } from '../itemUse';
import { buildRuleSet } from '../modules';
import type { Character } from '../types';

const lib = buildLibrary(BUILT_IN_PACKS);
const rich = (gp: number): Character => ({ ...newCharacter({ name: 'Brok' }), currency: { cp: 0, sp: 0, ep: 0, gp, pp: 0 } });

describe('crafting', () => {
  it('plans mundane items by price and magic items by rarity', () => {
    expect(craftPlan({ cost: 15 })).toEqual({ gp: 7.5, days: 2 });
    expect(craftPlan({ cost: 15 }, 2)).toEqual({ gp: 7.5, days: 1 });
    expect(craftPlan({ cost: 50, rarity: 'common' })).toEqual({ gp: 50, days: 5 });
    expect(craftPlan({})).toBeUndefined();
  });
  it('pays with the smallest coins first and gives change', () => {
    expect(payCoins({ cp: 5, sp: 0, ep: 0, gp: 1, pp: 0 }, 0.5)).toEqual({ cp: 5, sp: 5, ep: 0, gp: 0, pp: 0 });
    expect(payCoins({ cp: 0, sp: 0, ep: 0, gp: 0, pp: 1 }, 7.5)).toEqual({ cp: 0, sp: 5, ep: 0, gp: 2, pp: 0 });
    expect(payCoins({ cp: 0, sp: 0, ep: 0, gp: 1, pp: 0 }, 2)).toBeUndefined();
  });
  it('starts a project, works on it day by day and hands over the item', () => {
    const longsword = lib.items.longsword;
    const started = startCraft(rich(10), longsword, "Smith's Tools");
    if (typeof started === 'string') throw new Error(started);
    expect(started.currency.gp).toBe(2);
    expect(started.crafting?.[0]).toMatchObject({ name: 'Longsword', daysNeeded: 2, daysDone: 0 });
    const day1 = workOnCraft(started, started.crafting![0].id, 1, longsword);
    expect(day1.done).toBeUndefined();
    const day2 = workOnCraft(day1.character, started.crafting![0].id, 1, longsword);
    expect(day2.done?.name).toBe('Longsword');
    expect(day2.character.crafting).toEqual([]);
    expect(day2.character.inventory.some((i) => i.itemId === 'longsword')).toBe(true);
    expect(startCraft(rich(1), longsword, "Smith's Tools")).toBe('noMoney');
  });
  it('gives the materials back when a project is given up', () => {
    const started = startCraft(rich(10), lib.items.longsword, "Smith's Tools") as Character;
    expect(wealthInGp(cancelCraft(started, started.crafting![0].id))).toBe(10);
  });
  it("reads a tool's uses and DCs", () => {
    expect(toolUses("Ability: Dexterity. Use: pick a lock (DC 15) or disarm a trap (DC 15).")).toEqual([
      { text: 'pick a lock', dc: 15 },
      { text: 'disarm a trap', dc: 15 },
    ]);
    expect(toolUses(lib.items['cooks-utensils'].text).map((u) => u.dc)).toEqual([10, 15]);
    expect(toolUses('Ability: Wisdom. Use: draw a map of a small area (DC 15). Craft: Map.')).toEqual([{ text: 'draw a map of a small area', dc: 15 }]);
  });
  it("bakes Chef's treats that give Temporary Hit Points equal to the Proficiency Bonus", () => {
    const c = bakeTreats({ ...rich(0), level: 5 }, "Chef's treat");
    const treat = c.inventory.find((i) => i.itemId === CHEF_TREAT_ID)!;
    expect(treat.quantity).toBe(3);
    expect(itemUse(CHEF_TREAT_ID)).toBeDefined();
    const ate = consumeItem(c, treat, buildRuleSet())!;
    expect(ate.temp).toBe(3);
    expect(ate.character.hp.temp).toBe(3);
  });
});
