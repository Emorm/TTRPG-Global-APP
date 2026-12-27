import type { BeastDef } from '../types';

/**
 * 2014 Beasts A–L: Monster Manual / SRD 5.1, Volo's and Monsters of the Multiverse, and adventure and
 * setting books. Numbers follow the source stat blocks; all text is in our own words. Creatures that
 * also exist in the 2024 rules carry a '-2014' id and a "(2014)" name.
 */
export const BEASTS_2014_AL: BeastDef[] = [
  {
    id: 'ape-2014', name: 'Ape (2014)', source: 'mm2014', size: 'medium', type: 'Beast', cr: 0.5,
    ac: 12, hp: 19, hitDice: '3d8 + 6', speed: { walk: 30, climb: 30 },
    abilities: { str: 16, dex: 14, con: 14, int: 6, wis: 12, cha: 7 },
    skills: 'Athletics +5, Perception +3', senses: 'Passive Perception 13', habitats: ['forest'],
    actions: [
      { name: 'Multiattack', text: 'Two Fist attacks.' },
      { name: 'Fist', toHit: 5, damage: '1d6 + 3 Bludgeoning', text: 'Melee, reach 5 ft.' },
      { name: 'Rock', toHit: 5, damage: '1d6 + 3 Bludgeoning', text: 'Ranged, range 25/50 ft.' },
    ],
  },
  {
    id: 'axe-beak-2014', name: 'Axe Beak (2014)', source: 'mm2014', size: 'large', type: 'Beast', cr: 0.25,
    ac: 11, hp: 19, hitDice: '3d10 + 3', speed: { walk: 50 },
    abilities: { str: 14, dex: 12, con: 12, int: 2, wis: 10, cha: 5 },
    senses: 'Passive Perception 10', habitats: ['grassland', 'hill'],
    actions: [
      { name: 'Beak', toHit: 4, damage: '1d8 + 2 Slashing', text: 'Melee, reach 5 ft.' },
    ],
  },
  {
    id: 'baboon-2014', name: 'Baboon (2014)', source: 'mm2014', size: 'small', type: 'Beast', cr: 0,
    ac: 12, hp: 3, hitDice: '1d6', speed: { walk: 30, climb: 30 },
    abilities: { str: 8, dex: 14, con: 11, int: 4, wis: 12, cha: 6 },
    senses: 'Passive Perception 11', habitats: ['forest', 'hill'],
    traits: [{ name: 'Pack Tactics', text: 'Advantage on attack rolls against a creature if an ally of this creature is within 5 feet of it and not Incapacitated.' }],
    actions: [
      { name: 'Bite', toHit: 1, damage: '1d4 - 1 Piercing', text: 'Melee, reach 5 ft.' },
    ],
  },
  {
    id: 'badger-2014', name: 'Badger (2014)', source: 'mm2014', size: 'tiny', type: 'Beast', cr: 0,
    ac: 10, hp: 3, hitDice: '1d4 + 1', speed: { walk: 20, burrow: 5 },
    abilities: { str: 4, dex: 11, con: 12, int: 2, wis: 12, cha: 5 },
    senses: 'Darkvision 30 ft., Passive Perception 11', habitats: ['forest'],
    traits: [{ name: 'Keen Smell', text: 'Advantage on Wisdom (Perception) checks that use smell.' }],
    actions: [
      { name: 'Bite', toHit: 2, damage: '1 Piercing', text: 'Melee, reach 5 ft.' },
    ],
  },
  {
    id: 'bat-2014', name: 'Bat (2014)', source: 'mm2014', size: 'tiny', type: 'Beast', cr: 0,
    ac: 12, hp: 1, hitDice: '1d4 - 1', speed: { walk: 5, fly: 30 },
    abilities: { str: 2, dex: 15, con: 8, int: 2, wis: 12, cha: 4 },
    senses: 'Blindsight 60 ft., Passive Perception 11', habitats: ['forest', 'underdark', 'urban'],
    traits: [{ name: 'Echolocation', text: 'Its Blindsight does not work while it is Deafened.' }, { name: 'Keen Hearing', text: 'Advantage on Wisdom (Perception) checks that use hearing.' }],
    actions: [
      { name: 'Bite', toHit: 0, damage: '1 Piercing', text: 'Melee, reach 5 ft.' },
    ],
  },
  {
    id: 'black-bear-2014', name: 'Black Bear (2014)', source: 'mm2014', size: 'medium', type: 'Beast', cr: 0.5,
    ac: 11, hp: 19, hitDice: '3d8 + 6', speed: { walk: 40, climb: 30 },
    abilities: { str: 15, dex: 10, con: 14, int: 2, wis: 12, cha: 7 },
    skills: 'Perception +3', senses: 'Passive Perception 13', habitats: ['forest'],
    traits: [{ name: 'Keen Smell', text: 'Advantage on Wisdom (Perception) checks that use smell.' }],
    actions: [
      { name: 'Multiattack', text: 'One Bite and one Claws attack.' },
      { name: 'Bite', toHit: 4, damage: '1d6 + 2 Piercing', text: 'Melee, reach 5 ft.' },
      { name: 'Claws', toHit: 4, damage: '2d4 + 2 Slashing', text: 'Melee, reach 5 ft.' },
    ],
  },
  {
    id: 'blood-hawk-2014', name: 'Blood Hawk (2014)', source: 'mm2014', size: 'small', type: 'Beast', cr: 0.125,
    ac: 12, hp: 7, hitDice: '2d6', speed: { walk: 10, fly: 60 },
    abilities: { str: 6, dex: 14, con: 10, int: 3, wis: 14, cha: 5 },
    skills: 'Perception +4', senses: 'Passive Perception 14', habitats: ['mountain', 'grassland', 'forest', 'hill', 'coastal', 'arctic'],
    traits: [{ name: 'Keen Sight', text: 'Advantage on Wisdom (Perception) checks that use sight.' }, { name: 'Pack Tactics', text: 'Advantage on attack rolls against a creature if an ally of this creature is within 5 feet of it and not Incapacitated.' }],
    actions: [
      { name: 'Beak', toHit: 4, damage: '1d4 + 2 Piercing', text: 'Melee, reach 5 ft.' },
    ],
  },
  {
    id: 'boar-2014', name: 'Boar (2014)', source: 'mm2014', size: 'medium', type: 'Beast', cr: 0.25,
    ac: 11, hp: 11, hitDice: '2d8 + 2', speed: { walk: 40 },
    abilities: { str: 13, dex: 11, con: 12, int: 2, wis: 9, cha: 5 },
    senses: 'Passive Perception 9', habitats: ['grassland', 'forest', 'hill'],
    traits: [{ name: 'Charge', text: 'Moving at least 20 feet straight at a target and then hitting it with a Tusk attack on the same turn adds 1d6 Slashing damage. A creature hit this way must make a DC 11 Strength save or have the Prone condition.' }, { name: 'Relentless', text: 'Once per Short or Long Rest, when it takes 7 damage or less that would drop it to 0 hit points, it drops to 1 hit point instead.' }],
    actions: [
      { name: 'Tusk', toHit: 3, damage: '1d6 + 1 Slashing', text: 'Melee, reach 5 ft.' },
    ],
  },
  {
    id: 'brown-bear-2014', name: 'Brown Bear (2014)', source: 'mm2014', size: 'large', type: 'Beast', cr: 1,
    ac: 11, hp: 34, hitDice: '4d10 + 12', speed: { walk: 40, climb: 30 },
    abilities: { str: 19, dex: 10, con: 16, int: 2, wis: 13, cha: 7 },
    skills: 'Perception +3', senses: 'Passive Perception 13', habitats: ['forest', 'hill', 'arctic'],
    traits: [{ name: 'Keen Smell', text: 'Advantage on Wisdom (Perception) checks that use smell.' }],
    actions: [
      { name: 'Multiattack', text: 'One Bite and one Claws attack.' },
      { name: 'Bite', toHit: 6, damage: '1d8 + 4 Piercing', text: 'Melee, reach 5 ft.' },
      { name: 'Claws', toHit: 6, damage: '2d6 + 4 Slashing', text: 'Melee, reach 5 ft.' },
    ],
  },
  {
    id: 'camel-2014', name: 'Camel (2014)', source: 'mm2014', size: 'large', type: 'Beast', cr: 0.125,
    ac: 9, hp: 15, hitDice: '2d10 + 4', speed: { walk: 50 },
    abilities: { str: 16, dex: 8, con: 14, int: 2, wis: 8, cha: 5 },
    senses: 'Passive Perception 9', habitats: ['desert'],
    actions: [
      { name: 'Bite', toHit: 5, damage: '1d4 Bludgeoning', text: 'Melee, reach 5 ft.' },
    ],
  },
  {
    id: 'cat-2014', name: 'Cat (2014)', source: 'mm2014', size: 'tiny', type: 'Beast', cr: 0,
    ac: 12, hp: 2, hitDice: '1d4', speed: { walk: 40, climb: 30 },
    abilities: { str: 3, dex: 15, con: 10, int: 3, wis: 12, cha: 7 },
    skills: 'Perception +3, Stealth +4', senses: 'Passive Perception 13', habitats: ['grassland', 'forest', 'urban', 'desert'],
    traits: [{ name: 'Keen Smell', text: 'Advantage on Wisdom (Perception) checks that use smell.' }],
    actions: [
      { name: 'Claws', toHit: 0, damage: '1 Slashing', text: 'Melee, reach 5 ft.' },
    ],
  },
  {
    id: 'constrictor-snake-2014', name: 'Constrictor Snake (2014)', source: 'mm2014', size: 'large', type: 'Beast', cr: 0.25,
    ac: 12, hp: 13, hitDice: '2d10 + 2', speed: { walk: 30, swim: 30 },
    abilities: { str: 15, dex: 14, con: 12, int: 1, wis: 10, cha: 3 },
    senses: 'Blindsight 10 ft., Passive Perception 10', habitats: ['underwater', 'forest', 'swamp', 'desert'],
    actions: [
      { name: 'Bite', toHit: 4, damage: '1d6 + 2 Piercing', text: 'Melee, reach 5 ft.' },
      { name: 'Constrict', toHit: 4, damage: '1d8 + 2 Bludgeoning', text: 'Melee, reach 5 ft. The target is Grappled (escape DC 14). Until the grapple ends it is Restrained and the snake can\'t use this attack on another target.' },
    ],
  },
  {
    id: 'crab-2014', name: 'Crab (2014)', source: 'mm2014', size: 'tiny', type: 'Beast', cr: 0,
    ac: 11, hp: 2, hitDice: '1d4', speed: { walk: 20, swim: 20 },
    abilities: { str: 2, dex: 11, con: 10, int: 1, wis: 8, cha: 2 },
    skills: 'Stealth +2', senses: 'Blindsight 30 ft., Passive Perception 9', habitats: ['coastal'],
    traits: [{ name: 'Amphibious', text: 'Can breathe both air and water.' }],
    actions: [
      { name: 'Claw', toHit: 0, damage: '1 Bludgeoning', text: 'Melee, reach 5 ft.' },
    ],
  },
  {
    id: 'crocodile-2014', name: 'Crocodile (2014)', source: 'mm2014', size: 'large', type: 'Beast', cr: 0.5,
    ac: 12, hp: 19, hitDice: '3d10 + 3', speed: { walk: 20, swim: 30 },
    abilities: { str: 15, dex: 10, con: 13, int: 2, wis: 10, cha: 5 },
    skills: 'Stealth +2', senses: 'Passive Perception 10', habitats: ['swamp', 'urban'],
    traits: [{ name: 'Hold Breath', text: 'Can hold its breath for 15 minutes.' }],
    actions: [
      { name: 'Bite', toHit: 4, damage: '1d10 + 2 Piercing', text: 'Melee, reach 5 ft. The target is Grappled (escape DC 12). Until the grapple ends it is Restrained and the crocodile can\'t use this attack on another target.' },
    ],
  },
  {
    id: 'deer-2014', name: 'Deer (2014)', source: 'mm2014', size: 'medium', type: 'Beast', cr: 0,
    ac: 13, hp: 4, hitDice: '1d8', speed: { walk: 50 },
    abilities: { str: 11, dex: 16, con: 11, int: 2, wis: 14, cha: 5 },
    senses: 'Passive Perception 12', habitats: ['grassland', 'forest'],
    actions: [
      { name: 'Bite', toHit: 2, damage: '1d4 Piercing', text: 'Melee, reach 5 ft.' },
    ],
  },
  {
    id: 'dire-wolf-2014', name: 'Dire Wolf (2014)', source: 'mm2014', size: 'large', type: 'Beast', cr: 1,
    ac: 14, hp: 37, hitDice: '5d10 + 10', speed: { walk: 50 },
    abilities: { str: 17, dex: 15, con: 15, int: 3, wis: 12, cha: 7 },
    skills: 'Perception +3, Stealth +4', senses: 'Passive Perception 13', habitats: ['forest', 'hill'],
    traits: [{ name: 'Keen Hearing and Smell', text: 'Advantage on Wisdom (Perception) checks that use hearing or smell.' }, { name: 'Pack Tactics', text: 'Advantage on attack rolls against a creature if an ally of this creature is within 5 feet of it and not Incapacitated.' }],
    actions: [
      { name: 'Bite', toHit: 5, damage: '2d6 + 3 Piercing', text: 'Melee, reach 5 ft. A creature hit must make a DC 13 Strength save or have the Prone condition.' },
    ],
  },
  {
    id: 'draft-horse-2014', name: 'Draft Horse (2014)', source: 'mm2014', size: 'large', type: 'Beast', cr: 0.25,
    ac: 10, hp: 19, hitDice: '3d10 + 3', speed: { walk: 40 },
    abilities: { str: 18, dex: 10, con: 12, int: 2, wis: 11, cha: 7 },
    senses: 'Passive Perception 10', habitats: ['urban'],
    actions: [
      { name: 'Hooves', toHit: 6, damage: '2d4 + 4 Bludgeoning', text: 'Melee, reach 5 ft.' },
    ],
  },
  {
    id: 'eagle-2014', name: 'Eagle (2014)', source: 'mm2014', size: 'small', type: 'Beast', cr: 0,
    ac: 12, hp: 3, hitDice: '1d6', speed: { walk: 10, fly: 60 },
    abilities: { str: 6, dex: 15, con: 10, int: 2, wis: 14, cha: 7 },
    skills: 'Perception +4', senses: 'Passive Perception 14', habitats: ['mountain', 'grassland', 'hill', 'coastal'],
    traits: [{ name: 'Keen Sight', text: 'Advantage on Wisdom (Perception) checks that use sight.' }],
    actions: [
      { name: 'Talons', toHit: 4, damage: '1d4 + 2 Slashing', text: 'Melee, reach 5 ft.' },
    ],
  },
  {
    id: 'elephant-2014', name: 'Elephant (2014)', source: 'mm2014', size: 'huge', type: 'Beast', cr: 4,
    ac: 12, hp: 76, hitDice: '8d12 + 24', speed: { walk: 40 },
    abilities: { str: 22, dex: 9, con: 17, int: 3, wis: 11, cha: 6 },
    senses: 'Passive Perception 10', habitats: ['grassland'],
    traits: [{ name: 'Trampling Charge', text: 'Moving at least 20 feet straight at a creature and then hitting it with a Gore attack on the same turn forces a DC 12 Strength save; on a failure the target has the Prone condition. Against a Prone target it can then make a Stomp attack as a Bonus Action.' }],
    actions: [
      { name: 'Gore', toHit: 8, damage: '3d8 + 6 Piercing', text: 'Melee, reach 5 ft.' },
      { name: 'Stomp', toHit: 8, damage: '3d10 + 6 Bludgeoning', text: 'Melee, reach 5 ft. Only against a Prone creature.' },
    ],
  },
  {
    id: 'elk-2014', name: 'Elk (2014)', source: 'mm2014', size: 'large', type: 'Beast', cr: 0.25,
    ac: 10, hp: 13, hitDice: '2d10 + 2', speed: { walk: 50 },
    abilities: { str: 16, dex: 10, con: 12, int: 2, wis: 10, cha: 6 },
    senses: 'Passive Perception 10', habitats: ['grassland', 'forest', 'hill'],
    traits: [{ name: 'Charge', text: 'Moving at least 20 feet straight at a target and then hitting it with a Ram attack on the same turn adds 2d6 damage. A creature hit this way must make a DC 13 Strength save or have the Prone condition.' }],
    actions: [
      { name: 'Ram', toHit: 5, damage: '1d6 + 3 Bludgeoning', text: 'Melee, reach 5 ft.' },
      { name: 'Hooves', toHit: 5, damage: '2d4 + 3 Bludgeoning', text: 'Melee, reach 5 ft. Only against a Prone creature.' },
    ],
  },
  {
    id: 'flying-snake-2014', name: 'Flying Snake (2014)', source: 'mm2014', size: 'tiny', type: 'Beast', cr: 0.125,
    ac: 14, hp: 5, hitDice: '2d4', speed: { walk: 30, swim: 30, fly: 60 },
    abilities: { str: 4, dex: 18, con: 11, int: 2, wis: 12, cha: 5 },
    senses: 'Blindsight 10 ft., Passive Perception 11', habitats: ['grassland', 'forest', 'urban', 'desert'],
    traits: [{ name: 'Flyby', text: 'Flying out of an enemy\'s reach does not provoke Opportunity Attacks.' }],
    actions: [
      { name: 'Bite', toHit: 6, damage: '1 Piercing plus 3d4 Poison', text: 'Melee, reach 5 ft.' },
    ],
  },
  {
    id: 'frog-2014', name: 'Frog (2014)', source: 'mm2014', size: 'tiny', type: 'Beast', cr: 0,
    ac: 11, hp: 1, hitDice: '1d4 - 1', speed: { walk: 20, swim: 20 },
    abilities: { str: 1, dex: 13, con: 8, int: 1, wis: 8, cha: 3 },
    skills: 'Perception +1, Stealth +3', senses: 'Darkvision 30 ft., Passive Perception 11', habitats: ['forest', 'swamp'],
    traits: [{ name: 'Amphibious', text: 'Can breathe both air and water.' }, { name: 'Standing Leap', text: 'Long jumps up to 10 feet and high jumps up to 5 feet, with or without a running start.' }],
    actions: [],
  },
  {
    id: 'giant-ape-2014', name: 'Giant Ape (2014)', source: 'mm2014', size: 'huge', type: 'Beast', cr: 7,
    ac: 12, hp: 157, hitDice: '15d12 + 60', speed: { walk: 40, climb: 40 },
    abilities: { str: 23, dex: 14, con: 18, int: 7, wis: 12, cha: 7 },
    skills: 'Athletics +9, Perception +4', senses: 'Passive Perception 14', habitats: ['forest'],
    actions: [
      { name: 'Multiattack', text: 'Two Fist attacks.' },
      { name: 'Fist', toHit: 9, damage: '3d10 + 6 Bludgeoning', text: 'Melee, reach 10 ft.' },
      { name: 'Rock', toHit: 9, damage: '7d6 + 6 Bludgeoning', text: 'Ranged, range 50/100 ft.' },
    ],
  },
  {
    id: 'giant-badger-2014', name: 'Giant Badger (2014)', source: 'mm2014', size: 'medium', type: 'Beast', cr: 0.25,
    ac: 10, hp: 13, hitDice: '2d8 + 4', speed: { walk: 30, burrow: 10 },
    abilities: { str: 13, dex: 10, con: 15, int: 2, wis: 12, cha: 5 },
    senses: 'Darkvision 30 ft., Passive Perception 11', habitats: ['forest'],
    traits: [{ name: 'Keen Smell', text: 'Advantage on Wisdom (Perception) checks that use smell.' }],
    actions: [
      { name: 'Multiattack', text: 'One Bite and one Claws attack.' },
      { name: 'Bite', toHit: 3, damage: '1d6 + 1 Piercing', text: 'Melee, reach 5 ft.' },
      { name: 'Claws', toHit: 3, damage: '2d4 + 1 Slashing', text: 'Melee, reach 5 ft.' },
    ],
  },
  {
    id: 'giant-bat-2014', name: 'Giant Bat (2014)', source: 'mm2014', size: 'large', type: 'Beast', cr: 0.25,
    ac: 13, hp: 22, hitDice: '4d10', speed: { walk: 10, fly: 60 },
    abilities: { str: 15, dex: 16, con: 11, int: 2, wis: 12, cha: 6 },
    senses: 'Blindsight 60 ft., Passive Perception 11', habitats: ['underdark', 'forest'],
    traits: [{ name: 'Echolocation', text: 'Its Blindsight does not work while it is Deafened.' }, { name: 'Keen Hearing', text: 'Advantage on Wisdom (Perception) checks that use hearing.' }],
    actions: [
      { name: 'Bite', toHit: 4, damage: '1d6 + 2 Piercing', text: 'Melee, reach 5 ft.' },
    ],
  },
  {
    id: 'giant-boar-2014', name: 'Giant Boar (2014)', source: 'mm2014', size: 'large', type: 'Beast', cr: 2,
    ac: 12, hp: 42, hitDice: '5d10 + 15', speed: { walk: 40 },
    abilities: { str: 17, dex: 10, con: 16, int: 2, wis: 7, cha: 5 },
    senses: 'Passive Perception 8', habitats: ['grassland', 'forest', 'hill'],
    traits: [{ name: 'Charge', text: 'Moving at least 20 feet straight at a target and then hitting it with a Tusk attack on the same turn adds 2d6 Slashing damage. A creature hit this way must make a DC 13 Strength save or have the Prone condition.' }, { name: 'Relentless', text: 'Once per Short or Long Rest, when it takes 10 damage or less that would drop it to 0 hit points, it drops to 1 hit point instead.' }],
    actions: [
      { name: 'Tusk', toHit: 5, damage: '2d6 + 3 Slashing', text: 'Melee, reach 5 ft.' },
    ],
  },
  {
    id: 'giant-centipede-2014', name: 'Giant Centipede (2014)', source: 'mm2014', size: 'small', type: 'Beast', cr: 0.25,
    ac: 13, hp: 4, hitDice: '1d6 + 1', speed: { walk: 30, climb: 30 },
    abilities: { str: 5, dex: 14, con: 12, int: 1, wis: 7, cha: 3 },
    senses: 'Blindsight 30 ft., Passive Perception 8', habitats: ['underdark', 'urban'],
    actions: [
      { name: 'Bite', toHit: 4, damage: '1d4 + 2 Piercing', text: 'Melee, reach 5 ft. The target must succeed on a DC 11 Constitution save or take 3d6 Poison damage. If this poison drops it to 0 hit points, it is stable but Poisoned for 1 hour, even after healing, and Paralyzed while Poisoned this way.' },
    ],
  },
  {
    id: 'giant-constrictor-snake-2014', name: 'Giant Constrictor Snake (2014)', source: 'mm2014', size: 'huge', type: 'Beast', cr: 2,
    ac: 12, hp: 60, hitDice: '8d12 + 8', speed: { walk: 30, swim: 30 },
    abilities: { str: 19, dex: 14, con: 12, int: 1, wis: 10, cha: 3 },
    skills: 'Perception +2', senses: 'Blindsight 10 ft., Passive Perception 12', habitats: ['underwater', 'underdark', 'forest', 'swamp', 'desert'],
    actions: [
      { name: 'Bite', toHit: 6, damage: '2d6 + 4 Piercing', text: 'Melee, reach 10 ft.' },
      { name: 'Constrict', toHit: 6, damage: '2d8 + 4 Bludgeoning', text: 'Melee, reach 5 ft. The target is Grappled (escape DC 16). Until the grapple ends it is Restrained and the snake can\'t use this attack on another target.' },
    ],
  },
  {
    id: 'giant-crab-2014', name: 'Giant Crab (2014)', source: 'mm2014', size: 'medium', type: 'Beast', cr: 0.125,
    ac: 15, hp: 13, hitDice: '3d8', speed: { walk: 30, swim: 30 },
    abilities: { str: 13, dex: 15, con: 11, int: 1, wis: 9, cha: 3 },
    skills: 'Stealth +4', senses: 'Blindsight 30 ft., Passive Perception 9', habitats: ['coastal'],
    traits: [{ name: 'Amphibious', text: 'Can breathe both air and water.' }],
    actions: [
      { name: 'Claw', toHit: 3, damage: '1d6 + 1 Bludgeoning', text: 'Melee, reach 5 ft. The target is Grappled (escape DC 11). It has two claws; each can grapple one target.' },
    ],
  },
  {
    id: 'giant-crocodile-2014', name: 'Giant Crocodile (2014)', source: 'mm2014', size: 'huge', type: 'Beast', cr: 5,
    ac: 14, hp: 85, hitDice: '9d12 + 27', speed: { walk: 30, swim: 50 },
    abilities: { str: 21, dex: 9, con: 17, int: 2, wis: 10, cha: 7 },
    skills: 'Stealth +5', senses: 'Passive Perception 10', habitats: ['swamp'],
    traits: [{ name: 'Hold Breath', text: 'Can hold its breath for 30 minutes.' }],
    actions: [
      { name: 'Multiattack', text: 'One Bite and one Tail attack.' },
      { name: 'Bite', toHit: 8, damage: '3d10 + 5 Piercing', text: 'Melee, reach 5 ft. The target is Grappled (escape DC 16). Until the grapple ends it is Restrained and the crocodile can\'t use this attack on another target.' },
      { name: 'Tail', toHit: 8, damage: '2d8 + 5 Bludgeoning', text: 'Melee, reach 10 ft. Only against a target the crocodile isn\'t grappling. A creature hit must make a DC 16 Strength save or have the Prone condition.' },
    ],
  },
  {
    id: 'giant-eagle-2014', name: 'Giant Eagle (2014)', source: 'mm2014', size: 'large', type: 'Beast', cr: 1,
    ac: 13, hp: 26, hitDice: '4d10 + 4', speed: { walk: 10, fly: 80 },
    abilities: { str: 16, dex: 17, con: 13, int: 8, wis: 14, cha: 10 },
    skills: 'Perception +4', senses: 'Passive Perception 14', languages: 'Giant Eagle; understands Common and Auran but can\'t speak them', habitats: ['mountain', 'grassland', 'hill', 'coastal'],
    traits: [{ name: 'Keen Sight', text: 'Advantage on Wisdom (Perception) checks that use sight.' }],
    actions: [
      { name: 'Multiattack', text: 'One Beak and one Talons attack.' },
      { name: 'Beak', toHit: 5, damage: '1d6 + 3 Piercing', text: 'Melee, reach 5 ft.' },
      { name: 'Talons', toHit: 5, damage: '2d6 + 3 Slashing', text: 'Melee, reach 5 ft.' },
    ],
  },
  {
    id: 'giant-elk-2014', name: 'Giant Elk (2014)', source: 'mm2014', size: 'huge', type: 'Beast', cr: 2,
    ac: 14, hp: 42, hitDice: '5d12 + 10', speed: { walk: 60 },
    abilities: { str: 19, dex: 16, con: 14, int: 7, wis: 14, cha: 10 },
    skills: 'Perception +4', senses: 'Passive Perception 14', languages: 'Giant Elk; understands Common, Elvish, Sylvan but can\'t speak them', habitats: ['mountain', 'grassland', 'forest', 'hill'],
    traits: [{ name: 'Charge', text: 'Moving at least 20 feet straight at a target and then hitting it with a Ram attack on the same turn adds 2d6 damage. A creature hit this way must make a DC 14 Strength save or have the Prone condition.' }],
    actions: [
      { name: 'Ram', toHit: 6, damage: '2d6 + 4 Bludgeoning', text: 'Melee, reach 10 ft.' },
      { name: 'Hooves', toHit: 6, damage: '4d8 + 4 Bludgeoning', text: 'Melee, reach 5 ft. Only against a Prone creature.' },
    ],
  },
  {
    id: 'giant-fire-beetle-2014', name: 'Giant Fire Beetle (2014)', source: 'mm2014', size: 'small', type: 'Beast', cr: 0,
    ac: 13, hp: 4, hitDice: '1d6 + 1', speed: { walk: 30 },
    abilities: { str: 8, dex: 10, con: 12, int: 1, wis: 7, cha: 3 },
    senses: 'Blindsight 30 ft., Passive Perception 8', habitats: ['underdark'],
    traits: [{ name: 'Illumination', text: 'Gives off Bright Light in a 10-foot radius and Dim Light for another 10 feet.' }],
    actions: [
      { name: 'Bite', toHit: 1, damage: '1d6 - 1 Slashing', text: 'Melee, reach 5 ft.' },
    ],
  },
  {
    id: 'giant-frog-2014', name: 'Giant Frog (2014)', source: 'mm2014', size: 'medium', type: 'Beast', cr: 0.25,
    ac: 11, hp: 18, hitDice: '4d8', speed: { walk: 30, swim: 30 },
    abilities: { str: 12, dex: 13, con: 11, int: 2, wis: 10, cha: 3 },
    skills: 'Perception +2, Stealth +3', senses: 'Darkvision 30 ft., Passive Perception 12', habitats: ['forest', 'swamp'],
    traits: [{ name: 'Amphibious', text: 'Can breathe both air and water.' }, { name: 'Standing Leap', text: 'Long jumps up to 20 feet and high jumps up to 10 feet, with or without a running start.' }],
    actions: [
      { name: 'Bite', toHit: 3, damage: '1d6 + 1 Piercing', text: 'Melee, reach 5 ft. The target is Grappled (escape DC 11). Until the grapple ends it is Restrained and the frog can\'t use this attack on another target.' },
      { name: 'Swallow', text: 'It makes one Bite attack against a Small or smaller creature it is grappling. On a hit the target is swallowed and the grapple ends. A swallowed creature is Blinded and Restrained, has Total Cover from outside, and takes 2d4 Acid damage at the start of each of the frog\'s turns. Only one creature can be swallowed at a time. If the frog dies, the creature can crawl out using 5 feet of movement and is Prone.' },
    ],
  },
  {
    id: 'giant-goat-2014', name: 'Giant Goat (2014)', source: 'mm2014', size: 'large', type: 'Beast', cr: 0.5,
    ac: 11, hp: 19, hitDice: '3d10 + 3', speed: { walk: 40 },
    abilities: { str: 17, dex: 11, con: 12, int: 3, wis: 12, cha: 6 },
    senses: 'Passive Perception 11', habitats: ['mountain', 'grassland', 'hill'],
    traits: [{ name: 'Charge', text: 'Moving at least 20 feet straight at a target and then hitting it with a Ram attack on the same turn adds 2d4 Bludgeoning damage. A creature hit this way must make a DC 13 Strength save or have the Prone condition.' }, { name: 'Sure-Footed', text: 'Advantage on Strength and Dexterity saves against effects that would knock it Prone.' }],
    actions: [
      { name: 'Ram', toHit: 5, damage: '2d4 + 3 Bludgeoning', text: 'Melee, reach 5 ft.' },
    ],
  },
  {
    id: 'giant-hyena-2014', name: 'Giant Hyena (2014)', source: 'mm2014', size: 'large', type: 'Beast', cr: 1,
    ac: 12, hp: 45, hitDice: '6d10 + 12', speed: { walk: 50 },
    abilities: { str: 16, dex: 14, con: 14, int: 2, wis: 12, cha: 7 },
    skills: 'Perception +3', senses: 'Passive Perception 13', habitats: ['grassland', 'forest', 'hill', 'desert'],
    traits: [{ name: 'Rampage', text: 'When it drops a creature to 0 hit points with a melee attack on its turn, it can use a Bonus Action to move up to half its Speed and make a Bite attack.' }],
    actions: [
      { name: 'Bite', toHit: 5, damage: '2d6 + 3 Piercing', text: 'Melee, reach 5 ft.' },
    ],
  },
  {
    id: 'giant-lizard-2014', name: 'Giant Lizard (2014)', source: 'mm2014', size: 'large', type: 'Beast', cr: 0.25,
    ac: 12, hp: 19, hitDice: '3d10 + 3', speed: { walk: 30, climb: 30 },
    abilities: { str: 15, dex: 12, con: 13, int: 2, wis: 10, cha: 5 },
    senses: 'Darkvision 30 ft., Passive Perception 10', habitats: ['underdark', 'forest', 'swamp', 'desert', 'coastal'],
    actions: [
      { name: 'Bite', toHit: 4, damage: '1d8 + 2 Piercing', text: 'Melee, reach 5 ft.' },
    ],
  },
  {
    id: 'giant-octopus-2014', name: 'Giant Octopus (2014)', source: 'mm2014', size: 'large', type: 'Beast', cr: 1,
    ac: 11, hp: 52, hitDice: '8d10 + 8', speed: { walk: 10, swim: 60 },
    abilities: { str: 17, dex: 13, con: 13, int: 4, wis: 10, cha: 4 },
    skills: 'Perception +4, Stealth +5', senses: 'Darkvision 60 ft., Passive Perception 14', habitats: ['underwater'],
    traits: [{ name: 'Hold Breath', text: 'Can hold its breath for 1 hour while out of water.' }, { name: 'Underwater Camouflage', text: 'Advantage on Dexterity (Stealth) checks while underwater.' }, { name: 'Water Breathing', text: 'Breathes only underwater.' }],
    actions: [
      { name: 'Tentacles', toHit: 5, damage: '2d6 + 3 Bludgeoning', text: 'Melee, reach 15 ft. A creature hit is Grappled (escape DC 16). Until the grapple ends it is Restrained and the octopus can\'t use its tentacles on another target.' },
      { name: 'Ink Cloud (Recharges after a Short or Long Rest)', text: 'Only underwater. Ink fills a 20-foot radius around the octopus for 1 minute, making the area Heavily Obscured; a strong current can wash it away. Afterward the octopus can Dash as a Bonus Action.' },
    ],
  },
  {
    id: 'giant-owl-2014', name: 'Giant Owl (2014)', source: 'mm2014', size: 'large', type: 'Beast', cr: 0.25,
    ac: 12, hp: 19, hitDice: '3d10 + 3', speed: { walk: 5, fly: 60 },
    abilities: { str: 13, dex: 15, con: 12, int: 8, wis: 13, cha: 10 },
    skills: 'Perception +5, Stealth +4', senses: 'Darkvision 120 ft., Passive Perception 15', languages: 'Giant Owl; understands Common, Elvish, and Sylvan but can\'t speak them', habitats: ['forest', 'hill', 'arctic'],
    traits: [{ name: 'Flyby', text: 'Flying out of an enemy\'s reach does not provoke Opportunity Attacks.' }, { name: 'Keen Hearing and Sight', text: 'Advantage on Wisdom (Perception) checks that use hearing or sight.' }],
    actions: [
      { name: 'Talons', toHit: 3, damage: '2d6 + 1 Slashing', text: 'Melee, reach 5 ft.' },
    ],
  },
  {
    id: 'giant-poisonous-snake', name: 'Giant Poisonous Snake', source: 'mm2014', size: 'medium', type: 'Beast', cr: 0.25,
    ac: 14, hp: 11, hitDice: '2d8 + 2', speed: { walk: 30, swim: 30 },
    abilities: { str: 10, dex: 18, con: 13, int: 2, wis: 10, cha: 3 },
    skills: 'Perception +2', senses: 'Blindsight 10 ft., Passive Perception 12', habitats: ['underdark', 'grassland', 'forest', 'swamp', 'urban', 'desert'],
    actions: [
      { name: 'Bite', toHit: 6, damage: '1d4 + 4 Piercing', text: 'Melee, reach 10 ft. The target makes a DC 11 Constitution save: 3d6 Poison damage on a failure, half on a success.' },
    ],
  },
  {
    id: 'giant-rat-2014', name: 'Giant Rat (2014)', source: 'mm2014', size: 'small', type: 'Beast', cr: 0.125,
    ac: 12, hp: 7, hitDice: '2d6', speed: { walk: 30 },
    abilities: { str: 7, dex: 15, con: 11, int: 2, wis: 10, cha: 4 },
    senses: 'Darkvision 60 ft., Passive Perception 10', habitats: ['underdark', 'forest', 'swamp', 'urban'],
    traits: [{ name: 'Keen Smell', text: 'Advantage on Wisdom (Perception) checks that use smell.' }, { name: 'Pack Tactics', text: 'Advantage on attack rolls against a creature if an ally of this creature is within 5 feet of it and not Incapacitated.' }],
    actions: [
      { name: 'Bite', toHit: 4, damage: '1d4 + 2 Piercing', text: 'Melee, reach 5 ft.' },
    ],
  },
  {
    id: 'giant-scorpion-2014', name: 'Giant Scorpion (2014)', source: 'mm2014', size: 'large', type: 'Beast', cr: 3,
    ac: 15, hp: 52, hitDice: '7d10 + 14', speed: { walk: 40 },
    abilities: { str: 15, dex: 13, con: 15, int: 1, wis: 9, cha: 3 },
    senses: 'Blindsight 60 ft., Passive Perception 9', habitats: ['desert'],
    actions: [
      { name: 'Multiattack', text: 'Two Claw attacks and one Sting attack.' },
      { name: 'Claw', toHit: 4, damage: '1d8 + 2 Bludgeoning', text: 'Melee, reach 5 ft. The target is Grappled (escape DC 12). It has two claws; each can grapple one target.' },
      { name: 'Sting', toHit: 4, damage: '1d10 + 2 Piercing', text: 'Melee, reach 5 ft. The target makes a DC 12 Constitution save: 4d10 Poison damage on a failure, half on a success.' },
    ],
  },
  {
    id: 'giant-sea-horse', name: 'Giant Sea Horse', source: 'mm2014', size: 'large', type: 'Beast', cr: 0.5,
    ac: 13, hp: 16, hitDice: '3d10', speed: { walk: 0, swim: 40 },
    abilities: { str: 12, dex: 15, con: 11, int: 2, wis: 12, cha: 5 },
    senses: 'Passive Perception 11', habitats: ['underwater'],
    traits: [{ name: 'Charge', text: 'Moving at least 20 feet straight at a target and then hitting it with a Ram attack on the same turn adds 2d6 Bludgeoning damage. A creature hit this way must make a DC 11 Strength save or have the Prone condition.' }, { name: 'Water Breathing', text: 'Breathes only underwater.' }],
    actions: [
      { name: 'Ram', toHit: 3, damage: '1d6 + 1 Bludgeoning', text: 'Melee, reach 5 ft.' },
    ],
  },
  {
    id: 'giant-shark-2014', name: 'Giant Shark (2014)', source: 'mm2014', size: 'huge', type: 'Beast', cr: 5,
    ac: 13, hp: 126, hitDice: '11d12 + 55', speed: { walk: 0, swim: 50 },
    abilities: { str: 23, dex: 11, con: 21, int: 1, wis: 10, cha: 5 },
    skills: 'Perception +3', senses: 'Blindsight 60 ft., Passive Perception 13', habitats: ['underwater'],
    traits: [{ name: 'Blood Frenzy', text: 'Advantage on melee attack rolls against any creature that is missing hit points.' }, { name: 'Water Breathing', text: 'Breathes only underwater.' }],
    actions: [
      { name: 'Bite', toHit: 9, damage: '3d10 + 6 Piercing', text: 'Melee, reach 5 ft.' },
    ],
  },
  {
    id: 'giant-spider-2014', name: 'Giant Spider (2014)', source: 'mm2014', size: 'large', type: 'Beast', cr: 1,
    ac: 14, hp: 26, hitDice: '4d10 + 4', speed: { walk: 30, climb: 30 },
    abilities: { str: 14, dex: 16, con: 12, int: 2, wis: 11, cha: 4 },
    skills: 'Stealth +7', senses: 'Blindsight 10 ft., Darkvision 60 ft., Passive Perception 10', habitats: ['underdark', 'forest', 'swamp', 'urban', 'desert'],
    traits: [{ name: 'Spider Climb', text: 'Climbs difficult surfaces, even upside down on ceilings, with no ability check.' }, { name: 'Web Sense', text: 'While touching a web, it knows exactly where every other creature touching the same web is.' }, { name: 'Web Walker', text: 'Webbing does not restrict its movement.' }],
    actions: [
      { name: 'Bite', toHit: 5, damage: '1d8 + 3 Piercing', text: 'Melee, reach 5 ft. The target makes a DC 11 Constitution save: 2d8 Poison damage on a failure, half on a success. If this poison drops it to 0 hit points, it is stable but Poisoned for 1 hour, even after healing, and Paralyzed while Poisoned this way.' },
      { name: 'Web (Recharge 5–6)', toHit: 5, text: 'Ranged, range 30/60 ft. A creature hit is Restrained by webbing. It can use an action to make a DC 12 Strength check, tearing free on a success. The webbing has AC 10 and 5 hit points, is vulnerable to Fire damage, and is immune to Bludgeoning, Poison and Psychic damage.' },
    ],
  },
  {
    id: 'giant-toad-2014', name: 'Giant Toad (2014)', source: 'mm2014', size: 'large', type: 'Beast', cr: 1,
    ac: 11, hp: 39, hitDice: '6d10 + 6', speed: { walk: 20, swim: 40 },
    abilities: { str: 15, dex: 13, con: 13, int: 2, wis: 10, cha: 3 },
    senses: 'Darkvision 30 ft., Passive Perception 10', habitats: ['underdark', 'forest', 'swamp', 'desert', 'coastal'],
    traits: [{ name: 'Amphibious', text: 'Can breathe both air and water.' }, { name: 'Standing Leap', text: 'Long jumps up to 20 feet and high jumps up to 10 feet, with or without a running start.' }],
    actions: [
      { name: 'Bite', toHit: 4, damage: '1d10 + 2 Piercing plus 1d10 Poison', text: 'Melee, reach 5 ft. The target is Grappled (escape DC 13). Until the grapple ends it is Restrained and the toad can\'t use this attack on another target.' },
      { name: 'Swallow', text: 'It makes one Bite attack against a Medium or smaller creature it is grappling. On a hit the target is swallowed and the grapple ends. A swallowed creature is Blinded and Restrained, has Total Cover from outside, and takes 3d6 Acid damage at the start of each of the toad\'s turns. Only one creature can be swallowed at a time. If the toad dies, the creature can crawl out using 5 feet of movement and is Prone.' },
    ],
  },
  {
    id: 'giant-vulture-2014', name: 'Giant Vulture (2014)', source: 'mm2014', size: 'large', type: 'Beast', cr: 1,
    ac: 10, hp: 22, hitDice: '3d10 + 6', speed: { walk: 10, fly: 60 },
    abilities: { str: 15, dex: 10, con: 15, int: 6, wis: 12, cha: 7 },
    skills: 'Perception +3', senses: 'Passive Perception 13', languages: 'understands Common but can\'t speak', habitats: ['grassland', 'desert'],
    traits: [{ name: 'Keen Sight and Smell', text: 'Advantage on Wisdom (Perception) checks that use sight or smell.' }, { name: 'Pack Tactics', text: 'Advantage on attack rolls against a creature if an ally of this creature is within 5 feet of it and not Incapacitated.' }],
    actions: [
      { name: 'Multiattack', text: 'One Beak and one Talons attack.' },
      { name: 'Beak', toHit: 4, damage: '2d4 + 2 Piercing', text: 'Melee, reach 5 ft.' },
      { name: 'Talons', toHit: 4, damage: '2d6 + 2 Slashing', text: 'Melee, reach 5 ft.' },
    ],
  },
  {
    id: 'giant-wasp-2014', name: 'Giant Wasp (2014)', source: 'mm2014', size: 'medium', type: 'Beast', cr: 0.5,
    ac: 12, hp: 13, hitDice: '3d8', speed: { walk: 10, fly: 50 },
    abilities: { str: 10, dex: 14, con: 10, int: 1, wis: 10, cha: 3 },
    senses: 'Passive Perception 10', habitats: ['grassland', 'forest', 'urban'],
    actions: [
      { name: 'Sting', toHit: 4, damage: '1d6 + 2 Piercing', text: 'Melee, reach 5 ft. The target makes a DC 11 Constitution save: 3d6 Poison damage on a failure, half on a success. If this poison drops it to 0 hit points, it is stable but Poisoned for 1 hour, even after healing, and Paralyzed while Poisoned this way.' },
    ],
  },
  {
    id: 'giant-weasel-2014', name: 'Giant Weasel (2014)', source: 'mm2014', size: 'medium', type: 'Beast', cr: 0.125,
    ac: 13, hp: 9, hitDice: '2d8', speed: { walk: 40 },
    abilities: { str: 11, dex: 16, con: 10, int: 4, wis: 12, cha: 5 },
    skills: 'Perception +3, Stealth +5', senses: 'Darkvision 60 ft., Passive Perception 13', habitats: ['grassland', 'forest', 'hill'],
    traits: [{ name: 'Keen Hearing and Smell', text: 'Advantage on Wisdom (Perception) checks that use hearing or smell.' }],
    actions: [
      { name: 'Bite', toHit: 5, damage: '1d4 + 3 Piercing', text: 'Melee, reach 5 ft.' },
    ],
  },
  {
    id: 'giant-wolf-spider-2014', name: 'Giant Wolf Spider (2014)', source: 'mm2014', size: 'medium', type: 'Beast', cr: 0.25,
    ac: 13, hp: 11, hitDice: '2d8 + 2', speed: { walk: 40, climb: 40 },
    abilities: { str: 12, dex: 16, con: 13, int: 3, wis: 12, cha: 4 },
    skills: 'Perception +3, Stealth +7', senses: 'Blindsight 10 ft., Darkvision 60 ft., Passive Perception 13', habitats: ['grassland', 'forest', 'hill', 'desert', 'coastal'],
    traits: [{ name: 'Spider Climb', text: 'Climbs difficult surfaces, even upside down on ceilings, with no ability check.' }, { name: 'Web Sense', text: 'While touching a web, it knows exactly where every other creature touching the same web is.' }, { name: 'Web Walker', text: 'Webbing does not restrict its movement.' }],
    actions: [
      { name: 'Bite', toHit: 3, damage: '1d6 + 1 Piercing', text: 'Melee, reach 5 ft. The target makes a DC 11 Constitution save: 2d6 Poison damage on a failure, half on a success. If this poison drops it to 0 hit points, it is stable but Poisoned for 1 hour, even after healing, and Paralyzed while Poisoned this way.' },
    ],
  },
  {
    id: 'goat-2014', name: 'Goat (2014)', source: 'mm2014', size: 'medium', type: 'Beast', cr: 0,
    ac: 10, hp: 4, hitDice: '1d8', speed: { walk: 40 },
    abilities: { str: 12, dex: 10, con: 11, int: 2, wis: 10, cha: 5 },
    senses: 'Passive Perception 10', habitats: ['mountain', 'grassland', 'hill', 'urban'],
    traits: [{ name: 'Charge', text: 'Moving at least 20 feet straight at a target and then hitting it with a Ram attack on the same turn adds 1d4 Bludgeoning damage. A creature hit this way must make a DC 10 Strength save or have the Prone condition.' }, { name: 'Sure-Footed', text: 'Advantage on Strength and Dexterity saves against effects that would knock it Prone.' }],
    actions: [
      { name: 'Ram', toHit: 3, damage: '1d4 + 1 Bludgeoning', text: 'Melee, reach 5 ft.' },
    ],
  },
  {
    id: 'hawk-2014', name: 'Hawk (2014)', source: 'mm2014', size: 'tiny', type: 'Beast', cr: 0,
    ac: 13, hp: 1, hitDice: '1d4 - 1', speed: { walk: 10, fly: 60 },
    abilities: { str: 5, dex: 16, con: 8, int: 2, wis: 14, cha: 6 },
    skills: 'Perception +4', senses: 'Passive Perception 14', habitats: ['forest', 'grassland', 'hill', 'mountain', 'coastal'],
    traits: [{ name: 'Keen Sight', text: 'Advantage on Wisdom (Perception) checks that use sight.' }],
    actions: [
      { name: 'Talons', toHit: 5, damage: '1 Slashing', text: 'Melee, reach 5 ft.' },
    ],
  },
  {
    id: 'hunter-shark-2014', name: 'Hunter Shark (2014)', source: 'mm2014', size: 'large', type: 'Beast', cr: 2,
    ac: 12, hp: 45, hitDice: '6d10 + 12', speed: { walk: 0, swim: 40 },
    abilities: { str: 18, dex: 13, con: 15, int: 1, wis: 10, cha: 4 },
    skills: 'Perception +2', senses: 'Blindsight 30 ft., Passive Perception 12', habitats: ['underwater'],
    traits: [{ name: 'Blood Frenzy', text: 'Advantage on melee attack rolls against any creature that is missing hit points.' }, { name: 'Water Breathing', text: 'Breathes only underwater.' }],
    actions: [
      { name: 'Bite', toHit: 6, damage: '2d8 + 4 Piercing', text: 'Melee, reach 5 ft.' },
    ],
  },
  {
    id: 'hyena-2014', name: 'Hyena (2014)', source: 'mm2014', size: 'medium', type: 'Beast', cr: 0,
    ac: 11, hp: 5, hitDice: '1d8 + 1', speed: { walk: 50 },
    abilities: { str: 11, dex: 13, con: 12, int: 2, wis: 12, cha: 5 },
    skills: 'Perception +3', senses: 'Passive Perception 13', habitats: ['grassland', 'forest', 'hill', 'desert'],
    traits: [{ name: 'Pack Tactics', text: 'Advantage on attack rolls against a creature if an ally of this creature is within 5 feet of it and not Incapacitated.' }],
    actions: [
      { name: 'Bite', toHit: 2, damage: '1d6 Piercing', text: 'Melee, reach 5 ft.' },
    ],
  },
  {
    id: 'jackal-2014', name: 'Jackal (2014)', source: 'mm2014', size: 'small', type: 'Beast', cr: 0,
    ac: 12, hp: 3, hitDice: '1d6', speed: { walk: 40 },
    abilities: { str: 8, dex: 15, con: 11, int: 3, wis: 12, cha: 6 },
    skills: 'Perception +3', senses: 'Passive Perception 13', habitats: ['grassland', 'desert'],
    traits: [{ name: 'Keen Hearing and Smell', text: 'Advantage on Wisdom (Perception) checks that use hearing or smell.' }, { name: 'Pack Tactics', text: 'Advantage on attack rolls against a creature if an ally of this creature is within 5 feet of it and not Incapacitated.' }],
    actions: [
      { name: 'Bite', toHit: 1, damage: '1d4 - 1 Piercing', text: 'Melee, reach 5 ft.' },
    ],
  },
  {
    id: 'killer-whale-2014', name: 'Killer Whale (2014)', source: 'mm2014', size: 'huge', type: 'Beast', cr: 3,
    ac: 12, hp: 90, hitDice: '12d12 + 12', speed: { walk: 0, swim: 60 },
    abilities: { str: 19, dex: 10, con: 13, int: 3, wis: 12, cha: 7 },
    skills: 'Perception +3', senses: 'Blindsight 120 ft., Passive Perception 13', habitats: ['underwater'],
    traits: [{ name: 'Echolocation', text: 'Its Blindsight does not work while it is Deafened.' }, { name: 'Hold Breath', text: 'Can hold its breath for 30 minutes.' }, { name: 'Keen Hearing', text: 'Advantage on Wisdom (Perception) checks that use hearing.' }],
    actions: [
      { name: 'Bite', toHit: 6, damage: '5d6 + 4 Piercing', text: 'Melee, reach 5 ft.' },
    ],
  },
  {
    id: 'lion-2014', name: 'Lion (2014)', source: 'mm2014', size: 'large', type: 'Beast', cr: 1,
    ac: 12, hp: 26, hitDice: '4d10 + 4', speed: { walk: 50 },
    abilities: { str: 17, dex: 15, con: 13, int: 3, wis: 12, cha: 8 },
    skills: 'Perception +3, Stealth +6', senses: 'Passive Perception 13', habitats: ['mountain', 'grassland', 'hill', 'desert'],
    traits: [{ name: 'Keen Smell', text: 'Advantage on Wisdom (Perception) checks that use smell.' }, { name: 'Pack Tactics', text: 'Advantage on attack rolls against a creature if an ally of this creature is within 5 feet of it and not Incapacitated.' }, { name: 'Pounce', text: 'Moving at least 20 feet straight at a creature and then hitting it with a Claw attack on the same turn forces a DC 13 Strength save; on a failure the target has the Prone condition. Against a Prone target it can then make a Bite attack as a Bonus Action.' }, { name: 'Running Leap', text: 'After a 10-foot running start, it can long jump up to 25 feet.' }],
    actions: [
      { name: 'Bite', toHit: 5, damage: '1d8 + 3 Piercing', text: 'Melee, reach 5 ft.' },
      { name: 'Claw', toHit: 5, damage: '1d6 + 3 Slashing', text: 'Melee, reach 5 ft.' },
    ],
  },
  {
    id: 'lizard-2014', name: 'Lizard (2014)', source: 'mm2014', size: 'tiny', type: 'Beast', cr: 0,
    ac: 10, hp: 2, hitDice: '1d4', speed: { walk: 20, climb: 20 },
    abilities: { str: 2, dex: 11, con: 10, int: 1, wis: 8, cha: 3 },
    senses: 'Darkvision 30 ft., Passive Perception 9', habitats: ['desert', 'forest', 'grassland', 'swamp'],
    actions: [
      { name: 'Bite', toHit: 0, damage: '1 Piercing', text: 'Melee, reach 5 ft.' },
    ],
  },
  {
    id: 'allosaurus-2014', name: 'Allosaurus (2014)', source: 'mm2014', size: 'large', type: 'Beast', cr: 2,
    ac: 13, hp: 51, hitDice: '6d10 + 18', speed: { walk: 60 },
    abilities: { str: 19, dex: 13, con: 17, int: 2, wis: 12, cha: 5 },
    skills: 'Perception +5', senses: 'Passive Perception 15', habitats: ['grassland'],
    traits: [{ name: 'Pounce', text: 'Moving at least 30 feet straight at a creature and then hitting it with a Claw attack on the same turn forces a DC 13 Strength save; on a failure the target has the Prone condition. Against a Prone target it can then make a Bite attack as a Bonus Action.' }],
    actions: [
      { name: 'Bite', toHit: 6, damage: '2d10 + 4 Piercing', text: 'Melee, reach 5 ft.' },
      { name: 'Claw', toHit: 6, damage: '1d8 + 4 Slashing', text: 'Melee, reach 5 ft.' },
    ],
  },
  {
    id: 'ankylosaurus-2014', name: 'Ankylosaurus (2014)', source: 'mm2014', size: 'huge', type: 'Beast', cr: 3,
    ac: 15, hp: 68, hitDice: '8d12 + 16', speed: { walk: 30 },
    abilities: { str: 19, dex: 11, con: 15, int: 2, wis: 12, cha: 5 },
    senses: 'Passive Perception 11', habitats: ['grassland'],
    actions: [
      { name: 'Tail', toHit: 7, damage: '4d6 + 4 Bludgeoning', text: 'Melee, reach 10 ft. A creature hit must make a DC 14 Strength save or have the Prone condition.' },
    ],
  },
  {
    id: 'cave-bear', name: 'Cave Bear', source: 'mm2014', size: 'large', type: 'Beast', cr: 2,
    ac: 12, hp: 42, hitDice: '5d10 + 15', speed: { walk: 40, swim: 30 },
    abilities: { str: 20, dex: 10, con: 16, int: 2, wis: 13, cha: 7 },
    skills: 'Perception +3', senses: 'Darkvision 60 ft., Passive Perception 13', habitats: ['forest', 'underdark'],
    traits: [{ name: 'Keen Smell', text: 'Advantage on Wisdom (Perception) checks that use smell.' }],
    actions: [
      { name: 'Multiattack', text: 'One Bite and one Claws attack.' },
      { name: 'Bite', toHit: 7, damage: '1d8 + 5 Piercing', text: 'Melee, reach 5 ft.' },
      { name: 'Claws', toHit: 7, damage: '2d6 + 5 Slashing', text: 'Melee, reach 5 ft.' },
    ],
  },
  {
    id: 'aurochs', name: 'Aurochs', source: 'mpmm2014', size: 'large', type: 'Beast', cr: 2,
    ac: 11, hp: 38, hitDice: '4d10 + 16', speed: { walk: 50 },
    abilities: { str: 20, dex: 10, con: 19, int: 2, wis: 12, cha: 5 },
    senses: 'Passive Perception 11', habitats: ['grassland', 'hill', 'mountain'],
    actions: [
      { name: 'Gore', toHit: 7, damage: '2d8 + 5 Piercing', text: 'Melee, reach 5 ft. If it moved at least 20 feet straight toward the target right before the hit, the target takes an extra 2d8 Piercing damage and, if it is a creature, must succeed on a DC 15 Strength save or have the Prone condition.' },
    ],
  },
  {
    id: 'brontosaurus', name: 'Brontosaurus', source: 'mpmm2014', size: 'gargantuan', type: 'Beast', cr: 5,
    ac: 15, hp: 121, hitDice: '9d20 + 27', speed: { walk: 30 },
    abilities: { str: 21, dex: 9, con: 17, int: 2, wis: 10, cha: 7 },
    saves: 'CON +6', senses: 'Passive Perception 10', habitats: ['forest', 'grassland'],
    actions: [
      { name: 'Stomp', toHit: 8, damage: '5d8 + 5 Bludgeoning', text: 'Melee, reach 20 ft. The target must make a DC 14 Strength save or have the Prone condition.' },
      { name: 'Tail', toHit: 8, damage: '6d8 + 5 Bludgeoning', text: 'Melee, reach 20 ft.' },
    ],
  },
  {
    id: 'deep-rothe', name: 'Deep Rothé', source: 'mpmm2014', size: 'medium', type: 'Beast', cr: 0.25,
    ac: 10, hp: 13, hitDice: '2d8 + 4', speed: { walk: 30 },
    abilities: { str: 18, dex: 10, con: 14, int: 2, wis: 10, cha: 4 },
    senses: 'Darkvision 60 ft., Passive Perception 10', habitats: ['underdark'],
    traits: [{ name: 'Beast of Burden', text: 'Counts as one size larger when working out its carrying capacity.' }],
    actions: [
      { name: 'Gore', toHit: 6, damage: '1d6 + 4 Piercing', text: 'Melee, reach 5 ft. If it moved at least 20 feet straight toward the target right before the hit, the target takes an extra 2d6 Piercing damage.' },
    ],
  },
  {
    id: 'deinonychus', name: 'Deinonychus', source: 'mpmm2014', size: 'medium', type: 'Beast', cr: 1,
    ac: 13, hp: 26, hitDice: '4d8 + 8', speed: { walk: 40 },
    abilities: { str: 15, dex: 15, con: 14, int: 4, wis: 12, cha: 6 },
    skills: 'Perception +3', senses: 'Passive Perception 13', habitats: ['forest', 'grassland', 'hill'],
    traits: [{ name: 'Pounce', text: 'Moving at least 20 feet straight at a creature and then hitting it with a Claw attack on the same turn forces a DC 12 Strength save; on a failure the target has the Prone condition. Against a Prone target it can then make a Bite attack as a Bonus Action.' }],
    actions: [
      { name: 'Multiattack', text: 'One Bite and two Claw attacks.' },
      { name: 'Bite', toHit: 4, damage: '1d8 + 2 Piercing', text: 'Melee, reach 5 ft.' },
      { name: 'Claw', toHit: 4, damage: '1d8 + 2 Slashing', text: 'Melee, reach 5 ft.' },
    ],
  },
  {
    id: 'dimetrodon', name: 'Dimetrodon', source: 'mpmm2014', size: 'medium', type: 'Beast', cr: 0.25,
    ac: 12, hp: 19, hitDice: '3d8 + 6', speed: { walk: 30, swim: 20 },
    abilities: { str: 14, dex: 10, con: 15, int: 2, wis: 10, cha: 5 },
    skills: 'Perception +2', senses: 'Passive Perception 12', habitats: ['coastal', 'swamp'],
    actions: [
      { name: 'Bite', toHit: 4, damage: '2d6 + 2 Piercing', text: 'Melee, reach 5 ft.' },
    ],
  },
  {
    id: 'dolphin', name: 'Dolphin', source: 'mpmm2014', size: 'medium', type: 'Beast', cr: 0.125,
    ac: 12, hp: 11, hitDice: '2d8 + 2', speed: { walk: 0, swim: 60 },
    abilities: { str: 14, dex: 13, con: 13, int: 6, wis: 12, cha: 7 },
    skills: 'Perception +3', senses: 'Blindsight 60 ft., Passive Perception 13', habitats: ['coastal', 'underwater'],
    traits: [{ name: 'Hold Breath', text: 'Can hold its breath for 20 minutes.' }],
    actions: [
      { name: 'Slam', toHit: 4, damage: '1d6 + 2 Bludgeoning', text: 'Melee, reach 5 ft. If it moved at least 30 feet straight toward the target right before the hit, the target takes an extra 1d6 Bludgeoning damage.' },
    ],
  },
  {
    id: 'hadrosaurus', name: 'Hadrosaurus', source: 'mpmm2014', size: 'large', type: 'Beast', cr: 0.25,
    ac: 11, hp: 19, hitDice: '3d10 + 3', speed: { walk: 40 },
    abilities: { str: 15, dex: 10, con: 13, int: 2, wis: 10, cha: 5 },
    skills: 'Perception +2', senses: 'Passive Perception 12', habitats: ['grassland', 'swamp'],
    actions: [
      { name: 'Tail', toHit: 4, damage: '1d10 + 2 Bludgeoning', text: 'Melee, reach 5 ft.' },
    ],
  },
  {
    id: 'cow', name: 'Cow', source: 'mpmm2014', size: 'large', type: 'Beast', cr: 0.25,
    ac: 10, hp: 15, hitDice: '2d10 + 4', speed: { walk: 30 },
    abilities: { str: 18, dex: 10, con: 14, int: 2, wis: 10, cha: 4 },
    senses: 'Passive Perception 10', habitats: ['grassland'],
    traits: [{ name: 'Charge', text: 'Moving at least 20 feet straight at a target and then hitting it with a Gore attack on the same turn adds 2d6 Piercing damage.' }],
    actions: [
      { name: 'Gore', toHit: 6, damage: '1d6 + 4 Piercing', text: 'Melee, reach 5 ft.' },
    ],
  },
  {
    id: 'almiraj', name: 'Almiraj', source: 'adv2014', size: 'small', type: 'Beast', cr: 0,
    ac: 13, hp: 3, hitDice: '1d6', speed: { walk: 50 },
    abilities: { str: 2, dex: 16, con: 10, int: 2, wis: 14, cha: 10 },
    skills: 'Perception +4, Stealth +5', senses: 'Darkvision 30 ft., Passive Perception 14', habitats: ['forest', 'grassland'],
    traits: [{ name: 'Keen Senses', text: 'Advantage on Wisdom (Perception) checks that use hearing or sight.' }, { name: 'Familiar', text: 'With the DM\'s approval, Find Familiar can call an almiraj.' }],
    actions: [
      { name: 'Horn', toHit: 5, damage: '1d4 + 3 Piercing', text: 'Melee, reach 5 ft.' },
    ],
  },
  {
    id: 'flying-monkey', name: 'Flying Monkey', source: 'adv2014', size: 'small', type: 'Beast', cr: 0,
    ac: 12, hp: 3, hitDice: '1d6', speed: { walk: 30, climb: 20, fly: 30 },
    abilities: { str: 8, dex: 14, con: 11, int: 5, wis: 12, cha: 6 },
    senses: 'Passive Perception 11', habitats: ['forest'],
    traits: [{ name: 'Pack Tactics', text: 'Advantage on attack rolls against a creature if an ally of this creature is within 5 feet of it and not Incapacitated.' }, { name: 'Familiar', text: 'With the DM\'s approval, Find Familiar can call a flying monkey.' }],
    actions: [
      { name: 'Bite', toHit: 1, damage: '1d4 - 1 Piercing', text: 'Melee, reach 5 ft.' },
    ],
  },
  {
    id: 'giant-snapping-turtle', name: 'Giant Snapping Turtle', source: 'adv2014', size: 'large', type: 'Beast', cr: 3,
    ac: 17, hp: 75, hitDice: '10d10 + 20', speed: { walk: 30, swim: 40 },
    abilities: { str: 19, dex: 10, con: 14, int: 2, wis: 12, cha: 5 },
    senses: 'Darkvision 60 ft., Passive Perception 11', habitats: ['coastal', 'swamp'],
    traits: [{ name: 'Amphibious', text: 'Can breathe both air and water.' }, { name: 'Stable', text: 'When an effect would knock it Prone, it can make a DC 10 Constitution save to stay upright. A Prone turtle lies on its back; to get up it must succeed on a DC 10 Dexterity check on its turn and then spend all its movement for that turn.' }],
    actions: [
      { name: 'Bite', toHit: 6, damage: '4d6 + 4 Slashing', text: 'Melee, reach 5 ft.' },
    ],
  },
  {
    id: 'jaculi', name: 'Jaculi', source: 'adv2014', size: 'large', type: 'Beast', cr: 0.5,
    ac: 14, hp: 16, hitDice: '3d10', speed: { walk: 30, climb: 20 },
    abilities: { str: 15, dex: 14, con: 11, int: 2, wis: 8, cha: 3 },
    skills: 'Athletics +4, Perception +1, Stealth +4', senses: 'Blindsight 30 ft., Passive Perception 11', habitats: ['forest', 'desert'],
    traits: [{ name: 'Camouflage', text: 'Advantage on Dexterity (Stealth) checks made to hide.' }, { name: 'Keen Smell', text: 'Advantage on Wisdom (Perception) checks that use smell.' }],
    actions: [
      { name: 'Bite', toHit: 4, damage: '2d6 + 2 Piercing', text: 'Melee, reach 5 ft.' },
      { name: 'Spring', text: 'It leaps up to 30 feet in a straight line and makes a Bite attack against a target within reach, with Advantage if it leapt at least 10 feet. On a hit the Bite deals an extra 2d6 Piercing damage.' },
    ],
  },
  {
    id: 'hulking-crab', name: 'Hulking Crab', source: 'adv2014', size: 'huge', type: 'Beast', cr: 5,
    ac: 17, hp: 76, hitDice: '8d12 + 24', speed: { walk: 20, swim: 30 },
    abilities: { str: 19, dex: 8, con: 16, int: 3, wis: 11, cha: 3 },
    skills: 'Stealth +2', senses: 'Blindsight 30 ft., Passive Perception 10', habitats: ['coastal'],
    traits: [{ name: 'Amphibious', text: 'Can breathe both air and water.' }, { name: 'Shell Camouflage', text: 'While it stays still with its eyes and pincers tucked in, it looks like a natural rock formation or a heap of debris. A creature within 30 feet can spot what it really is with a DC 15 Intelligence (Nature) check.' }],
    actions: [
      { name: 'Multiattack', text: 'Two Claw attacks.' },
      { name: 'Claw', toHit: 7, damage: '3d10 + 4 Bludgeoning', text: 'Melee, reach 10 ft. The target is Grappled (escape DC 15). It has two claws; each can grapple one target.' },
    ],
  },
  {
    id: 'giant-coral-snake', name: 'Giant Coral Snake', source: 'adv2014', size: 'large', type: 'Beast', cr: 4,
    ac: 13, hp: 90, hitDice: '12d10 + 24', speed: { walk: 30, swim: 30 },
    abilities: { str: 12, dex: 16, con: 14, int: 2, wis: 10, cha: 3 },
    skills: 'Perception +2', senses: 'Blindsight 10 ft., Passive Perception 12', habitats: ['coastal', 'underwater'],
    actions: [
      { name: 'Bite', toHit: 5, damage: '2d4 + 3 Piercing', text: 'Melee, reach 5 ft. The target must succeed on a DC 12 Constitution save or be Stunned until the end of its next turn; on that failure it also starts hallucinating and gains a random short-term madness that lasts 10 minutes.' },
    ],
  },
  {
    id: 'giant-sea-eel', name: 'Giant Sea Eel', source: 'adv2014', size: 'large', type: 'Beast', cr: 0.5,
    ac: 14, hp: 19, hitDice: '3d10 + 3', speed: { walk: 0, swim: 40 },
    abilities: { str: 11, dex: 14, con: 12, int: 7, wis: 10, cha: 7 },
    saves: 'DEX +4', skills: 'Perception +2, Stealth +4', senses: 'Darkvision 60 ft., Passive Perception 12', habitats: ['underwater'],
    traits: [{ name: 'Water Breathing', text: 'Breathes only underwater.' }],
    actions: [
      { name: 'Bite', toHit: 4, damage: '2d10 + 2 Piercing', text: 'Melee, reach 5 ft.' },
    ],
  },
  {
    id: 'fox', name: 'Fox', source: 'adv2014', size: 'tiny', type: 'Beast', cr: 0,
    ac: 13, hp: 2, hitDice: '1d4', speed: { walk: 30, burrow: 5 },
    abilities: { str: 2, dex: 16, con: 11, int: 3, wis: 12, cha: 6 },
    skills: 'Perception +3, Stealth +5', senses: 'Darkvision 60 ft., Passive Perception 13', habitats: ['arctic', 'forest', 'grassland'],
    traits: [{ name: 'Keen Hearing', text: 'Advantage on Wisdom (Perception) checks that use hearing.' }],
    actions: [
      { name: 'Bite', toHit: 5, damage: '1 Piercing', text: 'Melee, reach 5 ft.' },
    ],
  },
  {
    id: 'hare', name: 'Hare', source: 'adv2014', size: 'tiny', type: 'Beast', cr: 0,
    ac: 13, hp: 1, hitDice: '1d4 - 1', speed: { walk: 20, burrow: 5 },
    abilities: { str: 1, dex: 17, con: 9, int: 2, wis: 11, cha: 4 },
    skills: 'Perception +2, Stealth +5', senses: 'Passive Perception 12', habitats: ['arctic', 'forest', 'grassland'],
    traits: [{ name: 'Escape', text: 'Can take the Dash, Disengage or Hide action as a Bonus Action on each of its turns.' }],
    actions: [],
  },
  {
    id: 'giant-walrus', name: 'Giant Walrus', source: 'adv2014', size: 'huge', type: 'Beast', cr: 4,
    ac: 9, hp: 85, hitDice: '9d12 + 27', speed: { walk: 20, swim: 40 },
    abilities: { str: 22, dex: 9, con: 16, int: 3, wis: 11, cha: 4 },
    senses: 'Darkvision 60 ft., Passive Perception 10', habitats: ['arctic', 'coastal'],
    traits: [{ name: 'Hold Breath', text: 'Can hold its breath for 30 minutes.' }],
    actions: [
      { name: 'Multiattack', text: 'One Body Flop and one Tusks attack.' },
      { name: 'Body Flop', toHit: 8, damage: '2d8 + 6 Bludgeoning', text: 'Melee, reach 5 ft.' },
      { name: 'Tusks', toHit: 8, damage: '3d6 + 6 Piercing', text: 'Melee, reach 5 ft.' },
    ],
  },
  {
    id: 'knucklehead-trout', name: 'Knucklehead Trout', source: 'adv2014', size: 'small', type: 'Beast', cr: 0,
    ac: 12, hp: 7, hitDice: '2d6', speed: { walk: 0, swim: 30 },
    abilities: { str: 14, dex: 14, con: 11, int: 1, wis: 6, cha: 1 },
    senses: 'Darkvision 60 ft., Passive Perception 8', habitats: ['arctic', 'underwater'],
    traits: [{ name: 'Water Breathing', text: 'Breathes only underwater.' }],
    actions: [
      { name: 'Bite', toHit: 4, damage: '1d4 + 2 Piercing', text: 'Melee, reach 5 ft.' },
      { name: 'Tail', toHit: 4, damage: '1d4 + 2 Bludgeoning', text: 'Melee, reach 5 ft.' },
    ],
  },
  {
    id: 'giant-crayfish', name: 'Giant Crayfish', source: 'adv2014', size: 'large', type: 'Beast', cr: 2,
    ac: 15, hp: 45, hitDice: '7d10 + 7', speed: { walk: 30, swim: 30 },
    abilities: { str: 15, dex: 13, con: 13, int: 1, wis: 9, cha: 3 },
    skills: 'Stealth +3', senses: 'Blindsight 30 ft., Passive Perception 9', habitats: ['swamp', 'underwater'],
    traits: [{ name: 'Amphibious', text: 'Can breathe both air and water.' }],
    actions: [
      { name: 'Multiattack', text: 'Two Claw attacks.' },
      { name: 'Claw', toHit: 4, damage: '1d10 + 2 Bludgeoning', text: 'Melee, reach 5 ft. The target is Grappled (escape DC 12). It has two claws; each can grapple one target.' },
    ],
  },
  {
    id: 'giant-lightning-eel', name: 'Giant Lightning Eel', source: 'adv2014', size: 'large', type: 'Beast', cr: 3,
    ac: 13, hp: 42, hitDice: '5d10 + 15', speed: { walk: 5, swim: 30 },
    abilities: { str: 11, dex: 17, con: 16, int: 2, wis: 12, cha: 3 },
    senses: 'Blindsight 60 ft., Passive Perception 11', habitats: ['underwater', 'underdark'],
    traits: [{ name: 'Lightning Resistance', text: 'Resistance to Lightning damage.' }, { name: 'Water Breathing', text: 'Breathes only underwater.' }],
    actions: [
      { name: 'Multiattack', text: 'Two Bite attacks.' },
      { name: 'Bite', toHit: 5, damage: '2d6 + 3 Piercing plus 1d8 Lightning', text: 'Melee, reach 5 ft.' },
      { name: 'Lightning Jolt (Recharge 5–6)', text: 'Out of water it targets one creature it touches within 5 feet; in water, every creature within 15 feet of it. Each makes a DC 12 Constitution save: on a failure it takes 3d8 Lightning damage and, if it took any of this damage, is Stunned until the end of the eel\'s next turn. On a success, half damage and no stun.' },
    ],
  },
  {
    id: 'giant-subterranean-lizard', name: 'Giant Subterranean Lizard', source: 'adv2014', size: 'huge', type: 'Beast', cr: 4,
    ac: 14, hp: 66, hitDice: '7d12 + 21', speed: { walk: 30, swim: 50 },
    abilities: { str: 21, dex: 9, con: 17, int: 2, wis: 10, cha: 7 },
    skills: 'Stealth +3', senses: 'Passive Perception 10', habitats: ['underdark'],
    actions: [
      { name: 'Multiattack', text: 'One Bite and one Tail attack; Swallow can replace one of them.' },
      { name: 'Bite', toHit: 7, damage: '2d10 + 5 Piercing', text: 'Melee, reach 5 ft. The target is Grappled (escape DC 15). Until the grapple ends it is Restrained and the lizard can\'t use this attack on another target.' },
      { name: 'Tail', toHit: 7, damage: '2d6 + 5 Bludgeoning', text: 'Melee, reach 10 ft. Only against a target the lizard isn\'t grappling. A creature hit must make a DC 15 Strength save or have the Prone condition.' },
      { name: 'Swallow', toHit: 7, damage: '2d10 + 5 Piercing', text: 'Melee, reach 5 ft. Only against a Medium or smaller creature the lizard is grappling. On a hit the target is swallowed and the grapple ends. A swallowed creature is Blinded and Restrained, has Total Cover from outside, and takes 3d6 Acid damage at the start of each of the lizard\'s turns. Only one creature can be swallowed at a time. If the lizard dies, the creature can crawl out using 10 feet of movement and is Prone.' },
    ],
  },
  {
    id: 'huge-giant-crab', name: 'Huge Giant Crab', source: 'adv2014', size: 'huge', type: 'Beast', cr: 8,
    ac: 15, hp: 161, hitDice: '14d12 + 70', speed: { walk: 30, swim: 30 },
    abilities: { str: 20, dex: 15, con: 20, int: 1, wis: 9, cha: 3 },
    skills: 'Stealth +5', senses: 'Blindsight 30 ft., Passive Perception 9', habitats: ['coastal'],
    traits: [{ name: 'Banded Claw', text: 'A rune-marked copper band on one claw makes it immune to the Charmed, Frightened and Paralyzed conditions. The band\'s magic works only for this crab.' }, { name: 'Amphibious', text: 'Can breathe both air and water.' }],
    actions: [
      { name: 'Claw', toHit: 9, damage: '4d10 + 5 Bludgeoning', text: 'Melee, reach 10 ft. The target is Grappled (escape DC 14). It has two claws; each can grapple one target.' },
    ],
  },
  {
    id: 'giant-riding-lizard', name: 'Giant Riding Lizard', source: 'adv2014', size: 'large', type: 'Beast', cr: 0.25,
    ac: 12, hp: 19, hitDice: '3d10 + 3', speed: { walk: 30, climb: 30 },
    abilities: { str: 15, dex: 12, con: 13, int: 2, wis: 10, cha: 5 },
    senses: 'Darkvision 30 ft., Passive Perception 10', habitats: ['underdark'],
    traits: [{ name: 'Spider Climb', text: 'Climbs difficult surfaces, even upside down on ceilings, with no ability check.' }],
    actions: [
      { name: 'Bite', toHit: 4, damage: '1d8 + 2 Piercing', text: 'Melee, reach 5 ft.' },
    ],
  },
  {
    id: 'giant-canary', name: 'Giant Canary', source: 'ftd2014', size: 'large', type: 'Beast', cr: 0.5,
    ac: 12, hp: 26, hitDice: '4d10 + 4', speed: { walk: 30, fly: 60 },
    abilities: { str: 10, dex: 14, con: 12, int: 2, wis: 10, cha: 6 },
    senses: 'Passive Perception 10', habitats: ['forest', 'grassland'],
    actions: [
      { name: 'Peck', toHit: 4, damage: '1d10 + 2 Piercing', text: 'Melee, reach 5 ft.' },
    ],
  },
  {
    id: 'giant-dragonfly', name: 'Giant Dragonfly', source: 'wbtw2014', size: 'large', type: 'Beast', cr: 0.5,
    ac: 16, hp: 22, hitDice: '4d10', speed: { walk: 10, fly: 60 },
    abilities: { str: 15, dex: 18, con: 11, int: 3, wis: 10, cha: 3 },
    senses: 'Passive Perception 10', habitats: ['planar', 'swamp'],
    traits: [{ name: 'Drone', text: 'Its beating wings make a loud drone that can be heard up to 120 feet away.' }],
    actions: [
      { name: 'Bite', toHit: 6, damage: '1d4 + 4 Piercing', text: 'Melee, reach 5 ft.' },
    ],
    reactions: [{ name: 'Uncanny Dodge', text: 'When an attacker it can see hits it, it halves the attack\'s damage.' }],
  },
  {
    id: 'giant-snail', name: 'Giant Snail', source: 'wbtw2014', size: 'large', type: 'Beast', cr: 0.25,
    ac: 11, hp: 22, hitDice: '4d10', speed: { walk: 10, climb: 10 },
    abilities: { str: 15, dex: 3, con: 11, int: 3, wis: 10, cha: 3 },
    senses: 'Darkvision 60 ft., Passive Perception 10', habitats: ['planar', 'forest'],
    traits: [{ name: 'Salt Osmosis', text: 'It takes 1d4 Necrotic damage when it starts its turn touching a pound or more of salt. Someone can use an action to sprinkle a pound of salt on it: 1d4 Necrotic damage at once and another 1d4 at the start of its next turn, unless it has withdrawn into its shell.' }],
    actions: [
      { name: 'Slam', toHit: 4, damage: '1d6 + 2 Bludgeoning', text: 'Melee, reach 5 ft.' },
      { name: 'Shell Defense', text: 'It pulls into its shell and gains +4 AC until it comes out, which it can do as a Bonus Action on its turn.' },
    ],
  },
  {
    id: 'giant-swan', name: 'Giant Swan', source: 'wbtw2014', size: 'large', type: 'Beast', cr: 1,
    ac: 13, hp: 26, hitDice: '4d10 + 4', speed: { walk: 10, fly: 80 },
    abilities: { str: 16, dex: 17, con: 13, int: 8, wis: 14, cha: 10 },
    skills: 'Perception +4', senses: 'Passive Perception 14', languages: 'Auran; Common', habitats: ['planar', 'coastal'],
    traits: [{ name: 'Keen Sight', text: 'Advantage on Wisdom (Perception) checks that use sight.' }],
    actions: [
      { name: 'Multiattack', text: 'Two Beak attacks.' },
      { name: 'Beak', toHit: 5, damage: '1d6 + 3 Piercing', text: 'Melee, reach 5 ft.' },
    ],
  },
  {
    id: 'bristled-moorbounder', name: 'Bristled Moorbounder', source: 'egw2014', size: 'large', type: 'Beast', cr: 3,
    ac: 15, hp: 52, hitDice: '7d10 + 14', speed: { walk: 70 },
    abilities: { str: 18, dex: 14, con: 14, int: 2, wis: 13, cha: 5 },
    senses: 'Darkvision 60 ft., Passive Perception 11', habitats: ['grassland', 'hill'],
    traits: [{ name: 'Bladed Hide', text: 'At the start of each of its turns, any creature grappling it takes 2d4 Piercing damage.' }, { name: 'Standing Leap', text: 'Long jumps up to 40 feet and high jumps up to 20 feet, with or without a running start.' }],
    actions: [
      { name: 'Multiattack', text: 'One Blades and one Claws attack.' },
      { name: 'Blades', toHit: 6, damage: '2d6 + 4 Slashing', text: 'Melee, reach 5 ft.' },
      { name: 'Claws', toHit: 6, damage: '4d4 + 4 Slashing', text: 'Melee, reach 5 ft.' },
    ],
  },
  {
    id: 'clawfoot', name: 'Clawfoot', source: 'erlw2014', size: 'medium', type: 'Beast', cr: 1,
    ac: 13, hp: 19, hitDice: '3d8 + 6', speed: { walk: 40 },
    abilities: { str: 12, dex: 16, con: 14, int: 4, wis: 12, cha: 10 },
    skills: 'Perception +3, Stealth +5', senses: 'Passive Perception 13', habitats: ['forest', 'grassland'],
    traits: [{ name: 'Pack Tactics', text: 'Advantage on attack rolls against a creature if an ally of this creature is within 5 feet of it and not Incapacitated.' }, { name: 'Pounce', text: 'Moving at least 20 feet straight at a creature and then hitting it with a Claw attack on the same turn forces a DC 11 Strength save; on a failure the target has the Prone condition. Against a Prone target it can then make a Bite attack as a Bonus Action.' }],
    actions: [
      { name: 'Multiattack', text: 'One Bite and one Claws attack.' },
      { name: 'Bite', toHit: 5, damage: '1d8 + 3 Piercing', text: 'Melee, reach 5 ft.' },
      { name: 'Claws', toHit: 5, damage: '1d8 + 3 Slashing', text: 'Melee, reach 5 ft.' },
    ],
  },
  {
    id: 'fastieth', name: 'Fastieth', source: 'erlw2014', size: 'medium', type: 'Beast', cr: 0.25,
    ac: 14, hp: 9, hitDice: '2d8', speed: { walk: 50 },
    abilities: { str: 12, dex: 18, con: 10, int: 4, wis: 11, cha: 4 },
    senses: 'Passive Perception 10', habitats: ['forest', 'grassland'],
    actions: [
      { name: 'Bite', toHit: 6, damage: '1d8 + 4 Piercing', text: 'Melee, reach 5 ft.' },
    ],
    bonusActions: [{ name: 'Quickness (Recharge 5–6)', text: 'It takes the Dodge action.' }],
  },
  {
    id: 'giant-space-hamster', name: 'Giant Space Hamster', source: 'sais2014', size: 'large', type: 'Beast', cr: 0.25,
    ac: 11, hp: 22, hitDice: '4d10', speed: { walk: 30, burrow: 10 },
    abilities: { str: 14, dex: 12, con: 10, int: 2, wis: 12, cha: 4 },
    senses: 'Passive Perception 11', habitats: ['planar'],
    actions: [
      { name: 'Bite', toHit: 4, damage: '2d4 + 2 Piercing', text: 'Melee, reach 5 ft.' },
    ],
  },
];
