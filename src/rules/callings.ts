/**
 * Spells that call creatures from a list (Summon Greater Demon, Infernal Calling, the 2014 Conjure
 * spells, Animate Dead, Find Greater Steed): which creatures qualify at a slot level, and how many
 * come. The creatures are stat blocks in the library (BeastDef, any creature type); their subtype
 * ('demon', 'devil') is in `tags`. Tasha's-style "Summon X" spells use templates instead (summons.ts).
 */
import type { BeastDef } from '../content/types';

export interface CallingDef {
  id: string;
  /** Spell ids that use this list (2014 and 2024 versions). */
  spells: string[];
  /** The spell's base level. */
  level: number;
  /** Creature types allowed, lower case ('fiend', 'elemental'). */
  types: string[];
  /** If set, the creature needs one of these tags ('demon'). */
  tags?: string[];
  /** Creatures that count for `tags` though their stat block has no tag (the SRD imp and quasit). */
  alsoIds?: string[];
  /** Only these creatures (by id), when the spell names them (Animate Dead, Find Greater Steed). */
  ids?: string[];
  /**
   * How the CR limit and the number of creatures work:
   * - 'single': one creature up to `cr` (+ `crPerSlot` for each slot level above the spell's).
   * - 'table': the 2014 Conjure tables: one of CR 2, two of CR 1, four of CR 1/2 or eight of CR 1/4
   *   (`tableMax` is the highest row), the number multiplied at the slots in `multiplyAt`.
   * - 'count': `count` creatures, plus `countPerSlot` for each slot level above the spell's.
   */
  mode: 'single' | 'table' | 'count';
  cr?: number;
  crPerSlot?: number;
  tableMax?: number;
  multiplyAt?: number[];
  count?: number;
  countPerSlot?: number;
  /** Creatures that only join from a given slot level (Create Undead's ghasts, wights and mummies). */
  fromSlot?: Record<string, number>;
}

const DEMON = { types: ['fiend'], tags: ['demon'], alsoIds: ['quasit'] };

export const CALLINGS: CallingDef[] = [
  { id: 'greater-demon', spells: ['summon-greater-demon'], level: 4, ...DEMON, mode: 'single', cr: 5, crPerSlot: 1 },
  { id: 'lesser-demons', spells: ['summon-lesser-demons'], level: 3, ...DEMON, mode: 'table', tableMax: 1, multiplyAt: [6, 8] },
  { id: 'infernal-calling', spells: ['infernal-calling'], level: 5, types: ['fiend'], tags: ['devil'], alsoIds: ['imp'], mode: 'single', cr: 6, crPerSlot: 1 },
  { id: 'conjure-elemental', spells: ['conjure-elemental-2014'], level: 5, types: ['elemental'], mode: 'single', cr: 5, crPerSlot: 1 },
  { id: 'conjure-minor-elementals', spells: ['conjure-minor-elementals-2014'], level: 4, types: ['elemental'], mode: 'table', tableMax: 2, multiplyAt: [6, 8] },
  { id: 'conjure-celestial', spells: ['conjure-celestial-2014'], level: 7, types: ['celestial'], mode: 'single', cr: 4, crPerSlot: 0.5 },
  { id: 'conjure-fey', spells: ['conjure-fey-2014'], level: 6, types: ['fey', 'beast'], mode: 'single', cr: 6, crPerSlot: 1 },
  { id: 'conjure-woodland-beings', spells: ['conjure-woodland-beings-2014'], level: 4, types: ['fey'], mode: 'table', tableMax: 2, multiplyAt: [6, 8] },
  { id: 'conjure-animals', spells: ['conjure-animals-2014'], level: 3, types: ['beast'], mode: 'table', tableMax: 2, multiplyAt: [5, 7, 9] },
  { id: 'animate-dead', spells: ['animate-dead', 'animate-dead-2014'], level: 3, types: ['undead'], ids: ['skeleton', 'zombie'], mode: 'count', count: 1, countPerSlot: 2 },
  { id: 'sticks-to-snakes', spells: ['sticks-to-snakes'], level: 4, types: ['beast'], ids: ['venomous-snake'], mode: 'count', count: 4, countPerSlot: 2 },
  { id: 'danse-macabre', spells: ['danse-macabre'], level: 5, types: ['undead'], ids: ['skeleton', 'zombie'], mode: 'count', count: 5, countPerSlot: 2 },
  {
    id: 'create-undead',
    spells: ['create-undead', 'create-undead-2014'],
    level: 6,
    types: ['undead'],
    ids: ['ghoul', 'ghast', 'wight', 'mummy'],
    fromSlot: { ghast: 8, wight: 8, mummy: 9 },
    mode: 'count',
    count: 3,
    countPerSlot: 1,
  },
  { id: 'finger-of-death', spells: ['finger-of-death', 'finger-of-death-2014'], level: 7, types: ['undead'], ids: ['zombie'], mode: 'count', count: 1 },
  {
    id: 'find-greater-steed',
    spells: ['find-greater-steed'],
    level: 4,
    types: ['beast', 'monstrosity', 'celestial', 'fey'],
    ids: ['griffon', 'pegasus', 'peryton', 'dire-wolf', 'rhinoceros', 'saber-toothed-tiger'],
    mode: 'count',
    count: 1,
  },
];

export function callingForSpell(spellId: string | undefined): CallingDef | undefined {
  return spellId ? CALLINGS.find((c) => c.spells.includes(spellId)) : undefined;
}

/** The highest CR allowed at this slot level. */
export function callingMaxCr(def: CallingDef, slot: number): number {
  if (def.mode === 'table') return def.tableMax ?? 2;
  if (def.mode === 'single') return Math.floor((def.cr ?? 0) + (def.crPerSlot ?? 0) * Math.max(0, slot - def.level));
  return 30;
}

/** How many creatures of this CR come at this slot level. */
export function callingCount(def: CallingDef, cr: number, slot: number): number {
  if (def.mode === 'single') return 1;
  if (def.mode === 'count') return (def.count ?? 1) + (def.countPerSlot ?? 0) * Math.max(0, slot - def.level);
  const base = cr >= 2 ? 1 : cr >= 1 ? 2 : cr >= 0.5 ? 4 : 8;
  return base * (1 + (def.multiplyAt ?? []).filter((l) => slot >= l).length);
}

/** Creatures the spell can call at this slot level, strongest first. */
export function callingChoices(def: CallingDef, slot: number, beasts: Record<string, BeastDef>): { beast: BeastDef; count: number }[] {
  const maxCr = callingMaxCr(def, slot);
  return Object.values(beasts)
    .filter((b) => def.types.includes(b.type.toLowerCase()))
    .filter((b) => !def.tags || def.tags.some((tag) => b.tags?.includes(tag)) || !!def.alsoIds?.includes(b.id))
    .filter((b) => !def.ids || def.ids.some((id) => b.id === id || b.id.startsWith(`${id}-`)))
    .filter((b) => b.cr <= maxCr)
    .filter((b) => {
      const key = def.ids?.find((id) => b.id === id || b.id.startsWith(`${id}-`));
      return !key || slot >= (def.fromSlot?.[key] ?? 0);
    })
    .filter((b) => def.mode !== 'table' || b.cr >= 0.25)
    .sort((a, b) => b.cr - a.cr || a.name.localeCompare(b.name))
    .map((beast) => ({ beast, count: callingCount(def, beast.cr, slot) }));
}
