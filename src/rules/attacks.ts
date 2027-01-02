/**
 * Rolling from the Actions tab: an attack row's to-hit and damage, and spells cast from magic items
 * (charges, or once per Long Rest for items without charges, like the Ring of Candor).
 */
import type { SpellDef } from '../content/types';
import type { Library } from './builder/library';
import { parseDice, rollDie, type D20Mode, type Rng } from './dice';
import { effectKey, spellEffect, startEffect } from './effects';
import { findItemDef, FORM_ATTACK_PREFIX, resolveItems, WEAPON_ATTACK_PREFIX } from './items';
import { abilityModifier, pbOf } from './abilities';
import type { Ability, Attack, Character, Condition, Feature, Item, OnHit, Spell } from './types';
import { sumMods } from './modifiers';
import { featureSaveDc } from './featureDc';
import { huntersMarkActive, huntersMarkDie, markHitExtras } from './ranger';
import { rogueHitExtras, sneakAttackMinDie } from './rogue';
import { featureCost } from './resources';
import { castOptions, spendSlot, type CastOption } from './spellcasting';
import { itemHitExtras } from './customItems';
import { exhaustionD20Penalty } from './vitals';
import { featProneFighting } from './featHooks';
import { itemUse } from './itemUse';
import { itemActivations } from './itemActivations';
import { consumeScroll, readScroll, rollScrollCheck, scrollLevel } from './scrolls';
import { enspelledNumbers, enspelledRule, enspelledSpell } from './enspelled';
import type { D20TestInfo } from './proficiency';

/** "+7 +1d4" → 7 and ['1d4']; "+7 -1d4" → 7 and ['-1d4']. Undefined when the row has no to-hit number (a save DC, or blank). */
export function parseAttackBonus(bonus: string): { modifier: number; dice: string[] } | undefined {
  const parts = bonus.trim().split(/\s+/).filter(Boolean);
  if (!parts.length || !/^[+-]?\d+$/.test(parts[0])) return undefined;
  const dice = parts.slice(1).map((p) => p.replace(/^\+/, ''));
  if (!dice.every((d) => /^-?\d*d\d+$/i.test(d))) return undefined;
  return { modifier: Number(parts[0]), dice };
}

/** The attack roll for a row: its bonus, Bless-style dice, Exhaustion, and conditions that set the mode. */
export function attackTest(c: Character, attack: Pick<Attack, 'bonus' | 'advantage' | 'disadvantage'>): D20TestInfo | undefined {
  const b = parseAttackBonus(attack.bonus);
  if (!b) return undefined;
  const has = (x: Condition) => c.conditions.includes(x);
  // Prone Fighting: being Prone gives your attacks no Disadvantage.
  const reasons = (['frightened', 'poisoned', 'restrained', 'prone', 'blinded'] as Condition[]).filter((x) => has(x) && !(x === 'prone' && featProneFighting(c)));
  // Reminders (Precise Hunter: Advantage on the marked target), Halfling Luck, and Disadvantage on
  // every attack roll (Sunlight Sensitivity), which a row not made from a weapon doesn't carry.
  const mods = sumMods(c, 'attack');
  // Invisible gives Advantage; with Disadvantage too they cancel out.
  const adv = has('invisible') || !!attack.advantage;
  const gear = [...new Set([...(attack.disadvantage ?? []), ...(mods.disadvantage ? (mods.disadvantageFrom ?? []) : [])])];
  const dis = reasons.length > 0 || gear.length > 0;
  const mode: D20Mode = dis && adv ? 'normal' : dis ? 'disadvantage' : adv ? 'advantage' : 'normal';
  return {
    modifier: b.modifier + exhaustionD20Penalty(c.exhaustion),
    dice: b.dice,
    mode,
    reasons,
    ...(gear.length ? { disadvantageFrom: gear } : {}),
    ...(dis && adv ? { cancelled: true } : {}),
    ...(mods.reminders?.length ? { reminders: mods.reminders } : {}),
    ...(mods.rerollOnes ? { rerollOnes: true } : {}),
  };
}

/**
 * "1d8+5 +1d6 Slashing" → the dice expression and the damage type. A Critical Hit doubles every die
 * (not the flat bonus). Undefined when there is nothing to roll ("Buff").
 */
export function damageRoll(damage: string, crit = false): { expression: string; type: string } | undefined {
  // Dice and numbers joined by + or − ("1d8+5 +1d6"), then the type; a word starting with d ("damage") is not a die.
  const m = /^((?:\d*d\d+|\d+)(?:\s*[+-]\s*(?:\d*d\d+|\d+))*)\s*(.*)$/i.exec(damage.trim());
  if (!m) return undefined;
  const raw = m[1].replace(/\s+/g, '').replace(/[+-]$/, '');
  if (!/d/i.test(raw)) return undefined;
  try {
    const terms = parseDice(raw);
    const expression = terms
      .map((t, i) => {
        const sign = t.sign < 0 ? '-' : i ? '+' : '';
        return t.kind === 'const' ? `${sign}${t.value}` : `${sign}${crit && t.sign > 0 ? t.count * 2 : t.count}d${t.sides}`;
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
        // A die taken away (Reduce: −1d4) is not the weapon's: Great Weapon Fighting doesn't touch it.
        if (term.sign < 0) {
          dice.push(v);
          total -= v;
          continue;
        }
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
    // Reduce's −1d4 can't take the damage below 1.
    if (parseDice(d.expression).some((x) => x.kind === 'dice' && x.sign < 0)) total = Math.max(1, total);
    return { total, dice, expression: d.expression, type: d.type, raised };
  };
  const first = once();
  if (!rules.twice) return first;
  const second = once();
  return second.total > first.total ? { ...second, other: first.total } : { ...first, other: second.total };
}

// ---- Extra damage on a hit (Sneak Attack, Psionic Strike, Colossus Slayer) ----

export interface HitExtra {
  featureId: string;
  /** An effect instead of dice (Stunning Strike: "DC 15 CON save or Stunned"). */
  rider?: string;
  name: string;
  /** Dice for this character ('3d6', '1d8+3'). */
  dice: string;
  /** Damage type or label ('Force'), if the feature names one. */
  label?: string;
  oncePerTurn: boolean;
  /** Spends a use each time: the feature's own (Psionic Strike) or another's (Psychic Blades → Bardic Inspiration). */
  spends: boolean;
  /** The feature whose uses it spends. */
  payerId?: string;
  /** Uses left when it spends them. */
  left?: number;
  /** When it applies, if only sometimes (an item's "2+ hostile creatures within reach"). */
  condition?: string;
  /** Names of extras it doesn't add up with (the Crown's Choir and Hunter's Mark). */
  notWith?: string[];
  /** Paid with this spell slot when rolled (Divine Smite at level 2: 3d8). */
  slot?: CastOption;
  /** Paid with a free cast of this sheet spell (Paladin's Smite: Divine Smite once per Long Rest). */
  freeSpellId?: string;
  /** The save DC the hit forces along with the dice (Trip Attack, Despairing Strikes). */
  dc?: number;
  /** A die that rolls lower counts as this (Dread Incarnate: Sneak Attack 1s and 2s are 3s). */
  minDie?: number;
}

/** 'NdS' with `extra` more dice ('2d8' + 2 → '4d8'). */
const moreDice = (dice: string, extra: number, per: string): string => {
  const base = /^(\d+)d(\d+)$/.exec(dice);
  const add = /^(\d+)d(\d+)$/.exec(per);
  if (base && add && base[2] === add[2]) return `${Number(base[1]) + extra * Number(add[1])}d${base[2]}`;
  return extra > 0 ? `${dice}+${Array.from({ length: extra }, () => per).join('+')}` : dice;
};

/** Each slot level the character can spend now, lowest first, one option per level (slots before Pact slots). */
function slotLevels(c: Character, min: number, pactOnly = false): CastOption[] {
  const seen = new Set<number>();
  return castOptions(c, min).filter((o) => (!pactOnly || o.kind === 'pact') && !seen.has(o.level) && seen.add(o.level));
}

/**
 * Divine Smite cast on a hit (2024 spell: a melee weapon or an Unarmed Strike; 2d8 Radiant, +1d8 per
 * slot level above 1, +1d8 against a Fiend or Undead): one extra per way to pay, the free cast from
 * Paladin's Smite first, then each slot level. Picking one spends it when the damage is rolled.
 */
/** Spells cast right after a melee hit, offered on the attack row. Rune Strike is the Ebon Blade's Divine Smite. */
const SMITE_SPELLS = [
  { spellId: 'divine-smite', label: 'Radiant (+1d8 vs Fiend or Undead)' },
  { spellId: 'rune-strike', label: 'Necrotic (+1d8 vs Celestial)' },
];

function smiteSpellExtras(c: Character, attack: Attack): HitExtra[] {
  if (!attackFits(attack, 'melee')) return [];
  return SMITE_SPELLS.flatMap(({ spellId, label }) => {
    const s = c.spells.find((x) => x.spellId === spellId || x.spellId === `${spellId}-2014`);
    return s ? smiteWays(c, s, label) : [];
  });
}

function smiteWays(c: Character, s: Character['spells'][number], label: string): HitExtra[] {
  const out: HitExtra[] = [];
  const free = s.cast?.mode === 'free' && s.cast.free && !s.cast.featureId ? s.cast.free.max - s.cast.free.used : 0;
  if (free > 0) out.push({ featureId: `spell:${s.id}:free`, name: s.name, dice: '2d8', label, oncePerTurn: false, spends: false, notWith: [s.name], freeSpellId: s.id, left: free });
  if (s.cast?.mode !== 'free' || s.cast.slots !== false)
    for (const o of slotLevels(c, 1))
      out.push({ featureId: `spell:${s.id}:${o.kind}${o.level}`, name: s.name, dice: moreDice('2d8', o.level - 1, '1d8'), label, oncePerTurn: false, spends: false, notWith: [s.name], slot: o });
  return out;
}

/** Whether a weapon row qualifies for an extra (unknown attacks typed in by hand always do). */
function attackFits(attack: Attack, weapon: OnHit['weapon'], c?: Pick<Character, 'inventory'>): boolean {
  if (weapon === 'magic') return !!attack.magic;
  // The pact weapon's rows (its one- and two-handed rows too); a row typed in by hand can't be told apart.
  if (weapon === 'pact') return !attack.id.startsWith(WEAPON_ATTACK_PREFIX) || !!c?.inventory.some((i) => i.pact && (attack.id === `${WEAPON_ATTACK_PREFIX}${i.id}` || attack.id.startsWith(`${WEAPON_ATTACK_PREFIX}${i.id}:`)));
  if (weapon === 'unarmed') return attack.id === `${WEAPON_ATTACK_PREFIX}unarmed`;
  if (!weapon || weapon === 'any' || !attack.id.startsWith(WEAPON_ATTACK_PREFIX)) return true;
  const ranged = /Ammunition/i.test(attack.notes);
  if (weapon === 'ranged') return ranged;
  if (weapon === 'melee') return !ranged;
  return ranged || /Finesse/i.test(attack.notes);
}

/**
 * Spells that add damage to your hits while you concentrate on them. Ids match the 2024 spell and its
 * 2014 copy ('-2014'). A feature line with the same name takes the place of the spell's own line.
 */
export const SPELL_HIT_EXTRAS: { spellId: string; name: string; dice: string; label?: string; weapon?: OnHit['weapon'] }[] = [
  { spellId: 'hunters-mark', name: "Hunter's Mark", dice: '1d6', label: 'Force' },
  { spellId: 'hex', name: 'Hex', dice: '1d6', label: 'Necrotic' },
];

function spellHitExtras(c: Character, attack: Attack, have: HitExtra[]): HitExtra[] {
  // The sheet spell's content id, or the spell cast from an item ('item:<item>:<spell>').
  const contentId = (key: string) => (c.spells.find((x) => x.id === key)?.spellId ?? key.split(':').pop())?.replace(/-2014$/, '');
  // On while you concentrate on it, or while its effect runs (a Favored Enemy (Remastered) cast without Concentration).
  const on = new Set<string>();
  if (c.concentration?.spellId) on.add(contentId(c.concentration.spellId) ?? '');
  for (const e of c.effects ?? []) on.add(e.spellId ? (contentId(e.spellId) ?? '') : effectKey(e.name));
  if (huntersMarkActive(c)) on.add('hunters-mark');
  return SPELL_HIT_EXTRAS.filter((x) => on.has(x.spellId) && attackFits(attack, x.weapon) && !have.some((h) => h.name.startsWith(x.name))).map((x) => ({
    featureId: `spell:${x.spellId}`,
    name: x.name,
    // Foe Slayer (2024) and Master of the Hunt: a d10.
    dice: x.spellId === 'hunters-mark' ? huntersMarkDie(c) : x.dice,
    label: x.label,
    oncePerTurn: false,
    spends: false,
  }));
}

/**
 * Damage the character's features can add when this attack hits. Beast-form attacks get only what
 * names them (OnHit.beastForm: Primal Strike, Lunar Form), and only in Wild Shape; unarmed and weapon
 * rows follow each feature's rule.
 */
export function hitExtras(c: Character, attack: Attack): HitExtra[] {
  // A Beast form's attacks get only what works with them (Primal Strike, Lunar Form), and only in Wild Shape.
  const form = attack.id.startsWith(FORM_ATTACK_PREFIX);
  if (form && c.wildShape?.active?.how !== 'wildShape') return [];
  const out: HitExtra[] = [];
  for (const f of c.features) {
    const r = f.roll;
    // Damage dice, or an effect without dice (Stunning Strike: roll kind 'other', no dice).
    // No dice (yet): a rider only (Banishing Arrow adds its 2d6 Force from Fighter level 18).
    const rider = (r?.kind === 'other' || r?.kind === 'damage') && !r.dice;
    if (!r?.onHit || (r.kind !== 'damage' && !rider)) continue;
    if (form ? !r.onHit.beastForm : r.onHit.beastForm === 'only' || !attackFits(attack, r.onHit.weapon, c)) continue;
    // Only while an effect is on (Elemental Epitome needs Elemental Attunement).
    if (r.onHit.whileEffect && !effectOn(c, r.onHit.whileEffect)) continue;
    // An extra that needs an effect on was paid for when the effect started (Symbiotic Entity's Wild Shape use).
    const payer = r.onHit.spends && f.uses ? f : r.onHit.whileEffect ? undefined : featureCost(c, f)?.owner;
    // The save the hit forces (a rider's, or a maneuver's: Trip Attack, DC 8 + PB + STR or DEX).
    const dc = featureSaveDc(c, f)?.dc;
    // Paid with a slot picked on the hit (2014 Divine Smite: 2d8, +1d8 per level above 1st, up to 5d8).
    const perSlot = r.onHit.slot;
    if (perSlot) {
      const name = r.onHit.name ?? f.name;
      const base = featureRollExpression(c, r);
      for (const o of slotLevels(c, perSlot.from ?? 1, perSlot.pactOnly))
        out.push({ featureId: `${f.id}:${o.kind}${o.level}`, name, dice: moreDice(base, Math.min(o.level, perSlot.maxLevel ?? 9) - (perSlot.from ?? 1), perSlot.perLevel), label: r.label, oncePerTurn: !!r.onHit.oncePerTurn, spends: false, notWith: [name], slot: o });
      continue;
    }
    out.push({
      ...(rider ? { rider: [dc ? `DC ${dc}` : '', r.label ?? ''].filter(Boolean).join(' ') } : {}),
      featureId: f.id,
      name: r.onHit.name ?? f.name,
      dice: featureRollExpression(c, r),
      label: r.label,
      oncePerTurn: !!r.onHit.oncePerTurn,
      spends: !!payer,
      payerId: payer?.id,
      left: payer?.uses ? payer.uses.max - payer.uses.used : undefined,
      ...(!rider && dc ? { dc } : {}),
    });
  }
  // Rogue: Dread Incarnate's floor on Sneak Attack dice; Assassinate, Death Strike, Rend Mind and the like (rogue.ts).
  const minDie = sneakAttackMinDie(c);
  if (minDie) for (const x of out) if (x.name === 'Sneak Attack') x.minDie = minDie;
  out.push(...rogueHitExtras(c, attack, out.some((x) => x.name === 'Sneak Attack')));
  if (form) return out;
  const items = itemHitExtras(c).map((x) => ({ featureId: x.id, name: x.name, dice: x.dice, label: x.type, oncePerTurn: false, spends: false, condition: x.condition, notWith: x.notWith }));
  // Superior Hunter's Prey: the mark's die on a second creature.
  const mark = markHitExtras(c).map((x) => ({ ...x, oncePerTurn: true, spends: false }));
  return [...out, ...smiteSpellExtras(c, attack), ...spellHitExtras(c, attack, out), ...mark, ...items];
}

/**
 * An effect with this key (a feature or spell name made into a key: 'elemental-attunement') is on. A
 * list of keys needs every one of them on (Frenzy: Rage and Reckless Attack).
 */
export function effectOn(c: Pick<Character, 'effects'>, key: string | string[]): boolean {
  return (Array.isArray(key) ? key : [key]).every((k) => (c.effects ?? []).some((e) => effectKey(e.name) === k));
}

/** The five elements Elemental Attunement strikes with (2024 Warrior of the Elements). */
export const ATTUNED_TYPES = ['Acid', 'Cold', 'Fire', 'Lightning', 'Thunder'] as const;

/**
 * Damage types an attack row may deal instead of its own: Unarmed Strikes can deal Force with
 * Empowered Strikes (2024 Monk 6), and Acid, Cold, Fire, Lightning or Thunder while Elemental
 * Attunement is on; Wild Shape attacks Radiant with Improved Circle Forms. Empty when there is no choice.
 */
export function damageTypeChoices(c: Pick<Character, 'features' | 'effects'> & Partial<Pick<Character, 'wildShape'>>, attack: Pick<Attack, 'id' | 'damage'>): string[] {
  // Improved Circle Forms (Moon Druid 6): a Wild Shape form's attacks can deal Radiant damage instead.
  if (attack.id.startsWith(FORM_ATTACK_PREFIX)) {
    const own = damageRoll(attack.damage)?.type;
    const lunar = c.wildShape?.active?.how === 'wildShape' && c.features.some((f) => /^improved circle forms$/i.test(f.name));
    return own && lunar && own.toLowerCase() !== 'radiant' ? ['Radiant'] : [];
  }
  // Hell-Forged Weapon (Hell Knight): a held weapon's hellfire can deal Cold, Fire or Necrotic instead.
  const hellfire = c.features.some((f) => f.name === 'Hell-Forged Weapon' && /Cold, Fire or Necrotic/.test(f.description ?? ''));
  if (hellfire && attack.id.startsWith(WEAPON_ATTACK_PREFIX) && attack.id !== `${WEAPON_ATTACK_PREFIX}unarmed`) {
    const own = damageRoll(attack.damage)?.type;
    return own ? ['Cold', 'Fire', 'Necrotic'].filter((x) => x.toLowerCase() !== own.toLowerCase()) : [];
  }
  if (attack.id !== `${WEAPON_ATTACK_PREFIX}unarmed`) return [];
  const own = damageRoll(attack.damage)?.type;
  if (!own) return [];
  const out: string[] = [];
  if (c.features.some((f) => /^empowered strikes$/i.test(f.name))) out.push('Force');
  if (effectOn(c, 'elemental-attunement') && c.features.some((f) => f.name === 'Elemental Attunement' && /Acid, Cold, Fire, Lightning or Thunder/.test(f.description))) out.push(...ATTUNED_TYPES);
  return out.filter((x) => x.toLowerCase() !== own.toLowerCase());
}

/** The row with another damage type in place of its own ("1d8+4 Bludgeoning" → "1d8+4 Force"). */
export function withDamageType<A extends Pick<Attack, 'damage'>>(attack: A, type: string | undefined): A {
  const own = type ? damageRoll(attack.damage)?.type : undefined;
  if (!type || !own || !attack.damage.trimEnd().endsWith(own)) return attack;
  const head = attack.damage.trimEnd().slice(0, -own.length).trimEnd();
  return { ...attack, damage: `${head} ${type}` };
}

/** Spells whose damage lands on later hits (Hunter's Mark, Hex): casting them rolls no damage. */
export function isOnHitSpell(spellId: string | undefined): boolean {
  const id = spellId?.replace(/-2014$/, '');
  return SPELL_HIT_EXTRAS.some((x) => x.spellId === id);
}

export interface ExtraRoll {
  name: string;
  /** An effect with no dice (Stunning Strike): shown, not added to the damage. */
  rider?: boolean;
  total: number;
  expression: string;
  label?: string;
  /** The save DC the hit forces (Trip Attack). */
  dc?: number;
}

/** Roll the chosen extras (dice doubled on a Critical Hit) and spend the uses they cost. */
export function rollHitExtras(c: Character, extras: HitExtra[], crit = false, rng: Rng = Math.random): { character: Character; rolls: ExtraRoll[] } {
  let character = c;
  const rolls: ExtraRoll[] = [];
  for (const x of extras) {
    if (x.spends) {
      const f = character.features.find((y) => y.id === (x.payerId ?? x.featureId));
      if (!f?.uses || f.uses.used >= f.uses.max) continue;
      character = { ...character, features: character.features.map((y) => (y === f ? { ...f, uses: { ...f.uses!, used: f.uses!.used + 1 } } : y)) };
    }
    // A spell slot (Divine Smite at the level picked) or a free cast (Paladin's Smite).
    if (x.slot) {
      const paid = spendSlot(character, x.slot);
      if (!paid) continue;
      character = paid;
    }
    if (x.freeSpellId) {
      const s = character.spells.find((y) => y.id === x.freeSpellId);
      const free = s?.cast?.free;
      if (!s || !free || free.used >= free.max) continue;
      character = { ...character, spells: character.spells.map((y) => (y === s ? { ...s, cast: { ...s.cast!, free: { ...free, used: free.used + 1 } } } : y)) };
    }
    if (x.rider !== undefined) {
      rolls.push({ name: x.name, total: 0, expression: '', label: x.rider, rider: true });
      continue;
    }
    const d = damageRoll(x.dice, crit);
    let total = 0;
    if (d) for (const term of parseDice(d.expression)) total += term.kind === 'const' ? term.sign * term.value : term.sign * Array.from({ length: term.count }, () => Math.max(x.minDie ?? 0, rollDie(term.sides, rng))).reduce((a, b) => a + b, 0);
    else total = parseInt(x.dice, 10) || 0;
    rolls.push({ name: x.name, total, expression: d?.expression ?? x.dice, label: x.label, ...(x.dc ? { dc: x.dc } : {}) });
  }
  return { character: character === c ? c : { ...character, updatedAt: Date.now() }, rolls };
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
  /** The spell's level at the base cost. */
  level: number;
  /** Most charges one cast may take (each extra one raises the level by 1); equals `cost` when fixed. */
  maxCost: number;
  /** Charges left on the item (undefined without charges). */
  charges?: number;
  /** A Spell Scroll: casting uses it up. */
  scroll?: boolean;
  /** Cast as often as wanted: nothing is spent. */
  atWill?: boolean;
  /** The item's own save DC and attack bonus (Enspelled items), in place of yours. */
  dc?: number;
  atk?: number;
}

/** The spells an item casts and how many casts are left (by charges, or once per Long Rest). */
export function itemSpells(lib: SpellLib, item: Item): ItemSpell[] {
  const def = findItemDef(lib, item);
  if (scrollLevel(item) !== undefined) {
    const sd = item.scrollSpellId ? lib.spells[item.scrollSpellId] : undefined;
    return sd ? [{ spellId: sd.id, name: sd.name, def: sd, cost: 0, left: item.quantity > 0 ? 1 : 0, scroll: true, level: scrollLevel(item) ?? sd.level, maxCost: 0 }] : [];
  }
  if (enspelledRule(item.itemId)) {
    const sd = enspelledSpell(lib.spells, item);
    if (!sd || item.lostMagic) return [];
    const charges = Math.max(0, (def?.charges?.max ?? 6) - (item.chargesUsed ?? 0));
    return [{ spellId: sd.id, name: sd.name, def: sd, cost: 1, left: charges, level: sd.level, maxCost: 1, charges, ...enspelledNumbers(sd.level) }];
  }
  if (!def?.spells?.length || item.lostMagic) return [];
  const charges = def.charges ? Math.max(0, def.charges.max - (item.chargesUsed ?? 0)) : undefined;
  const own = itemSpellNumbers(def.text);
  return def.spells.map((s) => {
    const sd = lib.spells[s.id];
    // Free as often as wanted: at will, or cost 0 on an item with charges (Staff of the Magi's Light).
    const free = !!s.atWill || (!!def.charges && s.cost === 0 && !s.perDay);
    const cost = def.charges && !s.perDay && !free ? (s.cost ?? 1) : 0;
    const usedToday = (item.spellsUsed?.[s.id] ?? 0) > 0;
    const left = free ? 1 : cost ? Math.floor((charges ?? 0) / cost) : usedToday ? 0 : 1;
    return { spellId: s.id, name: sd?.name ?? s.id, def: sd, cost, left, level: s.level ?? sd?.level ?? 0, maxCost: cost ? Math.max(cost, s.maxCost ?? cost) : 0, charges, atWill: free || undefined, ...own };
  });
}

/**
 * The item's own save DC and spell attack bonus, when its text gives them for the spells it casts
 * ("cast Fireball (save DC 15)", "casts its spells at DC 18", "with a +5 attack bonus"); otherwise the
 * caster's own numbers are used. A DC for a check or for another property ("a DC 15 Constitution
 * save") is not the spell's.
 */
export function itemSpellNumbers(text: string): { dc?: number; atk?: number } {
  const out: { dc?: number; atk?: number } = {};
  for (const sentence of text.split(/(?<=[.;])\s+/)) {
    if (!/\bcasts?\b|\bcasting\b|\bspells?\b/i.test(sentence)) continue;
    if (out.dc === undefined) {
      for (const m of sentence.matchAll(/\b(?:spell )?(?:save )?DC (\d+)\b(?!\s+(?:Strength|Dexterity|Constitution|Intelligence|Wisdom|Charisma|STR|DEX|CON|INT|WIS|CHA)\b)(?!\s+check)/gi)) {
        out.dc = Number(m[1]);
        break;
      }
    }
    const atk = /\+(\d+) (?:spell )?attack bonus\b|\battack bonus of \+(\d+)/i.exec(sentence);
    if (atk && out.atk === undefined) out.atk = Number(atk[1] ?? atk[2]);
  }
  return out;
}

/**
 * Items you can use in a turn, for the Actions tab: potions and other things you use up, scrolls,
 * and worn or attuned items that cast spells.
 */
export function usableItems(lib: SpellLib, c: Character): Item[] {
  const active = new Set(resolveItems(c, lib).filter((r) => r.active).map((r) => r.item.id));
  return c.inventory.filter((i) => i.quantity > 0 && (!!itemUse(i.itemId) || scrollLevel(i) !== undefined || (active.has(i.id) && (itemSpells(lib, i).length > 0 || itemActivations(findItemDef(lib, i)).length > 0))));
}

/** Whether the item works now: equipped, or attuned if it needs attunement. */
export function itemActive(lib: SpellLib, c: Character, itemId: string): boolean {
  return resolveItems(c, lib).some((r) => r.item.id === itemId && r.active);
}

export type ItemCastEvent = { type: 'concentrationEnded'; name: string } | { type: 'effectStarted'; name: string };

/** The check made to cast a scroll spell above your level, when one was rolled. */
export type ScrollCheckResult = { roll: number; total: number; dc: number; success: boolean };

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
  rng: Rng = Math.random,
  /** Charges to spend (Wand of Fireballs: more charges, higher level); defaults to the base cost. */
  spend?: number,
): { character: Character; events: ItemCastEvent[]; check?: ScrollCheckResult; level: number } | undefined {
  const item = c.inventory.find((i) => i.id === itemId);
  if (!item) return undefined;
  const s = itemSpells(lib, item).find((x) => x.spellId === spellId);
  if (!s || s.left < 1) return undefined;
  let next: Character;
  let check: ScrollCheckResult | undefined;
  let level = s.level;
  if (s.scroll) {
    // A scroll needs no equipping: you read it, and it turns to dust.
    if (!s.def) return undefined;
    const reading = readScroll(c, s.def);
    if (!reading.readable) return undefined;
    next = consumeScroll(c, itemId);
    if (reading.check) {
      check = { ...rollScrollCheck(reading.check, rng), dc: reading.check.dc };
      if (!check.success) return { character: next, events: [], check, level: s.level };
    }
  } else {
    if (!itemActive(lib, c, itemId)) return undefined;
    const paid = s.cost ? Math.min(s.maxCost, Math.max(s.cost, spend ?? s.cost)) : 0;
    if (paid && (s.charges ?? 0) < paid) return undefined;
    level = Math.min(9, s.level + (paid - s.cost));
    const used: Item = s.atWill ? item : s.cost ? { ...item, chargesUsed: (item.chargesUsed ?? 0) + paid } : { ...item, spellsUsed: { ...item.spellsUsed, [spellId]: 1 } };
    next = { ...c, inventory: c.inventory.map((i) => (i.id === itemId ? used : i)), updatedAt: Date.now() };
  }
  const events: ItemCastEvent[] = [];
  const key = `item:${itemId}:${spellId}`;
  if (s.def?.concentration) {
    if (c.concentration && c.concentration.spellId !== key) events.push({ type: 'concentrationEnded', name: c.concentration.name });
    next = { ...next, concentration: { spellId: key, name: s.name, level } };
  }
  if (withEffect) {
    const asSpell: Spell = { id: key, name: s.name, spellId: s.def?.id, level: s.def?.level ?? 0, prepared: true, notes: '', concentration: s.def?.concentration };
    const e = spellEffect(next, asSpell, level);
    if (e) {
      next = startEffect(next, e);
      events.push({ type: 'effectStarted', name: s.name });
    }
  }
  return { character: next, events, check, level };
}

/**
 * The lowest d20 that is a Critical Hit with this attack: 19 with the Champion's Improved Critical,
 * 18 with Superior Critical (weapon attacks and Unarmed Strikes only), otherwise 20.
 */
export function critOn(c: Pick<Character, 'features'>, attackId: string): number {
  if (!attackId.startsWith(WEAPON_ATTACK_PREFIX)) return 20;
  const has = (name: string) => c.features.some((f) => f.id === name || f.id.endsWith(`/${name}`));
  return has('superior-critical') ? 18 : has('improved-critical') ? 19 : 20;
}

/** Dawn (and a Long Rest) brings back the once-a-day item spells and the once-a-day item uses. */
export function restItemSpells(inventory: Item[]): Item[] {
  return inventory.map((i) => (i.spellsUsed ? { ...i, spellsUsed: undefined } : i));
}

/** When an item's charges come back, for each kind of moment: a Short Rest, a Long Rest, or dawn. */
const RECHARGES_ON: Record<'short' | 'long' | 'dawn', string[]> = { short: ['shortRest'], long: ['shortRest', 'longRest'], dawn: ['dawn', 'dusk'] };

/**
 * How many charges a `regain` gives back: 'all' → every spent one; dice or a number ('1d6 + 1') →
 * rolled; any other words ('none', '1d4 at midnight') → the dice at the start, or nothing. Never throws.
 */
export function regainAmount(regain: string | undefined, used: number, rng: Rng = Math.random): number {
  const text = (regain ?? 'all').trim().toLowerCase();
  if (text.startsWith('all')) return used;
  const dice = /^[\dd+\-−\s]+/.exec(text)?.[0].replace(/−/g, '-').replace(/\s+/g, '').replace(/[+-]+$/, '');
  if (!dice || !/\d/.test(dice)) return 0;
  let amount = 0;
  try {
    for (const term of parseDice(dice)) amount += term.kind === 'const' ? term.sign * term.value : term.sign * Array.from({ length: term.count }, () => rollDie(term.sides, rng)).reduce((x, y) => x + y, 0);
  } catch {
    return 0;
  }
  return Math.max(0, Math.min(used, amount));
}

/**
 * Items whose charges come back by themselves (a Wand of Magic Missiles regains 1d6 + 1 at dawn):
 * 'shortRest' items on any rest, 'longRest' ones on a Long Rest, 'dawn' and 'dusk' ones at dawn (a
 * Long Rest brings dawn too, see dawn.ts), 'never' ones never. Returns the inventory and what each got back.
 */
export function regainItemCharges(lib: SpellLib, inventory: Item[], on: 'short' | 'long' | 'dawn', rng: Rng = Math.random): { inventory: Item[]; regained: { name: string; amount: number }[] } {
  const regained: { name: string; amount: number }[] = [];
  const next = inventory.map((item) => {
    const ch = findItemDef(lib, item)?.charges;
    const used = item.chargesUsed ?? 0;
    if (!ch || used <= 0 || item.lostMagic) return item;
    if (!RECHARGES_ON[on].includes(ch.recharge ?? 'dawn')) return item;
    let amount = regainAmount(ch.regain, used, rng);
    amount = Math.max(0, Math.min(used, amount));
    if (amount) regained.push({ name: item.name, amount });
    return { ...item, chargesUsed: used - amount };
  });
  return { inventory: next, regained };
}

// ---- Feature dice ----

/**
 * A feature's roll as a dice expression for this character: {pb} and {mod:x} filled in. A modifier
 * added to a roll ("1d8+{mod:wis}") counts as it is, even 0 or negative; one that stands alone or
 * counts dice ("{mod:cha}", "{mod:wis}d8") is at least 1, as those features say.
 */
export function featureRollExpression(c: Character, roll: NonNullable<Feature['roll']>): string {
  // Other dice while an effect is on (Halo of Spores rolls its die twice during Symbiotic Entity).
  const dice = roll.boost && effectOn(c, roll.boost.whileEffect) ? roll.boost.dice : roll.dice;
  return dice
    .replace(/\{pb\}/g, String(pbOf(c)))
    .replace(/([+-]?)\{mod:([\w|]+)\}(?=([+-]?))/g, (_, sign: string, a: string, next: string) => {
      // '{mod:str|dex}': the better of the two (Parry: STR or DEX modifier).
      const mod = Math.max(...a.split('|').map((x) => abilityModifier(c.abilities[x as Ability] ?? 10)));
      return sign || next ? `${sign}${mod}` : String(Math.max(1, mod));
    })
    .replace(/\+-/g, '-')
    .replace(/--/g, '+')
    .replace(/[+-]0(?![\d.d])/g, '')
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

/** Which part of a turn casting the spell takes, if any (rituals and minute-long casts take none). */
export const castAs = (s: Pick<Spell, 'castingTime'>): 'action' | 'bonus' | 'reaction' | undefined => {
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
export type TurnSection = 'action' | 'bonus' | 'reaction';
export const TURN_SECTIONS: TurnSection[] = ['action', 'bonus', 'reaction'];

/** A row's key in TurnLayout: 'spell:b:fireball', 'feature:b:class:paladin/lay-on-hands', 'basic:opportunityAttack'. */
export const turnKey = (x: Pick<TurnItem, 'kind' | 'id' | 'name'>): string => `${x.kind}:${x.id ?? x.name}`;

const spellItem = (s: Spell): TurnItem => ({ kind: 'spell', name: s.name, detail: s.level === 0 ? undefined : String(s.level), id: s.id });
const featureItem = (f: Feature): TurnItem => ({ kind: 'feature', name: f.name, detail: f.uses ? `${f.uses.max - f.uses.used}/${f.uses.max}` : undefined, id: f.id });
const attackItem = (a: Attack): TurnItem => ({ kind: 'attack', name: a.name, detail: [a.bonus, a.damage].filter(Boolean).join(' · '), id: a.id });

/** Where each row goes on its own, before the player's changes. */
function naturalPlan(c: Character): Record<TurnSection, TurnItem[]> {
  const plan: Record<TurnSection, TurnItem[]> = { action: [], bonus: [], reaction: [] };
  for (const a of c.attacks) {
    // A Light weapon's extra attack is a Bonus Action (unless Nick makes it part of the Attack action);
    // a row that says it may be a Bonus Action (Naga Jaws) shows under both.
    const bonusOnly = a.id.endsWith(':light') && !/Nick/.test(a.notes ?? '');
    if (!bonusOnly) plan.action.push(attackItem(a));
    if (bonusOnly || /\bor Bonus Action\b/.test(a.notes ?? '')) plan.bonus.push(attackItem(a));
  }
  for (const f of c.features) {
    if (!f.activation || f.activation === 'always') continue;
    plan[f.activation].push(featureItem(f));
  }
  for (const s of c.spells) {
    const when = castAs(s);
    if (!when || !readySpell(s)) continue;
    plan[when].push(spellItem(s));
  }
  plan.reaction.push({ kind: 'basic', name: 'opportunityAttack' });
  return plan;
}

/** The row for a key, if the character still has it. */
function itemFor(c: Character, key: string): TurnItem | undefined {
  const [kind, ...rest] = key.split(':');
  const id = rest.join(':');
  if (kind === 'spell') {
    const s = c.spells.find((x) => x.id === id);
    return s ? spellItem(s) : undefined;
  }
  if (kind === 'feature') {
    const f = c.features.find((x) => x.id === id);
    return f ? featureItem(f) : undefined;
  }
  if (kind === 'attack') {
    const a = c.attacks.find((x) => x.id === id);
    return a ? attackItem(a) : undefined;
  }
  return kind === 'basic' ? { kind: 'basic', name: id } : undefined;
}

/** Everything you can do on your turn, sorted by Action, Bonus Action and Reaction, with the player's changes. */
export function turnPlan(c: Character, speed: number): TurnPlan {
  const natural = naturalPlan(c);
  const hidden = new Set(c.turnLayout?.hidden ?? []);
  const plan: TurnPlan = { action: [], bonus: [], reaction: [], speed };
  for (const k of TURN_SECTIONS) {
    const added = (c.turnLayout?.added?.[k] ?? []).map((key) => itemFor(c, key)).filter((x): x is TurnItem => !!x);
    const seen = new Set<string>();
    plan[k] = [...natural[k].filter((x) => !hidden.has(turnKey(x))), ...added].filter((x) => {
      const key = turnKey(x);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }
  return plan;
}

/** Take a row off a section (it stays usable on its own tab). */
export function hideTurnItem(c: Character, section: TurnSection, item: TurnItem): Character {
  const key = turnKey(item);
  const layout = c.turnLayout ?? {};
  const added = layout.added?.[section] ?? [];
  const next = added.includes(key)
    ? { ...layout, added: { ...layout.added, [section]: added.filter((x) => x !== key) } }
    : { ...layout, hidden: [...new Set([...(layout.hidden ?? []), key])] };
  return { ...c, turnLayout: next, updatedAt: Date.now() };
}

/** Put a row on a section: back where it was if it was taken off, or added there. */
export function addTurnItem(c: Character, section: TurnSection, item: TurnItem): Character {
  const key = turnKey(item);
  const layout = c.turnLayout ?? {};
  if (naturalPlan(c)[section].some((x) => turnKey(x) === key)) {
    return { ...c, turnLayout: { ...layout, hidden: (layout.hidden ?? []).filter((x) => x !== key) }, updatedAt: Date.now() };
  }
  const added = layout.added?.[section] ?? [];
  return { ...c, turnLayout: { ...layout, added: { ...layout.added, [section]: [...added.filter((x) => x !== key), key] } }, updatedAt: Date.now() };
}

/**
 * What the "+" of a section offers: the character's own attacks, spells they can cast now and
 * features with an activation or uses, that are not already in that section.
 */
export function turnCandidates(c: Character, section: TurnSection): TurnItem[] {
  const shown = new Set(turnPlan(c, 0)[section].map(turnKey));
  const all: TurnItem[] = [
    ...c.attacks.map(attackItem),
    ...c.spells.filter(readySpell).map(spellItem),
    ...c.features.filter((f) => (f.activation && f.activation !== 'always') || f.uses || f.roll || f.cost).map(featureItem),
    ...(section === 'reaction' ? [{ kind: 'basic' as const, name: 'opportunityAttack' }] : []),
  ];
  return all.filter((x) => !shown.has(turnKey(x)));
}

/** Put every row back where it goes on its own. */
export const resetTurnLayout = (c: Character): Character => ({ ...c, turnLayout: undefined, updatedAt: Date.now() });

/** Whether an attack roll hits a target's AC: a natural 20 always hits (Critical Hit), a natural 1 always misses. */
/**
 * What a Weapon Mastery does after an attack roll (2024), as a message key and its numbers: Graze
 * on a miss; Cleave, Push, Sap, Slow, Topple and Vex on a hit. Nick changes the Light extra attack
 * itself (see the attack row).
 */
export function masteryAfterRoll(attack: Attack, outcome: 'crit' | 'hit' | 'miss'): { key: string; dc?: number; graze?: number } | undefined {
  const m = attack.mastery;
  if (!m || m.kind === 'nick') return undefined;
  if (outcome === 'miss') return m.kind === 'graze' && m.graze > 0 ? { key: 'graze', graze: m.graze } : undefined;
  if (m.kind === 'graze') return undefined;
  return { key: m.kind, dc: m.dc };
}

/** Unarmed Strike Grapple or Shove (2024): the target saves (STR or DEX, its choice) against 8 + STR mod + PB. */
export function grappleDc(c: Pick<Character, 'abilities' | 'level'>): number {
  return 8 + abilityModifier(c.abilities.str) + pbOf(c);
}

/**
 * An improvised weapon (2024): 1d4 damage, STR to hit and damage, no Proficiency Bonus; thrown
 * 20/60 feet. Something close to a real weapon is used as that weapon instead.
 */
export function improvisedAttack(c: Pick<Character, 'abilities'>): Pick<Attack, 'bonus' | 'damage' | 'range'> {
  const str = abilityModifier(c.abilities.str);
  return { bonus: formatMod(str), damage: `1d4${str ? formatMod(str) : ''}`, range: '5 ft / 20/60 ft' };
}

const formatMod = (n: number) => (n >= 0 ? `+${n}` : `${n}`);

export function attackOutcome(total: number, natural: number | undefined, ac: number, critOn = 20): 'crit' | 'hit' | 'miss' {
  if (natural !== undefined && natural >= critOn) return 'crit';
  if (natural === 1) return 'miss';
  return total >= ac ? 'hit' : 'miss';
}
