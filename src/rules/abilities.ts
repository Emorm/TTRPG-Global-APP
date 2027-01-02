import { spellClassOf, sumMods } from './modifiers';
import { ABILITIES, type Ability, type AbilityScores, type Character } from './types';

export function abilityModifier(score: number): number {
  return Math.floor((score - 10) / 2);
}

export function formatModifier(mod: number): string {
  return mod >= 0 ? `+${mod}` : `${mod}`;
}

export function proficiencyBonus(level: number): number {
  const clamped = Math.min(Math.max(Math.floor(level), 1), 20);
  return 2 + Math.floor((clamped - 1) / 4);
}

/** The character's Proficiency Bonus: by level, plus what items add (Ioun Stone of Mastery: +1). */
export function pbOf(c: Pick<Character, 'level' | 'itemEffects'>): number {
  return proficiencyBonus(c.level) + (c.itemEffects?.pb ?? 0);
}

/** Default spellcasting ability per SRD class. Missing = not a spellcaster. */
export const CLASS_SPELLCASTING: Record<string, Ability | undefined> = {
  bard: 'cha',
  cleric: 'wis',
  druid: 'wis',
  paladin: 'cha',
  ranger: 'wis',
  sorcerer: 'cha',
  warlock: 'cha',
  wizard: 'int',
};

export function spellcastingAbility(c: Pick<Character, 'className' | 'spellcastingAbility'>): Ability | undefined {
  return c.spellcastingAbility ?? CLASS_SPELLCASTING[c.className.trim().toLowerCase()];
}

export function spellSaveDC(c: Character): number | undefined {
  const ability = spellcastingAbility(c);
  if (!ability) return undefined;
  return 8 + pbOf(c) + abilityModifier(c.abilities[ability]) + (c.itemEffects?.spellDc ?? 0) + sumMods(c, 'spellDc', { spellClass: spellClassOf(c) }).flat;
}

export function spellAttackBonus(c: Character): number | undefined {
  const ability = spellcastingAbility(c);
  if (!ability) return undefined;
  return pbOf(c) + abilityModifier(c.abilities[ability]) + (c.itemEffects?.spellAttack ?? 0) + sumMods(c, 'spellAttack', { spellClass: spellClassOf(c) }).flat;
}

/** One line of the spell save DC or spell attack bonus, for "how is this worked out". */
export interface SpellNumberPart {
  kind: 'base' | 'pb' | 'ability' | 'items' | 'other';
  value: number;
  ability?: Ability;
}

/** The lines that add up to the spell save DC (8 + PB + ability) or the spell attack bonus (PB + ability). */
export function spellNumberParts(c: Character, which: 'dc' | 'attack'): SpellNumberPart[] {
  const ability = spellcastingAbility(c);
  if (!ability) return [];
  const items = which === 'dc' ? (c.itemEffects?.spellDc ?? 0) : (c.itemEffects?.spellAttack ?? 0);
  const other = sumMods(c, which === 'dc' ? 'spellDc' : 'spellAttack', { spellClass: spellClassOf(c) }).flat;
  const parts: SpellNumberPart[] = [
    ...(which === 'dc' ? [{ kind: 'base' as const, value: 8 }] : []),
    { kind: 'pb', value: pbOf(c) },
    { kind: 'ability', value: abilityModifier(c.abilities[ability]), ability },
  ];
  if (items) parts.push({ kind: 'items', value: items });
  if (other) parts.push({ kind: 'other', value: other });
  return parts;
}

// ---- Point buy (2024 PHB / SRD 5.2.1): 27 points, scores 8–15 before background bonuses ----

export const POINT_BUY_BUDGET = 27;
const POINT_BUY_COST: Record<number, number> = { 8: 0, 9: 1, 10: 2, 11: 3, 12: 4, 13: 5, 14: 7, 15: 9 };

export function pointBuyCost(scores: AbilityScores): number | undefined {
  let total = 0;
  for (const a of ABILITIES) {
    const cost = POINT_BUY_COST[scores[a]];
    if (cost === undefined) return undefined; // score outside 8–15
    total += cost;
  }
  return total;
}

/** Background bonus: +2 and +1 to two different abilities, or +1 to three different ones. */
export type BackgroundBonus =
  | { kind: 'plus2plus1'; plus2: Ability; plus1: Ability }
  | { kind: 'plus1x3'; abilities: [Ability, Ability, Ability] };

export function applyBackgroundBonus(base: AbilityScores, bonus: BackgroundBonus): AbilityScores {
  const out = { ...base };
  if (bonus.kind === 'plus2plus1') {
    out[bonus.plus2] += 2;
    out[bonus.plus1] += 1;
  } else {
    for (const a of bonus.abilities) out[a] += 1;
  }
  return out;
}

export type PointBuyProblem = 'scoreOutOfRange' | 'overBudget' | 'bonusSameAbility' | 'aboveMaxStartingScore';

export function validatePointBuy(
  base: AbilityScores,
  bonus: BackgroundBonus,
  maxStartingScore: number,
): PointBuyProblem[] {
  const problems: PointBuyProblem[] = [];
  const cost = pointBuyCost(base);
  if (cost === undefined) problems.push('scoreOutOfRange');
  else if (cost > POINT_BUY_BUDGET) problems.push('overBudget');

  const picked = bonus.kind === 'plus2plus1' ? [bonus.plus2, bonus.plus1] : bonus.abilities;
  if (new Set(picked).size !== picked.length) problems.push('bonusSameAbility');

  const final = applyBackgroundBonus(base, bonus);
  if (ABILITIES.some((a) => final[a] > maxStartingScore)) problems.push('aboveMaxStartingScore');
  return problems;
}
