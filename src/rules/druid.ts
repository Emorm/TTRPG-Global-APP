/**
 * Druid rules the content can't say by itself (2024): Wild Resurgence (a spell slot for a Wild Shape
 * use when none are left; once per Long Rest a Wild Shape use for a level 1 slot), Nature Magician
 * (Archdruid: Wild Shape uses into one slot, 2 levels per use, once per Long Rest), Natural Recovery's
 * free Circle of the Land spell, and the Wild Companion familiar. Pure functions.
 */
import { spendUses, usesLeft } from './resources';
import { castOptions, spellSlots, spendSlot, type CastOption } from './spellcasting';
import type { Character, Feature, Spell } from './types';

const byName = (c: Pick<Character, 'features'>, re: RegExp): Feature | undefined => c.features.find((f) => re.test(f.name));

/** The Wild Shape pool (2024 or 2014). */
export const wildShapePool = (c: Pick<Character, 'features'>): Feature | undefined => c.features.find((f) => /^wild shape$/i.test(f.name) && f.uses);

/** Features whose buttons live in the Druid controls, not in a plain Use button. */
export function isDruidConversion(f: Pick<Feature, 'name'>): boolean {
  return /^(?:wild resurgence|nature magician)$/i.test(f.name);
}

// ---- Wild Resurgence (Druid 5) ----

/** The slots that can buy a Wild Shape use back now: the Druid has Wild Resurgence and no uses left. */
export function resurgenceSlots(c: Character): CastOption[] {
  const pool = wildShapePool(c);
  if (!byName(c, /^wild resurgence$/i) || !pool || usesLeft(pool) > 0) return [];
  return castOptions(c, 1);
}

/** Expend a spell slot (no action) to regain one Wild Shape use, only with none left. The lowest slot by default. */
export function slotForWildShape(c: Character, option?: CastOption): Character | undefined {
  const options = resurgenceSlots(c);
  const pick = option ? options.find((o) => o.kind === option.kind && o.level === option.level) : options[0];
  const pool = wildShapePool(c);
  if (!pick || !pool) return undefined;
  const paid = spendSlot(c, pick);
  if (!paid) return undefined;
  return { ...paid, features: paid.features.map((f) => (f.id === pool.id && f.uses ? { ...f, uses: { ...f.uses, used: Math.max(0, f.uses.used - 1) } } : f)), updatedAt: Date.now() };
}

/** Whether a Wild Shape use can become a level 1 slot now: the once-per-Long-Rest use is left, a Wild Shape use is left and a level 1 slot is spent. */
export function canShapeForSlot(c: Character): boolean {
  const f = byName(c, /^wild resurgence$/i);
  const pool = wildShapePool(c);
  return !!f?.uses && usesLeft(f) > 0 && !!pool && usesLeft(pool) > 0 && (spellSlots(c)[0] ?? 0) > 0 && (c.slotsUsed[0] ?? 0) > 0;
}

/** Expend a Wild Shape use (no action) to gain a level 1 spell slot; once per Long Rest. */
export function wildShapeForSlot(c: Character): Character | undefined {
  if (!canShapeForSlot(c)) return undefined;
  const f = byName(c, /^wild resurgence$/i)!;
  const pool = wildShapePool(c)!;
  const paid = spendUses(spendUses(c, pool.id, 1)!, f.id, 1);
  if (!paid) return undefined;
  const slotsUsed = [...paid.slotsUsed];
  slotsUsed[0] -= 1;
  return { ...paid, slotsUsed, updatedAt: Date.now() };
}

// ---- Nature Magician (Druid 20) ----

/**
 * Slot levels Nature Magician can make now: 2 levels per Wild Shape use spent, a slot level the Druid
 * has with one of that level spent. Each entry says how many uses it costs.
 */
export function natureMagicianOptions(c: Character): { level: number; uses: number }[] {
  const f = byName(c, /^nature magician$/i);
  const pool = wildShapePool(c);
  if (!f?.uses || usesLeft(f) < 1 || !pool) return [];
  const max = spellSlots(c);
  const out: { level: number; uses: number }[] = [];
  for (let uses = 1; uses <= usesLeft(pool); uses++) {
    const level = uses * 2;
    if ((max[level - 1] ?? 0) > 0 && (c.slotsUsed[level - 1] ?? 0) > 0) out.push({ level, uses });
  }
  return out;
}

/** Turn Wild Shape uses into one spell slot of twice that level (no action); once per Long Rest. */
export function natureMagician(c: Character, level: number): Character | undefined {
  const option = natureMagicianOptions(c).find((o) => o.level === level);
  if (!option) return undefined;
  const f = byName(c, /^nature magician$/i)!;
  const pool = wildShapePool(c)!;
  const paid = spendUses(spendUses(c, pool.id, option.uses)!, f.id, 1);
  if (!paid) return undefined;
  const slotsUsed = [...paid.slotsUsed];
  slotsUsed[level - 1] -= 1;
  return { ...paid, slotsUsed, updatedAt: Date.now() };
}

// ---- Natural Recovery (Circle of the Land 6) ----

/** A Circle of the Land spell (from the land choice or its later levels). */
export const isLandCircleSpell = (spell: Pick<Spell, 'from'>): boolean => /^Circle of the Land Spells\b/.test(spell.from ?? '');

/**
 * The feature that casts this spell for free: Natural Recovery's once-per-Long-Rest Circle of the Land
 * spell of level 1 or higher. Undefined for other spells or without the feature.
 */
export function naturalRecoveryFor(c: Pick<Character, 'features'>, spell: Pick<Spell, 'from' | 'level'>): Feature | undefined {
  if (spell.level < 1 || !isLandCircleSpell(spell)) return undefined;
  return c.features.find((f) => /^natural recovery: free circle spell$/i.test(f.name) && f.uses);
}

// ---- Wild Companion (Druid 2) ----

/** The Druid can summon a familiar with Wild Companion (2024 or 2014). */
export const hasWildCompanion = (c: Pick<Character, 'features'>): boolean => c.features.some((f) => /^wild companion$/i.test(f.name));

/** Circle of Vermin: Wild Companion familiars can be these swarms. */
export const VERMIN_SWARMS = ['swarm-of-bats', 'swarm-of-piranhas', 'swarm-of-rats'] as const;

export const hasVerminCompanions = (c: Pick<Character, 'features'>): boolean => c.features.some((f) => /^vermin companions$/i.test(f.name));

// ---- Improved Elemental Fury (Druid 15) ----

/**
 * Potent Spellcasting at Druid 15: a Druid cantrip with a range of 10 feet or more reaches 300 feet
 * further. The range as shown ("120 feet"), or undefined when it doesn't change.
 */
export function potentRange(c: Pick<Character, 'features'>, spell: Pick<Spell, 'level' | 'classId' | 'range'>): string | undefined {
  if (spell.level !== 0 || !/^druid/.test(spell.classId ?? '')) return undefined;
  if (!c.features.some((f) => /^elemental fury: potent spellcasting$/i.test(f.name)) || !c.features.some((f) => /^improved elemental fury$/i.test(f.name))) return undefined;
  const m = /^(\d+)\s*(feet|foot|ft\.?)/i.exec(spell.range ?? '');
  if (!m || Number(m[1]) < 10) return undefined;
  return `${Number(m[1]) + 300} ${m[2]}${(spell.range ?? '').slice(m[0].length)}`;
}

/**
 * Cosmic Omen (Stars 6): after each Long Rest a d6 sets the omen, even = Weal, odd = Woe. `key` is the
 * build choice that holds it (the 2024 feature has one; older versions only report the result).
 */
export function cosmicOmen(f: Pick<Feature, 'id' | 'name'>, d6: number): { omen: 'weal' | 'woe'; key?: string } | undefined {
  if (!/^cosmic omen$/i.test(f.name)) return undefined;
  return { omen: d6 % 2 === 0 ? 'weal' : 'woe', ...(f.id.startsWith('b:') ? { key: `${f.id.slice(2)}/omen` } : {}) };
}
