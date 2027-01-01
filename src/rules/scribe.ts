/**
 * Scribing a Spell Scroll (2024 Player's Handbook, in our own words). The scribe needs proficiency in
 * Arcana, or with Calligrapher's Supplies and the supplies at hand; the spell prepared (a cantrip
 * known) every day of the work; its Material components; and the gold and days the table below asks.
 * The app finishes the scroll at once and shows the days, so the GM decides when it is really done.
 */
import type { ItemDef, SpellDef } from '../content/types';
import { componentCheck, spendComponents } from './components';
import { payCoins } from './crafting';
import { itemFromDef } from './items';
import type { Character, Item, Spell } from './types';

/** Gold and days of work to scribe a scroll, by spell level (0 = cantrip). */
export const SCRIBE_COST: readonly { gp: number; days: number }[] = [
  { gp: 15, days: 1 },
  { gp: 25, days: 1 },
  { gp: 100, days: 3 },
  { gp: 150, days: 5 },
  { gp: 1000, days: 10 },
  { gp: 1500, days: 25 },
  { gp: 10000, days: 40 },
  { gp: 12500, days: 50 },
  { gp: 15000, days: 60 },
  { gp: 50000, days: 120 },
];

export type ScribeProblem = 'noProficiency' | 'noSupplies' | 'notPrepared' | 'noMaterial' | 'noMoney' | 'noScrollItem';

export interface ScribePlan {
  level: number;
  gp: number;
  days: number;
  /** What stops it now; empty when it can be done. */
  problems: ScribeProblem[];
  /** Proficiency that allows it: Arcana, or Calligrapher's Supplies. */
  by?: 'arcana' | 'calligraphy';
  /** Costly components the scribing uses up ("diamond dust worth 100 GP"). */
  uses: { name: string; gp?: number }[];
}

const CALLIGRAPHY = /calligrapher/i;

/** The catalogue's Spell Scroll for this level ('spell-scroll-cantrip', 'spell-scroll-3'). */
export function scrollItemId(level: number): string {
  return `spell-scroll-${level === 0 ? 'cantrip' : level}`;
}

/** Whether (and how) the character can scribe `spell`, and what it costs. */
export function scribePlan(c: Character, spell: Spell, def: SpellDef | undefined, items: Record<string, ItemDef>): ScribePlan {
  const level = Math.max(0, Math.min(9, def?.level ?? spell.level));
  const { gp, days } = SCRIBE_COST[level];
  const problems: ScribeProblem[] = [];
  const arcana = (c.skills.arcana ?? 0) > 0;
  const trained = CALLIGRAPHY.test(c.training.tools);
  const supplies = c.inventory.some((i) => i.quantity > 0 && CALLIGRAPHY.test(i.name));
  const by = arcana ? 'arcana' : trained && supplies ? 'calligraphy' : undefined;
  if (!by) problems.push(trained ? 'noSupplies' : 'noProficiency');
  if (!(level === 0 || spell.prepared || spell.alwaysPrepared)) problems.push('notPrepared');
  // Only the Material part counts: nobody casts the spell, so Verbal and free hands don't matter.
  const check = componentCheck(c, spell, def, items);
  if (check.material?.missing) problems.push('noMaterial');
  if (!payCoins(c.currency, gp)) problems.push('noMoney');
  if (!items[scrollItemId(level)]) problems.push('noScrollItem');
  return { level, gp, days, problems, by, uses: (check.material?.use ?? []).map((u) => ({ name: u.name, gp: u.gp })) };
}

/**
 * Scribe the scroll: pay the gold, use up costly consumed components, and add the Spell Scroll with
 * the spell on it. Undefined when something stops it (see scribePlan).
 */
export function scribeScroll(c: Character, spell: Spell, def: SpellDef | undefined, items: Record<string, ItemDef>): { character: Character; scroll: Item; plan: ScribePlan } | undefined {
  const plan = scribePlan(c, spell, def, items);
  if (plan.problems.length) return undefined;
  const currency = payCoins(c.currency, plan.gp)!;
  const paid = spendComponents({ ...c, currency }, componentCheck(c, spell, def, items));
  const spellId = def?.id ?? spell.spellId;
  const scroll: Item = { ...itemFromDef(items[scrollItemId(plan.level)]), name: `Spell Scroll (${def?.name ?? spell.name})`, quantity: 1, ...(spellId ? { scrollSpellId: spellId } : {}) };
  return { character: { ...paid, inventory: [...paid.inventory, scroll], updatedAt: Date.now() }, scroll, plan };
}
