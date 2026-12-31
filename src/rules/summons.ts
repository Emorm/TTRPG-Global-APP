/**
 * Creatures from summoning spells (Summon Beast, Fey, Undead, Construct, Elemental, Aberration,
 * Celestial, Fiend, Dragon). Each spell has a few forms; the stat block grows with the slot level:
 * AC and Hit Points rise, attacks add the slot level to damage, and the creature makes one attack per
 * two slot levels. Attacks use the caster's spell attack bonus; saves use the caster's spell save DC.
 *
 * Numbers follow the spells' rules; descriptions are our own short summaries.
 */
import type { BeastDef, CreatureSize, StatBlockEntry } from '../content/types';
import { pbOf, spellAttackBonus, spellSaveDC } from './abilities';
import type { Character } from './types';

interface SummonAttack {
  name: string;
  /** 'Melee, reach 5 ft.' or 'Ranged, 150 ft.' */
  reach: string;
  dice: string;
  /** Flat damage before the slot level is added. */
  flat: number;
  type: string;
  /** Extra effect on a hit. */
  extra?: string;
  /** Animate Objects: add the caster's spellcasting modifier too. */
  addMod?: boolean;
  /** Animate Objects: one more of this die per slot level above the base. */
  diePerLevel?: string;
}

interface SummonForm {
  id: string;
  name: string;
  /** Hit Points at the spell's base level. */
  hp: number;
  /** Extra AC on top of the spell's (Defender, Clay…). */
  ac?: number;
  speed: BeastDef['speed'];
  traits?: StatBlockEntry[];
  attacks: SummonAttack[];
  bonusActions?: StatBlockEntry[];
  reactions?: StatBlockEntry[];
}

export interface SummonDef {
  id: string;
  /** Spell ids that summon it (2024 and 2014 versions). */
  spells: string[];
  name: string;
  /** The spell's own level. */
  baseLevel: number;
  size: CreatureSize;
  type: string;
  /** AC = this + slot level. */
  acBase: number;
  /** Extra Hit Points per slot level above the base. */
  hpPerLevel: number;
  abilities: BeastDef['abilities'];
  senses: string;
  languages: string;
  traits?: StatBlockEntry[];
  forms: SummonForm[];
  /**
   * 'animate' (Animate Objects): fixed AC and Hit Points by size, one Slam whose dice grow with the
   * slot, damage not raised by the slot level, no Multiattack.
   */
  scaling?: 'animate';
  /** AC is `acBase` whatever the slot (Homunculus Servant). */
  fixedAc?: boolean;
  /** One attack, no Multiattack (Homunculus Servant). */
  single?: boolean;
  immunities?: string;
}

const melee = '1 Melee attack, reach 5 ft.';

export const SUMMONS: SummonDef[] = [
  {
    id: 'beast',
    spells: ['summon-beast', 'summon-beast-2014'],
    name: 'Bestial Spirit',
    baseLevel: 2,
    size: 'small',
    type: 'Beast',
    acBase: 11,
    hpPerLevel: 5,
    abilities: { str: 18, dex: 11, con: 16, int: 4, wis: 14, cha: 5 },
    senses: 'Darkvision 60 ft., Passive Perception 12',
    languages: 'Understands the languages you know',
    forms: [
      { id: 'air', name: 'Air', hp: 20, speed: { walk: 30, fly: 60 }, traits: [{ name: 'Flyby', text: 'Leaving an enemy’s reach does not provoke Opportunity Attacks.' }], attacks: [{ name: 'Rend', reach: melee, dice: '1d8', flat: 4, type: 'Piercing' }] },
      { id: 'land', name: 'Land', hp: 30, speed: { walk: 30, climb: 30 }, traits: [{ name: 'Pack Tactics', text: 'Advantage on attacks against a creature with an ally of the spirit within 5 ft. of it.' }], attacks: [{ name: 'Rend', reach: melee, dice: '1d8', flat: 4, type: 'Piercing' }] },
      { id: 'water', name: 'Water', hp: 30, speed: { walk: 30, swim: 30 }, traits: [{ name: 'Amphibious', text: 'Breathes air and water.' }, { name: 'Pack Tactics', text: 'Advantage on attacks against a creature with an ally of the spirit within 5 ft. of it.' }], attacks: [{ name: 'Rend', reach: melee, dice: '1d8', flat: 4, type: 'Piercing' }] },
    ],
  },
  {
    id: 'fey',
    spells: ['summon-fey', 'summon-fey-2014'],
    name: 'Fey Spirit',
    baseLevel: 3,
    size: 'small',
    type: 'Fey',
    acBase: 12,
    hpPerLevel: 10,
    abilities: { str: 13, dex: 16, con: 14, int: 14, wis: 11, cha: 16 },
    senses: 'Darkvision 60 ft., Passive Perception 10',
    languages: 'Sylvan; understands the languages you know',
    forms: ['Fuming', 'Mirthful', 'Tricksy'].map((mood) => ({
      id: mood.toLowerCase(),
      name: mood,
      hp: 30,
      speed: { walk: 30, fly: 30 },
      attacks: [{ name: 'Fey Blade', reach: melee, dice: '2d6', flat: 3, type: 'Force' }],
      bonusActions: [
        {
          name: 'Fey Step',
          text:
            mood === 'Fuming'
              ? 'Teleports up to 30 ft.; its next attack this turn has Advantage.'
              : mood === 'Mirthful'
                ? 'Teleports up to 30 ft.; a creature it can see within 10 ft. makes a WIS save or is Charmed by you and the spirit for 1 minute.'
                : 'Teleports up to 30 ft.; it fills a 5-foot cube within 5 ft. of where it left with magical Darkness until the end of its next turn.',
        },
      ],
    })),
  },
  {
    id: 'undead',
    spells: ['summon-undead', 'summon-undead-2014'],
    name: 'Undead Spirit',
    baseLevel: 3,
    size: 'medium',
    type: 'Undead',
    acBase: 11,
    hpPerLevel: 10,
    abilities: { str: 12, dex: 16, con: 15, int: 4, wis: 10, cha: 9 },
    senses: 'Darkvision 60 ft., Passive Perception 10',
    languages: 'Understands the languages you know',
    traits: [{ name: 'Undead Nature', text: 'Immune to Poison damage and to Exhaustion, Frightened, Paralyzed and Poisoned.' }],
    forms: [
      { id: 'ghostly', name: 'Ghostly', hp: 30, speed: { walk: 30, fly: 40, hover: true }, traits: [{ name: 'Incorporeal Passage', text: 'Moves through creatures and objects as Difficult Terrain; ending its turn inside one deals 1d10 Force damage to it.' }], attacks: [{ name: 'Deathly Touch', reach: melee, dice: '1d8', flat: 3, type: 'Necrotic', extra: 'The target makes a WIS save or is Frightened until the end of its next turn.' }] },
      { id: 'putrid', name: 'Putrid', hp: 30, speed: { walk: 30 }, traits: [{ name: 'Festering Aura', text: 'Creatures other than you that start their turn within 5 ft. make a CON save or are Poisoned until the start of their next turn.' }], attacks: [{ name: 'Rotting Claw', reach: melee, dice: '1d6', flat: 3, type: 'Slashing', extra: 'A Poisoned target makes a CON save or is Paralyzed until the end of its next turn.' }] },
      { id: 'skeletal', name: 'Skeletal', hp: 20, speed: { walk: 30 }, attacks: [{ name: 'Grave Bolt', reach: '1 Ranged attack, 150 ft.', dice: '2d4', flat: 3, type: 'Necrotic' }] },
    ],
  },
  {
    id: 'construct',
    spells: ['summon-construct', 'summon-construct-2014'],
    name: 'Construct Spirit',
    baseLevel: 4,
    size: 'medium',
    type: 'Construct',
    acBase: 13,
    hpPerLevel: 15,
    abilities: { str: 18, dex: 10, con: 18, int: 14, wis: 11, cha: 5 },
    senses: 'Darkvision 60 ft., Passive Perception 10',
    languages: 'Understands the languages you know',
    traits: [{ name: 'Construct Nature', text: 'Resistance to Poison damage; immune to Charmed, Exhaustion, Frightened, Incapacitated, Paralyzed, Petrified and Poisoned.' }],
    forms: [
      { id: 'clay', name: 'Clay', hp: 40, speed: { walk: 30 }, attacks: [{ name: 'Slam', reach: melee, dice: '1d8', flat: 4, type: 'Bludgeoning' }], reactions: [{ name: 'Berserk Lashing', text: 'When it takes damage, it makes a Slam attack against a random creature within 5 ft.' }] },
      { id: 'metal', name: 'Metal', hp: 40, speed: { walk: 30 }, attacks: [{ name: 'Slam', reach: melee, dice: '1d8', flat: 4, type: 'Bludgeoning' }], traits: [{ name: 'Heated Body', text: 'A creature that hits it with a melee attack within 5 ft. takes 1d10 Fire damage.' }] },
      { id: 'stone', name: 'Stone', hp: 40, speed: { walk: 30 }, attacks: [{ name: 'Slam', reach: melee, dice: '1d8', flat: 4, type: 'Bludgeoning' }], traits: [{ name: 'Stony Lethargy', text: 'A creature that starts its turn within 10 ft. makes a WIS save or its Speed drops by 10 ft. until the start of its next turn.' }] },
    ],
  },
  {
    id: 'elemental',
    spells: ['summon-elemental', 'summon-elemental-2014'],
    name: 'Elemental Spirit',
    baseLevel: 4,
    size: 'large',
    type: 'Elemental',
    acBase: 11,
    hpPerLevel: 10,
    abilities: { str: 18, dex: 15, con: 17, int: 4, wis: 10, cha: 16 },
    senses: 'Darkvision 60 ft., Passive Perception 10',
    languages: 'Primordial; understands the languages you know',
    traits: [{ name: 'Elemental Nature', text: 'Resistance to Poison damage; immune to Exhaustion, Paralyzed, Petrified, Poisoned and Unconscious.' }],
    forms: [
      { id: 'air', name: 'Air', hp: 50, speed: { walk: 40, fly: 40, hover: true }, attacks: [{ name: 'Slam', reach: melee, dice: '1d10', flat: 4, type: 'Thunder' }] },
      { id: 'earth', name: 'Earth', hp: 50, speed: { walk: 40, burrow: 40 }, attacks: [{ name: 'Slam', reach: melee, dice: '1d10', flat: 4, type: 'Bludgeoning' }] },
      { id: 'fire', name: 'Fire', hp: 50, speed: { walk: 40 }, attacks: [{ name: 'Slam', reach: melee, dice: '1d10', flat: 4, type: 'Fire' }] },
      { id: 'water', name: 'Water', hp: 50, speed: { walk: 40, swim: 40 }, attacks: [{ name: 'Slam', reach: melee, dice: '1d10', flat: 4, type: 'Cold' }] },
    ],
  },
  {
    id: 'aberration',
    spells: ['summon-aberration', 'summon-aberration-2014'],
    name: 'Aberrant Spirit',
    baseLevel: 4,
    size: 'medium',
    type: 'Aberration',
    acBase: 11,
    hpPerLevel: 10,
    abilities: { str: 16, dex: 10, con: 15, int: 16, wis: 10, cha: 6 },
    senses: 'Darkvision 60 ft., Passive Perception 10',
    languages: 'Deep Speech; understands the languages you know',
    forms: [
      { id: 'beholderkin', name: 'Beholderkin', hp: 40, speed: { walk: 30, fly: 30, hover: true }, attacks: [{ name: 'Eye Ray', reach: '1 Ranged attack, 150 ft.', dice: '1d8', flat: 3, type: 'Psychic' }] },
      { id: 'mind-flayer', name: 'Mind Flayer', hp: 40, speed: { walk: 30 }, attacks: [{ name: 'Psychic Slam', reach: melee, dice: '1d8', flat: 3, type: 'Psychic' }], traits: [{ name: 'Whispering Aura', text: 'At the start of each of its turns, other creatures within 5 ft. make a WIS save or take 2d6 Psychic damage.' }] },
      { id: 'slaad', name: 'Slaad', hp: 40, speed: { walk: 30 }, attacks: [{ name: 'Claws', reach: melee, dice: '1d10', flat: 3, type: 'Slashing', extra: 'The target can’t regain Hit Points until the start of the spirit’s next turn.' }], traits: [{ name: 'Regeneration', text: 'Regains 5 Hit Points at the start of its turn if it has at least 1.' }] },
    ],
  },
  {
    id: 'celestial',
    spells: ['summon-celestial', 'summon-celestial-2014'],
    name: 'Celestial Spirit',
    baseLevel: 5,
    size: 'large',
    type: 'Celestial',
    acBase: 11,
    hpPerLevel: 10,
    abilities: { str: 16, dex: 14, con: 16, int: 10, wis: 14, cha: 16 },
    senses: 'Darkvision 60 ft., Passive Perception 12',
    languages: 'Celestial; understands the languages you know',
    traits: [{ name: 'Healing Touch (1/day)', text: 'Action: touch a creature to restore 2d8 + the slot level Hit Points.' }],
    forms: [
      { id: 'avenger', name: 'Avenger', hp: 40, speed: { walk: 30, fly: 40 }, attacks: [{ name: 'Radiant Bow', reach: '1 Ranged attack, 150 ft.', dice: '2d6', flat: 2, type: 'Radiant' }] },
      { id: 'defender', name: 'Defender', hp: 40, ac: 2, speed: { walk: 30, fly: 40 }, attacks: [{ name: 'Radiant Mace', reach: melee, dice: '1d10', flat: 3, type: 'Radiant', extra: 'The spirit can give 1d10 Temporary Hit Points to a creature it sees within 10 ft.' }] },
    ],
  },
  {
    id: 'fiend',
    spells: ['summon-fiend', 'summon-fiend-2014'],
    name: 'Fiendish Spirit',
    baseLevel: 6,
    size: 'large',
    type: 'Fiend',
    acBase: 12,
    hpPerLevel: 15,
    abilities: { str: 13, dex: 16, con: 15, int: 10, wis: 10, cha: 16 },
    senses: 'Darkvision 60 ft., Passive Perception 10',
    languages: 'Abyssal, Infernal, telepathy 60 ft.',
    traits: [{ name: 'Magic Resistance', text: 'Advantage on saving throws against spells.' }],
    forms: [
      { id: 'demon', name: 'Demon', hp: 50, speed: { walk: 40, climb: 40 }, attacks: [{ name: 'Bite', reach: melee, dice: '1d12', flat: 3, type: 'Necrotic' }], traits: [{ name: 'Death Throes', text: 'When it drops to 0 Hit Points or the spell ends, each creature within 10 ft. makes a DEX save, taking 2d10 + the slot level Fire damage on a failure (half on a success).' }] },
      { id: 'devil', name: 'Devil', hp: 40, speed: { walk: 40, fly: 60 }, attacks: [{ name: 'Fiery Strike', reach: '1 Melee (reach 5 ft.) or Ranged (150 ft.) attack', dice: '2d6', flat: 3, type: 'Fire' }], traits: [{ name: 'Devil’s Sight', text: 'Magical Darkness doesn’t stop its Darkvision.' }] },
      { id: 'yugoloth', name: 'Yugoloth', hp: 60, speed: { walk: 40 }, attacks: [{ name: 'Claws', reach: melee, dice: '1d8', flat: 3, type: 'Slashing', extra: 'Right after hitting, it can teleport up to 30 ft. to a space it can see.' }] },
    ],
  },
  {
    id: 'dragon',
    spells: ['summon-dragon', 'summon-dragon-2014', 'summon-draconic-spirit-ua2014'],
    name: 'Draconic Spirit',
    baseLevel: 5,
    size: 'large',
    type: 'Dragon',
    acBase: 14,
    hpPerLevel: 10,
    abilities: { str: 19, dex: 14, con: 17, int: 10, wis: 14, cha: 14 },
    senses: 'Blindsight 30 ft., Darkvision 60 ft., Passive Perception 12',
    languages: 'Draconic; understands the languages you know',
    traits: [{ name: 'Shared Resistances', text: 'You gain Resistance to the damage type of its breath while it is within 10 ft. of you.' }],
    forms: ['Chromatic', 'Gem', 'Metallic'].map((family) => ({
      id: family.toLowerCase(),
      name: family,
      hp: 50,
      speed: { walk: 30, fly: 60, swim: 30 },
      attacks: [{ name: 'Rend', reach: '1 Melee attack, reach 10 ft.', dice: '1d6', flat: 4, type: 'Piercing' }],
      bonusActions: [{ name: 'Breath Weapon', text: 'Instead of one Rend: a 30-foot Cone, DEX save, 2d6 damage of a type of its family (half on a success).' }],
    })),
  },
  {
    // Arcana Unleashed: a Celestial, Fey or Fiend in animal shape (or your Find Familiar familiar, empowered).
    id: 'battle-familiar',
    spells: ['battle-familiar'],
    name: 'Battle Familiar',
    baseLevel: 2,
    size: 'medium',
    type: 'Celestial, Fey or Fiend',
    acBase: 11,
    hpPerLevel: 5,
    abilities: { str: 16, dex: 16, con: 12, int: 8, wis: 13, cha: 10 },
    senses: 'Passive Perception 11',
    languages: 'Understands the languages you know',
    immunities: 'Charmed, Frightened',
    traits: [{ name: 'Talented', text: 'Adds half the spell’s level (round down) to its ability checks and saving throws.' }],
    forms: [
      { id: 'brute', name: 'Brute', hp: 30, ac: 2, speed: { walk: 40 }, attacks: [{ name: 'Rend', reach: melee, dice: '1d8', flat: 3, type: 'Force' }] },
      {
        id: 'flyer',
        name: 'Flyer',
        hp: 20,
        speed: { walk: 40, fly: 30, hover: true, swim: 30 },
        traits: [{ name: 'Flyby', text: 'Flying out of an enemy’s reach does not provoke Opportunity Attacks.' }],
        attacks: [{ name: 'Rend', reach: melee, dice: '1d8', flat: 3, type: 'Force' }],
      },
      {
        id: 'stalker',
        name: 'Stalker',
        hp: 20,
        speed: { walk: 40 },
        traits: [{ name: 'Prowl', text: 'In place of one Rend: move up to half its Speed without provoking Opportunity Attacks, then it may take the Hide action.' }],
        attacks: [{ name: 'Rend', reach: melee, dice: '1d8', flat: 3, type: 'Force' }],
      },
    ],
  },
  {
    id: 'plant',
    spells: ['summon-plant'],
    name: 'Plant Spirit',
    baseLevel: 5,
    size: 'large',
    type: 'Plant',
    acBase: 11,
    hpPerLevel: 10,
    abilities: { str: 17, dex: 13, con: 14, int: 10, wis: 13, cha: 10 },
    senses: 'Passive Perception 11',
    languages: 'Understands the languages you know',
    forms: [
      {
        id: 'fungus',
        name: 'Fungus',
        hp: 50,
        speed: { walk: 40 },
        traits: [{ name: 'Vulnerability', text: 'Slashing damage.' }],
        attacks: [{ name: 'Spore Spray', reach: '1 Melee (reach 5 ft.) or Ranged (30 ft.) attack', dice: '1d4', flat: 0, type: 'Poison', extra: 'The target is Poisoned until the end of its next turn; one already Poisoned takes 3d4 more Poison damage instead.' }],
      },
      {
        id: 'tree',
        name: 'Tree',
        hp: 50,
        ac: 2,
        speed: { walk: 40 },
        traits: [{ name: 'Vulnerability', text: 'Fire damage.' }, { name: 'Siege Monster', text: 'Double damage to objects and structures.' }],
        attacks: [{ name: 'Slam', reach: melee, dice: '1d10', flat: 3, type: 'Bludgeoning' }],
      },
      {
        id: 'vine',
        name: 'Vine',
        hp: 50,
        speed: { walk: 40, climb: 40 },
        traits: [{ name: 'Vulnerability', text: 'Slashing damage.' }],
        attacks: [{ name: 'Slam', reach: melee, dice: '1d10', flat: 3, type: 'Bludgeoning' }],
        bonusActions: [{ name: 'Twist Away', text: 'Takes the Dash or Disengage action.' }],
      },
    ],
  },
  {
    id: 'dinosaur',
    spells: ['summon-dinosaur'],
    name: 'Dinosaur Spirit',
    baseLevel: 6,
    size: 'huge',
    type: 'Beast',
    acBase: 11,
    hpPerLevel: 10,
    abilities: { str: 21, dex: 10, con: 15, int: 4, wis: 12, cha: 9 },
    senses: 'Passive Perception 11',
    languages: 'Understands the languages you know',
    traits: [{ name: 'Tough', text: 'Adds half the spell’s level (round down) to its STR and CON saving throws.' }],
    forms: [
      {
        id: 'ankylosaur',
        name: 'Ankylosaur',
        hp: 60,
        ac: 2,
        speed: { walk: 40 },
        traits: [{ name: 'Siege Monster', text: 'Double damage to objects and structures.' }],
        attacks: [{ name: 'Slam', reach: '1 Melee attack, reach 10 ft.', dice: '1d10', flat: 5, type: 'Bludgeoning' }],
      },
      {
        id: 'triceratops',
        name: 'Triceratops',
        hp: 60,
        speed: { walk: 40 },
        attacks: [
          { name: 'Gore', reach: melee, dice: '1d10', flat: 5, type: 'Piercing', extra: 'After a straight 20-ft. move toward a Huge or smaller target: 1d10 more Piercing and it falls Prone.' },
          { name: 'Slam', reach: '1 Melee attack, reach 10 ft.', dice: '1d10', flat: 5, type: 'Bludgeoning' },
        ],
      },
      {
        id: 'tyrannosaur',
        name: 'Tyrannosaur',
        hp: 60,
        speed: { walk: 40 },
        attacks: [
          { name: 'Bite', reach: '1 Melee attack, reach 10 ft.', dice: '2d10', flat: 5, type: 'Piercing', extra: 'A Large or smaller target is Grappled (escape DC = your spell save DC) and Restrained while grappled.' },
          { name: 'Slam', reach: '1 Melee attack, reach 10 ft.', dice: '1d10', flat: 5, type: 'Bludgeoning' },
        ],
      },
    ],
  },
  {
    id: 'homunculus-servant',
    spells: ['homunculus-servant'],
    name: 'Homunculus Servant',
    baseLevel: 2,
    size: 'tiny',
    type: 'Construct',
    acBase: 13,
    fixedAc: true,
    single: true,
    hpPerLevel: 5,
    abilities: { str: 4, dex: 15, con: 12, int: 10, wis: 10, cha: 7 },
    senses: 'Darkvision 60 ft., Passive Perception 10',
    languages: 'Telepathy 1 mile (with you only)',
    immunities: 'Poison; Exhaustion, Poisoned',
    traits: [
      { name: 'Evasion', text: 'A DEX save for half damage: none on a success, half on a failure (not while Incapacitated).' },
      { name: 'Magic Bond', text: 'Adds the spell’s level to its ability checks and saving throws.' },
    ],
    forms: [
      {
        id: 'homunculus',
        name: 'Homunculus',
        hp: 15,
        speed: { walk: 20, fly: 30 },
        attacks: [{ name: 'Force Strike', reach: '1 Melee (reach 5 ft.) or Ranged (30 ft.) attack', dice: '1d6', flat: 0, type: 'Force' }],
        reactions: [{ name: 'Channel Magic', text: 'When you cast a Touch spell while it is within 120 ft. of you, it delivers the spell with its touch.' }],
      },
    ],
  },
  {
    // Psion playtest (UA 2025).
    id: 'astral-entity',
    spells: ['summon-astral-entity'],
    name: 'Psionic Spirit',
    baseLevel: 3,
    size: 'medium',
    type: 'Aberration',
    acBase: 11,
    hpPerLevel: 10,
    abilities: { str: 16, dex: 12, con: 10, int: 16, wis: 12, cha: 10 },
    senses: 'Darkvision 60 ft., Passive Perception 11',
    languages: 'Deep Speech, telepathy 60 ft.',
    immunities: 'Psychic',
    forms: [
      {
        id: 'crystal',
        name: 'Crystal',
        hp: 40,
        ac: 2,
        speed: { walk: 30 },
        attacks: [{ name: 'Crystal Strike', reach: melee, dice: '1d10', flat: 3, type: 'Piercing' }],
        reactions: [{ name: 'Shard Swarm', text: 'When a melee attack hits it: it takes half that damage (round down), then may teleport up to 30 ft. to a space it can see.' }],
      },
      {
        id: 'ectoplasmic',
        name: 'Ectoplasmic',
        hp: 40,
        speed: { walk: 30 },
        traits: [{ name: 'Incorporeal Passage', text: 'Moves through creatures and objects as Difficult Terrain; ending its turn inside one shunts it out, taking 1d10 Force damage per 5 ft. moved.' }],
        attacks: [{ name: 'Ectoplasmic Splash', reach: '1 Ranged attack, 30 ft.', dice: '1d6', flat: 3, type: 'Psychic', extra: 'Hit or miss: creatures in a 5-ft. Emanation from the target (it included) lose 5 ft. of Speed until the end of their next turn.' }],
      },
      {
        id: 'ghostly',
        name: 'Ghostly',
        hp: 40,
        speed: { walk: 30, fly: 30 },
        traits: [{ name: 'Incorporeal Passage', text: 'Moves through creatures and objects as Difficult Terrain; ending its turn inside one shunts it out, taking 1d10 Force damage per 5 ft. moved.' }],
        attacks: [{ name: 'Ephemeral Ray', reach: '1 Ranged attack, 120 ft.', dice: '1d8', flat: 3, type: 'Psychic' }],
      },
    ],
  },
  {
    id: 'giant-insect',
    spells: ['giant-insect'],
    name: 'Giant Insect',
    baseLevel: 4,
    size: 'large',
    type: 'Beast',
    acBase: 11,
    hpPerLevel: 10,
    abilities: { str: 17, dex: 13, con: 15, int: 4, wis: 14, cha: 3 },
    senses: 'Darkvision 60 ft., Passive Perception 12',
    languages: 'Understands the languages you know',
    traits: [{ name: 'Spider Climb', text: 'Climbs difficult surfaces, ceilings included, without an ability check.' }],
    forms: [
      {
        id: 'centipede',
        name: 'Centipede',
        hp: 30,
        speed: { walk: 40, climb: 40 },
        attacks: [{ name: 'Poison Jab', reach: '1 Melee attack, reach 10 ft.', dice: '1d6', flat: 3, type: 'Piercing', extra: 'Plus 1d4 Poison damage.' }],
        bonusActions: [{ name: 'Venomous Spew', text: 'One creature it can see within 10 ft. makes a CON save against your spell save DC or is Poisoned until the start of the insect’s next turn.' }],
      },
      {
        id: 'spider',
        name: 'Spider',
        hp: 30,
        speed: { walk: 40, climb: 40 },
        attacks: [
          { name: 'Poison Jab', reach: '1 Melee attack, reach 10 ft.', dice: '1d6', flat: 3, type: 'Piercing', extra: 'Plus 1d4 Poison damage.' },
          { name: 'Web Bolt', reach: '1 Ranged attack, 60 ft.', dice: '1d10', flat: 3, type: 'Bludgeoning', extra: 'The target’s Speed is 0 until the start of the insect’s next turn.' },
        ],
      },
      { id: 'wasp', name: 'Wasp', hp: 30, speed: { walk: 40, climb: 40, fly: 40 }, attacks: [{ name: 'Poison Jab', reach: '1 Melee attack, reach 10 ft.', dice: '1d6', flat: 3, type: 'Piercing', extra: 'Plus 1d4 Poison damage.' }] },
    ],
  },
  {
    id: 'animated-object',
    spells: ['animate-objects'],
    name: 'Animated Object',
    baseLevel: 5,
    size: 'huge',
    type: 'Construct',
    acBase: 15,
    hpPerLevel: 0,
    scaling: 'animate',
    abilities: { str: 16, dex: 10, con: 10, int: 3, wis: 3, cha: 1 },
    senses: 'Blindsight 30 ft., Passive Perception 6',
    languages: 'Understands the languages you know',
    immunities: 'Poison, Psychic; Charmed, Exhaustion, Frightened, Paralyzed, Poisoned',
    traits: [
      { name: 'Objects', text: 'You animate objects whose sizes add up to your spellcasting modifier: Medium or smaller counts 1, Large 2, Huge 3. Command them all with one Bonus Action within 500 ft. At 0 HP it is an object again, and leftover damage goes to the object.' },
    ],
    forms: [
      { id: 'medium', name: 'Medium or smaller', hp: 10, speed: { walk: 30 }, attacks: [{ name: 'Slam', reach: melee, dice: '1d4', flat: 3, type: 'Force', diePerLevel: '1d4' }] },
      { id: 'large', name: 'Large', hp: 20, speed: { walk: 30 }, attacks: [{ name: 'Slam', reach: melee, dice: '2d6', flat: 3, type: 'Force', addMod: true, diePerLevel: '1d6' }] },
      { id: 'huge', name: 'Huge', hp: 40, speed: { walk: 30 }, attacks: [{ name: 'Slam', reach: melee, dice: '2d12', flat: 3, type: 'Force', addMod: true, diePerLevel: '1d12' }] },
    ],
  },
  {
    // Tasha's Summon Shadowspawn.
    id: 'shadowspawn',
    spells: ['summon-shadowspawn'],
    name: 'Shadow Spirit',
    baseLevel: 3,
    size: 'medium',
    type: 'Monstrosity',
    acBase: 11,
    hpPerLevel: 15,
    abilities: { str: 13, dex: 16, con: 15, int: 4, wis: 10, cha: 16 },
    senses: 'Darkvision 120 ft., Passive Perception 10',
    languages: 'Understands the languages you know',
    traits: [
      { name: 'Shadow Nature', text: 'Resistance to Necrotic damage; immune to Frightened.' },
      { name: 'Dreadful Scream (1/Day)', text: 'Action: each creature within 30 ft. of it makes a WIS save or is Frightened of it for 1 minute, repeating the save at the end of each of its turns.' },
    ],
    forms: [
      { id: 'fury', name: 'Fury', hp: 35, speed: { walk: 40 }, traits: [{ name: 'Terror Frenzy', text: 'Advantage on attack rolls against Frightened creatures.' }], attacks: [{ name: 'Chilling Rend', reach: melee, dice: '1d12', flat: 3, type: 'Cold' }] },
      { id: 'despair', name: 'Despair', hp: 35, speed: { walk: 40 }, traits: [{ name: 'Weight of Sorrow', text: 'A creature other than you that starts its turn within 5 ft. of it has its Speed lowered by 20 ft. until the start of its next turn.' }], attacks: [{ name: 'Chilling Rend', reach: melee, dice: '1d12', flat: 3, type: 'Cold' }] },
      { id: 'fear', name: 'Fear', hp: 35, speed: { walk: 40 }, bonusActions: [{ name: 'Shadow Stealth', text: 'While in Dim Light or Darkness, it takes the Hide action.' }], attacks: [{ name: 'Chilling Rend', reach: melee, dice: '1d12', flat: 3, type: 'Cold' }] },
    ],
  },
  {
    // The Book of Many Things' Spirit of Death (checked against dnd5e.wikidot.com/spell:spirit-of-death).
    id: 'reaper',
    spells: ['spirit-of-death'],
    name: 'Reaper Spirit',
    baseLevel: 4,
    size: 'medium',
    type: 'Undead',
    acBase: 11,
    hpPerLevel: 10,
    abilities: { str: 16, dex: 16, con: 16, int: 16, wis: 16, cha: 16 },
    senses: 'Darkvision 60 ft., Passive Perception 13',
    languages: 'Understands the languages you know',
    traits: [
      { name: 'Undead Nature', text: 'Immune to Necrotic and Poison damage and to Charmed, Exhaustion, Frightened, Paralyzed and Poisoned.' },
      { name: 'Incorporeal Movement', text: 'Moves through creatures and objects as Difficult Terrain; ending its turn inside an object pushes it out and deals 1d10 Force damage per 5 ft. moved.' },
    ],
    forms: [
      {
        id: 'reaper',
        name: 'Reaper',
        hp: 40,
        speed: { walk: 30, fly: 30, hover: true },
        attacks: [{ name: 'Reaping Scythe', reach: melee, dice: '1d8', flat: 3, type: 'Necrotic', extra: 'Made with Advantage.' }],
        bonusActions: [{ name: 'Haunt Creature', text: 'Starts haunting a creature it can see within 10 ft.: you and the spirit always know its direction and distance on the same plane. Whenever it starts its turn within 10 ft. of the spirit, it makes a WIS save against your spell save DC or is Frightened until the start of its next turn. Lasts until it dies, the spirit vanishes or the spirit haunts another.' }],
      },
    ],
  },
  {
    // Unearthed Arcana (Wonders of the Multiverse) Spirit of Death: haunts one creature and attacks only it.
    id: 'reaper-ua',
    spells: ['spirit-of-death-ua2014'],
    name: 'Reaper Spirit (playtest)',
    baseLevel: 4,
    size: 'medium',
    type: 'Undead',
    acBase: 11,
    hpPerLevel: 10,
    abilities: { str: 16, dex: 16, con: 16, int: 16, wis: 16, cha: 16 },
    senses: 'Darkvision 60 ft., Passive Perception 13',
    languages: 'Understands the languages you know',
    traits: [
      { name: 'Haunting', text: 'Appears within 10 ft. of a creature you can see and attacks only that creature; it vanishes when that creature drops to 0 Hit Points.' },
      { name: 'Incorporeal Movement', text: 'Moves through creatures and objects as Difficult Terrain.' },
      { name: 'Paralyzing Fear (1/Day)', text: 'The haunted creature makes a WIS save or is Frightened, with a Speed of 0 while Frightened.' },
    ],
    forms: [{ id: 'reaper', name: 'Reaper', hp: 40, speed: { walk: 30, fly: 30, hover: true }, attacks: [{ name: 'Reaping Scythe', reach: melee, dice: '1d10', flat: 3, type: 'Necrotic', extra: 'Made with Advantage.' }] }],
  },
  {
    // Unearthed Arcana (Wonders of the Multiverse) Summon Warrior Spirit.
    id: 'warrior-ua',
    spells: ['summon-warrior-spirit-ua2014'],
    name: 'Warrior Spirit (playtest)',
    baseLevel: 3,
    size: 'medium',
    type: 'Undead',
    acBase: 13,
    hpPerLevel: 10,
    abilities: { str: 16, dex: 16, con: 14, int: 10, wis: 16, cha: 9 },
    senses: 'Darkvision 60 ft., Passive Perception 13',
    languages: 'Understands the languages you know',
    traits: [{ name: 'Spirit Nature', text: 'Resistance to Poison damage; immune to Charmed and Poisoned. Without a command it takes the Dodge action.' }],
    forms: [
      { id: 'barbarian', name: 'Barbarian', hp: 30, speed: { walk: 30 }, attacks: [{ name: 'Reckless Strike', reach: melee, dice: '1d12', flat: 3, type: 'Slashing', extra: 'Made with Advantage; attacks against the spirit have Advantage until its next turn.' }] },
      { id: 'fighter', name: 'Fighter', hp: 30, ac: 2, speed: { walk: 30 }, attacks: [{ name: 'Rallying Strike', reach: '1 Melee attack, reach 5 ft., or Ranged (thrown) 20/60 ft.', dice: '1d6', flat: 3, type: 'Piercing', extra: 'On a hit one ally the spirit can see gains 1d6 Temporary Hit Points.' }] },
      { id: 'monk', name: 'Monk', hp: 20, speed: { walk: 40 }, attacks: [{ name: 'Unarmed Strike', reach: melee, dice: '1d4', flat: 3, type: 'Bludgeoning', extra: 'The target can be knocked Prone (STR save).' }], bonusActions: [{ name: 'Flurry', text: 'Makes one Unarmed Strike.' }] },
    ],
  },
];

/** Dice plus extra dice of one size: '2d6' + 3 × '1d6' → '5d6'. */
function addDice(dice: string, per: string | undefined, times: number): string {
  if (!per || times <= 0) return dice;
  const a = /^(\d+)d(\d+)$/.exec(dice);
  const b = /^(\d+)d(\d+)$/.exec(per);
  if (a && b && a[2] === b[2]) return `${Number(a[1]) + Number(b[1]) * times}d${a[2]}`;
  return `${dice} + ${Number(b?.[1] ?? 1) * times}d${b?.[2] ?? per}`;
}

/** The summon a spell gives, by the character's spell id. */
export function summonForSpell(spellId: string | undefined): SummonDef | undefined {
  return spellId ? SUMMONS.find((s) => s.spells.includes(spellId)) : undefined;
}

/** The stat block of a summoned creature for a slot level. */
export function summonStats(c: Character, summonId: string, formId: string | undefined, slotLevel: number): BeastDef | undefined {
  const s = SUMMONS.find((x) => x.id === summonId);
  if (!s) return undefined;
  const form = s.forms.find((f) => f.id === formId) ?? s.forms[0];
  const lvl = Math.max(s.baseLevel, Math.min(9, slotLevel));
  const atk = spellAttackBonus(c) ?? 0;
  const dc = spellSaveDC(c);
  const count = Math.max(1, Math.floor(lvl / 2));
  const animate = s.scaling === 'animate';
  // Spellcasting modifier = save DC − 8 − Proficiency Bonus.
  const mod = dc ? dc - 8 - pbOf(c) : 0;
  const attacks: StatBlockEntry[] = form.attacks.map((a) => ({
    name: a.name,
    text: `${a.reach}${a.extra ? ` ${a.extra}` : ''}`,
    toHit: atk,
    damage: animate ? `${addDice(a.dice, a.diePerLevel, lvl - s.baseLevel)} + ${a.flat + (a.addMod ? mod : 0)} ${a.type}` : `${a.dice} + ${a.flat + lvl} ${a.type}`,
  }));
  const multi: StatBlockEntry = { name: 'Multiattack', text: `Makes ${count} attack${count > 1 ? 's' : ''} (${form.attacks.map((a) => a.name).join(' or ')}).` };
  return {
    id: `summon-${s.id}-${form.id}`,
    name: `${s.name} (${form.name})`,
    source: 'srd',
    size: s.size,
    type: s.type,
    cr: 0,
    ac: animate || s.fixedAc ? s.acBase : s.acBase + lvl + (form.ac ?? 0),
    hp: form.hp + s.hpPerLevel * (lvl - s.baseLevel),
    speed: form.speed,
    abilities: s.abilities,
    senses: s.senses,
    languages: s.languages,
    traits: [...(s.immunities ? [{ name: 'Immunities', text: s.immunities }] : []), ...(s.traits ?? []), ...(form.traits ?? []), ...(dc ? [{ name: 'Save DC', text: `Saving throws against its effects use your spell save DC, ${dc}.` }] : [])],
    actions: animate || s.single ? attacks : [multi, ...attacks],
    bonusActions: form.bonusActions,
    reactions: form.reactions,
  };
}
