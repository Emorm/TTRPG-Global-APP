/**
 * Rolling from the Actions tab: an attack row's to-hit and damage, and spells cast from magic items
 * (charges, or once per Long Rest for items without charges, like the Ring of Candor).
 */
import type { SpellDef } from '../content/types';
import type { Library } from './builder/library';
import { parseDice, rollDie, type D20Mode, type Rng } from './dice';
import { spellEffect, startEffect } from './effects';
import { findItemDef, resolveItems } from './items';
import { abilityModifier, proficiencyBonus } from './abilities';
import type { Ability, Attack, Character, Condition, Feature, Item, Spell } from './types';
import { sumMods } from './modifiers';
import { exhaustionD20Penalty } from './vitals';
import type { D20TestInfo } from './proficiency';

/** "+7 +1d4" → 7 and ['1d4']. Undefined when the row has no to-hit number (a save DC, or blank). */
export function parseAttackBonus(bonus: string): { modifier: number; dice: string[] } | undefined {
  const parts = bonus.trim().split(/\s+/).filter(Boolean);
  if (!parts.length || !/^[+-]?\d+$/.test(parts[0])) return undefined;
  const dice = parts.slice(1).map((p) => p.replace(/^\+/, ''));
  if (!dice.every((d) => /^\d*d\d+$/i.test(d))) return undefined;
  return { modifier: Number(parts[0]), dice };
}

/** The attack roll for a row: its bonus, Bless-style dice, Exhaustion, and conditions that set the mode. */
export function attackTest(c: Character, attack: Pick<Attack, 'bonus' | 'advantage'>): D20TestInfo | undefined {
  const b = parseAttackBonus(attack.bonus);
  if (!b) return undefined;
  const has = (x: Condition) => c.conditions.includes(x);
  const reasons = (['frightened', 'poisoned', 'restrained', 'prone', 'blinded'] as Condition[]).filter(has);
  // Invisible gives Advantage; with Disadvantage too they cancel out.
  const adv = has('invisible') || !!attack.advantage;
  const mode: D20Mode = reasons.length && adv ? 'normal' : reasons.length ? 'disadvantage' : adv ? 'advantage' : 'normal';
  // Reminders (Precise Hunter: Advantage on the marked target) and Halfling Luck.
  const mods = sumMods(c, 'attack');
  return {
    modifier: b.modifier + exhaustionD20Penalty(c.exhaustion),
    dice: b.dice,
    mode,
    reasons,
    ...(mods.reminders?.length ? { reminders: mods.reminders } : {}),
    ...(mods.rerollOnes ? { rerollOnes: true } : {}),
  };
}

/**
 * "1d8+5 +1d6 Slashing" → the dice expression and the damage type. A Critical Hit doubles every die
 * (not the flat bonus). Undefined when there is nothing to roll ("Buff").
 */
export function damageRoll(damage: string, crit = false): { expression: string; type: string } | undefined {
  const m = /^([\dd+\-\s]+)(.*)$/i.exec(damage.trim());
  if (!m) return undefined;
  const raw = m[1].replace(/\s+/g, '').replace(/[+-]$/, '');
  if (!/d/i.test(raw)) return undefined;
  try {
    const terms = parseDice(raw);
    const expression = terms
      .map((t, i) => {
        const sign = t.sign < 0 ? '-' : i ? '+' : '';
        return t.kind === 'const' ? `${sign}${t.value}` : `${sign}${crit ? t.count * 2 : t.count}d${t.sides}`;
      })
      .join('');
    return { expression, type: m[2].trim() };
  } catch {
    return undefined;
  }
}

export interface DamageResult {
  total: number;
  /** Every die as it counts (after Great Weapon Fighting). */
  dice: number[];
  expression: string;
  type: string;
  /** Great Weapon Fighting turned at least one die up, or rerolled it. */
  raised: boolean;
  /** Savage Attacker: the other total, which was lower. */
  other?: number;
}

/** Roll an attack row's damage with its roll rules (Great Weapon Fighting, Savage Attacker). */
export function rollAttackDamage(attack: Pick<Attack, 'damage' | 'rolls'>, crit = false, rng: Rng = Math.random): DamageResult | undefined {
  const d = damageRoll(attack.damage, crit);
  if (!d) return undefined;
  const rules = attack.rolls ?? {};
  const once = (): Omit<DamageResult, 'other'> => {
    let raised = false;
    let total = 0;
    const dice: number[] = [];
    for (const term of parseDice(d.expression)) {
      if (term.kind === 'const') {
        total += term.sign * term.value;
        continue;
      }
      for (let i = 0; i < term.count; i++) {
        let v = rollDie(term.sides, rng);
        if (rules.rerollLow && v <= 2) {
          v = rollDie(term.sides, rng);
          raised = true;
        }
        if (rules.minDie && v < rules.minDie) {
          v = rules.minDie;
          raised = true;
        }
        dice.push(v);
        total += term.sign * v;
      }
    }
    return { total, dice, expression: d.expression, type: d.type, raised };
  };
  const first = once();
  if (!rules.twice) return first;
  const second = once();
  return second.total > first.total ? { ...second, other: first.total } : { ...first, other: second.total };
}

// ---- Spells from items ----

type SpellLib = Pick<Library, 'items' | 'spells'>;

export interface ItemSpell {
  spellId: string;
  name: string;
  def?: SpellDef;
  /** Charges it costs (0 for an item without charges: once per Long Rest instead). */
  cost: number;
  /** Casts left now. */
  left: number;
}

/** The spells an item casts and how many casts are left (by charges, or once per Long Rest). */
export function itemSpells(lib: SpellLib, item: Item): ItemSpell[] {
  const def = findItemDef(lib, item);
  if (!def?.spells?.length) return [];
  const charges = def.charges ? Math.max(0, def.charges.max - (item.chargesUsed ?? 0)) : undefined;
  return def.spells.map((s) => {
    const sd = lib.spells[s.id];
    const cost = def.charges ? (s.cost ?? 1) : 0;
    const left = charges !== undefined ? Math.floor(charges / Math.max(1, cost)) : (item.spellsUsed?.[s.id] ?? 0) > 0 ? 0 : 1;
    return { spellId: s.id, name: sd?.name ?? s.id, def: sd, cost, left };
  });
}

/** Whether the item works now: equipped, or attuned if it needs attunement. */
export function itemActive(lib: SpellLib, c: Character, itemId: string): boolean {
  return resolveItems(c, lib).some((r) => r.item.id === itemId && r.active);
}

export type ItemCastEvent = { type: 'concentrationEnded'; name: string } | { type: 'effectStarted'; name: string };

/**
 * Cast a spell from an item: spend its charges (or its daily use), start Concentration if the spell
 * needs it, and turn on the spell's effect for you if `withEffect`.
 */
export function castFromItem(
  c: Character,
  lib: SpellLib,
  itemId: string,
  spellId: string,
  withEffect = true,
): { character: Character; events: ItemCastEvent[] } | undefined {
  const item = c.inventory.find((i) => i.id === itemId);
  if (!item || !itemActive(lib, c, itemId)) return undefined;
  const s = itemSpells(lib, item).find((x) => x.spellId === spellId);
  if (!s || s.left < 1) return undefined;
  const used: Item = s.cost ? { ...item, chargesUsed: (item.chargesUsed ?? 0) + s.cost } : { ...item, spellsUsed: { ...item.spellsUsed, [spellId]: 1 } };
  let next: Character = { ...c, inventory: c.inventory.map((i) => (i.id === itemId ? used : i)), updatedAt: Date.now() };
  const events: ItemCastEvent[] = [];
  const key = `item:${itemId}:${spellId}`;
  if (s.def?.concentration) {
    if (c.concentration && c.concentration.spellId !== key) events.push({ type: 'concentrationEnded', name: c.concentration.name });
    next = { ...next, concentration: { spellId: key, name: s.name } };
  }
  if (withEffect) {
    const asSpell: Spell = { id: key, name: s.name, spellId: s.def?.id, level: s.def?.level ?? 0, prepared: true, notes: '', concentration: s.def?.concentration };
    const e = spellEffect(next, asSpell);
    if (e) {
      next = startEffect(next, e);
      events.push({ type: 'effectStarted', name: s.name });
    }
  }
  return { character: next, events };
}

/** A Long Rest brings back the once-a-day spells of items without charges. */
export function restItemSpells(inventory: Item[]): Item[] {
  return inventory.map((i) => (i.spellsUsed ? { ...i, spellsUsed: undefined } : i));
}

// ---- Feature dice ----

/** A feature's roll as a dice expression for this character: {pb} and {mod:x} filled in. */
export function featureRollExpression(c: Character, roll: NonNullable<Feature['roll']>): string {
  return roll.dice
    .replace(/\{pb\}/g, String(proficiencyBonus(c.level)))
    .replace(/\{mod:(\w+)\}/g, (_, a: string) => String(Math.max(1, abilityModifier(c.abilities[a as Ability] ?? 10))))
    .replace(/\+-/g, '-')
    .replace(/\s+/g, '');
}

// ---- My turn at a glance ----

export interface TurnItem {
  kind: 'attack' | 'feature' | 'spell' | 'basic';
  name: string;
  /** Short detail: to-hit and damage, uses left, spell level. */
  detail?: string;
  id?: string;
}

export interface TurnPlan {
  action: TurnItem[];
  bonus: TurnItem[];
  reaction: TurnItem[];
  /** Walking Speed now (Exhaustion and effects included). */
  speed: number;
}

const castAs = (s: Spell): 'action' | 'bonus' | 'reaction' | undefined => {
  const ct = (s.castingTime ?? '').toLowerCase();
  if (ct.startsWith('bonus')) return 'bonus';
  if (ct.startsWith('reaction')) return 'reaction';
  if (ct.startsWith('action') || ct === '1 action') return 'action';
  return undefined;
};

/** Spells you can cast right now: cantrips, prepared ones, and those with free or at-will casts. */
export function readySpell(s: Spell): boolean {
  return s.level === 0 || s.prepared || !!s.alwaysPrepared || s.cast?.mode === 'atWill' || s.cast?.mode === 'free';
}

/** Everything you can do on your turn, sorted by Action, Bonus Action and Reaction. */
export function turnPlan(c: Character, speed: number): TurnPlan {
  const plan: TurnPlan = { action: [], bonus: [], reaction: [], speed };
  for (const a of c.attacks) plan.action.push({ kind: 'attack', name: a.name, detail: [a.bonus, a.damage].filter(Boolean).join(' · '), id: a.id });
  for (const f of c.features) {
    if (!f.activation || f.activation === 'always') continue;
    const detail = f.uses ? `${f.uses.max - f.uses.used}/${f.uses.max}` : undefined;
    plan[f.activation].push({ kind: 'feature', name: f.name, detail, id: f.id });
  }
  for (const s of c.spells) {
    const when = castAs(s);
    if (!when || !readySpell(s)) continue;
    plan[when].push({ kind: 'spell', name: s.name, detail: s.level === 0 ? undefined : String(s.level), id: s.id });
  }
  plan.reaction.push({ kind: 'basic', name: 'opportunityAttack' });
  return plan;
}

/** Whether an attack roll hits a target's AC: a natural 20 always hits (Critical Hit), a natural 1 always misses. */
export function attackOutcome(total: number, natural: number | undefined, ac: number): 'crit' | 'hit' | 'miss' {
  if (natural === 20) return 'crit';
  if (natural === 1) return 'miss';
  return total >= ac ? 'hit' : 'miss';
}
