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
  /** How to order the list (not a filter; it doesn't count in filterCount). */
  sort?: SpellSort;
}

/** Orders for spell lists: level then A–Z (the default), A–Z, highest level first, school, rituals or Concentration first. */
export const SPELL_SORTS = ['level', 'name', 'levelDesc', 'school', 'ritual', 'concentration'] as const;
export type SpellSort = (typeof SPELL_SORTS)[number];

export interface SpellSortKey {
  name: string;
  level: number;
  school?: string;
  ritual?: boolean;
  concentration?: boolean;
}

/**
 * A sorted copy of `items` (`get` gives each one's spell facts; items without any go last, in their
 * order). Ties fall back to level, then name, so every order is stable and predictable.
 */
export function sortSpells<T>(items: readonly T[], get: (x: T) => SpellSortKey | undefined, sort: SpellSort = 'level', locale?: string): T[] {
  const byName = (a: SpellSortKey, b: SpellSortKey) => a.name.localeCompare(b.name, locale);
  const byLevel = (a: SpellSortKey, b: SpellSortKey) => a.level - b.level || byName(a, b);
  const cmp: Record<SpellSort, (a: SpellSortKey, b: SpellSortKey) => number> = {
    level: byLevel,
    name: (a, b) => byName(a, b) || a.level - b.level,
    levelDesc: (a, b) => b.level - a.level || byName(a, b),
    school: (a, b) => (a.school ?? '').localeCompare(b.school ?? '') || byLevel(a, b),
    ritual: (a, b) => Number(!!b.ritual) - Number(!!a.ritual) || byLevel(a, b),
    concentration: (a, b) => Number(!!b.concentration) - Number(!!a.concentration) || byLevel(a, b),
  };
  const keyed = items.map((x, i) => ({ x, i, k: get(x) }));
  keyed.sort((a, b) => (a.k && b.k ? cmp[sort](a.k, b.k) : a.k ? -1 : b.k ? 1 : 0) || a.i - b.i);
  return keyed.map((e) => e.x);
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
  // "No Concentration" is a set filter (false), but the order isn't one.
  return Object.entries(f).filter(([k, v]) => k !== 'sort' && v !== undefined && (v !== false || k === 'concentration')).length;
}
