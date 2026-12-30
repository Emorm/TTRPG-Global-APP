import type { ItemDef } from '../content/types';
import { proficiencyBonus } from './abilities';
import { abilityCheck, type D20TestInfo } from './proficiency';
import type { Ability, Character } from './types';

const ABILITY_WORDS: Record<string, Ability> = { strength: 'str', dexterity: 'dex', constitution: 'con', intelligence: 'int', wisdom: 'wis', charisma: 'cha' };

const norm = (s: string) => s.toLowerCase().replace(/[’']/g, "'").trim();

/** Kinds named without the exact tool ("Musical Instrument (any)", "Gaming Set"). */
const GENERIC: { re: RegExp; ability: Ability }[] = [
  { re: /instrument/i, ability: 'cha' },
  { re: /gaming set|dice|cards|chess/i, ability: 'wis' },
];

export interface ToolEntry {
  /** As written in the character's tool training. */
  name: string;
  /** The ability its checks use, when known. */
  ability?: Ability;
}

/** The tools the character is trained with ("Thieves' Tools, Lute"), each with the ability its checks use. */
export function toolEntries(c: Pick<Character, 'training'>, tools: ItemDef[]): ToolEntry[] {
  return c.training.tools
    .split(/[,;\n]/)
    .map((s) => s.trim())
    .filter(Boolean)
    .map((name) => {
      const n = norm(name);
      const def = tools.find((d) => n.includes(norm(d.name))) ?? tools.find((d) => norm(d.name).includes(n));
      const word = def ? /Ability: (\w+)/.exec(def.text)?.[1]?.toLowerCase() : undefined;
      const ability = (word && ABILITY_WORDS[word]) || GENERIC.find((g) => g.re.test(name))?.ability;
      return { name, ability };
    });
}

/** A tool check (2024): an ability check that adds your Proficiency Bonus for a tool you are trained with. */
export function toolCheck(c: Character, ability: Ability): D20TestInfo {
  const base = abilityCheck(c, ability);
  return { ...base, modifier: base.modifier + proficiencyBonus(c.level) };
}
