/**
 * Inventory filters: each item gets tags (Weapons, Armor, Magic, Consumables, Components, Focus, Tools,
 * Treasure, Other) plus Equipped and In hand, so a long inventory can be narrowed down or searched.
 */
import type { ItemDef } from '../content/types';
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
