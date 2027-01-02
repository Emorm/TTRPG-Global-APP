/**
 * Modifiers: bonuses from features and feats (written by the builder), items (worked out with the
 * items) and active effects (Mage Armor, Bless, Rage…). Each number on the sheet adds the ones that
 * apply to it and can show them one by one.
 */
import { abilityModifier, pbOf } from './abilities';
import type { Ability, Character, Modifier, ModTarget, Skill, SourcedModifier, VsKey } from './types';

/** Every modifier working right now, each with the name it comes from. */
export function activeMods(c: Character): SourcedModifier[] {
  return [
    ...(c.mods ?? []),
    ...(c.itemEffects?.mods ?? []),
    ...(c.effects ?? []).flatMap((e) => (e.mods ?? []).map((m) => ({ ...m, label: m.label ?? e.name }))),
  ];
}

/** What a modifier is worth for this character: a number, or dice ('1d4') rolled with the test. */
export function modValue(c: Pick<Character, 'abilities' | 'level' | 'itemEffects'>, m: Modifier): number | string {
  const v = m.value;
  let n: number;
  if (typeof v === 'number') n = v;
  else if (v === 'pb') n = pbOf(c);
  else if (v === 'halfPb') n = Math.floor(pbOf(c) / 2);
  else if (v === 'halfPbUp') n = Math.ceil(pbOf(c) / 2);
  else if (v.startsWith('mod:')) n = abilityModifier(c.abilities[v.slice(4) as Ability]);
  else return v;
  return m.min !== undefined ? Math.max(m.min, n) : n;
}

/** What is worn and held, for `when` conditions. */
export interface ModContext {
  armor?: 'light' | 'medium' | 'heavy';
  shield?: boolean;
  /** The check is with a skill (or tool) you are proficient in. */
  proficient?: boolean;
  /** Weapon attacks: the weapon's kind, base name, properties and whether it is held in one hand alone. */
  weapon?: { ranged: boolean; thrown: boolean; name: string; oneHanded: boolean; properties?: string[] };
  /** Concentrating on a spell (Durable Magic). */
  concentrating?: boolean;
  /** Incapacitated, or under a condition that includes it (Paralyzed, Petrified, Stunned, Unconscious). */
  incapacitated?: boolean;
  /** In a Wild Shape form (not Polymorph). */
  wildShape?: boolean;
}

/** Conditions that leave you Incapacitated (auras switch off). */
const INCAPACITATING = ['incapacitated', 'paralyzed', 'petrified', 'stunned', 'unconscious'];

/** The character can't act: an aura of theirs is off (Aura of Protection). */
export const isIncapacitated = (c: Pick<Character, 'conditions'>): boolean => (c.conditions ?? []).some((x) => INCAPACITATING.includes(x));

export function whenHolds(m: Modifier, ctx: ModContext): boolean {
  switch (m.when) {
    case undefined:
      return true;
    case 'noArmor':
      return !ctx.armor;
    case 'noShield':
      return !ctx.shield;
    case 'unarmored':
      return !ctx.armor && !ctx.shield;
    case 'armor':
      return !!ctx.armor;
    case 'noHeavyArmor':
      return ctx.armor !== 'heavy';
    case 'oneHanded':
      return !!ctx.weapon && !ctx.weapon.ranged && ctx.weapon.oneHanded;
    case 'notProficient':
      return !ctx.proficient;
    case 'proficient':
      return !!ctx.proficient;
    case 'concentrating':
      return !!ctx.concentrating;
    case 'notIncapacitated':
      return !ctx.incapacitated;
    case 'wildShape':
      return !!ctx.wildShape;
  }
}

function weaponMatches(m: Modifier, ctx: ModContext): boolean {
  const w = ctx.weapon;
  if (!m.weapon && !m.weapons && !m.property) return true;
  if (!w) return false;
  if (m.weapons && !m.weapons.some((n) => n.toLowerCase() === w.name.toLowerCase())) return false;
  if (m.property && !w.properties?.some((p) => p.toLowerCase().startsWith(m.property!.toLowerCase()))) return false;
  if (m.weapon === 'melee') return !w.ranged;
  if (m.weapon === 'ranged') return w.ranged && !w.thrown;
  // A thrown weapon used at range (a Dart; a Handaxe's row is its melee use).
  if (m.weapon === 'thrown') return w.thrown && w.ranged;
  return true;
}

const abilityMatches = (m: Modifier, ability: Ability | undefined) => !m.ability || (ability !== undefined && (Array.isArray(m.ability) ? m.ability.includes(ability) : m.ability === ability));

export interface ModSum {
  /** The flat total. */
  flat: number;
  /** Dice added to the roll ('1d4'). */
  dice: string[];
  /** Each bonus that counted, for the breakdown. */
  parts: { label: string; value: number | string }[];
  /** A modifier gives the roll Advantage. */
  advantage?: boolean;
  /** Where the Advantage comes from (labels). */
  advantageFrom?: string[];
  /** A modifier gives the roll Disadvantage (Reduce: STR checks and saves). */
  disadvantage?: boolean;
  /** Where the Disadvantage comes from (labels). */
  disadvantageFrom?: string[];
  /** The lowest d20 that counts (Reliable Talent). */
  minD20?: number;
  /** Bonuses that only count against something (Fey Ancestry: Advantage vs Charmed), shown with the roll. */
  reminders?: Reminder[];
  /** A 1 on the d20 is rerolled (Halfling Luck). */
  rerollOnes?: boolean;
  /** Damage of its own type, rolled beside the weapon's (Radiant Strikes: 1d8 Radiant); not in `flat` or `dice`. */
  typed?: { dice: string; type: string }[];
}

export interface Reminder {
  label: string;
  vs: VsKey;
  advantage?: boolean;
  disadvantage?: boolean;
  value?: number | string;
}

/**
 * Add up the modifiers for one number. `ability`/`skill` narrow saves and checks (a skill-only bonus
 * never counts for a plain ability check); `ctx` checks armor, weapons and proficiency.
 */
export function sumMods(c: Character, target: ModTarget, opts: { ability?: Ability; skill?: Skill; ctx?: ModContext; spellClass?: string } = {}): ModSum {
  const ctx: ModContext = { armor: c.itemEffects?.armor, shield: c.itemEffects?.shield, concentrating: !!c.concentration, incapacitated: isIncapacitated(c), wildShape: c.wildShape?.active?.how === 'wildShape', ...opts.ctx };
  const out: ModSum = { flat: 0, dice: [], parts: [] };
  for (const m of activeMods(c)) {
    if (m.target !== target) continue;
    if (!abilityMatches(m, opts.ability)) continue;
    if (m.skill && m.skill !== opts.skill) continue;
    // Only one class's spells (Tree of Life: Druid spells).
    if (m.spellClass && (!opts.spellClass || baseClassId(opts.spellClass) !== baseClassId(m.spellClass))) continue;
    if (!whenHolds(m, ctx) || !weaponMatches(m, ctx)) continue;
    if (m.rerollOnes) out.rerollOnes = true;
    if (m.vs) {
      const v = modValue(c, m);
      out.reminders = [...(out.reminders ?? []), { label: m.label, vs: m.vs, advantage: m.advantage, ...(m.disadvantage ? { disadvantage: true } : {}), value: v === 0 ? undefined : v }];
      continue;
    }
    if (m.advantage) {
      out.advantage = true;
      out.advantageFrom = [...(out.advantageFrom ?? []), m.label];
    }
    if (m.disadvantage) {
      out.disadvantage = true;
      out.disadvantageFrom = [...(out.disadvantageFrom ?? []), m.label];
    }
    if (m.minD20) out.minD20 = Math.max(out.minD20 ?? 0, m.minD20);
    const v = modValue(c, m);
    // Damage of another type (Radiant Strikes) is rolled beside the weapon's, not added to it.
    if (m.damageType && target === 'damage') {
      if (v !== 0) out.typed = [...(out.typed ?? []), { dice: String(v), type: m.damageType }];
      out.parts.push({ label: m.label, value: v });
      continue;
    }
    if (typeof v === 'number') {
      if (v === 0) continue;
      out.flat += v;
    } else out.dice.push(v);
    out.parts.push({ label: m.label, value: v });
  }
  return out;
}

/** "+2 (Archery), +1d4 (Bless), -1d4 (Reduce)" for a breakdown line. */
export function modParts(sum: ModSum): string {
  return sum.parts.map((p) => `${typeof p.value === 'number' ? (p.value >= 0 ? `+${p.value}` : String(p.value)) : signedDice(p.value)} (${p.label})`).join(', ');
}

/** A die with its sign: '1d4' → '+1d4', '-1d4' stays. */
export const signedDice = (d: string): string => (d.startsWith('-') ? d : `+${d}`);

/** Dice of a sum added to a bonus or damage text: ' +1d4 -1d4' (Bless, Reduce). */
export const diceText = (dice: readonly string[]): string => dice.map((d) => ` ${signedDice(d)}`).join('');

/** A class id without its version ('druid-2014' → 'druid'), to match class-limited modifiers. */
export const baseClassId = (id: string): string => id.trim().toLowerCase().replace(/(?:-revised)?-(?:ua)?2014$/, '');

/**
 * The class a spell is cast for: the class it was learned or prepared for, else the character's
 * spellcasting class (the first class that casts). Class-limited modifiers (Tree of Life) check it.
 */
export function spellClassOf(c: Pick<Character, 'classes' | 'className' | 'spellcastingAbility'>, spell?: { classId?: string }): string {
  if (spell?.classId) return spell.classId;
  const caster = c.classes?.find((x) => x.spellAbility && x.caster !== 'none' && (!c.spellcastingAbility || x.spellAbility === c.spellcastingAbility)) ?? c.classes?.find((x) => x.caster !== 'none');
  return caster?.classId ?? c.className;
}
