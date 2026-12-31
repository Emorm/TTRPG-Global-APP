import { describe, expect, it } from 'vitest';

import { BUILT_IN_PACKS } from '../../content';
import { newCharacter, type Item } from '..';
import { buildLibrary } from '../builder';
import { addOrStack, mergeStacks } from '../inventory';
import { itemMatches, itemTags } from '../inventoryFilter';
import { itemFromDef } from '../items';

const lib = buildLibrary(BUILT_IN_PACKS);
const item = (id: string, extra: Partial<Item> = {}): Item => ({ ...itemFromDef(lib.items[id]!), ...extra });

describe('inventory tags and filters', () => {
  it('tags items by kind, several at once', () => {
    expect(itemTags(item('longsword'), lib.items['longsword'])).toEqual(['weapons']);
    expect(itemTags(item('component-diamond-300-gp'), lib.items['component-diamond-300-gp'])).toContain('components');
    expect(itemTags(item('arcane-focus-orb'), lib.items['arcane-focus-orb'])).toContain('focus');
    const sickle = item('moon-sickle-plus-1', { attuned: true, requiresAttunement: true });
    expect(itemTags(sickle, lib.items['moon-sickle-plus-1'])).toEqual(expect.arrayContaining(['weapons', 'magic', 'focus']));
    expect(itemTags(item('rope'), lib.items['rope'])).toEqual(['other']);
  });

  it('filters by tag, equipped, in hand and search text', () => {
    const sword = item('longsword', { equipped: true, inHand: true });
    expect(itemMatches(sword, lib.items['longsword'], 'inHand')).toBe(true);
    expect(itemMatches(sword, lib.items['longsword'], 'components')).toBe(false);
    expect(itemMatches(item('component-diamond-300-gp'), lib.items['component-diamond-300-gp'], undefined, 'revivify')).toBe(true);
    expect(itemMatches(item('shield', { equipped: true }), lib.items['shield'], 'inHand')).toBe(true);
  });
});

describe('stacking', () => {
  it('the same catalogue item again raises the count; duplicates merge', () => {
    const c = { ...newCharacter({ name: 'S' }), inventory: [item('component-diamond-dust-25-gp', { id: 'a', quantity: 2 })] };
    const more = addOrStack(c, item('component-diamond-dust-25-gp', { id: 'b', quantity: 3 }));
    expect(more.inventory).toHaveLength(1);
    expect(more.inventory[0].quantity).toBe(5);
    const two = { ...c, inventory: [...c.inventory, item('component-diamond-dust-25-gp', { id: 'c' })] };
    expect(mergeStacks(two).inventory).toHaveLength(1);
    // Magic items with attunement don't stack.
    const ring = (id: string) => item('moon-sickle-plus-1', { id, requiresAttunement: true });
    expect(addOrStack({ ...c, inventory: [ring('r1')] }, ring('r2')).inventory).toHaveLength(2);
  });
});
