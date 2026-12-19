import { abilityModifier } from './abilities';
import type { Campaign, Character, HitDie } from './types';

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

export function newCharacter(init: Partial<Character> & { name: string }): Character {
  const now = Date.now();
  const className = init.className ?? 'fighter';
  const level = init.level ?? 1;
  const abilities = init.abilities ?? { str: 15, dex: 14, con: 13, int: 12, wis: 10, cha: 8 };
  const die = init.hitDice?.die ?? hitDieFor(className);
  const max = init.hp?.max ?? fixedMaxHp(die, level, abilities.con);
  return {
    id: newId(),
    species: 'human',
    level,
    abilities,
    hp: { max, current: max, temp: 0 },
    hitDice: { die, spent: 0 },
    exhaustion: 0,
    supplies: 0,
    conditions: [],
    notes: '',
    createdAt: now,
    updatedAt: now,
    ...init,
    className,
  };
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
