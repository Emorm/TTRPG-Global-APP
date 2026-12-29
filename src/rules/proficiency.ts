/** Skills, saving throws and the numbers derived from them. */
import { abilityModifier, proficiencyBonus } from './abilities';
import type { D20Mode } from './dice';
import { sumMods } from './modifiers';
import { exhaustionD20Penalty } from './vitals';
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
}

function modeFrom(c: Character, kind: 'check' | 'save' | 'attack', ability?: Ability): Pick<D20TestInfo, 'mode' | 'reasons'> {
  const has = (x: Condition) => c.conditions.includes(x);
  const disadvantage: Condition[] = [];
  if (has('frightened')) disadvantage.push('frightened');
  if (has('poisoned') && kind !== 'save') disadvantage.push('poisoned');
  if (has('restrained') && (kind === 'attack' || (kind === 'save' && ability === 'dex'))) disadvantage.push('restrained');
  if (has('prone') && kind === 'attack') disadvantage.push('prone');
  if (has('blinded') && kind === 'attack') disadvantage.push('blinded');
  return { mode: disadvantage.length ? 'disadvantage' : 'normal', reasons: disadvantage };
}

/** Saving throws that fail automatically (Paralyzed, Petrified, Stunned, Unconscious: STR and DEX). */
export function autoFailsSave(c: Character, ability: Ability): Condition | undefined {
  if (ability !== 'str' && ability !== 'dex') return undefined;
  return (['paralyzed', 'petrified', 'stunned', 'unconscious'] as const).find((x) => c.conditions.includes(x));
}

export function skillProficiency(c: Character, skill: Skill): number {
  const level = c.skills[skill] ?? 0;
  return level * proficiencyBonus(c.level);
}

/** Modifiers for a skill check (and for checks of its ability), e.g. Ring of Candor, Jack of All Trades. */
export function skillMods(c: Character, skill: Skill) {
  return sumMods(c, 'check', { ability: SKILLS[skill], skill, ctx: { proficient: (c.skills[skill] ?? 0) > 0 } });
}

/** Bonus shown on the sheet (no Exhaustion), like a printed character sheet. */
export function skillBonus(c: Character, skill: Skill): number {
  return abilityModifier(c.abilities[SKILLS[skill]]) + skillProficiency(c, skill) + skillMods(c, skill).flat;
}

export function saveMods(c: Character, ability: Ability) {
  return sumMods(c, 'save', { ability });
}

export function saveBonus(c: Character, ability: Ability): number {
  return abilityModifier(c.abilities[ability]) + (c.savingThrows.includes(ability) ? proficiencyBonus(c.level) : 0) + (c.itemEffects?.saves ?? 0) + saveMods(c, ability).flat;
}

export function abilityCheck(c: Character, ability: Ability): D20TestInfo {
  const mods = sumMods(c, 'check', { ability, ctx: { proficient: false } });
  return { modifier: abilityModifier(c.abilities[ability]) + mods.flat + exhaustionD20Penalty(c.exhaustion), dice: mods.dice, ...modeFrom(c, 'check') };
}

export function skillCheck(c: Character, skill: Skill): D20TestInfo {
  return { modifier: skillBonus(c, skill) + exhaustionD20Penalty(c.exhaustion), dice: skillMods(c, skill).dice, ...modeFrom(c, 'check') };
}

export function savingThrow(c: Character, ability: Ability): D20TestInfo {
  return { modifier: saveBonus(c, ability) + exhaustionD20Penalty(c.exhaustion), dice: saveMods(c, ability).dice, ...modeFrom(c, 'save', ability) };
}

export function initiativeMods(c: Character) {
  return sumMods(c, 'initiative', { ability: 'dex' });
}

export function initiativeBonus(c: Character): number {
  return abilityModifier(c.abilities.dex) + (c.itemEffects?.initiative ?? 0) + initiativeMods(c).flat;
}

/** Passive Perception: 10 + Perception bonus. Exhaustion lowers it too (it is a D20 Test value). */
/** A passive score (Perception, Insight, Investigation…): 10 + the skill's bonus, less Exhaustion. */
export function passiveScore(c: Character, skill: Skill): number {
  return 10 + skillBonus(c, skill) + exhaustionD20Penalty(c.exhaustion);
}

export function passivePerception(c: Character): number {
  return passiveScore(c, 'perception');
}
