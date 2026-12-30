/**
 * Wands, staffs and rods that risk their magic: spending the last charge means a d20 roll. On a low
 * roll the item is destroyed (or keeps only a lesser property: "becomes a plain Quarterstaff");
 * some regain charges on a 20. Read from the item's text, so homebrew written the same way works.
 */
import { parseDice, rollDie, type Rng } from './dice';
import { findItemDef } from './items';
import type { Library } from './builder/library';
import type { Character, Item } from './types';

type ItemLib = Pick<Library, 'items'>;

export interface LastChargeRule {
  /** The roll fails at or below this (usually 1). */
  failOn?: number;
  /** What happens then, as the item says ("it crumbles to ash"). */
  failText?: string;
  /** It survives as something lesser instead of being destroyed. */
  keeps?: boolean;
  /** On a 20 it regains these charges. */
  regainOn20?: string;
}

export function lastChargeRule(text: string): LastChargeRule | undefined {
  const m = /last charge[^.]*?\bd20\b([^.]*(?:\.\s*On a 20[^.]*)?)/i.exec(text);
  if (!m) return undefined;
  const clause = m[1];
  const out: LastChargeRule = {};
  const fail = /on a 1\b[,:]?\s*([^;.]*)/i.exec(clause) ?? /(\d+) or lower[,:]?\s*([^;.]*)/i.exec(clause);
  if (fail) {
    out.failOn = fail.length === 3 ? Number(fail[1]) : 1;
    out.failText = (fail.length === 3 ? fail[2] : fail[1]).trim();
    out.keeps = /\b(?:becomes?|keeps? only|mundane|plain|ordinary)\b/i.test(out.failText) && !/\b(?:crumbles?|vanish|destroyed|lost)\b/i.test(out.failText);
  }
  const regain = /on a 20[,:]?\s*it regains ([\dd+\s]+?)(?: charges?)?(?:[;.]|$)/i.exec(clause);
  if (regain) out.regainOn20 = regain[1].replace(/\s+/g, '');
  return out.failOn || out.regainOn20 ? out : undefined;
}

const left = (lib: ItemLib, item: Item | undefined) => {
  const def = item ? findItemDef(lib, item) : undefined;
  return def?.charges ? def.charges.max - (item!.chargesUsed ?? 0) : undefined;
};

export interface LastChargeResult {
  character: Character;
  roll: number;
  outcome: 'destroyed' | 'keeps' | 'regained' | 'safe';
  /** The item's own words for what happened, or the charges regained. */
  text?: string;
  amount?: number;
}

/**
 * After a change that spent charges (`before` → `after`): when it was the item's last charge and the
 * item has the d20 risk, roll it and apply the result.
 */
export function checkLastCharge(before: Character, after: Character, lib: ItemLib, itemId: string, rng: Rng = Math.random): LastChargeResult | undefined {
  const was = before.inventory.find((i) => i.id === itemId);
  const now = after.inventory.find((i) => i.id === itemId);
  if (!now || now.lostMagic) return undefined;
  const leftBefore = left(lib, was);
  const leftNow = left(lib, now);
  if (leftBefore === undefined || leftNow === undefined || !(leftBefore > 0 && leftNow <= 0)) return undefined;
  const def = findItemDef(lib, now);
  const rule = def ? lastChargeRule(def.text) : undefined;
  if (!rule) return undefined;
  const roll = rollDie(20, rng);
  if (rule.failOn && roll <= rule.failOn) {
    if (rule.keeps) {
      const kept: Item = { ...now, lostMagic: true, notes: [now.notes, rule.failText].filter(Boolean).join(' · ') };
      return { character: { ...after, inventory: after.inventory.map((i) => (i.id === itemId ? kept : i)), updatedAt: Date.now() }, roll, outcome: 'keeps', text: rule.failText };
    }
    // What it held stays in the inventory, loose.
    const inventory = after.inventory.filter((i) => i.id !== itemId).map((i) => (i.containerId === itemId ? { ...i, containerId: undefined } : i));
    return { character: { ...after, inventory, updatedAt: Date.now() }, roll, outcome: 'destroyed', text: rule.failText };
  }
  if (roll === 20 && rule.regainOn20) {
    let amount = 0;
    for (const term of parseDice(rule.regainOn20)) amount += term.kind === 'const' ? term.sign * term.value : term.sign * Array.from({ length: term.count }, () => rollDie(term.sides, rng)).reduce((a, b) => a + b, 0);
    const used = Math.max(0, (now.chargesUsed ?? 0) - Math.max(0, amount));
    const next: Item = { ...now, chargesUsed: used };
    return { character: { ...after, inventory: after.inventory.map((i) => (i.id === itemId ? next : i)), updatedAt: Date.now() }, roll, outcome: 'regained', amount };
  }
  return { character: after, roll, outcome: 'safe' };
}
