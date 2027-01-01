/**
 * Mages of Strixhaven (UA 2014) features the Bard, Sorcerer, Warlock and Wizard share, where the content
 * can't say it by itself:
 * - Ancient Companion (Lorehold): the bound spirit's stat block (Healer, Sage or Warrior), worked out
 *   from the class level, PB and your spell attack bonus.
 * - Word of Power (Silverquill): Selfless Invocation's Psychic damage to you.
 * Witherbloom Adept is a spell bonus in the content (Proficiency Bonus on Necrotic damage and healing).
 * Pure functions, no React.
 */
import { pbOf, spellAttackBonus } from './abilities';
import type { BeastDef } from '../content/types';
import type { Character, Companion, Feature } from './types';

export const LOREHOLD_SPIRITS = ['lorehold-healer', 'lorehold-sage', 'lorehold-warrior'] as const;
export type LoreholdSpirit = (typeof LOREHOLD_SPIRITS)[number];

export const isLoreholdSpirit = (s: Companion['spirit']): s is LoreholdSpirit => !!s && (LOREHOLD_SPIRITS as readonly string[]).includes(s);

/** Levels in the class that has a Mage of Lorehold subclass (0 without one). */
export function loreholdLevel(c: Pick<Character, 'build' | 'level'>): number {
  const cls = c.build?.classes?.find((x) => /^mage-of-lorehold/.test(x.subclassId ?? ''));
  return cls ? cls.level : 0;
}

/** The spirits this character can bind (Ancient Companion): all three with a Lorehold subclass. */
export function loreholdSpirits(c: Pick<Character, 'build' | 'level' | 'features'>): LoreholdSpirit[] {
  return loreholdLevel(c) > 0 && c.features.some((f) => /^ancient companion$/i.test(f.name)) ? [...LOREHOLD_SPIRITS] : [];
}

/**
 * The statue spirit: a Medium Construct, AC 14 (16 for the Warrior), HP 5 + 5 × class level, Speed 30 ft.
 * Spirit Strike: your spell attack bonus, 1d8 + 2 + PB Force. Each spirit adds its own power.
 */
export function loreholdSpirit(c: Character, kind: LoreholdSpirit): BeastDef {
  const lvl = Math.max(1, loreholdLevel(c) || c.level);
  const pb = pbOf(c);
  const atk = spellAttackBonus(c) ?? pb;
  const name = kind === 'lorehold-healer' ? 'Healer Spirit' : kind === 'lorehold-sage' ? 'Sage Spirit' : 'Warrior Spirit';
  const power =
    kind === 'lorehold-healer'
      ? { name: 'Healing Presence', text: `Action: a creature within 15 ft. gains 1d8 + ${pb} Temporary Hit Points.` }
      : kind === 'lorehold-sage'
        ? { name: 'Sage Counsel', text: 'You and your allies within 15 ft. of it have +2 on INT and WIS checks.' }
        : { name: 'Warrior Guard', text: 'Reaction: a creature within 5 ft. of it adds a d4 to a STR or DEX save.' };
  return {
    id: kind,
    name,
    source: 'ua2014',
    size: 'medium',
    type: 'Construct',
    cr: 0,
    ac: kind === 'lorehold-warrior' ? 16 : 14,
    hp: 5 + 5 * lvl,
    hitDice: `${lvl}d8`,
    speed: { walk: 30 },
    abilities: { str: 14, dex: 10, con: 14, int: 10, wis: 10, cha: 10 },
    senses: 'Passive Perception 10',
    languages: 'Understands the languages you speak',
    traits: [
      { name: 'Immunities', text: 'Poison damage; Charmed, Exhaustion, Poisoned.' },
      { name: 'Stubborn Stone', text: 'When damage drops it to 0 HP (not a Critical Hit), it makes a CON save (DC 5 + the damage) and drops to 1 HP instead on a success.' },
      { name: 'Bound', text: 'Acts right after you and takes the Dodge action unless you command it with a Bonus Action (any action while you are Incapacitated). Touch it and spend a spell slot as an action to restore 10 HP per slot level.' },
      power,
    ],
    actions: [{ name: 'Spirit Strike', text: 'Melee spell attack, reach 5 ft.', toHit: atk, damage: `1d8 + ${2 + pb} Force` }],
  };
}

/** Word of Power (Silverquill): the feature, by name ("Silverquill Feature: Word of Power" too). */
export const isWordOfPower = (f: Pick<Feature, 'name'>): boolean => /(?:^|: )word of power$/i.test(f.name);
