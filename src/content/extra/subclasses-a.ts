/**
 * More subclasses for Barbarian, Bard, Fighter, Monk and Paladin: World of Warcraft,
 * Arcana Unleashed, Heroes of Faerûn, Ravenloft, D&D Beyond Drops, and the 2014 Oath of Conquest
 * adapted to the 2024 Paladin. Text is our own short summary of the rules.
 */
import type { FeatureRoll, OptionDef, SubclassDef } from '../types';

/** Third-caster prepared spells by class level (Warrior of the Mystic Arts). */
const THIRD_CASTER_PREPARED = [0, 0, 3, 4, 4, 4, 5, 6, 6, 7, 8, 8, 9, 10, 10, 11, 11, 11, 12, 13];
/** Two cantrips from level 3, three from level 10. */
const THIRD_CASTER_CANTRIPS = [0, 0, 2, 2, 2, 2, 2, 2, 2, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3];

// ---------------------------------------------------------------------------------------------
// Barbarian

const pathOfTheElements: SubclassDef = {
  id: 'elements-barbarian',
  classId: 'barbarian',
  name: 'Path of the Elements',
  source: 'wow',
  summary: 'A shaman-like barbarian who hurls ice, lava and lightning while raging and shrugs off the elements.',
  features: [
    {
      id: 'raging-elements',
      name: 'Raging Elements',
      level: 3,
      activation: 'bonus',
      text: 'When you enter your Rage, and as a Bonus Action on later turns while it lasts, pick one effect; it rolls a number of dice equal to your Rage Damage bonus, and saves use DC 8 + CON modifier + Proficiency Bonus. Icefury: a melee or ranged spell attack (using CON) against a creature within 30 feet deals that many d8 Cold, and its next Fire damage before the end of your next turn deals +1d10 Fire. Lava Burst: a creature you can see within 30 feet makes a DEX save, taking that many d4 Fire (half on a success) and on a failure its next Lightning damage by the end of your next turn deals +1d8. Lightning Bolt: a creature you can see within 30 feet makes a DEX save, taking that many d6 Lightning (half on a success) and on a failure its next Cold damage by the end of your next turn deals +1d6.',
    },
    {
      id: 'echo-of-the-elements',
      name: 'Echo of the Elements',
      level: 6,
      text: 'You know the Elementalism cantrip. You can also expend a use of your Rage to cast Daylight, Water Walk or Wind Wall. Wisdom is your spellcasting ability for these.',
      grants: {
        spells: [{ id: 'elementalism', ability: 'wis' }, { id: 'daylight', ability: 'wis' }, { id: 'water-walk', ability: 'wis' }, { id: 'wind-wall', ability: 'wis' }],
      },
    },
    {
      id: 'primordial-bond',
      name: 'Primordial Bond',
      level: 10,
      text: 'While raging, you have Resistance to Cold, Fire and Lightning damage.',
    },
    {
      id: 'elemental-overload',
      name: 'Elemental Overload',
      level: 14,
      text: "Your Raging Elements get stronger. Icefury: hit or miss, the target subtracts half the total rolled (round down) from its next damage roll before the start of your next turn. Lava Burst: whatever the save, the target and each enemy within 10 feet of it start burning. Lightning Bolt: whatever the save, the bolt jumps to another creature you can see within 30 feet of the target, which makes a DEX save against the same damage (half on a success).",
    },
  ],
};

const pathOfTheSpiritualGuardian: SubclassDef = {
  id: 'spiritual-guardian',
  classId: 'barbarian',
  name: 'Path of the Spiritual Guardian',
  source: 'wow',
  summary: 'A barbarian watched over by ancestral spirits that harry foes, shield allies and whisper omens.',
  features: [
    {
      id: 'spiritual-protectors',
      name: 'Spiritual Protectors',
      level: 3,
      roll: { dice: '1d4', kind: 'damage', label: 'Cold, Fire or Lightning', onHit: { name: 'Spiritual Protectors: Strike (while raging)', whileEffect: 'rage' } },
      text: "While raging, when you hit a creature with a weapon or Unarmed Strike, choose one effect. Distract: until the start of your next turn it has Disadvantage on attack rolls against anyone other than you (and other barbarians with this feature). Hinder: you can apply the Slow mastery property on top of the weapon's own mastery. Strike: it takes an extra 1d4 Cold, Fire or Lightning damage (your choice).",
    },
    {
      id: 'spirit-shield',
      name: 'Spirit Shield',
      level: 6,
      activation: 'reaction',
      roll: { dice: '{col:rage-damage}d6', kind: 'other', label: 'Damage prevented' },
      text: 'While raging, when a creature you can see within 30 feet takes damage, you can take a Reaction to reduce that damage by the total of a number of d6s equal to your Rage Damage bonus.',
    },
    {
      id: 'consult-the-spirits',
      name: 'Consult the Spirits',
      level: 10,
      uses: { count: 1, recharge: 'short' },
      text: 'You can cast Augury or Clairvoyance without a spell slot or Material components, using Wisdom; Clairvoyance sends one of your invisible spirits to the spot instead of a sensor. Once per Short or Long Rest.',
      grants: { spells: [{ id: 'augury', ability: 'wis' }, { id: 'clairvoyance', ability: 'wis' }] },
    },
    {
      id: 'spirits-fury',
      name: "Spirits' Fury",
      level: 14,
      text: 'Once per turn, when you roll an 18, 19 or 20 on the d20 for a Melee weapon attack made as part of the Attack action, you can make one more attack with that weapon as part of the same action.',
    },
  ],
};

// ---------------------------------------------------------------------------------------------
// Bard

const collegeOfSpirits: SubclassDef = {
  id: 'spirits',
  classId: 'bard',
  name: 'College of Spirits',
  source: 'ravenloft',
  summary: 'A medium who channels random spirits of the dead through Bardic Inspiration to heal, harm or confound.',
  features: [
    {
      id: 'channeler',
      name: 'Channeler',
      level: 3,
      text: 'You know Guidance, and its range is 60 feet when you cast it. You gain proficiency with Playing Cards, and you can use them, a crystal or orb Arcane Focus, a Candle or an Ink Pen as your Spellcasting Focus for Bard spells.',
      grants: { spells: [{ id: 'guidance' }], tools: ['Playing Cards'] },
    },
    {
      id: 'spirits-from-beyond',
      name: 'Spirits from Beyond',
      level: 3,
      activation: 'action',
      roll: { dice: '1{col:bardic-die}', kind: 'other', label: 'Spirit die (BI)' },
      text: "When you take the Bonus Action to give Bardic Inspiration, you can instead roll the die and channel the matching spirit; it stays until you unleash it or finish a Short or Long Rest. As a Bonus Action you can expend a Bardic Inspiration use to choose a spirit numbered up to your die's highest face instead. As a Magic action, unleash it on a creature you can see within 30 feet (saves use your spell save DC; BI = a roll of your Bardic die). 1 Beloved: heals BI + CHA. 2 Sharpshooter: BI + CHA Force. 3 Avenger: until the end of your next turn, creatures hitting it in melee take BI Force. 4 Renegade: it can use its Reaction to teleport 30 feet. 5 Fortune Teller: Advantage on D20 Tests until the start of your next turn. 6 Wayfarer: Temp HP = BI + Bard level and +10 ft Speed while they last. 7 Trickster: WIS save or 2 BI Psychic and Charmed until the start of your next turn (half, not charmed, on a success). 8 Shade: Invisible until the end of its next turn or until it attacks, deals damage or casts; then each creature within 5 feet makes a CON save or takes 2 BI Necrotic. 9 Arsonist: DEX save, 4 BI Fire (half on a success). 10 Coward: it and chosen creatures within 30 feet make WIS saves or are Frightened until the start of your next turn (Speed halved, action or Bonus Action, not both). 11 Brute: chosen creatures within 30 feet of it make STR saves, 3 BI Thunder and Prone (half, not prone, on a success). 12 Priest: heals 2 BI and ends Blinded, Charmed, Deafened, Paralyzed, Poisoned or Stunned.",
    },
    {
      id: 'empowered-channeling',
      name: 'Empowered Channeling',
      level: 6,
      uses: { count: 1, recharge: 'long' },
      text: 'Once per turn, when a Bard spell you cast with a spell slot deals damage or restores HP, add 1d6 to one damage roll or to the healing. You always have Spirit Guardians prepared and can cast it once per Long Rest without a slot; when you cast it you can give you and allies in its Emanation Half Cover (once per Short or Long Rest).',
      grants: { spells: [{ id: 'spirit-guardians', free: 'feature' }] },
    },
    {
      id: 'mystical-connection',
      name: 'Mystical Connection',
      level: 14,
      text: 'When you roll on the Spirits from Beyond table, roll twice and pick either result; on doubles you can pick any spirit on the table.',
    },
  ],
};

const collegeOfTheMoon: SubclassDef = {
  id: 'moon-bard',
  classId: 'bard',
  name: 'College of the Moon',
  source: 'faerun',
  summary: 'A moonlit bard steeped in druidic lore who slips away unseen and bolsters healing with lunar magic.',
  features: [
    {
      id: 'moons-inspiration',
      name: "Moon's Inspiration",
      level: 3,
      roll: { dice: '1{col:bardic-die}', kind: 'other', label: 'Added to the healing (Lunar Vitality)' },
      text: "Inspired Eclipse: when you take the Bonus Action to give Bardic Inspiration, you can also turn Invisible and teleport up to 30 feet to a space you can see; the invisibility lasts until the start of your next turn and ends right after you attack, deal damage or cast a spell. Lunar Vitality: once per turn, when a spell of yours restores HP, you can expend a Bardic Inspiration die to add its roll to the healing, and the creature's Speed rises by 10 feet until the end of its next turn.",
    },
    {
      id: 'primal-lore',
      name: 'Primal Lore',
      level: 3,
      text: "You learn Druidic and one Druid cantrip, which counts as a Bard spell for you but not against your cantrips known; you can swap it for another Druid cantrip whenever you gain a Bard level. You also gain proficiency in Animal Handling, Insight, Medicine, Nature, Perception or Survival.",
      grants: { languages: ['Druidic'] },
      choices: [
        { id: 'cantrip', kind: 'cantrip', count: 1, spellList: 'druid' },
        { id: 'skill', kind: 'skill', count: 1, from: ['animalHandling', 'insight', 'medicine', 'nature', 'perception', 'survival'] },
      ],
    },
    {
      id: 'blessing-of-moonlight',
      name: 'Blessing of Moonlight',
      level: 6,
      uses: { count: 1, recharge: 'long' },
      text: 'You always have Moonbeam prepared. Once per Long Rest, when you cast it you can glow with Dim Light out to 5 feet while it lasts; whenever a creature fails its save against that Moonbeam, another creature of your choice you can see within 60 feet regains 2d4 HP.',
      grants: { spells: [{ id: 'moonbeam' }] },
    },
    {
      id: 'eventides-splendor',
      name: "Eventide's Splendor",
      level: 14,
      roll: { dice: '1d6', kind: 'other', label: 'Lunar Vitality without a Bardic Inspiration die' },
      text: 'Shadow of the New Moon: when you use Inspired Eclipse, the creature you inspired can also turn Invisible and take a Reaction to teleport up to 30 feet to a space it can see; it stays invisible until the start of its next turn. Vibrance of the Full Moon: when you use Lunar Vitality, you can roll 1d6 instead of expending a Bardic Inspiration die.',
    },
  ],
};

// ---------------------------------------------------------------------------------------------
// Fighter

const ARCANE_SHOTS: OptionDef[] = [
  {
    id: 'banishing-shot',
    name: 'Banishing Shot',
    text: 'Extra 1 Arcane Shot die of Psychic damage; on a failed CHA save the target is banished until the end of its next turn (Incapacitated, Speed 0), then returns to its space or the nearest free one.',
  },
  {
    id: 'beguiling-shot',
    name: 'Beguiling Shot',
    text: 'Extra 2 dice of Psychic damage; on a failed WIS save the target is Charmed by you or an ally within 30 feet of it until the start of your next turn, ending early if the charmer attacks, damages or forces a save on it.',
  },
  {
    id: 'bursting-shot',
    name: 'Bursting Shot',
    text: 'After the damage, the target and every creature within 10 feet of it take 2 dice of Force damage.',
  },
  {
    id: 'enfeebling-shot',
    name: 'Enfeebling Shot',
    text: 'Extra 2 dice of Necrotic damage; on a failed CON save the target is Poisoned until the end of its next turn, and each hit it lands deals 1 die less damage while poisoned this way.',
  },
  {
    id: 'grasping-shot',
    name: 'Grasping Shot',
    text: 'Extra 1 die of Slashing damage; on a failed STR save the target is Restrained for 1 minute or until you use this again. It or a creature within reach can take an action to make a STR (Athletics) check against your DC to free it.',
  },
  {
    id: 'piercing-shot',
    name: 'Piercing Shot',
    text: "No attack roll: the shot flies in a 30-foot-long, 1-foot-wide Line, ignoring cover. Each creature in it makes a DEX save, taking the weapon's damage plus 2 dice of Piercing on a failure, or half on a success.",
  },
  {
    id: 'seeking-shot',
    name: 'Seeking Shot',
    text: "No attack roll: pick a creature you have seen in the last minute. The shot curves around corners, ignoring Half and Three-Quarters Cover; if the target is within long range it makes a DEX save, taking the weapon's damage plus 2 dice of Force and revealing its location on a failure, or half damage on a success.",
  },
  {
    id: 'shadow-shot',
    name: 'Shadow Shot',
    text: 'Extra 1 die of Psychic damage; on a failed WIS save the target is Blinded until the end of its next turn.',
  },
];

/** The Arcane Shot die by Fighter level (d6, d8 at 10, d10 at 15, d12 at 18), one or two of them. */
const SHOT_DIE = (n: 1 | 2) => `{at:3=${n}d6,10=${n}d8,15=${n}d10,18=${n}d12}`;
/** What each option rolls: extra damage on the hit (offered on ranged attack rows), or with no attack roll. */
const SHOT_ROLL: Record<string, FeatureRoll> = {
  'banishing-shot': { dice: SHOT_DIE(1), kind: 'damage', label: 'Psychic', onHit: { weapon: 'ranged', oncePerTurn: true, name: 'Banishing Shot' } },
  'beguiling-shot': { dice: SHOT_DIE(2), kind: 'damage', label: 'Psychic', onHit: { weapon: 'ranged', oncePerTurn: true, name: 'Beguiling Shot' } },
  'bursting-shot': { dice: SHOT_DIE(2), kind: 'damage', label: 'Force (the target and each creature within 10 feet)', onHit: { weapon: 'ranged', oncePerTurn: true, name: 'Bursting Shot' } },
  'enfeebling-shot': { dice: SHOT_DIE(2), kind: 'damage', label: 'Necrotic', onHit: { weapon: 'ranged', oncePerTurn: true, name: 'Enfeebling Shot' } },
  'grasping-shot': { dice: SHOT_DIE(1), kind: 'damage', label: 'Slashing', onHit: { weapon: 'ranged', oncePerTurn: true, name: 'Grasping Shot' } },
  'piercing-shot': { dice: SHOT_DIE(2), kind: 'damage', label: "Piercing, on top of the weapon's damage (half on a success)" },
  'seeking-shot': { dice: SHOT_DIE(2), kind: 'damage', label: "Force, on top of the weapon's damage (half on a success)" },
  'shadow-shot': { dice: SHOT_DIE(1), kind: 'damage', label: 'Psychic', onHit: { weapon: 'ranged', oncePerTurn: true, name: 'Shadow Shot' } },
};
/** Every option spends an Arcane Shot use. */
const SHOTS: OptionDef[] = ARCANE_SHOTS.map((o) => ({ ...o, cost: { feature: 'arcane-shot' }, roll: SHOT_ROLL[o.id] }));

const arcaneArcher: SubclassDef = {
  id: 'arcane-archer',
  classId: 'fighter',
  name: 'Arcane Archer',
  source: 'arcanaUnleashed',
  summary: 'An elf-taught archer who weaves magic into arrows for banishing, bursting and seeking shots.',
  features: [
    {
      id: 'arcane-lore',
      name: 'Arcane Lore',
      level: 3,
      text: 'You learn Druidcraft or Prestidigitation (Intelligence is its spellcasting ability) and gain proficiency in Arcana and Nature; for each of these you already have, pick another Fighter skill instead.',
      grants: { skills: ['arcana', 'nature'] },
      choices: [
        {
          id: 'cantrip',
          kind: 'option',
          count: 1,
          label: 'Choose a cantrip',
          options: [
            { id: 'druidcraft', name: 'Druidcraft', text: 'You know Druidcraft, using Intelligence.', grants: { spells: [{ id: 'druidcraft', ability: 'int' }] } },
            { id: 'prestidigitation', name: 'Prestidigitation', text: 'You know Prestidigitation, using Intelligence.', grants: { spells: [{ id: 'prestidigitation', ability: 'int' }] } },
          ],
        },
      ],
    },
    {
      id: 'arcane-shot',
      name: 'Arcane Shot',
      level: 3,
      uses: { count: 'mod:int', recharge: 'short' },
      roll: { dice: '{at:3=1d6,10=1d8,15=1d10,18=1d12}', kind: 'other', label: 'Arcane Shot die' },
      text: 'You learn two Arcane Shot options (one more at Fighter levels 7, 10, 15 and 18; swap one whenever you learn one). Once per turn, when you make a ranged attack with an Ammunition weapon, apply one, usually on a hit. Uses equal your INT modifier (min 1), all regained on a Short or Long Rest. Your Arcane Shot die is a d6 (d8 at level 10, d10 at 15, d12 at 18); saves use DC 8 + INT modifier + Proficiency Bonus.',
      choices: [{ id: 'shots', kind: 'option', count: 2, group: 'arcane-shots', label: 'Choose 2 Arcane Shots', options: SHOTS }],
    },
    {
      id: 'curving-shot',
      name: 'Curving Shot',
      level: 7,
      activation: 'bonus',
      text: "When you miss with a ranged Ammunition attack, take a Bonus Action to reroll the attack against another creature you can see within the weapon's range and within 60 feet of the first target.",
    },
    {
      id: 'magical-ammunition',
      name: 'Magical Ammunition',
      level: 7,
      activation: 'action',
      uses: { count: 1, recharge: 'short' },
      text: 'As a Magic action, fire nonmagical ammunition into a solid surface you can see in range; it sticks there and is destroyed when the effect ends (remove it as a Magic action to end it early). Darkening: 15-foot Emanation for 1 minute that snuffs nonmagical flames and gives a -5 penalty to Perception checks and Passive Perception. Unlocking: a knock audible 300 feet away opens one nonmagical lock, stuck or barred object in a 15-foot Emanation. Vine: a climbable 120-foot vine that withers after 10 minutes. Once per Short or Long Rest, or restore it by expending a Second Wind use.',
    },
    {
      id: 'additional-shot-7',
      name: 'Additional Arcane Shot',
      level: 7,
      text: 'You learn one more Arcane Shot option.',
      choices: [{ id: 'shots', kind: 'option', count: 1, group: 'arcane-shots', label: 'Choose 1 Arcane Shot', options: SHOTS }],
    },
    {
      id: 'ever-ready-shot',
      name: 'Ever-Ready Shot',
      level: 10,
      text: 'When you roll Initiative, you regain one expended use of Arcane Shot. Your Arcane Shot die becomes a d8.',
    },
    {
      id: 'additional-shot-10',
      name: 'Additional Arcane Shot',
      level: 10,
      text: 'You learn one more Arcane Shot option.',
      choices: [{ id: 'shots', kind: 'option', count: 1, group: 'arcane-shots', label: 'Choose 1 Arcane Shot', options: SHOTS }],
    },
    {
      id: 'indomitable-teleport',
      name: 'Indomitable Teleport',
      level: 15,
      text: 'When you succeed on the save you reroll with Indomitable, you can teleport up to 60 feet to an unoccupied space you can see. Your Arcane Shot die becomes a d10.',
    },
    {
      id: 'additional-shot-15',
      name: 'Additional Arcane Shot',
      level: 15,
      text: 'You learn one more Arcane Shot option.',
      choices: [{ id: 'shots', kind: 'option', count: 1, group: 'arcane-shots', label: 'Choose 1 Arcane Shot', options: SHOTS }],
    },
    {
      id: 'masterful-shots',
      name: 'Masterful Shots',
      level: 18,
      activation: 'reaction',
      text: 'When a creature you can see misses you with an attack, take a Reaction to move up to half your Speed without provoking Opportunity Attacks, then make a ranged attack against it if it is in range. Your Arcane Shot die becomes a d12.',
    },
    {
      id: 'additional-shot-18',
      name: 'Additional Arcane Shot',
      level: 18,
      text: 'You learn one more Arcane Shot option.',
      choices: [{ id: 'shots', kind: 'option', count: 1, group: 'arcane-shots', label: 'Choose 1 Arcane Shot', options: SHOTS }],
    },
  ],
};

const banneret: SubclassDef = {
  id: 'banneret',
  classId: 'fighter',
  name: 'Banneret',
  source: 'faerun',
  summary: 'A knightly envoy and battlefield leader whose recovery and surges rally nearby allies.',
  features: [
    {
      id: 'knightly-envoy',
      name: 'Knightly Envoy',
      level: 3,
      text: 'You can cast Comprehend Languages, but only as a Ritual, using Charisma. You learn one language, which you can swap after a Long Rest for one you heard, saw signed or read in the last 24 hours. You also gain proficiency in Insight, Intimidation, Persuasion or Performance.',
      grants: { spells: [{ id: 'comprehend-languages', ability: 'cha' }] },
      choices: [
        { id: 'language', kind: 'language', count: 1 },
        { id: 'skill', kind: 'skill', count: 1, from: ['insight', 'intimidation', 'persuasion', 'performance'] },
      ],
    },
    {
      id: 'group-recovery',
      name: 'Group Recovery',
      level: 3,
      uses: { count: 1, recharge: 'short' },
      roll: { dice: '1d4+{level}', kind: 'other', label: 'Hit Points each chosen ally regains' },
      text: 'When you use Second Wind to regain HP, up to your CHA modifier (min 1) allies within 30 feet of you each regain 1d4 + your Fighter level HP. Once per Short or Long Rest.',
    },
    {
      id: 'team-tactics',
      name: 'Team Tactics',
      level: 7,
      text: 'Allies you pick for Group Recovery have Advantage on D20 Tests until the start of your next turn.',
    },
    {
      id: 'rallying-surge',
      name: 'Rallying Surge',
      level: 10,
      text: 'When you use Action Surge, up to your CHA modifier (min 1) allies within 30 feet can each immediately take a Reaction to make one weapon attack or Unarmed Strike, or to move up to half their Speed without provoking Opportunity Attacks.',
    },
    {
      id: 'shared-resilience',
      name: 'Shared Resilience',
      level: 15,
      activation: 'reaction',
      text: 'When an ally you can see within 60 feet fails a save, take a Reaction and expend a use of Indomitable to let it reroll with a bonus equal to your Fighter level; it must use the new roll.',
    },
    {
      id: 'inspiring-commander',
      name: 'Inspiring Commander',
      level: 18,
      text: 'Group Recovery and Rallying Surge reach 60 feet instead of 30. You are immune to the Charmed and Frightened conditions.',
      grants: { conditionImmunities: ['charmed', 'frightened'] },
    },
  ],
};

const sorrowKnight: SubclassDef = {
  id: 'sorrow-knight',
  classId: 'fighter',
  name: 'Sorrow Knight',
  source: 'dndbDrops',
  summary: 'A gloomy warrior bound to the Shadowfell whose despairing strikes deal Psychic harm and sap the will.',
  features: [
    {
      id: 'despairing-strikes',
      name: 'Despairing Strikes',
      level: 3,
      uses: { count: [0, 0, 3, 3, 3, 3, 3, 3, 3, 4, 4, 4, 4, 4, 5, 5, 5, 5, 5, 5], recharge: 'short' },
      roll: { dice: '{at:3=1d8,10=1d10,15=1d12}', kind: 'damage', label: 'Psychic', onHit: { spends: true, name: 'Despairing Strike' } },
      text: 'You have Despairing Strike dice: three d8s (four d10s at Fighter level 10, five d12s at 15), all regained on a Short or Long Rest. When you hit with a weapon attack, expend one die (one per attack) for extra Psychic damage equal to its roll and one effect (DC 8 + WIS modifier + Proficiency Bonus). Abandoned: INT save or Deafened until the end of your next turn, treating every creature it sees as an enemy. Dread: it has Disadvantage on its next save before the start of your next turn.',
    },
    {
      id: 'solemn-gaze',
      name: 'Solemn Gaze',
      level: 3,
      activation: 'action',
      uses: { count: 'mod:wis', recharge: 'long' },
      text: 'You gain Darkvision 60 feet (or +60 feet if you have it). As a Magic action, a creature you can see within 30 feet makes a WIS save; on a failure you learn one emotion ruling its mind (it knows if it saw you). Uses equal your WIS modifier (min 1) per Long Rest.',
      grants: { darkvision: 60 },
    },
    {
      id: 'dreaded-appearance',
      name: 'Dreaded Appearance',
      level: 7,
      text: 'When you use Tactical Shift, you can teleport to a space you can see within 30 feet instead of moving. Then each creature you choose within 5 feet makes a WIS save, taking a Despairing Strike die of Psychic damage and becoming Frightened until the end of your next turn on a failure, or half damage on a success.',
    },
    {
      id: 'unsettled-strikes',
      name: 'Unsettled Strikes',
      level: 10,
      text: 'New Despairing Strike effects. Apathetic: WIS save or Incapacitated until the start of your next turn, able to answer only in single words. Lost: CHA save or Blinded with Speed 0 until the end of its next turn (Speed halved on a success). Weary: CON save or gain 1 Exhaustion level (no higher than 2 this way), removed at the end of your next turn.',
    },
    {
      id: 'grim-constitution',
      name: 'Grim Constitution',
      level: 15,
      text: 'You have Resistance to Necrotic and Psychic damage. When something would reduce your HP maximum, you can make a DC 15 CON save to prevent it; the DC rises by 5 for each later use and resets on a Short or Long Rest.',
      grants: { resistances: ['necrotic', 'psychic'] },
    },
    {
      id: 'grieving-mantle',
      name: 'Grieving Mantle',
      level: 18,
      text: 'When you use Action Surge, you attune to the Shadowfell for 1 minute or until Incapacitated. While attuned, when an attack hits you, you can take a Reaction to turn insubstantial and reduce its damage to 0; and you are immune to (and freed from) the Charmed and Frightened conditions.',
    },
  ],
};

// ---------------------------------------------------------------------------------------------
// Monk

const warriorOfMysticBrews: SubclassDef = {
  id: 'mystic-brews',
  classId: 'monk',
  name: 'Warrior of Mystic Brews',
  source: 'wow',
  summary: 'A swaying brewmaster monk who fights with drunken technique and conjures magical beverages.',
  features: [
    {
      id: 'bonus-proficiencies',
      name: 'Bonus Proficiencies',
      level: 3,
      text: "You gain proficiency in Performance (or another Monk skill if you have it) and with Brewer's Supplies.",
      grants: { skills: ['performance'], tools: ["Brewer's Supplies"] },
    },
    {
      id: 'drunken-technique',
      name: 'Drunken Technique',
      level: 3,
      text: 'When you spend a Focus Point on Patient Defense, your Speed increases by 10 feet until the end of the turn and you can make one Unarmed Strike right after that Bonus Action.',
    },
    {
      id: 'tipsy-sway',
      name: 'Tipsy Sway',
      level: 6,
      activation: 'reaction',
      text: 'Standing up from Prone costs you only 5 feet of movement. When an enemy misses you with a melee attack, you can take a Reaction and spend 1 Focus Point to make it hit another creature of your choice within 5 feet of you (not the attacker).',
    },
    {
      id: 'mystic-brew',
      name: 'Mystic Brew',
      level: 6,
      cost: { feature: 'monks-focus', amount: 1, optional: true },
      text: "After a Short or Long Rest, holding Brewer's Supplies, you magically make a pint of one beverage (it vanishes at your next rest). Only you benefit; drinking takes 1 minute and lasts 1 hour or until you drink another (spend 1 Focus Point when brewing to make it 8 hours). Cinnamon Dragon: as a Magic action, breathe a 30-foot Cone of fire; DEX save (DC 8 + WIS modifier + PB) or take four Martial Arts dice of Fire and be Poisoned until the end of its next turn (half, no poison, on a success). Heavenly Spirit: Resistance to two of Cold, Necrotic, Psychic and Radiant. Refreshing Dip: a pool of Martial Arts dice equal to WIS modifier + half your Monk level; when you regain HP, roll one to heal that much more.",
    },
    {
      id: 'wizened-brewer',
      name: 'Wizened Brewer',
      level: 11,
      text: "New beverages. Blue Lightning: when you take a Reaction other than an Opportunity Attack or a spell, you can make one Unarmed Strike as part of it. Drunkard's Luck: gain Heroic Inspiration if you lack it, and you can give it to yourself whenever you make an ability check or save without it. Stumbling Monk: after a Bonus Action other than Patient Defense, you can immediately use Patient Defense.",
    },
    {
      id: 'master-brewer',
      name: 'Master Brewer',
      level: 17,
      text: 'When you create a beverage, you can pick two different options; that one drink grants both.',
    },
    {
      id: 'intoxicated-frenzy',
      name: 'Intoxicated Frenzy',
      level: 17,
      text: 'Right after Patient Defense, you can move up to your Speed; each time you come within 5 feet of a creature during the move you can make an Unarmed Strike against it (once per creature per turn), and on a hit it must succeed on a DEX save or fall Prone.',
    },
  ],
};

const warriorOfTheMysticArts: SubclassDef = {
  id: 'mystic-arts',
  classId: 'monk',
  name: 'Warrior of the Mystic Arts',
  source: 'arcanaUnleashed',
  summary: 'A monk who casts Sorcerer spells with Wisdom and trades spell slots for Focus Points.',
  spellcasting: {
    kind: 'third',
    ability: 'wis',
    list: 'sorcerer',
    fromLevel: 3,
    cantrips: THIRD_CASTER_CANTRIPS,
    prepared: THIRD_CASTER_PREPARED,
  },
  features: [
    {
      id: 'spellcasting',
      name: 'Spellcasting',
      level: 3,
      text: 'Cast Sorcerer spells using Wisdom, with an Arcane Focus as your focus. You know two Sorcerer cantrips (three at Monk level 10) and prepare level 1+ Sorcerer spells as shown on your table; swap one cantrip and one prepared spell whenever you gain a Monk level.',
    },
    {
      id: 'mystic-fighting-style',
      name: 'Mystic Fighting Style',
      level: 6,
      text: 'When you take the Attack action, you can replace one Unarmed Strike with casting one of your Sorcerer cantrips that takes an action.',
    },
    {
      id: 'mystic-focus',
      name: 'Mystic Focus',
      level: 6,
      text: 'Expend a spell slot (no action) to regain Focus Points equal to its level. When you finish a Short Rest or use Uncanny Metabolism, you can spend Focus Points to recover one spell slot: level 1 for 2 points, level 2 for 3 (Monk level 7+), level 3 for 5 (level 13+), level 4 for 6 (level 19+).',
    },
    {
      id: 'focused-strike',
      name: 'Focused Strike',
      level: 11,
      text: 'When you use Stunning Strike, the target has Disadvantage on saves against your spells until the start of your next turn, whether or not it resists the stun.',
    },
    {
      id: 'improved-mystic-fighting-style',
      name: 'Improved Mystic Fighting Style',
      level: 17,
      text: 'When you use Flurry of Blows, you can replace two of its Unarmed Strikes with casting one of your level 1 or 2 Sorcerer spells that takes an action, as part of the same Bonus Action.',
    },
  ],
};

// ---------------------------------------------------------------------------------------------
// Paladin

const RUNES: OptionDef[] = [
  {
    id: 'blood',
    name: 'Rune of Blood',
    text: 'When inscribed, and after each Long Rest while it stays, gain Temp HP equal to CHA modifier + Paladin level; while wielding the weapon you gain them again whenever you drop an enemy to 0 HP. Adds Vampiric Blood, Spiritual Weapon, Leeching Strike, Black Tentacles and Bonestorm to your oath spells.',
    features: [
      { id: 'blood-spells-3', name: 'Blood Rune Spells', level: 3, hidden: true, text: 'Vampiric Blood is always prepared.', grants: { spells: [{ id: 'vampiric-blood' }] } },
      { id: 'blood-spells-5', name: 'Blood Rune Spells', level: 5, hidden: true, text: 'Spiritual Weapon is always prepared.', grants: { spells: [{ id: 'spiritual-weapon' }] } },
      { id: 'blood-spells-9', name: 'Blood Rune Spells', level: 9, hidden: true, text: 'Leeching Strike is always prepared.', grants: { spells: [{ id: 'leeching-strike' }] } },
      { id: 'blood-spells-13', name: 'Blood Rune Spells', level: 13, hidden: true, text: 'Black Tentacles is always prepared.', grants: { spells: [{ id: 'black-tentacles' }] } },
      { id: 'blood-spells-17', name: 'Blood Rune Spells', level: 17, hidden: true, text: 'Bonestorm is always prepared.', grants: { spells: [{ id: 'bonestorm' }] } },
    ],
  },
  {
    id: 'frost',
    name: 'Rune of Frost',
    text: 'While wielding the weapon, your weapon attacks, Paladin spells and Paladin features ignore Cold Resistance, and the extra attack from the Light property deals +1d4 Cold on a hit. Adds Chains of Ice, Frostscythe, Remorseless Winter, Ice Storm and Cone of Cold to your oath spells.',
    features: [
      { id: 'frost-spells-3', name: 'Frost Rune Spells', level: 3, hidden: true, text: 'Chains of Ice is always prepared.', grants: { spells: [{ id: 'chains-of-ice' }] } },
      { id: 'frost-spells-5', name: 'Frost Rune Spells', level: 5, hidden: true, text: 'Frostscythe is always prepared.', grants: { spells: [{ id: 'frostscythe' }] } },
      { id: 'frost-spells-9', name: 'Frost Rune Spells', level: 9, hidden: true, text: 'Remorseless Winter is always prepared.', grants: { spells: [{ id: 'remorseless-winter' }] } },
      { id: 'frost-spells-13', name: 'Frost Rune Spells', level: 13, hidden: true, text: 'Ice Storm is always prepared.', grants: { spells: [{ id: 'ice-storm' }] } },
      { id: 'frost-spells-17', name: 'Frost Rune Spells', level: 17, hidden: true, text: 'Cone of Cold is always prepared.', grants: { spells: [{ id: 'cone-of-cold' }] } },
    ],
  },
  {
    id: 'unholy',
    name: 'Rune of Unholy',
    text: 'While wielding the weapon, your weapon attacks, Paladin spells and Paladin features ignore Necrotic Resistance, and if it is Heavy, the first creature you hit with it each turn takes extra Necrotic damage equal to your CHA modifier (min 1). Adds Scourge Strike, Ray of Enfeeblement, Bestow Curse, Blight and Contagion to your oath spells.',
    features: [
      { id: 'unholy-spells-3', name: 'Unholy Rune Spells', level: 3, hidden: true, text: 'Scourge Strike is always prepared.', grants: { spells: [{ id: 'scourge-strike' }] } },
      { id: 'unholy-spells-5', name: 'Unholy Rune Spells', level: 5, hidden: true, text: 'Ray of Enfeeblement is always prepared.', grants: { spells: [{ id: 'ray-of-enfeeblement' }] } },
      { id: 'unholy-spells-9', name: 'Unholy Rune Spells', level: 9, hidden: true, text: 'Bestow Curse is always prepared.', grants: { spells: [{ id: 'bestow-curse' }] } },
      { id: 'unholy-spells-13', name: 'Unholy Rune Spells', level: 13, hidden: true, text: 'Blight is always prepared.', grants: { spells: [{ id: 'blight' }] } },
      { id: 'unholy-spells-17', name: 'Unholy Rune Spells', level: 17, hidden: true, text: 'Contagion is always prepared.', grants: { spells: [{ id: 'contagion' }] } },
    ],
  },
];

const oathOfTheEbonBlade: SubclassDef = {
  id: 'ebon-blade',
  classId: 'paladin',
  name: 'Oath of the Ebon Blade',
  source: 'wow',
  summary: 'An undead death knight who trades Lay On Hands for Death Coil and empowers a runeforged blade with blood, frost or unholy magic.',
  features: [
    {
      id: 'death-coil',
      name: 'Death Coil',
      roll: { dice: '1d8', kind: 'damage', label: 'Necrotic' },
      uses: { count: 'mod:cha+1', recharge: 'long', pool: 'dice' },
      level: 3,
      replaces: ['lay-on-hands'],
      activation: 'bonus',
      text: 'Replaces Lay On Hands. Your creature type is Undead. You have a pool of d8s equal to 1 + your CHA modifier (min 1), regained on a Long Rest. As a Bonus Action, spend up to your CHA modifier (min 1) dice on a creature you can see within 60 feet: it makes a CON save against your spell save DC, taking Necrotic damage equal to the roll (half on a success); an Undead target can instead regain that many HP.',
    },
    {
      id: 'runic-smite',
      name: 'Runic Smite',
      level: 3,
      replaces: ['paladins-smite'],
      text: "Replaces Paladin's Smite. You always have Rune Strike prepared and can cast it once per Long Rest without a spell slot.",
      grants: { spells: [{ id: 'rune-strike', free: 1 }] },
    },
    {
      id: 'ebon-blade-spells-3',
      name: 'Oath of the Ebon Blade Spells',
      level: 3,
      text: 'You always have these spells prepared once you reach the Paladin level: 3rd Death Grip; 5th Death and Decay; 9th Summon Undead; 13th Freedom of Movement; 17th Circle of Power. Your inscribed rune adds one more spell at each of those levels (see Runeforging).',
      grants: { spells: [{ id: 'death-grip' }] },
    },
    { id: 'ebon-blade-spells-5', name: 'Oath of the Ebon Blade Spells', level: 5, hidden: true, text: 'Death and Decay is always prepared.', grants: { spells: [{ id: 'death-and-decay' }] } },
    { id: 'ebon-blade-spells-9', name: 'Oath of the Ebon Blade Spells', level: 9, hidden: true, text: 'Summon Undead is always prepared.', grants: { spells: [{ id: 'summon-undead' }] } },
    { id: 'ebon-blade-spells-13', name: 'Oath of the Ebon Blade Spells', level: 13, hidden: true, text: 'Freedom of Movement is always prepared.', grants: { spells: [{ id: 'freedom-of-movement' }] } },
    { id: 'ebon-blade-spells-17', name: 'Oath of the Ebon Blade Spells', level: 17, hidden: true, text: 'Circle of Power is always prepared.', grants: { spells: [{ id: 'circle-of-power' }] } },
    {
      id: 'runeforging',
      name: 'Runeforging',
      level: 3,
      text: 'When you finish a Long Rest, inscribe a rune on a melee weapon you hold (or move it to another weapon). You can change which rune you know whenever you gain a Paladin level.',
      choices: [{ id: 'rune', kind: 'option', count: 1, label: 'Choose a rune', options: RUNES }],
    },
    {
      id: 'runic-power',
      name: 'Runic Power',
      level: 3,
      text: "Right after you cast Rune Strike, you can expend one use of Channel Divinity for your rune's effect. Blood: regain HP equal to the Necrotic damage Rune Strike dealt. Frost: the target and each enemy within 10 feet of it take 2d6 Cold. Unholy: the target is cursed until the end of your next turn and subtracts 1d6 from its next save, ending the curse.",
    },
    {
      id: 'undead-steed',
      name: 'Undead Steed',
      level: 5,
      activation: 'bonus',
      uses: { count: 1, recharge: 'long' },
      text: 'Your Find Steed mount can be Undead; its Otherworldly Slam deals Necrotic damage. Ghostly Stride (Undead steed, once per Long Rest): as a Bonus Action, the steed and rider can move through creatures and objects as Difficult Terrain this turn, each taking 1d10 Force damage if it ends its turn inside an object.',
    },
    {
      id: 'aura-of-deathly-endurance',
      name: 'Aura of Deathly Endurance',
      level: 7,
      text: 'You and allies in your Aura of Protection have Resistance to Cold, Necrotic and Psychic damage.',
      grants: { resistances: ['cold', 'necrotic', 'psychic'] },
    },
    {
      id: 'runic-strikes',
      name: 'Runic Strikes',
      grants: { mods: [{ target: 'damage', value: '1d8', weapon: 'melee', damageType: 'necrotic' }] },
      level: 11,
      replaces: ['radiant-strikes'],
      text: 'Replaces Radiant Strikes. When you hit with a melee weapon or Unarmed Strike, the target takes an extra 1d8 Necrotic damage.',
    },
    {
      id: 'improved-death-coil',
      name: 'Improved Death Coil',
      level: 14,
      replaces: ['restoring-touch'],
      text: 'Replaces Restoring Touch. Death Coil damage adds your CHA modifier (min 1) in Necrotic, save or not; an Undead healed by it regains extra HP equal to your Paladin level.',
    },
    {
      id: 'runic-mastery',
      name: 'Runic Mastery',
      level: 15,
      uses: { count: 1, recharge: 'long' },
      text: "Once per Long Rest, invoke your rune. Blood: as a Reaction when a creature you can see within 10 feet is hit, reduce the damage by your Paladin level and lose that many HP yourself. Frost: replace one attack of the Attack action with a 30-foot Cone; DEX save (spell save DC), 8d6 Cold, half on a success. Unholy: cast Summon Undead without Concentration for 1 minute; the spirit gains Temp HP equal to Paladin level + CHA modifier and its first hit each turn deals extra Necrotic equal to half your Paladin level (round up).",
    },
    {
      id: 'aspect-of-the-horsemen',
      name: 'Aspect of the Horsemen',
      level: 20,
      activation: 'bonus',
      uses: { count: 1, recharge: 'long' },
      text: "As a Bonus Action, for 10 minutes (or until you end it): you can restore a use of Runic Mastery by expending a level 4 spell slot, and Runic Power and Runic Mastery can use any rune's effect. Once per Long Rest, or restore the use with a level 5 spell slot.",
    },
  ],
};

const oathOfTheHoly: SubclassDef = {
  id: 'holy',
  classId: 'paladin',
  name: 'Oath of the Holy',
  source: 'wow',
  summary: 'A healer paladin who shines a beacon of light on an ally and turns radiant power into more healing.',
  features: [
    {
      id: 'holy-spells-3',
      name: 'Oath of the Holy Spells',
      level: 3,
      text: 'You always have these spells prepared once you reach the Paladin level: 3rd Cure Wounds, Healing Word; 5th Lesser Restoration, Prayer of Healing; 9th Dispel Magic, Mass Healing Word; 13th Aura of Life, Death Ward; 17th Greater Restoration, Mass Cure Wounds.',
      grants: { spells: [{ id: 'cure-wounds' }, { id: 'healing-word' }] },
    },
    { id: 'holy-spells-5', name: 'Oath of the Holy Spells', level: 5, hidden: true, text: 'Lesser Restoration and Prayer of Healing are always prepared.', grants: { spells: [{ id: 'lesser-restoration' }, { id: 'prayer-of-healing' }] } },
    { id: 'holy-spells-9', name: 'Oath of the Holy Spells', level: 9, hidden: true, text: 'Dispel Magic and Mass Healing Word are always prepared.', grants: { spells: [{ id: 'dispel-magic' }, { id: 'mass-healing-word' }] } },
    { id: 'holy-spells-13', name: 'Oath of the Holy Spells', level: 13, hidden: true, text: 'Aura of Life and Death Ward are always prepared.', grants: { spells: [{ id: 'aura-of-life' }, { id: 'death-ward' }] } },
    {
      id: 'holy-spells-17',
      name: 'Oath of the Holy Spells',
      level: 17,
      hidden: true,
      text: 'Greater Restoration and Mass Cure Wounds are always prepared.',
      grants: { spells: [{ id: 'greater-restoration' }, { id: 'mass-cure-wounds' }] },
    },
    {
      id: 'beacon-of-light',
      name: 'Beacon of Light',
      level: 3,
      activation: 'action',
      text: 'As a Magic action, expend one use of Channel Divinity to mark an ally within 60 feet for 1 minute: whenever you heal another creature with a spell or Lay On Hands, the marked ally regains half that many HP.',
    },
    {
      id: 'lightbringers-aura',
      name: "Lightbringer's Aura",
      level: 7,
      roll: { dice: '1d6', kind: 'heal', label: 'Extra, Bloodied target in your aura' },
      text: 'When a spell or Lay On Hands of yours heals a Bloodied creature in your Aura of Protection, it regains an extra 1d6 HP.',
    },
    {
      id: 'infusion-of-light',
      name: 'Infusion of Light',
      level: 15,
      text: 'When you cast a spell that deals Radiant damage, your Lay On Hands pool regains HP equal to the Radiant damage rolled; the pool can regain at most five times your Paladin level this way.',
    },
    {
      id: 'holy-deliverance',
      name: 'Holy Deliverance',
      level: 20,
      activation: 'bonus',
      uses: { count: 1, recharge: 'long' },
      roll: { dice: '{mod:cha}+{pb}', kind: 'heal', touch: true, label: 'Bloodied ally starting its turn in the aura' },
      text: 'As a Bonus Action, empower your Aura of Protection for 10 minutes (or until you end it): it is filled with sunlight-quality Bright Light, and an ally who starts its turn Bloodied in the aura regains HP equal to your CHA modifier + Proficiency Bonus. Once per Long Rest, or restore the use by expending a level 5 spell slot.',
    },
  ],
};

const oathOfTheNobleGenies: SubclassDef = {
  id: 'noble-genies',
  classId: 'paladin',
  name: 'Oath of the Noble Genies',
  source: 'faerun',
  summary: 'A paladin sworn to the genie nobility who adds elemental effects to smites and fights unarmored with genie grace.',
  features: [
    {
      id: 'noble-genies-spells-3',
      name: 'Oath of the Noble Genies Spells',
      level: 3,
      text: 'You always have these spells prepared once you reach the Paladin level: 3rd Chromatic Orb, Elementalism, Thunderous Smite; 5th Mirror Image, Phantasmal Force; 9th Fly, Gaseous Form; 13th Conjure Minor Elementals, Summon Elemental; 17th Banishing Smite, Contact Other Plane.',
      grants: { spells: [{ id: 'chromatic-orb' }, { id: 'elementalism' }, { id: 'thunderous-smite' }] },
    },
    { id: 'noble-genies-spells-5', name: 'Oath of the Noble Genies Spells', level: 5, hidden: true, text: 'Mirror Image and Phantasmal Force are always prepared.', grants: { spells: [{ id: 'mirror-image' }, { id: 'phantasmal-force' }] } },
    { id: 'noble-genies-spells-9', name: 'Oath of the Noble Genies Spells', level: 9, hidden: true, text: 'Fly and Gaseous Form are always prepared.', grants: { spells: [{ id: 'fly' }, { id: 'gaseous-form' }] } },
    {
      id: 'noble-genies-spells-13',
      name: 'Oath of the Noble Genies Spells',
      level: 13,
      hidden: true,
      text: 'Conjure Minor Elementals and Summon Elemental are always prepared.',
      grants: { spells: [{ id: 'conjure-minor-elementals' }, { id: 'summon-elemental' }] },
    },
    {
      id: 'noble-genies-spells-17',
      name: 'Oath of the Noble Genies Spells',
      level: 17,
      hidden: true,
      text: 'Banishing Smite and Contact Other Plane are always prepared.',
      grants: { spells: [{ id: 'banishing-smite' }, { id: 'contact-other-plane' }] },
    },
    {
      id: 'elemental-smite',
      name: 'Elemental Smite',
      level: 3,
      roll: { dice: '2d4', kind: 'damage', label: "Fire (Efreeti's Fury, each target)" },
      text: "Right after you cast Divine Smite, you can expend one use of Channel Divinity for one effect (saves use your spell save DC). Dao's Crush: the target is Grappled (escape DC = your spell save DC) and Restrained while grappled. Djinni's Escape: teleport up to 30 feet to a space you can see and turn semi-incorporeal until the end of your next turn (Resistance to Bludgeoning, Piercing and Slashing; immune to Grappled, Prone and Restrained). Efreeti's Fury: the target takes an extra 2d4 Fire, and another creature you can see within 30 feet also takes 2d4 Fire. Marid's Surge: the target and chosen creatures within 10 feet of you make a STR save or are pushed 15 feet away and knocked Prone.",
    },
    {
      id: 'genies-splendor',
      name: "Genie's Splendor",
      level: 3,
      text: 'While you wear no armor, your base AC is 10 + your DEX and CHA modifiers (a Shield still works). You also gain proficiency in Acrobatics, Intimidation, Performance or Persuasion.',
      grants: { unarmoredAc: { abilities: ['cha'] } },
      choices: [{ id: 'skill', kind: 'skill', count: 1, from: ['acrobatics', 'intimidation', 'performance', 'persuasion'] }],
    },
    {
      id: 'aura-of-elemental-shielding',
      name: 'Aura of Elemental Shielding',
      level: 7,
      text: 'Choose Acid, Cold, Fire, Lightning or Thunder: you and allies in your Aura of Protection have Resistance to it. You can switch the type at the start of each of your turns (no action).',
    },
    {
      id: 'elemental-rebuke',
      name: 'Elemental Rebuke',
      level: 15,
      activation: 'reaction',
      uses: { count: 'mod:cha', recharge: 'long' },
      roll: { dice: '2d10+{mod:cha}', kind: 'damage', label: 'Acid, Cold, Fire, Lightning or Thunder' },
      text: 'When an attack roll hits you, take a Reaction to halve the damage (round down); the attacker makes a DEX save against your spell save DC, taking 2d10 + your CHA modifier Acid, Cold, Fire, Lightning or Thunder damage (your choice) on a failure, or half on a success. Uses equal your CHA modifier (min 1) per Long Rest.',
    },
    {
      id: 'noble-scion',
      name: 'Noble Scion',
      level: 20,
      activation: 'bonus',
      uses: { count: 1, recharge: 'long' },
      text: 'As a Bonus Action, for 10 minutes (or until you end it) you gain a Fly Speed of 60 feet and can hover, and when you or an ally in your Aura of Protection fails a D20 Test, you can take a Reaction to make it succeed instead. Once per Long Rest, or restore the use by expending a level 5 spell slot.',
    },
  ],
};

const oathOfConquest: SubclassDef = {
  id: 'conquest',
  classId: 'paladin',
  name: 'Oath of Conquest',
  source: 'xge2014',
  summary: 'A paladin who crushes resistance through fear and overwhelming force (2014, adapted).',
  features: [
    {
      id: 'conquest-spells-3',
      name: 'Oath of Conquest Spells',
      level: 3,
      text: 'You always have these spells prepared once you reach the Paladin level: 3rd Armor of Agathys, Command; 5th Hold Person, Spiritual Weapon; 9th Bestow Curse, Fear; 13th Dominate Beast, Stoneskin; 17th Cloudkill, Dominate Person.',
      grants: { spells: [{ id: 'armor-of-agathys' }, { id: 'command' }] },
    },
    { id: 'conquest-spells-5', name: 'Oath of Conquest Spells', level: 5, hidden: true, text: 'Hold Person and Spiritual Weapon are always prepared.', grants: { spells: [{ id: 'hold-person' }, { id: 'spiritual-weapon' }] } },
    { id: 'conquest-spells-9', name: 'Oath of Conquest Spells', level: 9, hidden: true, text: 'Bestow Curse and Fear are always prepared.', grants: { spells: [{ id: 'bestow-curse' }, { id: 'fear' }] } },
    { id: 'conquest-spells-13', name: 'Oath of Conquest Spells', level: 13, hidden: true, text: 'Dominate Beast and Stoneskin are always prepared.', grants: { spells: [{ id: 'dominate-beast' }, { id: 'stoneskin' }] } },
    { id: 'conquest-spells-17', name: 'Oath of Conquest Spells', level: 17, hidden: true, text: 'Cloudkill and Dominate Person are always prepared.', grants: { spells: [{ id: 'cloudkill' }, { id: 'dominate-person' }] } },
    {
      id: 'conquering-presence',
      name: 'Conquering Presence',
      level: 3,
      activation: 'action',
      text: 'As an action, expend one use of Channel Divinity: each creature of your choice within 30 feet of you makes a WIS save against your spell save DC or is Frightened of you for 1 minute. A frightened creature repeats the save at the end of each of its turns, ending the effect on a success.',
    },
    {
      id: 'guided-strike',
      name: 'Guided Strike',
      level: 3,
      text: 'When you make an attack roll, you can expend one use of Channel Divinity to gain a +10 bonus to it. You decide after seeing the roll but before the GM says whether it hits.',
    },
    {
      id: 'aura-of-conquest',
      name: 'Aura of Conquest',
      level: 7,
      roll: { dice: '{at:7=3,8=4,10=5,12=6,14=7,16=8,18=9,20=10}', kind: 'damage', label: 'Psychic (Frightened creature starting its turn in the aura)' },
      text: 'While you are not Incapacitated, you emanate a 10-foot aura (30 feet from Paladin level 18). A creature Frightened of you has Speed 0 while in the aura, and takes Psychic damage equal to half your Paladin level (round down) if it starts its turn there.',
    },
    {
      id: 'scornful-rebuke',
      name: 'Scornful Rebuke',
      level: 15,
      roll: { dice: '{mod:cha}', kind: 'damage', label: 'Psychic (to the attacker)' },
      text: 'Whenever a creature hits you with an attack, it takes Psychic damage equal to your CHA modifier (min 1), as long as you are not Incapacitated.',
    },
    {
      id: 'invincible-conqueror',
      name: 'Invincible Conqueror',
      level: 20,
      activation: 'action',
      uses: { count: 1, recharge: 'long' },
      text: 'As an action, become an avatar of conquest for 1 minute: you have Resistance to all damage, you can make one extra attack when you take the Attack action on your turn, and your melee weapon attacks score a Critical Hit on a roll of 19 or 20. Once per Long Rest.',
    },
  ],
};

export const SUBCLASSES_A: SubclassDef[] = [
  pathOfTheElements,
  pathOfTheSpiritualGuardian,
  collegeOfSpirits,
  collegeOfTheMoon,
  arcaneArcher,
  banneret,
  sorrowKnight,
  warriorOfMysticBrews,
  warriorOfTheMysticArts,
  oathOfTheEbonBlade,
  oathOfTheHoly,
  oathOfTheNobleGenies,
  oathOfConquest,
];
