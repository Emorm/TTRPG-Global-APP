import { describe, expect, it } from 'vitest';

import { BUILT_IN_PACKS } from '../../content';
import { castFromItem, itemSpells } from '../attacks';
import { buildLibrary } from '../builder';
import { newCharacter } from '../factory';
import { itemFromDef } from '../items';

const lib = buildLibrary(BUILT_IN_PACKS);

describe('wands that spend extra charges', () => {
  const wand = { ...itemFromDef(lib.items['wand-of-fireballs']), id: 'w', equipped: true, attuned: true };
  const c = { ...newCharacter({ name: 'W' }), inventory: [wand] };
  it('lists the spell with 1–3 charges', () => {
    expect(itemSpells(lib, wand)[0]).toMatchObject({ cost: 1, maxCost: 3, level: 3, charges: 7 });
  });
  it('3 charges cast Fireball at level 5', () => {
    const res = castFromItem(c, lib, 'w', 'fireball', false, Math.random, 3)!;
    expect(res.level).toBe(5);
    expect(res.character.inventory[0].chargesUsed).toBe(3);
  });
  it('never more than the most it allows', () => {
    expect(castFromItem(c, lib, 'w', 'fireball', false, Math.random, 6)!.character.inventory[0].chargesUsed).toBe(3);
  });
});
