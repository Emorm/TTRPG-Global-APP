/**
 * 2014 versions of the Barbarian, Bard, Cleric, Druid and Fighter (Player's Handbook 2014), plus the
 * optional class features Tasha's Cauldron of Everything added for them. Each class uses the 2024
 * class's subclasses (`subclassesFrom`) and keeps its 2014 subclass level and feature levels.
 *
 * All rules text is our own summary.
 */
import type { Skill } from '../../rules/types';
import type { ClassDef, FeatureDef, OptionalFeatureDef, OptionDef } from '../types';
import { SUPERIOR_TECHNIQUE_MANEUVERS } from './subclasses-2';

const SOURCE = 'phb2014';

const asi = (level: number): FeatureDef => ({
  id: `asi-${level}`,
  name: 'Ability Score Improvement',
  level,
  text: 'Raise one ability score by 2 or two scores by 1 (max 20), taken here as the Ability Score Improvement feat; or take a general feat you qualify for.',
  choices: [{ id: 'feat', kind: 'feat', count: 1, featCategories: ['general'] }],
});

const ALL_SKILLS: Skill[] = [
  'acrobatics', 'animalHandling', 'arcana', 'athletics', 'deception', 'history', 'insight', 'intimidation', 'investigation',
  'medicine', 'nature', 'perception', 'performance', 'persuasion', 'religion', 'sleightOfHand', 'stealth', 'survival',
];

const INSTRUMENTS = ['Bagpipes', 'Drum', 'Dulcimer', 'Flute', 'Horn', 'Lute', 'Lyre', 'Pan Flute', 'Shawm', 'Viol'];

/** The 2014 Player's Handbook Fighting Style options. */
export const FIGHTING_STYLES_2014: OptionDef[] = [
  { id: 'archery', name: 'Archery', text: '+2 to attack rolls you make with ranged weapons.', grants: { mods: [{ target: 'attack', value: 2, weapon: 'ranged' }] } },
  { id: 'defense', name: 'Defense', text: 'While you wear armor, you gain +1 AC.' },
  {
    id: 'dueling',
    name: 'Dueling',
    text: 'While you wield a melee weapon in one hand and no other weapon, you deal +2 damage with that weapon.',
    grants: { mods: [{ target: 'damage', value: 2, weapon: 'melee', when: 'oneHanded' }] },
  },
  {
    id: 'great-weapon-fighting',
    name: 'Great Weapon Fighting',
    text: 'When you roll a 1 or 2 on a damage die for a melee attack with a two-handed or versatile weapon held in both hands, you can reroll that die once and must keep the new result.',
  },
  {
    id: 'protection',
    name: 'Protection',
    text: 'While you hold a shield, when a creature you can see attacks a target other than you within 5 feet of you, you can use your reaction to give that attack roll disadvantage.',
  },
  {
    id: 'two-weapon-fighting',
    name: 'Two-Weapon Fighting',
    text: 'When you fight with two weapons, you add your ability modifier to the damage of the off-hand attack.',
  },
];

/** The Fighting Style options Tasha's Cauldron of Everything added. */
export const FIGHTING_STYLES_TCE: OptionDef[] = [
  {
    id: 'blind-fighting',
    name: 'Blind Fighting',
    text: 'You have blindsight out to 10 feet: you can see anything in that range not behind total cover, even while blinded or in darkness, and you see invisible creatures there unless they successfully hide from you.',
    grants: { senses: ['Blindsight 10 ft'] },
  },
  {
    id: 'interception',
    roll: { dice: '1d10+{pb}', kind: 'other', label: 'Damage prevented' },
    name: 'Interception',
    text: 'While you wield a shield or a simple or martial weapon, when a creature you can see hits a target other than you within 5 feet of you, you can use your reaction to reduce the damage by 1d10 + your proficiency bonus (minimum 0).',
  },
  {
    id: 'superior-technique',
    name: 'Superior Technique',
    uses: { count: 1, recharge: 'short' },
    roll: { dice: '1d6', kind: 'other', label: 'Superiority Die' },
    text: 'Learn one Battle Master maneuver (save DC 8 + proficiency bonus + STR or DEX modifier) and gain one d6 superiority die, added to any you have from elsewhere; you regain it on a short or long rest.',
    choices: [{ id: 'maneuver', kind: 'option', count: 1, label: 'Choose a maneuver', options: SUPERIOR_TECHNIQUE_MANEUVERS }],
  },
  {
    id: 'thrown-weapon-fighting',
    name: 'Thrown Weapon Fighting',
    text: 'You can draw a thrown weapon as part of the attack you make with it, and you deal +2 damage when you hit with a ranged attack using a thrown weapon.',
    grants: { mods: [{ target: 'damage', value: 2, weapon: 'thrown' }] },
  },
  {
    id: 'unarmed-fighting',
    name: 'Unarmed Fighting',
    grants: { unarmed: { die: '1d6', emptyHands: '1d8' } },
    roll: { dice: '1d4', kind: 'damage', label: 'Bludgeoning, to a creature you are grappling' },
    text: 'Your unarmed strikes deal 1d6 + STR bludgeoning damage, or 1d8 if you hold no weapon or shield when you attack. At the start of each of your turns, you can deal 1d4 bludgeoning damage to one creature you are grappling.',
  },
];

// ---------------------------------------------------------------- Barbarian

const barbarian2014: ClassDef = {
  id: 'barbarian-2014',
  name: 'Barbarian (2014)',
  source: SOURCE,
  summary: 'The 2014 barbarian: rage, reckless attacks and brutal criticals, without Weapon Mastery.',
  hitDie: 12,
  primary: ['str'],
  saves: ['str', 'con'],
  skills: { count: 2, from: ['animalHandling', 'athletics', 'intimidation', 'nature', 'perception', 'survival'] },
  armor: ['light', 'medium', 'shields'],
  weapons: ['simple', 'martial'],
  multiclass: { requires: ['str'], armor: ['shields'], weapons: ['simple', 'martial'] },
  subclassLevel: 3,
  subclassesFrom: 'barbarian',
  columns: [
    { id: 'rages', name: 'Rages', values: [2, 2, 3, 3, 3, 4, 4, 4, 4, 4, 4, 5, 5, 5, 5, 5, 6, 6, 6, 'Unlimited'] },
    { id: 'rage-damage', name: 'Rage Damage', values: [2, 2, 2, 2, 2, 2, 2, 2, 3, 3, 3, 3, 3, 3, 3, 4, 4, 4, 4, 4] },
    { id: 'brutal-critical', name: 'Brutal Critical', values: [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3] },
  ],
  features: [
    {
      id: 'rage',
      name: 'Rage',
      level: 1,
      activation: 'bonus',
      uses: { count: [2, 2, 3, 3, 3, 4, 4, 4, 4, 4, 4, 5, 5, 5, 5, 5, 6, 6, 6, 6], recharge: 'long' },
      text: 'As a bonus action, rage for 1 minute. If you wear no heavy armor you get advantage on Strength checks and saves, your Rage Damage bonus on Strength-based melee weapon damage, and resistance to bludgeoning, piercing and slashing damage; you can\'t cast or concentrate on spells. It ends early if you are knocked unconscious, if a turn of yours ends without you attacking a hostile creature or taking damage since your last turn, or as a bonus action. Uses per long rest are on the Rages column (unlimited at level 20).',
    },
    {
      id: 'unarmored-defense',
      name: 'Unarmored Defense',
      level: 1,
      activation: 'always',
      text: 'Without armor, your AC is 10 + DEX modifier + CON modifier. A shield still adds its bonus.',
      grants: { unarmoredAc: { abilities: ['con'] } },
    },
    {
      id: 'danger-sense',
      name: 'Danger Sense',
      grants: { mods: [{ target: 'save', ability: 'dex', value: 0, advantage: true, when: 'notIncapacitated' }] },
      level: 2,
      activation: 'always',
      text: 'You have advantage on Dexterity saves against effects you can see, such as traps and spells, as long as you aren\'t blinded, deafened or incapacitated.',
    },
    {
      id: 'reckless-attack',
      name: 'Reckless Attack',
      level: 2,
      text: 'When you make your first attack on your turn, you can choose to gain advantage on Strength-based melee weapon attacks this turn; attacks against you have advantage until your next turn.',
    },
    { id: 'subclass', name: 'Primal Path', level: 3, text: 'Choose a Barbarian subclass. The 2014 paths give features at levels 3, 6, 10 and 14.' },
    asi(4),
    { id: 'extra-attack', name: 'Extra Attack', level: 5, text: 'You attack twice, instead of once, whenever you take the Attack action on your turn.' },
    {
      id: 'fast-movement',
      name: 'Fast Movement',
      level: 5,
      activation: 'always',
      text: 'Your speed is 10 feet higher while you don\'t wear heavy armor.',
      grants: { mods: [{ target: 'speed', value: 10, when: 'noHeavyArmor' }] },
    },
    {
      id: 'feral-instinct',
      name: 'Feral Instinct',
      grants: { mods: [{ target: 'initiative', value: 0, advantage: true }] },
      level: 7,
      activation: 'always',
      text: 'You have advantage on initiative rolls. If you are surprised at the start of combat and not incapacitated, you can still act on your first turn, provided you rage before doing anything else.',
    },
    asi(8),
    {
      id: 'brutal-critical',
      name: 'Brutal Critical',
      level: 9,
      text: 'On a critical hit with a melee attack, roll extra weapon damage dice as shown on the Brutal Critical column: 1 die, 2 at level 13, 3 at level 17.',
    },
    {
      id: 'relentless-rage',
      name: 'Relentless Rage',
      level: 11,
      text: 'If you fall to 0 hit points while raging and don\'t die outright, make a DC 10 Constitution save; on a success you drop to 1 hit point instead. Each further use adds 5 to the DC, which resets to 10 after a short or long rest.',
    },
    asi(12),
    {
      id: 'persistent-rage',
      name: 'Persistent Rage',
      level: 15,
      activation: 'always',
      text: 'Your rage now ends early only if you fall unconscious or choose to end it.',
    },
    asi(16),
    {
      id: 'indomitable-might',
      name: 'Indomitable Might',
      level: 18,
      activation: 'always',
      text: 'If a Strength check totals less than your Strength score, use the score instead.',
    },
    asi(19),
    {
      id: 'primal-champion',
      name: 'Primal Champion',
      level: 20,
      activation: 'always',
      text: 'Your Strength and Constitution each rise by 4, and their maximum becomes 24.',
      grants: {
        abilityBonus: [
          { ability: 'str', amount: 4, max: 24 },
          { ability: 'con', amount: 4, max: 24 },
        ],
      },
    },
  ],
  equipment: {
    items: [
      { name: 'Greataxe', weight: 7 },
      { name: 'Handaxe', quantity: 2, weight: 2 },
      { name: "Explorer's Pack", weight: 59 },
      { name: 'Javelin', quantity: 4, weight: 2 },
    ],
    gold: 0,
    goldInstead: 50,
  },
};

// ---------------------------------------------------------------- Bard

const bard2014: ClassDef = {
  id: 'bard-2014',
  name: 'Bard (2014)',
  source: SOURCE,
  summary: 'The 2014 bard: a known-spells caster with Bardic Inspiration, Song of Rest and Magical Secrets at 10.',
  hitDie: 8,
  primary: ['cha'],
  saves: ['dex', 'cha'],
  skills: { count: 3, from: ALL_SKILLS },
  armor: ['light'],
  weapons: ['simple'],
  otherWeapons: ['Hand Crossbow', 'Longsword', 'Rapier', 'Shortsword'],
  toolChoices: [{ id: 'instruments', kind: 'tool', count: 3, from: INSTRUMENTS }],
  multiclass: {
    requires: ['cha'],
    armor: ['light'],
    weapons: [],
    skills: 1,
    tools: [{ id: 'instrument', kind: 'tool', count: 1, from: INSTRUMENTS }],
  },
  spellcasting: {
    kind: 'full',
    ability: 'cha',
    list: 'bard',
    cantrips: [2, 2, 2, 3, 3, 3, 3, 3, 3, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4],
    prepared: [4, 5, 6, 7, 8, 9, 10, 11, 12, 14, 15, 15, 16, 18, 19, 19, 20, 22, 22, 22],
  },
  subclassLevel: 3,
  subclassesFrom: 'bard',
  columns: [
    { id: 'bardic-die', name: 'Bardic Inspiration', values: ['d6', 'd6', 'd6', 'd6', 'd8', 'd8', 'd8', 'd8', 'd8', 'd10', 'd10', 'd10', 'd10', 'd10', 'd12', 'd12', 'd12', 'd12', 'd12', 'd12'] },
    { id: 'song-of-rest', name: 'Song of Rest', values: ['-', 'd6', 'd6', 'd6', 'd6', 'd6', 'd6', 'd6', 'd8', 'd8', 'd8', 'd8', 'd10', 'd10', 'd10', 'd10', 'd12', 'd12', 'd12', 'd12'] },
  ],
  features: [
    {
      id: 'spellcasting',
      name: 'Spellcasting',
      level: 1,
      text: 'You cast Bard spells with Charisma, using a musical instrument as a focus, and can cast any Bard spell you know as a ritual if it has the ritual tag. You know a fixed number of spells (the Spells Known count); each time you gain a Bard level you can replace one known spell with another Bard spell of a level you have slots for.',
    },
    {
      id: 'bardic-inspiration',
      name: 'Bardic Inspiration',
      level: 1,
      activation: 'bonus',
      uses: { count: 'mod:cha', recharge: 'long', shortFrom: 5 },
      roll: { dice: '{at:1=1d6,5=1d8,10=1d10,15=1d12}', kind: 'other', label: 'Inspiration die' },
      text: 'As a bonus action, give one other creature within 60 feet that can hear you a Bardic Inspiration die (d6; d8 at 5, d10 at 10, d12 at 15). Within 10 minutes it can add the die to one ability check, attack roll or saving throw after seeing the d20 but before the outcome is known. A creature holds only one such die. Uses equal your CHA modifier (min 1) per long rest.',
    },
    {
      id: 'jack-of-all-trades',
      name: 'Jack of All Trades',
      level: 2,
      activation: 'always',
      text: 'Add half your proficiency bonus (rounded down) to any ability check that doesn\'t already include your proficiency bonus.',
      grants: { mods: [{ target: 'check', value: 'halfPb', when: 'notProficient' }, { target: 'initiative', value: 'halfPb', when: 'notProficient' }] },
    },
    {
      id: 'song-of-rest',
      name: 'Song of Rest',
      level: 2,
      roll: { dice: '{at:2=1d6,9=1d8,13=1d10,17=1d12}', kind: 'heal', label: 'Extra healing' },
      text: 'During a short rest, you and friendly creatures who hear your performance and spend Hit Dice regain an extra 1d6 hit points (d8 at 9, d10 at 13, d12 at 17).',
    },
    { id: 'subclass', name: 'Bard College', level: 3, text: 'Choose a Bard subclass. The 2014 colleges give features at levels 3, 6 and 14.' },
    {
      id: 'expertise',
      name: 'Expertise',
      level: 3,
      text: 'Pick two of your skill proficiencies; your proficiency bonus is doubled for checks with them.',
      choices: [{ id: 'expertise', kind: 'expertise', count: 2 }],
    },
    asi(4),
    {
      id: 'font-of-inspiration',
      name: 'Font of Inspiration',
      level: 5,
      activation: 'always',
      text: 'You now regain all Bardic Inspiration uses when you finish a short or long rest.',
    },
    {
      id: 'countercharm',
      name: 'Countercharm',
      level: 6,
      activation: 'action',
      text: 'As an action, start a performance that lasts until the end of your next turn: you and friendly creatures within 30 feet that can hear you have advantage on saves against being frightened or charmed. It ends early if you are incapacitated or silenced, or if you stop (no action).',
    },
    asi(8),
    {
      id: 'expertise-10',
      name: 'Expertise',
      level: 10,
      text: 'Pick two more skill proficiencies to gain Expertise in.',
      choices: [{ id: 'expertise', kind: 'expertise', count: 2 }],
    },
    {
      id: 'magical-secrets-10',
      name: 'Magical Secrets',
      level: 10,
      text: 'Learn two spells from any class\'s list (cantrips, or levels you have slots for). They count as Bard spells for you and as part of your Spells Known. You learn two more at levels 14 and 18.',
      choices: [
        { id: 'secrets', kind: 'spell', count: 2, spellList: 'bard', extraLists: ['artificer', 'cleric', 'druid', 'paladin', 'ranger', 'sorcerer', 'warlock', 'wizard'], minSpellLevel: 0, maxSpellLevel: 'slots' },
      ],
    },
    asi(12),
    {
      id: 'magical-secrets-14',
      name: 'Magical Secrets',
      level: 14,
      text: 'Learn two more spells from any class\'s list.',
      choices: [
        { id: 'secrets', kind: 'spell', count: 2, spellList: 'bard', extraLists: ['artificer', 'cleric', 'druid', 'paladin', 'ranger', 'sorcerer', 'warlock', 'wizard'], minSpellLevel: 0, maxSpellLevel: 'slots' },
      ],
    },
    asi(16),
    {
      id: 'magical-secrets-18',
      name: 'Magical Secrets',
      level: 18,
      text: 'Learn two more spells from any class\'s list.',
      choices: [
        { id: 'secrets', kind: 'spell', count: 2, spellList: 'bard', extraLists: ['artificer', 'cleric', 'druid', 'paladin', 'ranger', 'sorcerer', 'warlock', 'wizard'], minSpellLevel: 0, maxSpellLevel: 'slots' },
      ],
    },
    asi(19),
    {
      id: 'superior-inspiration',
      name: 'Superior Inspiration',
      level: 20,
      activation: 'always',
      text: 'When you roll initiative with no Bardic Inspiration uses left, you regain one.',
    },
  ],
  equipment: {
    items: [
      { name: 'Rapier', weight: 2 },
      { name: "Diplomat's Pack", weight: 36 },
      { name: 'Lute', weight: 2 },
      { name: 'Leather Armor', weight: 10 },
      { name: 'Dagger', weight: 1 },
    ],
    gold: 0,
    goldInstead: 125,
  },
};

// ---------------------------------------------------------------- Cleric

const cleric2014: ClassDef = {
  id: 'cleric-2014',
  name: 'Cleric (2014)',
  source: SOURCE,
  summary: 'The 2014 cleric: picks a Divine Domain at level 1, turns and destroys undead, calls on Divine Intervention.',
  hitDie: 8,
  primary: ['wis'],
  saves: ['wis', 'cha'],
  skills: { count: 2, from: ['history', 'insight', 'medicine', 'persuasion', 'religion'] },
  armor: ['light', 'medium', 'shields'],
  weapons: ['simple'],
  multiclass: { requires: ['wis'], armor: ['light', 'medium', 'shields'], weapons: [] },
  spellcasting: {
    kind: 'full',
    ability: 'wis',
    list: 'cleric',
    cantrips: [3, 3, 3, 4, 4, 4, 4, 4, 4, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5],
    prepared: [4, 5, 6, 7, 9, 10, 11, 12, 14, 15, 16, 16, 17, 17, 18, 18, 19, 20, 21, 22],
  },
  subclassLevel: 1,
  subclassesFrom: 'cleric',
  columns: [
    { id: 'channel-divinity', name: 'Channel Divinity', values: [0, 1, 1, 1, 1, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 3, 3, 3] },
    { id: 'destroy-undead', name: 'Destroy Undead (CR)', values: ['-', '-', '-', '-', '1/2', '1/2', '1/2', '1', '1', '1', '2', '2', '2', '3', '3', '3', '4', '4', '4', '4'] },
  ],
  features: [
    {
      id: 'spellcasting',
      name: 'Spellcasting',
      level: 1,
      text: 'You cast Cleric spells with Wisdom, using a holy symbol as a focus, and can ritual-cast prepared ritual spells. You prepare spells from the whole Cleric list after a long rest (about 1 minute per spell level). 2014 rule: Cleric level + WIS modifier spells prepared; the app uses the 2024 count.',
    },
    {
      id: 'subclass',
      name: 'Divine Domain',
      level: 1,
      text: 'Choose a Cleric subclass. 2014 domains give always-prepared domain spells (they count as Cleric spells and don\'t use up preparations) and features at levels 1, 2, 6, 8 and 17.',
    },
    {
      id: 'channel-divinity',
      name: 'Channel Divinity',
      level: 2,
      uses: { count: 'col:channel-divinity', recharge: 'short' },
      text: 'Channel divine energy into Turn Undead or an effect from your domain; save DCs use your spell save DC. One use per short or long rest (two from level 6, three from level 18).',
    },
    {
      id: 'turn-undead',
      cost: { feature: 'channel-divinity' },
      name: 'Channel Divinity: Turn Undead',
      level: 2,
      activation: 'action',
      text: 'As an action, present your holy symbol: each undead within 30 feet that can see or hear you makes a Wisdom save or is turned for 1 minute or until it takes damage. A turned creature must move as far from you as it can, can\'t willingly come within 30 feet, takes no reactions, and can only Dash or try to escape (Dodge if it can\'t move).',
    },
    asi(4),
    {
      id: 'destroy-undead',
      name: 'Destroy Undead',
      level: 5,
      text: 'An undead that fails its save against your Turn Undead is destroyed outright if its challenge rating is at or below the Destroy Undead column: 1/2 at 5, 1 at 8, 2 at 11, 3 at 14, 4 at 17.',
    },
    asi(8),
    {
      id: 'divine-intervention',
      name: 'Divine Intervention',
      level: 10,
      activation: 'action',
      text: 'As an action, describe the help you need and roll d100: if the roll is at or below your Cleric level, your deity intervenes (the GM picks the effect, typically like a Cleric spell) and you can\'t use this again for 7 days; otherwise you can try again after a long rest. From level 20 it succeeds automatically.',
    },
    asi(12),
    asi(16),
    asi(19),
  ],
  equipment: {
    items: [
      { name: 'Mace', weight: 4 },
      { name: 'Scale Mail', weight: 45 },
      { name: 'Light Crossbow', weight: 5 },
      { name: 'Crossbow Bolts', quantity: 20, weight: 0.075, kind: 'consumable' },
      { name: "Priest's Pack", weight: 24 },
      { name: 'Shield', weight: 6 },
      { name: 'Holy Symbol', weight: 1 },
    ],
    gold: 0,
    goldInstead: 125,
  },
};

// ---------------------------------------------------------------- Druid

const druid2014: ClassDef = {
  id: 'druid-2014',
  name: 'Druid (2014)',
  source: SOURCE,
  summary: 'The 2014 druid: Wild Shape into beasts you have seen by CR, a Druid Circle at level 2, Archdruid at 20.',
  hitDie: 8,
  primary: ['wis'],
  saves: ['int', 'wis'],
  skills: { count: 2, from: ['arcana', 'animalHandling', 'insight', 'medicine', 'nature', 'perception', 'religion', 'survival'] },
  armor: ['light', 'medium', 'shields'],
  weapons: [],
  otherWeapons: ['Club', 'Dagger', 'Dart', 'Javelin', 'Mace', 'Quarterstaff', 'Scimitar', 'Sickle', 'Sling', 'Spear'],
  tools: ['Herbalism Kit'],
  multiclass: { requires: ['wis'], armor: ['light', 'medium', 'shields'], weapons: [] },
  spellcasting: {
    kind: 'full',
    ability: 'wis',
    list: 'druid',
    cantrips: [2, 2, 2, 3, 3, 3, 3, 3, 3, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4],
    prepared: [4, 5, 6, 7, 9, 10, 11, 12, 14, 15, 16, 16, 17, 17, 18, 18, 19, 20, 21, 22],
  },
  subclassLevel: 2,
  subclassesFrom: 'druid',
  columns: [
    { id: 'wild-shape', name: 'Wild Shape', values: [0, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 'Unlimited'] },
    { id: 'beast-cr', name: 'Beast CR', values: ['-', '1/4', '1/4', '1/2', '1/2', '1/2', '1/2', '1', '1', '1', '1', '1', '1', '1', '1', '1', '1', '1', '1', '1'] },
  ],
  features: [
    {
      id: 'druidic',
      name: 'Druidic',
      level: 1,
      text: 'You know Druidic, the druids\' secret language, and can leave hidden messages in it. Others notice such a message with a DC 15 Wisdom (Perception) check but need magic to read it.',
      grants: { languages: ['Druidic'] },
    },
    {
      id: 'spellcasting',
      name: 'Spellcasting',
      level: 1,
      text: 'You cast Druid spells with Wisdom, using a druidic focus, and can ritual-cast prepared ritual spells. You prepare spells from the whole Druid list after a long rest. 2014 rule: Druid level + WIS modifier spells prepared; the app uses the 2024 count. Druids won\'t wear metal armor or use metal shields.',
    },
    {
      id: 'wild-shape',
      name: 'Wild Shape',
      level: 2,
      activation: 'action',
      uses: { count: 2, recharge: 'short' },
      text: 'As an action, turn into a beast you have seen: CR 1/4 without fly or swim speed at level 2, CR 1/2 without fly speed at 4, CR 1 at 8. You stay for hours equal to half your Druid level, and can revert as a bonus action (automatically at 0 HP, unconscious or dead; excess damage carries over). You take the beast\'s physical stats and hit points but keep your mind, mental scores and proficiencies; you can\'t cast spells, though concentration continues. Two uses per short or long rest.',
    },
    { id: 'subclass', name: 'Druid Circle', level: 2, text: 'Choose a Druid subclass. The 2014 circles give features at levels 2, 6, 10 and 14.' },
    asi(4),
    asi(8),
    asi(12),
    asi(16),
    {
      id: 'timeless-body',
      name: 'Timeless Body',
      level: 18,
      activation: 'always',
      text: 'You age only 1 year for every 10 that pass.',
    },
    {
      id: 'beast-spells',
      name: 'Beast Spells',
      level: 18,
      activation: 'always',
      text: 'You can cast many Druid spells while in Wild Shape, providing verbal and somatic components but not material ones.',
    },
    asi(19),
    {
      id: 'archdruid',
      name: 'Archdruid',
      level: 20,
      activation: 'always',
      text: 'Wild Shape has unlimited uses. In any form you can ignore verbal and somatic components of Druid spells, and material components that have no cost and aren\'t consumed.',
    },
  ],
  equipment: {
    items: [
      { name: 'Shield', weight: 6 },
      { name: 'Scimitar', weight: 3 },
      { name: 'Leather Armor', weight: 10 },
      { name: "Explorer's Pack", weight: 59 },
      { name: 'Druidic Focus' },
    ],
    gold: 0,
    goldInstead: 50,
  },
};

// ---------------------------------------------------------------- Fighter

const fighter2014: ClassDef = {
  id: 'fighter-2014',
  name: 'Fighter (2014)',
  source: SOURCE,
  summary: 'The 2014 fighter: Fighting Style, Second Wind and Action Surge, seven ability increases, no Weapon Mastery.',
  hitDie: 10,
  primary: ['str', 'dex'],
  saves: ['str', 'con'],
  skills: { count: 2, from: ['acrobatics', 'animalHandling', 'athletics', 'history', 'insight', 'intimidation', 'perception', 'survival'] },
  armor: ['light', 'medium', 'heavy', 'shields'],
  weapons: ['simple', 'martial'],
  multiclass: { requires: ['str', 'dex'], requireAny: true, armor: ['light', 'medium', 'shields'], weapons: ['simple', 'martial'] },
  subclassLevel: 3,
  subclassesFrom: 'fighter',
  columns: [
    { id: 'action-surge', name: 'Action Surge', values: [0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2, 2, 2, 2] },
    { id: 'indomitable', name: 'Indomitable', values: [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3] },
    { id: 'attacks', name: 'Attacks', values: [1, 1, 1, 1, 2, 2, 2, 2, 2, 2, 3, 3, 3, 3, 3, 3, 3, 3, 3, 4] },
  ],
  features: [
    {
      id: 'fighting-style',
      name: 'Fighting Style',
      level: 1,
      text: 'Pick a fighting style. You can\'t take the same style twice, even if another feature lets you pick again.',
      choices: [{ id: 'style', kind: 'option', count: 1, group: 'fighting-style', options: FIGHTING_STYLES_2014 }],
    },
    {
      id: 'second-wind',
      name: 'Second Wind',
      roll: { dice: '1d10+{level}', kind: 'heal' },
      level: 1,
      activation: 'bonus',
      uses: { count: 1, recharge: 'short' },
      text: 'On your turn, as a bonus action, regain 1d10 + your Fighter level hit points. Once per short or long rest.',
    },
    {
      id: 'action-surge',
      name: 'Action Surge',
      level: 2,
      uses: { count: 'col:action-surge', recharge: 'short' },
      text: 'On your turn, take one extra action. Once per short or long rest; twice from level 17, but only once per turn.',
    },
    { id: 'subclass', name: 'Martial Archetype', level: 3, text: 'Choose a Fighter subclass. The 2014 archetypes give features at levels 3, 7, 10, 15 and 18.' },
    asi(4),
    { id: 'extra-attack', name: 'Extra Attack', level: 5, text: 'You attack twice, instead of once, whenever you take the Attack action on your turn.' },
    asi(6),
    asi(8),
    {
      id: 'indomitable',
      name: 'Indomitable',
      level: 9,
      uses: { count: 'col:indomitable', recharge: 'long' },
      roll: { dice: '1d20', kind: 'other', label: "New saving throw: add the save's own bonus" },
      text: 'Reroll a saving throw you fail; you must use the new roll. Once per long rest (twice from level 13, three times from 17).',
    },
    { id: 'extra-attack-11', name: 'Extra Attack (2)', level: 11, text: 'You attack three times whenever you take the Attack action on your turn.' },
    asi(12),
    asi(14),
    asi(16),
    asi(19),
    { id: 'extra-attack-20', name: 'Extra Attack (3)', level: 20, text: 'You attack four times whenever you take the Attack action on your turn.' },
  ],
  equipment: {
    items: [
      { name: 'Chain Mail', weight: 55 },
      { name: 'Longsword', weight: 3 },
      { name: 'Shield', weight: 6 },
      { name: 'Light Crossbow', weight: 5 },
      { name: 'Crossbow Bolts', quantity: 20, weight: 0.075, kind: 'consumable' },
      { name: "Dungeoneer's Pack", weight: 61.5 },
    ],
    gold: 0,
    goldInstead: 125,
  },
};

export const CLASSES_2014_1: ClassDef[] = [barbarian2014, bard2014, cleric2014, druid2014, fighter2014];

// ---------------------------------------------------------------- TCE optional class features

const tce = (classId: string) => ({ source: 'tce2014', classId }) as const;

export const OPTIONALS_2014_1: OptionalFeatureDef[] = [
  // Barbarian
  {
    ...tce('barbarian-2014'),
    id: 'barbarian-2014-primal-knowledge',
    name: 'Primal Knowledge',
    level: 3,
    text: 'Gain proficiency in one skill from the Barbarian skill list. You gain another at level 10.',
    choices: [{ id: 'skill', kind: 'skill', count: 1, from: ['animalHandling', 'athletics', 'intimidation', 'nature', 'perception', 'survival'] }],
  },
  {
    ...tce('barbarian-2014'),
    id: 'barbarian-2014-primal-knowledge-10',
    name: 'Primal Knowledge',
    level: 10,
    partOf: 'barbarian-2014-primal-knowledge',
    text: 'Gain proficiency in one more skill from the Barbarian skill list.',
    choices: [{ id: 'skill', kind: 'skill', count: 1, from: ['animalHandling', 'athletics', 'intimidation', 'nature', 'perception', 'survival'] }],
  },
  {
    ...tce('barbarian-2014'),
    id: 'barbarian-2014-instinctive-pounce',
    name: 'Instinctive Pounce',
    level: 7,
    text: 'As part of the bonus action you use to rage, you can move up to half your speed.',
  },
  // Bard
  {
    ...tce('bard-2014'),
    id: 'bard-2014-additional-spells',
    name: 'Additional Bard Spells',
    level: 1,
    text: 'These spells join the Bard list for you: Color Spray, Command (1st); Aid, Enlarge/Reduce, Mirror Image (2nd); Intellect Fortress, Mass Healing Word, Slow (3rd); Phantasmal Killer (4th); Rary\'s Telepathic Bond (5th); Heroes\' Feast (6th); Dream of the Blue Veil (7th); Antipathy/Sympathy (8th); Prismatic Wall (9th).',
    grants: {
      listSpells: [
        'color-spray', 'command', 'aid', 'enlarge-reduce', 'mirror-image', 'intellect-fortress', 'mass-healing-word', 'slow',
        'phantasmal-killer', 'telepathic-bond', 'heroes-feast', 'dream-of-the-blue-veil', 'antipathy-sympathy', 'prismatic-wall',
      ],
    },
  },
  {
    ...tce('bard-2014'),
    id: 'bard-2014-magical-inspiration',
    name: 'Magical Inspiration',
    level: 2,
    text: 'A creature holding your Bardic Inspiration die that casts a spell which heals or deals damage can spend the die to add it to the healing or damage for one target of that spell.',
  },
  {
    ...tce('bard-2014'),
    id: 'bard-2014-bardic-versatility',
    name: 'Bardic Versatility',
    level: 4,
    text: 'At each level that gives an Ability Score Improvement (4, 8, 12, 16, 19), you can move one Expertise to another proficient skill, or swap one Bard cantrip for another Bard cantrip.',
  },
  // Cleric
  {
    ...tce('cleric-2014'),
    id: 'cleric-2014-additional-spells',
    name: 'Additional Cleric Spells',
    level: 1,
    text: 'These spells join the Cleric list for you: Aura of Vitality, Spirit Shroud (3rd); Aura of Life, Aura of Purity (4th); Summon Celestial (5th); Sunbeam (6th); Sunburst (8th); Power Word Heal (9th).',
    grants: {
      listSpells: ['aura-of-vitality', 'spirit-shroud', 'aura-of-life', 'aura-of-purity', 'summon-celestial', 'sunbeam', 'sunburst', 'power-word-heal'],
    },
  },
  {
    ...tce('cleric-2014'),
    id: 'cleric-2014-harness-divine-power',
    name: 'Harness Divine Power',
    level: 2,
    activation: 'bonus',
    uses: { count: [1, 1, 1, 1, 1, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 3, 3, 3], recharge: 'long' },
    text: 'As a bonus action, spend a Channel Divinity use to regain one expended spell slot of a level up to half your proficiency bonus (round up). Usable once per long rest (twice from level 6, three times from 18).',
  },
  {
    ...tce('cleric-2014'),
    id: 'cleric-2014-cantrip-versatility',
    name: 'Cantrip Versatility',
    level: 4,
    text: 'At each level that gives an Ability Score Improvement, you can swap one Cleric cantrip for another from the Cleric list.',
  },
  {
    ...tce('cleric-2014'),
    id: 'cleric-2014-blessed-strikes',
    roll: { dice: '1d8', kind: 'damage', label: 'Radiant', onHit: { oncePerTurn: true, name: 'Blessed Strikes' } },
    name: 'Blessed Strikes',
    level: 8,
    text: 'Takes the place of your domain\'s Divine Strike or Potent Spellcasting (drop that feature if you use this). When a creature takes damage from your cantrip or weapon attack, you can add 1d8 radiant damage to it, once per turn (usable again at the start of your next turn).',
  },
  // Druid
  {
    ...tce('druid-2014'),
    id: 'druid-2014-additional-spells',
    name: 'Additional Druid Spells',
    level: 1,
    text: 'These spells join the Druid list for you: Protection from Evil and Good (1st); Augury, Continual Flame, Enlarge/Reduce, Summon Beast (2nd); Aura of Vitality, Elemental Weapon, Revivify, Summon Fey (3rd); Divination, Fire Shield, Summon Elemental (4th); Cone of Cold (5th); Flesh to Stone (6th); Symbol (7th); Incendiary Cloud (8th).',
    grants: {
      listSpells: [
        'protection-from-evil-and-good', 'augury', 'continual-flame', 'enlarge-reduce', 'summon-beast', 'aura-of-vitality',
        'elemental-weapon', 'revivify', 'summon-fey', 'divination', 'fire-shield', 'summon-elemental', 'cone-of-cold',
        'flesh-to-stone', 'symbol', 'incendiary-cloud',
      ],
    },
  },
  {
    ...tce('druid-2014'),
    id: 'druid-2014-wild-companion',
    name: 'Wild Companion',
    level: 2,
    activation: 'action',
    text: 'As an action, spend a Wild Shape use to cast Find Familiar without material components. The familiar is a fey and vanishes after hours equal to half your Druid level.',
  },
  {
    ...tce('druid-2014'),
    id: 'druid-2014-cantrip-versatility',
    name: 'Cantrip Versatility',
    level: 4,
    text: 'At each level that gives an Ability Score Improvement, you can swap one Druid cantrip for another from the Druid list.',
  },
  // Fighter
  {
    ...tce('fighter-2014'),
    id: 'fighter-2014-fighting-style-options',
    name: 'Fighting Style (with Tasha\'s options)',
    level: 1,
    replaces: ['fighting-style'],
    text: 'Pick a fighting style from the 2014 list or the new ones: Blind Fighting, Interception, Superior Technique, Thrown Weapon Fighting, Unarmed Fighting. No style can be taken twice.',
    choices: [{ id: 'style', kind: 'option', count: 1, group: 'fighting-style', options: [...FIGHTING_STYLES_2014, ...FIGHTING_STYLES_TCE] }],
  },
  {
    ...tce('fighter-2014'),
    id: 'fighter-2014-martial-versatility',
    name: 'Martial Versatility',
    level: 4,
    text: 'At each level that gives an Ability Score Improvement, you can swap a fighting style you know for another Fighter style, or one Battle Master maneuver you know for another.',
  },
];
