/** Bard and College of Lore (SRD 5.2.1, CC-BY-4.0). Text is our own summary. */
import type { ClassDef, FeatureDef, SubclassDef } from '../../types';

const asi = (level: number): FeatureDef => ({
  id: `asi-${level}`,
  name: 'Ability Score Improvement',
  level,
  text: 'Gain the Ability Score Improvement feat or another general feat you qualify for.',
  choices: [{ id: 'feat', kind: 'feat', count: 1, featCategories: ['general'] }],
});

const INSTRUMENTS = ['Bagpipes', 'Drum', 'Dulcimer', 'Flute', 'Horn', 'Lute', 'Lyre', 'Pan Flute', 'Shawm', 'Viol'];

export const bard: ClassDef = {
  id: 'bard',
  name: 'Bard',
  source: 'srd',
  summary: 'A versatile performer whose music and words inspire allies and weave magic.',
  hitDie: 8,
  primary: ['cha'],
  saves: ['dex', 'cha'],
  skills: {
    count: 3,
    from: [
      'acrobatics', 'animalHandling', 'arcana', 'athletics', 'deception', 'history', 'insight', 'intimidation', 'investigation',
      'medicine', 'nature', 'perception', 'performance', 'persuasion', 'religion', 'sleightOfHand', 'stealth', 'survival',
    ],
  },
  armor: ['light'],
  weapons: ['simple'],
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
    prepared: [4, 5, 6, 7, 9, 10, 11, 12, 14, 15, 16, 16, 17, 17, 18, 18, 19, 20, 21, 22],
  },
  subclassLevel: 3,
  columns: [
    { id: 'bardic-die', name: 'Bardic Die', values: ['d6', 'd6', 'd6', 'd6', 'd8', 'd8', 'd8', 'd8', 'd8', 'd10', 'd10', 'd10', 'd10', 'd10', 'd12', 'd12', 'd12', 'd12', 'd12', 'd12'] },
  ],
  features: [
    {
      id: 'bardic-inspiration',
      name: 'Bardic Inspiration',
      level: 1,
      activation: 'bonus',
      uses: { count: 'mod:cha', recharge: 'long', shortFrom: 5 },
      roll: { dice: '1{col:bardic-die}', kind: 'other', label: 'Bardic Inspiration die' },
      text: 'As a Bonus Action, give a creature within 60 feet that can see or hear you a Bardic Inspiration die (d6; d8 at 5, d10 at 10, d12 at 15). Within the next hour, when it fails a D20 Test it can roll the die and add it, possibly turning the failure into a success. A creature holds one die at a time. Uses equal your Charisma modifier (minimum 1); from level 5 (Font of Inspiration) they also return on a Short Rest.',
    },
    {
      id: 'spellcasting',
      name: 'Spellcasting',
      level: 1,
      text: 'You cast Bard spells using Charisma, with a Musical Instrument as your focus. You know cantrips and prepare leveled spells as shown on the Bard table; when you gain a level you can swap one cantrip and one prepared spell.',
    },
    {
      id: 'expertise',
      name: 'Expertise',
      level: 2,
      text: 'Gain Expertise in two of your skill proficiencies.',
      choices: [{ id: 'expertise', kind: 'expertise', count: 2 }],
    },
    {
      id: 'jack-of-all-trades',
      name: 'Jack of All Trades',
      level: 2,
      activation: 'always',
      text: 'Add half your Proficiency Bonus (rounded down) to any ability check that uses a skill you lack proficiency in and that doesn\'t otherwise add your Proficiency Bonus.',
      grants: { mods: [{ target: 'check', value: 'halfPb', when: 'notProficient' }, { target: 'initiative', value: 'halfPb', when: 'notProficient' }] },
    },
    {
      id: 'bard-subclass',
      name: 'Bard Subclass',
      level: 3,
      text: 'Choose a Bard subclass (College). You gain its features at levels 3, 6 and 14.',
    },
    asi(4),
    {
      id: 'font-of-inspiration',
      name: 'Font of Inspiration',
      level: 5,
      text: 'You regain all expended Bardic Inspiration uses on a Short or Long Rest. You can also expend a spell slot (no action) to regain one use.',
    },
    {
      id: 'countercharm',
      name: 'Countercharm',
      level: 7,
      activation: 'reaction',
      text: 'When you or a creature within 30 feet fails a saving throw against an effect that applies or removes the Charmed or Frightened condition, you can take a Reaction to have the save rerolled with Advantage.',
    },
    asi(8),
    {
      id: 'expertise-9',
      name: 'Expertise',
      level: 9,
      text: 'Gain Expertise in two more of your skill proficiencies.',
      choices: [{ id: 'expertise', kind: 'expertise', count: 2 }],
    },
    {
      id: 'magical-secrets',
      name: 'Magical Secrets',
      level: 10,
      activation: 'always',
      text: 'Whenever you prepare or replace a Bard spell, you can pick from the Bard, Cleric, Druid and Wizard spell lists; such spells count as Bard spells for you.',
      grants: { spellLists: ['cleric', 'druid', 'wizard'] },
    },
    asi(12),
    asi(16),
    {
      id: 'superior-inspiration',
      name: 'Superior Inspiration',
      level: 18,
      text: 'When you roll Initiative, you regain expended Bardic Inspiration uses until you have two, if you have fewer.',
    },
    {
      id: 'epic-boon',
      name: 'Epic Boon',
      level: 19,
      text: 'Gain an Epic Boon feat or another feat you qualify for.',
      choices: [{ id: 'feat', kind: 'feat', count: 1, featCategories: ['epicBoon', 'general'] }],
    },
    {
      id: 'words-of-creation',
      name: 'Words of Creation',
      level: 20,
      text: 'You always have Power Word Heal and Power Word Kill prepared. When you cast either, you can target a second creature with it if that creature is within 10 feet of the first.',
      grants: { spells: [{ id: 'power-word-heal' }, { id: 'power-word-kill' }] },
    },
  ],
  equipment: {
    items: [
      { name: 'Leather Armor', quantity: 1, weight: 10 },
      { name: 'Dagger', quantity: 2, weight: 1 },
      { name: 'Musical Instrument (your choice)', quantity: 1 },
      { name: "Entertainer's Pack", quantity: 1, weight: 58.5 },
    ],
    gold: 19,
    goldInstead: 90,
  },
};

export const collegeOfLore: SubclassDef = {
  id: 'lore',
  classId: 'bard',
  name: 'College of Lore',
  source: 'srd',
  summary: 'A collector of knowledge who undercuts foes with Cutting Words and borrows magic from other traditions.',
  features: [
    {
      id: 'bonus-proficiencies',
      name: 'Bonus Proficiencies',
      level: 3,
      text: 'Gain proficiency in three skills of your choice.',
      choices: [{ id: 'skills', kind: 'skill', count: 3 }],
    },
    {
      id: 'cutting-words',
      name: 'Cutting Words',
      level: 3,
      activation: 'reaction',
      roll: { dice: '1{col:bardic-die}', kind: 'other', label: 'Subtracted from the roll' },
      text: 'When a creature you can see within 60 feet makes a damage roll or succeeds on an ability check or attack roll, you can take a Reaction and expend a Bardic Inspiration use: roll the die and subtract it from the roll, reducing the damage or possibly turning the success into a failure.',
    },
    {
      id: 'magical-discoveries',
      name: 'Magical Discoveries',
      level: 6,
      text: 'Learn two spells from the Cleric, Druid or Wizard spell lists (any mix). Each must be a cantrip or a spell of a level you have slots for. You always have them prepared, and whenever you gain a Bard level you can replace one with another that meets these rules.',
      choices: [
        {
          id: 'spells',
          kind: 'spell',
          count: 2,
          spellList: 'cleric',
          extraLists: ['druid', 'wizard'],
          minSpellLevel: 0,
          maxSpellLevel: 'slots',
          alwaysPrepared: true,
          label: 'Choose 2 Cleric, Druid or Wizard spells (cantrips allowed)',
        },
      ],
    },
    {
      id: 'peerless-skill',
      name: 'Peerless Skill',
      level: 14,
      cost: { feature: 'bardic-inspiration' },
      roll: { dice: '1{col:bardic-die}', kind: 'other', label: 'Added to the roll' },
      text: 'When you fail an ability check or attack roll, you can expend a Bardic Inspiration use: roll the die and add it, possibly turning the failure into a success. If it still fails, the use isn\'t expended.',
    },
  ],
};
