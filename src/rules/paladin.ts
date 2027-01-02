/**
 * Paladin rules the content can't say by itself: Lay on Hands ending conditions (5 points each:
 * Poisoned, and from level 14 Restoring Touch's list; 2014: a poison or a disease), and capstones
 * whose daily use comes back by expending a spell slot (Holy Nimbus, Elder Champion, Living Legend,
 * Avenging Angel; the same wording in other classes works too). Pure functions.
 */
import { abilityModifier } from './abilities';
import type { EffectBody } from './effects';
import { castOptions, spendSlot, type CastOption } from './spellcasting';
import { spendUses, usesLeft } from './resources';
import type { Character, Condition, Feature } from './types';
import { currentSpeed } from './vitals';

/** What Lay on Hands can end: a condition, or a disease (2014). */
export type LayOnHandsCure = Condition | 'disease';

/** Points from the pool each cure costs. */
export const CURE_COST = 5;

/** Restoring Touch (2024 Paladin 14): the conditions Lay on Hands can also end. */
const RESTORING_TOUCH: Condition[] = ['blinded', 'charmed', 'deafened', 'frightened', 'paralyzed', 'stunned'];

/** The cures this Lay on Hands pool can pay for, in order; empty for any other feature. */
export function layOnHandsCures(c: Pick<Character, 'features'>, f: Feature): LayOnHandsCure[] {
  if (f.uses?.pool !== 'heal' || !/^lay on hands\b/i.test(f.name)) return [];
  const text = f.description ?? '';
  const out: LayOnHandsCure[] = [];
  if (/\bpoison/i.test(text)) out.push('poisoned');
  if (/\bdisease\b/i.test(text)) out.push('disease');
  if (c.features.some((x) => /^restoring touch\b/i.test(x.name))) out.push(...RESTORING_TOUCH);
  return out;
}

/**
 * End a condition with Lay on Hands: 5 points from the pool (they don't heal). On yourself the
 * condition is also taken off the sheet. Undefined when the pool has fewer than 5 points.
 */
export function cureWithLayOnHands(c: Character, featureId: string, cure: LayOnHandsCure, onSelf: boolean): { character: Character; removed: boolean } | undefined {
  const paid = spendUses(c, featureId, CURE_COST);
  if (!paid) return undefined;
  const has = cure !== 'disease' && (paid.conditions ?? []).includes(cure);
  if (!onSelf || !has) return { character: paid, removed: false };
  return { character: { ...paid, conditions: paid.conditions.filter((x) => x !== cure) }, removed: true };
}

const SLOT_RESTORE = /\b(?:restore|regain|again)\w*\b[^.]*?\blevel (\d)\+? (?:spell )?slot\b|\blevel (\d)\+? (?:spell )?slot\b[^.]*?\b(?:restore|regain)/i;

/**
 * The lowest spell slot level that gives this feature's use back ("Once per Long Rest, or restore the
 * use by expending a level 5 spell slot"), or undefined. The last such sentence counts (Aspect of the
 * Horsemen restores Runic Mastery with a level 4 slot, itself with a level 5 one).
 */
export function slotRestoreLevel(f: Pick<Feature, 'description' | 'uses'>): number | undefined {
  if (!f.uses) return undefined;
  const sentences = (f.description ?? '').split(/(?<=[.;])\s+/);
  for (let i = sentences.length - 1; i >= 0; i--) {
    const m = SLOT_RESTORE.exec(sentences[i]);
    if (m) return Number(m[1] ?? m[2]);
    if (PACT_RESTORE.test(sentences[i])) return 1;
  }
  return undefined;
}

/** "Expend a Pact Magic slot (no action) to regain the use" (Hurl Through Hell, Beguiling Defenses, Clairvoyant Combatant). */
const PACT_RESTORE = /\b(?:ex|s)pend\w* (?:a|one) Pact Magic slot\b[^.]*?\b(?:restore|regain)\w*\b[^.]*?\buses?\b|\b(?:restore|regain)\w*\b[^.]*?\buses?\b[^.]*?\bPact Magic slot\b/i;

/** Only a Pact Magic slot gives the use back (the 2024 Warlock patrons' wording). */
export const restoresWithPactSlot = (f: Pick<Feature, 'description' | 'uses'>): boolean => !!f.uses && PACT_RESTORE.test(f.description ?? '');

/** The slots that can give this feature's use back now, lowest first. */
export function restoreOptions(c: Character, f: Feature): CastOption[] {
  const min = slotRestoreLevel(f);
  if (!min) return [];
  const pactOnly = restoresWithPactSlot(f);
  return castOptions(c, min).filter((o) => !pactOnly || o.kind === 'pact');
}

/**
 * Give one use back by expending the lowest free spell slot the feature allows. Undefined when no use
 * is spent or no slot is free. Returns the slot level spent.
 */
export function restoreWithSlot(c: Character, f: Feature): { character: Character; level: number } | undefined {
  const min = slotRestoreLevel(f);
  const own = c.features.find((x) => x.id === f.id);
  if (!min || !own?.uses || own.uses.used === 0 || usesLeft(own) >= own.uses.max) return undefined;
  const option = restoreOptions(c, own)[0];
  const paid = option ? spendSlot(c, option) : undefined;
  if (!option || !paid) return undefined;
  return { character: { ...paid, features: paid.features.map((x) => (x.id === f.id && x.uses ? { ...x, uses: { ...x.uses, used: x.uses.used - 1 } } : x)), updatedAt: Date.now() }, level: option.level };
}

// ---- Paladin, Cleric and Druid features on the sheet: worked-out lines and Use buttons ----

/** A line of numbers for the feature card (`divine.lines.<key>` in the strings). */
export interface DivineLine {
  key: string;
  params?: Record<string, string | number>;
}

export type DivineButton =
  /** Nothing to spend: the button says the feature was used, with an optional line (`divine.used.<key>`). */
  | { kind: 'announce'; line?: DivineLine }
  /** Roll these dice and report the total (`divine.dice.<label>`). */
  | { kind: 'roll'; dice: string; label: string }
  /** Take damage meant for someone else: the player types the amount (Aura of the Guardian). */
  | { kind: 'takeInstead' };

/** Levels in the classes whose id matches (the whole level for a single-class character of that name). */
export function divineLevel(c: Pick<Character, 'classes' | 'className' | 'level'>, id: RegExp): number {
  if (c.classes?.length) return c.classes.filter((x) => id.test(x.classId)).reduce((n, x) => n + x.level, 0);
  return id.test((c.className ?? '').toLowerCase()) ? c.level : 0;
}

/** "Aura of Warding (2014)" → 'aura-of-warding'. */
export const divineKey = (name: string): string =>
  name
    .replace(/\s*\(2014\)\s*$/, '')
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

const mod1 = (c: Pick<Character, 'abilities'>, a: 'cha' | 'wis'): number => Math.max(1, abilityModifier(c.abilities[a]));
const isPaladin = (f: Pick<Feature, 'source'>): boolean => /\b(?:paladin|oath)\b/i.test(f.source ?? '');

/** Paladin auras that reach 10 feet, and 30 feet from Paladin level 18. */
const AURAS = /^aura-of-(?:protection|courage|devotion|warding|the-guardian|hate|conquest|the-sentinel|purity)$/;

/** Levels that give an Ability Score Improvement, when Martial Versatility lets you swap a Fighting Style. */
export function versatilityLevels(f: Pick<Feature, 'description'>): number[] {
  return /\bfighter\b/i.test(f.description ?? '') ? [4, 6, 8, 12, 14, 16, 19] : [4, 8, 12, 16, 19];
}

/** Lines worked out from the character for a Paladin feature (and the generic Martial and Cantrip Versatility). */
export function paladinLines(c: Character, f: Feature): DivineLine[] {
  const key = divineKey(f.name);
  if (key === 'martial-versatility' || key === 'cantrip-versatility') {
    const next = versatilityLevels(f).find((l) => l > c.level);
    const cantrip = key === 'cantrip-versatility';
    return [{ key: next ? (cantrip ? 'cantripSwap' : 'versatility') : cantrip ? 'cantripSwapDone' : 'versatilityDone', params: { next: next ?? 0 } }];
  }
  if (!isPaladin(f)) return [];
  const lvl = divineLevel(c, /^paladin/) || c.level;
  const aura = lvl >= 18 ? 30 : 10;
  if (AURAS.test(key)) return [{ key: 'auraRadius', params: { feet: aura } }, ...(key === 'aura-of-protection' ? [{ key: 'auraBonus', params: { bonus: mod1(c, 'cha') } }] : [])];
  const lay = c.features.find((x) => x.uses?.pool === 'heal' && /^lay on hands\b/i.test(x.name));
  switch (key) {
    case 'extra-attack':
      return [{ key: 'attacks', params: { count: 2 } }];
    case 'aura-expansion':
    case 'aura-improvements':
      return [{ key: 'auraNow', params: { feet: aura } }];
    case 'restoring-touch':
      return [{ key: 'restoringTouch', params: { cost: CURE_COST, left: lay ? usesLeft(lay) : 0 } }];
    case 'improved-death-coil':
      return [{ key: 'deathCoil', params: { cha: mod1(c, 'cha'), heal: lvl } }];
    case 'infusion-of-light':
      return [{ key: 'infusionOfLight', params: { cap: 5 * lvl } }];
    case 'divine-health':
      return [{ key: 'divineHealth' }];
    case 'aura-of-warding':
      return [{ key: 'auraWarding', params: { feet: aura } }];
    default:
      return [];
  }
}

/** Reactions and triggers a Paladin feature's Use button reports (nothing to spend). */
export function paladinButtons(c: Character, f: Feature): DivineButton[] {
  if (f.uses || f.cost || !isPaladin(f)) return [];
  switch (divineKey(f.name)) {
    case 'relentless-avenger':
      return [{ kind: 'announce', line: { key: 'relentlessAvenger', params: { feet: Math.floor(currentSpeed(c) / 2) } } }];
    case 'soul-of-vengeance':
      return [{ kind: 'announce', line: { key: 'soulOfVengeance' } }];
    case 'spellguard-strike':
      return [{ kind: 'announce', line: { key: 'spellguardStrike' } }];
    case 'spell-breaking-blade':
      return [{ kind: 'announce', line: { key: 'spellBreakingBlade' } }];
    case 'glorious-defense':
      return [{ kind: 'announce', line: { key: 'gloriousDefense', params: { ac: mod1(c, 'cha') } } }];
    case 'warrior-of-reconciliation':
      return [{ kind: 'announce', line: { key: 'reconciliation' } }];
    case 'aura-of-the-guardian':
    case 'divine-allegiance':
      return [{ kind: 'takeInstead' }];
    default:
      return [];
  }
}

/** Resistance to every damage type (Emissary of Redemption: damage other creatures deal you). */
const ALL: NonNullable<EffectBody['resistances']> = ['acid', 'bludgeoning', 'cold', 'fire', 'force', 'lightning', 'necrotic', 'piercing', 'poison', 'psychic', 'radiant', 'slashing', 'thunder'];

/** Effect notes used by the Paladin and Cleric effects below (strings in `effects.notes`). */
export const DIVINE_EFFECT_NOTES = ['nonmagicalOnly', 'emissary', 'flyEqualSpeed', 'enduringUnity', 'indomitableShare', 'atonementBlessed'] as const;

/** Paladin features you switch on (by effect key). */
export const PALADIN_EFFECTS: Record<string, (x: { legacy: boolean; c: Character }) => EffectBody | undefined> = {
  // Always under Protection from Evil and Good: switched on once, it stays.
  'purity-of-spirit': () => ({ notes: ['protection'], lasts: 'untilEnded' }),
  // Nonmagical Bludgeoning, Piercing and Slashing only: the note says so.
  'supernatural-resistance': () => ({ resistances: ['bludgeoning', 'piercing', 'slashing'], notes: ['nonmagicalOnly'], lasts: 'untilEnded' }),
  // Off against a creature you attacked, until your next Long Rest: switch it off then.
  'emissary-of-redemption': () => ({ resistances: ALL, notes: ['emissary'], lasts: 'untilEnded' }),
};
