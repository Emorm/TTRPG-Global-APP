/**
 * Goods measured by value rather than counted: diamond dust, powdered silver, incense, rare ink. Besides
 * whole units ("Diamond dust (100 GP)" ×3) a character may hold an amount ("Diamond dust, 2,300 GP
 * worth", Item.gpAmount): a spell then takes just what it needs, and a part can be split off.
 */
import type { ItemDef } from '../content/types';
import { newId } from './factory';
import type { Character, Item } from './types';

/** Things you can take a pinch of: dusts, powders, inks, incense, ointments, herbs, filings. */
const MEASURED = /\b(dust|powders?|powdered|inks?|incense|ointments?|salves?|unguents?|herbs|filings)\b/i;
/** …unless they come in something whole (an hourglass of diamond dust, a vial of ink). */
const WHOLE = /\b(hourglass|vials?|flasks?|jars?|bottles?|box|boxes|case|pouch)\b/i;

const PRICE = /\s*\(([\d,]+(?:\.\d+)?)\s*GP\)\s*$/i;

/** The name without a "(100 GP)" price. */
export function baseName(name: string): string {
  return name.replace(PRICE, '').trim();
}

/** What one unit is worth: the "(100 GP)" in its name, else the catalogue price. */
export function unitWorth(item: Pick<Item, 'name'>, def: ItemDef | undefined): number {
  const m = PRICE.exec(item.name);
  return m ? Number(m[1].replace(/,/g, '')) : (def?.cost ?? 0);
}

/** Whether the item can be held as an amount worth so many GP. */
export function measurable(item: Pick<Item, 'name' | 'gpAmount'>, def: ItemDef | undefined): boolean {
  if (item.gpAmount !== undefined) return true;
  const name = baseName(item.name);
  return MEASURED.test(name) && !WHOLE.test(name) && unitWorth(item, def) > 0;
}

/** Everything the item is worth: its amount, or units × their worth. */
export function totalWorth(item: Pick<Item, 'name' | 'gpAmount' | 'quantity'>, def: ItemDef | undefined): number {
  return item.gpAmount ?? unitWorth(item, def) * item.quantity;
}

const round = (n: number) => Math.round(n * 100) / 100;

/**
 * Hold the item as an amount worth `gp` (one pile instead of units). Undefined for a bad amount or an
 * item that isn't measured by value.
 */
export function setWorth(c: Character, itemId: string, gp: number, def?: ItemDef): Character | undefined {
  const item = c.inventory.find((i) => i.id === itemId);
  if (!item || !(gp > 0) || !measurable(item, def)) return undefined;
  const next: Item = { ...item, name: baseName(item.name), quantity: 1, gpAmount: round(gp) };
  return { ...c, inventory: c.inventory.map((i) => (i.id === itemId ? next : i)), updatedAt: Date.now() };
}

/**
 * Split `gp` worth off into an item of its own (to give away, or keep apart). Undefined unless the amount
 * is more than nothing and less than all of it.
 */
export function splitWorth(c: Character, itemId: string, gp: number, def?: ItemDef): { character: Character; newId: string } | undefined {
  const item = c.inventory.find((i) => i.id === itemId);
  if (!item || !measurable(item, def)) return undefined;
  const total = totalWorth(item, def);
  if (!(gp > 0) || gp >= total) return undefined;
  const id = newId();
  const part: Item = { ...item, id, name: baseName(item.name), quantity: 1, gpAmount: round(gp), equipped: false, inHand: undefined };
  const rest: Item = { ...item, name: baseName(item.name), quantity: 1, gpAmount: round(total - gp) };
  const inventory = c.inventory.flatMap((i) => (i.id === itemId ? [rest, part] : [i]));
  return { character: { ...c, inventory, updatedAt: Date.now() }, newId: id };
}

/** Take `gp` worth from an amount (a spell used it up); the item goes when nothing is left. */
export function spendWorth(inventory: Item[], itemId: string, gp: number): Item[] {
  return inventory.flatMap((i) => {
    if (i.id !== itemId || i.gpAmount === undefined) return [i];
    const left = round(i.gpAmount - gp);
    return left > 0 ? [{ ...i, gpAmount: left }] : [];
  });
}
