/**
 * Paladin rules the content can't say by itself: Lay on Hands ending conditions (5 points each:
 * Poisoned, and from level 14 Restoring Touch's list; 2014: a poison or a disease), and capstones
 * whose daily use comes back by expending a spell slot (Holy Nimbus, Elder Champion, Living Legend,
 * Avenging Angel; the same wording in other classes works too). Pure functions.
 */
import { castOptions, spendSlot, type CastOption } from './spellcasting';
import { spendUses, usesLeft } from './resources';
import type { Character, Condition, Feature } from './types';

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
