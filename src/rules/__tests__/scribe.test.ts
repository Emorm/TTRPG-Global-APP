import { describe, expect, it } from 'vitest';

import { BUILT_IN_PACKS } from '../../content';
import { buildLibrary } from '../builder';
import { newCharacter } from '../factory';
import { itemFromDef } from '../items';
import { SCRIBE_COST, scribePlan, scribeScroll } from '../scribe';
import type { Character, Item, Spell } from '../types';

const lib = buildLibrary(BUILT_IN_PACKS);

const spell = (id: string, prepared = true): Spell => ({ id: `s-${id}`, spellId: id, name: lib.spells[id].name, level: lib.spells[id].level, prepared }) as Spell;
const item = (id: string, over: Partial<Item> = {}): Item => ({ ...itemFromDef(lib.items[id]), ...over });

const scribe = (over: Partial<Character> = {}): Character => {
  const c = newCharacter({ name: 'Scribe' });
  return { ...c, skills: { arcana: 1 }, currency: { cp: 0, sp: 0, ep: 0, gp: 500, pp: 0 }, inventory: [item('component-pouch')], ...over };
};

describe('Scribing a Spell Scroll', () => {
  it('follows the PHB cost table', () => {
    expect(SCRIBE_COST[0]).toEqual({ gp: 15, days: 1 });
    expect(SCRIBE_COST[3]).toEqual({ gp: 150, days: 5 });
    expect(SCRIBE_COST[9]).toEqual({ gp: 50000, days: 120 });
  });

  it('with Arcana: pays the gold and adds the scroll with the spell on it', () => {
    const c = scribe();
    const plan = scribePlan(c, spell('grease'), lib.spells.grease, lib.items);
    expect(plan).toMatchObject({ level: 1, gp: 25, days: 1, problems: [], by: 'arcana' });
    const done = scribeScroll(c, spell('grease'), lib.spells.grease, lib.items)!;
    expect(done.character.currency.gp).toBe(475);
    expect(done.scroll).toMatchObject({ itemId: 'spell-scroll-1', scrollSpellId: 'grease', name: 'Spell Scroll (Grease)', quantity: 1 });
    expect(done.character.inventory).toHaveLength(2);
  });

  it("without Arcana needs Calligrapher's Supplies proficiency and the supplies", () => {
    const none = scribe({ skills: {} });
    expect(scribePlan(none, spell('grease'), lib.spells.grease, lib.items).problems).toContain('noProficiency');
    const trained = scribe({ skills: {}, training: { ...none.training, tools: "Calligrapher's Supplies" } });
    expect(scribePlan(trained, spell('grease'), lib.spells.grease, lib.items).problems).toContain('noSupplies');
    const equipped = { ...trained, inventory: [...trained.inventory, { ...item('component-pouch'), id: 'cal', itemId: undefined, name: "Calligrapher's Supplies" }] };
    expect(scribePlan(equipped, spell('grease'), lib.spells.grease, lib.items)).toMatchObject({ problems: [], by: 'calligraphy' });
  });

  it('needs the spell prepared (cantrips are always fine) and the money', () => {
    expect(scribePlan(scribe(), spell('grease', false), lib.spells.grease, lib.items).problems).toEqual(['notPrepared']);
    const poor = scribe({ currency: { cp: 0, sp: 0, ep: 0, gp: 10, pp: 0 } });
    expect(scribePlan(poor, spell('grease'), lib.spells.grease, lib.items).problems).toEqual(['noMoney']);
    expect(scribeScroll(poor, spell('grease'), lib.spells.grease, lib.items)).toBeUndefined();
  });

  it('needs the costly material and uses it up when the spell does', () => {
    const rich = scribe({ currency: { cp: 0, sp: 0, ep: 0, gp: 1000, pp: 0 }, inventory: [] });
    expect(scribePlan(rich, spell('revivify'), lib.spells.revivify, lib.items).problems).toContain('noMaterial');
    const withDiamond = { ...rich, inventory: [{ ...item('component-pouch'), id: 'gem', itemId: undefined, name: 'Diamond (300 GP)' }] };
    const done = scribeScroll(withDiamond, spell('revivify'), lib.spells.revivify, lib.items)!;
    expect(done.plan).toMatchObject({ gp: 150, days: 5 });
    expect(done.character.inventory.map((i) => i.name)).toEqual(['Spell Scroll (Revivify)']);
    expect(done.character.currency.gp).toBe(850);
  });
});
