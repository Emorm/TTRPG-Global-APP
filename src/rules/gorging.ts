/**
 * Ocean Abyss Naga Gorging: a naga grows by eating many different kinds of creatures, through five
 * stages (Medium, Hulking, Large, Towering, Huge). Growth is permanent; the GM decides when the meals
 * add up to the next stage (and may shrink a naga that goes too long without feeding).
 * Each stage is an active effect on the character (id `feature:<Gorging feature id>`), so it changes
 * scores, size, carrying capacity and the Jaws attack the same way any other effect does.
 */
import { carrySize } from './species';
import type { ActiveEffect, Character, Feature } from './types';

export type GorgingKey = 'hulking' | 'large' | 'towering' | 'huge';

export interface GorgingStage {
  key: GorgingKey;
  /** Real size. */
  size: 'Medium' | 'Large' | 'Huge';
  /** Looks one size bigger: counts as that size for carrying, pushing, dragging and lifting. */
  looks?: 'Large' | 'Huge';
  /** STR + this, DEX − this. */
  bonus: number;
  /** Carrying capacity multiplier (Strength × 15 lb × this). */
  carry: number;
  /** Space on the map, in feet. */
  space: number;
  /** Biggest creature you can Grapple or Shove. */
  grappleUpTo: 'Large' | 'Huge' | 'Gargantuan';
  /** Jaws damage die. */
  bite: string;
  /** Rending Claws: a Jaws hit can also start a Grapple. */
  claws: boolean;
  reach: number;
  /** Swallow is open. */
  swallow: boolean;
}

/** Stages 1–4 (stage 0 is a plain Medium naga). */
export const GORGING_STAGES: readonly GorgingStage[] = [
  { key: 'hulking', size: 'Medium', looks: 'Large', bonus: 1, carry: 2, space: 5, grappleUpTo: 'Large', bite: '1d6', claws: false, reach: 5, swallow: false },
  { key: 'large', size: 'Large', bonus: 2, carry: 2, space: 10, grappleUpTo: 'Huge', bite: '1d8', claws: true, reach: 5, swallow: false },
  { key: 'towering', size: 'Large', looks: 'Huge', bonus: 3, carry: 4, space: 10, grappleUpTo: 'Huge', bite: '1d10', claws: true, reach: 5, swallow: false },
  { key: 'huge', size: 'Huge', bonus: 4, carry: 4, space: 15, grappleUpTo: 'Gargantuan', bite: '1d12', claws: true, reach: 10, swallow: true },
];

export const GORGING_MAX = GORGING_STAGES.length;

const isGorging = (e: ActiveEffect) => e.stage !== undefined || /^gorging\b/i.test(e.source ?? e.name);

/** The current stage: 0 (not gorged) to 4 (Huge). An effect saved before stages existed counts as Large. */
export function gorgingStage(c: Character): number {
  const e = (c.effects ?? []).find(isGorging);
  if (!e) return 0;
  return Math.min(GORGING_MAX, Math.max(1, e.stage ?? 2));
}

export function gorgingInfo(c: Character): GorgingStage | undefined {
  const s = gorgingStage(c);
  return s ? GORGING_STAGES[s - 1] : undefined;
}

/** The effect body of one stage (1–4). */
export function gorgingBody(stage: number): Omit<ActiveEffect, 'id' | 'name' | 'source'> {
  const g = GORGING_STAGES[Math.min(GORGING_MAX, Math.max(1, stage)) - 1];
  return {
    stage: GORGING_STAGES.indexOf(g) + 1,
    scores: { str: g.bonus, dex: -g.bonus },
    size: g.size,
    carry: g.carry,
    notes: [`gorged_${g.key}`],
    lasts: 'untilEnded',
  };
}

/**
 * Naga features that need a Gorging stage: Jaws while Gorging, Rending Claws from Large, Swallow and
 * Towering Reach only while Huge. Returns the stage key needed when the naga is too small, else undefined.
 */
export function gorgingFeatureProblem(c: Character, feature: Pick<Feature, 'name'>): GorgingStage['key'] | 'gorging' | undefined {
  const name = feature.name.toLowerCase();
  const g = gorgingInfo(c);
  if (name === 'jaws') return g ? undefined : 'gorging';
  if (name === 'rending claws') return g?.claws ? undefined : 'large';
  if (name === 'swallow' || name === 'towering reach') return g?.swallow ? undefined : 'huge';
  return undefined;
}

/** Grow or shrink to `stage` (0 ends Gorging). */
export function setGorgingStage(c: Character, feature: Pick<Feature, 'id' | 'name'>, stage: number): Character {
  const rest = (c.effects ?? []).filter((e) => !isGorging(e));
  const s = Math.min(GORGING_MAX, Math.max(0, Math.round(stage)));
  const effects = s ? [...rest, { id: `feature:${feature.id}`, name: feature.name, source: feature.name, ...gorgingBody(s) }] : rest;
  return { ...c, effects: effects.length ? effects : undefined, updatedAt: Date.now() };
}

/** Log a kind of creature eaten; the same kind again adds nothing (variety is what counts). */
export function addGorgingMeal(c: Character, kind: string): Character {
  const k = kind.trim();
  const meals = c.gorgingMeals ?? [];
  if (!k || meals.some((m) => m.toLowerCase() === k.toLowerCase())) return c;
  return { ...c, gorgingMeals: [...meals, k], updatedAt: Date.now() };
}

export function removeGorgingMeal(c: Character, kind: string): Character {
  const meals = (c.gorgingMeals ?? []).filter((m) => m !== kind);
  return { ...c, gorgingMeals: meals.length ? meals : undefined, updatedAt: Date.now() };
}

const SIZE_CARRY: Record<string, number> = { tiny: 0.5, small: 1, medium: 1, large: 2, huge: 4, gargantuan: 8 };

/** Size now: an effect that changes it (Gorging) wins over the species size. */
export function currentSize(c: Character): string | undefined {
  const e = [...(c.effects ?? [])].reverse().find((x) => x.size);
  return e?.size ?? c.size;
}

/** 2024: Strength × 15 lb for Small and Medium, doubled for each size above (halved for Tiny). */
export function carryMultiplier(c: Character): number {
  // Powerful Build (and the like): one size larger for carrying.
  const bySize = SIZE_CARRY[carrySize(c, currentSize(c) ?? 'medium').toLowerCase()] ?? 1;
  return Math.max(bySize, ...(c.effects ?? []).map((e) => e.carry ?? 0));
}
