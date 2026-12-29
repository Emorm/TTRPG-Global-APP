/** Druid and Circle of the Land (SRD 5.2.1, CC-BY-4.0). Text is our own summary. */
import type { ClassDef, FeatureDef, SubclassDef } from '../../types';

const asi = (level: number): FeatureDef => ({
  id: `asi-${level}`,
  name: 'Ability Score Improvement',
  level,
  text: 'Gain the Ability Score Improvement feat or another general feat you qualify for.',
  choices: [{ id: 'feat', kind: 'feat', count: 1, featCategories: ['general'] }],
});

export const druid: ClassDef = {
  id: 'druid',
  name: 'Druid',
  source: 'srd',
  summary: 'A priest of nature who casts primal magic and takes the shapes of beasts.',
  hitDie: 8,
  primary: ['wis'],
  saves: ['int', 'wis'],
  skills: { count: 2, from: ['arcana', 'animalHandling', 'insight', 'medicine', 'nature', 'perception', 'religion', 'survival'] },
  armor: ['light', 'shields'],
  weapons: ['simple'],
  tools: ['Herbalism Kit'],
  multiclass: { requires: ['wis'], armor: ['light', 'shields'], weapons: [] },
  spellcasting: {
    kind: 'full',
    ability: 'wis',
    list: 'druid',
    cantrips: [2, 2, 2, 3, 3, 3, 3, 3, 3, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4],
    prepared: [4, 5, 6, 7, 9, 10, 11, 12, 14, 15, 16, 16, 17, 17, 18, 18, 19, 20, 21, 22],
  },
  subclassLevel: 3,
  columns: [
    { id: 'wild-shape', name: 'Wild Shape', values: [0, 2, 2, 2, 2, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 4, 4, 4, 4] },
  ],
  features: [
    {
      id: 'spellcasting',
      name: 'Spellcasting',
      level: 1,
      text: 'You cast Druid spells using Wisdom, with a Druidic Focus. You know cantrips and prepare leveled spells as shown on the Druid table; you can change your prepared spells after a Long Rest and swap one cantrip when you gain a level.',
    },
    {
      id: 'druidic',
      name: 'Druidic',
      level: 1,
      text: 'You know Druidic, the secret language of druids, and can leave hidden messages in it. You always have Speak with Animals prepared.',
      grants: { languages: ['Druidic'], spells: [{ id: 'speak-with-animals' }] },
    },
    {
      id: 'primal-order',
      name: 'Primal Order',
      level: 1,
      text: 'Choose a sacred role: Magician or Warden.',
      choices: [
        {
          id: 'order',
          kind: 'option',
          count: 1,
          options: [
            {
              id: 'magician',
              name: 'Magician',
              text: 'Learn one extra Druid cantrip. Your Intelligence (Arcana or Nature) checks gain a bonus equal to your Wisdom modifier (minimum +1).',
              choices: [{ id: 'cantrip', kind: 'cantrip', count: 1, spellList: 'druid' }],
            },
            {
              id: 'warden',
              name: 'Warden',
              text: 'Trained for battle: gain proficiency with Martial weapons and training with Medium armor.',
              grants: { armor: ['medium'], weapons: ['martial'] },
            },
          ],
        },
      ],
    },
    {
      id: 'wild-shape',
      name: 'Wild Shape',
      level: 2,
      activation: 'bonus',
      uses: { count: 'col:wild-shape', recharge: 'short' },
      text: 'As a Bonus Action, take the form of a Beast you know for hours equal to half your Druid level; you gain Temporary Hit Points equal to your Druid level and keep your own personality and mental scores. You know 4 forms (CR 1/4, no Fly Speed) at level 2, 6 (CR 1/2) at level 4, and 8 (CR 1, Fly Speed allowed) at level 8. You can\'t cast spells while transformed. Uses: 2 (3 at level 6, 4 at level 17); regain one on a Short Rest and all on a Long Rest.',
    },
    {
      id: 'wild-companion',
      name: 'Wild Companion',
      level: 2,
      activation: 'action',
      text: 'As a Magic action, expend a spell slot or a Wild Shape use to cast Find Familiar without Material components. The familiar is Fey and vanishes when you finish a Long Rest.',
    },
    {
      id: 'druid-subclass',
      name: 'Druid Subclass',
      level: 3,
      text: 'Choose a Druid subclass (Circle). You gain its features at levels 3, 6, 10 and 14.',
    },
    asi(4),
    {
      id: 'wild-resurgence',
      name: 'Wild Resurgence',
      level: 5,
      text: 'Once per turn, if you have no Wild Shape uses left, you can expend a spell slot (no action) to regain one. You can also expend a Wild Shape use (no action) to gain a level 1 spell slot; you can\'t do that again until a Long Rest.',
    },
    {
      id: 'elemental-fury',
      name: 'Elemental Fury',
      level: 7,
      text: 'Choose one elemental power.',
      choices: [
        {
          id: 'fury',
          kind: 'option',
          count: 1,
          options: [
            {
              id: 'potent-spellcasting',
              name: 'Potent Spellcasting',
              text: 'Add your Wisdom modifier to the damage of any Druid cantrip. At level 15, Druid cantrips with a range of 10 feet or more gain +300 feet of range.',
              grants: { spellBonus: { label: 'Potent Spellcasting', damage: { ability: 'wis', cantripsOnly: true, classes: ['druid'] } } },
            },
            {
              id: 'primal-strike',
              name: 'Primal Strike',
              text: 'Once on each of your turns when you hit with a weapon attack or a Beast form\'s attack, deal an extra 1d8 Cold, Fire, Lightning or Thunder damage (your choice). Becomes 2d8 at level 15.',
            },
          ],
        },
      ],
    },
    asi(8),
    asi(12),
    {
      id: 'improved-elemental-fury',
      name: 'Improved Elemental Fury',
      level: 15,
      text: 'Your Elemental Fury option improves: Potent Spellcasting adds 300 feet to the range of Druid cantrips that reach 10 feet or more; Primal Strike\'s extra damage becomes 2d8.',
    },
    asi(16),
    {
      id: 'beast-spells',
      name: 'Beast Spells',
      level: 18,
      activation: 'always',
      text: 'You can cast spells while in Wild Shape, except spells whose Material component has a cost or is consumed.',
    },
    {
      id: 'epic-boon',
      name: 'Epic Boon',
      level: 19,
      text: 'Gain an Epic Boon feat or another feat you qualify for.',
      choices: [{ id: 'feat', kind: 'feat', count: 1, featCategories: ['epicBoon', 'general'] }],
    },
    {
      id: 'archdruid',
      name: 'Archdruid',
      level: 20,
      text: 'Evergreen Wild Shape: when you roll Initiative with no Wild Shape uses left, regain one. Nature Magician: convert Wild Shape uses into one spell slot (no action), each use counting as 2 spell levels; once per Long Rest. Longevity: you age only 1 year for every 10 that pass.',
    },
  ],
  equipment: {
    items: [
      { name: 'Leather Armor', quantity: 1, weight: 10 },
      { name: 'Shield', quantity: 1, weight: 6 },
      { name: 'Sickle', quantity: 1, weight: 2 },
      { name: 'Druidic Focus (Quarterstaff)', quantity: 1, weight: 4 },
      { name: "Explorer's Pack", quantity: 1, weight: 55 },
      { name: 'Herbalism Kit', quantity: 1, weight: 3 },
    ],
    gold: 9,
    goldInstead: 50,
  },
};

export const circleOfTheLand: SubclassDef = {
  id: 'land',
  classId: 'druid',
  name: 'Circle of the Land',
  source: 'srd',
  summary: 'A keeper of ancient lore whose magic draws on the land where they last rested.',
  features: [
    {
      id: 'circle-spells',
      name: 'Circle of the Land Spells',
      level: 3,
      text: 'After each Long Rest, choose a land type: Arid, Polar, Temperate or Tropical. You always have that land\'s spells prepared for your Druid level (levels 3, 5, 7 and 9). The app adds the higher-level spells and the Nature\'s Ward resistance as you level up.',
      choices: [
        {
          id: 'land',
          kind: 'option',
          count: 1,
          onSheet: true,
          label: 'Choose a land type (can change after a Long Rest)',
          options: [
            {
              id: 'arid',
              name: 'Arid',
              text: 'Level 3: Blur, Burning Hands, Fire Bolt. Level 5: Fireball. Level 7: Blight. Level 9: Wall of Stone. Nature\'s Ward resistance: Fire.',
              grants: { spells: [{ id: 'blur' }, { id: 'burning-hands' }, { id: 'fire-bolt' }] },
              features: [
                { id: 'arid-5', name: 'Arid spells (level 5)', level: 5, hidden: true, text: '', grants: { spells: [{ id: 'fireball' }] } },
                { id: 'arid-7', name: 'Arid spells (level 7)', level: 7, hidden: true, text: '', grants: { spells: [{ id: 'blight' }] } },
                { id: 'arid-9', name: 'Arid spells (level 9)', level: 9, hidden: true, text: '', grants: { spells: [{ id: 'wall-of-stone' }] } },
                { id: 'arid-ward', name: "Nature's Ward (Arid)", level: 10, hidden: true, text: '', grants: { resistances: ['fire'] } },
              ],
            },
            {
              id: 'polar',
              name: 'Polar',
              text: 'Level 3: Fog Cloud, Hold Person, Ray of Frost. Level 5: Sleet Storm. Level 7: Ice Storm. Level 9: Cone of Cold. Nature\'s Ward resistance: Cold.',
              grants: { spells: [{ id: 'fog-cloud' }, { id: 'hold-person' }, { id: 'ray-of-frost' }] },
              features: [
                { id: 'polar-5', name: 'Polar spells (level 5)', level: 5, hidden: true, text: '', grants: { spells: [{ id: 'sleet-storm' }] } },
                { id: 'polar-7', name: 'Polar spells (level 7)', level: 7, hidden: true, text: '', grants: { spells: [{ id: 'ice-storm' }] } },
                { id: 'polar-9', name: 'Polar spells (level 9)', level: 9, hidden: true, text: '', grants: { spells: [{ id: 'cone-of-cold' }] } },
                { id: 'polar-ward', name: "Nature's Ward (Polar)", level: 10, hidden: true, text: '', grants: { resistances: ['cold'] } },
              ],
            },
            {
              id: 'temperate',
              name: 'Temperate',
              text: 'Level 3: Misty Step, Shocking Grasp, Sleep. Level 5: Lightning Bolt. Level 7: Freedom of Movement. Level 9: Tree Stride. Nature\'s Ward resistance: Lightning.',
              grants: { spells: [{ id: 'misty-step' }, { id: 'shocking-grasp' }, { id: 'sleep' }] },
              features: [
                { id: 'temperate-5', name: 'Temperate spells (level 5)', level: 5, hidden: true, text: '', grants: { spells: [{ id: 'lightning-bolt' }] } },
                { id: 'temperate-7', name: 'Temperate spells (level 7)', level: 7, hidden: true, text: '', grants: { spells: [{ id: 'freedom-of-movement' }] } },
                { id: 'temperate-9', name: 'Temperate spells (level 9)', level: 9, hidden: true, text: '', grants: { spells: [{ id: 'tree-stride' }] } },
                { id: 'temperate-ward', name: "Nature's Ward (Temperate)", level: 10, hidden: true, text: '', grants: { resistances: ['lightning'] } },
              ],
            },
            {
              id: 'tropical',
              name: 'Tropical',
              text: 'Level 3: Acid Splash, Ray of Sickness, Web. Level 5: Stinking Cloud. Level 7: Polymorph. Level 9: Insect Plague. Nature\'s Ward resistance: Poison.',
              grants: { spells: [{ id: 'acid-splash' }, { id: 'ray-of-sickness' }, { id: 'web' }] },
              features: [
                { id: 'tropical-5', name: 'Tropical spells (level 5)', level: 5, hidden: true, text: '', grants: { spells: [{ id: 'stinking-cloud' }] } },
                { id: 'tropical-7', name: 'Tropical spells (level 7)', level: 7, hidden: true, text: '', grants: { spells: [{ id: 'polymorph' }] } },
                { id: 'tropical-9', name: 'Tropical spells (level 9)', level: 9, hidden: true, text: '', grants: { spells: [{ id: 'insect-plague' }] } },
                { id: 'tropical-ward', name: "Nature's Ward (Tropical)", level: 10, hidden: true, text: '', grants: { resistances: ['poison'] } },
              ],
            },
          ],
        },
      ],
    },
    {
      id: 'lands-aid',
      name: "Land's Aid",
      level: 3,
      activation: 'action',
      roll: { dice: '{at:3=2d6,10=3d6,14=4d6}', kind: 'damage', label: 'Necrotic' },
      text: 'As a Magic action, expend a Wild Shape use and choose a point within 60 feet. Each creature of your choice in a 10-foot-radius Sphere there makes a Constitution save against your spell save DC, taking 2d6 Necrotic damage on a failure or half on a success; one creature of your choice in the area regains 2d6 Hit Points. Both become 3d6 at level 10 and 4d6 at level 14.',
    },
    {
      id: 'natural-recovery',
      name: 'Natural Recovery',
      level: 6,
      uses: { count: 1, recharge: 'long' },
      text: 'Once per Long Rest, cast one of your prepared level 1+ Circle spells without a spell slot. Separately, once per Long Rest when you finish a Short Rest, recover expended spell slots with a combined level up to half your Druid level (rounded up), none of level 6 or higher.',
    },
    {
      id: 'natures-ward',
      name: "Nature's Ward",
      level: 10,
      activation: 'always',
      text: 'You are immune to the Poisoned condition, and you have Resistance to the damage type of your current land: Arid Fire, Polar Cold, Temperate Lightning, Tropical Poison.',
      grants: { conditionImmunities: ['poisoned'] },
    },
    {
      id: 'natures-sanctuary',
      name: "Nature's Sanctuary",
      level: 14,
      activation: 'action',
      text: 'As a Magic action, expend a Wild Shape use to fill a 15-foot Cube on the ground within 120 feet with spectral trees and vines for 1 minute (ends early if you are Incapacitated or die). You and your allies have Half Cover in it, and allies there gain your current Nature\'s Ward Resistance. As a Bonus Action, you can move the Cube up to 60 feet to ground within 120 feet of you.',
    },
  ],
};
