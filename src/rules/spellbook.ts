/**
 * A Wizard's spellbook (2024). The builder's spellbook choice holds the spells gained by level (six at
 * level 1, two more each level); spells found on the way can also be copied in: a level 1+ Wizard
 * spell of a level you have slots for, 2 hours and 50 GP per spell level. From a Spell Scroll it takes
 * an Intelligence (Arcana) check against DC 10 + the spell's level, and the scroll is destroyed either
 * way. Copied spells go in the build's `c:<class>/copied` list and can be prepared like the others.
 */
import { applyBuild, type Library } from './builder';
import { setChoice } from './builder/build';
import { payCoins } from './crafting';
import type { Rng } from './dice';
import { naturalD20, rollD20 } from './dice';
import { skillCheck } from './proficiency';
import { scrollLevel } from './scrolls';
import type { Character } from './types';
import { halfCopyCost } from './wizard';

export const COPY_GP_PER_LEVEL = 50;
export const COPY_HOURS_PER_LEVEL = 2;

/** The class whose spells go in a spellbook, if the character has one (a builder Wizard). */
export function spellbookClass(c: Character, lib: Library): string | undefined {
  if (!c.build) return undefined;
  return c.build.classes.map((x) => x.classId).find((id) => !!lib.classes[id]?.spellcasting?.spellbook);
}

/** Spells in the book: those gained by level, those a feature adds for free (Evocation Savant) and those copied in. */
export function spellbookSpells(c: Character, classId: string): string[] {
  const ch = c.build?.choices ?? {};
  const keys = Object.keys(ch).filter((k) => k.startsWith(`c:${classId}/`) && /\/(spellbook|copied)$/.test(k));
  return [...new Set(keys.flatMap((k) => ch[k] ?? []))];
}

export type CopyProblem = 'noBook' | 'notWizard' | 'cantrip' | 'tooHigh' | 'inBook' | 'noMoney';

export interface CopyPlan {
  gp: number;
  hours: number;
  problems: CopyProblem[];
}

/** Can `spellId` be copied into the book, and for how much? `slotLevel`: the highest spell slot level (a level you can prepare). */
export function copyPlan(c: Character, lib: Library, spellId: string, slotLevel: number, opts: { free?: boolean } = {}): CopyPlan {
  const def = lib.spells[spellId];
  const level = def?.level ?? 0;
  // Half the gold and time: a 2014 School Savant for its school, Wizardly Quill (UA), Technological Savant.
  const half = halfCopyCost(c, def?.school);
  const gp = (COPY_GP_PER_LEVEL * level) / (half ? 2 : 1);
  const hours = (COPY_HOURS_PER_LEVEL * level) / (half ? 2 : 1);
  const problems: CopyProblem[] = [];
  const classId = spellbookClass(c, lib);
  if (!classId) problems.push('noBook');
  if (classId && !def?.classes.includes(classId)) problems.push('notWizard');
  if (level === 0) problems.push('cantrip');
  if (level > slotLevel) problems.push('tooHigh');
  if (classId && spellbookSpells(c, classId).includes(spellId)) problems.push('inBook');
  if (!opts.free && !payCoins(c.currency, gp)) problems.push('noMoney');
  return { gp, hours, problems };
}

/** Copy the spell into the book: pay and add it to the copied list. Undefined when something stops it. */
export function copySpell(c: Character, lib: Library, spellId: string, slotLevel: number): Character | undefined {
  const plan = copyPlan(c, lib, spellId, slotLevel);
  if (plan.problems.length) return undefined;
  const classId = spellbookClass(c, lib)!;
  const paid = { ...c, currency: payCoins(c.currency, plan.gp)! };
  const key = `c:${classId}/copied`;
  return applyBuild(paid, setChoice(c.build!, key, [...(c.build!.choices[key] ?? []), spellId]), lib);
}

export interface ScrollCopy {
  character: Character;
  roll: number;
  total: number;
  dc: number;
  success: boolean;
}

/**
 * Copy the spell on a Spell Scroll: Intelligence (Arcana) check against DC 10 + its level. The scroll
 * is used up either way; on a success the copy costs its gold and the spell goes in the book.
 */
export function copyFromScroll(c: Character, lib: Library, itemId: string, slotLevel: number, rng: Rng = Math.random): ScrollCopy | undefined {
  const item = c.inventory.find((i) => i.id === itemId);
  const spellId = item?.scrollSpellId;
  const level = item ? scrollLevel(item) : undefined;
  if (!item || !spellId || !level) return undefined;
  const plan = copyPlan(c, lib, spellId, slotLevel);
  if (plan.problems.length) return undefined;
  const test = skillCheck(c, 'arcana');
  const r = rollD20(test.modifier, test.mode, rng);
  const dc = 10 + level;
  const success = r.total >= dc;
  const inventory = c.inventory.map((i) => (i.id === itemId ? { ...i, quantity: i.quantity - 1 } : i)).filter((i) => i.quantity > 0);
  const spent: Character = { ...c, inventory, updatedAt: Date.now() };
  const character = success ? (copySpell(spent, lib, spellId, slotLevel) ?? spent) : spent;
  return { character, roll: naturalD20(r) ?? r.total - test.modifier, total: r.total, dc, success };
}
