import { describe, expect, it } from 'vitest';

import { BUILT_IN_PACKS } from '../../content';
import { buildLibrary } from '../builder';
import { workOnCraft } from '../crafting';
import { newCharacter } from '../factory';
import { magicCraftPlan, magicCraftTools, startMagicCraft } from '../magicCrafting';
import type { Character } from '../types';

const lib = buildLibrary(BUILT_IN_PACKS);
const rich = (arcana: 0 | 1 = 1): Character => {
  const c = newCharacter({ name: 'A' });
  return { ...c, skills: { ...c.skills, arcana }, currency: { ...c.currency, gp: 5000 } };
};

describe('magic item crafting', () => {
  it('picks the tool by kind of item and base', () => {
    expect(magicCraftTools(lib.items['potion-of-healing'])).toEqual(["Alchemist's Supplies", 'Herbalism Kit']);
    expect(magicCraftTools(lib.items['enspelled-weapon-rare'], lib.items.longbow)).toEqual(["Woodcarver's Tools"]);
    expect(magicCraftTools(lib.items['enspelled-weapon-rare'], lib.items.longsword)).toEqual(["Smith's Tools"]);
    expect(magicCraftTools(lib.items['enspelled-staff-rare'])).toEqual(["Woodcarver's Tools"]);
    expect(magicCraftTools(lib.items.longsword)).toEqual([]);
  });
  it('costs by rarity, half for potions', () => {
    expect(magicCraftPlan(lib.items['enspelled-staff-rare'])).toEqual({ gp: 2000, days: 50 });
    expect(magicCraftPlan(lib.items['potion-of-healing'])).toEqual({ gp: 25, days: 3 });
    expect(magicCraftPlan(lib.items['enspelled-staff-rare'], 2)).toEqual({ gp: 2000, days: 25 });
  });
  it('needs Arcana, the base item and the right tool, then makes the item from the base', () => {
    const def = lib.items['enspelled-weapon-rare'];
    expect(startMagicCraft(rich(0), def, "Smith's Tools", { base: lib.items.longsword })).toBe('noArcana');
    expect(startMagicCraft(rich(), def, "Smith's Tools")).toBe('noBase');
    expect(startMagicCraft(rich(), def, "Woodcarver's Tools", { base: lib.items.longsword })).toBe('noTool');
    const started = startMagicCraft(rich(), def, "Smith's Tools", { base: lib.items.longsword }) as Character;
    expect(started.currency.gp).toBe(3000);
    const p = started.crafting![0];
    expect(p).toMatchObject({ baseItemId: 'longsword', daysNeeded: 50 });
    const done = workOnCraft(started, p.id, 50, def, lib.items.longsword);
    expect(done.done?.baseItemId).toBe('longsword');
    expect(done.done?.itemId).toBe('enspelled-weapon-rare');
  });
});
