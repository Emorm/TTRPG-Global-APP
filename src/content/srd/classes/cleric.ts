/** Cleric and Life Domain (SRD 5.2.1, CC-BY-4.0). Text is our own summary. */
import type { ClassDef, FeatureDef, SubclassDef } from '../../types';

const asi = (level: number): FeatureDef => ({
  id: `asi-${level}`,
  name: 'Ability Score Improvement',
  level,
  text: 'Gain the Ability Score Improvement feat or another general feat you qualify for.',
  choices: [{ id: 'feat', kind: 'feat', count: 1, featCategories: ['general'] }],
});

export const cleric: ClassDef = {
  id: 'cleric',
  name: 'Cleric',
  source: 'srd',
  summary: 'A priestly champion who wields divine magic to heal, protect and smite.',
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
  subclassLevel: 3,
  columns: [
    { id: 'channel-divinity', name: 'Channel Divinity', values: [0, 2, 2, 2, 2, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 4, 4, 4] },
  ],
  features: [
    {
      id: 'spellcasting',
      name: 'Spellcasting',
      level: 1,
      text: 'You cast Cleric spells using Wisdom, with a Holy Symbol as your focus. You know cantrips and prepare leveled spells as shown on the Cleric table; you can change your prepared spells after a Long Rest and swap one cantrip when you gain a level.',
    },
    {
      id: 'divine-order',
      name: 'Divine Order',
      level: 1,
      text: 'Choose a sacred role: Protector or Thaumaturge.',
      choices: [
        {
          id: 'order',
          kind: 'option',
          count: 1,
          options: [
            {
              id: 'protector',
              name: 'Protector',
              text: 'Trained for battle: gain proficiency with Martial weapons and training with Heavy armor.',
              grants: { armor: ['heavy'], weapons: ['martial'] },
            },
            {
              id: 'thaumaturge',
              name: 'Thaumaturge',
              text: 'Learn one extra Cleric cantrip. Your Intelligence (Arcana or Religion) checks gain a bonus equal to your Wisdom modifier (minimum +1).',
              choices: [{ id: 'cantrip', kind: 'cantrip', count: 1, spellList: 'cleric' }],
            },
          ],
        },
      ],
    },
    {
      id: 'channel-divinity',
      name: 'Channel Divinity',
      level: 2,
      uses: { count: 'col:channel-divinity', recharge: 'short' },
      text: 'Channel divine energy for effects such as Divine Spark and Turn Undead (save DC = your spell save DC). Uses: 2 (3 at level 6, 4 at level 18). Regain one use on a Short Rest and all on a Long Rest.',
    },
    {
      id: 'divine-spark',
      name: 'Divine Spark',
      level: 2,
      activation: 'action',
      text: 'Channel Divinity (Magic action): point your Holy Symbol at a creature within 30 feet and roll 1d8 + Wisdom modifier. Either restore that many Hit Points, or the target makes a Constitution save, taking that much Radiant or Necrotic damage (your choice) on a failure and half on a success. The dice become 2d8 at level 7, 3d8 at 13 and 4d8 at 18.',
    },
    {
      id: 'turn-undead',
      name: 'Turn Undead',
      level: 2,
      activation: 'action',
      text: 'Channel Divinity (Magic action): each Undead of your choice within 30 feet makes a Wisdom save. On a failure it is Frightened and Incapacitated for 1 minute and tries to move away from you; this ends early if it takes damage, or if you are Incapacitated or die.',
    },
    {
      id: 'cleric-subclass',
      name: 'Cleric Subclass',
      level: 3,
      text: 'Choose a Cleric subclass (Domain). You gain its features at levels 3, 6 and 17.',
    },
    asi(4),
    {
      id: 'sear-undead',
      name: 'Sear Undead',
      level: 5,
      text: 'When you use Turn Undead, roll a number of d8s equal to your Wisdom modifier (minimum 1); each Undead that fails the save takes that much Radiant damage (it is still turned).',
    },
    {
      id: 'blessed-strikes',
      name: 'Blessed Strikes',
      level: 7,
      text: 'Choose one divine blessing.',
      choices: [
        {
          id: 'blessing',
          kind: 'option',
          count: 1,
          options: [
            {
              id: 'divine-strike',
              name: 'Divine Strike',
              text: 'Once on each of your turns when you hit with a weapon attack, deal an extra 1d8 Necrotic or Radiant damage (your choice). Becomes 2d8 at level 14.',
            },
            {
              id: 'potent-spellcasting',
              name: 'Potent Spellcasting',
              text: 'Add your Wisdom modifier to the damage of any Cleric cantrip. At level 14, when you deal damage with a Cleric cantrip you can also give yourself or a creature within 60 feet Temporary Hit Points equal to twice your Wisdom modifier.',
            },
          ],
        },
      ],
    },
    asi(8),
    {
      id: 'divine-intervention',
      name: 'Divine Intervention',
      level: 10,
      activation: 'action',
      uses: { count: 1, recharge: 'long' },
      text: 'As a Magic action, choose any Cleric spell of level 5 or lower that doesn\'t take a Reaction to cast, and cast it without a spell slot or Material components.',
    },
    asi(12),
    {
      id: 'improved-blessed-strikes',
      name: 'Improved Blessed Strikes',
      level: 14,
      text: 'Your Blessed Strikes option improves: Divine Strike deals 2d8; Potent Spellcasting also grants Temporary Hit Points equal to twice your Wisdom modifier to you or a creature within 60 feet when a Cleric cantrip deals damage.',
    },
    asi(16),
    {
      id: 'epic-boon',
      name: 'Epic Boon',
      level: 19,
      text: 'Gain an Epic Boon feat or another feat you qualify for.',
      choices: [{ id: 'feat', kind: 'feat', count: 1, featCategories: ['epicBoon', 'general'] }],
    },
    {
      id: 'greater-divine-intervention',
      name: 'Greater Divine Intervention',
      level: 20,
      text: 'When you use Divine Intervention, you can choose Wish. If you do, you can\'t use Divine Intervention again until you finish 2d4 Long Rests.',
    },
  ],
  equipment: {
    items: [
      { name: 'Chain Shirt', quantity: 1, weight: 20 },
      { name: 'Shield', quantity: 1, weight: 6 },
      { name: 'Mace', quantity: 1, weight: 4 },
      { name: 'Holy Symbol', quantity: 1, weight: 1 },
      { name: "Priest's Pack", quantity: 1, weight: 29 },
    ],
    gold: 7,
    goldInstead: 110,
  },
};

export const lifeDomain: SubclassDef = {
  id: 'life',
  classId: 'cleric',
  name: 'Life Domain',
  source: 'srd',
  summary: 'A healer devoted to vitality whose restoring magic is unusually potent.',
  features: [
    {
      id: 'disciple-of-life',
      name: 'Disciple of Life',
      level: 3,
      activation: 'always',
      text: 'When a spell you cast with a spell slot restores Hit Points to a creature, it regains extra Hit Points equal to 2 + the slot\'s level.',
    },
    {
      id: 'life-domain-spells-3',
      name: 'Life Domain Spells',
      level: 3,
      text: 'You always have these spells prepared. Level 3: Aid, Bless, Cure Wounds, Lesser Restoration. Level 5: Mass Healing Word, Revivify. Level 7: Aura of Life, Death Ward. Level 9: Greater Restoration, Mass Cure Wounds.',
      grants: { spells: [{ id: 'aid' }, { id: 'bless' }, { id: 'cure-wounds' }, { id: 'lesser-restoration' }] },
    },
    {
      id: 'life-domain-spells-5',
      name: 'Life Domain Spells',
      level: 5,
      hidden: true,
      text: 'Mass Healing Word and Revivify are always prepared.',
      grants: { spells: [{ id: 'mass-healing-word' }, { id: 'revivify' }] },
    },
    {
      id: 'life-domain-spells-7',
      name: 'Life Domain Spells',
      level: 7,
      hidden: true,
      text: 'Aura of Life and Death Ward are always prepared.',
      grants: { spells: [{ id: 'aura-of-life' }, { id: 'death-ward' }] },
    },
    {
      id: 'life-domain-spells-9',
      name: 'Life Domain Spells',
      level: 9,
      hidden: true,
      text: 'Greater Restoration and Mass Cure Wounds are always prepared.',
      grants: { spells: [{ id: 'greater-restoration' }, { id: 'mass-cure-wounds' }] },
    },
    {
      id: 'preserve-life',
      name: 'Preserve Life',
      level: 3,
      activation: 'action',
      text: 'Channel Divinity (Magic action): restore a total of Hit Points equal to five times your Cleric level, divided as you choose among Bloodied creatures in a 30-foot Emanation. No creature can be healed above half its Hit Point maximum this way.',
    },
    {
      id: 'blessed-healer',
      name: 'Blessed Healer',
      level: 6,
      activation: 'always',
      text: 'When you cast a spell with a spell slot that restores Hit Points to a creature other than you, you regain Hit Points equal to 2 + the slot\'s level.',
    },
    {
      id: 'supreme-healing',
      name: 'Supreme Healing',
      level: 17,
      activation: 'always',
      text: 'When you would roll dice to restore Hit Points with a spell or Channel Divinity, use the highest possible number on each die instead.',
    },
  ],
};
