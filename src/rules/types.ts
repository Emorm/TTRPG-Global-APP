/**
 * Core data model shared by the rules engine, database and UI.
 * Pure TypeScript: no React Native imports here, so the engine can be unit tested in Node.
 */

export const ABILITIES = ['str', 'dex', 'con', 'int', 'wis', 'cha'] as const;
export type Ability = (typeof ABILITIES)[number];
export type AbilityScores = Record<Ability, number>;

export type HitDie = 6 | 8 | 10 | 12;

export interface Character {
  id: string;
  name: string;
  species: string;
  className: string;
  subclass?: string;
  level: number;
  abilities: AbilityScores;
  /** Overrides the class default, e.g. the Ocean Abyss naga Paladin casts with WIS. */
  spellcastingAbility?: Ability;
  hp: { max: number; current: number; temp: number };
  hitDice: { die: HitDie; spent: number };
  /** 0–6. Level 6 is death (2024 rules). */
  exhaustion: number;
  /** Ocean Abyss Supplies: 1 = a day of food, water and fuel. */
  supplies: number;
  conditions: string[];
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
