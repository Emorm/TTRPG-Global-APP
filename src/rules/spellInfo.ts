import { spellBook } from '../content/sources';

/** Spell tags (components, material cost, Concentration, Ritual, casting time) and the filters built on them. */

export interface Material {
  text: string;
  /** The smallest value the material must have, in GP. */
  gp?: number;
  /** The spell uses the material up. */
  consumed: boolean;
}

/** Reads a material component like "a diamond worth 300+ GP, consumed". */
export function materialOf(m?: string | boolean): Material | undefined {
  if (!m || typeof m !== 'string') return undefined;
  const cost = /([\d,]+)\+?\s*GP/i.exec(m);
  return { text: m, gp: cost ? Number(cost[1].replace(/,/g, '')) : undefined, consumed: /consum/i.test(m) };
}

export type CastTime = 'action' | 'bonus' | 'reaction' | 'longer';

/** What a casting time costs on your turn: an action, a bonus action, a reaction, or a minute or more. */
export function castTimeKind(castingTime?: string): CastTime {
  const s = (castingTime ?? '').toLowerCase();
  if (s.startsWith('bonus')) return 'bonus';
  if (s.startsWith('reaction')) return 'reaction';
  if (/minute|hour|round/.test(s)) return 'longer';
  return 'action';
}

export interface SpellLike {
  source: string;
  school: string;
  castingTime: string;
  components: { v: boolean; s: boolean; m?: string };
  concentration: boolean;
  ritual: boolean;
}

export interface SpellFilter {
  time?: CastTime;
  concentration?: boolean;
  ritual?: boolean;
  /** Hide spells whose material has a GP cost. */
  noCost?: boolean;
  /** Hide spells with a Verbal component (e.g. while silenced or gagged). */
  noVerbal?: boolean;
  book?: string;
  school?: string;
}

export function matchesSpellFilter(s: SpellLike, f: SpellFilter): boolean {
  if (f.time && castTimeKind(s.castingTime) !== f.time) return false;
  if (f.concentration !== undefined && s.concentration !== f.concentration) return false;
  if (f.ritual && !s.ritual) return false;
  if (f.noCost && materialOf(s.components.m)?.gp) return false;
  if (f.noVerbal && s.components.v) return false;
  if (f.book && spellBook(s.source) !== spellBook(f.book)) return false;
  if (f.school && s.school !== f.school) return false;
  return true;
}

/** How many filters are set. */
export function filterCount(f: SpellFilter): number {
  return Object.values(f).filter((v) => v !== undefined && v !== false).length;
}
