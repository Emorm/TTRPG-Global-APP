/** Skills, saving throws and the numbers derived from them. */
import { abilityModifier, pbOf } from './abilities';
import { indomitableMinD20, rageSkillAbility } from './barbarian';
import type { D20Mode } from './dice';
import { activeMods, sumMods, type ModSum, type Reminder } from './modifiers';
import { exhaustionD20Penalty } from './vitals';
import { featProneFighting } from './featHooks';
import { SKILLS, type Ability, type Character, type Condition, type Skill } from './types';

/** Saving throw proficiencies per SRD class. */
export const CLASS_SAVES: Record<string, Ability[]> = {
  barbarian: ['str', 'con'],
  bard: ['dex', 'cha'],
  cleric: ['wis', 'cha'],
  druid: ['int', 'wis'],
  fighter: ['str', 'con'],
  monk: ['str', 'dex'],
  paladin: ['wis', 'cha'],
  ranger: ['str', 'dex'],
  rogue: ['dex', 'int'],
  sorcerer: ['con', 'cha'],
  warlock: ['wis', 'cha'],
  wizard: ['int', 'wis'],
};

export function classSaves(className: string): Ability[] {
  return CLASS_SAVES[className.trim().toLowerCase()] ?? [];
}

/** Everything a D20 Test needs: the flat modifier (incl. Exhaustion) and the roll mode from conditions. */
export interface D20TestInfo {
  modifier: number;
  mode: D20Mode;
  /** Conditions that set the mode, for showing why. */
  reasons: Condition[];
  /** Dice added to the roll by effects (Bless, Guidance: '1d4'). */
  dice?: string[];
  /** Features, items and effects that give Advantage (for showing why). */
  advantageFrom?: string[];
  /** Gear, features and effects that give Disadvantage (armor without training, a Stealth penalty, a Heavy weapon, Reduce). */
  disadvantageFrom?: string[];
  /** The roll had both Advantage and Disadvantage, which cancel to a straight roll (shown with the roll). */
  cancelled?: boolean;
  /** A lower d20 counts as this (Reliable Talent). */
  minD20?: number;
  /** Bonuses that only count against something, to mention with the roll. */
  reminders?: Reminder[];
  /** A 1 on the d20 is rerolled once (Halfling Luck). */
  rerollOnes?: boolean;
  /** Condition rules the sheet can't judge alone, to mention with the roll. */
  conditionNotes?: ConditionNote[];
}

/**
 * A roll forced to Advantage or Disadvantage (a button the player presses) meets what the roll already
 * has: any Advantage and any Disadvantage cancel to a normal roll, however many of each there are.
 */
export function withForcedMode(info: D20TestInfo, mode: D20Mode): D20TestInfo {
  const hasDis = info.mode === 'disadvantage' || info.reasons.length > 0 || !!info.disadvantageFrom?.length;
  const hasAdv = info.mode === 'advantage' || !!info.advantageFrom?.length;
  if (mode === 'advantage') return { ...info, mode: hasDis ? 'normal' : 'advantage', cancelled: hasDis || undefined };
  if (mode === 'disadvantage') return { ...info, mode: hasAdv ? 'normal' : 'disadvantage', cancelled: hasAdv || undefined };
  return { ...info, mode: 'normal' };
}

/**
 * Grappled: Disadvantage on attacks against anyone but the grappler. Blinded / Deafened: checks
 * that need sight / hearing fail.
 */
export type ConditionNote = 'grappledAttack' | 'blindedCheck' | 'deafenedCheck';

/** Roll mode from conditions and from modifiers that give Advantage; Advantage and Disadvantage cancel out. */
export function rollMode(
  c: Character,
  kind: 'check' | 'save' | 'attack',
  ability?: Ability,
  mods?: ModSum,
  skill?: Skill,
): Pick<D20TestInfo, 'mode' | 'reasons' | 'advantageFrom' | 'disadvantageFrom' | 'reminders' | 'rerollOnes' | 'conditionNotes' | 'cancelled'> {
  const base = modeFrom(c, kind, ability);
  const notes = conditionNotes(c, kind);
  // Gear first, then features and effects (Reduce, Sunlight Sensitivity).
  const against = [...new Set([...gearDisadvantage(c, kind, ability, skill), ...(mods?.disadvantage ? (mods.disadvantageFrom ?? []) : [])])];
  const extra = {
    ...(mods?.reminders?.length ? { reminders: mods.reminders } : {}),
    ...(mods?.rerollOnes ? { rerollOnes: true } : {}),
    ...(notes.length ? { conditionNotes: notes } : {}),
    ...(against.length ? { disadvantageFrom: against } : {}),
  };
  const dis = base.mode === 'disadvantage' || against.length > 0 || !!mods?.disadvantage;
  if (!mods?.advantage) return { mode: dis ? 'disadvantage' : 'normal', reasons: base.reasons, ...extra };
  return { mode: dis ? 'normal' : 'advantage', reasons: base.reasons, advantageFrom: mods.advantageFrom, ...extra, ...(dis ? { cancelled: true } : {}) };
}

/** Armor without training: Disadvantage on STR and DEX D20 Tests. Armor with a Stealth penalty: on Stealth. */
function gearDisadvantage(c: Character, kind: 'check' | 'save' | 'attack', ability?: Ability, skill?: Skill): string[] {
  const out: string[] = [];
  const untrained = c.itemEffects?.untrainedArmor;
  if (untrained && kind !== 'attack' && (ability === 'str' || ability === 'dex')) out.push(untrained);
  const stealth = c.itemEffects?.stealthArmor;
  if (stealth && kind === 'check' && skill === 'stealth' && stealth !== untrained) out.push(stealth);
  return out;
}

function modeFrom(c: Character, kind: 'check' | 'save' | 'attack', ability?: Ability): Pick<D20TestInfo, 'mode' | 'reasons'> {
  const has = (x: Condition) => c.conditions.includes(x);
  const disadvantage: Condition[] = [];
  if (has('frightened') && kind !== 'save') disadvantage.push('frightened');
  if (has('poisoned') && kind !== 'save') disadvantage.push('poisoned');
  if (has('restrained') && (kind === 'attack' || (kind === 'save' && ability === 'dex'))) disadvantage.push('restrained');
  // Prone Fighting: being Prone gives your attacks no Disadvantage.
  if (has('prone') && kind === 'attack' && !featProneFighting(c)) disadvantage.push('prone');
  if (has('blinded') && kind === 'attack') disadvantage.push('blinded');
  return { mode: disadvantage.length ? 'disadvantage' : 'normal', reasons: disadvantage };
}

function conditionNotes(c: Character, kind: 'check' | 'save' | 'attack'): ConditionNote[] {
  const out: ConditionNote[] = [];
  if (kind === 'attack' && c.conditions.includes('grappled')) out.push('grappledAttack');
  if (kind === 'check' && c.conditions.includes('blinded')) out.push('blindedCheck');
  if (kind === 'check' && c.conditions.includes('deafened')) out.push('deafenedCheck');
  return out;
}

/** Saving throws that fail automatically (Paralyzed, Petrified, Stunned, Unconscious: STR and DEX). */
export function autoFailsSave(c: Character, ability: Ability): Condition | undefined {
  if (ability !== 'str' && ability !== 'dex') return undefined;
  return (['paralyzed', 'petrified', 'stunned', 'unconscious'] as const).find((x) => c.conditions.includes(x));
}

export function skillProficiency(c: Character, skill: Skill): number {
  const level = c.skills[skill] ?? 0;
  return level * pbOf(c);
}

/** Modifiers for a skill check (and for checks of its ability), e.g. Ring of Candor, Jack of All Trades. */
/** The ability a skill check uses now: its own, or Strength while raging with Primal Knowledge (2024). */
const skillAbility = (c: Character, skill: Skill): Ability => rageSkillAbility(c, skill, SKILLS[skill]) ?? SKILLS[skill];

/** The higher of two lowest-d20 floors (Reliable Talent, Indomitable Might). */
const floorOf = (a: number | undefined, b: number | undefined): number | undefined => (a || b ? Math.max(a ?? 0, b ?? 0) : undefined);

export function skillMods(c: Character, skill: Skill) {
  return sumMods(c, 'check', { ability: skillAbility(c, skill), skill, ctx: { proficient: (c.skills[skill] ?? 0) > 0 } });
}

/** Bonus shown on the sheet (no Exhaustion), like a printed character sheet. */
/** In Wild Shape (2024) you keep your proficiencies; where the Beast's stat block bonus is higher, it is used. */
const beastBonus = (c: Character, own: number, beast: number | undefined) =>
  c.wildShape?.active?.how === 'wildShape' && beast !== undefined && beast > own ? beast : own;

export function skillBonus(c: Character, skill: Skill): number {
  const own = abilityModifier(c.abilities[skillAbility(c, skill)]) + skillProficiency(c, skill) + skillMods(c, skill).flat;
  return beastBonus(c, own, c.wildShape?.active?.stats?.skills?.[skill]);
}

export function saveMods(c: Character, ability: Ability) {
  return sumMods(c, 'save', { ability });
}

export function saveBonus(c: Character, ability: Ability): number {
  const own = abilityModifier(c.abilities[ability]) + (c.savingThrows.includes(ability) ? pbOf(c) : 0) + (c.itemEffects?.saves ?? 0) + saveMods(c, ability).flat;
  return beastBonus(c, own, c.wildShape?.active?.stats?.saves?.[ability]);
}

export function abilityCheck(c: Character, ability: Ability): D20TestInfo {
  const mods = sumMods(c, 'check', { ability, ctx: { proficient: false } });
  const modifier = abilityModifier(c.abilities[ability]) + mods.flat + exhaustionD20Penalty(c.exhaustion);
  // Indomitable Might: a Strength check totals at least the Strength score.
  return { modifier, dice: mods.dice, minD20: floorOf(mods.minD20, indomitableMinD20(c, 'check', ability, modifier)), ...rollMode(c, 'check', ability, mods) };
}

export function skillCheck(c: Character, skill: Skill): D20TestInfo {
  const mods = skillMods(c, skill);
  const ability = skillAbility(c, skill);
  const modifier = skillBonus(c, skill) + exhaustionD20Penalty(c.exhaustion);
  return { modifier, dice: mods.dice, minD20: floorOf(mods.minD20, indomitableMinD20(c, 'check', ability, modifier)), ...rollMode(c, 'check', ability, mods, skill) };
}

export function savingThrow(c: Character, ability: Ability): D20TestInfo {
  const mods = saveMods(c, ability);
  const modifier = saveBonus(c, ability) + exhaustionD20Penalty(c.exhaustion);
  // A floor on the d20 (Impeccable Physicality: a 9 or lower on DEX saves counts as 10; Indomitable Might: the STR score).
  const minD20 = floorOf(mods.minD20, indomitableMinD20(c, 'save', ability, modifier));
  return { modifier, dice: mods.dice, ...(minD20 ? { minD20 } : {}), ...rollMode(c, 'save', ability, mods) };
}

/** The CON save to keep Concentration: a Constitution save plus Concentration-only bonuses (War Caster, Bladesong). */
export function concentrationSave(c: Character): D20TestInfo {
  const save = saveMods(c, 'con');
  const conc = sumMods(c, 'concentration');
  const both: ModSum = {
    flat: save.flat + conc.flat,
    dice: [...save.dice, ...conc.dice],
    parts: [],
    advantage: save.advantage || conc.advantage,
    advantageFrom: [...(save.advantageFrom ?? []), ...(conc.advantageFrom ?? [])],
    disadvantage: save.disadvantage || conc.disadvantage,
    disadvantageFrom: [...(save.disadvantageFrom ?? []), ...(conc.disadvantageFrom ?? [])],
    reminders: [...(save.reminders ?? []), ...(conc.reminders ?? [])],
    rerollOnes: save.rerollOnes || conc.rerollOnes,
  };
  // Starry Form's Dragon: a d20 of 9 or lower counts as 10 on these saves.
  return { modifier: saveBonus(c, 'con') + conc.flat + exhaustionD20Penalty(c.exhaustion), dice: both.dice, ...(conc.minD20 ? { minD20: conc.minD20 } : {}), ...rollMode(c, 'save', 'con', both) };
}

/**
 * Death saving throws are saving throws tied to no ability: Advantage from features (Durable), bonuses
 * to all saves (Bless, Cloak of Protection, Aura of Protection) and the Exhaustion penalty count.
 */
export function deathSaveMods(c: Character): ModSum {
  const d = sumMods(c, 'deathSave');
  const s = sumMods(c, 'save');
  return {
    ...d,
    flat: d.flat + s.flat + (c.itemEffects?.saves ?? 0) + exhaustionD20Penalty(c.exhaustion),
    dice: [...d.dice, ...s.dice],
    parts: [...d.parts, ...s.parts],
    advantage: d.advantage || s.advantage,
    advantageFrom: [...(d.advantageFrom ?? []), ...(s.advantageFrom ?? [])],
    disadvantage: d.disadvantage || s.disadvantage,
    disadvantageFrom: [...(d.disadvantageFrom ?? []), ...(s.disadvantageFrom ?? [])],
  };
}

export function initiativeMods(c: Character) {
  // Initiative is a DEX check: Jack of All Trades ('notProficient') stops once Alert adds the Proficiency Bonus.
  const proficient = activeMods(c).some((m) => m.target === 'initiative' && m.value === 'pb');
  return sumMods(c, 'initiative', { ability: 'dex', ctx: { proficient } });
}

export function initiativeBonus(c: Character): number {
  return abilityModifier(c.abilities.dex) + (c.itemEffects?.initiative ?? 0) + initiativeMods(c).flat;
}

/** Conditions that make a creature Incapacitated (it has Disadvantage on Initiative). */
const INCAPACITATING: Condition[] = ['incapacitated', 'paralyzed', 'petrified', 'stunned', 'unconscious'];

/**
 * The Initiative roll: DEX, items and features, less Exhaustion (a D20 Test). Advantage while
 * Invisible or from a feature; Disadvantage while Incapacitated; both cancel. `advantageFrom` lists
 * features only (the sheet names Invisible itself).
 */
export function initiativeTest(c: Character): D20TestInfo {
  const mods = initiativeMods(c);
  const incap = c.conditions.filter((x) => INCAPACITATING.includes(x));
  const adv = c.conditions.includes('invisible') || !!mods.advantage;
  const dis = incap.length > 0 || !!mods.disadvantage;
  const mode: D20Mode = adv && dis ? 'normal' : adv ? 'advantage' : dis ? 'disadvantage' : 'normal';
  return {
    modifier: initiativeBonus(c) + exhaustionD20Penalty(c.exhaustion),
    mode,
    reasons: incap,
    dice: mods.dice,
    advantageFrom: mods.advantageFrom ?? [],
    ...(mods.disadvantage ? { disadvantageFrom: mods.disadvantageFrom } : {}),
    ...(adv && dis ? { cancelled: true } : {}),
    ...(mods.rerollOnes ? { rerollOnes: true } : {}),
  };
}

/** A Death Saving Throw as a D20 Test (Halfling Luck rerolls a 1; Durable and Bless help). */
export function deathSaveTest(c: Character): D20TestInfo {
  const m = deathSaveMods(c);
  const mode: D20Mode = m.advantage && m.disadvantage ? 'normal' : m.advantage ? 'advantage' : m.disadvantage ? 'disadvantage' : 'normal';
  return {
    modifier: m.flat,
    mode,
    reasons: [],
    dice: m.dice,
    ...(m.advantage ? { advantageFrom: m.advantageFrom } : {}),
    ...(m.disadvantage ? { disadvantageFrom: m.disadvantageFrom } : {}),
    ...(m.advantage && m.disadvantage ? { cancelled: true } : {}),
    ...(m.rerollOnes ? { rerollOnes: true } : {}),
  };
}

/** Passive Perception: 10 + Perception bonus. Exhaustion lowers it too (it is a D20 Test value). */
/** A passive score (Perception, Insight, Investigation…): 10 + the skill's bonus, less Exhaustion. */
export function passiveScore(c: Character, skill: Skill): number {
  // Advantage counts +5 on a passive score, Disadvantage −5 (both: neither); Observant (2014) adds +5.
  const extra = sumMods(c, 'passive', { skill });
  const m = skillMods(c, skill);
  const edge = m.advantage && !m.disadvantage ? 5 : m.disadvantage && !m.advantage ? -5 : 0;
  return 10 + skillBonus(c, skill) + extra.flat + edge + exhaustionD20Penalty(c.exhaustion);
}

export function passivePerception(c: Character): number {
  return passiveScore(c, 'perception');
}
