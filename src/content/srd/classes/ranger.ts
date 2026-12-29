/** Ranger and the Hunter subclass, SRD 5.2.1 (CC-BY-4.0). Rules text is our own summary. */
import type { ClassDef, FeatureDef, SubclassDef } from '../../types';

const asi = (level: number): FeatureDef => ({
  id: `asi-${level}`,
  name: 'Ability Score Improvement',
  level,
  text: 'Gain the Ability Score Improvement feat or another general feat you qualify for.',
  choices: [{ id: 'feat', kind: 'feat', count: 1, featCategories: ['general'] }],
});

export const ranger: ClassDef = {
  id: 'ranger',
  name: 'Ranger',
  source: 'srd',
  summary: 'A wilderness warrior who hunts marked foes with weapons, nature magic and keen senses.',
  hitDie: 10,
  primary: ['dex', 'wis'],
  saves: ['str', 'dex'],
  skills: {
    count: 3,
    from: ['animalHandling', 'athletics', 'insight', 'investigation', 'nature', 'perception', 'stealth', 'survival'],
  },
  armor: ['light', 'medium', 'shields'],
  weapons: ['simple', 'martial'],
  multiclass: {
    requires: ['dex', 'wis'],
    armor: ['light', 'medium', 'shields'],
    weapons: ['martial'],
    skills: 1,
  },
  spellcasting: {
    kind: 'half',
    ability: 'wis',
    list: 'ranger',
    prepared: [2, 3, 4, 5, 6, 6, 7, 7, 9, 9, 10, 10, 11, 11, 12, 12, 14, 14, 15, 15],
  },
  subclassLevel: 3,
  columns: [
    { id: 'favored-enemy', name: 'Favored Enemy', values: [2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 6, 6, 6, 6] },
    { id: 'weapon-mastery', name: 'Weapon Mastery', values: [2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2] },
  ],
  features: [
    {
      id: 'spellcasting',
      name: 'Spellcasting',
      level: 1,
      text: 'You cast Ranger spells using Wisdom, with a Druidic Focus as your Spellcasting Focus. You prepare spells from the Ranger list; you can swap one prepared spell when you finish a Long Rest.',
    },
    {
      id: 'favored-enemy',
      name: 'Favored Enemy',
      level: 1,
      uses: { count: 'col:favored-enemy', recharge: 'long' },
      roll: { dice: '{at:1=1d6,20=1d10}', kind: 'damage', label: 'Force', onHit: { name: "Hunter's Mark (marked target)" } },
      text: "You always have Hunter's Mark prepared. You can cast it without a spell slot a number of times shown in the Favored Enemy column (2 at level 1, up to 6 at level 17), regaining all uses on a Long Rest.",
      grants: { spells: [{ id: 'hunters-mark', free: 'feature' }] },
    },
    {
      id: 'weapon-mastery',
      name: 'Weapon Mastery',
      level: 1,
      text: 'You can use the mastery properties of 2 kinds of weapons of your choice. You can change these choices whenever you finish a Long Rest.',
      choices: [{ id: 'mastery', kind: 'weaponMastery', count: 2 }],
    },
    {
      id: 'deft-explorer',
      name: 'Deft Explorer',
      level: 2,
      text: 'Gain Expertise in one skill you are proficient in, and learn two languages of your choice.',
      choices: [
        { id: 'expertise', kind: 'expertise', count: 1 },
        { id: 'languages', kind: 'language', count: 2 },
      ],
    },
    {
      id: 'fighting-style',
      name: 'Fighting Style',
      level: 2,
      text: 'Gain a Fighting Style feat of your choice, or instead choose Druidic Warrior: learn two Druid cantrips, which count as Ranger spells for you and use Wisdom. You can swap one of them whenever you gain a Ranger level.',
      choices: [
        {
          id: 'style',
          kind: 'option',
          count: 1,
          options: [
            {
              id: 'feat',
              name: 'Fighting Style feat',
              text: 'Gain a Fighting Style feat of your choice.',
              choices: [{ id: 'style', kind: 'feat', count: 1, featCategories: ['fightingStyle'] }],
            },
            {
              id: 'druidic-warrior',
              name: 'Druidic Warrior',
              text: 'Learn two Druid cantrips; they count as Ranger spells for you and use Wisdom.',
              choices: [{ id: 'cantrips', kind: 'cantrip', count: 2, spellList: 'druid' }],
            },
          ],
        },
      ],
    },
    { id: 'subclass', name: 'Ranger Subclass', level: 3, text: 'Choose a Ranger subclass. You gain its features at Ranger levels 3, 7, 11 and 15.' },
    asi(4),
    { id: 'extra-attack', name: 'Extra Attack', level: 5, text: 'You can attack twice, instead of once, whenever you take the Attack action on your turn.' },
    {
      id: 'roving',
      name: 'Roving',
      level: 6,
      text: 'While you are not wearing Heavy armor, your Speed increases by 10 feet, and you have a Climb Speed and a Swim Speed equal to your Speed.',
      grants: { mods: [{ target: 'speed', value: 10, when: 'noHeavyArmor' }], senses: ['Climb Speed = Speed', 'Swim Speed = Speed'] },
    },
    asi(8),
    {
      id: 'expertise',
      name: 'Expertise',
      level: 9,
      text: 'Gain Expertise in two skills you are proficient in.',
      choices: [{ id: 'expertise', kind: 'expertise', count: 2 }],
    },
    {
      id: 'tireless',
      name: 'Tireless',
      roll: { dice: '1d8+{mod:wis}', kind: 'temp' },
      level: 10,
      activation: 'action',
      uses: { count: 'mod:wis', recharge: 'long' },
      text: 'As a Magic action, gain Temporary HP equal to 1d8 + your Wisdom modifier (minimum 1); uses equal to your Wisdom modifier (minimum 1) per Long Rest. Whenever you finish a Short Rest, your Exhaustion level, if any, drops by 1.',
    },
    asi(12),
    {
      id: 'relentless-hunter',
      name: 'Relentless Hunter',
      level: 13,
      text: "Taking damage can't break your Concentration on Hunter's Mark.",
    },
    {
      id: 'natures-veil',
      name: "Nature's Veil",
      level: 14,
      activation: 'bonus',
      uses: { count: 'mod:wis', recharge: 'long' },
      text: 'As a Bonus Action, become Invisible until the end of your next turn. Uses equal to your Wisdom modifier (minimum 1) per Long Rest.',
    },
    asi(16),
    {
      id: 'precise-hunter',
      name: 'Precise Hunter',
      level: 17,
      text: "You have Advantage on attack rolls against the creature currently marked by your Hunter's Mark.",
    },
    {
      id: 'feral-senses',
      name: 'Feral Senses',
      level: 18,
      text: 'You gain Blindsight with a range of 30 feet.',
      grants: { senses: ['Blindsight 30 ft'] },
    },
    {
      id: 'epic-boon',
      name: 'Epic Boon',
      level: 19,
      text: 'Gain an Epic Boon feat or another feat of your choice for which you qualify.',
      choices: [{ id: 'feat', kind: 'feat', count: 1, featCategories: ['epicBoon', 'general'] }],
    },
    {
      id: 'foe-slayer',
      name: 'Foe Slayer',
      level: 20,
      text: "The damage die of your Hunter's Mark is a d10 instead of a d6.",
    },
  ],
  equipment: {
    items: [
      { name: 'Studded Leather Armor', weight: 13 },
      { name: 'Scimitar', weight: 3 },
      { name: 'Shortsword', weight: 2 },
      { name: 'Longbow', weight: 2 },
      { name: 'Arrows', quantity: 20, weight: 0.05, kind: 'consumable' },
      { name: 'Quiver', weight: 1 },
      { name: 'Druidic Focus (sprig of mistletoe)', weight: 0 },
      { name: "Explorer's Pack", weight: 55 },
    ],
    gold: 7,
    goldInstead: 150,
  },
};

export const hunter: SubclassDef = {
  id: 'hunter',
  classId: 'ranger',
  name: 'Hunter',
  source: 'srd',
  summary: 'A protector of the wild who studies prey and adapts tactics against giants and hordes alike.',
  features: [
    {
      id: 'hunters-lore',
      name: "Hunter's Lore",
      level: 3,
      text: "While a creature is marked by your Hunter's Mark, you know whether it has any Immunities, Resistances or Vulnerabilities, and what they are.",
    },
    {
      id: 'hunters-prey',
      name: "Hunter's Prey",
      level: 3,
      text: 'Choose one option; you can change it whenever you finish a Short or Long Rest.',
      choices: [
        {
          id: 'prey',
          kind: 'option',
          count: 1,
          onSheet: true,
          options: [
            {
              id: 'colossus-slayer',
              name: 'Colossus Slayer',
              roll: { dice: '1d8', kind: 'damage', onHit: { oncePerTurn: true } },
              text: 'Once per turn, when you hit a creature that is missing any of its Hit Points with a weapon, it takes an extra 1d8 damage.',
            },
            {
              id: 'horde-breaker',
              name: 'Horde Breaker',
              text: 'Once per turn, when you attack with a weapon, you can make another attack with the same weapon against a different creature within 5 feet of the original target and within the weapon’s range.',
            },
          ],
        },
      ],
    },
    {
      id: 'defensive-tactics',
      name: 'Defensive Tactics',
      level: 7,
      text: 'Choose one option; you can change it whenever you finish a Short or Long Rest.',
      choices: [
        {
          id: 'tactics',
          kind: 'option',
          count: 1,
          onSheet: true,
          options: [
            {
              id: 'escape-the-horde',
              name: 'Escape the Horde',
              text: 'Opportunity Attacks against you have Disadvantage.',
            },
            {
              id: 'multiattack-defense',
              name: 'Multiattack Defense',
              text: 'When a creature hits you with an attack roll, it has Disadvantage on all other attack rolls against you this turn.',
            },
          ],
        },
      ],
    },
    {
      id: 'superior-hunters-prey',
      name: "Superior Hunter's Prey",
      level: 11,
      text: "Once per turn, when you deal damage to a creature marked by your Hunter's Mark, you can also deal that spell's extra damage to a different creature you can see within 30 feet of the first.",
    },
    {
      id: 'superior-hunters-defense',
      name: "Superior Hunter's Defense",
      level: 15,
      activation: 'reaction',
      text: 'When you take damage, you can take a Reaction to gain Resistance to that damage and any other damage of the same type until the end of the current turn.',
    },
  ],
};
