/**
 * Core data model shared by the rules engine, database and UI.
 * Pure TypeScript: no React Native imports here, so the engine can be unit tested in Node.
 */

export const ABILITIES = ['str', 'dex', 'con', 'int', 'wis', 'cha'] as const;
export type Ability = (typeof ABILITIES)[number];
export type AbilityScores = Record<Ability, number>;

export const SKILLS = {
  acrobatics: 'dex',
  animalHandling: 'wis',
  arcana: 'int',
  athletics: 'str',
  deception: 'cha',
  history: 'int',
  insight: 'wis',
  intimidation: 'cha',
  investigation: 'int',
  medicine: 'wis',
  nature: 'int',
  perception: 'wis',
  performance: 'cha',
  persuasion: 'cha',
  religion: 'int',
  sleightOfHand: 'dex',
  stealth: 'dex',
  survival: 'wis',
} as const satisfies Record<string, Ability>;
export type Skill = keyof typeof SKILLS;
export const SKILL_LIST = Object.keys(SKILLS) as Skill[];

/** 0 = not proficient, 1 = proficient, 2 = Expertise. */
export type ProficiencyLevel = 0 | 1 | 2;

/** The 2024 conditions (Exhaustion is tracked separately as a level). */
export const CONDITIONS = [
  'blinded',
  'charmed',
  'deafened',
  'frightened',
  'grappled',
  'incapacitated',
  'invisible',
  'paralyzed',
  'petrified',
  'poisoned',
  'prone',
  'restrained',
  'stunned',
  'unconscious',
] as const;
export type Condition = (typeof CONDITIONS)[number];

export type HitDie = 6 | 8 | 10 | 12;

/** How a class gets spell slots. 'pact' = Warlock Pact Magic. */
export type CasterType = 'none' | 'full' | 'half' | 'third' | 'pact';

export type Recharge = 'short' | 'long';

export interface Feature {
  id: string;
  name: string;
  /** Where it comes from, e.g. "Ranger 1" or "Ocean Abyss". */
  source: string;
  description: string;
  uses?: { max: number; used: number; recharge: Recharge };
}

export interface Spell {
  id: string;
  name: string;
  /** 0 = cantrip. */
  level: number;
  prepared: boolean;
  /** Always prepared (e.g. from a subclass); doesn't count against the prepared limit. */
  alwaysPrepared?: boolean;
  concentration?: boolean;
  ritual?: boolean;
  notes: string;
}

export interface Item {
  id: string;
  name: string;
  quantity: number;
  /** Weight of one, in pounds. */
  weight: number;
  equipped: boolean;
  requiresAttunement: boolean;
  attuned: boolean;
  notes: string;
}

export const COINS = ['cp', 'sp', 'ep', 'gp', 'pp'] as const;
export type Coin = (typeof COINS)[number];
export type Currency = Record<Coin, number>;

export interface Character {
  id: string;
  name: string;
  species: string;
  className: string;
  subclass?: string;
  background?: string;
  level: number;
  abilities: AbilityScores;
  /** Overrides the class default, e.g. the Ocean Abyss naga Paladin casts with WIS. */
  spellcastingAbility?: Ability;
  /** Overrides the class default caster type (e.g. 'third' for an Eldritch Knight). */
  casterType?: CasterType;
  savingThrows: Ability[];
  skills: Partial<Record<Skill, ProficiencyLevel>>;
  armorClass: number;
  /** Base walking speed in feet, before Exhaustion. */
  speed: number;
  hp: { max: number; current: number; temp: number };
  hitDice: { die: HitDie; spent: number };
  deathSaves: { successes: number; failures: number };
  /** 0–6. Level 6 is death (2024 rules). */
  exhaustion: number;
  conditions: Condition[];
  heroicInspiration: boolean;
  /** Spent spell slots per spell level: index 0 = 1st level. */
  slotsUsed: number[];
  pactSlotsUsed: number;
  spells: Spell[];
  features: Feature[];
  inventory: Item[];
  currency: Currency;
  /** Ocean Abyss Supplies: 1 = a day of food, water and fuel. */
  supplies: number;
  campaignId?: string;
  notes: string;
  createdAt: number;
  updatedAt: number;
}

export interface DoomClock {
  label: string;
  segments: number;
  filled: number;
}

export interface Campaign {
  id: string;
  name: string;
  /** Ids of enabled rule modules, see modules.ts. The core module is always on. */
  modules: string[];
  doomClocks: DoomClock[];
  createdAt: number;
  updatedAt: number;
}
