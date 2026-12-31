/**
 * Containers: a Quiver holds Arrows, a Backpack 30 pounds of gear, a Bag of Holding 500 pounds that
 * weigh nothing while inside. Items point at the container they are in (Item.containerId).
 */
import { customItem } from './customItemDefs';
import { findItemDef, unversioned, type ItemLib } from './items';
import type { Character, Item } from './types';

export interface ContainerSpec {
  /** Most pounds it holds. */
  lb?: number;
  /** Most pieces it holds (a Quiver: 20 Arrows). */
  count?: number;
  /** Only items whose name matches (Arrows in a Quiver, Bolts in a bolt case). */
  holds?: RegExp;
  /** What is inside weighs nothing (Bag of Holding, Handy Haversack, Portable Hole). */
  weightless?: boolean;
}

const SPECS: Record<string, ContainerSpec> = {
  backpack: { lb: 30 },
  basket: { lb: 40 },
  pouch: { lb: 6 },
  sack: { lb: 30 },
  chest: { lb: 300 },
  quiver: { count: 20, holds: /arrow/i },
  'crossbow-bolt-case': { count: 20, holds: /bolt/i },
  'map-or-scroll-case': { count: 10, holds: /map|scroll|paper|parchment/i },
  'bag-of-holding': { lb: 500, weightless: true },
  'heward-s-handy-haversack': { lb: 120, weightless: true },
  'portable-hole': { weightless: true },
  'quiver-of-ehlonna': { count: 84, holds: /arrow|bolt|javelin|bow|spear/i, weightless: true },
};

/** How a container works, by its catalogue id; other items in the Container category hold anything. */
export function containerSpec(lib: ItemLib, item: Item): ContainerSpec | undefined {
  const def = findItemDef(lib, item);
  const id = def?.id ?? item.itemId;
  const spec = id ? SPECS[unversioned(id)] : undefined;
  return spec ?? basedOnSpec(id) ?? (def?.category === 'container' ? {} : undefined);
}

/** An Ocean Abyss custom item that works "as" a catalogue container (Quiver of Elements: as a Quiver of Ehlonna). */
function basedOnSpec(id: string | undefined): ContainerSpec | undefined {
  for (const p of customItem(id)?.properties ?? []) {
    const base = p.basedOn?.replace(/\s*\(.*\)\s*$/, '');
    const key = base
      ?.toLowerCase()
      .replace(/['’]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    if (key && SPECS[key]) return SPECS[key];
  }
  return undefined;
}

/** Items directly inside this container. */
export function containerContents(c: Pick<Character, 'inventory'>, containerId: string): Item[] {
  return c.inventory.filter((i) => i.containerId === containerId);
}

/** The containers an item is in, innermost first (stops on a loop). */
function chain(c: Pick<Character, 'inventory'>, item: Item): Item[] {
  const out: Item[] = [];
  let at = item.containerId ? c.inventory.find((i) => i.id === item.containerId) : undefined;
  while (at && !out.includes(at)) {
    out.push(at);
    at = at.containerId ? c.inventory.find((i) => i.id === at!.containerId) : undefined;
  }
  return out;
}

/** Pounds and pieces inside a container (nested containers count with all they hold). */
export function containerLoad(c: Pick<Character, 'inventory'>, containerId: string): { lb: number; count: number } {
  let lb = 0;
  let count = 0;
  for (const i of c.inventory) {
    if (i.id === containerId || !chain(c, i).some((x) => x.id === containerId)) continue;
    lb += i.weight * i.quantity;
    if (i.containerId === containerId) count += i.quantity;
  }
  return { lb: Math.round(lb * 100) / 100, count };
}

/** Whether the item weighs nothing because it sits (maybe deep) inside a Bag of Holding or the like. */
export function weighsNothing(c: Pick<Character, 'inventory'>, item: Item, lib?: ItemLib): boolean {
  return chain(c, item).some((x) => {
    if (lib) return !!containerSpec(lib, x)?.weightless;
    return !!x.itemId && !!SPECS[unversioned(x.itemId)]?.weightless;
  });
}

/**
 * Whether the item may go in the container: the right kind of thing (Arrows in a Quiver), not the
 * container itself or one holding it, and no Bag of Holding inside another extradimensional space.
 */
export function fitsIn(c: Pick<Character, 'inventory'>, lib: ItemLib, container: Item, item: Item): boolean {
  const spec = containerSpec(lib, container);
  if (!spec || container.id === item.id) return false;
  if (chain(c, container).some((x) => x.id === item.id)) return false;
  if (spec.holds && !spec.holds.test(item.name)) return false;
  if (spec.weightless && containerSpec(lib, item)?.weightless) return false;
  return true;
}

/** Over its limit (more Arrows than the Quiver holds, more pounds than the Backpack carries). */
export function overfull(c: Pick<Character, 'inventory'>, lib: ItemLib, container: Item): boolean {
  const spec = containerSpec(lib, container);
  if (!spec) return false;
  const load = containerLoad(c, container.id);
  return (spec.lb !== undefined && load.lb > spec.lb) || (spec.count !== undefined && load.count > spec.count);
}

/** Put an item in a container, or take it out (no container). */
export function moveItem(c: Character, itemId: string, containerId?: string): Character {
  return { ...c, updatedAt: Date.now(), inventory: c.inventory.map((i) => (i.id === itemId ? { ...i, containerId } : i)) };
}

/** A container is gone: what it held goes loose into the inventory. */
export function looseContents(c: Character, containerId: string): Character {
  return { ...c, inventory: c.inventory.map((i) => (i.containerId === containerId ? { ...i, containerId: undefined } : i)) };
}

/** New Arrows go into a Quiver (Bolts into a bolt case) that has room, if there is one. */
export function autoStore(c: Pick<Character, 'inventory'>, lib: ItemLib, item: Item): Item {
  if (item.containerId) return item;
  const home = c.inventory.find((x) => {
    const spec = containerSpec(lib, x);
    return !!spec?.holds && fitsIn(c, lib, x, item) && (spec.count === undefined || containerLoad(c, x.id).count + item.quantity <= spec.count);
  });
  return home ? { ...item, containerId: home.id } : item;
}
