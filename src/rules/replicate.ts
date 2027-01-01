import type { ItemDef } from '../content/types';
import { artificerLevel } from './companions';
import { CURSES } from './curses';
import { attunedCount, maxAttuned } from './inventory';
import { baseItemOptions, chargesLeft, findItemDef, itemFromDef, type ItemLib } from './items';
import { usesLeft } from './resources';
import { newId } from './factory';
import { spendSlot } from './spellcasting';
import type { Character, Feature, Item } from './types';
import type { RuleSet } from './modules';
import { heal, isDead, type VitalsResult } from './vitals';

/**
 * Artificer (2024): Replicate Magic Item, Magic Item Tinker (Charge, Drain, Transmute), Cheat Death
 * (Soul of Artifice) and the Artillerist's Arcane Firearm. Items made from plans carry `replicated`.
 */

export interface KnownPlan {
  /** The plan option id ('bag-of-holding', 'weapon-1', 'common-magic-item'). */
  id: string;
  name: string;
  featureId: string;
  /** A "pick any item of this kind" plan (Common Magic Item, Uncommon/Rare Wondrous Item). */
  generic?: 'common' | 'uncommonWondrous' | 'rareWondrous';
}

const PLAN_FEATURE = /\/(?:plans?|armor-plan):([^/]+)$/;

/** The plans the character knows, from the Replicate Magic Item (and Armor Replication) picks. */
export function knownPlans(c: Pick<Character, 'features'>): KnownPlan[] {
  const out: KnownPlan[] = [];
  for (const f of c.features) {
    const m = PLAN_FEATURE.exec(f.id);
    if (!m || !/^(Replicate Magic Item|Armor Replication|Armorer Spells|[^:]+): /.test(f.name)) continue;
    const name = f.name.replace(/^[^:]+:\s*/, '');
    const id = m[1];
    if (out.some((p) => p.id === id && p.name === name)) continue;
    const generic = /^common magic item/i.test(name) ? 'common' : /^uncommon wondrous/i.test(name) ? 'uncommonWondrous' : /^rare wondrous/i.test(name) ? 'rareWondrous' : undefined;
    out.push({ id, name, featureId: f.id, ...(generic ? { generic } : {}) });
  }
  return out;
}

/** "Weapon +1" and "Weapon, +1" are the same item. */
const norm = (s: string) => s.toLowerCase().replace(/[,'’]/g, '').replace(/\s+/g, ' ').trim();

const usable = (d: ItemDef) => !/-2014$/.test(d.id) && !CURSES[d.id] && d.source !== 'oceanAbyss';

/** Catalogue items a plan can make (one for a named plan, a list for a generic one). */
export function planItems(lib: ItemLib, plan: KnownPlan): ItemDef[] {
  const all = Object.values(lib.items).filter(usable);
  if (plan.generic === 'common') return all.filter((d) => d.rarity === 'common' && d.category !== 'potion' && d.category !== 'scroll').sort(byName);
  if (plan.generic === 'uncommonWondrous') return all.filter((d) => d.rarity === 'uncommon' && d.category === 'wondrous').sort(byName);
  if (plan.generic === 'rareWondrous') return all.filter((d) => d.rarity === 'rare' && d.category === 'wondrous').sort(byName);
  const want = norm(plan.name);
  const hit = all.find((d) => norm(d.name) === want);
  return hit ? [hit] : [];
}
const byName = (a: ItemDef, b: ItemDef) => a.name.localeCompare(b.name);

/** How many replicated items may exist at once (the Magic Items column: 2, 3 at 6, 4 at 10, 5 at 14, 6 at 18). */
export function replicateCap(c: Character): number {
  const lvl = artificerLevel(c);
  return lvl < 2 ? 0 : Math.min(6, 2 + Math.floor((lvl - 2) / 4));
}

/** Items made per Long Rest. */
export const REPLICATE_PER_REST = 2;

/** Armorer 9 (Armor Replication): one more item per Long Rest, which must be armor or a shield. */
export const armorReplication = (c: Pick<Character, 'features'>) => c.features.some((f) => /Armor Replication/.test(f.description ?? '') && /^Improved Armorer\b/.test(f.name));
const isArmor = (d: ItemDef | undefined) => !!d && (!!d.armor || d.category === 'armor' || d.category === 'shield' || !!d.baseItem && d.baseItem.kind === 'armor');
/** Items the character may make per Long Rest (3 for an Armorer from level 9, the third armor). */
export const replicatePerRest = (c: Pick<Character, 'features'>) => REPLICATE_PER_REST + (armorReplication(c) ? 1 : 0);

const TINKERS_TOOLS = /^tinker'?s tools\b/i;
/** Carrying Tinker's Tools (needed to make items with Tinker's Magic and Replicate Magic Item). */
export const hasTinkersTools = (c: Pick<Character, 'inventory'>) => c.inventory.some((i) => i.quantity > 0 && TINKERS_TOOLS.test(i.name));

export const replicatedItems = (c: Pick<Character, 'inventory'>): Item[] => c.inventory.filter((i) => i.replicated).sort((a, b) => a.replicated!.at - b.replicated!.at);

/** Replicated items whose plan the character no longer knows (they vanish at once). */
export function orphanedReplicas(c: Character): Item[] {
  const plans = new Set(knownPlans(c).map((p) => p.id));
  return replicatedItems(c).filter((i) => !plans.has(i.replicated!.plan));
}

export type ReplicateRefusal = 'noPlan' | 'notFromPlan' | 'samePlan' | 'noneLeft' | 'needsBase' | 'noTools' | 'armorOnly';

/** Why this item can't be made now (undefined = it can). `replacing` = the item a Transmute turns into this. */
export function replicateProblem(c: Character, lib: ItemLib, planId: string, defId: string, baseId?: string, replacing?: string): ReplicateRefusal | undefined {
  const plan = knownPlans(c).find((p) => p.id === planId);
  if (!plan) return 'noPlan';
  const def = planItems(lib, plan).find((d) => d.id === defId);
  if (!def) return 'notFromPlan';
  if (def.baseItem && !(baseId && baseItemOptions(lib, def).some((b) => b.id === baseId))) return 'needsBase';
  // Each item comes from a different plan (a generic plan names one item, so the same item can't repeat).
  if (replicatedItems(c).some((i) => i.id !== replacing && i.replicated!.plan === planId && (!plan.generic || i.itemId === defId))) return 'samePlan';
  if (!replacing) {
    const made = c.replicatedSinceRest ?? 0;
    if (made >= replicatePerRest(c)) return 'noneLeft';
    if (made >= REPLICATE_PER_REST && !isArmor(def)) return 'armorOnly';
    if (!hasTinkersTools(c)) return 'noTools';
  }
  return undefined;
}

function makeItem(c: Character, lib: ItemLib, planId: string, defId: string, baseId: string | undefined, at: number, attune: boolean): Item {
  const def = lib.items[defId];
  const base = baseId ? lib.items[baseId] : undefined;
  const item: Item = { ...itemFromDef(def, base), replicated: { plan: planId, at } };
  // You can attune to it as you make it, if a slot is free.
  if (attune && item.requiresAttunement && attunedCount(c) < maxAttuned(c)) item.attuned = true;
  return item;
}

/**
 * Make an item from a known plan (at the end of a Long Rest, holding Tinker's Tools). Over the
 * Magic Items cap, the oldest replicated item vanishes first. Returns the character and what vanished.
 */
export function replicateItem(c: Character, lib: ItemLib, planId: string, defId: string, opts: { baseId?: string; attune?: boolean } = {}): { character: Character; vanished: Item[] } | undefined {
  if (replicateProblem(c, lib, planId, defId, opts.baseId)) return undefined;
  const existing = replicatedItems(c);
  const vanished = existing.slice(0, Math.max(0, existing.length + 1 - replicateCap(c)));
  const gone = new Set(vanished.map((i) => i.id));
  const kept: Character = { ...c, inventory: c.inventory.filter((i) => !gone.has(i.id)) };
  const at = Math.max(0, ...existing.map((i) => i.replicated!.at)) + 1;
  const item = makeItem(kept, lib, planId, defId, opts.baseId, at, !!opts.attune);
  return {
    character: { ...kept, inventory: [...kept.inventory, item], replicatedSinceRest: (c.replicatedSinceRest ?? 0) + 1, updatedAt: Date.now() },
    vanished,
  };
}

/** Remove replicated items (they vanish; anything stored in them falls out). */
export function dropReplicas(c: Character, ids: string[]): Character {
  const gone = new Set(ids);
  return {
    ...c,
    inventory: c.inventory.filter((i) => !gone.has(i.id)).map((i) => (i.containerId && gone.has(i.containerId) ? { ...i, containerId: undefined } : i)),
    focusItemId: c.focusItemId && gone.has(c.focusItemId) ? undefined : c.focusItemId,
    updatedAt: Date.now(),
  };
}

const tinker = (c: Character, re: RegExp): Feature | undefined => c.features.find((f) => re.test(f.name));
export const chargeFeature = (c: Character) => tinker(c, /^Magic Item Tinker: Charge\b/i);
export const drainFeature = (c: Character) => tinker(c, /^Magic Item Tinker: Drain\b/i);
export const transmuteFeature = (c: Character) => tinker(c, /^Magic Item Tinker: Transmute\b/i);
export const cheatDeathFeature = (c: Character) => c.features.find((f) => /^Soul of Artifice\b/i.test(f.name) && /Cheat Death/i.test(f.description ?? ''));

const spendUse = (c: Character, featureId: string): Character => ({
  ...c,
  features: c.features.map((f) => (f.id === featureId && f.uses ? { ...f, uses: { ...f.uses, used: f.uses.used + 1 } } : f)),
});

/** Charge: expend a spell slot to give a replicated item with charges that many charges back. */
export function chargeItem(c: Character, lib: ItemLib, itemId: string, slotLevel: number): Character | undefined {
  const item = c.inventory.find((i) => i.id === itemId);
  if (!chargeFeature(c) || !item?.replicated || chargesLeft(lib, item) === undefined || !(item.chargesUsed ?? 0)) return undefined;
  const spent = spendSlot(c, { kind: 'slot', level: slotLevel });
  if (!spent) return undefined;
  const chargesUsed = Math.max(0, (item.chargesUsed ?? 0) - slotLevel);
  return { ...spent, inventory: spent.inventory.map((i) => (i.id === itemId ? { ...i, chargesUsed } : i)) };
}

/** The slot a drained item becomes: level 1 for a Common item, 2 for Uncommon or Rare. */
export function drainSlotLevel(lib: ItemLib, item: Item): 1 | 2 {
  return findItemDef(lib, item)?.rarity === 'common' ? 1 : 2;
}

/** Drain: the replicated item vanishes and becomes an extra spell slot until the next Long Rest. */
export function drainItem(c: Character, lib: ItemLib, itemId: string): Character | undefined {
  const f = drainFeature(c);
  const item = c.inventory.find((i) => i.id === itemId);
  if (!f || usesLeft(f) < 1 || !item?.replicated) return undefined;
  const level = drainSlotLevel(lib, item);
  const bonusSlots = [...(c.bonusSlots ?? [])];
  while (bonusSlots.length < level) bonusSlots.push(0);
  bonusSlots[level - 1] += 1;
  return { ...spendUse(dropReplicas(c, [itemId]), f.id), bonusSlots };
}

/** Transmute: turn a replicated item into another item from a known plan (it keeps its place in line). */
export function transmuteItem(c: Character, lib: ItemLib, itemId: string, planId: string, defId: string, opts: { baseId?: string; attune?: boolean } = {}): Character | undefined {
  const f = transmuteFeature(c);
  const old = c.inventory.find((i) => i.id === itemId);
  if (!f || usesLeft(f) < 1 || !old?.replicated) return undefined;
  if (replicateProblem(c, lib, planId, defId, opts.baseId, itemId)) return undefined;
  const without = dropReplicas(c, [itemId]);
  const item = makeItem(without, lib, planId, defId, opts.baseId, old.replicated.at, !!opts.attune);
  return spendUse({ ...without, inventory: [...without.inventory, item] }, f.id);
}

/** Replicated Uncommon or Rare items Cheat Death can destroy. */
export function cheatDeathItems(c: Character, lib: ItemLib): Item[] {
  return replicatedItems(c).filter((i) => ['uncommon', 'rare'].includes(findItemDef(lib, i)?.rarity ?? ''));
}

/**
 * Cheat Death: at 0 HP, destroy replicated Uncommon/Rare items; HP becomes 20 × the number destroyed.
 * It counts as coming back up (wakes, clears death saves, Ocean Abyss Exhaustion on revive).
 */
export function cheatDeath(c: Character, lib: ItemLib, itemIds: string[], rules: RuleSet): VitalsResult | undefined {
  const allowed = new Set(cheatDeathItems(c, lib).map((i) => i.id));
  if (!cheatDeathFeature(c) || c.hp.current > 0 || isDead(c) || !itemIds.length || itemIds.some((id) => !allowed.has(id))) return undefined;
  return heal(dropReplicas(c, itemIds), 20 * itemIds.length, rules);
}

// ---- Arcane Firearm (Artillerist) ----

export const arcaneFirearmFeature = (c: Pick<Character, 'features'>) => c.features.find((f) => /^Arcane Firearm\b/i.test(f.name));

/** Items the sigils can go on: a Rod, Staff, Wand or (2024 only) a Martial Ranged weapon. */
export function canBeFirearm(def: ItemDef | undefined, base?: ItemDef, legacy = false): boolean {
  const d = base?.weapon ? base : def;
  if (!d) return false;
  if (['rod', 'staff', 'wand'].includes(def?.category ?? '')) return true;
  return !legacy && !!d.weapon && d.weapon.category === 'martial' && !!d.weapon.ranged;
}

/** The Arcane Firearm comes from a 2014 (or UA) Artillerist: wands, staffs and rods only. */
export const legacyFirearm = (c: Pick<Character, 'features'>) => /-(?:ua)?2014\//.test(arcaneFirearmFeature(c)?.id ?? '');

/** Carve the sigils on this item (moving them off any other). */
export function setArcaneFirearm(c: Character, itemId: string | undefined): Character {
  return { ...c, inventory: c.inventory.map((i) => (i.id === itemId ? { ...i, arcaneFirearm: true } : i.arcaneFirearm ? { ...i, arcaneFirearm: undefined } : i)), updatedAt: Date.now() };
}

/** Spells cast through the Arcane Firearm (it is the focus in hand) add 1d8 to one damage roll. */
export function arcaneFirearmActive(c: Pick<Character, 'features' | 'inventory' | 'focusItemId'>): boolean {
  if (!arcaneFirearmFeature(c) || !c.focusItemId) return false;
  return !!c.inventory.find((i) => i.id === c.focusItemId)?.arcaneFirearm;
}

// ---- Tinker's Magic (level 1) ----

/** The gear Tinker's Magic can make (PHB adventuring gear). */
export const TINKER_GEAR = [
  'Ball Bearings', 'Basket', 'Bedroll', 'Bell', 'Blanket', 'Block and Tackle', 'Bottle, Glass', 'Bucket', 'Caltrops', 'Candle', 'Crowbar',
  'Flask', 'Grappling Hook', 'Hunting Trap', 'Jug', 'Lamp', 'Manacles', 'Net', 'Oil', 'Paper', 'Parchment', 'Pole', 'Pouch', 'Rope',
  'Sack', 'Shovel', 'Spikes, Iron', 'String', 'Tinderbox', 'Torch', 'Vial',
] as const;

export const tinkersMagicFeature = (c: Pick<Character, 'features'>) => c.features.find((f) => /^Tinker's Magic\b/i.test(f.name) && !!f.uses);

/** The catalogue entry for a Tinker's Magic item ("Bottle, Glass" may be "Glass Bottle"). */
export function tinkerGearDef(lib: ItemLib, name: string): ItemDef | undefined {
  const all = Object.values(lib.items).filter((d) => !d.rarity && !/-2014$/.test(d.id));
  const want = norm(name);
  const flipped = norm(name.replace(/^(.*), (.*)$/, '$2 $1'));
  return all.find((d) => norm(d.name) === want) ?? all.find((d) => norm(d.name) === flipped) ?? all.find((d) => norm(d.name).startsWith(want));
}

/** Make one piece of gear with Tinker's Magic (a Magic action holding Tinker's Tools). It vanishes on a Long Rest. */
export function tinkerGear(c: Character, lib: ItemLib, name: string): Character | undefined {
  const f = tinkersMagicFeature(c);
  if (!f || usesLeft(f) < 1 || !hasTinkersTools(c) || !(TINKER_GEAR as readonly string[]).includes(name)) return undefined;
  const def = tinkerGearDef(lib, name);
  const item: Item = def ? { ...itemFromDef(def), tinkered: true } : { id: newId(), name, kind: 'gear', quantity: 1, weight: 0, equipped: false, requiresAttunement: false, attuned: false, notes: '', tinkered: true };
  // A bundle (Ball Bearings, Caltrops) comes as one bag, not its pieces.
  if (def && item.quantity > 1) item.quantity = 1;
  return { ...spendUse(c, f.id), inventory: [...c.inventory, item], updatedAt: Date.now() };
}

/** Tinker's Magic items vanish when a Long Rest ends. */
export const dropTinkered = (inventory: Item[]): Item[] => inventory.filter((i) => !i.tinkered);
