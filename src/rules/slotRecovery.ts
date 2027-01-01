import { proficiencyBonus } from './abilities';
import { usesLeft } from './resources';
import { spellSlots, spendSlot, type CastOption } from './spellcasting';
import type { Character, Feature } from './types';

/**
 * Getting spell slots back or trading them (2024): Arcane Recovery (Wizard) and Natural Recovery
 * (Circle of the Land) after a Short Rest, and the Sorcerer's Font of Magic and Sorcerous Restoration.
 */

const RECOVERY: { name: RegExp; classId: string }[] = [
  { name: /^Arcane Recovery\b/i, classId: 'wizard' },
  { name: /^Natural Recovery\b/i, classId: 'druid' },
];

const byName = (c: Character, re: RegExp): Feature | undefined => c.features.find((f) => re.test(f.name) && f.uses);

/** Levels in a class (the whole level for a single-class character of that class). */
export function classLevel(c: Character, classId: string): number {
  if (c.classes?.length) return c.classes.find((x) => x.classId === classId)?.level ?? 0;
  return c.className.toLowerCase() === classId ? c.level : 0;
}

export interface SlotRecovery {
  feature: Feature;
  /** Combined slot levels you may recover: half the class level, rounded up. */
  budget: number;
  /** Highest slot level it can bring back. */
  maxLevel: number;
  /** At most this many slots at once (Harness Divine Power: one). */
  maxSlots?: number;
  /** Another pool that pays too, one use (Harness Divine Power spends a Channel Divinity use). */
  also?: Feature;
}

/** The Channel Divinity pool itself (not one of its options). */
const channelDivinity = (c: Character): Feature | undefined => c.features.find((f) => /^channel divinity\b/i.test(f.name) && !/:/.test(f.name) && f.uses?.max);

/** The slot-recovery features you have (with their budgets), used or not. */
export function slotRecoveries(c: Character): SlotRecovery[] {
  const out: SlotRecovery[] = [];
  for (const r of RECOVERY) {
    const feature = byName(c, r.name);
    // The 2014 class counts too (Circle of the Land (2014) on the 2014 Druid).
    const level = classLevel(c, r.classId) || classLevel(c, `${r.classId}-2014`);
    // An attuned Arcane Grimoire: Arcane Recovery brings back 1 more level of slots.
    const grimoire = r.classId === 'wizard' && c.inventory.some((i) => i.attuned && /arcane grimoire/i.test(i.name)) ? 1 : 0;
    if (feature && level > 0) out.push({ feature, budget: Math.ceil(level / 2) + grimoire, maxLevel: 5 });
  }
  // Harness Divine Power (2014, TCE; Cleric and Paladin): one slot of a level up to half your Proficiency Bonus, rounded up.
  const cd = channelDivinity(c);
  for (const feature of c.features.filter((f) => /^harness divine power\b/i.test(f.name) && f.uses?.max)) {
    const top = Math.ceil(proficiencyBonus(c.level) / 2);
    if (cd) out.push({ feature, budget: top, maxLevel: top, maxSlots: 1, also: cd });
  }
  return out;
}

/**
 * Recover expended slots (`levels`, one entry per slot, e.g. [2, 1]) with a recovery feature. The
 * total must fit the budget, each slot must be level 5 or lower and actually expended. Spends the use.
 */
export function recoverSlots(c: Character, featureId: string, levels: number[]): Character | undefined {
  const rec = slotRecoveries(c).find((r) => r.feature.id === featureId);
  if (!rec || usesLeft(rec.feature) < 1 || !levels.length) return undefined;
  if (levels.reduce((a, b) => a + b, 0) > rec.budget || levels.some((l) => l < 1 || l > rec.maxLevel)) return undefined;
  if (rec.maxSlots && levels.length > rec.maxSlots) return undefined;
  if (rec.also && usesLeft(rec.also) < 1) return undefined;
  const used = [...c.slotsUsed];
  for (const l of levels) {
    if ((used[l - 1] ?? 0) < 1) return undefined;
    used[l - 1] -= 1;
  }
  const features = c.features.map((f) => (f.id === featureId || f.id === rec.also?.id ? { ...f, uses: { ...f.uses!, used: f.uses!.used + 1 } } : f));
  return { ...c, slotsUsed: used, features, updatedAt: Date.now() };
}

/** Font of Magic (2024): Sorcery Points to make a slot of level 1–5, and the Sorcerer level needed. */
export const SLOT_POINT_COST = [2, 3, 5, 6, 7] as const;
export const SLOT_MIN_SORCERER_LEVEL = [2, 3, 5, 7, 9] as const;

export const fontOfMagic = (c: Character): Feature | undefined => byName(c, /^Font of Magic\b/i);

/** Expend a slot (or a Pact slot) to gain Sorcery Points equal to its level (no action). */
export function slotToPoints(c: Character, option: CastOption): Character | undefined {
  const font = fontOfMagic(c);
  if (!font?.uses || font.uses.used <= 0) return undefined;
  const spent = spendSlot(c, option);
  if (!spent) return undefined;
  const used = Math.max(0, font.uses.used - option.level);
  return { ...spent, features: spent.features.map((f) => (f.id === font.id ? { ...f, uses: { ...font.uses!, used } } : f)) };
}

/** Slot levels you can make with Sorcery Points right now: enough points, Sorcerer level and a spent slot. */
export function slotsToMake(c: Character): number[] {
  const font = fontOfMagic(c);
  if (!font) return [];
  // The 2014 class makes slots the same way.
  const level = classLevel(c, 'sorcerer') + classLevel(c, 'sorcerer-2014');
  const max = spellSlots(c);
  return SLOT_POINT_COST.map((_, i) => i + 1).filter(
    (l) => level >= SLOT_MIN_SORCERER_LEVEL[l - 1] && usesLeft(font) >= SLOT_POINT_COST[l - 1] && (max[l - 1] ?? 0) > 0 && (c.slotsUsed[l - 1] ?? 0) > 0,
  );
}

/** Turn Sorcery Points into a spell slot (Bonus Action). Only refills a spent slot of that level. */
export function pointsToSlot(c: Character, level: number): Character | undefined {
  const font = fontOfMagic(c);
  if (!font?.uses || !slotsToMake(c).includes(level)) return undefined;
  const slotsUsed = [...c.slotsUsed];
  slotsUsed[level - 1] -= 1;
  const features = c.features.map((f) => (f.id === font.id ? { ...f, uses: { ...font.uses!, used: font.uses!.used + SLOT_POINT_COST[level - 1] } } : f));
  return { ...c, slotsUsed, features, updatedAt: Date.now() };
}

/** Sorcerous Restoration: points it would give back now (half your Sorcerer level, round down). */
export function restorationPoints(c: Character): number {
  const font = fontOfMagic(c);
  const resto = byName(c, /^Sorcerous Restoration\b/i);
  if (!font?.uses || !resto || usesLeft(resto) < 1) return 0;
  return Math.min(font.uses.used, Math.floor(classLevel(c, 'sorcerer') / 2));
}

/** Use Sorcerous Restoration after a Short Rest. */
export function sorcerousRestoration(c: Character): { character: Character; regained: number } | undefined {
  const regained = restorationPoints(c);
  const font = fontOfMagic(c);
  const resto = byName(c, /^Sorcerous Restoration\b/i);
  if (!regained || !font?.uses || !resto?.uses) return undefined;
  const features = c.features.map((f) =>
    f.id === font.id ? { ...f, uses: { ...font.uses!, used: font.uses!.used - regained } } : f.id === resto.id ? { ...f, uses: { ...resto.uses!, used: resto.uses!.used + 1 } } : f,
  );
  return { character: { ...c, features, updatedAt: Date.now() }, regained };
}

// ---- Mystic Focus (Warrior of the Mystic Arts, Arcana Unleashed): slots and Focus Points ----

/** Focus Points that recover a slot of level 1–4, and the Monk level each needs. */
export const MYSTIC_SLOT_COST = [2, 3, 5, 6] as const;
export const MYSTIC_MIN_MONK_LEVEL = [6, 7, 13, 19] as const;

/** Mystic Focus and the Focus pool it trades with, when the character has both. */
export function mysticFocus(c: Character): { feature: Feature; pool: Feature } | undefined {
  const feature = c.features.find((f) => /^mystic focus\b/i.test(f.name));
  const pool = c.features.find((f) => f.uses && /^(?:monk's focus|focus points|ki)\b/i.test(f.name));
  return feature && pool?.uses ? { feature, pool } : undefined;
}

/** Expend a slot (no action) to regain Focus Points equal to its level, never past the maximum. */
export function slotToFocus(c: Character, option: CastOption): Character | undefined {
  const m = mysticFocus(c);
  if (!m?.pool.uses || m.pool.uses.used <= 0) return undefined;
  const spent = spendSlot(c, option);
  if (!spent) return undefined;
  const used = Math.max(0, m.pool.uses.used - option.level);
  return { ...spent, features: spent.features.map((f) => (f.id === m.pool.id ? { ...f, uses: { ...m.pool.uses!, used } } : f)), updatedAt: Date.now() };
}

/** Slot levels Mystic Focus can recover now: enough Focus Points, Monk level and a spent slot of that level. */
export function focusSlotsToRecover(c: Character): number[] {
  const m = mysticFocus(c);
  if (!m) return [];
  const level = classLevel(c, 'monk') || classLevel(c, 'monk-2014');
  const max = spellSlots(c);
  return MYSTIC_SLOT_COST.map((_, i) => i + 1).filter(
    (l) => level >= MYSTIC_MIN_MONK_LEVEL[l - 1] && usesLeft(m.pool) >= MYSTIC_SLOT_COST[l - 1] && (max[l - 1] ?? 0) > 0 && (c.slotsUsed[l - 1] ?? 0) > 0,
  );
}

/** Spend Focus Points to recover one spent slot (after a Short Rest or Uncanny Metabolism). */
export function focusToSlot(c: Character, level: number): Character | undefined {
  const m = mysticFocus(c);
  if (!m?.pool.uses || !focusSlotsToRecover(c).includes(level)) return undefined;
  const slotsUsed = [...c.slotsUsed];
  slotsUsed[level - 1] -= 1;
  const features = c.features.map((f) => (f.id === m.pool.id ? { ...f, uses: { ...m.pool.uses!, used: m.pool.uses!.used + MYSTIC_SLOT_COST[level - 1] } } : f));
  return { ...c, slotsUsed, features, updatedAt: Date.now() };
}
