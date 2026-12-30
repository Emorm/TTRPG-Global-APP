import { describe, expect, it } from 'vitest';

import { BUILT_IN_PACKS } from '../../content';
import { customItemName } from '../amalgam';
import { usableItems } from '../attacks';
import { buildLibrary } from '../builder';
import { newCharacter } from '../factory';
import { applyItems, combineItems, combineMismatches, summarizeItems, itemFromDef, magicItemsInUse, WEAPON_ATTACK_PREFIX } from '../items';

const lib = buildLibrary(BUILT_IN_PACKS);
const plus1 = Object.values(lib.items).find((d) => d.name === 'Weapon, +1')!;

describe('custom items combined on the sheet', () => {
  it('names them like the books do', () => {
    expect(customItemName(lib.items.maul, [plus1, lib.items['frost-brand']])).toBe('+1 Frost Brand Maul');
    expect(customItemName(lib.items.trident, [plus1, lib.items['trident-of-fish-command'], lib.items['javelin-of-lightning']])).toBe('+1 Trident of Fish Command and Lightning');
  });

  it('a +1 Frost Brand Maul attacks at +1, deals extra Cold and resists Fire', () => {
    const item = { ...combineItems(lib, 'maul', [plus1.id, 'frost-brand'])!, equipped: true, attuned: true };
    const c0 = newCharacter({ name: 'F' });
    const c = applyItems({ ...c0, level: 5, abilities: { ...c0.abilities, str: 16 }, training: { ...c0.training, weapons: ['simple', 'martial'] }, inventory: [item] }, lib);
    const row = c.attacks.find((a) => a.id === `${WEAPON_ATTACK_PREFIX}${item.id}`)!;
    expect(row.bonus).toBe('+7');
    expect(row.damage).toMatch(/^2d6\+4.*Bludgeoning/);
    expect(row.extra).toEqual([{ dice: '1d6', type: 'Cold' }]);
    expect(c.defenses.resistances).toContain('fire');
  });
});

describe('magic items on the Features tab', () => {
  it('lists magic items worn or attuned, not mundane gear or items in the pack', () => {
    const ring = { ...itemFromDef(lib.items['ring-of-protection']), attuned: true, equipped: true };
    const loose = itemFromDef(lib.items['frost-brand'], lib.items.longsword);
    const rope = { ...itemFromDef(lib.items.maul), equipped: true };
    const names = magicItemsInUse({ inventory: [ring, loose, rope] }, lib).map((r) => r.item.id);
    expect(names).toEqual([ring.id]);
  });
});

describe('items on the Actions tab', () => {
  it('lists potions and worn wands, not a wand in the pack or plain gear', () => {
    const potion = itemFromDef(lib.items['potion-of-healing']);
    const wand = { ...itemFromDef(lib.items['wand-of-magic-missiles']), equipped: true };
    const packed = itemFromDef(lib.items['wand-of-magic-missiles']);
    const maul = { ...itemFromDef(lib.items.maul), equipped: true };
    const c = { ...newCharacter({ name: 'U' }), inventory: [potion, wand, packed, maul] };
    expect(usableItems(lib, c).map((i) => i.id)).toEqual([potion.id, wand.id]);
  });
});

describe('item compatibility', () => {
  it('warns when a magic part is made for another base, not for a fitting one', () => {
    expect(combineMismatches(lib, 'longsword', ['frost-brand'])).toEqual([]);
    expect(combineMismatches(lib, 'maul', ['frost-brand'])).toEqual([lib.items['frost-brand'].name]);
  });

  it('a two-handed weapon with a Shield equipped is flagged', () => {
    const c0 = newCharacter({ name: 'S' });
    const c = { ...c0, inventory: [{ ...itemFromDef(lib.items.greatsword), equipped: true }, { ...itemFromDef(lib.items.shield), equipped: true }] };
    expect(summarizeItems(c, lib).warnings.some((w) => w.type === 'twoHandedShield')).toBe(true);
    const sword = { ...c0, inventory: [{ ...itemFromDef(lib.items.longsword), equipped: true }, { ...itemFromDef(lib.items.shield), equipped: true }] };
    expect(summarizeItems(sword, lib).warnings.some((w) => w.type === 'twoHandedShield')).toBe(false);
  });
});
