import { describe, expect, it } from 'vitest';

import { BUILT_IN_PACKS } from '../../content';
import { ammoFor, recoverAmmo, spendAmmo } from '../ammo';
import { buildLibrary } from '../builder';
import { newCharacter } from '../factory';
import { itemFromDef, WEAPON_ATTACK_PREFIX } from '../items';
import type { Character } from '../types';

const lib = buildLibrary(BUILT_IN_PACKS);

const archer = (): Character => {
  const c = newCharacter({ name: 'A' });
  const bow = { ...itemFromDef(lib.items.longbow), id: 'bow', equipped: true };
  const sword = { ...itemFromDef(lib.items.longsword), id: 'sword', equipped: true };
  const arrows = { ...itemFromDef(lib.items.arrows), id: 'arrows' };
  const bolts = { ...itemFromDef(lib.items.bolts), id: 'bolts' };
  return { ...c, inventory: [bow, sword, arrows, bolts] };
};

describe('ammunition (2024)', () => {
  it('a bundle from the catalogue goes in as single pieces', () => {
    const arrows = itemFromDef(lib.items.arrows);
    expect(arrows).toMatchObject({ name: 'Arrows', quantity: 20, weight: 0.05 });
  });

  it('a bow fires arrows, one per shot; melee weapons need none', () => {
    const c = archer();
    expect(ammoFor(c, lib, `${WEAPON_ATTACK_PREFIX}sword`).needs).toBe(false);
    expect(spendAmmo(c, lib, `${WEAPON_ATTACK_PREFIX}sword`)).toBeUndefined();
    expect(ammoFor(c, lib, `${WEAPON_ATTACK_PREFIX}bow`).ammo.map((i) => i.id)).toEqual(['arrows']);
    let next = c;
    for (let i = 0; i < 5; i++) next = spendAmmo(next, lib, `${WEAPON_ATTACK_PREFIX}bow`)!.character;
    const arrows = next.inventory.find((i) => i.id === 'arrows')!;
    expect(arrows.quantity).toBe(15);
    expect(arrows.ammoSpent).toBe(5);
    const back = recoverAmmo(next, 'arrows')!;
    expect(back.recovered).toBe(2);
    expect(back.character.inventory.find((i) => i.id === 'arrows')).toMatchObject({ quantity: 17, ammoSpent: undefined });
  });

  it('says so when none is left', () => {
    const c = { ...archer(), inventory: archer().inventory.filter((i) => i.id !== 'arrows') };
    expect(spendAmmo(c, lib, `${WEAPON_ATTACK_PREFIX}bow`)?.missing).toBe(true);
  });
});
