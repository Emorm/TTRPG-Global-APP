import type { SpellDef, SpellSchool } from '../content/types';
import type { Item } from './types';

/**
 * Enspelled Armor, Staff and Weapon (DMG 2024): the item holds one spell, picked when it is made, and
 * casts it for 1 charge with the item's own save DC and attack bonus, which depend on the spell's level.
 */
export interface EnspelledRule {
  /** Schools the spell may come from; undefined = any. */
  schools?: SpellSchool[];
  /** The highest spell level at this rarity. */
  maxLevel: number;
  /** The lowest spell level at this rarity (the uncommon one also takes cantrips). */
  minLevel: number;
}

const BANDS: Record<string, { minLevel: number; maxLevel: number }> = {
  uncommon: { minLevel: 0, maxLevel: 1 },
  rare: { minLevel: 2, maxLevel: 3 },
  'very-rare': { minLevel: 4, maxLevel: 5 },
  legendary: { minLevel: 6, maxLevel: 8 },
};

const SCHOOLS: Record<string, SpellSchool[] | undefined> = {
  armor: ['abjuration', 'illusion'],
  weapon: ['conjuration', 'divination', 'evocation', 'necromancy', 'transmutation'],
  staff: undefined,
};

/** The rule for an Enspelled item id ('enspelled-staff-rare'), or undefined for any other item. */
export function enspelledRule(itemId: string | undefined): EnspelledRule | undefined {
  const m = /^enspelled-(armor|staff|weapon)-(uncommon|rare|very-rare|legendary)$/.exec(itemId ?? '');
  if (!m) return undefined;
  return { schools: SCHOOLS[m[1]], ...BANDS[m[2]] };
}

/** Save DC and attack bonus by the stored spell's level (cantrip or level 1–2: 13/+5 … level 7–8: 18/+10). */
export function enspelledNumbers(level: number): { dc: number; atk: number } {
  if (level <= 2) return { dc: 13, atk: 5 };
  if (level <= 4) return { dc: 15, atk: 7 };
  if (level <= 6) return { dc: 17, atk: 9 };
  return { dc: 18, atk: 10 };
}

/** The spells this item may hold, by name. 2014 copies are left out when the 2024 spell exists. */
export function enspelledChoices(spells: Record<string, SpellDef>, rule: EnspelledRule): SpellDef[] {
  return Object.values(spells)
    .filter((s) => s.level >= rule.minLevel && s.level <= rule.maxLevel && (!rule.schools || rule.schools.includes(s.school)))
    .filter((s) => { const base = s.id.replace(/-(?:ua)?2014$/, ''); return base === s.id || !spells[base]; })
    .sort((a, b) => a.name.localeCompare(b.name));
}

/** The spell stored in an Enspelled item, when one was picked and it fits the item. */
export function enspelledSpell(spells: Record<string, SpellDef>, item: Pick<Item, 'itemId' | 'enspelledSpellId'>): SpellDef | undefined {
  const rule = enspelledRule(item.itemId);
  const s = item.enspelledSpellId ? spells[item.enspelledSpellId] : undefined;
  if (!rule || !s || s.level < rule.minLevel || s.level > rule.maxLevel || (rule.schools && !rule.schools.includes(s.school))) return undefined;
  return s;
}
