/**
 * The Ocean Abyss custom items as catalogue entries (ItemDef). Kept apart from customItems.ts and
 * free of other rule imports, so the Ocean Abyss content pack can use it without an import cycle.
 */
import type { ItemProperty, OceanAbyssItem } from '../../items/item';
import type { AttunementRule, ItemCategory, ItemDef, Rarity } from '../content/types';
import type { Item } from './types';
import { OCEAN_ABYSS_ITEMS } from '../content/oceanAbyssItems';

export const CUSTOM_ITEMS: readonly OceanAbyssItem[] = OCEAN_ABYSS_ITEMS.items;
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

/**
 * The catalogue entry for one custom item: the app's own ItemDef, so equipping, attunement, the
 * weapon's attack, armor AC and item spells all work as for any other magic item.
 */
export function toItemDef(it: OceanAbyssItem): ItemDef {
  const spells = [...it.properties, ...(it.curse ?? [])]
    .filter((p) => p.spell && p.status !== 'proposal')
    .map((p) => ({ id: slug(p.spell!.spell), ...(AT_WILL.test(p.spell!.uses) ? { atWill: true } : {}) }));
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
    effects: {
      ...(it.weapon?.bonus || it.armor?.bonus ? { bonus: it.weapon?.bonus ?? it.armor?.bonus } : {}),
      ...(damageType && !['piercing', 'slashing', 'bludgeoning'].includes(damageType) ? { damageType: damageType as never } : {}),
    },
    text: customItemText(it),
  };
}

/**
 * Catalogue entries for the homebrew items. An official item (the DMG's Energy Bow) is already in the
 * catalogue under the same id and keeps that entry: the custom data only adds its shot picker.
 */
export function customItemDefs(): ItemDef[] {
  return CUSTOM_ITEMS.filter((it) => it.source === 'homebrew').map(toItemDef);
}

/** Counters that start at a number; those without `start` wait for the player (or GM) to type one. */
export function startCounters(it: OceanAbyssItem | undefined): Record<string, number> | undefined {
  if (!it) return undefined;
  const entries = (it.counters ?? []).filter((c) => c.start !== undefined).map((c) => [c.id, c.start!] as const);
  return entries.length ? Object.fromEntries(entries) : undefined;
}
