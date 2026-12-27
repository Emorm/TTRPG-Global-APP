/** The builder's steps and the bookkeeping the screens need (pure, no React). */
import { ABILITIES, type Ability, type AbilityScores } from '../types';
import { baseScoresValid, STANDARD_ARRAY, type AbilityMethod } from './abilityScores';
import type { Build } from './build';
import type { ResolvedChoice, ResolvedFeature, Resolution } from './resolve';

export const BUILDER_STEPS = ['class', 'background', 'species', 'abilities', 'equipment', 'finish'] as const;
export type BuilderStep = (typeof BUILDER_STEPS)[number];

/** Which step shows a choice. */
export function stepOfChoice(key: string): BuilderStep {
  if (key.startsWith('c:')) return 'class';
  if (key.startsWith('sp/')) return 'species';
  return 'background';
}

export function scoresValid(build: Pick<Build, 'method' | 'base'>): boolean {
  return baseScoresValid(build.method, build.base);
}

/** How many things are still to do on each step. */
export function pendingByStep(build: Build, res: Resolution): Record<BuilderStep, number> {
  const out: Record<BuilderStep, number> = { class: 0, background: 0, species: 0, abilities: 0, equipment: 0, finish: 0 };
  for (const c of res.choices) out[stepOfChoice(c.key)] += c.remaining;
  for (const p of res.problems) {
    if (p.kind === 'missing') out[p.what === 'subclass' ? 'class' : p.what] += 1;
    else if (p.kind === 'bgBonus') out.background += 1;
    else if (p.kind === 'multiclass') out.class += 1;
    // Any problem tied to a choice counts on that choice's step (picks that no longer fit, caps…).
    else if ('key' in p) out[p.key === 'bg' ? 'background' : p.key === 'grant' ? 'class' : stepOfChoice(p.key)] += 1;
  }
  if (!scoresValid(build)) out.abilities += 1;
  if (!build.equipment.applied) {
    if (build.classes.length && !build.equipment.classPick) out.equipment += 1;
    if (build.backgroundId && !build.equipment.backgroundPick) out.equipment += 1;
  }
  return out;
}

/** Standard Array: give `a` this value; whichever ability had it takes `a`'s old value. */
export function assignStandardArray(base: AbilityScores, a: Ability, value: number): AbilityScores {
  const holder = ABILITIES.find((x) => x !== a && base[x] === value);
  const next = { ...base, [a]: value };
  if (holder) next[holder] = base[a];
  return next;
}

const STANDARD_DEFAULT: AbilityScores = { str: STANDARD_ARRAY[0], dex: STANDARD_ARRAY[1], con: STANDARD_ARRAY[2], int: STANDARD_ARRAY[3], wis: STANDARD_ARRAY[4], cha: STANDARD_ARRAY[5] };

/** Switch the ability method, resetting scores to that method's starting point (manual keeps them). */
export function setAbilityMethod(build: Build, method: AbilityMethod): Build {
  if (build.method === method) return build;
  if (method === 'standard') return { ...build, method, base: { ...STANDARD_DEFAULT } };
  if (method === 'pointBuy') return { ...build, method, base: { str: 8, dex: 8, con: 8, int: 8, wis: 8, cha: 8 } };
  return { ...build, method };
}

/** A fresh build starts on the Standard Array (always legal). */
export function defaultBase(): AbilityScores {
  return { ...STANDARD_DEFAULT };
}

/** New picks after tapping `v`: toggles; when full and only one pick is allowed, replaces it. */
export function togglePick(choice: Pick<ResolvedChoice, 'picks' | 'def'>, v: string): string[] {
  const { picks, def } = choice;
  const repeat = def.kind === 'ability' && def.allowRepeat;
  if (picks.includes(v) && !repeat) return picks.filter((p) => p !== v);
  if (picks.length < def.count) return [...picks, v];
  if (def.count === 1) return [v];
  return picks;
}

/** Features to list as their own rows (not the ones an option or feat adds under another feature). */
export function isTopFeature(key: string): boolean {
  if (/^bg\/feat=[^/]+$/.test(key)) return true;
  const rest = key.replace(/^c:[^/]+\/(sub:[^/]+\/|opt:)?/, '').replace(/^(sp|bg)\//, '');
  return !/[:=/]/.test(rest);
}

/**
 * Put each choice under the top-level feature it belongs to, so the builder shows
 * "Fighting Style → pick a style → that feat's own picks" together. Choices under no feature are `loose`.
 */
export function groupChoices(features: Pick<ResolvedFeature, 'key'>[], choices: ResolvedChoice[]): { byFeature: Map<string, ResolvedChoice[]>; loose: ResolvedChoice[] } {
  const tops = features.map((f) => f.key).filter(isTopFeature);
  const byFeature = new Map<string, ResolvedChoice[]>();
  const loose: ResolvedChoice[] = [];
  for (const c of choices) {
    const top = tops.find((k) => c.key.startsWith(`${k}/`));
    if (top) byFeature.set(top, [...(byFeature.get(top) ?? []), c]);
    else loose.push(c);
  }
  return { byFeature, loose };
}
