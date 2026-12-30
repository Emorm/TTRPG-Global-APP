import { describe, expect, it } from 'vitest';

import { BUILT_IN_PACKS } from '../../content';
import { castFromItem, itemSpells } from '../attacks';
import { buildLibrary } from '../builder';
import { newCharacter } from '../factory';
import { equipConflict, itemFromDef } from '../items';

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

describe('one armor and one Shield at a time', () => {
  const mail = { ...itemFromDef(lib.items['chain-mail']), id: 'mail', equipped: true };
  const plate = { ...itemFromDef(lib.items['plate-armor']), id: 'plate' };
  const shield = { ...itemFromDef(lib.items.shield), id: 'sh' };
  const c = { ...newCharacter({ name: 'A' }), inventory: [mail, plate, shield] };
  it('plate over chain mail asks to take the mail off', () => {
    expect(equipConflict(c, lib, 'plate')).toMatchObject({ kind: 'armor', other: { id: 'mail' } });
  });
  it('a Shield with armor is fine', () => expect(equipConflict(c, lib, 'sh')).toBeUndefined());
});

describe('+N weapons and armor', () => {
  it('a +1 weapon made from a longsword is called "+1 Longsword"', () => {
    const plus = Object.values(lib.items).find((d) => d.name === 'Weapon, +1')!;
    expect(itemFromDef(plus, lib.items.longsword).name).toBe('+1 Longsword');
  });
});
