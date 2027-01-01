import { describe, expect, it } from 'vitest';

import { BUILT_IN_PACKS } from '../../content';
import { newCharacter, type Character, type Item, type Spell } from '..';
import { buildLibrary, spellFields } from '../builder';
import { componentCheck, spendComponents } from '../components';
import { itemFromDef } from '../items';
import { measurable, setWorth, splitWorth, totalWorth } from '../measured';

const lib = buildLibrary(BUILT_IN_PACKS);
const item = (id: string, extra: Partial<Item> = {}): Item => ({ ...itemFromDef(lib.items[id]!), ...extra });
const spellOf = (id: string): Spell => ({ id, ...spellFields(lib.spells[id]!), spellId: id, classId: 'wizard', prepared: true }) as Spell;
const check = (c: Character, id: string) => componentCheck(c, spellOf(id), lib.spells[id], lib.items);
const holding = (items: Item[]): Character => ({ ...newCharacter({ name: 'Mira' }), inventory: items, focusItemId: undefined });

describe('goods measured by value', () => {
  it('dusts, powders, incense and inks can be held as an amount; whole things cannot', () => {
    expect(measurable(item('component-diamond-dust-100-gp'), lib.items['component-diamond-dust-100-gp'])).toBe(true);
    expect(measurable(item('component-incense-250-gp'), lib.items['component-incense-250-gp'])).toBe(true);
    expect(measurable(item('component-rare-ink-50-gp'), lib.items['component-rare-ink-50-gp'])).toBe(true);
    expect(measurable(item('component-diamond-300-gp'), lib.items['component-diamond-300-gp'])).toBe(false);
    expect(measurable(item('component-hourglass-filled-with-diamond-dust-5-000-gp'), lib.items['component-hourglass-filled-with-diamond-dust-5-000-gp'])).toBe(false);
    // Free materials have no value to measure.
    expect(measurable(item('component-sand'), lib.items['component-sand'])).toBe(false);
  });

  it('three 100 GP units become one pile worth 2,300 GP; a part splits off', () => {
    const def = lib.items['component-diamond-dust-100-gp'];
    let c = holding([item('component-diamond-dust-100-gp', { id: 'd', quantity: 3 })]);
    expect(totalWorth(c.inventory[0], def)).toBe(300);
    c = setWorth(c, 'd', 2300, def)!;
    expect(c.inventory[0]).toMatchObject({ name: 'Diamond dust', quantity: 1, gpAmount: 2300 });
    const split = splitWorth(c, 'd', 500, def)!;
    expect(split.character.inventory.map((i) => i.gpAmount)).toEqual([1800, 500]);
    expect(splitWorth(c, 'd', 2300, def)).toBeUndefined();
    expect(splitWorth(c, 'd', 0, def)).toBeUndefined();
    expect(setWorth(holding([item('component-diamond-300-gp', { id: 'x' })]), 'x', 900)).toBeUndefined();
  });

  it('a spell takes just what it needs from the pile', () => {
    const c = setWorth(holding([item('component-diamond-dust-100-gp', { id: 'd' })]), 'd', 2300, lib.items['component-diamond-dust-100-gp'])!;
    const r = check(c, 'stoneskin');
    expect(r.material?.missing).toBe(false);
    expect(r.material?.use).toEqual([{ itemId: 'd', name: 'Diamond dust', count: 1, gp: 100 }]);
    const after = spendComponents(c, r);
    expect(after.inventory[0].gpAmount).toBe(2200);
  });

  it('a pile worth less than the spell needs is not enough, and dust is never a whole diamond', () => {
    const small = setWorth(holding([item('component-diamond-dust-100-gp', { id: 'd' })]), 'd', 60, lib.items['component-diamond-dust-100-gp'])!;
    expect(check(small, 'stoneskin').material?.missing).toBe(true);
    const big = setWorth(holding([item('component-diamond-dust-100-gp', { id: 'd' })]), 'd', 5000, lib.items['component-diamond-dust-100-gp'])!;
    expect(check(big, 'revivify').material?.missing).toBe(true);
  });

  it('a pile used up to the last GP is gone', () => {
    const c = setWorth(holding([item('component-diamond-dust-100-gp', { id: 'd' })]), 'd', 100, lib.items['component-diamond-dust-100-gp'])!;
    expect(spendComponents(c, check(c, 'stoneskin')).inventory).toEqual([]);
  });
});
