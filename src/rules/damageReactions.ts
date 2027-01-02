/**
 * Reactions that cut damage you take, read from your features: Uncanny Dodge halves an attack's
 * damage, Slow Fall takes five times your Monk level off falling damage, Superior Hunter's Defense
 * gives Resistance. The damage box offers them as switches.
 */
import { featDamageReactions } from './featHooks';
import type { Character } from './types';

export interface DamageReaction {
  /** The feature's id. */
  id: string;
  name: string;
  /** 'slot': spend a spell slot to take off `perLevel` × its level (Song of Defense). 'none': no damage (Evasion on a made save). */
  kind: 'halve' | 'reduce' | 'slot' | 'none';
  /** Damage taken off, for 'reduce'. */
  amount?: number;
  /** Damage taken off per slot level, for 'slot'. */
  perLevel?: number;
}

const NUMBERS: Record<string, number> = { two: 2, three: 3, four: 4, five: 5, ten: 10 };

/** The damage-cutting reactions this character has. */
export function damageReactions(c: Pick<Character, 'features' | 'classes' | 'level'> & Partial<Pick<Character, 'effects' | 'conditions' | 'itemEffects' | 'abilities'>>): DamageReaction[] {
  const out: DamageReaction[] = [];
  // Evasion (Rogue, Monk, Hunter): a DEX save for half damage deals none on a success and half on a
  // failure; not while Incapacitated. Two classes granting it still give one.
  const evasion = c.features.find((f) => /(?:^|: )Evasion$/.test(f.name) && /\bhal(?:f|ve)\b/i.test(f.description ?? ''));
  const incapacitated = (c.conditions ?? []).some((x) => ['incapacitated', 'paralyzed', 'petrified', 'stunned', 'unconscious'].includes(x));
  if (evasion && !incapacitated) out.push({ id: `${evasion.id}:save`, name: evasion.name, kind: 'none' }, { id: `${evasion.id}:fail`, name: evasion.name, kind: 'halve' });
  for (const f of c.features) {
    if (f.activation !== 'reaction') continue;
    // The same reaction from two classes (Uncanny Dodge from Rogue and Ranger) is one switch.
    if (out.some((r) => r.name === f.name)) continue;
    const text = f.description;
    // Song of Defense: "spend a spell slot to reduce the damage by five times the slot level", while Bladesong is on.
    const slot = /(?:spend|expend) a spell slot to reduce the damage by (\w+) times (?:the slot(?:'s|’s)? level|its level)/i.exec(text);
    if (slot) {
      const needsSong = /while your Bladesong is active/i.test(text);
      if (!needsSong || (c.effects ?? []).some((e) => /^Bladesong\b/.test(e.name))) out.push({ id: f.id, name: f.name, kind: 'slot', perLevel: NUMBERS[slot[1].toLowerCase()] ?? Number(slot[1]) });
      continue;
    }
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
  // Feats (Heavy Armor Master, Shield Master, Stagger and Sway…); see featHooks.ts.
  for (const r of featDamageReactions(c)) if (!out.some((x) => x.name === r.name)) out.push(r);
  return out;
}

/** Damage after the chosen reactions (reductions first, then halving, rounded down). */
export function afterReactions(damage: number, chosen: DamageReaction[]): number {
  if (chosen.some((r) => r.kind === 'none')) return 0;
  let d = damage;
  for (const r of chosen) if (r.kind === 'reduce') d = Math.max(0, d - (r.amount ?? 0));
  if (chosen.some((r) => r.kind === 'halve')) d = Math.floor(d / 2);
  return d;
}
