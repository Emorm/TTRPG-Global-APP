import { describe, expect, it } from 'vitest';

import { BUILT_IN_PACKS } from '../../content';
import { buildLibrary } from '../builder';
import { newCharacter } from '../factory';
import { carriedTool, craftCost, craftItem, craftItems, toolCheck, toolEntries, untrainedTools } from '../tools';
import { itemFromDef } from '../items';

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
    // Rune Knight's Fire Rune doubles it.
    const rune = { ...dex, features: [{ id: 'b:x/fire-rune', name: 'Fire Rune', source: 'Rune Knight', description: 'Double your Proficiency Bonus on checks using a tool proficiency. Invoke…' }] } as typeof dex;
    expect(toolCheck(rune, 'dex').modifier).toBe(3 + 6);
    expect(toolCheck(rune, 'dex', false).modifier).toBe(3);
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

describe('tool crafting lists and carrying (2024)', () => {
  const items = Object.values(lib.items).filter((d) => d.source === 'srd' || !d.source.endsWith('2014'));
  const c = newCharacter({ name: 'T' });
  const entry = (name: string) => toolEntries({ training: { ...c.training, tools: name } }, tools)[0];

  it("Smith's Tools make melee weapons and armor, with the exceptions", () => {
    const crafts = entry("Smith's Tools").crafts!;
    expect(crafts[0]).toMatch(/^any Melee weapon except Club, Greatclub, Quarterstaff and Whip$/);
    const melee = craftItems(crafts[0], items).map((d) => d.name);
    expect(melee).toContain('Longsword');
    expect(melee).not.toContain('Club');
    expect(melee).not.toContain('Whip');
    expect(melee).not.toContain('Longbow');
    const medium = craftItems('Medium armor except Hide', items).map((d) => d.name);
    expect(medium.length).toBeGreaterThan(2);
    expect(medium.some((n) => /hide/i.test(n))).toBe(false);
    expect(craftItems('Heavy armor', items).length).toBeGreaterThan(2);
    expect(craftItems('Ball Bearings', items)[0]?.id).toBe('ball-bearings');
    expect(craftItems('Firearm Bullets', items)[0]?.name).toBe('Bullets, Firearm (10)');
  });

  it("Woodcarver's Tools: ranged weapons minus the exceptions, and every Arcane Focus", () => {
    const crafts = entry("Woodcarver's Tools").crafts!;
    const ranged = crafts.find((x) => /^Ranged weapons/.test(x))!;
    const names = craftItems(ranged, items).map((d) => d.name);
    expect(names).toContain('Longbow');
    expect(names).not.toContain('Sling');
    expect(names).not.toContain('Musket');
    expect(craftItems('Arcane Focus', items).length).toBe(5);
  });

  it('a tool must be carried; carried untrained tools are listed without proficiency', () => {
    const lute = { ...itemFromDef(lib.items.lute), id: 'lute' };
    const kit = { ...itemFromDef(lib.items['thieves-tools']), id: 'tt' };
    const bard = { ...c, training: { ...c.training, tools: 'Musical Instrument (any), Herbalism Kit' }, inventory: [lute, kit] };
    expect(carriedTool(bard, 'Musical Instrument (any)', tools)?.id).toBe('lute');
    expect(carriedTool(bard, 'Herbalism Kit', tools)).toBeUndefined();
    expect(untrainedTools(bard, tools).map((e) => e.name)).toEqual(["Thieves' Tools"]);
    expect(untrainedTools(bard, tools)[0]).toMatchObject({ ability: 'dex', untrained: true });
    const dex = { ...bard, abilities: { ...bard.abilities, dex: 16 } };
    expect(toolCheck(dex, 'dex', false).modifier).toBe(3);
  });
});
