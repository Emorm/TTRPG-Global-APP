/**
 * Shared shapes for the Wizard, Artificer and Monk feature controls (wizard.ts, artificer.ts, monk.ts):
 * worked-out lines the feature card shows, and buttons that do what a plain Use can't (roll the
 * feature's dice, heal, end a condition, gain Exhaustion, hurt yourself, let the Arcane Ward soak
 * damage). Pure functions, no React.
 */
import { abilityModifier } from './abilities';
import { roll, type Rng } from './dice';
import type { Ability, Character, Condition, Feature } from './types';
import { changeExhaustion, takeDamage, type VitalsResult } from './vitals';
import { wardAbsorb, wardHp } from './wizardSchools';

/** A line of numbers for the feature card (`classLines.<key>` in the strings). */
export interface ClassLine {
  key: string;
  params?: Record<string, string | number>;
}

export type ClassButton =
  /** Nothing to spend: the button says the feature was used. */
  | { kind: 'announce' }
  /** Roll these dice and report the total (`classLines.dice.<label>`). */
  | { kind: 'roll'; dice: string; label: string }
  /** Regain this many HP; with `perLevel` the amount is that times a spell level the player picks. */
  | { kind: 'heal'; amount: number; perLevel?: number }
  /** End one of these conditions on yourself. */
  | { kind: 'endCondition'; conditions: Condition[] }
  /** Gain 1 Exhaustion level (Convergent Future). */
  | { kind: 'exhaustion' }
  /** Necrotic damage to you: `perLevel` d12s per spell level (Overchannel after its free use). */
  | { kind: 'selfDamage'; perLevel: number }
  /** The Arcane Ward soaks damage another creature takes (Projected Ward). */
  | { kind: 'ward' };

/** Levels in the classes whose id matches (the whole level for a single-class character of that name). */
export function levelIn(c: Pick<Character, 'classes' | 'className' | 'level'>, id: RegExp): number {
  if (c.classes?.length) return c.classes.filter((x) => id.test(x.classId)).reduce((n, x) => n + x.level, 0);
  return id.test(c.className.toLowerCase()) ? c.level : 0;
}

export const modOf = (c: Pick<Character, 'abilities'>, a: Ability): number => abilityModifier(c.abilities[a]);

/** "Hunter's Mark (2014)" → 'hunters-mark'; "Elemental Discipline: Water Whip" keeps the whole name. */
export const lineKey = (name: string): string =>
  name
    .replace(/\s*\((?:2014|UA[^)]*|TCE[^)]*)\)\s*$/, '')
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

/** A 2014 (or UA 2014) version of the feature, by its name or source. */
export const isLegacy = (f: Pick<Feature, 'name' | 'source'>): boolean => /\(2014\)|\bUA\b|2014\)/.test(`${f.name} ${f.source}`);

/** End a condition on yourself; undefined when you don't have it. */
export function endCondition(c: Character, condition: Condition): Character | undefined {
  if (!c.conditions.includes(condition)) return undefined;
  return { ...c, conditions: c.conditions.filter((x) => x !== condition), updatedAt: Date.now() };
}

/** Gain 1 Exhaustion level. */
export const gainExhaustion = (c: Character): VitalsResult => changeExhaustion(c, 1);

/** Overchannel's Necrotic damage to you: `perLevel` d12 per spell level, ignoring Resistance and Immunity. */
export function selfNecrotic(c: Character, perLevel: number, level: number, rng: Rng = Math.random): { result: VitalsResult; dice: string; total: number } {
  const dice = `${Math.max(1, perLevel * level)}d12`;
  const total = roll(dice, rng).total;
  return { result: takeDamage(c, total), dice, total };
}

/** Projected Ward: the ward takes the damage first; what is left goes to the creature. Undefined without a raised ward. */
export function projectWard(c: Character, damage: number): { character: Character; absorbed: number; rest: number } | undefined {
  if (!wardHp(c)?.up) return undefined;
  return wardAbsorb(c, damage);
}

/** The feature comes from a class whose id matches, or from its subclass (by the feature's source, "Bladesinger 6"). */
export function fromClass(c: Pick<Character, 'classes' | 'className'>, f: Pick<Feature, 'source'>, id: RegExp): boolean {
  const src = (f.source ?? '').replace(/\s+\d+$/, '');
  if (!c.classes?.length) return id.test(c.className.toLowerCase());
  return c.classes.some((x) => id.test(x.classId) && (src === x.name || (!!x.subclass && (src === x.subclass || x.subclass.startsWith(src) || src.startsWith(x.subclass)))));
}
