/**
 * Every 2024 spell on the character's class lists, for printing: a caster gets a card for each
 * spell of every level (a level 9 Cleric still sees True Resurrection), not only the ones prepared,
 * so the sheet works for any day's preparation.
 */
import { offSources, spellFields, spellsOnList, type Library } from '../rules/builder';
import type { Character, Spell } from '../rules';

/** The 2024 rules and the table's own campaign spells. */
const SOURCES = new Set(['srd', 'phb2024', 'oceanAbyss']);

/** Class-list spells (level 1–9) the character doesn't already have, as unprepared sheet spells. */
export function classListSpells(ch: Character, lib: Library): Spell[] {
  const off = new Set(offSources(ch.build, lib));
  const have = new Set(ch.spells.map((s) => s.spellId ?? s.id));
  const out = new Map<string, Spell>();
  for (const cl of ch.classes ?? []) {
    const list = lib.classes[cl.classId]?.spellcasting?.list;
    if (!list) continue;
    for (const def of spellsOnList(lib, list, 1, 9)) {
      if (!SOURCES.has(def.source) || off.has(def.source) || have.has(def.id) || out.has(def.id)) continue;
      out.set(def.id, { ...spellFields(def), id: `list:${def.id}`, classId: cl.classId, prepared: false, notes: def.text, origin: 'class' } as Spell);
    }
  }
  return [...out.values()].sort((a, b) => a.level - b.level || a.name.localeCompare(b.name));
}
