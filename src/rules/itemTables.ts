/**
 * Magic items that roll on a table: Bag of Beans, Bag of Tricks, the Deck of Many Things, the Deck
 * of Illusions, the Wand of Wonder, the Robe of Useful Items, the Hat of Many Spells and the Iron
 * Flask. The tables (in our own words) are in content/extra/itemTables.ts; what the item keeps
 * between rolls (beans left, cards gone, draws declared) is in its `counters`.
 */
import type { ItemDef } from '../content/types';
import { ITEM_TABLES, type TableRow } from '../content/extra/itemTables';
import { roll, rollDie, type Rng } from './dice';
import type { Item } from './types';

export type TableKind = 'beans' | 'tricks' | 'manyThings' | 'illusions' | 'single' | 'patches';

const SINGLE: Record<string, string> = { 'wand-of-wonder': 'wand-of-wonder', 'hat-of-many-spells': 'hat-of-many-spells', 'iron-flask': 'iron-flask' };

/** Which table machinery this item uses, if any. */
export function tableKind(raw: string | undefined): TableKind | undefined {
  if (!raw) return undefined;
  // The 2014 copies (bag-of-beans-2014) roll on the same table.
  const itemId = raw.replace(/-2014$/, '');
  if (itemId === 'bag-of-beans') return 'beans';
  if (itemId === 'bag-of-tricks') return 'tricks';
  if (itemId === 'deck-of-many-things' || itemId === 'deck-of-wonder') return 'manyThings';
  if (itemId === 'deck-of-illusions') return 'illusions';
  if (itemId === 'robe-of-useful-items') return 'patches';
  return SINGLE[itemId] ? 'single' : undefined;
}

export interface Rolled {
  roll: number;
  row: TableRow;
}

/** The row a die result lands on. */
export function rowFor(tableId: string, n: number): TableRow | undefined {
  return ITEM_TABLES[tableId]?.rows.find((r) => n >= r.min && n <= r.max);
}

function rollOn(tableId: string, rng: Rng): Rolled {
  const table = ITEM_TABLES[tableId];
  const n = rollDie(table.die, rng);
  return { roll: n, row: rowFor(tableId, n)! };
}

const withCounters = (item: Item, set: Record<string, number | undefined>): Item => {
  const counters: Record<string, number> = { ...(item.counters ?? {}) };
  for (const [k, v] of Object.entries(set)) {
    if (v === undefined) delete counters[k];
    else counters[k] = v;
  }
  return { ...item, counters };
};

// --- Bag of Beans ---------------------------------------------------------------------------

/** Beans left in the bag; undefined until they are counted (3d4 when found). */
export function beansLeft(item: Item): number | undefined {
  return item.counters?.beans;
}

export function countBeans(item: Item, rng: Rng = Math.random): Item {
  return withCounters(item, { beans: roll('3d4', rng).total });
}

/** Plant one bean: it vanishes and a minute later something from the table happens. */
export function plantBean(item: Item, rng: Rng = Math.random): { item: Item; result: Rolled } | undefined {
  const left = beansLeft(item);
  if (!left) return undefined;
  return { item: withCounters(item, { beans: left - 1 }), result: rollOn('bag-of-beans', rng) };
}

/** Tip the beans out: they all burst (10-ft Sphere, DC 15 Dex save, 5d4 Force, half on a success). */
export function tipOutBeans(item: Item, rng: Rng = Math.random): { item: Item; damage: number; beans: number } | undefined {
  const left = beansLeft(item);
  if (!left) return undefined;
  return { item: withCounters(item, { beans: 0 }), damage: roll('5d4', rng).total, beans: left };
}

// --- Bag of Tricks ---------------------------------------------------------------------------

export const TRICK_COLOURS = ['gray', 'rust', 'tan'] as const;
export type TrickColour = (typeof TRICK_COLOURS)[number];

export function trickColour(item: Item): TrickColour {
  return (TRICK_COLOURS as readonly string[]).includes(item.choice ?? '') ? (item.choice as TrickColour) : 'gray';
}

/** Pull out a fuzzy ball and throw it: a creature from the bag's colour table. Uses one of its 3 uses a day. */
export function pullTrick(item: Item, def: ItemDef | undefined, rng: Rng = Math.random): { item: Item; result: Rolled } | undefined {
  const max = def?.charges?.max;
  if (max !== undefined && (item.chargesUsed ?? 0) >= max) return undefined;
  const result = rollOn(`bag-of-tricks-${trickColour(item)}`, rng);
  return { item: max !== undefined ? { ...item, chargesUsed: (item.chargesUsed ?? 0) + 1 } : item, result };
}

// --- Decks ----------------------------------------------------------------------------------

const gone = (item: Item, n: number) => !!item.counters?.[`gone:${n}`];

/** Deck of Many Things and Deck of Wonder: 13 cards, or 22 in a full deck (the item's choice '22'). */
export function manyThingsSize(item: Item): 13 | 22 {
  return item.choice === '22' ? 22 : 13;
}

/** The cards still in the deck (row numbers). */
export function cardsLeft(item: Item): number[] {
  const id = item.itemId ?? '';
  const table = ITEM_TABLES[id];
  if (!table) return [];
  const full = (id !== 'deck-of-many-things' && id !== 'deck-of-wonder') || manyThingsSize(item) === 22;
  return table.rows.filter((r) => (full || !r.fullDeckOnly) && !gone(item, r.min)).map((r) => r.min);
}

/** Draws declared and not made yet (Deck of Many Things). */
export function drawsLeft(item: Item): number {
  return item.counters?.toDraw ?? 0;
}

/** Declare how many cards you will draw (all before the first draw). */
export function declareDraws(item: Item, count: number): Item {
  return withCounters(item, { toDraw: Math.max(0, Math.floor(count)) || undefined });
}

/**
 * Draw one declared card. The Fool and the Jester leave the deck; the Void and the Donjon end the
 * drawing; a card that grants more draws adds them (a boon's extra draws are optional: see addDraws).
 */
export function drawCard(item: Item, rng: Rng = Math.random): { item: Item; result: Rolled; optionalDraws?: number } | undefined {
  const left = cardsLeft(item);
  const toDraw = drawsLeft(item);
  if (!left.length || toDraw <= 0) return undefined;
  const n = left[Math.floor(rng() * left.length)];
  const row = rowFor(item.itemId === 'deck-of-wonder' ? 'deck-of-wonder' : 'deck-of-many-things', n)!;
  const auto = row.extraDraws && row.kind !== 'boon' ? row.extraDraws : 0;
  const next = row.stops ? 0 : toDraw - 1 + auto;
  const updated = withCounters(item, { toDraw: next || undefined, [`gone:${n}`]: row.leaves ? 1 : undefined });
  return { item: updated, result: { roll: n, row }, optionalDraws: row.extraDraws && row.kind === 'boon' ? row.extraDraws : undefined };
}

/** Take extra draws a card offered (the Jester). */
export function addDraws(item: Item, count: number): Item {
  return withCounters(item, { toDraw: drawsLeft(item) + count });
}

/** Deck of Illusions: draw a random card still in the deck; it works once. */
export function drawIllusion(item: Item, rng: Rng = Math.random): { item: Item; result: Rolled } | undefined {
  const left = cardsLeft(item);
  if (!left.length) return undefined;
  const n = left[Math.floor(rng() * left.length)];
  return { item: withCounters(item, { [`gone:${n}`]: 1 }), result: { roll: n, row: rowFor('deck-of-illusions', n)! } };
}

/** Put every card back (a new deck, or the GM's call). */
export function resetDeck(item: Item): Item {
  const counters = Object.fromEntries(Object.entries(item.counters ?? {}).filter(([k]) => !k.startsWith('gone:') && k !== 'toDraw'));
  return { ...item, counters };
}

// --- One roll on a d100 table -----------------------------------------------------------------

export function rollItemTable(itemId: string, rng: Rng = Math.random): Rolled | undefined {
  return ITEM_TABLES[itemId] ? rollOn(itemId, rng) : undefined;
}

/** Robe of Useful Items: the 4d4 extra patches of a new robe. */
export function rollPatches(rng: Rng = Math.random): Rolled[] {
  const count = roll('4d4', rng).total;
  return Array.from({ length: count }, () => rollOn('robe-of-useful-items', rng));
}
