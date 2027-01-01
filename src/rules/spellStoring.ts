import type { ItemDef, SpellDef } from '../content/types';
import { abilityModifier, pbOf } from './abilities';
import { focusClasses } from './components';
import { findItemDef, type ItemLib } from './items';
import { castTimeKind, materialOf } from './spellInfo';
import type { Character, Feature, Item } from './types';

/**
 * Artificer 11, Spell-Storing Item (2024): after a Long Rest, store a level 1–3 Artificer spell that
 * takes an action and consumes no Material component in a Simple or Martial weapon or a Spellcasting
 * Focus. Whoever holds it can cast the spell (a Magic action, once per turn) with the Artificer's
 * spellcasting numbers, 2 × INT modifier times (minimum 2), or until another spell is stored.
 */

export const spellStoringFeature = (c: Pick<Character, 'features'>): Feature | undefined =>
  c.features.find((f) => /^Spell-Storing Item\b/i.test(f.name) && !!f.uses);

/** Spells that can be stored: Artificer list, level 1–3, cast with an action, no consumed material. */
export function storableSpells(spells: Record<string, SpellDef>): SpellDef[] {
  const all = Object.values(spells).filter(
    (s) => s.classes.includes('artificer') && s.level >= 1 && s.level <= 3 && castTimeKind(s.castingTime) === 'action' && !materialOf(s.components.m)?.consumed,
  );
  // One entry per spell: the 2024 version when there is one.
  const names = new Set(all.filter((s) => !/-2014$/.test(s.id)).map((s) => s.name));
  return all.filter((s) => !/-2014$/.test(s.id) || !names.has(s.name.replace(/ \(2014\)$/, ''))).sort((a, b) => a.level - b.level || a.name.localeCompare(b.name));
}

/** Items the spell can go in: a Simple or Martial weapon, or a Spellcasting Focus. */
export function canStoreIn(item: Item, def: ItemDef | undefined, base?: ItemDef): boolean {
  if (item.quantity <= 0) return false;
  return !!(def?.weapon || base?.weapon || item.pact || focusClasses(item, def));
}

export function storableItems(c: Character, lib: ItemLib): Item[] {
  return c.inventory.filter((i) => canStoreIn(i, findItemDef(lib, i), i.baseItemId ? lib.items[i.baseItemId] : undefined));
}

/** The Artificer's numbers for the stored spell (INT-based, whoever holds the item). */
export function storedSpellNumbers(c: Character): { dc: number; attack: number } {
  const mod = abilityModifier(c.abilities.int);
  return { dc: 8 + pbOf(c) + mod, attack: pbOf(c) + mod };
}

/** Store a spell in an item: the uses start over (a new spell replaces the old one). */
export function storeSpell(c: Character, lib: ItemLib & { spells: Record<string, SpellDef> }, itemId: string, spellId: string): Character | undefined {
  const f = spellStoringFeature(c);
  const item = c.inventory.find((i) => i.id === itemId);
  if (!f || !item || !storableItems(c, lib).some((i) => i.id === itemId)) return undefined;
  if (!storableSpells(lib.spells).some((s) => s.id === spellId)) return undefined;
  return {
    ...c,
    storedSpell: { itemId, spellId },
    features: c.features.map((x) => (x.id === f.id ? { ...x, uses: { ...x.uses!, used: 0 } } : x)),
    updatedAt: Date.now(),
  };
}

/** The stored spell and the item holding it, if both are still there. */
export function storedSpell(c: Character, spells: Record<string, SpellDef>): { spell: SpellDef; item: Item } | undefined {
  const s = c.storedSpell;
  const spell = s ? spells[s.spellId] : undefined;
  const item = s ? c.inventory.find((i) => i.id === s.itemId) : undefined;
  return spell && item ? { spell, item } : undefined;
}

/** Cast the stored spell once; when the last use is spent the magic is gone. */
export function castStoredSpell(c: Character, spells: Record<string, SpellDef>): Character | undefined {
  const f = spellStoringFeature(c);
  if (!f?.uses || f.uses.used >= f.uses.max || !storedSpell(c, spells)) return undefined;
  const used = f.uses.used + 1;
  return {
    ...c,
    storedSpell: used >= f.uses.max ? undefined : c.storedSpell,
    features: c.features.map((x) => (x.id === f.id ? { ...x, uses: { ...x.uses!, used } } : x)),
    updatedAt: Date.now(),
  };
}
