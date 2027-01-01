import { describe, expect, it } from 'vitest';

import { BUILT_IN_PACKS } from '../../content';
import { buildLibrary } from '../builder';
import { dawn, giveCustomItem, itemPowers, spendItemPower } from '../customItems';
import { dawnTick, restAfterDawnButton } from '../dawn';
import { newCharacter } from '../factory';
import { itemFromDef } from '../items';
import { longRest } from '../vitals';
import { buildRuleSet } from '../modules';
import type { Character } from '../types';

const lib = buildLibrary(BUILT_IN_PACKS);
const fixed = (x: number) => () => x;

/** A character with a used-up Wand of Magic Missiles and the Drowned Rosary with no beads. */
function luna(): Character {
  let c = giveCustomItem(newCharacter({ name: 'Luna' }), lib, 'the-drowned-rosary');
  c = { ...c, inventory: c.inventory.map((i) => ({ ...i, counters: { beads: 0 } })) };
  const wand = { ...itemFromDef(lib.items['wand-of-magic-missiles']), id: 'wand', chargesUsed: 7 };
  return { ...c, inventory: [...c.inventory, wand] };
}
const wandUsed = (c: Character) => c.inventory.find((i) => i.id === 'wand')!.chargesUsed ?? 0;
const beads = (c: Character) => c.inventory.find((i) => i.itemId === 'the-drowned-rosary')!.counters?.beads;

describe('one dawn for every item', () => {
  it('brings back catalogue dawn charges and the custom items\' counters together', () => {
    const d = dawnTick(luna(), lib, 'button', fixed(0.999));
    expect(wandUsed(d.character)).toBe(0);
    expect(beads(d.character)).toBe(4);
    expect(d.regained.map((x) => x.name)).toEqual(['Wand of Magic Missiles']);
    expect(d.lines.some((l) => l.kind === 'restore')).toBe(true);
    expect(d.character.lastDawn).toBe('button');
  });

  it('brings back once-a-day item spells and uses', () => {
    const c = { ...luna(), inventory: luna().inventory.map((i) => (i.id === 'wand' ? { ...i, spellsUsed: { 'use:0': 1 } } : i)) };
    expect(dawnTick(c, lib, 'rest').character.inventory.find((i) => i.id === 'wand')!.spellsUsed).toBeUndefined();
  });

  it('a Long Rest alone does not refill dawn items: the sheet runs the dawn with it, once', () => {
    const r = longRest(luna(), buildRuleSet(), { place: 'standard' });
    expect(r.ok).toBe(true);
    // Only after the Dawn button does a Long Rest ask whether another dawn came.
    expect(restAfterDawnButton(luna())).toBe(false);
    expect(restAfterDawnButton(dawnTick(luna(), lib, 'button').character)).toBe(true);
    expect(restAfterDawnButton(dawnTick(luna(), lib, 'rest').character)).toBe(false);
  });

  it('the custom dawn alone still works (the Crown\'s table rolls two more on its 6, once)', () => {
    let c = giveCustomItem(newCharacter({ name: 'Atilla', species: 'Naga' }), lib, 'crown-of-the-drowned-choir');
    c = { ...c, inventory: c.inventory.map((i) => ({ ...i, attuned: true, equipped: true, counters: { pearls: 1 } })) };
    // The save die shows 1 (a fail), then every table roll is a 6: the first adds two rolls, the next 6s have no effect.
    const rolls = [0, 0.999, 0.999, 0.999];
    let n = 0;
    const out = dawn(c, () => rolls[Math.min(n++, rolls.length - 1)]);
    const save = out.lines.find((l) => l.kind === 'save');
    expect(save && save.kind === 'save' && save.success).toBe(false);
    expect(save && save.kind === 'save' ? save.table.map((r) => r.roll) : []).toEqual([6]);
  });
});

describe('powers used once per Long Rest', () => {
  it('Ask the Devil: a Use button, then used until a Long Rest', () => {
    let c = giveCustomItem(newCharacter({ name: 'Mara', species: 'Tiefling', className: 'Warlock' }), lib, 'the-velvet-contract');
    c = { ...c, inventory: c.inventory.map((i) => ({ ...i, attuned: i.requiresAttunement })) };
    const power = itemPowers(c).find((p) => p.property === 'Ask the Devil')!;
    expect(power.used).toBe(false);
    const used = spendItemPower(c, power.itemId, power.property)!;
    expect(itemPowers(used).find((p) => p.property === 'Ask the Devil')!.used).toBe(true);
    expect(spendItemPower(used, power.itemId, power.property)).toBeUndefined();
    const rested = longRest(used, buildRuleSet(), { place: 'standard' });
    expect(rested.ok && itemPowers(rested.result.character).find((p) => p.property === 'Ask the Devil')!.used).toBe(false);
  });

  it('a power that casts a spell is not a power button (its spell has a Cast button)', () => {
    const c = giveCustomItem(newCharacter({ name: 'Yuki' }), lib, 'mirror-of-the-ninth-tail');
    expect(itemPowers(c).map((p) => p.property)).toEqual(['Echo of the Past']);
  });
});
