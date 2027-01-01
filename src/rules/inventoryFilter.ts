/**
 * Inventory filters: each item gets tags (Weapons, Armor, Magic, Consumables, Components, Focus, Tools,
 * Treasure, Other) plus Equipped and In hand, so a long inventory can be narrowed down or searched.
 */
import { RARITIES, type ItemDef } from '../content/types';
import { focusClasses } from './components';
import type { Item } from './types';

export const ITEM_FILTERS = ['equipped', 'inHand', 'weapons', 'armor', 'magic', 'consumables', 'components', 'focus', 'tools', 'treasure', 'other'] as const;
export type ItemFilter = (typeof ITEM_FILTERS)[number];

/** The kind tags of an item (an item can have several: a Moon Sickle is a weapon, magic and a focus). */
export function itemTags(item: Item, def: ItemDef | undefined): ItemFilter[] {
  const tags: ItemFilter[] = [];
  const cat = def?.category;
  // A magic weapon or armor made from a mundane one keeps its stats on the base item.
  if (def?.weapon || item.pact || cat === 'weapon' || def?.baseItem?.kind === 'weapon') tags.push('weapons');
  if (def?.armor || cat === 'shield' || cat === 'armor' || def?.baseItem?.kind === 'armor') tags.push('armor');
  if (def?.rarity || item.requiresAttunement || item.parts?.length) tags.push('magic');
  if (def?.consumable || item.kind === 'consumable' || cat === 'potion' || cat === 'scroll' || cat === 'ammunition' || cat === 'food') tags.push('consumables');
  if (cat === 'component') tags.push('components');
  if (focusClasses(item, def)) tags.push('focus');
  if (cat === 'tool') tags.push('tools');
  if (item.kind === 'treasure' || cat === 'trinket') tags.push('treasure');
  if (!tags.length) tags.push('other');
  return tags;
}

/** Does the item pass the filter and the search text (its name, notes and tags)? */
export function itemMatches(item: Item, def: ItemDef | undefined, filter: ItemFilter | undefined, query = ''): boolean {
  if (filter === 'equipped' && !item.equipped) return false;
  if (filter === 'inHand' && !(item.inHand || (item.equipped && def?.category === 'shield'))) return false;
  if (filter && filter !== 'equipped' && filter !== 'inHand' && !itemTags(item, def).includes(filter)) return false;
  const q = query.trim().toLowerCase();
  return !q || `${item.name} ${item.notes ?? ''} ${def?.text ?? ''}`.toLowerCase().includes(q);
}

/** Orders for the inventory: as added (the default), A–Z, heaviest first, most valuable first, rarest first. */
export const ITEM_SORTS = ['added', 'name', 'weight', 'value', 'rarity'] as const;
export type ItemSort = (typeof ITEM_SORTS)[number];

/** A sorted copy of the items (ties keep the order they were added in). Weight and value count the whole stack. */
export function sortItems(items: readonly Item[], defOf: (i: Item) => ItemDef | undefined, sort: ItemSort = 'added', locale?: string): Item[] {
  if (sort === 'added') return [...items];
  const rank = (i: Item) => {
    const r = defOf(i)?.rarity;
    return r ? RARITIES.indexOf(r) : -1;
  };
  const value = (i: Item) => (i.gpAmount ?? (defOf(i)?.cost ?? 0) * i.quantity);
  const cmp: Record<Exclude<ItemSort, 'added'>, (a: Item, b: Item) => number> = {
    name: (a, b) => a.name.localeCompare(b.name, locale),
    weight: (a, b) => b.weight * b.quantity - a.weight * a.quantity,
    value: (a, b) => value(b) - value(a),
    rarity: (a, b) => rank(b) - rank(a),
  };
  return items.map((x, i) => ({ x, i })).sort((a, b) => cmp[sort](a.x, b.x) || a.i - b.i).map((e) => e.x);
}

/** The orders a list of catalogue items (the Compendium) can take: no "as added" there. */
export const ITEM_DEF_SORTS = ['name', 'rarity', 'value', 'weight'] as const;
export type ItemDefSort = (typeof ITEM_DEF_SORTS)[number];

/** Catalogue entries in the chosen order (stable; ties keep the list's own order, which is by name). */
export function sortItemDefs<T>(entries: readonly T[], defOf: (e: T) => ItemDef | undefined, sort: ItemDefSort = 'name', nameOf: (e: T) => string = () => '', locale?: string): T[] {
  const rank = (e: T) => {
    const r = defOf(e)?.rarity;
    return r ? RARITIES.indexOf(r) : -1;
  };
  const cmp: Record<ItemDefSort, (a: T, b: T) => number> = {
    name: (a, b) => nameOf(a).localeCompare(nameOf(b), locale),
    rarity: (a, b) => rank(b) - rank(a),
    value: (a, b) => (defOf(b)?.cost ?? 0) - (defOf(a)?.cost ?? 0),
    weight: (a, b) => (defOf(b)?.weight ?? 0) - (defOf(a)?.weight ?? 0),
  };
  return entries.map((x, i) => ({ x, i })).sort((a, b) => cmp[sort](a.x, b.x) || a.i - b.i).map((e) => e.x);
}
