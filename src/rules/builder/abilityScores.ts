/**
 * Ability score generation (Standard Array, Point Buy, rolling) and the background's ability increase.
 *
 * The 2024 background rule: increase one of the background's three abilities by 2 and a DIFFERENT one
 * by 1, or all three by 1. No other split is legal (D&D Beyond lets you stack one ability; we don't).
 */
import { roll, type Rng } from '../dice';
import { ABILITIES, type Ability, type AbilityScores } from '../types';

export const STANDARD_ARRAY = [15, 14, 13, 12, 10, 8] as const;

/** Point Buy: cost of each score from 8 to 15. */
export const POINT_BUY_COST: Record<number, number> = { 8: 0, 9: 1, 10: 2, 11: 3, 12: 4, 13: 5, 14: 7, 15: 9 };
export const POINT_BUY_BUDGET = 27;
export const POINT_BUY_MIN = 8;
export const POINT_BUY_MAX = 15;

export type AbilityMethod = 'standard' | 'pointBuy' | 'manual';

export function pointBuySpent(scores: AbilityScores): number {
  return ABILITIES.reduce((sum, a) => sum + (POINT_BUY_COST[scores[a]] ?? Infinity), 0);
}

/** Can this score go up by one under Point Buy? */
export function canRaisePointBuy(scores: AbilityScores, a: Ability, budget = POINT_BUY_BUDGET, max = POINT_BUY_MAX): boolean {
  const next = scores[a] + 1;
  if (next > max) return false;
  return pointBuySpent({ ...scores, [a]: next }) <= budget;
}

export function validPointBuy(scores: AbilityScores, budget = POINT_BUY_BUDGET, max = POINT_BUY_MAX): boolean {
  return ABILITIES.every((a) => scores[a] >= POINT_BUY_MIN && scores[a] <= max) && pointBuySpent(scores) <= budget;
}

/** Each Standard Array value used exactly once. */
export function validStandardArray(scores: AbilityScores): boolean {
  const used = ABILITIES.map((a) => scores[a]).sort((x, y) => y - x);
  return used.every((v, i) => v === STANDARD_ARRAY[i]);
}

/** 4d6, drop the lowest. */
export function rollAbilityScore(rng?: Rng): number {
  return roll('4d6kh3', rng).total;
}

export type BackgroundBonus = Partial<Record<Ability, number>>;

/** Why a background increase isn't legal, or undefined if it is (an empty bonus is "not chosen yet"). */
export type BonusProblem = 'notInBackground' | 'badSplit';

export function backgroundBonusProblem(bonus: BackgroundBonus, allowed: readonly Ability[]): BonusProblem | undefined {
  const entries = ABILITIES.map((a) => [a, bonus[a] ?? 0] as const).filter(([, v]) => v !== 0);
  if (entries.some(([a]) => !allowed.includes(a))) return 'notInBackground';
  const values = entries.map(([, v]) => v).sort((x, y) => y - x);
  const ok =
    values.length === 0 ||
    (values.length === 2 && values[0] === 2 && values[1] === 1) ||
    (values.length === 3 && values.every((v) => v === 1)) ||
    // Partial picks while the player is still choosing.
    (values.length === 1 && (values[0] === 2 || values[0] === 1)) ||
    (values.length === 2 && values[0] === 1 && values[1] === 1);
  return ok ? undefined : 'badSplit';
}

/** A complete, legal background increase (+2/+1 or +1/+1/+1). */
export function backgroundBonusComplete(bonus: BackgroundBonus, allowed: readonly Ability[]): boolean {
  if (backgroundBonusProblem(bonus, allowed)) return false;
  const total = ABILITIES.reduce((s, a) => s + (bonus[a] ?? 0), 0);
  return total === 3;
}

/**
 * Set one ability's background increase to 0, 1 or 2 and keep the whole thing legal: choosing +2 for
 * one ability clears any other +2 and any third +1; the result never repeats an ability.
 */
export function setBackgroundBonus(bonus: BackgroundBonus, allowed: readonly Ability[], a: Ability, value: 0 | 1 | 2): BackgroundBonus {
  if (!allowed.includes(a)) return bonus;
  const next: BackgroundBonus = {};
  for (const x of allowed) if (x !== a && bonus[x]) next[x] = bonus[x];
  if (value === 0) return next;
  if (value === 2) {
    // +2 here: at most one other ability keeps a +1.
    const others = allowed.filter((x) => x !== a && next[x]);
    const keep = others.find((x) => next[x] === 1) ?? others[0];
    return keep ? { [a]: 2, [keep]: 1 } : { [a]: 2 };
  }
  // +1 here: fine alongside other +1s, or alongside a single +2 (then no other +1 may stay).
  const result: BackgroundBonus = { ...next, [a]: 1 };
  if (allowed.some((x) => result[x] === 2)) {
    for (const x of allowed) if (x !== a && result[x] === 1) delete result[x];
  }
  return result;
}

export const MAX_SCORE = 20;

/** Manual / rolled scores: 4d6-drop-lowest gives 3–18 before any increase. */
export const MANUAL_MIN = 3;
export const MANUAL_MAX = 18;

/** Whether the base scores are legal for the chosen method. */
export function baseScoresValid(method: 'standard' | 'pointBuy' | 'manual', base: AbilityScores): boolean {
  if (method === 'standard') return validStandardArray(base);
  if (method === 'pointBuy') return validPointBuy(base);
  return (Object.values(base) as number[]).every((v) => Number.isInteger(v) && v >= MANUAL_MIN && v <= MANUAL_MAX);
}
