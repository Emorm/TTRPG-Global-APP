/** Inventory, currency, attunement and carrying capacity. */
import { weighsNothing } from './containers';
import { curseOnAttune } from './curses';
import { carryMultiplier } from './gorging';
import { COINS, type Character, type Coin, type Item } from './types';

export const MAX_ATTUNED = 3;

/**
 * How many items the character can attune to: 3, or more from a feature that says "attune to up to
 * N magic items" (an Artificer's Magic Item Adept 4, Savant 5, Master 6).
 */
export function maxAttuned(c: Pick<Character, 'features'>): number {
  return (c.features ?? []).reduce((n, f) => {
    const m = /attune to up to (\d+) magic items/i.exec(f.description ?? '');
    return m ? Math.max(n, Number(m[1])) : n;
  }, MAX_ATTUNED);
}
/** Ocean Abyss: one Supply weighs 5 lb. */
export const SUPPLY_WEIGHT = 5;
/** 50 coins weigh 1 lb. */
export const COINS_PER_POUND = 50;

/** Value of each coin in copper pieces. */
export const COIN_VALUE_CP: Record<Coin, number> = { cp: 1, sp: 10, ep: 50, gp: 100, pp: 1000 };

export function attunedCount(c: Character): number {
  return c.inventory.filter((i) => i.attuned).length;
}

export function canAttune(c: Character, item: Item): boolean {
  return item.requiresAttunement && !item.attuned && attunedCount(c) < maxAttuned(c);
}

export function totalCoins(c: Character): number {
  return COINS.reduce((n, coin) => n + c.currency[coin], 0);
}

/** Total wealth expressed in gold pieces (rounded down to the copper). */
export function wealthInGp(c: Character): number {
  const cp = COINS.reduce((n, coin) => n + c.currency[coin] * COIN_VALUE_CP[coin], 0);
  return cp / 100;
}

/** Carried weight in pounds: items, coins (only with the character's Coin weight switch on), and Supplies if the campaign tracks them. */
export function carriedWeight(c: Character, includeSupplies: boolean): number {
  // What sits in a Bag of Holding (or the like) weighs nothing; the bag itself still counts.
  const items = c.inventory.reduce((n, i) => n + (weighsNothing(c, i) ? 0 : i.weight * i.quantity), 0);
  const coins = c.coinWeight ? totalCoins(c) / COINS_PER_POUND : 0;
  const supplies = includeSupplies ? c.supplies * SUPPLY_WEIGHT : 0;
  return Math.round((items + coins + supplies) * 100) / 100;
}

/** 2024: Strength × 15 lb, doubled for Large, ×4 for Huge (and for Gorging stages that look bigger). */
export function carryingCapacity(c: Character): number {
  return c.abilities.str * 15 * carryMultiplier(c);
}

/**
 * 2024: past your carrying capacity you can only drag, lift or push the load (up to twice the
 * capacity), and your Speed is 5 feet while you do; more than that you can't move at all.
 */
export function loadState(weight: number, capacity: number): 'ok' | 'drag' | 'tooHeavy' {
  return weight <= capacity ? 'ok' : weight <= capacity * 2 ? 'drag' : 'tooHeavy';
}

function touch(c: Character): Character {
  return { ...c, updatedAt: Date.now() };
}

export function upsertItem(c: Character, item: Item): Character {
  const exists = c.inventory.some((i) => i.id === item.id);
  const fixed = { ...item, attuned: item.requiresAttunement && item.attuned };
  return touch({ ...c, inventory: exists ? c.inventory.map((i) => (i.id === item.id ? fixed : i)) : [...c.inventory, fixed] });
}

export function removeItem(c: Character, itemId: string): Character {
  // What the item held stays in the inventory, loose.
  return touch({ ...c, inventory: c.inventory.filter((i) => i.id !== itemId).map((i) => (i.containerId === itemId ? { ...i, containerId: undefined } : i)) });
}

/** Toggle attunement; refuses (returns undefined) a 4th attuned item. */
export function toggleAttunement(c: Character, itemId: string): Character | undefined {
  const item = c.inventory.find((i) => i.id === itemId);
  if (!item || !item.requiresAttunement) return undefined;
  if (!item.attuned && !canAttune(c, item)) return undefined;
  return upsertItem(c, item.attuned ? { ...item, attuned: false } : curseOnAttune({ ...item, attuned: true }));
}

export function changeCoin(c: Character, coin: Coin, delta: number): Character {
  return touch({ ...c, currency: { ...c.currency, [coin]: Math.max(0, c.currency[coin] + delta) } });
}

/** Items that stack: the same catalogue item with nothing of its own (no charges, attunement, pick or pact). */
function stacks(a: Item, b: Item): boolean {
  const plain = (i: Item) => !i.chargesUsed && !i.attuned && !i.requiresAttunement && !i.choice && !i.pact && !i.scrollSpellId && !i.enspelledSpellId && !i.parts && !i.lostMagic && !i.inHand && !i.curse && i.gpAmount === undefined;
  return !!a.itemId && a.itemId === b.itemId && a.name === b.name && plain(a) && plain(b);
}

/** Add an item, or raise the count of the same one already carried (two Diamond dust stacks become one). */
export function addOrStack(c: Character, item: Item): Character {
  const same = c.inventory.find((i) => i.id !== item.id && stacks(i, item));
  if (!same) return upsertItem(c, item);
  return upsertItem(c, { ...same, quantity: same.quantity + item.quantity });
}

/** Merge rows of the same item into one (the first keeps its place). */
export function mergeStacks(c: Character): Character {
  const out: Item[] = [];
  for (const i of c.inventory) {
    const same = out.find((x) => stacks(x, i) && x.containerId === i.containerId);
    if (same) same.quantity += i.quantity;
    else out.push({ ...i });
  }
  return out.length === c.inventory.length ? c : touch({ ...c, inventory: out });
}
