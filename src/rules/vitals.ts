/**
 * HP, death saves, Hit Dice, Exhaustion, Supplies and rests. Every function is pure: it returns a new
 * Character plus a list of events the UI can show (as i18n keys), and never mutates its input.
 */
import { afterRestTempHp } from './warlock';
import { dropTinkered } from './replicate';
import { deathSaveCritOn } from './fighter';
import { dropsExhaustionOnShortRest, favoredEnemyAfterShortRest, keepsConcentrationOnDamage } from './ranger';
import { abilityModifier } from './abilities';
import { concentrationDC, rechargeSpellUses } from './casting';
import { restCompanions } from './companions';
import { restItemSpells } from './attacks';
import { endEffectsOnRest } from './effects';
import { rogueAfterLongRest } from './rogue';
import { steadyConcentration } from './sorcerer';
import { keepsConcentrationBySchool } from './wizardSchools';
import { wildShapeAfterLongRest } from './wildShape';
import { speciesHitDie } from './species';
import { featHitDie, featKeepsConcentration, featTempHpBonus } from './featHooks';
import type { LongRestPlace, RuleSet } from './modules';
import type { Character, DamageType, Defenses, Feature, HitDicePool, HitDie, Recharge } from './types';

export const MAX_EXHAUSTION = 6;

export type VitalsEvent =
  | { type: 'exhaustionGained'; level: number }
  | { type: 'exhaustionImmune' }
  | { type: 'exhaustionRemoved'; level: number }
  | { type: 'died' }
  | { type: 'hpRestored' }
  | { type: 'hitDiceRestored' }
  | { type: 'resourcesRestored' }
  | { type: 'shortRestResources' }
  | { type: 'supplySpent'; left: number }
  | { type: 'noHpOnCamp' }
  | { type: 'deathSaveFailed'; failures: number }
  | { type: 'deathSaveSucceeded'; successes: number }
  | { type: 'stabilized' }
  | { type: 'massiveDamage' }
  /** Taking damage while concentrating: make a CON save against this DC or lose the spell. */
  | { type: 'concentrationCheck'; dc: number; spell: string }
  /** Concentration ended because you dropped to 0 HP. */
  | { type: 'concentrationLost'; spell: string };

export interface VitalsResult {
  character: Character;
  events: VitalsEvent[];
}

function touch(c: Character): Character {
  return { ...c, updatedAt: Date.now() };
}

const NO_DEATH_SAVES = { successes: 0, failures: 0 };

// ---- Exhaustion (2024: −2 per level to D20 Tests, −5 ft Speed per level, 6 = death) ----

export function exhaustionD20Penalty(level: number): number {
  return -2 * level;
}

export function exhaustionSpeedPenalty(level: number): number {
  return -5 * level;
}

export function currentSpeed(c: Character): number {
  const zero = c.conditions.some((x) => x === 'grappled' || x === 'restrained' || x === 'paralyzed' || x === 'petrified' || x === 'unconscious');
  return zero ? 0 : Math.max(0, c.speed + exhaustionSpeedPenalty(c.exhaustion));
}

export type SpeedKind = 'fly' | 'swim' | 'climb' | 'burrow';

/**
 * Fly, Swim, Climb and Burrow Speeds, read from the senses line (species and items write them there:
 * "Fly Speed = Speed", "Swim Speed 30 ft") and from active effects (Fly, Potion of Climbing). A speed
 * "equal to your Speed" follows your current Speed; anything that stops you stops these too.
 */
export function otherSpeeds(c: Character): { kind: SpeedKind; feet: number; hover?: boolean }[] {
  const walk = currentSpeed(c);
  const found = new Map<SpeedKind, { feet: number; hover?: boolean }>();
  const add = (kind: SpeedKind, feet: number, hover?: boolean) => {
    const old = found.get(kind);
    if (!old || feet > old.feet) found.set(kind, { feet, hover: hover || old?.hover || undefined });
  };
  const re = /\b(fly|swim|climb|burrow)(?:ing)? speed\b([^;,.]*)/gi;
  for (const m of (c.senses ?? '').matchAll(re)) {
    const kind = m[1].toLowerCase() as SpeedKind;
    const rest = m[2];
    const feet = /(\d+)\s*(?:ft|feet)/i.exec(rest)?.[1];
    const value = feet ? Math.max(0, Number(feet) + exhaustionSpeedPenalty(c.exhaustion)) : /twice/i.test(rest) ? walk * 2 : walk;
    add(kind, walk === 0 ? 0 : value, /hover/i.test(rest));
  }
  for (const e of c.effects ?? []) {
    if (e.notes?.includes('flySpeed')) add('fly', walk === 0 ? 0 : Math.max(0, 60 + exhaustionSpeedPenalty(c.exhaustion)));
    // Winged Boots, Broom of Flying and the like: Fly Speed 30 feet.
    if (e.notes?.includes('itemFly30')) add('fly', walk === 0 ? 0 : Math.max(0, 30 + exhaustionSpeedPenalty(c.exhaustion)));
    if (e.notes?.includes('itemSwimWalk')) add('swim', walk);
    if (e.notes?.includes('climbSpeed') || e.notes?.includes('cliffwalk')) add('climb', e.notes.includes('cliffwalk') ? Math.min(walk, 30) : walk);
    // Species wings (Draconic Flight, Gem Flight, Heavenly Wings): a Fly Speed equal to your Speed.
    if (e.notes?.includes('flyWalk') || e.notes?.includes('flyWalkHover')) add('fly', walk, e.notes.includes('flyWalkHover'));
  }
  return (['fly', 'swim', 'climb', 'burrow'] as const).filter((k) => found.has(k)).map((k) => ({ kind: k, ...found.get(k)! }));
}

export function isDead(c: Character): boolean {
  return c.exhaustion >= MAX_EXHAUSTION || c.deathSaves.failures >= 3;
}

/** At 0 HP, alive, and not yet stable: death saves are needed. */
export function isDying(c: Character): boolean {
  return c.hp.current === 0 && !isDead(c) && c.deathSaves.successes < 3;
}

export function changeExhaustion(c: Character, delta: number): VitalsResult {
  if (delta > 0 && c.defenses.exhaustionImmune) return { character: c, events: [{ type: 'exhaustionImmune' }] };
  const level = Math.min(Math.max(c.exhaustion + delta, 0), MAX_EXHAUSTION);
  const events: VitalsEvent[] = [];
  if (level > c.exhaustion) events.push({ type: 'exhaustionGained', level });
  if (level < c.exhaustion) events.push({ type: 'exhaustionRemoved', level });
  if (level >= MAX_EXHAUSTION && c.exhaustion < MAX_EXHAUSTION) events.push({ type: 'died' });
  return { character: touch({ ...c, exhaustion: level }), events };
}

// ---- Hit points and death saves ----

/**
 * Damage hits Temporary HP first. At 0 HP, damage is a failed death save (a critical hit, two).
 * Massive damage: if the damage left over after dropping to 0 is at least your HP maximum, you die.
 */
export function takeDamage(c: Character, amount: number, critical = false): VitalsResult {
  const dmg = Math.max(0, Math.floor(amount));
  if (dmg === 0) return { character: c, events: [] };

  if (c.hp.current === 0) {
    if (isDead(c)) return { character: c, events: [] };
    if (dmg >= c.hp.max) {
      return { character: touch({ ...c, deathSaves: { successes: 0, failures: 3 } }), events: [{ type: 'massiveDamage' }, { type: 'died' }] };
    }
    const failures = Math.min(3, c.deathSaves.failures + (critical ? 2 : 1));
    const events: VitalsEvent[] = [{ type: 'deathSaveFailed', failures }];
    if (failures >= 3) events.push({ type: 'died' });
    // Taking damage while stable means you start dying again.
    return { character: touch({ ...c, deathSaves: { successes: 0, failures } }), events };
  }

  const fromTemp = Math.min(c.hp.temp, dmg);
  const toHp = dmg - fromTemp;
  const overflow = toHp - c.hp.current;
  const current = Math.max(0, c.hp.current - toHp);
  // Dropping to 0 HP knocks you Unconscious (healing ends it).
  const conditions = current === 0 && !c.conditions.includes('unconscious') ? [...c.conditions, 'unconscious' as const] : c.conditions;
  let next = touch({ ...c, conditions, hp: { ...c.hp, temp: c.hp.temp - fromTemp, current }, deathSaves: NO_DEATH_SAVES });
  const events: VitalsEvent[] = [];
  if (c.concentration) {
    if (current === 0) {
      next = { ...next, concentration: undefined };
      events.push({ type: 'concentrationLost', spell: c.concentration.name });
    } else if (!keepsConcentrationOnDamage(c) && !featKeepsConcentration(c) && !steadyConcentration(c) && !keepsConcentrationBySchool(c)) {
      // Relentless Hunter: no save for Hunter's Mark. Steady Spellcaster: none for Sorcerer spells.
      const dc = concentrationDC(dmg);
      next = { ...next, concentration: { ...c.concentration, checkDC: Math.max(c.concentration.checkDC ?? 0, dc) } };
      events.push({ type: 'concentrationCheck', dc, spell: c.concentration.name });
    }
  }
  if (current === 0 && overflow >= c.hp.max) {
    return { character: { ...next, deathSaves: { successes: 0, failures: 3 } }, events: [...events, { type: 'massiveDamage' }, { type: 'died' }] };
  }
  return { character: next, events };
}

/**
 * Damage after the target's defenses (SRD 5.2.1): Immunity → 0, otherwise Resistance halves (round down),
 * then Vulnerability doubles. Several instances of the same one count only once.
 */
export function adjustDamage(amount: number, type: DamageType | undefined, defenses: Defenses): number {
  let dmg = Math.max(0, Math.floor(amount));
  if (!type) return dmg;
  if (defenses.immunities.includes(type)) return 0;
  if (defenses.resistances.includes(type)) dmg = Math.floor(dmg / 2);
  if (defenses.vulnerabilities.includes(type)) dmg *= 2;
  return dmg;
}

/** Defenses right now: Silenced (inside a Silence spell) adds Immunity to Thunder damage. */
export function liveDefenses(c: Character): Defenses {
  const d = c.defenses;
  return c.conditions.includes('silenced') && !d.immunities.includes('thunder') ? { ...d, immunities: [...d.immunities, 'thunder'] } : d;
}

/** Healing. Under Ocean Abyss rules, coming back up from 0 HP costs 1 Exhaustion level. */
export function heal(c: Character, amount: number, rules: RuleSet): VitalsResult {
  const amt = Math.max(0, Math.floor(amount));
  if (isDead(c) || amt === 0) return { character: c, events: [] };
  const current = Math.min(c.hp.max, c.hp.current + amt);
  const woke = c.hp.current === 0 && current > 0;
  const healed = touch({ ...c, hp: { ...c.hp, current }, deathSaves: NO_DEATH_SAVES, conditions: woke ? c.conditions.filter((x) => x !== 'unconscious') : c.conditions });
  if (rules.exhaustionOnRevive && c.hp.current === 0 && current > 0) {
    return changeExhaustion(healed, 1);
  }
  return { character: healed, events: [] };
}

/**
 * Brought back from death (Revivify, Raise Dead, a GM ruling): `hp` Hit Points (1 by default), no
 * death saves, not Unconscious. Death by Exhaustion drops it to 5 so the character is alive again.
 * Under Ocean Abyss rules, coming back up from 0 HP costs 1 Exhaustion level (never back to 6).
 */
export function revive(c: Character, rules: RuleSet, hp = 1): VitalsResult {
  if (!isDead(c)) return { character: c, events: [] };
  const exhaustion = Math.min(c.exhaustion, MAX_EXHAUSTION - 1);
  const back = touch({ ...c, exhaustion, hp: { ...c.hp, current: Math.max(1, Math.min(c.hp.max, Math.floor(hp))) }, deathSaves: NO_DEATH_SAVES, conditions: c.conditions.filter((x) => x !== 'unconscious') });
  if (rules.exhaustionOnRevive && exhaustion < MAX_EXHAUSTION - 1) return changeExhaustion(back, 1);
  return { character: back, events: [] };
}

/** Clear Temporary Hit Points (a mistyped amount, or the GM says they are gone). */
export function clearTempHp(c: Character): VitalsResult {
  return { character: touch({ ...c, hp: { ...c.hp, temp: 0 } }), events: [] };
}

/** Temporary HP don't stack: keep the higher value. */
export function setTempHp(c: Character, amount: number): VitalsResult {
  // Boon of Bountiful Health: 5 more whenever you gain some.
  const gained = Math.max(0, Math.floor(amount));
  const temp = Math.max(c.hp.temp, gained > 0 ? gained + featTempHpBonus(c) : 0);
  return { character: touch({ ...c, hp: { ...c.hp, temp } }), events: [] };
}

/**
 * Resolve a death saving throw from its natural d20: 20 = back up with 1 HP, 1 = two failures,
 * 10+ = success, otherwise failure. Three successes = stable, three failures = dead.
 */
/** `natural` is the d20; `total` adds bonuses and penalties (10 or more succeeds). */
export function deathSave(c: Character, natural: number, rules: RuleSet, total = natural): VitalsResult {
  if (!isDying(c)) return { character: c, events: [] };
  // Periapt of Wound Closure: a roll of 9 or lower counts as a 10.
  const min = c.itemEffects?.deathSaveMin;
  if (min && natural < min) {
    total += min - natural;
    natural = min;
  }
  // Defy Death (Champion 18): 18 or higher counts as a 20.
  if (natural >= deathSaveCritOn(c)) return heal(c, 1, rules);
  if (natural !== 1 && total >= 10) {
    const successes = c.deathSaves.successes + 1;
    const events: VitalsEvent[] = [{ type: 'deathSaveSucceeded', successes }];
    if (successes >= 3) events.push({ type: 'stabilized' });
    return { character: touch({ ...c, deathSaves: { ...c.deathSaves, successes } }), events };
  }
  const failures = Math.min(3, c.deathSaves.failures + (natural === 1 ? 2 : 1));
  const events: VitalsEvent[] = [{ type: 'deathSaveFailed', failures }];
  if (failures >= 3) events.push({ type: 'died' });
  return { character: touch({ ...c, deathSaves: { ...c.deathSaves, failures } }), events };
}

// ---- Hit Dice ----

/** Hit Dice by die size: one pool per size for a multiclass character, else one. */
export function hitDicePools(c: Character): HitDicePool[] {
  return c.hitDice.pools?.length ? c.hitDice.pools : [{ die: c.hitDice.die, count: c.level, spent: c.hitDice.spent }];
}

export function hitDiceAvailable(c: Character): number {
  return hitDicePools(c).reduce((n, p) => n + Math.max(0, p.count - p.spent), 0);
}

/**
 * Spend one Hit Die during a Short Rest (or, in an Ocean Abyss camp, the morning after).
 * `dieRoll` is the natural roll of the Hit Die; the Constitution modifier is added (minimum 1 HP).
 */
export function spendHitDie(c: Character, dieRoll: number, rules: RuleSet, die?: HitDie): VitalsResult | undefined {
  if (hitDiceAvailable(c) === 0 || isDead(c)) return undefined;
  const pools = hitDicePools(c);
  const pool = pools.find((p) => p.die === die && p.spent < p.count) ?? pools.find((p) => p.spent < p.count)!;
  // Ashen Band of Wisdom: a low die rolled to restore Hit Points counts as more (a 1 counts as 2).
  // Periapt of Wound Closure: Hit Dice heal twice as much.
  const healMin = c.itemEffects?.spellMinDie?.heal ?? 0;
  // Troll Healing, Black Blood Healing, Inner Peace (species.ts).
  const sp = speciesHitDie(c, dieRoll, pool.die);
  // Boon of Bountiful Health (the die's maximum), the 2014 Durable (at least twice the CON modifier).
  const ft = featHitDie(c, sp.roll, pool.die);
  const amount = (Math.max(1, ft.min, Math.max(ft.roll, healMin) + abilityModifier(c.abilities.con)) + sp.plus) * (c.itemEffects?.hitDiceDouble ? 2 : 1);
  const nextPools = c.hitDice.pools?.length ? pools.map((p) => (p === pool ? { ...p, spent: p.spent + 1 } : p)) : undefined;
  const spent = { ...c, hitDice: { ...c.hitDice, spent: c.hitDice.spent + 1, pools: nextPools } };
  return heal(spent, amount, rules);
}

// ---- Supplies ----

export function changeSupplies(c: Character, delta: number): VitalsResult {
  return { character: touch({ ...c, supplies: Math.max(0, c.supplies + delta) }), events: [] };
}

// ---- Features with limited uses ----

function rechargeFeatures(features: Feature[], on: Recharge): Feature[] {
  return features.map((f) => {
    if (!f.uses) return f;
    // Locked for a number of Long Rests (Greater Divine Intervention): a Long Rest counts one down, the last one gives the uses back.
    if (f.uses.locked) {
      if (on !== 'long') return f;
      if (f.uses.locked > 1) return { ...f, uses: { ...f.uses, locked: f.uses.locked - 1 } };
      return { ...f, uses: { ...f.uses, used: 0, locked: undefined } };
    }
    if (on === 'long' || f.uses.recharge === 'short') return { ...f, uses: { ...f.uses, used: 0 } };
    // Some Long Rest features give back a use or two on a Short Rest (2024 Channel Divinity).
    if (f.uses.shortRest && f.uses.used > 0) return { ...f, uses: { ...f.uses, used: Math.max(0, f.uses.used - f.uses.shortRest) } };
    return f;
  });
}

export function setFeatureUsed(c: Character, featureId: string, used: number): Character {
  return touch({
    ...c,
    features: c.features.map((f) =>
      f.id === featureId && f.uses ? { ...f, uses: { ...f.uses, used: Math.min(Math.max(used, 0), f.uses.max) } } : f,
    ),
  });
}

// ---- Rests ----

/**
 * Finish a Short Rest: Pact Magic slots and short-rest features come back. (Hit Dice are spent
 * during the rest with spendHitDie.)
 */
export function shortRest(c: Character): VitalsResult {
  if (isDead(c)) return { character: c, events: [] };
  // Celestial Resilience: Temporary Hit Points after the rest. Tireless (Remastered): a Favored Enemy use back.
  let character = touch(favoredEnemyAfterShortRest(afterRestTempHp(endEffectsOnRest({ ...c, pactSlotsUsed: 0, relentlessRage: undefined, features: rechargeFeatures(c.features, 'short'), spells: rechargeSpellUses(c.spells, 'short') }, 'short'))));
  const events: VitalsEvent[] = [{ type: 'shortRestResources' }];
  // Tireless (Ranger): Exhaustion drops by 1.
  if (character.exhaustion > 0 && dropsExhaustionOnShortRest(character)) {
    const r = changeExhaustion(character, -1);
    character = r.character;
    events.push(...r.events);
  }
  return { character, events };
}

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
  let next: Character = {
    ...endEffectsOnRest(c, 'long'),
    hitDice: { ...c.hitDice, spent: 0, pools: c.hitDice.pools?.map((p) => ({ ...p, spent: 0 })) },
    slotsUsed: [],
    pactSlotsUsed: 0,
    features: rechargeFeatures(c.features, 'long'),
    spells: rechargeSpellUses(c.spells, 'long'),
    // Tinker's Magic gear vanishes.
    inventory: restItemSpells(dropTinkered(c.inventory)),
    // Human Resourceful (and the like): Heroic Inspiration after every Long Rest.
    heroicInspiration: c.heroicInspiration || c.features.some((f) => /Heroic Inspiration (?:whenever|when) you finish a Long Rest/i.test(f.description)),
    // Abjurer: the Arcane Ward falls until an Abjuration spell raises it again. Diviner: new Portent dice to roll.
    arcaneWard: undefined,
    portent: undefined,
    // Drain Magic Item's extra slot is gone; Replicate Magic Item can make new items.
    bonusSlots: undefined,
    replicatedSinceRest: undefined,
    deathSaves: NO_DEATH_SAVES,
    // Relentless Rage's DC goes back to 10.
    relentlessRage: undefined,
  };
  // 2024 Wild Shape: a known form can be replaced again.
  next = wildShapeAfterLongRest(next);
  // 2024 Phantom: back up to two soul trinkets.
  next = rogueAfterLongRest(next);
  events.push({ type: 'hitDiceRestored' }, { type: 'resourcesRestored' });

  // Proper Camp: HP only come back by spending Hit Dice. Everywhere else: full HP.
  if (opts.place === 'camp') {
    events.push({ type: 'noHpOnCamp' });
  } else {
    next = restCompanions({ ...next, hp: { ...next.hp, current: next.hp.max, temp: 0 } });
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

  // Celestial Resilience: Temporary Hit Points after the rest.
  next = afterRestTempHp(next);
  return { ok: true, result: { character: touch(next), events } };
}

// ---- Doom clock ----

export function advanceClock<T extends { segments: number; filled: number }>(clock: T, delta = 1): T {
  return { ...clock, filled: Math.min(Math.max(clock.filled + delta, 0), clock.segments) };
}

export function isClockFull(clock: { segments: number; filled: number }): boolean {
  return clock.filled >= clock.segments;
}
