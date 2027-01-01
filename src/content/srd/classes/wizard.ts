/** Wizard and the Evoker subclass, SRD 5.2.1 (CC-BY-4.0). Rules text is our own summary. */
import type { ClassDef, FeatureDef, SpellSchool, SubclassDef } from '../../types';

/**
 * A 2024 Wizard subclass's "<School> Savant": two free Wizard spells of the school (level 2 or lower)
 * into the spellbook at level 3, then one more of a level you can cast whenever you gain a new level of
 * spell slots (Wizard levels 5, 7 … 17). The picks go straight into the spellbook (choices named
 * 'spellbook'), ready to be prepared.
 */
export function savantFeatures(school: SpellSchool, title: string): FeatureDef[] {
  const label = `${title} spell for your spellbook`;
  return [
    {
      id: `${school}-savant`,
      name: `${title} Savant`,
      level: 3,
      text: `Add two Wizard ${title} spells of level 2 or lower to your spellbook for free. Whenever you gain access to a new level of spell slots, add one Wizard ${title} spell of a level you can cast for free.`,
      choices: [{ id: 'spellbook', kind: 'spell', count: 2, spellList: 'wizard', schools: [school], maxSpellLevel: 2, label: `Two ${title} spells for your spellbook (level 2 or lower)` }],
    },
    ...[5, 7, 9, 11, 13, 15, 17].map((level): FeatureDef => ({
      id: `${school}-savant-${level}`,
      name: `${title} Savant`,
      level,
      hidden: true,
      text: `A new level of spell slots: add one Wizard ${title} spell of a level you can cast to your spellbook for free.`,
      choices: [{ id: 'spellbook', kind: 'spell', count: 1, spellList: 'wizard', schools: [school], maxSpellLevel: 'slots', label }],
    })),
  ];
}

const asi = (level: number): FeatureDef => ({
  id: `asi-${level}`,
  name: 'Ability Score Improvement',
  level,
  text: 'Gain the Ability Score Improvement feat or another general feat you qualify for.',
  choices: [{ id: 'feat', kind: 'feat', count: 1, featCategories: ['general'] }],
});

export const wizard: ClassDef = {
  id: 'wizard',
  name: 'Wizard',
  source: 'srd',
  summary: 'A scholar of arcane magic who records spells in a spellbook and prepares the right ones each day.',
  hitDie: 6,
  primary: ['int'],
  saves: ['int', 'wis'],
  skills: { count: 2, from: ['arcana', 'history', 'insight', 'investigation', 'medicine', 'nature', 'religion'] },
  armor: [],
  weapons: ['simple'],
  multiclass: { requires: ['int'], armor: [], weapons: [] },
  spellcasting: {
    kind: 'full',
    ability: 'int',
    list: 'wizard',
    cantrips: [3, 3, 3, 4, 4, 4, 4, 4, 4, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5],
    prepared: [4, 5, 6, 7, 9, 10, 11, 12, 14, 15, 16, 16, 17, 18, 19, 21, 22, 23, 24, 25],
    spellbook: Array.from({ length: 20 }, (_, i) => 6 + 2 * i),
  },
  subclassLevel: 3,
  features: [
    {
      id: 'spellcasting',
      name: 'Spellcasting',
      level: 1,
      text: 'Cast Wizard spells using Intelligence, with an Arcane Focus or your spellbook as your focus. Your spellbook starts with six level 1 Wizard spells and gains two Wizard spells of levels you can cast each Wizard level; you can also copy found spells (2 hours and 50 GP per spell level). Prepare spells from your book; change them and swap one cantrip after a Long Rest.',
    },
    {
      id: 'ritual-adept',
      name: 'Ritual Adept',
      level: 1,
      text: 'You can cast any Ritual spell in your spellbook as a Ritual without having it prepared, reading from the book.',
    },
    {
      id: 'arcane-recovery',
      name: 'Arcane Recovery',
      level: 1,
      uses: { count: 1, recharge: 'long' },
      text: 'When you finish a Short Rest, recover expended spell slots with a combined level of up to half your Wizard level (round up); none can be level 6+.',
    },
    {
      id: 'scholar',
      name: 'Scholar',
      level: 2,
      text: 'Gain Expertise in one of these skills you are proficient in: Arcana, History, Investigation, Medicine, Nature or Religion.',
      choices: [{ id: 'expertise', kind: 'expertise', count: 1, from: ['arcana', 'history', 'investigation', 'medicine', 'nature', 'religion'] }],
    },
    { id: 'subclass', name: 'Wizard Subclass', level: 3, text: 'Choose a Wizard subclass. You gain its features at Wizard levels 3, 6, 10 and 14.' },
    asi(4),
    {
      id: 'memorize-spell',
      name: 'Memorize Spell',
      level: 5,
      text: 'When you finish a Short Rest, you can replace one prepared level 1+ Wizard spell with another level 1+ spell from your spellbook.',
    },
    asi(8),
    asi(12),
    asi(16),
    {
      id: 'spell-mastery',
      name: 'Spell Mastery',
      level: 18,
      text: 'Choose a level 1 and a level 2 spell from your spellbook with a casting time of an action. They are always prepared and you can cast them at their base level without a spell slot. After a Long Rest you can swap one for another eligible spell of the same level.',
      choices: [
        { id: 'level-1', kind: 'spell', count: 1, spellList: 'wizard', minSpellLevel: 1, maxSpellLevel: 1, actionOnly: true, fromSpellbook: true, alwaysPrepared: true, cast: { atWill: true }, label: 'Choose a level 1 spell from your spellbook (casting time: action)' },
        { id: 'level-2', kind: 'spell', count: 1, spellList: 'wizard', minSpellLevel: 2, maxSpellLevel: 2, actionOnly: true, fromSpellbook: true, alwaysPrepared: true, cast: { atWill: true }, label: 'Choose a level 2 spell from your spellbook (casting time: action)' },
      ],
    },
    {
      id: 'epic-boon',
      name: 'Epic Boon',
      level: 19,
      text: 'Gain an Epic Boon feat or another feat you qualify for (Boon of Spell Recall is recommended).',
      choices: [{ id: 'feat', kind: 'feat', count: 1, featCategories: ['epicBoon', 'general'] }],
    },
    {
      id: 'signature-spells',
      name: 'Signature Spells',
      level: 20,
      text: 'Choose two level 3 spells from your spellbook. They are always prepared, and you can cast each once at level 3 without a spell slot, regaining that on a Short or Long Rest.',
      choices: [
        { id: 'spells', kind: 'spell', count: 2, spellList: 'wizard', minSpellLevel: 3, maxSpellLevel: 3, fromSpellbook: true, alwaysPrepared: true, cast: { free: 1, recharge: 'short' }, label: 'Choose two level 3 spells from your spellbook' },
      ],
    },
  ],
  equipment: {
    items: [
      { name: 'Dagger', quantity: 2, weight: 1 },
      { name: 'Arcane Focus (Quarterstaff)', weight: 4 },
      { name: 'Robe', weight: 4 },
      { name: 'Spellbook', weight: 3 },
      { name: "Scholar's Pack", weight: 22 },
    ],
    gold: 5,
    goldInstead: 55,
  },
};

export const evoker: SubclassDef = {
  id: 'evoker',
  classId: 'wizard',
  name: 'Evoker',
  source: 'srd',
  summary: 'A specialist in Evocation magic: blasts of fire, cold, lightning and force, shaped to spare allies.',
  features: [
    ...savantFeatures('evocation', 'Evocation'),
    {
      id: 'potent-cantrip',
      name: 'Potent Cantrip',
      level: 3,
      text: 'When a creature avoids your cantrip by your attack missing or by succeeding on its save, it still takes half the cantrip’s damage (if any) but no other effect.',
    },
    {
      id: 'sculpt-spells',
      name: 'Sculpt Spells',
      level: 6,
      text: 'When you cast an Evocation spell affecting creatures you can see, choose up to 1 + the spell’s level of them. They automatically succeed on their saves against it and take no damage where they would take half.',
    },
    {
      id: 'empowered-evocation',
      name: 'Empowered Evocation',
      level: 10,
      text: 'Add your INT modifier to one damage roll of any Wizard Evocation spell you cast.',
      grants: { spellBonus: { damage: { ability: 'int', schools: ['evocation'], classes: ['wizard'], once: true } } },
    },
    {
      id: 'overchannel',
      name: 'Overchannel',
      level: 14,
      // The free use; later ones before a Long Rest hurt you (see the text).
      uses: { count: 1, recharge: 'long' },
      text: 'When you cast a damaging Wizard spell with a level 1–5 slot, deal maximum damage with it this turn. The first use per Long Rest is free; each later use before a Long Rest deals you 2d12 Necrotic damage per slot level (ignoring Resistance and Immunity), rising by 1d12 per slot level with each further use.',
    },
  ],
};
