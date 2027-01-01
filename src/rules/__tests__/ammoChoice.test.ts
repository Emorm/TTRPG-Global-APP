import { describe, expect, it } from 'vitest';

import { BUILT_IN_PACKS } from '../../content';
import type { ItemDef } from '../../content/types';
import { ammoChoices, chooseAmmo, CONJURED, makeAmmo, selectedAmmo, spendAmmo, withAmmo } from '../ammo';
import { buildLibrary } from '../builder';
import { newCharacter } from '../factory';
import { itemFromDef, weaponExtras, WEAPON_ATTACK_PREFIX } from '../items';
import type { Character } from '../types';

const lib = buildLibrary(BUILT_IN_PACKS);
// A homebrew quiver that grows fire arrows each dawn, and the arrows it grows.
const fireArrow: ItemDef = { id: 'fire-arrow', name: 'Fire Arrow', source: 'srd', category: 'ammunition', rarity: 'uncommon', effects: { notes: ['Extra 1d6 Fire on a hit'] }, text: 'An arrow that bursts into flame.' };
const quiver: ItemDef = { id: 'ember-quiver', name: 'Ember Quiver', source: 'srd', category: 'wondrous', rarity: 'uncommon', effects: { makesAmmo: { ammoId: 'fire-arrow', name: 'Fire Arrow', count: 3, vanish: true } }, text: 'Grows three fire arrows at dawn; yesterday’s burn away.' };
const items: Record<string, ItemDef> = { ...lib.items, 'fire-arrow': fireArrow, 'ember-quiver': quiver };
const ilib = { items };

const bowman = (bowId: string): Character => {
  const c = newCharacter({ name: 'A' });
  const bow = { ...itemFromDef(items[bowId], bowId === 'energy-bow' ? items.longbow : undefined), id: 'bow', equipped: true, attuned: true };
  const arrows = { ...itemFromDef(items.arrows), id: 'arrows' };
  const magic = { ...itemFromDef(items['ammunition-plus-1'], items.arrows), id: 'magic', quantity: 5 };
  return { ...c, inventory: [bow, arrows, magic, { ...itemFromDef(quiver), id: 'quiver' }] };
};
const BOW = `${WEAPON_ATTACK_PREFIX}bow`;

describe('choosing ammunition', () => {
  it('offers every fitting stack, magic first, and keeps the pick', () => {
    const c = bowman('longbow');
    const a = ammoChoices(c, ilib, BOW);
    expect(a.conjures).toBe(false);
    expect(a.ammo.map((i) => i.id).sort()).toEqual(['arrows', 'magic']);
    expect(a.selected).toBe('magic');
    const plain = chooseAmmo(c, 'bow', 'arrows');
    expect(selectedAmmo(plain, ilib, BOW)?.id).toBe('arrows');
    const shot = spendAmmo(plain, ilib, BOW)!;
    expect(shot.item?.id).toBe('arrows');
  });
  it('the Energy Bow fires its own arrows by default, and real ones when picked', () => {
    const c = bowman('energy-bow');
    const a = ammoChoices(c, ilib, BOW);
    expect(a.conjures).toBe(true);
    expect(a.selected).toBe(CONJURED);
    expect(spendAmmo(c, ilib, BOW)).toMatchObject({ conjured: true, character: c });
    expect(spendAmmo(chooseAmmo(c, 'bow', 'arrows'), ilib, BOW)?.item?.quantity).toBe(19);
  });
  it('a quiver makes ammunition at dawn, and magic ammunition adds its damage', () => {
    const c = bowman('longbow');
    const day1 = makeAmmo(ilib, c.inventory, 'dawn');
    expect(day1.made).toEqual([{ name: 'Fire Arrow', amount: 3 }]);
    const fire = day1.inventory.find((i) => i.madeBy === 'quiver')!;
    expect(fire.quantity).toBe(3);
    // Unused ones burn away when the new batch comes.
    const day2 = makeAmmo(ilib, day1.inventory.map((i) => (i.id === fire.id ? { ...i, quantity: 1 } : i)), 'dawn');
    expect(day2.inventory.find((i) => i.madeBy === 'quiver')?.quantity).toBe(3);
    expect(makeAmmo(ilib, c.inventory, 'short').made).toEqual([]);
    expect(makeAmmo(ilib, c.inventory, 'long').made).toEqual([]);
    const withFire = withAmmo({ id: BOW, name: 'Longbow', bonus: '+5', damage: '1d8+3 Piercing', range: '150/600', notes: '' }, fireArrow, weaponExtras);
    expect(withFire.extra).toEqual([{ dice: '1d6', type: 'Fire' }]);
    const plusOne = withAmmo({ id: BOW, name: 'Longbow', bonus: '+5', damage: '1d8+3 Piercing', range: '150/600', notes: '' }, items['ammunition-plus-1'], weaponExtras);
    expect(plusOne).toMatchObject({ bonus: '+6', damage: '1d8+4 Piercing' });
  });
});
