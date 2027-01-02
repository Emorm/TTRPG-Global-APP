/**
 * Cleric rules the content can't say by itself: Supreme Healing on Channel Divinity heals, Divine
 * Intervention casting a Cleric spell for free, and Greater Divine Intervention locking Divine
 * Intervention for 2d4 Long Rests. Pure functions.
 */
import { abilityModifier, pbOf } from './abilities';
import { roll, type RollResult } from './dice';
import type { EffectBody } from './effects';
import { divineKey, divineLevel, type DivineButton, type DivineLine } from './paladin';
import { featureCost, RESOURCES, spendUses, usesLeft } from './resources';
import type { Character, Feature, Spell } from './types';

/** A Channel Divinity option: it spends a Channel Divinity use, or its text starts with "Channel Divinity". */
export function isChannelDivinityOption(c: Pick<Character, 'features'>, f: Feature): boolean {
  if (/^channel divinity\b/i.test(f.name) && !/:/.test(f.name)) return false;
  const cost = featureCost(c, f);
  return (!!cost && /^channel divinity\b/i.test(cost.owner.name)) || /^channel divinity\b/i.test(f.description ?? '') || /^channel divinity:/i.test(f.name);
}

/**
 * Supreme Healing (Life Domain): dice that restore Hit Points with a spell or Channel Divinity count
 * as their highest number. True when this feature's healing roll is maximized.
 */
export function healDiceMaxed(c: Character, f: Feature): boolean {
  if (!(c.spellBonuses ?? []).some((b) => b.heal?.maxDice)) return false;
  return isChannelDivinityOption(c, f);
}

/** Roll an expression with every die at its highest number (Supreme Healing). */
export function rollMaxed(expression: string): RollResult {
  return roll(expression, () => 0.999999);
}

/**
 * A feature that locks another for a number of Long Rests ("you can't use Divine Intervention again
 * until you finish 2d4 Long Rests"), or itself ("can't use this again"): the locked feature and the dice for the rests.
 */
export function restLock(c: Pick<Character, 'features'>, f: Feature): { owner: Feature; dice: string } | undefined {
  const m = /can't use ([A-Z][\w' ]+?|this) again until you finish (\d+d\d+) Long Rests/i.exec(f.description ?? '');
  if (!m) return undefined;
  const name = m[1].toLowerCase();
  // "You then can't use this again until you finish 1d4 Long Rests" (Limited Wish): the feature locks itself; its roll is the rests.
  if (name === 'this') return f.uses && f.roll?.dice === m[2] ? { owner: f, dice: m[2] } : undefined;
  const owner = c.features.find((x) => x !== f && x.uses && x.name.toLowerCase() === name);
  return owner ? { owner, dice: m[2] } : undefined;
}

/** Lock a feature's uses for `rests` Long Rests: all its uses are spent and stay spent until then. */
export function lockUses(c: Character, featureId: string, rests: number): Character {
  return {
    ...c,
    features: c.features.map((f) => (f.id === featureId && f.uses ? { ...f, uses: { ...f.uses, used: f.uses.max, locked: Math.max(1, rests) } } : f)),
    updatedAt: Date.now(),
  };
}

/**
 * Divine Intervention (Cleric 10): the feature that casts this spell for free now, if it can: a Cleric
 * spell of level 1 to 5 that isn't cast as a Reaction, with a use left. Cast at the spell's own level,
 * without a slot or Material components.
 */
export function divineInterventionFor(c: Character, spell: Spell): Feature | undefined {
  const f = c.features.find((x) => /^divine intervention$/i.test(x.name) && x.uses);
  if (!f || usesLeft(f) < 1) return undefined;
  if (spell.level < 1 || spell.level > 5) return undefined;
  if (spell.classId && !/^cleric/.test(spell.classId)) return undefined;
  if (/reaction/i.test(spell.castingTime ?? '')) return undefined;
  return f;
}

/**
 * Another feature whose use gives this one's back ("spend a Channel Divinity use to regain this":
 * Dispelling Recovery). Slots that do it are in paladin.ts (slotRestoreLevel).
 */
export function regainOwner(c: Pick<Character, 'features'>, f: Feature): Feature | undefined {
  if (!f.uses) return undefined;
  for (const sentence of (f.description ?? '').split(/(?<=[.;])\s/)) {
    // "regain", or "restore the use by spending a Superiority Die", "spend a die to use it again".
    if (!/\b(?:regain|restore|again|repeat)\b/i.test(sentence)) continue;
    const other = /\b(?:ex|s)pend(?:s|ing)? (?:a|one) ([A-Z][\w'’ ]+?) use\b/.exec(sentence);
    const owner = other && c.features.find((x) => x !== f && x.uses && x.name.toLowerCase() === other[1].toLowerCase());
    if (owner) return owner;
    // A die from a pool (Know Your Enemy: a Superiority Die; Bulwark of Force: a Psionic Energy Die).
    const die = /\b(?:ex|s)pend(?:s|ing)? (?:a|one) (superiority die|psionic energy die)\b/i.exec(sentence);
    const r = die && RESOURCES.find((x) => x.spend.test(`spend 1 ${die[1]}`));
    const pool = r && c.features.find((x) => x !== f && x.uses && r.owner.test(x.name));
    if (pool) return pool;
  }
  return undefined;
}

/** Spend a use of the other feature (Channel Divinity) to get one use back; undefined when it can't. */
export function regainWithFeature(c: Character, f: Feature): Character | undefined {
  const owner = regainOwner(c, f);
  const own = c.features.find((x) => x.id === f.id);
  if (!owner || !own?.uses || own.uses.used === 0 || own.uses.locked) return undefined;
  const paid = spendUses(c, owner.id, 1);
  if (!paid) return undefined;
  return { ...paid, features: paid.features.map((x) => (x.id === f.id && x.uses ? { ...x, uses: { ...x.uses, used: x.uses.used - 1 } } : x)), updatedAt: Date.now() };
}

/** A feature paid with a slot whose effect counts the slot's level (Ascending Volley: one extra bolt per level). */
export const perSlotLevel = (f: Pick<Feature, 'description'>): boolean => /\bequal to (?:the|that) slot's level\b/i.test(f.description ?? '');

/**
 * Healing that can't take a creature above half its Hit Point maximum (Preserve Life): how much of
 * `amount` you can take yourself. Undefined when the feature has no such cap.
 */
export function halfHpCap(c: Character, f: Feature, amount: number): number | undefined {
  if (!/\babove half (?:its|their|your) Hit Point maximum\b/i.test(f.description ?? '')) return undefined;
  return Math.max(0, Math.min(amount, Math.floor(c.hp.max / 2) - c.hp.current));
}

/**
 * Atonement (Discipline Domain): a damaging spell cast with a slot heals each creature you blessed
 * (healed with a level 1+ spell since the end of your last turn) by the slot's level. Undefined
 * without the feature.
 */
export function atonementHeal(c: Pick<Character, 'features'>, slotLevel: number | undefined): number | undefined {
  if (!slotLevel || !c.features.some((f) => /^atonement$/i.test(f.name) && /blessed/i.test(f.description ?? ''))) return undefined;
  return slotLevel;
}

const isCleric = (f: Pick<Feature, 'source'>): boolean => /\b(?:cleric|domain)\b/i.test(f.source ?? '');
const wis1 = (c: Pick<Character, 'abilities'>): number => Math.max(1, abilityModifier(c.abilities.wis));

/** 2014 Destroy Undead: the highest challenge rating Turn Undead destroys at this Cleric level. */
export function destroyUndeadCr(level: number): string | undefined {
  if (level >= 17) return '4';
  if (level >= 14) return '3';
  if (level >= 11) return '2';
  if (level >= 8) return '1';
  if (level >= 5) return '1/2';
  return undefined;
}

/** Lines worked out from the character for a Cleric feature (`divine.lines.<key>`). */
export function clericLines(c: Character, f: Feature): DivineLine[] {
  if (!isCleric(f)) return [];
  const lvl = divineLevel(c, /^cleric/) || c.level;
  switch (divineKey(f.name)) {
    case 'improved-blessed-strikes':
      return [{ key: 'blessedStrikes', params: { dice: '2d8', temp: 2 * Math.max(0, abilityModifier(c.abilities.wis)) } }];
    case 'atonement':
      return [{ key: 'atonement' }];
    case 'vampiric-embrace':
      return [{ key: 'vampiricEmbrace' }];
    case 'destroy-undead':
      return [{ key: 'destroyUndead', params: { cr: destroyUndeadCr(lvl) ?? '—' } }];
    case 'divine-intervention':
      return /\bd100\b/i.test(f.description ?? '') ? [{ key: lvl >= 20 ? 'interventionSure' : 'interventionChance', params: { level: lvl } }] : [];
    case 'inescapable-destruction':
      return [{ key: 'inescapable' }];
    case 'block-watch':
      return [{ key: 'blockWatch', params: { bonus: 2 * pbOf(c) } }];
    case 'midnight-shroud':
      return [{ key: 'midnightShroud', params: { count: wis1(c) } }];
    case 'expansive-bond':
      return [{ key: 'expansiveBond', params: { feet: 60 } }];
    case 'improved-duplicity':
      return [{ key: 'improvedDuplicity', params: { count: 4 } }];
    default:
      return [];
  }
}

/** Reactions and triggers a Cleric feature's buttons report or roll (nothing to spend). */
export function clericButtons(c: Character, f: Feature): DivineButton[] {
  if (f.uses || f.cost || !isCleric(f)) return [];
  const lvl = divineLevel(c, /^cleric/) || c.level;
  const key = divineKey(f.name);
  switch (key) {
    case 'divine-intervention':
      return /\bd100\b/i.test(f.description ?? '') && lvl < 20 ? [{ kind: 'roll', dice: '1d100', label: 'intervention' }] : [];
    case 'orders-wrath':
      return [{ kind: 'announce', line: { key: 'ordersWrath' } }, { kind: 'roll', dice: '2d8', label: 'ordersWrath' }];
    case 'thunderbolt-strike':
    case 'resounding-strike':
      return [{ kind: 'announce', line: { key: 'push', params: { feet: 10 } } }];
    case 'keeper-of-souls':
      return [{ kind: 'announce', line: { key: 'keeperOfSouls' } }];
    case 'tricksters-transposition':
    case 'improved-flare':
    case 'dampen-elements':
    case 'master-of-nature':
    case 'improved-reaper':
    case 'protective-bond':
    case 'voice-of-authority':
    case 'shield-of-the-faithful':
    case 'spell-breaker':
    case 'vigilant-blessing':
      return [{ kind: 'announce', line: { key: key.replace(/-([a-z])/g, (_, x: string) => x.toUpperCase()) } }];
    default:
      return [];
  }
}

const ALL_DAMAGE: NonNullable<EffectBody['resistances']> = ['acid', 'bludgeoning', 'cold', 'fire', 'force', 'lightning', 'necrotic', 'piercing', 'poison', 'psychic', 'radiant', 'slashing', 'thunder'];

/** Cleric features you switch on (by effect key). */
export const CLERIC_EFFECTS: Record<string, (x: { legacy: boolean; c: Character }) => EffectBody | undefined> = {
  // Half Cover for you and your allies in Twilight Sanctuary.
  'twilight-shroud': () => ({ mods: [{ target: 'ac', value: 2 }, { target: 'save', value: 2, ability: 'dex' }], notes: ['halfCover'] }),
  // Fly Speed equal to your Speed in dim light or darkness, until the end of your next turn.
  'steps-of-the-brave': () => ({ notes: ['flyEqualSpeed'] }),
  // While your bonded partner is at 0 HP.
  'enduring-unity': () => ({ mods: [{ target: 'attack', value: 0, advantage: true }, { target: 'check', value: 0, advantage: true }, { target: 'save', value: 0, advantage: true }], resistances: ALL_DAMAGE, notes: ['enduringUnity'] }),
  // One of the five types, picked again after each rest (the second pick is in the note).
  'indomitable-defense': () => ({ pickResistance: ['bludgeoning', 'necrotic', 'piercing', 'radiant', 'slashing'], notes: ['indomitableShare'], lasts: 'short' }),
  // Nonmagical Bludgeoning, Piercing and Slashing only.
  'avatar-of-battle': () => ({ resistances: ['bludgeoning', 'piercing', 'slashing'], notes: ['nonmagicalOnly'], lasts: 'untilEnded' }),
  // Switched on when a level 1+ spell of yours heals someone: they are blessed until the end of your next turn.
  atonement: () => ({ notes: ['atonementBlessed'] }),
};

/** Atonement: someone is blessed right now (its effect is on). */
export const hasBlessed = (c: Pick<Character, 'effects'>): boolean => (c.effects ?? []).some((e) => /^atonement$/i.test(e.name));
