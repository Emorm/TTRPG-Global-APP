/**
 * Every 2024 spell on the character's class lists, for printing: a caster gets a card for each
 * spell of every level (a level 9 Cleric still sees True Resurrection), not only the ones prepared,
 * so the sheet works for any day's preparation. The expansions the table uses (World of Warcraft,
 * Arcana Unleashed, Heroes of Faerûn, Eberron, D&D Beyond Drops, Ravenloft…) are included, each card
 * saying where it comes from; 2014 books and playtest material are not.
 */
import { BUILT_IN_PACKS } from '../content';
import { offSources, spellFields, spellsOnList, type Library } from '../rules/builder';
import type { Character, Spell } from '../rules';

/** The core rules: their cards need no source line. */
const CORE = new Set(['srd', 'phb2024']);
/** Left out of the class lists: the 2014 books and Unearthed Arcana playtests. */
const leftOut = (source: string) => source.endsWith('2014') || source === 'ua';
/** When two sources have a spell of the same name, the first of these wins. */
const RANK = ['phb2024', 'srd', 'oceanAbyss'];
const rank = (source: string) => (RANK.includes(source) ? RANK.indexOf(source) : RANK.length);

const PACK_NAMES: Record<string, string> = Object.fromEntries(BUILT_IN_PACKS.map((p) => [p.id, p.name]));

/** Class-list spells (level 1–9) the character doesn't already have, as unprepared sheet spells. */
export function classListSpells(ch: Character, lib: Library): Spell[] {
  const off = new Set(offSources(ch.build, lib));
  const key = (name: string) => name.trim().toLowerCase();
  const have = new Set(ch.spells.flatMap((s) => [s.spellId ?? s.id, key(s.name)]));
  const out = new Map<string, { source: string; spell: Spell }>();
  for (const cl of ch.classes ?? []) {
    const list = lib.classes[cl.classId]?.spellcasting?.list;
    if (!list) continue;
    for (const def of spellsOnList(lib, list, 1, 9)) {
      if (leftOut(def.source) || off.has(def.source) || have.has(def.id) || have.has(key(def.name))) continue;
      const k = key(def.name);
      const known = out.get(k);
      if (known && rank(known.source) <= rank(def.source)) continue;
      const from = CORE.has(def.source) ? undefined : (PACK_NAMES[def.source] ?? def.source);
      out.set(k, { source: def.source, spell: { ...spellFields(def), id: `list:${def.id}`, classId: cl.classId, prepared: false, notes: def.text, origin: 'class', ...(from ? { from } : {}) } as Spell });
    }
  }
  return [...out.values()].map((x) => x.spell).sort((a, b) => a.level - b.level || a.name.localeCompare(b.name));
}
