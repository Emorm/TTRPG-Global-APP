/**
 * The final healing and damage numbers of a spell at a given slot level: its dice (with cantrip
 * scaling and upcasting), the casting ability modifier when the spell adds it, and every feature bonus
 * (Disciple of Life, Supreme Healing, Agonizing Blast, Potent Spellcasting…), each one labelled, so a
 * player sees exactly where each number comes from.
 *
 * The dice come from the spell's short `effect` and `upcast` texts ("Heal 2d8 + mod", "8d6 Fire",
 * "+1d8 damage for each slot level above 1", "rises to 2d10 at level 5…"). Spells whose text doesn't
 * follow those patterns get no numbers and the sheet shows the text instead.
 */
import { abilityModifier, pbOf, spellcastingAbility } from './abilities';
import { roll, type Rng } from './dice';
import { arcaneFirearmActive } from './replicate';
import { fiendishVigorMax } from './warlock';
import { featSpellMinDie } from './featHooks';
import type { Ability, Character, DamageType, Spell, SpellBonus } from './types';
import { DAMAGE_TYPES } from './types';

export interface NumberPart {
  /** 'dice', 'ability' or a feature name. */
  label: string;
  /** Dice like '3d8', or a number. */
  value: string | number;
}

export interface SpellNumbers {
  kind: 'heal' | 'damage' | 'temp';
  dice: { count: number; sides: number };
  /** Other dice added on top (Moon Sickle: 1d4 more healing). */
  extraDice?: { count: number; sides: number }[];
  /** Everything added to the dice. */
  flat: number;
  /** Dice count as their maximum (Supreme Healing). */
  maxDice: boolean;
  type?: DamageType;
  /** e.g. '3d8 + 7' or '24 (max)'. */
  formula: string;
  average: number;
  min: number;
  max: number;
  parts: NumberPart[];
  /** Several beams/rays/targets each roll this (Eldritch Blast at level 5: 2). */
  times: number;
  /** Healing you get yourself as well (Blessed Healer). */
  selfHeal?: { amount: number; label: string };
  /** Healing for each creature you blessed (Atonement: the slot's level). */
  /** `aura`: creatures of your choice in an aura (Unicorn Spirit), not the ones you blessed (Atonement). */
  allyHeal?: { amount: number; label: string; aura?: boolean };
  /** Dice that roll lower count as this (Ashen Bands: 1s count as 2s), and the item that does it. */
  minDie?: number;
  minDieLabel?: string;
  /** Cast as if with a slot this many levels higher (Staff of Light and Shadow), and the item that does it. */
  slotUp?: { levels: number; label: string };
}

/** The average of one die of `sides` faces when rolls below `min` count as `min`. */
function dieAverage(sides: number, min = 0): number {
  let total = 0;
  for (let f = 1; f <= sides; f++) total += Math.max(f, min);
  return total / sides;
}

const TYPE_WORD = new RegExp(`\\b(${DAMAGE_TYPES.join('|')})\\b`, 'i');

/** Cantrip tier by character level: ×1, ×2 at 5, ×3 at 11, ×4 at 17. */
export function cantripTier(level: number): number {
  return 1 + (level >= 5 ? 1 : 0) + (level >= 11 ? 1 : 0) + (level >= 17 ? 1 : 0);
}

function spellAbilityMod(c: Character, spell: Spell): number {
  const fromNote = /^Casts with (STR|DEX|CON|INT|WIS|CHA)\./.exec(spell.notes ?? '')?.[1]?.toLowerCase() as Ability | undefined;
  const fromClass = c.classes?.find((x) => x.classId === spell.classId)?.spellAbility;
  const ability = fromNote ?? fromClass ?? spellcastingAbility(c);
  return ability ? abilityModifier(c.abilities[ability]) : 0;
}

interface Base {
  kind: 'heal' | 'damage' | 'temp';
  count: number;
  sides: number;
  flat: number;
  addsMod: boolean;
  type?: DamageType;
  /** Darts, spheres…: each one rolls this. */
  times?: number;
}

/** The first heal or damage roll in an effect text. */
export function parseEffect(effect: string | undefined): { heal?: Base; damage?: Base; temp?: Base } {
  if (!effect) return {};
  const out: { heal?: Base; damage?: Base; temp?: Base } = {};
  // Temporary Hit Points: "2d4+4 Temp HP", "5 Temp HP".
  const temp = /(?:(\d+)d(\d+)\s*(?:\+\s*(\d+))?|(\d+))\s*Temp(?:orary)? (?:HP|Hit Points)/i.exec(effect);
  if (temp) {
    out.temp = temp[1] ? { kind: 'temp', count: +temp[1], sides: +temp[2], flat: temp[3] ? +temp[3] : 0, addsMod: false } : { kind: 'temp', count: 0, sides: 0, flat: +temp[4], addsMod: false };
    effect = effect.replace(temp[0], '');
  }
  const heal = /heal\s+(\d+)d(\d+)\s*(\+\s*(\d+|mod))?/i.exec(effect) ?? /heal\s+(\d+)(?![d\d])/i.exec(effect);
  if (heal) {
    if (heal[2] !== undefined && /d/i.test(heal[0])) {
      const extra = heal[4];
      out.heal = { kind: 'heal', count: +heal[1], sides: +heal[2], flat: extra && extra !== 'mod' ? +extra : 0, addsMod: extra === 'mod' };
    } else {
      out.heal = { kind: 'heal', count: 0, sides: 0, flat: +heal[1], addsMod: false };
    }
  }
  // Several darts/spheres: "3 × (1d4+1) Force", "6 spheres, 3d6 each".
  const darts = /^(\d+)\s*×\s*\((\d+)d(\d+)\s*(?:\+\s*(\d+))?\)\s*([A-Za-z]+)?/.exec(effect) ?? /^(\d+)\s+(?:darts|spheres|rays|beams)\D*?(\d+)d(\d+)()\s*each\s*([A-Za-z]+)?/i.exec(effect);
  if (darts) {
    const typeMatch = TYPE_WORD.exec(darts[5] ?? '');
    out.damage = { kind: 'damage', count: +darts[2], sides: +darts[3], flat: darts[4] ? +darts[4] : 0, addsMod: false, type: typeMatch ? (typeMatch[1].toLowerCase() as DamageType) : undefined, times: +darts[1] };
    return out;
  }
  // Damage: dice not part of the heal match, followed by a damage type (or the first dice if no heal).
  // Dice after a sign are bonuses to rolls (Bless +1d4), not damage; "4d4 + 2d4 Acid" keeps the first roll.
  const untyped = !heal && /damage|chosen type|elemental|varies|random type|crushed/i.test(effect) && !/temp hp|summon/i.test(effect);
  const healStart = heal ? heal.index : -1;
  const healEnd = heal ? heal.index + heal[0].length : -1;
  const re = /(\d+)d(\d+)\s*(\+\s*(\d+(?![\d\s]*d)|mod))?\s*(?:\+\s*\d+d\d+\s*)?(?:\([^)]*\)\s*)?([A-Za-z]+)?/g;
  for (let m = re.exec(effect); m; m = re.exec(effect)) {
    if (m.index >= healStart && m.index < healEnd) continue;
    const word = m[5] ?? '';
    // Abbreviations like "Bludg." count too.
    const short = word.length >= 4 ? DAMAGE_TYPES.find((d) => d.startsWith(word.toLowerCase())) : undefined;
    const typeMatch = TYPE_WORD.exec(word) ?? (short ? ([short, short] as unknown as RegExpExecArray) : null);
    if (!typeMatch && /[+\-−]\s*$/.test(effect.slice(0, m.index))) continue;
    if (!typeMatch && heal) continue;
    if (!typeMatch && !untyped) continue;
    const extra = m[4];
    out.damage = {
      kind: 'damage',
      count: +m[1],
      sides: +m[2],
      flat: extra && extra !== 'mod' ? +extra : 0,
      addsMod: extra === 'mod',
      type: typeMatch ? (typeMatch[1].toLowerCase() as DamageType) : undefined,
    };
    break;
  }
  return out;
}

/** Dice count for a cantrip at this character level, from texts like "rises to 2d10 at level 5, 3d10 at level 11…". */
function cantripDice(base: Base, upcast: string | undefined, charLevel: number): { count: number; sides: number; times: number } {
  const text = upcast ?? '';
  if (/beams?|rays?/i.test(text) && /level 5/.test(text)) return { count: base.count, sides: base.sides, times: cantripTier(charLevel) };
  const steps = [...text.matchAll(/(\d+)d(\d+)\s+at level (5|11|17)/g)];
  if (steps.length) {
    let pick = { count: base.count, sides: base.sides };
    for (const s of steps) if (charLevel >= +s[3]) pick = { count: +s[1], sides: +s[2] };
    return { ...pick, times: 1 };
  }
  // "One extra die at level 5, 11 and 17".
  if (/extra die at level 5/i.test(text)) return { count: base.count * cantripTier(charLevel), sides: base.sides, times: 1 };
  // "The damage die becomes a d10 at level 5…": only the die changes.
  const dies = [...text.matchAll(/a d(\d+) at level (5|11|17)/g)];
  if (dies.length) {
    let sides = base.sides;
    for (const d of dies) if (charLevel >= +d[2]) sides = +d[1];
    return { count: base.count, sides, times: 1 };
  }
  return { count: base.count, sides: base.sides, times: 1 };
}

/** Extra dice/flat per slot level above the spell's own: "+2d8 healing for each slot level above 1", "+10 per level". */
export function upcastStep(upcast: string | undefined, kind: 'heal' | 'damage' | 'temp'): { count: number; sides: number; flat: number; per: number } | undefined {
  if (!upcast || !/(each|per|every(\s+two)?)\s+(spell\s+)?slot levels?/i.test(upcast)) return undefined;
  // "+1d6 damage for every two slot levels above 2": the dice come once per two levels.
  const per = /every\s+two\s+(spell\s+)?slot levels?/i.test(upcast) ? 2 : 1;
  const word = kind !== 'damage' ? /(heal|hit points|hp)/i : /(damage|[A-Z][a-z]+ damage)/;
  const healText = /heal|hit points|\bhp\b|temporary/i;
  // "Damage and healing each rise by 1d6", "+1d12 to the damage and healing": one step for both.
  const both = /damage (and|or) heal|heal(ing)? (and|or) damage/i.test(upcast);
  // Otherwise each part names what it raises: "+1d8 damage and +1d4 healing for each slot level".
  const clauses = upcast.split(/\band\b|[,;]/i);
  for (const clause of both ? [upcast] : clauses) {
    const dice = /(\d+)d(\d+)/.exec(clause);
    if (!dice) continue;
    const isHeal = healText.test(clause) || (!/damage/i.test(upcast) && healText.test(upcast));
    if (both || (kind === 'damage' ? !isHeal : isHeal)) return { count: +dice[1], sides: +dice[2], flat: 0, per };
  }
  const flat = /\+\s*(\d+)(?!d)\s*([^,.;]*)/.exec(upcast);
  if (flat && (word.test(flat[2]) || word.test(upcast))) return { count: 0, sides: 0, flat: +flat[1], per };
  return undefined;
}

function applies(b: SpellBonus['damage'], spell: Spell, type: DamageType | undefined): boolean {
  if (!b) return false;
  if (b.cantripsOnly && spell.level !== 0) return false;
  if (b.spells?.length && !b.spells.includes(spell.spellId ?? '')) return false;
  if (b.schools?.length && !b.schools.includes((spell.school ?? '').toLowerCase())) return false;
  // Magic Initiate (Cleric) spells are Cleric spells too (2024).
  const initiate = /^Magic Initiate \((\w+)\)/i.exec(spell.from ?? '')?.[1]?.toLowerCase();
  if (b.classes?.length && !b.classes.includes((spell.classId ?? '').replace(/-2014$/, '')) && !(initiate && b.classes.includes(initiate))) return false;
  if (b.types?.length && (!type || !b.types.includes(type))) return false;
  return true;
}

/**
 * Healing and damage of `spell` cast at `slotLevel` (its own level for cantrips and free casts;
 * `withSlot` false = a free cast or ritual, which skips "only with a spell slot" bonuses).
 */
export function spellNumbers(c: Character, spell: Spell, slotLevel = spell.level, withSlot = spell.level > 0): SpellNumbers[] {
  const parsed = parseEffect(spell.effect);
  const out: SpellNumbers[] = [];
  const mod = spellAbilityMod(c, spell);
  for (const base of [parsed.heal, parsed.temp, parsed.damage]) {
    if (!base) continue;
    let { count, sides } = base;
    let flat = base.flat;
    let times = base.times ?? 1;
    const parts: NumberPart[] = [];
    // Staff of Light and Shadow (Benediction): healing spells work as if cast with a higher slot.
    const raise = c.itemEffects?.healUpcast;
    const slot = base.kind !== 'damage' && raise && withSlot && spell.level > 0 ? Math.min(9, slotLevel + raise.levels) : slotLevel;
    // Other dice added on top: an upcast die unlike the spell's own (Ice Knife's Cold d6), Moon Sickle's 1d4.
    const extraDice: { count: number; sides: number }[] = [];
    if (spell.level === 0 && count > 0) {
      const d = cantripDice(base, spell.upcast, c.level);
      count = d.count;
      sides = d.sides;
      times = d.times;
    } else if (slot > spell.level && base.times && /(one|1) more (dart|sphere|ray|beam)/i.test(spell.upcast ?? '')) {
      times += slot - spell.level;
    } else if (slot > spell.level) {
      const step = upcastStep(spell.upcast, base.kind);
      if (step) {
        const above = Math.floor((slot - spell.level) / step.per);
        if (step.count && above && (step.sides === sides || count === 0)) {
          count += step.count * above;
          sides = sides || step.sides;
        } else if (step.count && above) extraDice.push({ count: step.count * above, sides: step.sides });
        flat += step.flat * above;
      }
    }
    if (count) parts.push({ label: 'dice', value: `${count}d${sides}` });
    for (const x of extraDice) parts.push({ label: 'dice', value: `${x.count}d${x.sides}` });
    if (base.flat || flat !== base.flat) parts.push({ label: 'base', value: flat });
    if (base.addsMod && mod) {
      flat += mod;
      parts.push({ label: 'ability', value: mod });
    }
    let maxDice = false;
    let selfHeal: SpellNumbers['selfHeal'];
    let allyHeal: SpellNumbers['allyHeal'];
    for (const b of c.spellBonuses ?? []) {
      if (base.kind === 'heal' && b.heal) {
        if (b.heal.slotOnly && !withSlot) continue;
        const amount = (b.heal.flat ?? 0) + (b.heal.perSlotLevel ?? 0) * slot + (b.heal.ability ? Math.max(1, abilityModifier(c.abilities[b.heal.ability])) : 0) + (b.heal.pb ? pbOf(c) : 0);
        if (b.heal.self) {
          if (amount) selfHeal = { amount, label: b.label };
          continue;
        }
        if (amount) {
          flat += amount;
          parts.push({ label: b.label, value: amount });
        }
        if (b.heal.maxDice && count) {
          maxDice = true;
          parts.push({ label: b.label, value: 'max' });
        }
      }
      if (base.kind === 'damage' && applies(b.damage, spell, base.type)) {
        const amount = (b.damage!.ability ? abilityModifier(c.abilities[b.damage!.ability]) : 0) + (b.damage!.flat ?? 0) + (b.damage!.pb ? pbOf(c) : 0);
        if (amount) {
          flat += amount;
          parts.push({ label: b.label, value: amount });
        }
      }
    }
    // Fiendish Vigor (2024): False Life cast without a slot gives its highest Temporary Hit Points.
    if (base.kind === 'temp' && count && fiendishVigorMax(c, spell, withSlot)) {
      maxDice = true;
      parts.push({ label: 'Fiendish Vigor', value: 'max' });
    }
    // Items that add dice to healing spells (Moon Sickle: 1d4).
    if (base.kind === 'heal') {
      for (const h of c.itemEffects?.healDice ?? []) {
        const found = [...h.dice.matchAll(/(\d+)d(\d+)/g)];
        if (!found.length) continue;
        for (const m of found) extraDice.push({ count: +m[1], sides: +m[2] });
        parts.push({ label: h.label, value: h.dice });
      }
      // Effects that add dice to one healing roll (Enhanced Bond: 1d8 while the Wildfire Spirit is out).
      for (const e of c.effects ?? []) {
        const d = e.spellHeal;
        if (!d || (d.slotOnly && !withSlot)) continue;
        const found = [...d.dice.matchAll(/(\d+)d(\d+)/g)];
        for (const m of found) extraDice.push({ count: +m[1], sides: +m[2] });
        if (found.length) parts.push({ label: e.name, value: d.dice });
      }
      // Unicorn Spirit: a healing spell cast with a slot also heals chosen creatures in the aura.
      const aura = withSlot && spell.level > 0 ? (c.effects ?? []).find((e) => e.healAllies) : undefined;
      if (aura) allyHeal = { amount: aura.healAllies!, label: aura.name, aura: true };
    }
    // Items that add to spell damage (Imbued Wood Focus: +1 of its type; Dragon-Touched Focus: +1d6 with a slot).
    if (base.kind === 'damage') {
      for (const d of c.itemEffects?.spellDamage ?? []) {
        if (d.slotOnly && !withSlot) continue;
        if (d.types?.length && (!base.type || !d.types.includes(base.type))) continue;
        if (d.flat) {
          flat += d.flat;
          parts.push({ label: d.label, value: d.flat });
        }
        const found = d.dice ? [...d.dice.matchAll(/(\d+)d(\d+)/g)] : [];
        for (const m of found) extraDice.push({ count: +m[1], sides: +m[2] });
        if (found.length) parts.push({ label: d.label, value: d.dice! });
      }
      // Artillerist: an Artificer spell cast through the Arcane Firearm adds 1d8 to one damage roll.
      if (arcaneFirearmActive(c) && /^artificer/.test(spell.classId ?? '')) {
        extraDice.push({ count: 1, sides: 8 });
        parts.push({ label: 'Arcane Firearm', value: '1d8' });
      }
      // Effects that add dice to one damage roll (Shadowform: 1d6 on a Psychic or Necrotic spell cast with a slot).
      for (const e of c.effects ?? []) {
        const d = e.spellDamage;
        if (!d || (d.slotOnly && !withSlot) || (d.types?.length && (!base.type || !d.types.includes(base.type)))) continue;
        const found = [...d.dice.matchAll(/(\d+)d(\d+)/g)];
        for (const m of found) extraDice.push({ count: +m[1], sides: +m[2] });
        if (found.length) parts.push({ label: e.name, value: d.dice });
      }
      // Atonement (Discipline Domain): a damaging spell cast with a slot heals each blessed creature by the slot's level.
      if (withSlot && spell.level > 0 && c.features.some((f) => /^atonement$/i.test(f.name) && /blessed/i.test(f.description ?? ''))) allyHeal = { amount: slot, label: 'Atonement' };
    }
    // Ashen Bands: low dice count as more (a 1 counts as 2).
    // Elemental Adept (the picked type) and Clearcasting (Force): 1s on the damage dice count as 2s.
    const adept = base.kind === 'damage' ? featSpellMinDie(c, base.type) : undefined;
    const item = c.itemEffects?.spellMinDie;
    const itemMin = (base.kind === 'damage' ? item?.damage : item?.heal) || undefined;
    const md = adept && adept.min > (itemMin ?? 0) ? { label: adept.label } : item;
    const minDie = Math.max(itemMin ?? 0, adept?.min ?? 0) || undefined;
    const all = [{ count, sides }, ...extraDice].filter((x) => x.count);
    const diceMin = all.reduce((n, x) => n + x.count * Math.min(x.sides, minDie ?? 1), 0);
    const diceMax = all.reduce((n, x) => n + x.count * x.sides, 0);
    const diceAvg = all.reduce((n, x) => n + x.count * dieAverage(x.sides, minDie), 0);
    const min = maxDice ? diceMax + flat : diceMin + flat;
    const max = diceMax + flat;
    const average = Math.floor(maxDice ? max : diceAvg + flat);
    const diceText = all.map((x) => `${x.count}d${x.sides}`).join(' + ');
    const formula = maxDice ? `${max}` : diceText ? (flat ? `${diceText} ${flat > 0 ? '+' : '−'} ${Math.abs(flat)}` : diceText) : `${flat}`;
    out.push({ kind: base.kind, dice: { count, sides }, ...(extraDice.length ? { extraDice } : {}), ...(minDie ? { minDie, minDieLabel: md!.label } : {}), ...(slot !== slotLevel ? { slotUp: { levels: slot - slotLevel, label: raise!.label } } : {}), flat, maxDice, type: base.type, formula, average, min, max, parts, times, selfHeal, ...(allyHeal ? { allyHeal } : {}) });
  }
  return out;
}

/** One beam/ray's roll: its total and each die that was rolled (empty when maximised or diceless). */
export interface NumbersRoll {
  total: number;
  dice: number[];
}

/** Roll the numbers with each die shown: one entry per beam/ray (maximised dice need no roll). */
export function rollNumbersDetailed(n: SpellNumbers, rng: Rng = Math.random): NumbersRoll[] {
  return Array.from({ length: n.times }, () => {
    const all = [n.dice, ...(n.extraDice ?? [])].filter((x) => x.count);
    if (n.maxDice || !all.length) return { total: n.max, dice: [] };
    const r = roll(all.map((x) => `${x.count}d${x.sides}`).join('+'), rng);
    const rolled = r.terms.flatMap((x) => x.kept.map((i) => x.rolls[i]));
    if (!n.minDie) return { total: r.total + n.flat, dice: rolled };
    // Low dice count as the minimum (each die shown as it counts).
    const dice = rolled.map((d) => Math.max(d, n.minDie!));
    return { total: dice.reduce((a, b) => a + b, 0) + n.flat, dice };
  });
}

/** Roll the numbers: one total per beam/ray (maximised dice need no roll). */
export function rollNumbers(n: SpellNumbers, rng: Rng = Math.random): number[] {
  return rollNumbersDetailed(n, rng).map((r) => r.total);
}
