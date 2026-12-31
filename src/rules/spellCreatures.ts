/**
 * Creature spells that are neither a Tasha's-style template (summons.ts) nor a calling from a list
 * (callings.ts): Find Steed, Find Familiar, the 2014 Giant Insect and Phantom Steed, the playtest demon
 * conjurings and Create Homunculus. What each one calls, so the printed sheet can carry its stat blocks.
 */
import type { BeastDef } from '../content/types';

export interface SpellCreatures {
  /** Library stat blocks by id. */
  ids?: string[];
  /** Stat blocks the library lacks, written here. */
  beasts?: BeastDef[];
  /** 2024 Find Steed: the Otherworldly Steed in each of its three kinds. */
  steed?: true;
  /** Find Familiar: a line for each form (CR 0 Beasts), not a full block each. */
  familiar?: true;
  /** A short note printed after the blocks (what the spell changes in them). */
  note?: string;
  /** A table written out as text, for creatures the spell builds from a table. */
  text?: string;
}

const HOMUNCULUS: BeastDef = {
  id: 'homunculus',
  name: 'Homunculus',
  source: 'srd',
  size: 'tiny',
  type: 'Construct',
  cr: 0,
  ac: 13,
  hp: 5,
  hitDice: '2d4',
  speed: { walk: 20, fly: 40 },
  abilities: { str: 4, dex: 15, con: 11, int: 10, wis: 10, cha: 7 },
  senses: 'Darkvision 60 ft., Passive Perception 10',
  languages: 'Understands the languages its maker speaks',
  traits: [{ name: 'Telepathic Bond', text: 'While on the same plane as its maker, it can share what it sees and hears with them, at any distance.' }],
  actions: [{ name: 'Bite', text: 'Melee, reach 5 ft. The target makes a DC 10 CON save or is Poisoned for 1 minute; failing by 5 or more also leaves it Unconscious while Poisoned this way.', toHit: 4, damage: '1 Piercing' }],
};

const ANIMATED_OBJECTS_2014 = [
  'Animated objects (Construct; Blindsight 30 ft., blind beyond; Speed 30 ft.; INT 3 WIS 3 CHA 1; Slam):',
  'Tiny: HP 20, AC 18, STR 4 DEX 18, Slam +8, 1d4 + 4.',
  'Small: HP 25, AC 16, STR 6 DEX 14, Slam +6, 1d8 + 2.',
  'Medium: HP 40, AC 13, STR 10 DEX 12, Slam +5, 2d6 + 1.',
  'Large: HP 50, AC 10, STR 14 DEX 10, Slam +6, 2d10 + 2.',
  'Huge: HP 80, AC 10, STR 18 DEX 6, Slam +8, 2d12 + 4.',
  'Ten Tiny objects; a Small one counts as one, a Medium as two, a Large as four, a Huge as eight. Each slot level above 5th adds two more. Dropping to 0 HP turns it back into an object; extra damage carries over to that form.',
].join('\n');

export const SPELL_CREATURES: Record<string, SpellCreatures> = {
  'find-steed': { steed: true },
  'find-steed-2014': {
    ids: ['warhorse', 'pony', 'camel', 'elk', 'mastiff'],
    note: 'The steed is a Celestial, Fey or Fiend (your choice) with an INT of at least 6 and understands one language of yours. It shares your self-targeted spells while you ride it.',
  },
  'phantom-steed': { ids: ['riding-horse'], note: 'The phantom horse has a Speed of 100 ft. and can travel 10 miles an hour (13 miles fast).' },
  'giant-insect-2014': {
    ids: ['giant-centipede', 'giant-spider', 'giant-wasp', 'giant-scorpion'],
    note: 'Up to ten centipedes, three spiders, five wasps or one scorpion, grown from ordinary insects.',
  },
  'conjure-lesser-demon-ua2014': { ids: ['manes', 'dretch'] },
  'conjure-barlgura-ua2014': { ids: ['barlgura'] },
  'conjure-shadow-demon-ua2014': { ids: ['shadow-demon'] },
  'conjure-vrock-ua2014': { ids: ['vrock'] },
  'conjure-hezrou-ua2014': { ids: ['hezrou'] },
  'find-familiar': { familiar: true },
  'find-familiar-2014': { familiar: true },
  'flock-of-familiars': { familiar: true },
  'create-homunculus': { beasts: [HOMUNCULUS] },
  'animate-objects-2014': { text: ANIMATED_OBJECTS_2014 },
};

/** Forms a Warlock's Pact of the Chain adds to Find Familiar. */
export const CHAIN_FAMILIARS = ['imp', 'pseudodragon', 'quasit', 'skeleton', 'slaad-tadpole', 'sphinx-of-wonder', 'sprite', 'venomous-snake'];

export function spellCreatures(spellId: string | undefined): SpellCreatures | undefined {
  return spellId ? SPELL_CREATURES[spellId] : undefined;
}
