import { abilityModifier } from './abilities';
import { concentrationLost } from './casting';
import { classSaves } from './proficiency';
import type { Attack, Campaign, Character, Condition, Defenses, Feature, HitDie, Item, Profile, Spell, Training, TurnNotes } from './types';

/** Hit Die per SRD class. Unknown or homebrew classes default to d8. */
export const CLASS_HIT_DIE: Record<string, HitDie> = {
  barbarian: 12,
  fighter: 10,
  paladin: 10,
  ranger: 10,
  bard: 8,
  cleric: 8,
  druid: 8,
  monk: 8,
  rogue: 8,
  warlock: 8,
  sorcerer: 6,
  wizard: 6,
};

export function hitDieFor(className: string): HitDie {
  return CLASS_HIT_DIE[className.trim().toLowerCase()] ?? 8;
}

/** Fixed-value HP (2024): max die at level 1, then the die's average rounded up, + CON each level. */
export function fixedMaxHp(die: HitDie, level: number, con: number): number {
  const mod = abilityModifier(con);
  const perLevel = die / 2 + 1;
  return Math.max(1, die + mod + (level - 1) * (perLevel + mod));
}

export function newId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

const DEFAULTS = {
  species: 'human',
  className: 'fighter',
  level: 1,
  abilities: { str: 15, dex: 14, con: 13, int: 12, wis: 10, cha: 8 },
  skills: {},
  armorClass: 10,
  speed: 30,
  deathSaves: { successes: 0, failures: 0 },
  exhaustion: 0,
  conditions: [] as Condition[],
  heroicInspiration: false,
  slotsUsed: [] as number[],
  pactSlotsUsed: 0,
  spells: [] as Spell[],
  attacks: [] as Attack[],
  features: [] as Feature[],
  training: { armor: [], weapons: [], otherWeapons: '', tools: '', languages: '' } as Training,
  senses: '',
  defenses: { resistances: [], immunities: [], vulnerabilities: [], conditionImmunities: [] } as Defenses,
  turnNotes: { action: '', bonus: '', reaction: '', move: '' } as TurnNotes,
  profile: {} as Profile,
  inventory: [] as Item[],
  currency: { cp: 0, sp: 0, ep: 0, gp: 0, pp: 0 },
  supplies: 0,
  notes: '',
};

export function newCharacter(init: Partial<Character> & { name: string }): Character {
  const now = Date.now();
  const className = init.className ?? DEFAULTS.className;
  const level = init.level ?? DEFAULTS.level;
  const abilities = init.abilities ?? DEFAULTS.abilities;
  const die = init.hitDice?.die ?? hitDieFor(className);
  const max = init.hp?.max ?? fixedMaxHp(die, level, abilities.con);
  return {
    ...DEFAULTS,
    id: newId(),
    level,
    abilities,
    savingThrows: classSaves(className),
    armorClass: 10 + abilityModifier(abilities.dex),
    hp: { max, current: max, temp: 0 },
    hitDice: { die, spent: 0 },
    createdAt: now,
    updatedAt: now,
    ...init,
    className,
  };
}

/**
 * Fill in fields added after a character was saved, so old saves keep working.
 * Call on everything read from storage.
 */
export function normalizeCharacter(raw: Partial<Character> & Pick<Character, 'id' | 'name'>): Character {
  const className = raw.className ?? DEFAULTS.className;
  const abilities = { ...DEFAULTS.abilities, ...raw.abilities };
  return {
    ...DEFAULTS,
    savingThrows: classSaves(className),
    armorClass: 10 + abilityModifier(abilities.dex),
    hp: { max: 1, current: 1, temp: 0 },
    hitDice: { die: hitDieFor(className), spent: 0 },
    createdAt: 0,
    updatedAt: 0,
    ...raw,
    className,
    abilities,
    currency: { ...DEFAULTS.currency, ...raw.currency },
    deathSaves: { ...DEFAULTS.deathSaves, ...raw.deathSaves },
    training: { ...DEFAULTS.training, ...raw.training },
    turnNotes: { ...DEFAULTS.turnNotes, ...raw.turnNotes },
    defenses: { ...DEFAULTS.defenses, ...raw.defenses },
    profile: { ...raw.profile },
  } as Character;
}

export function newCampaign(name: string, modules: string[] = []): Campaign {
  const now = Date.now();
  return {
    id: newId(),
    name,
    modules,
    doomClocks: [],
    createdAt: now,
    updatedAt: now,
  };
}

/** Adding an Incapacitating condition (Paralyzed, Stunned, Unconscious…) also ends Concentration. */
export function toggleCondition(c: Character, condition: Condition): Character {
  const has = c.conditions.includes(condition);
  const next: Character = { ...c, conditions: has ? c.conditions.filter((x) => x !== condition) : [...c.conditions, condition], updatedAt: Date.now() };
  return next.concentration && concentrationLost(next) ? { ...next, concentration: undefined } : next;
}
