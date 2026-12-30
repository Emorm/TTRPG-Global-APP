/**
 * Reactions that cut damage you take, read from your features: Uncanny Dodge halves an attack's
 * damage, Slow Fall takes five times your Monk level off falling damage, Superior Hunter's Defense
 * gives Resistance. The damage box offers them as switches.
 */
import type { Character } from './types';

export interface DamageReaction {
  /** The feature's id. */
  id: string;
  name: string;
  kind: 'halve' | 'reduce';
  /** Damage taken off, for 'reduce'. */
  amount?: number;
}

const NUMBERS: Record<string, number> = { two: 2, three: 3, four: 4, five: 5, ten: 10 };

/** The damage-cutting reactions this character has. */
export function damageReactions(c: Pick<Character, 'features' | 'classes' | 'level'>): DamageReaction[] {
  const out: DamageReaction[] = [];
  for (const f of c.features) {
    if (f.activation !== 'reaction') continue;
    const text = f.description;
    // "reduce the falling damage you take by five times your Monk level"
    const by = /reduce the (?:falling )?damage(?: you take)? by (\w+) times your (\w+) level/i.exec(text);
    if (by) {
      const times = NUMBERS[by[1].toLowerCase()] ?? Number(by[1]);
      const cls = c.classes?.find((x) => x.name.toLowerCase() === by[2].toLowerCase());
      const level = cls?.level ?? c.level;
      if (times) out.push({ id: f.id, name: f.name, kind: 'reduce', amount: times * level });
      continue;
    }
    // "halve the attack's damage against you", "gain Resistance to that damage"
    if (/\bhalve (?:the )?(?:attack's |attack’s )?damage\b|\bgain Resistance to that damage\b/i.test(text)) out.push({ id: f.id, name: f.name, kind: 'halve' });
  }
  return out;
}

/** Damage after the chosen reactions (reductions first, then halving, rounded down). */
export function afterReactions(damage: number, chosen: DamageReaction[]): number {
  let d = damage;
  for (const r of chosen) if (r.kind === 'reduce') d = Math.max(0, d - (r.amount ?? 0));
  if (chosen.some((r) => r.kind === 'halve')) d = Math.floor(d / 2);
  return d;
}
