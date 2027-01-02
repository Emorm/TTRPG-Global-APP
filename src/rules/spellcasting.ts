/** Spell slots (SRD 5.2.1 tables), Pact Magic and casting. */
import { featSlots } from './featHooks';
import type { CasterType, Character } from './types';

/** Full caster slots by class level: index = level − 1, inner array index 0 = 1st-level slots. */
const FULL_CASTER: number[][] = [
  [2],
  [3],
  [4, 2],
  [4, 3],
  [4, 3, 2],
  [4, 3, 3],
  [4, 3, 3, 1],
  [4, 3, 3, 2],
  [4, 3, 3, 3, 1],
  [4, 3, 3, 3, 2],
  [4, 3, 3, 3, 2, 1],
  [4, 3, 3, 3, 2, 1],
  [4, 3, 3, 3, 2, 1, 1],
  [4, 3, 3, 3, 2, 1, 1],
  [4, 3, 3, 3, 2, 1, 1, 1],
  [4, 3, 3, 3, 2, 1, 1, 1],
  [4, 3, 3, 3, 2, 1, 1, 1, 1],
  [4, 3, 3, 3, 3, 1, 1, 1, 1],
  [4, 3, 3, 3, 3, 2, 1, 1, 1],
  [4, 3, 3, 3, 3, 2, 2, 1, 1],
];

export const CLASS_CASTER_TYPE: Record<string, CasterType> = {
  bard: 'full',
  cleric: 'full',
  druid: 'full',
  sorcerer: 'full',
  wizard: 'full',
  paladin: 'half',
  ranger: 'half',
  warlock: 'pact',
};

export function casterType(c: Pick<Character, 'className' | 'casterType'>): CasterType {
  return c.casterType ?? CLASS_CASTER_TYPE[c.className.trim().toLowerCase()] ?? 'none';
}

/**
 * Effective caster level for the full-caster slot table (single-class): half casters round up from
 * level 1 (2024), third casters (Eldritch Knight, Arcane Trickster) round up from level 3.
 * Multiclassing rounds differently: see multiclassCasterLevel.
 */
function slotTableLevel(type: CasterType, level: number): number {
  if (type === 'full') return level;
  if (type === 'half') return Math.ceil(level / 2);
  if (type === 'third') return level < 3 ? 0 : Math.ceil(level / 3);
  return 0;
}

/**
 * Multiclass spellcaster level (2024): all full-caster levels, half of half-caster levels rounded up,
 * a third of third-caster levels rounded down. Pact Magic is separate.
 */
export function multiclassCasterLevel(classes: { level: number; caster: CasterType }[]): number {
  let total = 0;
  for (const c of classes) {
    if (c.caster === 'full') total += c.level;
    else if (c.caster === 'half') total += Math.ceil(c.level / 2);
    else if (c.caster === 'third') total += Math.floor(c.level / 3);
  }
  return Math.min(total, 20);
}

type SlotInput = Pick<Character, 'className' | 'casterType' | 'level' | 'classes'> & Partial<Pick<Character, 'features'>>;

/** Maximum spell slots per spell level (index 0 = 1st). Empty for non-casters and Warlocks. */
export function spellSlots(c: SlotInput): number[] {
  const casters = c.classes?.filter((x) => x.caster !== 'none' && x.caster !== 'pact') ?? [];
  if (c.classes && c.classes.length > 1) {
    // One slot-casting class: its own table; several: the multiclass table.
    const tableLevel = casters.length === 1 ? slotTableLevel(casters[0].caster, casters[0].level) : multiclassCasterLevel(casters);
    // Boon of High Magic: one more level 9 slot (featHooks.ts).
    return tableLevel > 0 ? featSlots(c, [...FULL_CASTER[tableLevel - 1]]) : [];
  }
  const tableLevel = slotTableLevel(casterType(c), Math.min(Math.max(c.level, 1), 20));
  return tableLevel > 0 ? featSlots(c, [...FULL_CASTER[tableLevel - 1]]) : [];
}

/** Warlock Pact Magic: number of slots and their (single) level. Uses Warlock levels only. */
export function pactSlots(c: SlotInput): { count: number; level: number } {
  const pactClass = c.classes && c.classes.length > 1 ? c.classes.find((x) => x.caster === 'pact') : undefined;
  if (c.classes && c.classes.length > 1 && !pactClass) return { count: 0, level: 0 };
  if (!pactClass && casterType(c) !== 'pact') return { count: 0, level: 0 };
  const lvl = Math.min(Math.max(pactClass?.level ?? c.level, 1), 20);
  const count = lvl === 1 ? 1 : lvl <= 10 ? 2 : lvl <= 16 ? 3 : 4;
  const level = Math.min(5, Math.ceil(lvl / 2));
  return { count, level };
}

/** Slots of a level, with extra slots that last until the next Long Rest (Drain Magic Item). */
export function slotMax(c: Character, spellLevel: number): number {
  return (spellSlots(c)[spellLevel - 1] ?? 0) + (c.bonusSlots?.[spellLevel - 1] ?? 0);
}

export function slotsAvailable(c: Character, spellLevel: number): number {
  const max = slotMax(c, spellLevel);
  return Math.max(0, max - (c.slotsUsed[spellLevel - 1] ?? 0));
}

export function pactSlotsAvailable(c: Character): number {
  return Math.max(0, pactSlots(c).count - c.pactSlotsUsed);
}

/** The ways a spell of `spellLevel` can be cast right now: slot levels (≥ spell level) and/or a pact slot. */
export interface CastOption {
  kind: 'slot' | 'pact';
  level: number;
}

export function castOptions(c: Character, spellLevel: number): CastOption[] {
  if (spellLevel === 0) return [];
  const options: CastOption[] = [];
  spellSlots(c).forEach((_, i) => {
    const level = i + 1;
    if (level >= spellLevel && slotsAvailable(c, level) > 0) options.push({ kind: 'slot', level });
  });
  const pact = pactSlots(c);
  if (pact.level >= spellLevel && pactSlotsAvailable(c) > 0) options.push({ kind: 'pact', level: pact.level });
  return options;
}

/** Spend a slot. Returns undefined if no such slot is free. */
export function spendSlot(c: Character, option: CastOption): Character | undefined {
  if (option.kind === 'pact') {
    if (pactSlotsAvailable(c) === 0) return undefined;
    return { ...c, pactSlotsUsed: c.pactSlotsUsed + 1, updatedAt: Date.now() };
  }
  if (slotsAvailable(c, option.level) === 0) return undefined;
  const slotsUsed = [...c.slotsUsed];
  while (slotsUsed.length < option.level) slotsUsed.push(0);
  slotsUsed[option.level - 1] += 1;
  return { ...c, slotsUsed, updatedAt: Date.now() };
}

/** Manually set how many slots of a level are spent (tap a slot pip). */
export function setSlotsUsed(c: Character, spellLevel: number, used: number): Character {
  const max = slotMax(c, spellLevel);
  const slotsUsed = [...c.slotsUsed];
  while (slotsUsed.length < spellLevel) slotsUsed.push(0);
  slotsUsed[spellLevel - 1] = Math.min(Math.max(used, 0), max);
  return { ...c, slotsUsed, updatedAt: Date.now() };
}

export function setPactSlotsUsed(c: Character, used: number): Character {
  return { ...c, pactSlotsUsed: Math.min(Math.max(used, 0), pactSlots(c).count), updatedAt: Date.now() };
}
