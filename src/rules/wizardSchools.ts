/**
 * Wizard school features that change numbers in play (2024, and the 2014 schools that work the same):
 * - Abjurer's Arcane Ward: raised by the first Abjuration spell cast with a slot after a Long Rest,
 *   it has Hit Points equal to twice your Wizard level + INT modifier (the feature's point pool) and
 *   takes damage before you. Later Abjuration spells cast with a slot, or a slot spent as a Bonus
 *   Action, restore twice the slot's level.
 * - Diviner's Expert Divination: casting a Divination spell with a level 2+ slot gives back one
 *   expended slot of a lower level (no higher than 5).
 * - Diviner's Portent: d20s rolled after a Long Rest (three with Greater Portent), each used once to
 *   replace a D20 Test.
 */
import { resolveItems, type ItemLib } from './items';
import type { Character, Feature, Spell } from './types';

const named = (c: Pick<Character, 'features'>, name: RegExp): Feature | undefined => c.features.find((f) => name.test(f.name.replace(/\s*\(2014\)$/, '')));

// ---- Arcane Ward ----

export function wardFeature(c: Pick<Character, 'features'>): Feature | undefined {
  const f = named(c, /^Arcane Ward$/);
  return f?.uses ? f : undefined;
}

/** The ward's Hit Points now and at most; undefined when the character has no Arcane Ward. */
export function wardHp(c: Pick<Character, 'features' | 'arcaneWard'>): { hp: number; max: number; up: boolean } | undefined {
  const f = wardFeature(c);
  if (!f?.uses) return undefined;
  const up = !!c.arcaneWard;
  return { hp: up ? Math.max(0, f.uses.max - f.uses.used) : 0, max: f.uses.max, up };
}

function setWardUsed(c: Character, used: number): Character {
  const f = wardFeature(c)!;
  return { ...c, features: c.features.map((x) => (x.id === f.id && x.uses ? { ...x, uses: { ...x.uses, used: Math.min(x.uses.max, Math.max(0, used)) } } : x)) };
}

/** The ward after an Abjuration spell with a slot (or a slot spent on it): raised at full, or healed by 2 × the slot level. */
export function feedWard(c: Character, slotLevel: number): { character: Character; raised: boolean; restored: number } | undefined {
  const f = wardFeature(c);
  if (!f?.uses) return undefined;
  if (!c.arcaneWard) return { character: { ...setWardUsed(c, 0), arcaneWard: true, updatedAt: Date.now() }, raised: true, restored: 0 };
  const restored = Math.min(f.uses.used, 2 * slotLevel);
  return { character: { ...setWardUsed(c, f.uses.used - restored), updatedAt: Date.now() }, raised: false, restored };
}

/** Spend a spell slot as a Bonus Action to restore the (already raised) ward. */
export function spendSlotOnWard(c: Character, slotLevel: number): Character | undefined {
  if (!c.arcaneWard || !wardFeature(c)) return undefined;
  const used = [...c.slotsUsed];
  while (used.length < slotLevel) used.push(0);
  used[slotLevel - 1] += 1;
  return feedWard({ ...c, slotsUsed: used }, slotLevel)?.character;
}

/** Damage (after Resistances and Vulnerabilities) split between the ward and you. */
export function wardAbsorb(c: Character, damage: number): { character: Character; absorbed: number; rest: number } {
  const w = wardHp(c);
  if (!w?.up || w.hp <= 0 || damage <= 0) return { character: c, absorbed: 0, rest: damage };
  const absorbed = Math.min(w.hp, damage);
  const f = wardFeature(c)!;
  return { character: { ...setWardUsed(c, f.uses!.used + absorbed), updatedAt: Date.now() }, absorbed, rest: damage - absorbed };
}

/**
 * Damage can't break Concentration on this spell: a Conjuration spell with Focused Conjuration
 * (Conjurer, 2014 School of Conjuration), Faerie Fire with Guided Precision (Cartographer).
 */
export function keepsConcentrationBySchool(c: Pick<Character, 'concentration' | 'features' | 'spells'>): boolean {
  const id = c.concentration?.spellId;
  if (!id) return false;
  const s = c.spells.find((x) => x.id === id || x.spellId === id);
  if (!s) return false;
  if ((s.school ?? '').toLowerCase() === 'conjuration' && c.features.some((f) => f.name === 'Focused Conjuration')) return true;
  return /^faerie-fire/.test(s.spellId ?? '') && c.features.some((f) => f.name === 'Guided Precision' && /Faerie Fire/.test(f.description ?? ''));
}

// ---- Casting hooks ----

export type SchoolCastEvent = { type: 'wardRaised'; hp: number } | { type: 'wardRestored'; amount: number; hp: number } | { type: 'slotRegained'; level: number };

/** What a spell cast with a slot does for the Wizard's school features. */
export function afterSchoolCast(c: Character, spell: Pick<Spell, 'school' | 'level'>, slotLevel: number | undefined): { character: Character; events: SchoolCastEvent[] } {
  let next = c;
  const events: SchoolCastEvent[] = [];
  if (!slotLevel || spell.level === 0) return { character: c, events };
  const school = (spell.school ?? '').toLowerCase();
  if (school === 'abjuration') {
    const fed = feedWard(next, slotLevel);
    if (fed) {
      next = fed.character;
      const hp = wardHp(next)!.hp;
      if (fed.raised) events.push({ type: 'wardRaised', hp });
      else if (fed.restored) events.push({ type: 'wardRestored', amount: fed.restored, hp });
    }
  }
  if (school === 'divination' && slotLevel >= 2 && named(next, /^Expert Divination$/)) {
    // The highest expended slot below the one used, no higher than 5.
    for (let lvl = Math.min(slotLevel - 1, 5); lvl >= 1; lvl--) {
      if ((next.slotsUsed[lvl - 1] ?? 0) > 0) {
        const used = [...next.slotsUsed];
        used[lvl - 1] -= 1;
        next = { ...next, slotsUsed: used };
        events.push({ type: 'slotRegained', level: lvl });
        break;
      }
    }
  }
  return { character: next, events };
}

// ---- Bladesong ----

/** Bladesong starts only without armor and without a Shield. */
export function bladesongBlocked(c: Character, lib: ItemLib, featureName: string): boolean {
  if (!/^Bladesong\b/.test(featureName)) return false;
  return resolveItems(c, lib).some((r) => r.item.equipped && !!r.armor);
}

// ---- Portent ----

/** How many Portent dice a Long Rest gives: 2, or 3 with Greater Portent; 0 without Portent. */
export function portentDice(c: Pick<Character, 'features'>): number {
  if (!named(c, /^Portent$/)) return 0;
  return named(c, /^Greater Portent$/) ? 3 : 2;
}

/** Roll the day's Portent dice (after a Long Rest). */
export function rollPortent(c: Character, rng: () => number = Math.random): Character {
  const n = portentDice(c);
  if (!n) return c;
  return { ...c, portent: Array.from({ length: n }, () => 1 + Math.floor(rng() * 20)), updatedAt: Date.now() };
}

/** Use one Portent number (by its position): it replaces a D20 Test and is gone. */
export function spendPortent(c: Character, index: number): Character {
  if (!c.portent || index < 0 || index >= c.portent.length) return c;
  return { ...c, portent: c.portent.filter((_, i) => i !== index), updatedAt: Date.now() };
}
