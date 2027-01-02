/**
 * The Ocean Abyss custom items as catalogue entries (ItemDef). Kept apart from customItems.ts and
 * free of other rule imports, so the Ocean Abyss content pack can use it without an import cycle.
 */
import type { ItemCounter, ItemProperty, OceanAbyssItem } from '../../items/item';
import type { AttunementRule, ItemCategory, ItemDef, Rarity } from '../content/types';
import type { Item } from './types';
import { OCEAN_ABYSS_ITEMS } from '../content/oceanAbyssItems';

/**
 * The homebrew items. An official item in the file (the DMG's Energy Bow) is skipped: the catalogue
 * already has it, with everything it does, so it works the same in every campaign.
 */
export const CUSTOM_ITEMS: readonly OceanAbyssItem[] = OCEAN_ABYSS_ITEMS.items.filter((it) => it.source === 'homebrew');
export const CUSTOM_BY_ID = new Map(CUSTOM_ITEMS.map((it) => [it.id, it]));

/** The custom item an inventory item is (by catalogue id). */
export function customItem(item: Pick<Item, 'itemId'> | string | undefined): OceanAbyssItem | undefined {
  const id = typeof item === 'string' ? item : item?.itemId;
  return id ? CUSTOM_BY_ID.get(id) : undefined;
}

const slug = (s: string) =>
  s
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

const RARITY: Record<OceanAbyssItem['rarity'], Rarity> = { Common: 'common', Uncommon: 'uncommon', Rare: 'rare', 'Very Rare': 'veryRare', Legendary: 'legendary', Artifact: 'artifact' };

function category(it: OceanAbyssItem): ItemCategory {
  if (it.weapon) return 'weapon';
  if (it.armor) return 'armor';
  return /^ring\b/i.test(it.type) ? 'ring' : 'wondrous';
}

/** "a naga" → only nagas may attune; "a spellcaster" → spellcasters. The words stay as written. */
function attunementRule(it: OceanAbyssItem): AttunementRule | undefined {
  if (!it.attunement.required) return undefined;
  const by = it.attunement.by?.trim();
  if (!by) return true;
  if (/spellcaster/i.test(by)) return { spellcaster: true, text: by };
  return { species: [slug(by.replace(/^(a|an)\s+/i, ''))], text: by };
}

function propertyLine(p: ItemProperty): string {
  const proposal = p.status === 'proposal' ? ' (proposal, not a rule yet)' : '';
  const table = p.table?.length ? `\n${p.table.map((r) => `${r.roll}. ${r.text}`).join('\n')}` : '';
  return `${p.name}${proposal}. ${p.text}${table}`;
}

/** The text the app shows for the item: what it does, then its curse. */
export function customItemText(it: OceanAbyssItem): string {
  const parts = [it.appearance ?? '', ...it.properties.map(propertyLine)];
  if (it.curse?.length) parts.push(`Curse.\n${it.curse.map(propertyLine).join('\n')}`);
  return parts.filter(Boolean).join('\n\n');
}

const AT_WILL = /at will/i;

/** How many times a day a property can be used: its "uses" ("2"), or the spell's ("2/day"). */
function timesPerDay(p: ItemProperty): number {
  const n = parseInt(p.uses ?? p.spell?.uses ?? '', 10);
  return Number.isFinite(n) ? n : 1;
}

/**
 * The catalogue entry for one custom item: the app's own ItemDef, so equipping, attunement, the
 * weapon's attack, armor AC and item spells all work as for any other magic item.
 */
export function toItemDef(it: OceanAbyssItem): ItemDef {
  const spellProps = [...it.properties, ...(it.curse ?? [])].filter((p) => p.spell && p.status !== 'proposal');
  // A spell cast more than once a day ("uses": "2", the Ring of Shield) runs on charges; the others stay
  // once a day (or at will).
  const charged = spellProps.find((p) => !AT_WILL.test(p.spell!.uses) && timesPerDay(p) > 1);
  const spells = spellProps.map((p) =>
    AT_WILL.test(p.spell!.uses) ? { id: slug(p.spell!.spell), atWill: true } : p === charged ? { id: slug(p.spell!.spell), cost: 1 } : { id: slug(p.spell!.spell), ...(charged ? { perDay: true } : {}) },
  );
  const charges = charged ? { max: timesPerDay(charged), recharge: charged.recharge === 'longRest' || charged.recharge === 'shortRest' ? charged.recharge : ('dawn' as const) } : undefined;
  const damageType = it.weapon?.damage.type.toLowerCase();
  return {
    id: it.id,
    name: it.name,
    source: it.source === 'homebrew' ? 'oceanAbyss' : slug(it.source),
    category: category(it),
    rarity: RARITY[it.rarity],
    attunement: attunementRule(it),
    ...(it.weapon ? { baseItem: { kind: 'weapon' as const, options: [slug(it.weapon.base)] } } : {}),
    ...(it.armor ? { baseItem: { kind: 'armor' as const, options: [slug(it.armor.base)] } } : {}),
    ...(spells.length ? { spells } : {}),
    ...(charges ? { charges } : {}),
    effects: {
      ...(it.weapon?.bonus || it.armor?.bonus ? { bonus: it.weapon?.bonus ?? it.armor?.bonus } : {}),
      ...(damageType && !['piercing', 'slashing', 'bludgeoning'].includes(damageType) ? { damageType: damageType as never } : {}),
    },
    text: customItemText(it),
  };
}

/**
 * Counters the item's own shots are paid with (the Quiver of Elements' elemental arrows). These are
 * arrows, so the app keeps them as real ammunition inside the item, not as a number.
 */
export function ammoCounters(it: OceanAbyssItem | undefined): ItemCounter[] {
  if (!it) return [];
  const ids = new Set((it.shotOptions ?? []).filter((o) => o.cost && (o.cost.item ?? it.id) === it.id).map((o) => o.cost!.counter));
  return (it.counters ?? []).filter((k) => ids.has(k.id));
}

/** The catalogue entry for those arrows: ammunition any bow can fire, used up hit or miss. */
export function ammoDef(it: OceanAbyssItem, counter: ItemCounter): ItemDef {
  const uses = it.properties.filter((p) => p.cost?.counter === counter.id && p.status !== 'proposal').map((p) => `${p.name}. ${p.text}`);
  return {
    id: counter.id,
    name: counter.label,
    source: 'oceanAbyss',
    category: 'ammunition',
    rarity: RARITY[it.rarity],
    effects: { usedUp: true },
    text: [`Made by the ${it.name}${counter.max !== undefined ? `, which holds at most ${counter.max}` : ''}.`, ...uses, 'Any bow can fire it, in the quiver or not. Used up hit or miss, so none are recovered.'].join('\n\n'),
  };
}

/** Catalogue entries for the homebrew items, and for the ammunition they make. */
export function customItemDefs(): ItemDef[] {
  return CUSTOM_ITEMS.flatMap((it) => [toItemDef(it), ...ammoCounters(it).map((k) => ammoDef(it, k))]);
}

/**
 * Characters saved before the arrows were ammunition kept them as a number on the quiver: turn that
 * number into arrows inside the quiver. Returns the same list when there is nothing to move.
 */
export function ammoFromCounters(inventory: Item[], makeId: () => string): Item[] {
  let out = inventory;
  for (const box of inventory) {
    const def = customItem(box);
    for (const k of ammoCounters(def)) {
      const n = box.counters?.[k.id];
      if (n === undefined) continue;
      const { [k.id]: _gone, ...rest } = box.counters!;
      out = out.map((i) => (i.id === box.id ? { ...i, counters: Object.keys(rest).length ? rest : undefined } : i));
      if (n > 0) out = [...out, ammoItem(k, box.id, n, makeId())];
    }
  }
  return out;
}

/** A stack of arrows made by an item, kept inside it. */
export function ammoItem(counter: ItemCounter, boxId: string, quantity: number, id: string): Item {
  return { id, itemId: counter.id, name: counter.label, kind: 'consumable', quantity, weight: 0, equipped: false, requiresAttunement: false, attuned: false, notes: '', containerId: boxId, madeBy: boxId };
}

/** Counters that start at a number; those without `start` wait for the player (or GM) to type one. */
export function startCounters(it: OceanAbyssItem | undefined): Record<string, number> | undefined {
  if (!it) return undefined;
  const entries = (it.counters ?? []).filter((c) => c.start !== undefined).map((c) => [c.id, c.start!] as const);
  return entries.length ? Object.fromEntries(entries) : undefined;
}
