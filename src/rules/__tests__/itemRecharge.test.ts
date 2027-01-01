import { describe, expect, it } from 'vitest';

import { BUILT_IN_PACKS } from '../../content';
import { castFromItem, itemSpells, regainItemCharges } from '../attacks';
import { buildLibrary } from '../builder';
import { newCharacter } from '../factory';
import { itemActivations } from '../itemActivations';
import { itemFromDef } from '../items';
import type { Character } from '../types';

const lib = buildLibrary(BUILT_IN_PACKS);

/** A character carrying the item, worn and attuned so it works. */
function carrying(id: string, extra: Partial<Character['inventory'][number]> = {}) {
  const item = { ...itemFromDef(lib.items[id]), equipped: true, attuned: true, ...extra };
  return { c: { ...newCharacter({ name: 'T' }), inventory: [item] } as Character, item };
}

describe('item charges and daily spells', () => {
  it('Ring of Three Wishes: spent charges never come back', () => {
    const { item } = carrying('ring-of-three-wishes', { chargesUsed: 1 });
    for (const on of ['short', 'long', 'dawn'] as const) expect(regainItemCharges(lib, [item], on).inventory[0].chargesUsed).toBe(1);
  });

  it('charges that never return: Luck Blade, Nine Lives Stealer, Healer’s Kit', () => {
    for (const id of ['luck-blade', 'nine-lives-stealer', 'healers-kit', 'luck-blade-2014', 'helm-of-devil-command']) {
      expect(lib.items[id].charges?.recharge, id).toBe('never');
    }
  });

  it("Staff of the Magi: its free spells work with no charges left", () => {
    for (const id of ['staff-of-the-magi', 'staff-of-the-magi-2014']) {
      const { c, item } = carrying(id, { chargesUsed: 50 });
      const light = itemSpells(lib, item).find((s) => s.spellId === 'light')!;
      expect(light).toMatchObject({ cost: 0, left: 1, atWill: true });
      const once = castFromItem(c, lib, item.id, 'light', false)!;
      expect(castFromItem(once.character, lib, item.id, 'light', false)).toBeDefined();
    }
  });

  it('a once-a-day spell on an item with charges costs no charge and works once (Wave: Globe of Invulnerability)', () => {
    const { c, item } = carrying('wave');
    const first = castFromItem(c, lib, item.id, 'globe-of-invulnerability', false)!;
    expect(first.level).toBe(9);
    expect(first.character.inventory[0].chargesUsed ?? 0).toBe(0);
    expect(castFromItem(first.character, lib, item.id, 'globe-of-invulnerability', false)).toBeUndefined();
  });

  it('Driftglobe: Light at will, Daylight once per dawn', () => {
    const { c, item } = carrying('driftglobe');
    const light = castFromItem(c, lib, item.id, 'light', false)!;
    expect(castFromItem(light.character, lib, item.id, 'light', false)).toBeDefined();
    const day = castFromItem(c, lib, item.id, 'daylight', false)!;
    expect(castFromItem(day.character, lib, item.id, 'daylight', false)).toBeUndefined();
  });

  it('at-will item spells are never used up (Hat of Disguise)', () => {
    const { c, item } = carrying('hat-of-disguise');
    const once = castFromItem(c, lib, item.id, 'disguise-self', false)!;
    expect(castFromItem(once.character, lib, item.id, 'disguise-self', false)).toBeDefined();
  });
});

describe('once-a-day item properties get a tracked Use button', () => {
  it.each([
    'javelin-of-lightning',
    'keyholes-dagger-many',
    'clockwork-amulet',
    'amulet-of-the-devout-plus-1',
    'staff-of-thunder-and-lightning',
    'boots-of-speed',
    'pipes-of-pestilence',
    'fools-blade',
    'chronolometer',
    'staff-of-ruling',
  ])('%s', (id) => {
    expect(itemActivations(lib.items[id]).some((a) => a.once)).toBe(true);
  });

  it('brackets name the action: Misdirect (once per dawn, Reaction)', () => {
    const acts = itemActivations(lib.items['fools-blade']);
    expect(acts.map((a) => a.kind)).toEqual(['bonus', 'reaction']);
  });

  it('a trigger with no action is a free use: "Once per dawn, when you miss…"', () => {
    expect(itemActivations(lib.items['keyholes-dagger-many'])[0]).toMatchObject({ kind: 'free', once: true });
  });

  it("a later sentence's once-a-day does not leak into an earlier use (Crown of Horns' Cone of Undeath)", () => {
    expect(itemActivations(lib.items['crown-of-horns'])[0].once).toBeUndefined();
  });
});
