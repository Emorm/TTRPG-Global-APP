/**
 * Crafting with tools (2024 rules, in our own words): start a project by paying for the materials,
 * work on it a day (8 hours) at a time, and the item goes into the inventory when the days are done.
 * Mundane items: materials cost half the price, a day per 10 GP. Magic items go by rarity. Also
 * cooking: Chef's treats.
 */
import type { ItemDef } from '../content/types';
import { proficiencyBonus } from './abilities';
import { newId } from './factory';
import { COIN_VALUE_CP } from './inventory';
import { itemFromDef } from './items';
import { COINS, type Character, type CraftProject, type Currency, type Item } from './types';

/** Magic item crafting by rarity: materials in GP and days of work. */
export const MAGIC_CRAFT: Record<string, { gp: number; days: number }> = {
  common: { gp: 50, days: 5 },
  uncommon: { gp: 200, days: 10 },
  rare: { gp: 2000, days: 50 },
  veryRare: { gp: 20000, days: 125 },
  legendary: { gp: 100000, days: 250 },
};

/** What making `def` takes: materials in GP and days of work (shared by `crafters`). */
export function craftPlan(def: Pick<ItemDef, 'cost' | 'rarity'>, crafters = 1): { gp: number; days: number } | undefined {
  const helpers = Math.max(1, crafters);
  const magic = def.rarity && def.rarity !== 'artifact' ? MAGIC_CRAFT[def.rarity] : undefined;
  if (magic) return { gp: magic.gp, days: Math.max(1, Math.ceil(magic.days / helpers)) };
  if (!def.cost) return undefined;
  return { gp: Math.round((def.cost / 2) * 100) / 100, days: Math.max(1, Math.ceil(def.cost / 10 / helpers)) };
}

/**
 * Pay `gp` from the purse, smallest coins first, breaking one bigger coin for change when needed.
 * Undefined when there isn't enough money.
 */
export function payCoins(purse: Currency, gp: number): Currency | undefined {
  const cost = Math.round(gp * 100);
  const total = COINS.reduce((n, c) => n + purse[c] * COIN_VALUE_CP[c], 0);
  if (total < cost) return undefined;
  const out = { ...purse };
  let rest = cost;
  for (const c of COINS) {
    const use = Math.min(out[c], Math.floor(rest / COIN_VALUE_CP[c]));
    out[c] -= use;
    rest -= use * COIN_VALUE_CP[c];
  }
  if (rest > 0) {
    // One coin worth more than what is left; the change comes back as gold, silver and copper.
    const coin = COINS.find((c) => out[c] > 0 && COIN_VALUE_CP[c] >= rest);
    if (!coin) return undefined;
    out[coin] -= 1;
    let change = COIN_VALUE_CP[coin] - rest;
    for (const c of ['gp', 'sp', 'cp'] as const) {
      const n = Math.floor(change / COIN_VALUE_CP[c]);
      out[c] += n;
      change -= n * COIN_VALUE_CP[c];
    }
  }
  return out;
}

export type CraftRefusal = 'noMoney' | 'noPlan';

/** Start crafting `def` with `tool`: pays for the materials. */
export function startCraft(c: Character, def: ItemDef, tool: string, crafters = 1): Character | CraftRefusal {
  const plan = craftPlan(def, crafters);
  if (!plan) return 'noPlan';
  const currency = payCoins(c.currency, plan.gp);
  if (!currency) return 'noMoney';
  const project: CraftProject = { id: newId(), itemId: def.id, name: def.name, tool, gp: plan.gp, daysNeeded: plan.days, daysDone: 0 };
  return { ...c, currency, crafting: [...(c.crafting ?? []), project], updatedAt: Date.now() };
}

/** Work `days` days on a project; when it is done, the item goes into the inventory. */
export function workOnCraft(c: Character, projectId: string, days: number, def: ItemDef | undefined): { character: Character; done?: Item } {
  const p = c.crafting?.find((x) => x.id === projectId);
  if (!p || days <= 0) return { character: c };
  const daysDone = Math.min(p.daysNeeded, p.daysDone + days);
  if (daysDone < p.daysNeeded) {
    return { character: { ...c, crafting: c.crafting!.map((x) => (x.id === projectId ? { ...x, daysDone } : x)), updatedAt: Date.now() } };
  }
  const item = def ? itemFromDef(def) : { id: newId(), itemId: p.itemId, name: p.name, kind: 'gear' as const, quantity: 1, weight: 0, equipped: false, requiresAttunement: false, attuned: false, notes: '' };
  return {
    character: { ...c, crafting: c.crafting!.filter((x) => x.id !== projectId), inventory: [...c.inventory, item], updatedAt: Date.now() },
    done: item,
  };
}

/** Give up a project: the unused materials are sold back for what they cost. */
export function cancelCraft(c: Character, projectId: string): Character {
  const p = c.crafting?.find((x) => x.id === projectId);
  if (!p) return c;
  const back = Math.round(p.gp * 100);
  const currency = { ...c.currency, gp: c.currency.gp + Math.floor(back / 100), sp: c.currency.sp + Math.floor((back % 100) / 10), cp: c.currency.cp + (back % 10) };
  return { ...c, currency, crafting: c.crafting!.filter((x) => x.id !== projectId), updatedAt: Date.now() };
}

/** Chef: bake treats (after an hour of work or a Long Rest), as many as your Proficiency Bonus. */
export const CHEF_TREAT_ID = 'chefs-treat';
export function bakeTreats(c: Character, name: string): Character {
  const count = proficiencyBonus(c.level);
  const have = c.inventory.find((i) => i.itemId === CHEF_TREAT_ID);
  const inventory = have
    ? c.inventory.map((i) => (i === have ? { ...i, quantity: i.quantity + count } : i))
    : [...c.inventory, { id: newId(), itemId: CHEF_TREAT_ID, name, kind: 'consumable' as const, quantity: count, weight: 0, equipped: false, requiresAttunement: false, attuned: false, notes: '' }];
  return { ...c, inventory, updatedAt: Date.now() };
}

/** A tool's "Use" lines with their DCs: "pick a lock (DC 15) or disarm a trap (DC 15)". */
export function toolUses(text: string): { text: string; dc: number }[] {
  const use = /Use: (.+?)(?:\. Craft:|\.\s*$|\. [A-Z])/.exec(text)?.[1] ?? /Use: (.+)$/.exec(text)?.[1];
  if (!use) return [];
  return [...use.matchAll(/(?:^|\s*(?:,\s*)?(?:or\s+)?)(.+?)\s*\(DC (\d+)\)/g)].map((m) => ({ text: m[1].replace(/^(?:or|,)\s+/, '').trim(), dc: Number(m[2]) }));
}
