import { describe, expect, it } from 'vitest';

import { BUILT_IN_PACKS } from '../../content';
import { castFromItem, itemSpells } from '../attacks';
import { buildLibrary } from '../builder';
import { newCharacter } from '../factory';
import { itemFromDef } from '../items';
import { highestSlotLevel, readScroll, scrollLevel, scrollNumbers } from '../scrolls';
import type { Character } from '../types';

const lib = buildLibrary(BUILT_IN_PACKS);

const wizard = (level: number, scroll: string, spell: string, quantity = 1): Character => {
  const c = newCharacter({ name: 'W' });
  return {
    ...c,
    level,
    className: 'Wizard',
    casterType: 'full',
    abilities: { ...c.abilities, int: 16 },
    classes: [{ classId: 'wizard', name: 'Wizard', level, hitDie: 6, caster: 'full', spellAbility: 'int' }],
    inventory: [{ ...itemFromDef(lib.items[scroll]), id: 'scroll', scrollSpellId: spell, quantity }],
  };
};

describe('Spell Scrolls', () => {
  it('knows the level and numbers of a scroll', () => {
    expect(scrollLevel({ itemId: 'spell-scroll-cantrip' })).toBe(0);
    expect(scrollLevel({ itemId: 'spell-scroll-3' })).toBe(3);
    expect(scrollLevel({ itemId: 'potion-of-healing' })).toBeUndefined();
    expect(scrollNumbers(3)).toEqual({ dc: 15, atk: 7 });
    expect(scrollNumbers(9)).toEqual({ dc: 19, atk: 11 });
  });

  it('casts the written spell and turns to dust, no equipping needed', () => {
    const c = wizard(5, 'spell-scroll-3', 'fireball', 2);
    expect(highestSlotLevel(c)).toBe(3);
    expect(itemSpells(lib, c.inventory[0])[0]).toMatchObject({ spellId: 'fireball', scroll: true, left: 1 });
    const once = castFromItem(c, lib, 'scroll', 'fireball')!;
    expect(once.check).toBeUndefined();
    expect(once.character.inventory[0].quantity).toBe(1);
    const twice = castFromItem(once.character, lib, 'scroll', 'fireball')!;
    expect(twice.character.inventory).toHaveLength(0);
  });

  it('a spell above your slots needs a DC 10 + level check; a failure wastes the scroll', () => {
    const c = wizard(3, 'spell-scroll-3', 'fireball');
    expect(readScroll(c, lib.spells.fireball)).toEqual({ readable: true, check: { dc: 13, bonus: 3, ability: 'int' } });
    const fail = castFromItem(c, lib, 'scroll', 'fireball', true, () => 0)!;
    expect(fail.check).toMatchObject({ roll: 1, total: 4, success: false });
    expect(fail.character.inventory).toHaveLength(0);
    expect(fail.events).toEqual([]);
    const pass = castFromItem(c, lib, 'scroll', 'fireball', true, () => 0.99)!;
    expect(pass.check?.success).toBe(true);
  });

  it('a spell not on your class list cannot be read', () => {
    const c = wizard(5, 'spell-scroll-1', 'cure-wounds');
    expect(readScroll(c, lib.spells['cure-wounds']).readable).toBe(false);
    expect(castFromItem(c, lib, 'scroll', 'cure-wounds')).toBeUndefined();
  });
});
