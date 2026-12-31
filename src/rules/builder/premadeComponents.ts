/**
 * A premade character starts with the costly material components its spells need, one of each (a Cleric's
 * diamond for Revivify, a Wizard's pearl for Identify), so its spells work straight away. Its own spells
 * count, and for casters who prepare from their whole class list every list spell it can cast now.
 */
import { componentItemId, materialCost, materialNoun } from '../components';
import { itemFromDef } from '../items';
import { pactSlots, spellSlots } from '../spellcasting';
import type { Character } from '../types';
import { spellsOnList, type Library } from './library';

/** Classes that prepare from their whole list each day (2024). */
const WHOLE_LIST = new Set(['cleric', 'druid', 'paladin', 'ranger', 'artificer']);

export function withPremadeComponents(ch: Character, lib: Library): Character {
  if (!ch.premade) return ch;
  const top = Math.max(spellSlots(ch).length, pactSlots(ch).count ? pactSlots(ch).level : 0);
  const fromList = (ch.classes ?? [])
    .filter((c) => WHOLE_LIST.has(c.classId))
    .flatMap((c) => spellsOnList(lib, lib.classes[c.classId]?.spellcasting?.list, 1, top))
    .filter((d) => d.source === 'srd' || d.source === 'phb2024');
  const own = ch.spells.map((s) => (s.spellId ? lib.spells[s.spellId] : undefined)).filter((d) => !!d);
  const have = new Set(ch.inventory.map((i) => i.itemId));
  const added = [];
  for (const d of [...own, ...fromList]) {
    const text = d.components.m;
    if (!text || !(materialCost(text).gp && materialCost(text).gp! >= 1)) continue;
    // The component's own item, or the catalogue's item of that name worth enough (Ink, a Holy Symbol).
    const gp = materialCost(text).gp!;
    const noun = materialNoun(text);
    const def =
      lib.items[componentItemId(text)] ??
      Object.values(lib.items).find((x) => x.category !== 'component' && !x.rarity && (x.cost ?? 0) >= gp && x.name.replace(/\s*\(.*\)\s*$/, '').trim().toLowerCase() === noun);
    if (!def || have.has(def.id)) continue;
    have.add(def.id);
    added.push(itemFromDef(def));
  }
  return added.length ? { ...ch, inventory: [...ch.inventory, ...added] } : ch;
}
