/**
 * 2014 Player's Handbook versions of the Monk, Paladin, Ranger and Rogue, plus the optional class
 * features Tasha's Cauldron of Everything added for them. They use the 2024 classes' subclasses
 * (`subclassesFrom`). Rules text is our own summary.
 */
import type { ChoiceDef, ClassDef, FeatureDef, OptionDef, OptionalFeatureDef } from '../types';

const asi = (level: number): FeatureDef => ({
  id: `asi-${level}`,
  name: 'Ability Score Improvement',
  level,
  text: 'Raise one ability score by 2 or two scores by 1 (max 20), or take a general feat you qualify for instead.',
  choices: [{ id: 'feat', kind: 'feat', count: 1, featCategories: ['general'] }],
});

// ---- 2014 Fighting Styles (as options) ----

const STYLES: Record<string, OptionDef> = {
  archery: { id: 'archery', name: 'Archery', text: '+2 to attack rolls with ranged weapons.', grants: { mods: [{ target: 'attack', value: 2, weapon: 'ranged' }] } },
  defense: { id: 'defense', name: 'Defense', text: '+1 to AC while you wear armor.' },
  dueling: {
    id: 'dueling',
    name: 'Dueling',
    text: 'While you hold a melee weapon in one hand and no other weapon, you deal +2 damage with it.',
    grants: { mods: [{ target: 'damage', value: 2, weapon: 'melee', when: 'oneHanded' }] },
  },
  greatWeapon: {
    id: 'great-weapon-fighting',
    name: 'Great Weapon Fighting',
    text: 'With a two-handed or versatile melee weapon held in both hands, you can reroll a 1 or 2 on a damage die once; the new roll stands.',
  },
  protection: {
    id: 'protection',
    name: 'Protection',
    text: 'While you hold a shield, you can use your Reaction to give Disadvantage to an attack roll against a creature other than you within 5 feet of you that you can see.',
  },
  twoWeapon: {
    id: 'two-weapon-fighting',
    name: 'Two-Weapon Fighting',
    text: 'When you fight with two weapons, you add your ability modifier to the damage of the off-hand attack.',
  },
  blindFighting: {
    id: 'blind-fighting',
    name: 'Blind Fighting',
    text: "You have Blindsight 10 feet: within it you see anything not behind total cover, even while Blinded or in darkness, and you see Invisible creatures unless they hide from you successfully.",
    grants: { senses: ['Blindsight 10 ft'] },
  },
  interception: {
    id: 'interception',
    name: 'Interception',
    text: 'While you hold a shield or a Simple or Martial weapon, when a creature you can see hits someone other than you within 5 feet of you, use your Reaction to reduce that damage by 1d10 + your Proficiency Bonus (minimum 0).',
  },
  thrownWeapon: {
    id: 'thrown-weapon-fighting',
    name: 'Thrown Weapon Fighting',
    text: 'You can draw a Thrown weapon as part of the attack with it, and you deal +2 damage when you hit with a ranged attack using a thrown weapon.',
    grants: { mods: [{ target: 'damage', value: 2, weapon: 'thrown' }] },
  },
  blessedWarrior: {
    id: 'blessed-warrior',
    name: 'Blessed Warrior',
    text: 'Learn two Cleric cantrips; they count as Paladin spells for you and use Charisma. Each time you gain a Paladin level, you can swap one for another Cleric cantrip.',
    choices: [{ id: 'cantrips', kind: 'cantrip', count: 2, spellList: 'cleric' }],
  },
  druidicWarrior: {
    id: 'druidic-warrior',
    name: 'Druidic Warrior',
    text: 'Learn two Druid cantrips; they count as Ranger spells for you and use Wisdom. Each time you gain a Ranger level, you can swap one for another Druid cantrip.',
    choices: [{ id: 'cantrips', kind: 'cantrip', count: 2, spellList: 'druid' }],
  },
};

const styleChoice = (options: OptionDef[]): ChoiceDef[] => [
  { id: 'style', kind: 'option', count: 1, options, group: 'fighting-style', label: 'Choose a Fighting Style' },
];

const RANGER_STYLES = [STYLES.archery, STYLES.defense, STYLES.dueling, STYLES.twoWeapon];
const RANGER_STYLES_TCE = [...RANGER_STYLES, STYLES.blindFighting, STYLES.druidicWarrior, STYLES.thrownWeapon];
const PALADIN_STYLES = [STYLES.defense, STYLES.dueling, STYLES.greatWeapon, STYLES.protection];
const PALADIN_STYLES_TCE = [...PALADIN_STYLES, STYLES.blessedWarrior, STYLES.blindFighting, STYLES.interception];

const ARTISAN_TOOLS_AND_INSTRUMENTS = [
  "Alchemist's Supplies",
  "Brewer's Supplies",
  "Calligrapher's Supplies",
  "Carpenter's Tools",
  "Cartographer's Tools",
  "Cobbler's Tools",
  "Cook's Utensils",
  "Glassblower's Tools",
  "Jeweler's Tools",
  "Leatherworker's Tools",
  "Mason's Tools",
  "Painter's Supplies",
  "Potter's Tools",
  "Smith's Tools",
  "Tinker's Tools",
  "Weaver's Tools",
  "Woodcarver's Tools",
  'Bagpipes',
  'Drum',
  'Dulcimer',
  'Flute',
  'Horn',
  'Lute',
  'Lyre',
  'Pan Flute',
  'Shawm',
  'Viol',
];

// ---- Monk (2014) ----

const movementStep = (level: number): FeatureDef => ({
  id: `unarmored-movement-${level}`,
  name: 'Unarmored Movement',
  level,
  hidden: true,
  text: 'Your Unarmored Movement bonus increases by 5 feet.',
  grants: { speed: 5 },
});

export const monk2014: ClassDef = {
  id: 'monk-2014',
  name: 'Monk (2014)',
  source: 'phb2014',
  summary: 'The 2014 martial artist: ki-fuelled unarmed strikes, speed and self-mastery.',
  hitDie: 8,
  primary: ['dex', 'wis'],
  saves: ['str', 'dex'],
  skills: { count: 2, from: ['acrobatics', 'athletics', 'history', 'insight', 'religion', 'stealth'] },
  armor: [],
  weapons: ['simple'],
  otherWeapons: ['Shortsword'],
  toolChoices: [
    { id: 'tool', kind: 'tool', count: 1, from: ARTISAN_TOOLS_AND_INSTRUMENTS, label: "Choose one type of Artisan's Tools or Musical Instrument" },
  ],
  multiclass: { requires: ['dex', 'wis'], armor: [], weapons: ['simple'] },
  subclassLevel: 3,
  subclassesFrom: 'monk',
  columns: [
    {
      id: 'martial-arts',
      name: 'Martial Arts',
      values: ['1d4', '1d4', '1d4', '1d4', '1d6', '1d6', '1d6', '1d6', '1d6', '1d6', '1d8', '1d8', '1d8', '1d8', '1d8', '1d8', '1d10', '1d10', '1d10', '1d10'],
    },
    { id: 'ki', name: 'Ki Points', values: [0, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20] },
    {
      id: 'unarmored-movement',
      name: 'Unarmored Movement',
      values: [0, 10, 10, 10, 10, 15, 15, 15, 15, 20, 20, 20, 20, 25, 25, 25, 25, 30, 30, 30],
    },
  ],
  features: [
    {
      id: 'unarmored-defense',
      name: 'Unarmored Defense',
      level: 1,
      text: 'Without armor or a shield, your AC is 10 + your Dexterity modifier + your Wisdom modifier.',
      grants: { unarmoredAc: { abilities: ['wis'], noShield: true } },
    },
    {
      id: 'martial-arts',
      name: 'Martial Arts',
      grants: { unarmed: { die: 'col:martial-arts', dex: true, monkWeapons: true } },
      level: 1,
      text: 'Monk weapons are shortswords and Simple melee weapons without the Two-Handed or Heavy property. While unarmored, shieldless and using only Unarmed Strikes or monk weapons: use DEX instead of STR for their attack and damage rolls, roll your Martial Arts die in place of their normal damage, and after taking the Attack action with one of them you can make one Unarmed Strike as a Bonus Action.',
    },
    {
      id: 'ki',
      name: 'Ki',
      level: 2,
      uses: { count: 'col:ki', recharge: 'short' },
      text: 'You have ki points equal to your Monk level, all regained after a Short or Long Rest of which you spend 30 minutes meditating. Ki save DC = 8 + Proficiency Bonus + WIS modifier. Flurry of Blows: right after the Attack action, 1 ki for two Unarmed Strikes as a Bonus Action. Patient Defense: 1 ki to Dodge as a Bonus Action. Step of the Wind: 1 ki to Dash or Disengage as a Bonus Action, and your jump distance doubles this turn. Subclass features that spend Focus Points use ki instead.',
    },
    {
      id: 'unarmored-movement',
      name: 'Unarmored Movement',
      level: 2,
      text: 'Without armor or a shield, your Speed rises by 10 feet; the bonus grows to 15, 20, 25 and 30 feet at Monk levels 6, 10, 14 and 18.',
      grants: { mods: [{ target: 'speed', value: 10, when: 'unarmored', label: 'Unarmored Movement' }], atLevel: [6, 10, 14, 18].map((level) => ({ level, grants: { mods: [{ target: 'speed' as const, value: 5, when: 'unarmored' as const, label: 'Unarmored Movement' }] } })) },
    },
    { id: 'subclass', name: 'Monastic Tradition', level: 3, text: 'Choose a Monk subclass. You gain its features at Monk levels 3, 6, 11 and 17.' },
    {
      id: 'deflect-missiles',
      name: 'Deflect Missiles',
      level: 3,
      activation: 'reaction',
      text: 'When a ranged weapon attack hits you, use your Reaction to reduce its damage by 1d10 + DEX modifier + Monk level. If that brings it to 0 and the missile fits in a free hand, you catch it and can spend 1 ki to throw it back at once (range 20/60, proficient, counts as a monk weapon).',
    },
    asi(4),
    {
      id: 'slow-fall',
      name: 'Slow Fall',
      level: 4,
      activation: 'reaction',
      text: 'When you fall, use your Reaction to reduce the falling damage by 5 × your Monk level.',
    },
    { id: 'extra-attack', name: 'Extra Attack', level: 5, text: 'You can attack twice, instead of once, whenever you take the Attack action on your turn.' },
    {
      id: 'stunning-strike',
      name: 'Stunning Strike',
      level: 5,
      text: 'When you hit a creature with a melee weapon attack, you can spend 1 ki: it makes a CON save or is Stunned until the end of your next turn.',
    },
    movementStep(6),
    {
      id: 'ki-empowered-strikes',
      name: 'Ki-Empowered Strikes',
      level: 6,
      text: 'Your Unarmed Strikes count as magical for overcoming resistance and immunity to nonmagical attacks and damage.',
    },
    {
      id: 'evasion',
      name: 'Evasion',
      level: 7,
      text: 'When an effect lets you make a DEX save for half damage, you take none on a success and half on a failure.',
    },
    {
      id: 'stillness-of-mind',
      name: 'Stillness of Mind',
      level: 7,
      activation: 'action',
      text: 'As an action, end one effect on yourself that makes you Charmed or Frightened.',
    },
    asi(8),
    {
      id: 'unarmored-movement-9',
      name: 'Unarmored Movement Improvement',
      level: 9,
      text: 'On your turn you can move along vertical surfaces and across liquids without falling during the move.',
    },
    movementStep(10),
    {
      id: 'purity-of-body',
      name: 'Purity of Body',
      level: 10,
      text: 'You are immune to disease and poison.',
      grants: { immunities: ['poison'], conditionImmunities: ['poisoned'] },
    },
    asi(12),
    {
      id: 'tongue-of-the-sun-and-moon',
      name: 'Tongue of the Sun and Moon',
      level: 13,
      text: 'You understand every spoken language, and any creature that knows a language understands what you say.',
    },
    movementStep(14),
    {
      id: 'diamond-soul',
      name: 'Diamond Soul',
      level: 14,
      text: 'You are proficient in all saving throws. When you fail a save, you can spend 1 ki to reroll it and must use the new roll.',
      grants: { saves: ['str', 'dex', 'con', 'int', 'wis', 'cha'] },
    },
    {
      id: 'timeless-body',
      name: 'Timeless Body',
      level: 15,
      text: "You suffer no frailty of old age and can't be aged by magic (you can still die of old age). You no longer need food or water.",
    },
    asi(16),
    movementStep(18),
    {
      id: 'empty-body',
      name: 'Empty Body',
      level: 18,
      activation: 'action',
      text: 'As an action, spend 4 ki to turn Invisible for 1 minute, with resistance to all damage except Force for that time. Or spend 8 ki to cast Astral Projection without material components, on yourself only.',
      grants: { spells: [{ id: 'astral-projection' }] },
    },
    asi(19),
    {
      id: 'perfect-self',
      name: 'Perfect Self',
      level: 20,
      text: 'When you roll Initiative with no ki points left, you regain 4 ki points.',
    },
  ],
  equipment: {
    items: [
      { name: 'Shortsword', weight: 2 },
      { name: "Dungeoneer's Pack", weight: 55 },
      { name: 'Dart', quantity: 10, weight: 0.25 },
    ],
    gold: 0,
    goldInstead: 13,
  },
};

// ---- Paladin (2014) ----

export const paladin2014: ClassDef = {
  id: 'paladin-2014',
  name: 'Paladin (2014)',
  source: 'phb2014',
  summary: 'The 2014 holy warrior: Divine Sense, Lay on Hands, slot-fuelled Divine Smite and protective auras.',
  hitDie: 10,
  primary: ['str', 'cha'],
  saves: ['wis', 'cha'],
  skills: { count: 2, from: ['athletics', 'insight', 'intimidation', 'medicine', 'persuasion', 'religion'] },
  armor: ['light', 'medium', 'heavy', 'shields'],
  weapons: ['simple', 'martial'],
  multiclass: { requires: ['str', 'cha'], armor: ['light', 'medium', 'shields'], weapons: ['simple', 'martial'] },
  spellcasting: {
    kind: 'half',
    ability: 'cha',
    list: 'paladin',
    fromLevel: 2,
    prepared: [2, 3, 4, 5, 6, 6, 7, 7, 9, 9, 10, 10, 11, 11, 12, 12, 14, 14, 15, 15],
  },
  subclassLevel: 3,
  subclassesFrom: 'paladin',
  features: [
    {
      id: 'divine-sense',
      name: 'Divine Sense',
      level: 1,
      activation: 'action',
      text: 'As an action, until the end of your next turn you sense the location and kind (Celestial, Fiend or Undead) of such creatures within 60 feet not behind total cover, and any consecrated or desecrated place or object there. Uses: 1 + your Charisma modifier per Long Rest.',
    },
    {
      id: 'lay-on-hands',
      name: 'Lay on Hands',
      level: 1,
      activation: 'action',
      uses: { count: [5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70, 75, 80, 85, 90, 95, 100], recharge: 'long', pool: 'heal' },
      text: 'You have a healing pool of 5 × your Paladin level HP, refilled on a Long Rest. As an action, touch a creature to restore HP from the pool, or spend 5 HP from it to cure one disease or neutralize one poison (several at once if you pay for each). No effect on Undead or Constructs.',
    },
    {
      id: 'fighting-style',
      name: 'Fighting Style',
      level: 2,
      text: 'Choose a Fighting Style. You can never take the same style twice.',
      choices: styleChoice(PALADIN_STYLES),
    },
    {
      id: 'spellcasting',
      name: 'Spellcasting',
      level: 2,
      text: 'You cast Paladin spells using Charisma, with a holy symbol as your focus, and prepare them from the Paladin list after a Long Rest. 2014 rule: you prepare Charisma modifier + half your Paladin level (rounded down, minimum 1); the app uses the 2024 count.',
    },
    {
      id: 'divine-smite',
      name: 'Divine Smite',
      roll: { dice: '2d8', kind: 'damage', label: 'Radiant', onHit: { weapon: 'melee' } },
      level: 2,
      text: 'When you hit with a melee weapon attack, you can expend a spell slot to deal extra Radiant damage: 2d8 for a 1st-level slot, +1d8 per slot level above 1st (max 5d8), and +1d8 more against Undead or Fiends (max 6d8).',
    },
    { id: 'divine-health', name: 'Divine Health', level: 3, text: 'You are immune to disease.' },
    {
      id: 'subclass',
      name: 'Sacred Oath',
      level: 3,
      text: 'Choose a Paladin subclass (Sacred Oath). You gain its features at Paladin levels 3, 7, 15 and 20. Oath spells are always prepared and count as Paladin spells.',
    },
    {
      id: 'channel-divinity',
      name: 'Channel Divinity',
      level: 3,
      uses: { count: 1, recharge: 'short' },
      text: 'Your oath gives you Channel Divinity options; using one spends your single use until you finish a Short or Long Rest. Saves against it use your spell save DC.',
    },
    asi(4),
    { id: 'extra-attack', name: 'Extra Attack', level: 5, text: 'You can attack twice, instead of once, whenever you take the Attack action on your turn.' },
    {
      id: 'aura-of-protection',
      name: 'Aura of Protection',
      level: 6,
      text: 'While you are conscious, you and friendly creatures within 10 feet add your Charisma modifier (minimum +1) to saving throws.',
      grants: { mods: [{ target: 'save', value: 'mod:cha', min: 1 }] },
    },
    asi(8),
    {
      id: 'aura-of-courage',
      name: 'Aura of Courage',
      level: 10,
      text: "While you are conscious, you and friendly creatures within 10 feet can't be Frightened.",
      grants: { conditionImmunities: ['frightened'] },
    },
    {
      id: 'improved-divine-smite',
      name: 'Improved Divine Smite',
      grants: { mods: [{ target: 'damage', value: '1d8', weapon: 'melee' }] },
      level: 11,
      text: 'Whenever you hit a creature with a melee weapon, it takes an extra 1d8 Radiant damage.',
    },
    asi(12),
    {
      id: 'cleansing-touch',
      name: 'Cleansing Touch',
      level: 14,
      activation: 'action',
      uses: { count: 'mod:cha', recharge: 'long' },
      text: 'As an action, end one spell on yourself or on a willing creature you touch. Uses equal to your Charisma modifier (minimum 1) per Long Rest.',
    },
    asi(16),
    { id: 'aura-improvements', name: 'Aura Improvements', level: 18, text: 'Your Aura of Protection and Aura of Courage now reach 30 feet.' },
    asi(19),
  ],
  equipment: {
    items: [
      { name: 'Longsword', weight: 3 },
      { name: 'Shield', weight: 6 },
      { name: 'Javelin', quantity: 5, weight: 2 },
      { name: "Priest's Pack", weight: 29 },
      { name: 'Chain Mail', weight: 55 },
      { name: 'Holy Symbol', weight: 1 },
    ],
    gold: 0,
    goldInstead: 125,
  },
};

// ---- Ranger (2014) ----

const ENEMY_TYPES = ['Aberrations', 'Beasts', 'Celestials', 'Constructs', 'Dragons', 'Elementals', 'Fey', 'Fiends', 'Giants', 'Monstrosities', 'Oozes', 'Plants', 'Undead'];
const enemyChoice: ChoiceDef = {
  id: 'enemy',
  kind: 'option',
  count: 1,
  group: 'favored-enemy',
  label: 'Choose a favored enemy',
  options: [
    ...ENEMY_TYPES.map((t) => ({ id: t.toLowerCase(), name: t, text: `${t} are your favored enemy.` })),
    { id: 'humanoids', name: 'Two Humanoid Races', text: 'Two humanoid races of your choice (such as gnolls and orcs) are your favored enemies.' },
  ],
};
const enemyLanguage: ChoiceDef = { id: 'language', kind: 'language', count: 1, label: 'A language your favored enemy speaks' };

const TERRAINS = ['Arctic', 'Coast', 'Desert', 'Forest', 'Grassland', 'Mountain', 'Swamp', 'Underdark'];
const terrainChoice: ChoiceDef = {
  id: 'terrain',
  kind: 'option',
  count: 1,
  group: 'favored-terrain',
  label: 'Choose a favored terrain',
  options: TERRAINS.map((t) => ({ id: t.toLowerCase(), name: t, text: `${t} is a favored terrain for you.` })),
};

export const ranger2014: ClassDef = {
  id: 'ranger-2014',
  name: 'Ranger (2014)',
  source: 'phb2014',
  summary: 'The 2014 wilderness warrior: favored enemies, favored terrain and a handful of known nature spells.',
  hitDie: 10,
  primary: ['dex', 'wis'],
  saves: ['str', 'dex'],
  skills: {
    count: 3,
    from: ['animalHandling', 'athletics', 'insight', 'investigation', 'nature', 'perception', 'stealth', 'survival'],
  },
  armor: ['light', 'medium', 'shields'],
  weapons: ['simple', 'martial'],
  multiclass: { requires: ['dex', 'wis'], armor: ['light', 'medium', 'shields'], weapons: ['simple', 'martial'], skills: 1 },
  spellcasting: {
    kind: 'half',
    ability: 'wis',
    list: 'ranger',
    fromLevel: 2,
    prepared: [0, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11],
  },
  subclassLevel: 3,
  subclassesFrom: 'ranger',
  features: [
    {
      id: 'favored-enemy',
      name: 'Favored Enemy',
      level: 1,
      text: 'Choose a creature type (or two humanoid races) as a favored enemy. You have Advantage on Wisdom (Survival) checks to track them and on Intelligence checks to recall facts about them, and you learn one language they speak. You add another favored enemy and language at levels 6 and 14.',
      choices: [enemyChoice, enemyLanguage],
    },
    {
      id: 'natural-explorer',
      name: 'Natural Explorer',
      level: 1,
      text: 'Choose a favored terrain. On INT or WIS checks tied to it with a proficient skill, your Proficiency Bonus is doubled. Traveling 1+ hour there: difficult terrain doesn\'t slow your group, it can\'t get lost except by magic, you stay alert while doing other tasks, you can move stealthily at normal pace alone, you forage twice the food, and tracking reveals the creatures\' number, sizes and how long ago they passed. More terrains at levels 6 and 10.',
      choices: [terrainChoice],
    },
    {
      id: 'fighting-style',
      name: 'Fighting Style',
      level: 2,
      text: 'Choose a Fighting Style. You can never take the same style twice.',
      choices: styleChoice(RANGER_STYLES),
    },
    {
      id: 'spellcasting',
      name: 'Spellcasting',
      level: 2,
      text: 'You cast Ranger spells using Wisdom. You know a set number of Ranger spells (Spells Known column: 2 at level 2, up to 11 at level 19), each of a level you have slots for; whenever you gain a Ranger level you can swap one known spell for another.',
    },
    { id: 'subclass', name: 'Ranger Archetype', level: 3, text: 'Choose a Ranger subclass. You gain its features at Ranger levels 3, 7, 11 and 15.' },
    {
      id: 'primeval-awareness',
      name: 'Primeval Awareness',
      level: 3,
      activation: 'action',
      text: 'As an action, expend a Ranger spell slot: for 1 minute per slot level you sense whether Aberrations, Celestials, Dragons, Elementals, Fey, Fiends or Undead are within 1 mile (6 miles in favored terrain), but not where or how many.',
    },
    asi(4),
    { id: 'extra-attack', name: 'Extra Attack', level: 5, text: 'You can attack twice, instead of once, whenever you take the Attack action on your turn.' },
    { id: 'favored-enemy-6', name: 'Favored Enemy', level: 6, text: 'Choose another favored enemy and learn one of its languages.', choices: [enemyChoice, enemyLanguage] },
    { id: 'natural-explorer-6', name: 'Natural Explorer', level: 6, text: 'Choose another favored terrain.', choices: [terrainChoice] },
    asi(8),
    {
      id: 'lands-stride',
      name: "Land's Stride",
      level: 8,
      text: 'Nonmagical difficult terrain costs no extra movement, and nonmagical plants neither slow nor hurt you. You have Advantage on saves against magically created or controlled plants that impede movement (like Entangle).',
    },
    { id: 'natural-explorer-10', name: 'Natural Explorer', level: 10, text: 'Choose another favored terrain.', choices: [terrainChoice] },
    {
      id: 'hide-in-plain-sight',
      name: 'Hide in Plain Sight',
      level: 10,
      text: 'Spend 1 minute camouflaging yourself with natural materials. While you stay pressed against a solid surface at least your size without moving or acting, you get +10 to Dexterity (Stealth) checks; moving, acting or reacting ends it.',
    },
    asi(12),
    { id: 'favored-enemy-14', name: 'Favored Enemy', level: 14, text: 'Choose another favored enemy and learn one of its languages.', choices: [enemyChoice, enemyLanguage] },
    {
      id: 'vanish',
      name: 'Vanish',
      level: 14,
      activation: 'bonus',
      text: "You can Hide as a Bonus Action, and you can't be tracked by nonmagical means unless you choose to leave a trail.",
    },
    asi(16),
    {
      id: 'feral-senses',
      name: 'Feral Senses',
      level: 18,
      text: "Not seeing a creature doesn't give you Disadvantage on attacks against it, and you know where Invisible creatures within 30 feet are unless they hide from you or you are Blinded or Deafened.",
    },
    asi(19),
    {
      id: 'foe-slayer',
      name: 'Foe Slayer',
      level: 20,
      text: 'Once on each of your turns, add your Wisdom modifier to the attack roll or the damage roll of an attack against a favored enemy, before or after rolling but before the effects apply.',
    },
  ],
  equipment: {
    items: [
      { name: 'Scale Mail', weight: 45 },
      { name: 'Shortsword', quantity: 2, weight: 2 },
      { name: "Explorer's Pack", weight: 59 },
      { name: 'Longbow', weight: 2 },
      { name: 'Arrows', quantity: 20, weight: 0.05, kind: 'consumable' },
      { name: 'Quiver', weight: 1 },
    ],
    gold: 0,
    goldInstead: 125,
  },
};

// ---- Rogue (2014) ----

export const rogue2014: ClassDef = {
  id: 'rogue-2014',
  name: 'Rogue (2014)',
  source: 'phb2014',
  summary: 'The 2014 skill expert: Sneak Attack, Cunning Action and uncanny reflexes.',
  hitDie: 8,
  primary: ['dex'],
  saves: ['dex', 'int'],
  skills: {
    count: 4,
    from: ['acrobatics', 'athletics', 'deception', 'insight', 'intimidation', 'investigation', 'perception', 'performance', 'persuasion', 'sleightOfHand', 'stealth'],
  },
  armor: ['light'],
  weapons: ['simple'],
  otherWeapons: ['Hand Crossbow', 'Longsword', 'Rapier', 'Shortsword'],
  tools: ["Thieves' Tools"],
  multiclass: {
    requires: ['dex'],
    armor: ['light'],
    weapons: [],
    skills: 1,
    tools: [{ id: 'mc-tools', kind: 'tool', count: 1, from: ["Thieves' Tools"], label: "Thieves' Tools" }],
  },
  subclassLevel: 3,
  subclassesFrom: 'rogue',
  columns: [
    {
      id: 'sneak-attack',
      name: 'Sneak Attack',
      values: ['1d6', '1d6', '2d6', '2d6', '3d6', '3d6', '4d6', '4d6', '5d6', '5d6', '6d6', '6d6', '7d6', '7d6', '8d6', '8d6', '9d6', '9d6', '10d6', '10d6'],
    },
  ],
  features: [
    {
      id: 'expertise-1',
      name: 'Expertise',
      level: 1,
      text: "Double your Proficiency Bonus for two skills you are proficient in (2014 also allows one skill plus Thieves' Tools).",
      choices: [{ id: 'expertise', kind: 'expertise', count: 2 }],
    },
    {
      id: 'sneak-attack',
      name: 'Sneak Attack',
      roll: { dice: '{col:sneak-attack}', kind: 'damage', onHit: { weapon: 'finesseOrRanged', oncePerTurn: true } },
      level: 1,
      text: "Once per turn, deal extra damage (Sneak Attack column) to a creature you hit with a Finesse or ranged weapon attack if you have Advantage, or if another enemy of the target that isn't Incapacitated is within 5 feet of it and you don't have Disadvantage.",
    },
    {
      id: 'thieves-cant',
      name: "Thieves' Cant",
      level: 1,
      text: "You know Thieves' Cant, a coded jargon for hiding messages in ordinary talk (it takes four times as long to say), plus secret signs marking danger, loot, easy marks or safe houses.",
      grants: { languages: ["Thieves' Cant"] },
    },
    {
      id: 'cunning-action',
      name: 'Cunning Action',
      level: 2,
      activation: 'bonus',
      text: 'On each of your turns in combat you can take the Dash, Disengage or Hide action as a Bonus Action.',
    },
    { id: 'subclass', name: 'Roguish Archetype', level: 3, text: 'Choose a Rogue subclass. You gain its features at Rogue levels 3, 9, 13 and 17.' },
    asi(4),
    {
      id: 'uncanny-dodge',
      name: 'Uncanny Dodge',
      level: 5,
      activation: 'reaction',
      text: 'When an attacker you can see hits you with an attack, use your Reaction to halve its damage against you.',
    },
    {
      id: 'expertise-6',
      name: 'Expertise',
      level: 6,
      text: "Double your Proficiency Bonus for two more skills you are proficient in (or Thieves' Tools).",
      choices: [{ id: 'expertise', kind: 'expertise', count: 2 }],
    },
    {
      id: 'evasion',
      name: 'Evasion',
      level: 7,
      text: 'When an effect lets you make a DEX save for half damage, you take none on a success and half on a failure.',
    },
    asi(8),
    asi(10),
    {
      id: 'reliable-talent',
      name: 'Reliable Talent',
      grants: { mods: [{ target: 'check', value: 0, minD20: 10, when: 'proficient' }] },
      level: 11,
      text: 'On an ability check that adds your Proficiency Bonus, treat a d20 roll of 9 or lower as a 10.',
    },
    asi(12),
    {
      id: 'blindsense',
      name: 'Blindsense',
      level: 14,
      text: 'If you can hear, you know where any hidden or Invisible creature within 10 feet of you is.',
      grants: { senses: ['Blindsense 10 ft'] },
    },
    { id: 'slippery-mind', name: 'Slippery Mind', level: 15, text: 'You gain proficiency in Wisdom saving throws.', grants: { saves: ['wis'] } },
    asi(16),
    { id: 'elusive', name: 'Elusive', level: 18, text: "While you aren't Incapacitated, no attack roll against you has Advantage." },
    asi(19),
    {
      id: 'stroke-of-luck',
      name: 'Stroke of Luck',
      level: 20,
      uses: { count: 1, recharge: 'short' },
      text: 'Turn a missed attack against a target in range into a hit, or treat a failed ability check\'s d20 as a 20. Once per Short or Long Rest.',
    },
  ],
  equipment: {
    items: [
      { name: 'Rapier', weight: 2 },
      { name: 'Shortbow', weight: 2 },
      { name: 'Arrows', quantity: 20, weight: 0.05, kind: 'consumable' },
      { name: 'Quiver', weight: 1 },
      { name: "Burglar's Pack", weight: 44 },
      { name: 'Leather Armor', weight: 10 },
      { name: 'Dagger', quantity: 2, weight: 1 },
      { name: "Thieves' Tools", weight: 1 },
    ],
    gold: 0,
    goldInstead: 100,
  },
};

export const CLASSES_2014_2: ClassDef[] = [monk2014, paladin2014, ranger2014, rogue2014];

// ---- Tasha's optional class features ----

const tce = (classId: string) => ({ source: 'tce2014', classId }) as const;
const MONK = tce('monk-2014');
const PALADIN = tce('paladin-2014');
const RANGER = tce('ranger-2014');
const ROGUE = tce('rogue-2014');

const martialVersatility = (classId: string, cls: string): OptionalFeatureDef => ({
  ...tce(classId),
  id: `${classId}-martial-versatility`,
  name: 'Martial Versatility',
  level: 4,
  text: `Whenever you reach a ${cls} level that grants Ability Score Improvement, you can swap a Fighting Style you know for another one available to ${cls}s.`,
});

export const OPTIONALS_2014_2: OptionalFeatureDef[] = [
  // Monk
  {
    ...MONK,
    id: 'monk-2014-dedicated-weapon',
    name: 'Dedicated Weapon',
    level: 2,
    text: 'After a Short or Long Rest, touch a Simple or Martial weapon you are proficient with that lacks the Heavy and Special properties: it counts as a monk weapon for you until you use this feature again.',
  },
  {
    ...MONK,
    id: 'monk-2014-ki-fueled-attack',
    name: 'Ki-Fueled Attack',
    level: 3,
    activation: 'bonus',
    text: 'If you spend 1 or more ki as part of your action on your turn, you can make one attack with an Unarmed Strike or monk weapon as a Bonus Action before the turn ends.',
  },
  {
    ...MONK,
    id: 'monk-2014-quickened-healing',
    name: 'Quickened Healing',
    level: 4,
    activation: 'action',
    text: 'As an action, spend 2 ki and roll your Martial Arts die: regain that many HP plus your Proficiency Bonus.',
  },
  {
    ...MONK,
    id: 'monk-2014-focused-aim',
    name: 'Focused Aim',
    level: 5,
    text: 'When you miss with an attack roll, you can spend 1 to 3 ki to add +2 to the roll per ki spent, possibly turning it into a hit.',
  },
  // Paladin
  {
    ...PALADIN,
    id: 'paladin-2014-fighting-style',
    name: "Fighting Style (Tasha's Options)",
    level: 2,
    replaces: ['fighting-style'],
    text: 'Your Fighting Style list also includes Blessed Warrior, Blind Fighting and Interception. You can never take the same style twice.',
    choices: styleChoice(PALADIN_STYLES_TCE),
  },
  {
    ...PALADIN,
    id: 'paladin-2014-harness-divine-power',
    name: 'Harness Divine Power',
    level: 3,
    activation: 'bonus',
    uses: { count: [0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 2, 2, 2, 2, 3, 3, 3, 3, 3, 3], recharge: 'long' },
    text: 'As a Bonus Action, touch your holy symbol and expend a Channel Divinity use to regain one spent spell slot of a level no higher than half your Proficiency Bonus (rounded up). Usable once per Long Rest (twice from level 7, three times from level 15).',
  },
  martialVersatility('paladin-2014', 'Paladin'),
  // Ranger
  {
    ...RANGER,
    id: 'ranger-2014-favored-foe',
    name: 'Favored Foe',
    level: 1,
    replaces: ['favored-enemy', 'favored-enemy-6', 'favored-enemy-14'],
    uses: { count: 'pb', recharge: 'long' },
    roll: { dice: '{at:1=1d4,6=1d6,14=1d8}', kind: 'damage', onHit: { oncePerTurn: true } },
    text: 'Replaces Favored Enemy (and still works with Foe Slayer). When you hit a creature with an attack roll, you can mark it as your favored enemy for 1 minute or until your concentration ends (as with a spell). The first time each turn you hit and damage it, including the marking hit, deal +1d4 damage (1d6 at level 6, 1d8 at level 14). Uses equal to your Proficiency Bonus per Long Rest.',
  },
  {
    ...RANGER,
    id: 'ranger-2014-deft-explorer',
    name: 'Deft Explorer: Canny',
    level: 1,
    replaces: ['natural-explorer', 'natural-explorer-6', 'natural-explorer-10'],
    text: 'Replaces Natural Explorer. Choose one skill you are proficient in: your Proficiency Bonus is doubled for checks with it. You also learn two languages. You gain Roving at level 6 and Tireless at level 10.',
    choices: [
      { id: 'expertise', kind: 'expertise', count: 1 },
      { id: 'languages', kind: 'language', count: 2 },
    ],
  },
  {
    ...RANGER,
    id: 'ranger-2014-deft-explorer-roving',
    partOf: 'ranger-2014-deft-explorer',
    name: 'Deft Explorer: Roving',
    level: 6,
    text: 'Your walking Speed increases by 5 feet, and you gain a Climb Speed and a Swim Speed equal to your walking Speed.',
    grants: { speed: 5, senses: ['Climb Speed = Speed', 'Swim Speed = Speed'] },
  },
  {
    ...RANGER,
    id: 'ranger-2014-deft-explorer-tireless',
    partOf: 'ranger-2014-deft-explorer',
    name: 'Deft Explorer: Tireless',
    level: 10,
    activation: 'action',
    uses: { count: 'pb', recharge: 'long' },
    text: 'As an action, gain 1d8 + your Wisdom modifier Temporary Hit Points (minimum 1); uses equal to your Proficiency Bonus per Long Rest. Each time you finish a Short Rest, your Exhaustion level drops by 1.',
  },
  {
    ...RANGER,
    id: 'ranger-2014-fighting-style',
    name: "Fighting Style (Tasha's Options)",
    level: 2,
    replaces: ['fighting-style'],
    text: 'Your Fighting Style list also includes Blind Fighting, Druidic Warrior and Thrown Weapon Fighting. You can never take the same style twice.',
    choices: styleChoice(RANGER_STYLES_TCE),
  },
  {
    ...RANGER,
    id: 'ranger-2014-spellcasting-focus',
    name: 'Spellcasting Focus',
    level: 2,
    text: 'You can use a druidic focus as the spellcasting focus for your Ranger spells.',
  },
  {
    ...RANGER,
    id: 'ranger-2014-primal-awareness',
    name: 'Primal Awareness',
    level: 3,
    replaces: ['primeval-awareness'],
    text: "Replaces Primeval Awareness. You learn extra spells that don't count against your Spells Known: Speak with Animals (level 3), Beast Sense (5), Speak with Plants (9), Locate Creature (13) and Commune with Nature (17). You can cast each of them once without a spell slot, regaining that use on a Long Rest.",
    grants: { spells: [{ id: 'speak-with-animals' }] },
  },
  {
    ...RANGER,
    id: 'ranger-2014-primal-awareness-5',
    partOf: 'ranger-2014-primal-awareness',
    name: 'Primal Awareness',
    level: 5,
    hidden: true,
    text: 'You learn Beast Sense.',
    grants: { spells: [{ id: 'beast-sense' }] },
  },
  {
    ...RANGER,
    id: 'ranger-2014-primal-awareness-9',
    partOf: 'ranger-2014-primal-awareness',
    name: 'Primal Awareness',
    level: 9,
    hidden: true,
    text: 'You learn Speak with Plants.',
    grants: { spells: [{ id: 'speak-with-plants' }] },
  },
  {
    ...RANGER,
    id: 'ranger-2014-primal-awareness-13',
    partOf: 'ranger-2014-primal-awareness',
    name: 'Primal Awareness',
    level: 13,
    hidden: true,
    text: 'You learn Locate Creature.',
    grants: { spells: [{ id: 'locate-creature' }] },
  },
  {
    ...RANGER,
    id: 'ranger-2014-primal-awareness-17',
    partOf: 'ranger-2014-primal-awareness',
    name: 'Primal Awareness',
    level: 17,
    hidden: true,
    text: 'You learn Commune with Nature.',
    grants: { spells: [{ id: 'commune-with-nature' }] },
  },
  martialVersatility('ranger-2014', 'Ranger'),
  {
    ...RANGER,
    id: 'ranger-2014-natures-veil',
    name: "Nature's Veil",
    level: 10,
    replaces: ['hide-in-plain-sight'],
    activation: 'bonus',
    uses: { count: 'pb', recharge: 'long' },
    text: 'Replaces Hide in Plain Sight. As a Bonus Action, you and everything you wear or carry turn Invisible until the start of your next turn. Uses equal to your Proficiency Bonus per Long Rest.',
  },
  // Rogue
  {
    ...ROGUE,
    id: 'rogue-2014-steady-aim',
    name: 'Steady Aim',
    level: 3,
    activation: 'bonus',
    text: "If you haven't moved this turn, take a Bonus Action to give yourself Advantage on your next attack roll this turn; your Speed is then 0 until the turn ends.",
  },
];
