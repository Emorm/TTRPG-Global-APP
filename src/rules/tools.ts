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
  /** What it can make (from the tool's Craft list). */
  crafts?: string[];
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
      const crafts = def ? /Craft: ([^.]+)/.exec(def.text)?.[1].split(',').map((x) => x.trim()).filter(Boolean) : undefined;
      return crafts?.length ? { name, ability, crafts } : { name, ability };
    });
}

/**
 * Crafting a mundane item (2024): raw materials cost half its price, and the work takes a day
 * (8 hours) per 10 GP of its price, rounded up. Several trained crafters split the days.
 */
export function craftCost(priceGp: number, crafters = 1): { gp: number; days: number } {
  return { gp: Math.round((priceGp / 2) * 100) / 100, days: Math.max(1, Math.ceil(priceGp / 10 / Math.max(1, crafters))) };
}

/** The catalogue item a Craft list name means ("Arrows" → "Arrows (20)"). */
export function craftItem(name: string, items: ItemDef[]): ItemDef | undefined {
  const n = norm(name);
  // Catalogue names put the kind first ("Lantern, Bullseye"); Craft lists say "Bullseye Lantern".
  const flip = (s: string) => s.replace(/^([^,(]+),\s*([^(]+?)(\s*\(.*)?$/, '$2 $1$3');
  return (
    items.find((d) => norm(d.name) === n) ??
    items.find((d) => norm(flip(d.name)) === n) ??
    items.find((d) => norm(d.name).startsWith(`${n} (`))
  );
}

/** A tool check (2024): an ability check that adds your Proficiency Bonus for a tool you are trained with. */
export function toolCheck(c: Character, ability: Ability): D20TestInfo {
  const base = abilityCheck(c, ability);
  return { ...base, modifier: base.modifier + proficiencyBonus(c.level) };
}
