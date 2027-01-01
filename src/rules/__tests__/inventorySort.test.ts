import { describe, expect, it } from 'vitest';

import type { ItemDef } from '../../content/types';
import { sortItemDefs, sortItems } from '../inventoryFilter';
import type { Item } from '../types';

const item = (name: string, weight: number, quantity = 1, itemId?: string): Item => ({ id: name, name, weight, quantity, equipped: false, requiresAttunement: false, attuned: false, notes: '', itemId });
const defs: Record<string, Partial<ItemDef>> = { rope: { cost: 1 }, wand: { cost: 500, rarity: 'uncommon' }, ring: { cost: 2000, rarity: 'rare' } };
const defOf = (i: Item) => (i.itemId ? (defs[i.itemId] as ItemDef) : undefined);

describe('sortItems', () => {
  const inv = [item('Rope', 5, 1, 'rope'), item('Wand', 1, 1, 'wand'), item('Arrows', 0.05, 40), item('Ring', 0, 1, 'ring')];
  const names = (sort: Parameters<typeof sortItems>[2]) => sortItems(inv, defOf, sort).map((i) => i.name);
  it('keeps the added order by default and sorts by name, weight (whole stack), value and rarity', () => {
    expect(names('added')).toEqual(['Rope', 'Wand', 'Arrows', 'Ring']);
    expect(names('name')).toEqual(['Arrows', 'Ring', 'Rope', 'Wand']);
    expect(names('weight')).toEqual(['Rope', 'Arrows', 'Wand', 'Ring']);
    expect(names('value')).toEqual(['Ring', 'Wand', 'Rope', 'Arrows']);
    expect(names('rarity')).toEqual(['Ring', 'Wand', 'Rope', 'Arrows']);
  });
});

describe('sortItemDefs', () => {
  const defs: Record<string, { name: string; rarity?: 'common' | 'rare' | 'legendary'; cost?: number; weight?: number }> = {
    a: { name: 'Amulet', rarity: 'rare', cost: 500, weight: 1 },
    b: { name: 'Bedroll', cost: 1, weight: 7 },
    c: { name: 'Crown', rarity: 'legendary', weight: 3 },
  };
  const ids = ['b', 'c', 'a'];
  const get = (id: string) => defs[id] as never;
  it('orders by name, rarity, value and weight', () => {
    expect(sortItemDefs(ids, get, 'name', (id) => defs[id].name)).toEqual(['a', 'b', 'c']);
    expect(sortItemDefs(ids, get, 'rarity')).toEqual(['c', 'a', 'b']);
    expect(sortItemDefs(ids, get, 'value')).toEqual(['a', 'b', 'c']);
    expect(sortItemDefs(ids, get, 'weight')).toEqual(['b', 'c', 'a']);
  });
});
