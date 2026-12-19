/**
 * HP, Hit Dice, Exhaustion, Supplies and rests. Every function is pure: it returns a new Character
 * plus a list of events the UI can show (as i18n keys), and never mutates its input.
 */
import { abilityModifier } from './abilities';
import type { LongRestPlace, RuleSet } from './modules';
import type { Character } from './types';

export const MAX_EXHAUSTION = 6;

export type VitalsEvent =
  | { type: 'exhaustionGained'; level: number }
  | { type: 'exhaustionRemoved'; level: number }
  | { type: 'died' }
  | { type: 'hpRestored' }
  | { type: 'hitDiceRestored' }
  | { type: 'resourcesRestored' }
  | { type: 'supplySpent'; left: number }
  | { type: 'noHpOnCamp' };

export interface VitalsResult {
  character: Character;
  events: VitalsEvent[];
}

function touch(c: Character): Character {
  return { ...c, updatedAt: Date.now() };
}

// ---- Exhaustion (2024: −2 per level to D20 Tests, −5 ft Speed per level, 6 = death) ----

export function exhaustionD20Penalty(level: number): number {
  return -2 * level;
}

export function exhaustionSpeedPenalty(level: number): number {
  return -5 * level;
}

export function isDead(c: Character): boolean {
  return c.exhaustion >= MAX_EXHAUSTION;
}

export function changeExhaustion(c: Character, delta: number): VitalsResult {
  const level = Math.min(Math.max(c.exhaustion + delta, 0), MAX_EXHAUSTION);
  const events: VitalsEvent[] = [];
  if (level > c.exhaustion) events.push({ type: 'exhaustionGained', level });
  if (level < c.exhaustion) events.push({ type: 'exhaustionRemoved', level });
  if (level >= MAX_EXHAUSTION && c.exhaustion < MAX_EXHAUSTION) events.push({ type: 'died' });
  return { character: touch({ ...c, exhaustion: level }), events };
}

// ---- Hit points ----

/** Damage hits Temporary HP first. */
export function takeDamage(c: Character, amount: number): VitalsResult {
  const dmg = Math.max(0, Math.floor(amount));
  const fromTemp = Math.min(c.hp.temp, dmg);
  const current = Math.max(0, c.hp.current - (dmg - fromTemp));
  return { character: touch({ ...c, hp: { ...c.hp, temp: c.hp.temp - fromTemp, current } }), events: [] };
}

/** Healing. Under Ocean Abyss rules, coming back up from 0 HP costs 1 Exhaustion level. */
export function heal(c: Character, amount: number, rules: RuleSet): VitalsResult {
  const amt = Math.max(0, Math.floor(amount));
  const current = Math.min(c.hp.max, c.hp.current + amt);
  const healed = touch({ ...c, hp: { ...c.hp, current } });
  if (rules.exhaustionOnRevive && c.hp.current === 0 && current > 0) {
    return changeExhaustion(healed, 1);
  }
  return { character: healed, events: [] };
}

/** Temporary HP don't stack: keep the higher value. */
export function setTempHp(c: Character, amount: number): VitalsResult {
  const temp = Math.max(c.hp.temp, Math.max(0, Math.floor(amount)));
  return { character: touch({ ...c, hp: { ...c.hp, temp } }), events: [] };
}

// ---- Hit Dice ----

export function hitDiceAvailable(c: Character): number {
  return Math.max(0, c.level - c.hitDice.spent);
}

/**
 * Spend one Hit Die during a Short Rest (or, in an Ocean Abyss camp, the morning after).
 * `dieRoll` is the natural roll of the Hit Die; the Constitution modifier is added (minimum 1 HP).
 */
export function spendHitDie(c: Character, dieRoll: number, rules: RuleSet): VitalsResult | undefined {
  if (hitDiceAvailable(c) === 0) return undefined;
  const amount = Math.max(1, dieRoll + abilityModifier(c.abilities.con));
  const spent = { ...c, hitDice: { ...c.hitDice, spent: c.hitDice.spent + 1 } };
  return heal(spent, amount, rules);
}

// ---- Supplies ----

export function changeSupplies(c: Character, delta: number): VitalsResult {
  return { character: touch({ ...c, supplies: Math.max(0, c.supplies + delta) }), events: [] };
}

// ---- Rests ----

export type LongRestRefusal = 'placeNotAllowed' | 'noSupplies' | 'tooSoon' | 'dead';

export interface LongRestOptions {
  place: LongRestPlace;
  /** Ocean Abyss Proper Camp: did the party's Survival group check succeed? */
  campCheckSucceeded?: boolean;
  /** Hours since the last Long Rest ended, if the table tracks time. */
  hoursSinceLastLongRest?: number;
}

export function canLongRest(c: Character, rules: RuleSet, opts: LongRestOptions): LongRestRefusal | undefined {
  if (isDead(c)) return 'dead';
  const allowed = rules.restMode === 'havenCamp' ? ['haven', 'camp'] : ['standard'];
  if (!allowed.includes(opts.place)) return 'placeNotAllowed';
  if (opts.hoursSinceLastLongRest !== undefined && opts.hoursSinceLastLongRest < rules.longRestCooldownHours) {
    return 'tooSoon';
  }
  if (rules.supplies && opts.place === 'camp' && c.supplies < 1) return 'noSupplies';
  return undefined;
}

export function longRest(
  c: Character,
  rules: RuleSet,
  opts: LongRestOptions,
): { ok: true; result: VitalsResult } | { ok: false; reason: LongRestRefusal } {
  const refusal = canLongRest(c, rules, opts);
  if (refusal) return { ok: false, reason: refusal };

  const events: VitalsEvent[] = [];
  let next: Character = { ...c, hitDice: { ...c.hitDice, spent: 0 } };
  events.push({ type: 'hitDiceRestored' }, { type: 'resourcesRestored' });

  // Proper Camp: HP only come back by spending Hit Dice. Everywhere else: full HP.
  if (opts.place === 'camp') {
    events.push({ type: 'noHpOnCamp' });
  } else {
    next = { ...next, hp: { ...next.hp, current: next.hp.max, temp: 0 } };
    events.push({ type: 'hpRestored' });
  }

  if (rules.supplies && opts.place === 'camp') {
    next = { ...next, supplies: next.supplies - 1 };
    events.push({ type: 'supplySpent', left: next.supplies });
  }

  // Exhaustion: −1 per Long Rest; in a Proper Camp only if the camp check succeeded.
  const removesExhaustion = opts.place !== 'camp' || opts.campCheckSucceeded === true;
  if (removesExhaustion && next.exhaustion > 0) {
    const r = changeExhaustion(next, -1);
    next = r.character;
    events.push(...r.events);
  }

  return { ok: true, result: { character: touch(next), events } };
}

// ---- Doom clock ----

export function advanceClock<T extends { segments: number; filled: number }>(clock: T, delta = 1): T {
  return { ...clock, filled: Math.min(Math.max(clock.filled + delta, 0), clock.segments) };
}

export function isClockFull(clock: { segments: number; filled: number }): boolean {
  return clock.filled >= clock.segments;
}
