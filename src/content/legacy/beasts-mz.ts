import type { BeastDef } from '../types';

/**
 * 2014 Beasts M–Z, plus swarms of beasts: Monster Manual / SRD 5.1, Volo's and Monsters of the Multiverse, and adventure and
 * setting books. Numbers follow the source stat blocks; all text is in our own words. Creatures that
 * also exist in the 2024 rules carry a '-2014' id and a "(2014)" name.
 */
export const BEASTS_2014_MZ: BeastDef[] = [
  {
    id: 'mammoth-2014', name: 'Mammoth (2014)', source: 'mm2014', size: 'huge', type: 'Beast', cr: 6,
    ac: 13, hp: 126, hitDice: '11d12 + 55', speed: { walk: 40 },
    abilities: { str: 24, dex: 9, con: 21, int: 3, wis: 11, cha: 6 },
    senses: 'Passive Perception 10', habitats: ['arctic'],
    traits: [{ name: 'Trampling Charge', text: 'Moving at least 20 feet straight at a creature and then hitting it with a Gore attack on the same turn forces a DC 18 Strength save; on a failure the target has the Prone condition. Against a Prone target it can then make a Stomp attack as a Bonus Action.' }],
    actions: [
      { name: 'Gore', toHit: 10, damage: '4d8 + 7 Piercing', text: 'Melee, reach 10 ft.' },
      { name: 'Stomp', toHit: 10, damage: '4d10 + 7 Bludgeoning', text: 'Melee, reach 5 ft. Only against a Prone creature.' },
    ],
  },
  {
    id: 'mastiff-2014', name: 'Mastiff (2014)', source: 'mm2014', size: 'medium', type: 'Beast', cr: 0.125,
    ac: 12, hp: 5, hitDice: '1d8 + 1', speed: { walk: 40 },
    abilities: { str: 13, dex: 14, con: 12, int: 3, wis: 12, cha: 7 },
    skills: 'Perception +3', senses: 'Passive Perception 13', habitats: ['forest', 'hill', 'urban'],
    traits: [{ name: 'Keen Hearing and Smell', text: 'Advantage on Wisdom (Perception) checks that use hearing or smell.' }],
    actions: [
      { name: 'Bite', toHit: 3, damage: '1d6 + 1 Piercing', text: 'Melee, reach 5 ft. A creature hit must make a DC 11 Strength save or have the Prone condition.' },
    ],
  },
  {
    id: 'mule-2014', name: 'Mule (2014)', source: 'mm2014', size: 'medium', type: 'Beast', cr: 0.125,
    ac: 10, hp: 11, hitDice: '2d8 + 2', speed: { walk: 40 },
    abilities: { str: 14, dex: 10, con: 13, int: 2, wis: 10, cha: 5 },
    senses: 'Passive Perception 10', habitats: ['hill', 'urban', 'desert'],
    traits: [{ name: 'Beast of Burden', text: 'Counts as a Large animal when working out its carrying capacity.' }, { name: 'Sure-Footed', text: 'Advantage on Strength and Dexterity saves against effects that would knock it Prone.' }],
    actions: [
      { name: 'Hooves', toHit: 2, damage: '1d4 + 2 Bludgeoning', text: 'Melee, reach 5 ft.' },
    ],
  },
  {
    id: 'octopus-2014', name: 'Octopus (2014)', source: 'mm2014', size: 'small', type: 'Beast', cr: 0,
    ac: 12, hp: 3, hitDice: '1d6', speed: { walk: 5, swim: 30 },
    abilities: { str: 4, dex: 15, con: 11, int: 3, wis: 10, cha: 4 },
    skills: 'Perception +2, Stealth +4', senses: 'Darkvision 30 ft., Passive Perception 12', habitats: ['underwater', 'coastal'],
    traits: [{ name: 'Hold Breath', text: 'Can hold its breath for 30 minutes while out of water.' }, { name: 'Underwater Camouflage', text: 'Advantage on Dexterity (Stealth) checks while underwater.' }, { name: 'Water Breathing', text: 'Breathes only underwater.' }],
    actions: [
      { name: 'Tentacles', toHit: 4, damage: '1 Bludgeoning', text: 'Melee, reach 5 ft. The target is Grappled (escape DC 10). Until the grapple ends the octopus can\'t use its tentacles on another target.' },
      { name: 'Ink Cloud (Recharges after a Short or Long Rest)', text: 'Only underwater. Ink fills a 5-foot radius around the octopus for 1 minute, making the area Heavily Obscured; a strong current can wash it away. Afterward the octopus can Dash as a Bonus Action.' },
    ],
  },
  {
    id: 'owl-2014', name: 'Owl (2014)', source: 'mm2014', size: 'tiny', type: 'Beast', cr: 0,
    ac: 11, hp: 1, hitDice: '1d4 - 1', speed: { walk: 5, fly: 60 },
    abilities: { str: 3, dex: 13, con: 8, int: 2, wis: 12, cha: 7 },
    skills: 'Perception +3, Stealth +3', senses: 'Darkvision 120 ft., Passive Perception 13', habitats: ['forest', 'arctic'],
    traits: [{ name: 'Flyby', text: 'Flying out of an enemy\'s reach does not provoke Opportunity Attacks.' }, { name: 'Keen Hearing and Sight', text: 'Advantage on Wisdom (Perception) checks that use hearing or sight.' }],
    actions: [
      { name: 'Talons', toHit: 3, damage: '1 Slashing', text: 'Melee, reach 5 ft.' },
    ],
  },
  {
    id: 'panther-2014', name: 'Panther (2014)', source: 'mm2014', size: 'medium', type: 'Beast', cr: 0.25,
    ac: 12, hp: 13, hitDice: '3d8', speed: { walk: 50, climb: 40 },
    abilities: { str: 14, dex: 15, con: 10, int: 3, wis: 14, cha: 7 },
    skills: 'Perception +4, Stealth +6', senses: 'Passive Perception 14', habitats: ['grassland', 'forest', 'hill'],
    traits: [{ name: 'Keen Smell', text: 'Advantage on Wisdom (Perception) checks that use smell.' }, { name: 'Pounce', text: 'Moving at least 20 feet straight at a creature and then hitting it with a Claw attack on the same turn forces a DC 12 Strength save; on a failure the target has the Prone condition. Against a Prone target it can then make a Bite attack as a Bonus Action.' }],
    actions: [
      { name: 'Bite', toHit: 4, damage: '1d6 + 2 Piercing', text: 'Melee, reach 5 ft.' },
      { name: 'Claw', toHit: 4, damage: '1d4 + 2 Slashing', text: 'Melee, reach 5 ft.' },
    ],
  },
  {
    id: 'plesiosaurus-2014', name: 'Plesiosaurus (2014)', source: 'mm2014', size: 'large', type: 'Beast', cr: 2,
    ac: 13, hp: 68, hitDice: '8d10 + 24', speed: { walk: 20, swim: 40 },
    abilities: { str: 18, dex: 15, con: 16, int: 2, wis: 12, cha: 5 },
    skills: 'Perception +3, Stealth +4', senses: 'Passive Perception 13', habitats: ['underwater', 'coastal'],
    traits: [{ name: 'Hold Breath', text: 'Can hold its breath for 1 hour.' }],
    actions: [
      { name: 'Bite', toHit: 6, damage: '3d6 + 4 Piercing', text: 'Melee, reach 10 ft.' },
    ],
  },
  {
    id: 'poisonous-snake', name: 'Poisonous Snake', source: 'mm2014', size: 'tiny', type: 'Beast', cr: 0.125,
    ac: 13, hp: 2, hitDice: '1d4', speed: { walk: 30, swim: 30 },
    abilities: { str: 2, dex: 16, con: 11, int: 1, wis: 10, cha: 3 },
    senses: 'Blindsight 10 ft., Passive Perception 10', habitats: ['grassland', 'forest', 'swamp', 'hill', 'desert', 'coastal'],
    actions: [
      { name: 'Bite', toHit: 5, damage: '1 Piercing', text: 'Melee, reach 5 ft. The target makes a DC 10 Constitution save: 2d4 Poison damage on a failure, half on a success.' },
    ],
  },
  {
    id: 'polar-bear-2014', name: 'Polar Bear (2014)', source: 'mm2014', size: 'large', type: 'Beast', cr: 2,
    ac: 12, hp: 42, hitDice: '5d10 + 15', speed: { walk: 40, swim: 30 },
    abilities: { str: 20, dex: 10, con: 16, int: 2, wis: 13, cha: 7 },
    skills: 'Perception +3', senses: 'Passive Perception 13', habitats: ['underdark', 'arctic'],
    traits: [{ name: 'Keen Smell', text: 'Advantage on Wisdom (Perception) checks that use smell.' }],
    actions: [
      { name: 'Multiattack', text: 'One Bite and one Claws attack.' },
      { name: 'Bite', toHit: 7, damage: '1d8 + 5 Piercing', text: 'Melee, reach 5 ft.' },
      { name: 'Claws', toHit: 7, damage: '2d6 + 5 Slashing', text: 'Melee, reach 5 ft.' },
    ],
  },
  {
    id: 'pony-2014', name: 'Pony (2014)', source: 'mm2014', size: 'medium', type: 'Beast', cr: 0.125,
    ac: 10, hp: 11, hitDice: '2d8 + 2', speed: { walk: 40 },
    abilities: { str: 15, dex: 10, con: 13, int: 2, wis: 11, cha: 7 },
    senses: 'Passive Perception 10', habitats: ['urban'],
    actions: [
      { name: 'Hooves', toHit: 4, damage: '2d4 + 2 Bludgeoning', text: 'Melee, reach 5 ft.' },
    ],
  },
  {
    id: 'quipper', name: 'Quipper', source: 'mm2014', size: 'tiny', type: 'Beast', cr: 0,
    ac: 13, hp: 1, hitDice: '1d4 - 1', speed: { walk: 0, swim: 40 },
    abilities: { str: 2, dex: 16, con: 9, int: 1, wis: 7, cha: 2 },
    senses: 'Darkvision 60 ft., Passive Perception 8', habitats: ['underwater'],
    traits: [{ name: 'Blood Frenzy', text: 'Advantage on melee attack rolls against any creature that is missing hit points.' }, { name: 'Water Breathing', text: 'Breathes only underwater.' }],
    actions: [
      { name: 'Bite', toHit: 5, damage: '1 Piercing', text: 'Melee, reach 5 ft.' },
    ],
  },
  {
    id: 'rat-2014', name: 'Rat (2014)', source: 'mm2014', size: 'tiny', type: 'Beast', cr: 0,
    ac: 10, hp: 1, hitDice: '1d4 - 1', speed: { walk: 20 },
    abilities: { str: 2, dex: 11, con: 9, int: 2, wis: 10, cha: 4 },
    senses: 'Darkvision 30 ft., Passive Perception 10', habitats: ['swamp', 'urban'],
    traits: [{ name: 'Keen Smell', text: 'Advantage on Wisdom (Perception) checks that use smell.' }],
    actions: [
      { name: 'Bite', toHit: 0, damage: '1 Piercing', text: 'Melee, reach 5 ft.' },
    ],
  },
  {
    id: 'raven-2014', name: 'Raven (2014)', source: 'mm2014', size: 'tiny', type: 'Beast', cr: 0,
    ac: 12, hp: 1, hitDice: '1d4 - 1', speed: { walk: 10, fly: 50 },
    abilities: { str: 2, dex: 14, con: 8, int: 2, wis: 12, cha: 6 },
    skills: 'Perception +3', senses: 'Passive Perception 13', habitats: ['swamp', 'hill', 'urban'],
    traits: [{ name: 'Mimicry', text: 'Can imitate simple sounds it has heard, like a whisper, a crying baby or an animal\'s chatter. A listener who succeeds on a DC 10 Wisdom (Insight) check knows they are fakes.' }],
    actions: [
      { name: 'Beak', toHit: 4, damage: '1 Piercing', text: 'Melee, reach 5 ft.' },
    ],
  },
  {
    id: 'reef-shark-2014', name: 'Reef Shark (2014)', source: 'mm2014', size: 'medium', type: 'Beast', cr: 0.5,
    ac: 12, hp: 22, hitDice: '4d8 + 4', speed: { walk: 0, swim: 40 },
    abilities: { str: 14, dex: 13, con: 13, int: 1, wis: 10, cha: 4 },
    skills: 'Perception +2', senses: 'Blindsight 30 ft., Passive Perception 12', habitats: ['underwater'],
    traits: [{ name: 'Pack Tactics', text: 'Advantage on attack rolls against a creature if an ally of this creature is within 5 feet of it and not Incapacitated.' }, { name: 'Water Breathing', text: 'Breathes only underwater.' }],
    actions: [
      { name: 'Bite', toHit: 4, damage: '1d8 + 2 Piercing', text: 'Melee, reach 5 ft.' },
    ],
  },
  {
    id: 'rhinoceros-2014', name: 'Rhinoceros (2014)', source: 'mm2014', size: 'large', type: 'Beast', cr: 2,
    ac: 11, hp: 45, hitDice: '6d10 + 12', speed: { walk: 40 },
    abilities: { str: 21, dex: 8, con: 15, int: 2, wis: 12, cha: 6 },
    senses: 'Passive Perception 11', habitats: ['grassland'],
    traits: [{ name: 'Charge', text: 'Moving at least 20 feet straight at a target and then hitting it with a Gore attack on the same turn adds 2d8 Bludgeoning damage. A creature hit this way must make a DC 15 Strength save or have the Prone condition.' }],
    actions: [
      { name: 'Gore', toHit: 7, damage: '2d8 + 5 Bludgeoning', text: 'Melee, reach 5 ft.' },
    ],
  },
  {
    id: 'riding-horse-2014', name: 'Riding Horse (2014)', source: 'mm2014', size: 'large', type: 'Beast', cr: 0.25,
    ac: 10, hp: 13, hitDice: '2d10 + 2', speed: { walk: 60 },
    abilities: { str: 16, dex: 10, con: 12, int: 2, wis: 11, cha: 7 },
    senses: 'Passive Perception 10', habitats: ['grassland', 'urban'],
    actions: [
      { name: 'Hooves', toHit: 5, damage: '2d4 + 3 Bludgeoning', text: 'Melee, reach 5 ft.' },
    ],
  },
  {
    id: 'saber-toothed-tiger-2014', name: 'Saber-Toothed Tiger (2014)', source: 'mm2014', size: 'large', type: 'Beast', cr: 2,
    ac: 12, hp: 52, hitDice: '7d10 + 14', speed: { walk: 40 },
    abilities: { str: 18, dex: 14, con: 15, int: 3, wis: 12, cha: 8 },
    skills: 'Perception +3, Stealth +6', senses: 'Passive Perception 13', habitats: ['mountain', 'arctic'],
    traits: [{ name: 'Keen Smell', text: 'Advantage on Wisdom (Perception) checks that use smell.' }, { name: 'Pounce', text: 'Moving at least 20 feet straight at a creature and then hitting it with a Claw attack on the same turn forces a DC 14 Strength save; on a failure the target has the Prone condition. Against a Prone target it can then make a Bite attack as a Bonus Action.' }],
    actions: [
      { name: 'Bite', toHit: 6, damage: '1d10 + 5 Piercing', text: 'Melee, reach 5 ft.' },
      { name: 'Claw', toHit: 6, damage: '2d6 + 5 Slashing', text: 'Melee, reach 5 ft.' },
    ],
  },
  {
    id: 'scorpion-2014', name: 'Scorpion (2014)', source: 'mm2014', size: 'tiny', type: 'Beast', cr: 0,
    ac: 11, hp: 1, hitDice: '1d4 - 1', speed: { walk: 10 },
    abilities: { str: 2, dex: 11, con: 8, int: 1, wis: 8, cha: 2 },
    senses: 'Blindsight 10 ft., Passive Perception 9', habitats: ['desert'],
    actions: [
      { name: 'Sting', toHit: 2, damage: '1 Piercing', text: 'Melee, reach 5 ft. Targets a creature. The target makes a DC 9 Constitution save: 1d8 Poison damage on a failure, half on a success.' },
    ],
  },
  {
    id: 'sea-horse', name: 'Sea Horse', source: 'mm2014', size: 'tiny', type: 'Beast', cr: 0,
    ac: 11, hp: 1, hitDice: '1d4 - 1', speed: { walk: 0, swim: 20 },
    abilities: { str: 1, dex: 12, con: 8, int: 1, wis: 10, cha: 2 },
    senses: 'Passive Perception 10', habitats: ['underwater'],
    traits: [{ name: 'Water Breathing', text: 'Breathes only underwater.' }],
    actions: [],
  },
  {
    id: 'spider-2014', name: 'Spider (2014)', source: 'mm2014', size: 'tiny', type: 'Beast', cr: 0,
    ac: 12, hp: 1, hitDice: '1d4 - 1', speed: { walk: 20, climb: 20 },
    abilities: { str: 2, dex: 14, con: 8, int: 1, wis: 10, cha: 2 },
    skills: 'Stealth +4', senses: 'Darkvision 30 ft., Passive Perception 10', habitats: ['forest', 'urban', 'underdark'],
    traits: [{ name: 'Spider Climb', text: 'Climbs difficult surfaces, even upside down on ceilings, with no ability check.' }, { name: 'Web Sense', text: 'While touching a web, it knows exactly where every other creature touching the same web is.' }, { name: 'Web Walker', text: 'Webbing does not restrict its movement.' }],
    actions: [
      { name: 'Bite', toHit: 4, damage: '1 Piercing', text: 'Melee, reach 5 ft. Targets a creature, which must succeed on a DC 9 Constitution save or take 1d4 Poison damage.' },
    ],
  },
  {
    id: 'stirge', name: 'Stirge', source: 'mm2014', size: 'tiny', type: 'Beast', cr: 0.125,
    ac: 14, hp: 2, hitDice: '1d4', speed: { walk: 10, fly: 40 },
    abilities: { str: 4, dex: 16, con: 11, int: 2, wis: 8, cha: 6 },
    senses: 'Darkvision 60 ft., Passive Perception 9', habitats: ['grassland', 'forest', 'swamp', 'hill', 'urban', 'desert', 'coastal', 'mountain', 'underdark'],
    actions: [
      { name: 'Blood Drain', toHit: 5, damage: '1d4 + 3 Piercing', text: 'Melee, reach 5 ft. Targets a creature, and the stirge attaches to it. While attached it doesn\'t attack; instead the target loses 1d4 + 3 hit points at the start of each of the stirge\'s turns. The stirge can let go by spending 5 feet of movement, and does so once it has drained 10 hit points or the target dies. Any creature, the target included, can take an action to pull it off.' },
    ],
  },
  {
    id: 'swarm-of-bats-2014', name: 'Swarm of Bats (2014)', source: 'mm2014', size: 'medium', type: 'Beast', cr: 0.25,
    ac: 12, hp: 22, hitDice: '5d8', speed: { walk: 0, fly: 30 },
    abilities: { str: 5, dex: 15, con: 10, int: 2, wis: 12, cha: 4 },
    senses: 'Blindsight 60 ft., Passive Perception 11', habitats: ['underdark', 'mountain', 'hill', 'urban'],
    traits: [{ name: 'Echolocation', text: 'Its Blindsight does not work while it is Deafened.' }, { name: 'Keen Hearing', text: 'Advantage on Wisdom (Perception) checks that use hearing.' }, { name: 'Swarm', text: 'Can share another creature\'s space (and vice versa) and squeeze through any gap a Tiny bat fits through. Can\'t regain hit points or gain temporary hit points.' }, { name: 'Defenses', text: 'Resistance to Bludgeoning, Piercing and Slashing damage. Immune to the Charmed, Frightened, Grappled, Paralyzed, Petrified, Prone, Restrained and Stunned conditions.' }],
    actions: [
      { name: 'Bites', toHit: 4, damage: '2d4 Piercing', text: 'Melee, reach 0 ft. Targets a creature in the swarm\'s space. Only 1d4 Piercing while the swarm has half its hit points or fewer.' },
    ],
  },
  {
    id: 'swarm-of-beetles', name: 'Swarm of Beetles', source: 'mm2014', size: 'medium', type: 'Beast', cr: 0.5,
    ac: 12, hp: 22, hitDice: '5d8', speed: { walk: 20, climb: 20, burrow: 5 },
    abilities: { str: 3, dex: 13, con: 10, int: 1, wis: 7, cha: 1 },
    senses: 'Blindsight 10 ft., Passive Perception 8', habitats: ['underdark', 'grassland', 'forest', 'swamp', 'hill', 'urban', 'desert'],
    traits: [{ name: 'Swarm', text: 'Can share another creature\'s space (and vice versa) and squeeze through any gap a Tiny insect fits through. Can\'t regain hit points or gain temporary hit points.' }, { name: 'Defenses', text: 'Resistance to Bludgeoning, Piercing and Slashing damage. Immune to the Charmed, Frightened, Grappled, Paralyzed, Petrified, Prone, Restrained and Stunned conditions.' }],
    actions: [
      { name: 'Bites', toHit: 3, damage: '4d4 Piercing', text: 'Melee, reach 0 ft. Targets a target in the swarm\'s space. Only 2d4 Piercing while the swarm has half its hit points or fewer.' },
    ],
  },
  {
    id: 'swarm-of-centipedes', name: 'Swarm of Centipedes', source: 'mm2014', size: 'medium', type: 'Beast', cr: 0.5,
    ac: 12, hp: 22, hitDice: '5d8', speed: { walk: 20, climb: 20 },
    abilities: { str: 3, dex: 13, con: 10, int: 1, wis: 7, cha: 1 },
    senses: 'Blindsight 10 ft., Passive Perception 8', habitats: ['underdark', 'grassland', 'forest', 'swamp', 'hill', 'urban', 'desert'],
    traits: [{ name: 'Swarm', text: 'Can share another creature\'s space (and vice versa) and squeeze through any gap a Tiny insect fits through. Can\'t regain hit points or gain temporary hit points.' }, { name: 'Defenses', text: 'Resistance to Bludgeoning, Piercing and Slashing damage. Immune to the Charmed, Frightened, Grappled, Paralyzed, Petrified, Prone, Restrained and Stunned conditions.' }],
    actions: [
      { name: 'Bites', toHit: 3, damage: '4d4 Piercing', text: 'Melee, reach 0 ft. Targets a target in the swarm\'s space. Only 2d4 Piercing while the swarm has half its hit points or fewer. A creature dropped to 0 hit points by the swarm is stable but Poisoned for 1 hour, even after healing, and Paralyzed while Poisoned this way.' },
    ],
  },
  {
    id: 'swarm-of-insects-2014', name: 'Swarm of Insects (2014)', source: 'mm2014', size: 'medium', type: 'Beast', cr: 0.5,
    ac: 12, hp: 22, hitDice: '5d8', speed: { walk: 20, climb: 20 },
    abilities: { str: 3, dex: 13, con: 10, int: 1, wis: 7, cha: 1 },
    senses: 'Blindsight 10 ft., Passive Perception 8', habitats: ['underdark', 'grassland', 'forest', 'swamp', 'hill', 'urban', 'desert'],
    traits: [{ name: 'Swarm', text: 'Can share another creature\'s space (and vice versa) and squeeze through any gap a Tiny insect fits through. Can\'t regain hit points or gain temporary hit points.' }, { name: 'Defenses', text: 'Resistance to Bludgeoning, Piercing and Slashing damage. Immune to the Charmed, Frightened, Grappled, Paralyzed, Petrified, Prone, Restrained and Stunned conditions.' }],
    actions: [
      { name: 'Bites', toHit: 3, damage: '4d4 Piercing', text: 'Melee, reach 0 ft. Targets a target in the swarm\'s space. Only 2d4 Piercing while the swarm has half its hit points or fewer.' },
    ],
  },
  {
    id: 'swarm-of-poisonous-snakes', name: 'Swarm of Poisonous Snakes', source: 'mm2014', size: 'medium', type: 'Beast', cr: 2,
    ac: 14, hp: 36, hitDice: '8d8', speed: { walk: 30, swim: 30 },
    abilities: { str: 8, dex: 18, con: 11, int: 1, wis: 10, cha: 3 },
    senses: 'Blindsight 10 ft., Passive Perception 10', habitats: ['forest', 'swamp'],
    traits: [{ name: 'Swarm', text: 'Can share another creature\'s space (and vice versa) and squeeze through any gap a Tiny snake fits through. Can\'t regain hit points or gain temporary hit points.' }, { name: 'Defenses', text: 'Resistance to Bludgeoning, Piercing and Slashing damage. Immune to the Charmed, Frightened, Grappled, Paralyzed, Petrified, Prone, Restrained and Stunned conditions.' }],
    actions: [
      { name: 'Bites', toHit: 6, damage: '2d6 Piercing', text: 'Melee, reach 0 ft. Targets a creature in the swarm\'s space. Only 1d6 Piercing while the swarm has half its hit points or fewer. The target also makes a DC 10 Constitution save: 4d6 Poison damage on a failure, half on a success.' },
    ],
  },
  {
    id: 'swarm-of-quippers', name: 'Swarm of Quippers', source: 'mm2014', size: 'medium', type: 'Beast', cr: 1,
    ac: 13, hp: 28, hitDice: '8d8 - 8', speed: { walk: 0, swim: 40 },
    abilities: { str: 13, dex: 16, con: 9, int: 1, wis: 7, cha: 2 },
    senses: 'Darkvision 60 ft., Passive Perception 8', habitats: ['underwater'],
    traits: [{ name: 'Blood Frenzy', text: 'Advantage on melee attack rolls against any creature that is missing hit points.' }, { name: 'Swarm', text: 'Can share another creature\'s space (and vice versa) and squeeze through any gap a Tiny quipper fits through. Can\'t regain hit points or gain temporary hit points.' }, { name: 'Water Breathing', text: 'Breathes only underwater.' }, { name: 'Defenses', text: 'Resistance to Bludgeoning, Piercing and Slashing damage. Immune to the Charmed, Frightened, Grappled, Paralyzed, Petrified, Prone, Restrained and Stunned conditions.' }],
    actions: [
      { name: 'Bites', toHit: 5, damage: '4d6 Piercing', text: 'Melee, reach 0 ft. Targets a creature in the swarm\'s space. Only 2d6 Piercing while the swarm has half its hit points or fewer.' },
    ],
  },
  {
    id: 'swarm-of-rats-2014', name: 'Swarm of Rats (2014)', source: 'mm2014', size: 'medium', type: 'Beast', cr: 0.25,
    ac: 10, hp: 24, hitDice: '7d8 - 7', speed: { walk: 30 },
    abilities: { str: 9, dex: 11, con: 9, int: 2, wis: 10, cha: 3 },
    senses: 'Darkvision 30 ft., Passive Perception 10', habitats: ['swamp', 'urban'],
    traits: [{ name: 'Keen Smell', text: 'Advantage on Wisdom (Perception) checks that use smell.' }, { name: 'Swarm', text: 'Can share another creature\'s space (and vice versa) and squeeze through any gap a Tiny rat fits through. Can\'t regain hit points or gain temporary hit points.' }, { name: 'Defenses', text: 'Resistance to Bludgeoning, Piercing and Slashing damage. Immune to the Charmed, Frightened, Grappled, Paralyzed, Petrified, Prone, Restrained and Stunned conditions.' }],
    actions: [
      { name: 'Bites', toHit: 2, damage: '2d6 Piercing', text: 'Melee, reach 0 ft. Targets a target in the swarm\'s space. Only 1d6 Piercing while the swarm has half its hit points or fewer.' },
    ],
  },
  {
    id: 'swarm-of-ravens-2014', name: 'Swarm of Ravens (2014)', source: 'mm2014', size: 'medium', type: 'Beast', cr: 0.25,
    ac: 12, hp: 24, hitDice: '7d8 - 7', speed: { walk: 10, fly: 50 },
    abilities: { str: 6, dex: 14, con: 8, int: 3, wis: 12, cha: 6 },
    skills: 'Perception +5', senses: 'Passive Perception 15', habitats: ['forest', 'swamp', 'hill', 'urban'],
    traits: [{ name: 'Swarm', text: 'Can share another creature\'s space (and vice versa) and squeeze through any gap a Tiny raven fits through. Can\'t regain hit points or gain temporary hit points.' }, { name: 'Defenses', text: 'Resistance to Bludgeoning, Piercing and Slashing damage. Immune to the Charmed, Frightened, Grappled, Paralyzed, Petrified, Prone, Restrained and Stunned conditions.' }],
    actions: [
      { name: 'Beaks', toHit: 4, damage: '2d6 Piercing', text: 'Melee, reach 5 ft. Targets a target in the swarm\'s space. Only 1d6 Piercing while the swarm has half its hit points or fewer.' },
    ],
  },
  {
    id: 'swarm-of-spiders', name: 'Swarm of Spiders', source: 'mm2014', size: 'medium', type: 'Beast', cr: 0.5,
    ac: 12, hp: 22, hitDice: '5d8', speed: { walk: 20, climb: 20 },
    abilities: { str: 3, dex: 13, con: 10, int: 1, wis: 7, cha: 1 },
    senses: 'Blindsight 10 ft., Passive Perception 8', habitats: ['underdark', 'grassland', 'forest', 'swamp', 'hill', 'urban', 'desert'],
    traits: [{ name: 'Swarm', text: 'Can share another creature\'s space (and vice versa) and squeeze through any gap a Tiny insect fits through. Can\'t regain hit points or gain temporary hit points.' }, { name: 'Spider Climb', text: 'Climbs difficult surfaces, even upside down on ceilings, with no ability check.' }, { name: 'Web Sense', text: 'While touching a web, it knows exactly where every other creature touching the same web is.' }, { name: 'Web Walker', text: 'Webbing does not restrict its movement.' }, { name: 'Defenses', text: 'Resistance to Bludgeoning, Piercing and Slashing damage. Immune to the Charmed, Frightened, Grappled, Paralyzed, Petrified, Prone, Restrained and Stunned conditions.' }],
    actions: [
      { name: 'Bites', toHit: 3, damage: '4d4 Piercing', text: 'Melee, reach 0 ft. Targets a target in the swarm\'s space. Only 2d4 Piercing while the swarm has half its hit points or fewer.' },
    ],
  },
  {
    id: 'swarm-of-wasps', name: 'Swarm of Wasps', source: 'mm2014', size: 'medium', type: 'Beast', cr: 0.5,
    ac: 12, hp: 22, hitDice: '5d8', speed: { walk: 5, fly: 30 },
    abilities: { str: 3, dex: 13, con: 10, int: 1, wis: 7, cha: 1 },
    senses: 'Blindsight 10 ft., Passive Perception 8', habitats: ['underdark', 'grassland', 'forest', 'swamp', 'hill', 'urban', 'desert'],
    traits: [{ name: 'Swarm', text: 'Can share another creature\'s space (and vice versa) and squeeze through any gap a Tiny insect fits through. Can\'t regain hit points or gain temporary hit points.' }, { name: 'Defenses', text: 'Resistance to Bludgeoning, Piercing and Slashing damage. Immune to the Charmed, Frightened, Grappled, Paralyzed, Petrified, Prone, Restrained and Stunned conditions.' }],
    actions: [
      { name: 'Bites', toHit: 3, damage: '4d4 Piercing', text: 'Melee, reach 0 ft. Targets a target in the swarm\'s space. Only 2d4 Piercing while the swarm has half its hit points or fewer.' },
    ],
  },
  {
    id: 'tiger-2014', name: 'Tiger (2014)', source: 'mm2014', size: 'large', type: 'Beast', cr: 1,
    ac: 12, hp: 37, hitDice: '5d10 + 10', speed: { walk: 40 },
    abilities: { str: 17, dex: 15, con: 14, int: 3, wis: 12, cha: 8 },
    skills: 'Perception +3, Stealth +6', senses: 'Darkvision 60 ft., Passive Perception 13', habitats: ['grassland', 'forest'],
    traits: [{ name: 'Keen Smell', text: 'Advantage on Wisdom (Perception) checks that use smell.' }, { name: 'Pounce', text: 'Moving at least 20 feet straight at a creature and then hitting it with a Claw attack on the same turn forces a DC 13 Strength save; on a failure the target has the Prone condition. Against a Prone target it can then make a Bite attack as a Bonus Action.' }],
    actions: [
      { name: 'Bite', toHit: 5, damage: '1d10 + 3 Piercing', text: 'Melee, reach 5 ft.' },
      { name: 'Claw', toHit: 5, damage: '1d8 + 3 Slashing', text: 'Melee, reach 5 ft.' },
    ],
  },
  {
    id: 'triceratops-2014', name: 'Triceratops (2014)', source: 'mm2014', size: 'huge', type: 'Beast', cr: 5,
    ac: 13, hp: 95, hitDice: '10d12 + 30', speed: { walk: 50 },
    abilities: { str: 22, dex: 9, con: 17, int: 2, wis: 11, cha: 5 },
    senses: 'Passive Perception 10', habitats: ['grassland'],
    traits: [{ name: 'Trampling Charge', text: 'Moving at least 20 feet straight at a creature and then hitting it with a Gore attack on the same turn forces a DC 13 Strength save; on a failure the target has the Prone condition. Against a Prone target it can then make a Stomp attack as a Bonus Action.' }],
    actions: [
      { name: 'Gore', toHit: 9, damage: '4d8 + 6 Piercing', text: 'Melee, reach 5 ft.' },
      { name: 'Stomp', toHit: 9, damage: '3d10 + 6 Bludgeoning', text: 'Melee, reach 5 ft. Only against a Prone creature.' },
    ],
  },
  {
    id: 'tyrannosaurus-rex-2014', name: 'Tyrannosaurus Rex (2014)', source: 'mm2014', size: 'huge', type: 'Beast', cr: 8,
    ac: 13, hp: 136, hitDice: '13d12 + 52', speed: { walk: 50 },
    abilities: { str: 25, dex: 10, con: 19, int: 2, wis: 12, cha: 9 },
    skills: 'Perception +4', senses: 'Passive Perception 14', habitats: ['grassland'],
    actions: [
      { name: 'Multiattack', text: 'One Bite and one Tail attack, against different targets.' },
      { name: 'Bite', toHit: 10, damage: '4d12 + 7 Piercing', text: 'Melee, reach 10 ft. A Medium or smaller creature is Grappled (escape DC 17). Until the grapple ends it is Restrained and the tyrannosaurus can\'t bite another target.' },
      { name: 'Tail', toHit: 10, damage: '3d8 + 7 Bludgeoning', text: 'Melee, reach 10 ft.' },
    ],
  },
  {
    id: 'vulture-2014', name: 'Vulture (2014)', source: 'mm2014', size: 'medium', type: 'Beast', cr: 0,
    ac: 10, hp: 5, hitDice: '1d8 + 1', speed: { walk: 10, fly: 50 },
    abilities: { str: 7, dex: 10, con: 13, int: 2, wis: 12, cha: 4 },
    skills: 'Perception +3', senses: 'Passive Perception 13', habitats: ['grassland', 'hill', 'desert'],
    traits: [{ name: 'Keen Sight and Smell', text: 'Advantage on Wisdom (Perception) checks that use sight or smell.' }, { name: 'Pack Tactics', text: 'Advantage on attack rolls against a creature if an ally of this creature is within 5 feet of it and not Incapacitated.' }],
    actions: [
      { name: 'Beak', toHit: 2, damage: '1d4 Piercing', text: 'Melee, reach 5 ft.' },
    ],
  },
  {
    id: 'warhorse-2014', name: 'Warhorse (2014)', source: 'mm2014', size: 'large', type: 'Beast', cr: 0.5,
    ac: 11, hp: 19, hitDice: '3d10 + 3', speed: { walk: 60 },
    abilities: { str: 18, dex: 12, con: 13, int: 2, wis: 12, cha: 7 },
    senses: 'Passive Perception 11', habitats: ['urban'],
    traits: [{ name: 'Trampling Charge', text: 'Moving at least 20 feet straight at a creature and then hitting it with a Hooves attack on the same turn forces a DC 14 Strength save; on a failure the target has the Prone condition. Against a Prone target it can then make another Hooves attack as a Bonus Action.' }],
    actions: [
      { name: 'Hooves', toHit: 6, damage: '2d6 + 4 Bludgeoning', text: 'Melee, reach 5 ft.' },
    ],
  },
  {
    id: 'weasel-2014', name: 'Weasel (2014)', source: 'mm2014', size: 'tiny', type: 'Beast', cr: 0,
    ac: 13, hp: 1, hitDice: '1d4 - 1', speed: { walk: 30 },
    abilities: { str: 3, dex: 16, con: 8, int: 2, wis: 12, cha: 3 },
    skills: 'Perception +3, Stealth +5', senses: 'Passive Perception 13', habitats: ['forest', 'grassland'],
    traits: [{ name: 'Keen Hearing and Smell', text: 'Advantage on Wisdom (Perception) checks that use hearing or smell.' }],
    actions: [
      { name: 'Bite', toHit: 5, damage: '1 Piercing', text: 'Melee, reach 5 ft.' },
    ],
  },
  {
    id: 'wolf-2014', name: 'Wolf (2014)', source: 'mm2014', size: 'medium', type: 'Beast', cr: 0.25,
    ac: 13, hp: 11, hitDice: '2d8 + 2', speed: { walk: 40 },
    abilities: { str: 12, dex: 15, con: 12, int: 3, wis: 12, cha: 6 },
    skills: 'Perception +3, Stealth +4', senses: 'Passive Perception 13', habitats: ['grassland', 'forest', 'hill'],
    traits: [{ name: 'Keen Hearing and Smell', text: 'Advantage on Wisdom (Perception) checks that use hearing or smell.' }, { name: 'Pack Tactics', text: 'Advantage on attack rolls against a creature if an ally of this creature is within 5 feet of it and not Incapacitated.' }],
    actions: [
      { name: 'Bite', toHit: 4, damage: '2d4 + 2 Piercing', text: 'Melee, reach 5 ft. A creature hit must make a DC 11 Strength save or have the Prone condition.' },
    ],
  },
  {
    id: 'pteranodon-2014', name: 'Pteranodon (2014)', source: 'mm2014', size: 'medium', type: 'Beast', cr: 0.25,
    ac: 13, hp: 13, hitDice: '3d8', speed: { walk: 10, fly: 60 },
    abilities: { str: 12, dex: 15, con: 10, int: 2, wis: 9, cha: 5 },
    skills: 'Perception +1', senses: 'Passive Perception 11', habitats: ['mountain', 'grassland', 'coastal'],
    traits: [{ name: 'Flyby', text: 'Flying out of an enemy\'s reach does not provoke Opportunity Attacks.' }],
    actions: [
      { name: 'Bite', toHit: 3, damage: '2d4 + 1 Piercing', text: 'Melee, reach 5 ft.' },
    ],
  },
  {
    id: 'ox', name: 'Ox', source: 'mpmm2014', size: 'large', type: 'Beast', cr: 0.25,
    ac: 10, hp: 15, hitDice: '2d10 + 4', speed: { walk: 30 },
    abilities: { str: 18, dex: 10, con: 14, int: 2, wis: 10, cha: 4 },
    senses: 'Passive Perception 10', habitats: ['grassland', 'urban'],
    traits: [{ name: 'Beast of Burden', text: 'Counts as one size larger when working out its carrying capacity.' }],
    actions: [
      { name: 'Gore', toHit: 6, damage: '1d6 + 4 Piercing', text: 'Melee, reach 5 ft. If the ox moved at least 20 feet straight toward the target right before the hit, the target takes an extra 2d6 Piercing damage.' },
    ],
  },
  {
    id: 'quetzalcoatlus', name: 'Quetzalcoatlus', source: 'mpmm2014', size: 'huge', type: 'Beast', cr: 2,
    ac: 13, hp: 30, hitDice: '4d12 + 4', speed: { walk: 10, fly: 80 },
    abilities: { str: 15, dex: 13, con: 13, int: 2, wis: 10, cha: 5 },
    skills: 'Perception +2', senses: 'Passive Perception 12', habitats: ['coastal', 'hill', 'mountain'],
    traits: [{ name: 'Flyby', text: 'Flying out of an enemy\'s reach does not provoke Opportunity Attacks.' }],
    actions: [
      { name: 'Bite', toHit: 4, damage: '3d6 + 2 Piercing', text: 'Melee, reach 10 ft. Targets a creature. If the quetzalcoatlus flew at least 30 feet toward it right before the hit, the target takes an extra 3d6 Piercing damage.' },
    ],
  },
  {
    id: 'stegosaurus', name: 'Stegosaurus', source: 'mpmm2014', size: 'huge', type: 'Beast', cr: 4,
    ac: 13, hp: 76, hitDice: '8d12 + 24', speed: { walk: 40 },
    abilities: { str: 20, dex: 9, con: 17, int: 2, wis: 11, cha: 5 },
    senses: 'Passive Perception 10', habitats: ['forest', 'grassland'],
    actions: [
      { name: 'Tail', toHit: 7, damage: '6d6 + 5 Piercing', text: 'Melee, reach 10 ft.' },
    ],
  },
  {
    id: 'swarm-of-rot-grubs', name: 'Swarm of Rot Grubs', source: 'mpmm2014', size: 'medium', type: 'Beast', cr: 0.5,
    ac: 8, hp: 22, hitDice: '5d8', speed: { walk: 5, climb: 5 },
    abilities: { str: 2, dex: 7, con: 10, int: 1, wis: 2, cha: 1 },
    senses: 'Blindsight 10 ft., Passive Perception 6', habitats: ['swamp', 'underdark'],
    traits: [{ name: 'Swarm', text: 'Can share another creature\'s space (and vice versa) and squeeze through any gap a Tiny maggot fits through. Can\'t regain hit points or gain temporary hit points.' }, { name: 'Defenses', text: 'Vulnerable to Fire damage. Resistance to Piercing and Slashing damage. Immune to the Charmed, Frightened, Grappled, Paralyzed, Petrified, Prone and Restrained conditions.' }],
    actions: [
      { name: 'Bites', toHit: 0, damage: '2d6 Piercing', text: 'Melee, reach 0 ft. Targets a creature in the swarm\'s space, which must succeed on a DC 10 Constitution save or be Poisoned. While Poisoned this way it takes 1d6 Poison damage at the end of each of its turns, and it can repeat the save whenever it takes Fire damage, ending the effect on a success. If it ends its turn at 0 hit points while Poisoned this way, it dies.' },
    ],
  },
  {
    id: 'velociraptor', name: 'Velociraptor', source: 'mpmm2014', size: 'tiny', type: 'Beast', cr: 0.25,
    ac: 13, hp: 10, hitDice: '3d4 + 3', speed: { walk: 30 },
    abilities: { str: 6, dex: 14, con: 13, int: 4, wis: 12, cha: 6 },
    skills: 'Perception +3', senses: 'Passive Perception 13', habitats: ['forest', 'grassland'],
    traits: [{ name: 'Pack Tactics', text: 'Advantage on attack rolls against a creature if an ally of this creature is within 5 feet of it and not Incapacitated.' }],
    actions: [
      { name: 'Multiattack', text: 'One Bite and one Claw attack.' },
      { name: 'Bite', toHit: 4, damage: '1d6 + 2 Piercing', text: 'Melee, reach 5 ft. Targets a creature.' },
      { name: 'Claw', toHit: 4, damage: '1d4 + 2 Slashing', text: 'Melee, reach 5 ft.' },
    ],
  },
  {
    id: 'rothe', name: 'Rothé', source: 'mpmm2014', size: 'large', type: 'Beast', cr: 0.25,
    ac: 10, hp: 15, hitDice: '2d10 + 4', speed: { walk: 30 },
    abilities: { str: 18, dex: 10, con: 14, int: 2, wis: 10, cha: 4 },
    senses: 'Darkvision 30 ft., Passive Perception 10', habitats: ['grassland'],
    traits: [{ name: 'Charge', text: 'Moving at least 20 feet straight at a target and then hitting it with a Gore attack on the same turn adds 2d6 Piercing damage.' }],
    actions: [
      { name: 'Gore', toHit: 6, damage: '1d6 + 4 Piercing', text: 'Melee, reach 5 ft.' },
    ],
  },
  {
    id: 'stench-kow', name: 'Stench Kow', source: 'mpmm2014', size: 'large', type: 'Beast', cr: 0.25,
    ac: 10, hp: 15, hitDice: '2d10 + 4', speed: { walk: 30 },
    abilities: { str: 18, dex: 10, con: 14, int: 2, wis: 10, cha: 4 },
    senses: 'Darkvision 60 ft., Passive Perception 10', habitats: ['planar'],
    traits: [{ name: 'Charge', text: 'Moving at least 20 feet straight at a target and then hitting it with a Gore attack on the same turn adds 2d6 Piercing damage.' }, { name: 'Stench', text: 'Any other creature that starts its turn within 5 feet of the kow must succeed on a DC 12 Constitution save or be Poisoned until the start of its next turn. On a success it is immune to the stench of all stench kows for 1 hour.' }, { name: 'Defenses', text: 'Resistance to Cold, Fire and Poison damage.' }],
    actions: [
      { name: 'Gore', toHit: 6, damage: '1d6 + 4 Piercing', text: 'Melee, reach 5 ft.' },
    ],
  },
  {
    id: 'swarm-of-cranium-rats', name: 'Swarm of Cranium Rats', source: 'mpmm2014', size: 'medium', type: 'Beast', cr: 5,
    ac: 12, hp: 36, hitDice: '8d8', speed: { walk: 30 },
    abilities: { str: 9, dex: 14, con: 10, int: 15, wis: 11, cha: 14 },
    senses: 'Darkvision 30 ft., Passive Perception 10', languages: 'telepathy 30 ft.', habitats: ['underdark', 'urban'],
    traits: [{ name: 'Illumination', text: 'As a Bonus Action its brains can shed Dim Light in a 5-foot radius, or Bright Light in a radius of 5 to 20 feet plus Dim Light for the same distance again; it can also put the light out.' }, { name: 'Swarm', text: 'Can share another creature\'s space (and vice versa) and squeeze through any gap a Tiny rat fits through. Can\'t regain hit points or gain temporary hit points.' }, { name: 'Telepathic Shroud', text: 'Immune to any effect that would sense its emotions or read its thoughts, and to all divination spells.' }, { name: 'Innate Spellcasting (Psionics)', text: 'While it has more than half its hit points it can cast these spells with no components, using Intelligence (spell save DC 13). At will: Command, Comprehend Languages, Detect Thoughts. 1/day each: Confusion, Dominate Monster.' }, { name: 'Defenses', text: 'Resistance to Bludgeoning, Piercing and Slashing damage. Immune to the Charmed, Frightened, Grappled, Paralyzed, Petrified, Prone, Restrained and Stunned conditions.' }],
    actions: [
      { name: 'Bites', toHit: 5, damage: '4d6 Piercing', text: 'Melee, reach 0 ft. Targets a target in the swarm\'s space. Only 2d6 Piercing while the swarm has half its hit points or fewer.' },
    ],
  },
  {
    id: 'male-steeder', name: 'Male Steeder', source: 'adv2014', size: 'medium', type: 'Beast', cr: 0.25,
    ac: 12, hp: 13, hitDice: '2d8 + 4', speed: { walk: 30, climb: 30 },
    abilities: { str: 15, dex: 12, con: 14, int: 2, wis: 10, cha: 3 },
    skills: 'Stealth +5', senses: 'Darkvision 120 ft., Passive Perception 10', habitats: ['underdark'],
    traits: [{ name: 'Spider Climb', text: 'Climbs difficult surfaces, even upside down on ceilings, with no ability check.' }, { name: 'Leap', text: 'If its Speed is at least 30 feet, it can spend all its movement on its turn to jump up to 60 feet vertically or horizontally.' }],
    actions: [
      { name: 'Bite', toHit: 4, damage: '1d8 + 2 Piercing', text: 'Melee, reach 5 ft. Targets a creature. The target makes a DC 12 Constitution save: 1d8 Acid damage on a failure, half on a success.' },
      { name: 'Sticky Leg (Recharges when the Steeder Has No Creatures Grappled)', toHit: 4, text: 'Melee, reach 5 ft. Targets a Small or Tiny creature, which sticks to the steeder\'s leg and is Grappled (escape DC 12).' },
    ],
  },
  {
    id: 'sahuagin-hatchling-swarm', name: 'Sahuagin Hatchling Swarm', source: 'adv2014', size: 'large', type: 'Beast', cr: 3,
    ac: 14, hp: 52, hitDice: '8d10 + 8', speed: { walk: 0, swim: 40 },
    abilities: { str: 9, dex: 18, con: 12, int: 3, wis: 10, cha: 3 },
    senses: 'Darkvision 120 ft., Passive Perception 10', habitats: ['underwater', 'coastal'],
    traits: [{ name: 'Blood Frenzy', text: 'Advantage on melee attack rolls against any creature that is missing hit points.' }, { name: 'Seething', text: 'Once in combat, if it made no attack on its turn it takes 10 Slashing damage at the end of that turn. This damage ignores resistance and can\'t reduce it to 0 hit points.' }, { name: 'Swarm', text: 'Can share another creature\'s space (and vice versa) and squeeze through any gap a Tiny creature fits through. Can\'t regain hit points or gain temporary hit points.' }, { name: 'Water Breathing', text: 'Breathes only underwater.' }, { name: 'Defenses', text: 'Resistance to Bludgeoning, Piercing and Slashing damage. Immune to the Charmed, Frightened, Grappled, Paralyzed, Petrified, Prone, Restrained and Stunned conditions.' }],
    actions: [
      { name: 'Bites', toHit: 6, damage: '4d6 Piercing', text: 'Melee, reach 0 ft. Targets a creature in the swarm\'s space. Only 2d6 Piercing while the swarm has half its hit points or fewer.' },
    ],
  },
  {
    id: 'mountain-goat', name: 'Mountain Goat', source: 'adv2014', size: 'medium', type: 'Beast', cr: 0.125,
    ac: 11, hp: 13, hitDice: '2d8 + 4', speed: { walk: 40, climb: 30 },
    abilities: { str: 14, dex: 12, con: 14, int: 2, wis: 10, cha: 5 },
    senses: 'Passive Perception 10', habitats: ['mountain', 'arctic'],
    traits: [{ name: 'Charge', text: 'Moving at least 20 feet straight at a target and then hitting it with a Ram attack on the same turn adds 1d6 Bludgeoning damage. A creature hit this way must make a DC 12 Strength save or have the Prone condition.' }, { name: 'Sure-Footed', text: 'Advantage on Strength and Dexterity saves against effects that would knock it Prone.' }],
    actions: [
      { name: 'Ram', toHit: 4, damage: '1d6 + 2 Bludgeoning', text: 'Melee, reach 5 ft.' },
    ],
  },
  {
    id: 'seal', name: 'Seal', source: 'adv2014', size: 'medium', type: 'Beast', cr: 0,
    ac: 11, hp: 9, hitDice: '2d8', speed: { walk: 20, swim: 40 },
    abilities: { str: 10, dex: 12, con: 11, int: 3, wis: 12, cha: 5 },
    senses: 'Darkvision 60 ft., Passive Perception 11', habitats: ['arctic', 'coastal'],
    traits: [{ name: 'Hold Breath', text: 'Can hold its breath for 15 minutes.' }, { name: 'Keen Smell', text: 'Advantage on Wisdom (Perception) checks that use smell.' }],
    actions: [
      { name: 'Bite', toHit: 2, damage: '1 Piercing', text: 'Melee, reach 5 ft.' },
    ],
  },
  {
    id: 'sperm-whale', name: 'Sperm Whale', source: 'adv2014', size: 'gargantuan', type: 'Beast', cr: 8,
    ac: 13, hp: 189, hitDice: '14d20 + 42', speed: { walk: 0, swim: 60 },
    abilities: { str: 26, dex: 8, con: 17, int: 3, wis: 12, cha: 5 },
    senses: 'Blindsight 120 ft., Passive Perception 11', habitats: ['underwater'],
    traits: [{ name: 'Echolocation', text: 'Its Blindsight does not work while it is Deafened.' }, { name: 'Hold Breath', text: 'Can hold its breath for 90 minutes.' }, { name: 'Keen Hearing', text: 'Advantage on Wisdom (Perception) checks that use hearing.' }],
    actions: [
      { name: 'Multiattack', text: 'One Bite and one Tail attack.' },
      { name: 'Bite', toHit: 11, damage: '3d8 + 8 Piercing', text: 'Melee, reach 5 ft. A Large or smaller creature must succeed on a DC 14 Dexterity save or be swallowed. A swallowed creature has Total Cover from outside and takes 1d6 Acid damage at the start of each of the whale\'s turns. If the whale takes 30 or more damage in one turn from a creature inside it, it must succeed on a DC 16 Constitution save at the end of that turn or spit up every swallowed creature, which lands Prone within 10 feet of it. If the whale dies, a swallowed creature can climb out using 20 feet of movement and is Prone.' },
      { name: 'Tail', toHit: 11, damage: '3d6 + 8 Bludgeoning', text: 'Melee, reach 15 ft. Deals 6d6 + 16 Bludgeoning instead against an object.' },
    ],
  },
  {
    id: 'walrus', name: 'Walrus', source: 'adv2014', size: 'large', type: 'Beast', cr: 0.25,
    ac: 9, hp: 22, hitDice: '3d10 + 6', speed: { walk: 20, swim: 40 },
    abilities: { str: 15, dex: 9, con: 14, int: 3, wis: 11, cha: 4 },
    senses: 'Passive Perception 10', habitats: ['arctic', 'coastal'],
    traits: [{ name: 'Hold Breath', text: 'Can hold its breath for 10 minutes.' }],
    actions: [
      { name: 'Tusks', toHit: 4, damage: '2d4 + 2 Piercing', text: 'Melee, reach 5 ft.' },
    ],
  },
  {
    id: 'two-headed-crocodile', name: 'Two-Headed Crocodile', source: 'adv2014', size: 'large', type: 'Beast', cr: 1,
    ac: 12, hp: 19, hitDice: '3d10 + 3', speed: { walk: 20, swim: 30 },
    abilities: { str: 15, dex: 10, con: 13, int: 2, wis: 10, cha: 5 },
    skills: 'Perception +2, Stealth +2', senses: 'Passive Perception 12', habitats: ['swamp'],
    traits: [{ name: 'Hold Breath', text: 'Can hold its breath for 15 minutes.' }, { name: 'Two Heads', text: 'Advantage on Wisdom (Perception) checks and on saves against being Blinded, Charmed, Deafened, Frightened, Stunned or knocked Unconscious.' }, { name: 'Wakeful', text: 'While one head sleeps, the other stays awake.' }],
    actions: [
      { name: 'Multiattack', text: 'Two Bite attacks.' },
      { name: 'Bite', toHit: 4, damage: '1d10 + 2 Piercing', text: 'Melee, reach 5 ft. The target is Grappled (escape DC 12). Until the grapple ends it is Restrained and that head can\'t bite another target.' },
    ],
  },
  {
    id: 'young-horizonback-tortoise', name: 'Young Horizonback Tortoise', source: 'adv2014', size: 'huge', type: 'Beast', cr: 3,
    ac: 15, hp: 68, hitDice: '8d12 + 16', speed: { walk: 30 },
    abilities: { str: 19, dex: 11, con: 15, int: 2, wis: 12, cha: 5 },
    senses: 'Passive Perception 11', languages: 'understands Goblin but can\'t speak', habitats: ['coastal', 'swamp'],
    traits: [{ name: 'Amphibious', text: 'Can breathe both air and water.' }],
    actions: [
      { name: 'Bite', toHit: 7, damage: '4d6 + 4 Piercing', text: 'Melee, reach 10 ft. A creature hit must make a DC 14 Strength save or have the Prone condition.' },
    ],
  },
  {
    id: 'sword-spider', name: 'Sword Spider', source: 'adv2014', size: 'large', type: 'Beast', cr: 3,
    ac: 16, hp: 45, hitDice: '6d10 + 12', speed: { walk: 30, climb: 30 },
    abilities: { str: 16, dex: 16, con: 14, int: 6, wis: 12, cha: 4 },
    skills: 'Stealth +7', senses: 'Tremorsense 60 ft., Passive Perception 11', habitats: ['underdark', 'forest'],
    traits: [{ name: 'Spider Climb', text: 'Climbs difficult surfaces, even upside down on ceilings, with no ability check.' }, { name: 'Web Sense', text: 'While touching a web, it knows exactly where every other creature touching the same web is.' }, { name: 'Web Walker', text: 'Webbing does not restrict its movement.' }],
    actions: [
      { name: 'Multiattack', text: 'One Bite and two Foreleg attacks.' },
      { name: 'Bite', toHit: 5, damage: '1d8 + 3 Piercing', text: 'Melee, reach 5 ft. The target makes a DC 12 Constitution save: 2d8 Poison damage on a failure, half on a success. If this poison drops it to 0 hit points, it is stable but Poisoned for 1 hour, even after healing, and Paralyzed while Poisoned this way.' },
      { name: 'Foreleg', toHit: 5, damage: '2d6 + 3 Slashing', text: 'Melee, reach 5 ft.' },
    ],
  },
  {
    id: 'wolf-of-the-overworld', name: 'Wolf of the Overworld', source: 'adv2014', size: 'medium', type: 'Beast', cr: 0.25,
    ac: 13, hp: 11, hitDice: '2d8 + 2', speed: { walk: 40 },
    abilities: { str: 12, dex: 15, con: 12, int: 3, wis: 12, cha: 6 },
    skills: 'Perception +5, Stealth +4', senses: 'Passive Perception 15', habitats: ['forest', 'grassland'],
    traits: [{ name: 'Pack Tactics', text: 'Advantage on attack rolls against a creature if an ally of this creature is within 5 feet of it and not Incapacitated.' }],
    actions: [
      { name: 'Bite', toHit: 4, damage: '2d4 + 2 Piercing', text: 'Melee, reach 5 ft. A creature hit must make a DC 11 Strength save or have the Prone condition.' },
    ],
  },
  {
    id: 'spiderfrog', name: 'Spiderfrog', source: 'adv2014', size: 'small', type: 'Beast', cr: 0.25,
    ac: 13, hp: 13, hitDice: '2d8 + 4', speed: { walk: 30, climb: 30 },
    abilities: { str: 10, dex: 16, con: 14, int: 3, wis: 12, cha: 4 },
    skills: 'Perception +3, Stealth +7', senses: 'Blindsight 10 ft., Darkvision 60 ft., Passive Perception 13', habitats: ['swamp', 'forest'],
    traits: [{ name: 'Amphibious', text: 'Can breathe both air and water.' }, { name: 'Spider Climb', text: 'Climbs difficult surfaces, even upside down on ceilings, with no ability check.' }, { name: 'Standing Leap', text: 'Long jumps up to 20 feet and high jumps up to 10 feet, with or without a running start.' }],
    actions: [
      { name: 'Bite', toHit: 2, damage: '1d6 + 1 Piercing', text: 'Melee, reach 5 ft. The target is Grappled (escape DC 11). Until the grapple ends it is Restrained and the spiderfrog can\'t use this attack on another target.' },
    ],
  },
  {
    id: 'space-eel', name: 'Space Eel', source: 'sais2014', size: 'small', type: 'Beast', cr: 0.5,
    ac: 14, hp: 7, hitDice: '2d6', speed: { walk: 10, fly: 30 },
    abilities: { str: 12, dex: 18, con: 11, int: 1, wis: 10, cha: 1 },
    senses: 'Darkvision 60 ft., Passive Perception 10', habitats: ['planar'],
    traits: [{ name: 'Unusual Nature', text: 'Doesn\'t need to breathe.' }],
    actions: [
      { name: 'Multiattack', text: 'One Bite and one Tail Spine attack, if it isn\'t attached to a creature.' },
      { name: 'Bite', toHit: 3, damage: '1d6 + 1 Piercing', text: 'Melee, reach 5 ft. Targets a creature, and the eel attaches to it. While attached it can\'t Bite; instead the target takes 1d6 + 1 Piercing damage at the start of each of the eel\'s turns. The eel can let go as a Bonus Action, and any creature, the target included, can take an action to pull it off.' },
      { name: 'Tail Spine', toHit: 3, damage: '1d4 + 1 Piercing', text: 'Melee, reach 5 ft. Targets a creature, which must succeed on a DC 10 Constitution save or be Poisoned for 1 minute and Paralyzed while Poisoned this way. It repeats the save at the end of each of its turns, ending the effect on a success.' },
    ],
  },
  {
    id: 'space-guppy', name: 'Space Guppy', source: 'sais2014', size: 'small', type: 'Beast', cr: 0,
    ac: 13, hp: 3, hitDice: '1d6', speed: { walk: 0, fly: 30 },
    abilities: { str: 3, dex: 16, con: 10, int: 1, wis: 10, cha: 1 },
    senses: 'Darkvision 60 ft., Passive Perception 10', habitats: ['planar'],
    traits: [{ name: 'Air Envelope', text: 'While it has at least 1 hit point it can wrap itself in a bubble of air in a vacuum, enough to keep it and one other Tiny creature in its space alive indefinitely.' }, { name: 'Flyby', text: 'Flying out of an enemy\'s reach does not provoke Opportunity Attacks.' }],
    actions: [
      { name: 'Tail Slap', toHit: 5, damage: '1 Bludgeoning', text: 'Melee, reach 5 ft.' },
    ],
  },
  {
    id: 'space-mollymawk', name: 'Space Mollymawk', source: 'sais2014', size: 'small', type: 'Beast', cr: 0,
    ac: 12, hp: 3, hitDice: '1d6', speed: { walk: 10, fly: 50 },
    abilities: { str: 6, dex: 14, con: 11, int: 3, wis: 12, cha: 3 },
    skills: 'Perception +5', senses: 'Passive Perception 15', habitats: ['planar'],
    traits: [{ name: 'Flyby', text: 'Flying out of an enemy\'s reach does not provoke Opportunity Attacks.' }, { name: 'Hold Breath', text: 'Can hold its breath for 15 minutes.' }],
    actions: [
      { name: 'Bite', toHit: 4, damage: '1d4 + 2 Piercing', text: 'Melee, reach 5 ft.' },
    ],
  },
  {
    id: 'space-swine', name: 'Space Swine', source: 'sais2014', size: 'medium', type: 'Beast', cr: 0.25,
    ac: 11, hp: 22, hitDice: '4d8 + 4', speed: { walk: 40, fly: 40 },
    abilities: { str: 12, dex: 12, con: 12, int: 4, wis: 10, cha: 3 },
    skills: 'Perception +4, Survival +4', senses: 'Passive Perception 14', habitats: ['planar'],
    actions: [
      { name: 'Bite', toHit: 3, damage: '1d6 + 1 Piercing', text: 'Melee, reach 5 ft.' },
    ],
  },
  {
    id: 'spotted-lion', name: 'Spotted Lion', source: 'bgg2014', size: 'huge', type: 'Beast', cr: 3,
    ac: 15, hp: 66, hitDice: '7d12 + 21', speed: { walk: 60 },
    abilities: { str: 23, dex: 14, con: 17, int: 5, wis: 13, cha: 10 },
    skills: 'Perception +5, Stealth +6', senses: 'Darkvision 60 ft., Passive Perception 15', habitats: ['grassland', 'hill'],
    traits: [{ name: 'Pack Tactics', text: 'Advantage on attack rolls against a creature if an ally of this creature is within 5 feet of it and not Incapacitated.' }],
    actions: [
      { name: 'Rend', toHit: 8, damage: '2d8 + 6 Piercing', text: 'Melee, reach 10 ft. If the lion moved at least 20 feet straight toward the target right before the hit, the target must succeed on a DC 16 Strength save or have the Prone condition. Against a Prone target it can make another Rend attack as a Bonus Action.' },
    ],
  },
  {
    id: 'titanothere', name: 'Titanothere', source: 'bgg2014', size: 'huge', type: 'Beast', cr: 5,
    ac: 16, hp: 136, hitDice: '13d12 + 52', speed: { walk: 50 },
    abilities: { str: 25, dex: 10, con: 19, int: 2, wis: 12, cha: 6 },
    senses: 'Passive Perception 11', habitats: ['grassland', 'hill'],
    traits: [{ name: 'Beast of Burden', text: 'Counts as one size larger when working out its carrying capacity.' }],
    actions: [
      { name: 'Stomp', toHit: 10, damage: '3d8 + 7 Bludgeoning', text: 'Melee, reach 10 ft. If it moved at least 20 feet straight toward the target right before the hit, the target takes an extra 3d8 Bludgeoning damage and, if it is a creature, must succeed on a DC 18 Strength save or have the Prone condition.' },
    ],
  },
  {
    id: 'moorbounder', name: 'Moorbounder', source: 'egw2014', size: 'large', type: 'Beast', cr: 1,
    ac: 13, hp: 30, hitDice: '4d10 + 8', speed: { walk: 70 },
    abilities: { str: 18, dex: 14, con: 14, int: 2, wis: 13, cha: 5 },
    senses: 'Darkvision 60 ft., Passive Perception 11', habitats: ['grassland', 'swamp'],
    traits: [{ name: 'Standing Leap', text: 'Long jumps up to 40 feet and high jumps up to 20 feet, with or without a running start.' }],
    actions: [
      { name: 'Claws', toHit: 6, damage: '4d4 + 4 Slashing', text: 'Melee, reach 5 ft.' },
    ],
  },
  {
    id: 'relic-sloth', name: 'Relic Sloth', source: 'scc2014', size: 'huge', type: 'Beast', cr: 2,
    ac: 13, hp: 76, hitDice: '8d12 + 24', speed: { walk: 20, climb: 20 },
    abilities: { str: 20, dex: 9, con: 17, int: 2, wis: 12, cha: 8 },
    skills: 'Perception +3', senses: 'Passive Perception 13', habitats: ['forest'],
    actions: [
      { name: 'Claws', toHit: 7, damage: '2d8 + 5 Slashing', text: 'Melee, reach 10 ft. The target is Grappled (escape DC 15). The sloth can grapple up to two targets at once.' },
    ],
    reactions: [{ name: 'Slow but Sturdy', text: 'When an effect would move it out of its space or knock it Prone, it is neither moved nor knocked Prone.' }],
  },
  {
    id: 'swarm-of-maggots', name: 'Swarm of Maggots', source: 'vrgr2014', size: 'medium', type: 'Beast', cr: 2,
    ac: 11, hp: 22, hitDice: '5d8', speed: { walk: 20, swim: 20 },
    abilities: { str: 3, dex: 12, con: 10, int: 1, wis: 7, cha: 1 },
    senses: 'Blindsight 10 ft., Passive Perception 8', habitats: ['swamp', 'urban'],
    traits: [{ name: 'Swarm', text: 'Can share another creature\'s space (and vice versa) and squeeze through any gap a Tiny maggot fits through. Can\'t regain hit points or gain temporary hit points.' }, { name: 'Defenses', text: 'Resistance to Bludgeoning, Piercing and Slashing damage. Immune to the Charmed, Frightened, Grappled, Paralyzed, Petrified, Prone, Restrained and Stunned conditions.' }],
    actions: [
      { name: 'Infestation', toHit: 3, damage: '4d4 Piercing', text: 'Melee, reach 0 ft. Targets a target in the swarm\'s space. Only 2d4 Piercing while the swarm has half its hit points or fewer. A creature damaged by the swarm must succeed on a DC 12 Constitution save or catch a disease. Each time it finishes a Long Rest, roll 1d6: on 1–2 it is Blinded until it finishes a Long Rest; on 3–4 its hit point maximum drops by 2d4 until the disease ends, and it dies if this reaches 0; on 5–6 it has Disadvantage on ability checks and attack rolls until it finishes its next Long Rest. The disease ends when magic removes it or when the same result comes up after two Long Rests in a row.' },
    ],
  },
  {
    id: 'swarm-of-scarabs', name: 'Swarm of Scarabs', source: 'vrgr2014', size: 'medium', type: 'Beast', cr: 3,
    ac: 13, hp: 27, hitDice: '5d8 + 5', speed: { walk: 30, climb: 30, burrow: 30 },
    abilities: { str: 3, dex: 14, con: 13, int: 1, wis: 12, cha: 1 },
    senses: 'Tremorsense 60 ft., Passive Perception 11', habitats: ['desert'],
    traits: [{ name: 'Swarm', text: 'Can share another creature\'s space (and vice versa) and squeeze through any gap a Tiny scarab fits through. Can\'t regain hit points or gain temporary hit points.' }, { name: 'Skeletonize', text: 'If it starts its turn in the space of a dead Large or smaller creature, the corpse is destroyed, leaving only gear and bones (or exoskeleton).' }, { name: 'Spider Climb', text: 'Climbs difficult surfaces, even upside down on ceilings, with no ability check.' }, { name: 'Defenses', text: 'Resistance to Bludgeoning, Piercing and Slashing damage. Immune to the Charmed, Frightened, Grappled, Paralyzed, Petrified, Prone, Restrained and Stunned conditions.' }],
    actions: [
      { name: 'Ravenous Bites', toHit: 4, damage: '4d6 Piercing', text: 'Melee, reach 0 ft. Targets a target in the swarm\'s space. Only 2d6 Piercing while the swarm has half its hit points or fewer. Against a creature, scarabs burrow into it, dealing 1d6 Piercing damage at the start of each of its turns. Any creature can take an action to kill or dig out the scarabs with fire or a piercing weapon, dealing 1 damage of that type to the target. A creature dropped to 0 hit points by the swarm\'s Piercing damage dies.' },
    ],
  },
  {
    id: 'serpopard', name: 'Serpopard', source: 'planeShift2014', size: 'large', type: 'Beast', cr: 3,
    ac: 12, hp: 52, hitDice: '7d10 + 14', speed: { walk: 40 },
    abilities: { str: 18, dex: 14, con: 15, int: 3, wis: 12, cha: 8 },
    skills: 'Perception +3, Stealth +6', senses: 'Passive Perception 13', habitats: ['desert'],
    traits: [{ name: 'Keen Smell', text: 'Advantage on Wisdom (Perception) checks that use smell.' }, { name: 'Pounce', text: 'Moving at least 20 feet straight at a creature and then hitting it with a Bite attack on the same turn forces a DC 14 Strength save; on a failure the target has the Prone condition. Against a Prone target it can then make another Bite attack as a Bonus Action.' }],
    actions: [
      { name: 'Bite', toHit: 6, damage: '1d10 + 4 Piercing', text: 'Melee, reach 5 ft. The target makes a DC 14 Constitution save: 3d6 Poison damage on a failure, half on a success.' },
    ],
  },
  {
    id: 'steel-leaf-kavu', name: 'Steel Leaf Kavu', source: 'planeShift2014', size: 'large', type: 'Beast', cr: 4,
    ac: 16, hp: 142, hitDice: '15d10 + 60', speed: { walk: 40 },
    abilities: { str: 20, dex: 12, con: 18, int: 6, wis: 14, cha: 8 },
    skills: 'Perception +4', senses: 'Darkvision 60 ft., Passive Perception 14', languages: 'understands Elvish', habitats: ['forest'],
    traits: [{ name: 'Raking Charge', text: 'Moving at least 20 feet straight at a creature and then hitting it with a Bite attack on the same turn forces a DC 15 Strength save; on a failure the target has the Prone condition. Against a Prone target it can then make a Rend attack as a Bonus Action.' }],
    actions: [
      { name: 'Bite', toHit: 7, damage: '2d8 + 5 Piercing', text: 'Melee, reach 5 ft.' },
      { name: 'Rend', toHit: 7, damage: '4d8 + 5 Slashing', text: 'Melee, reach 5 ft. Only against a Prone creature.' },
    ],
  },
  {
    id: 'sky-leviathan', name: 'Sky Leviathan', source: 'planeShift2014', size: 'gargantuan', type: 'Beast', cr: 10,
    ac: 14, hp: 247, hitDice: '15d20 + 90', speed: { walk: 0, fly: 50, hover: true },
    abilities: { str: 28, dex: 7, con: 22, int: 1, wis: 8, cha: 4 },
    saves: 'CON +10, WIS +3', senses: 'Passive Perception 9', habitats: ['planar'],
    actions: [
      { name: 'Bite', toHit: 9, damage: '3d8 + 9 Piercing', text: 'Melee, reach 10 ft. A Large or smaller creature must succeed on a DC 18 Dexterity save or be swallowed. A swallowed creature is Blinded and Restrained, has Total Cover from outside, and takes 6d6 Acid damage at the start of each of the leviathan\'s turns. If the leviathan takes 30 or more damage in one turn from a creature inside it, it must succeed on a DC 21 Constitution save at the end of that turn or spit up every swallowed creature, which lands Prone within 10 feet of it. If the leviathan dies, a swallowed creature is no longer Restrained and can climb out using 20 feet of movement and is Prone.' },
    ],
  },
];
