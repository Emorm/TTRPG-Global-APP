/** Sorcerer and the Draconic Sorcery subclass, SRD 5.2.1 (CC-BY-4.0). Rules text is our own summary. */
import type { ClassDef, FeatureDef, OptionDef, SubclassDef } from '../../types';

const asi = (level: number): FeatureDef => ({
  id: `asi-${level}`,
  name: 'Ability Score Improvement',
  level,
  text: 'Gain the Ability Score Improvement feat or another general feat you qualify for.',
  choices: [{ id: 'feat', kind: 'feat', count: 1, featCategories: ['general'] }],
});

/** The SRD 5.2.1 Metamagic options (each gets a small sheet feature that spends its Sorcery Points). */
const METAMAGIC_BASE: OptionDef[] = [
  {
    id: 'careful-spell',
    name: 'Careful Spell',
    text: 'Cost 1 SP. When you cast a spell that forces others to save, choose up to your CHA modifier of them (min 1): they automatically succeed and take no damage if they would take half on a success.',
  },
  {
    id: 'distant-spell',
    name: 'Distant Spell',
    text: 'Cost 1 SP. Double the range of a spell with a range of 5 feet or more, or make a Touch spell’s range 30 feet.',
  },
  {
    id: 'empowered-spell',
    name: 'Empowered Spell',
    text: 'Cost 1 SP. When rolling a spell’s damage, reroll up to your CHA modifier (min 1) of the damage dice and use the new rolls. Can be combined with another Metamagic option on the same spell.',
  },
  {
    id: 'extended-spell',
    name: 'Extended Spell',
    text: 'Cost 1 SP. Double the duration of a spell lasting 1 minute or more (max 24 hours). If it needs Concentration, you have Advantage on saves to keep it.',
  },
  {
    id: 'heightened-spell',
    name: 'Heightened Spell',
    text: 'Cost 2 SP. When you cast a spell that forces a save, one target has Disadvantage on its saves against that spell.',
  },
  {
    id: 'quickened-spell',
    name: 'Quickened Spell',
    text: 'Cost 2 SP. A spell with a casting time of an action is cast as a Bonus Action instead. Not usable if you already cast a level 1+ spell this turn, and you can’t cast another level 1+ spell this turn afterwards.',
  },
  {
    id: 'seeking-spell',
    name: 'Seeking Spell',
    text: 'Cost 1 SP. If you miss with a spell attack roll, reroll the d20 and use the new roll. Can be combined with another Metamagic option on the same spell.',
  },
  {
    id: 'subtle-spell',
    name: 'Subtle Spell',
    text: 'Cost 1 SP. Cast a spell without Verbal, Somatic or Material components, except Material components that are consumed or have a listed cost.',
  },
  {
    id: 'transmuted-spell',
    name: 'Transmuted Spell',
    text: 'Cost 1 SP. Change a spell’s Acid, Cold, Fire, Lightning, Poison or Thunder damage to another type from that list.',
  },
  {
    id: 'twinned-spell',
    name: 'Twinned Spell',
    text: 'Cost 1 SP. When you cast a spell that can target an extra creature when upcast (e.g. Charm Person), raise its effective spell level by 1.',
  },
];

const METAMAGIC: OptionDef[] = METAMAGIC_BASE.map((o) => {
  const amount = o.id === 'heightened-spell' || o.id === 'quickened-spell' ? 2 : 1;
  // Picked options show on the sheet as "Metamagic: <name>" and spend Sorcery Points when used.
  return { ...o, cost: { feature: 'font-of-magic', amount } };
});

const metamagic = (level: number, first: boolean): FeatureDef => ({
  id: first ? 'metamagic' : `metamagic-${level}`,
  name: 'Metamagic',
  level,
  text: first
    ? 'Learn two Metamagic options; spend Sorcery Points to modify spells with them. Only one option per spell unless an option says otherwise. Whenever you gain a Sorcerer level, you can swap one option. You learn two more at Sorcerer levels 10 and 17.'
    : 'Learn two more Metamagic options.',
  choices: [{ id: 'metamagic', kind: 'option', count: 2, options: METAMAGIC, group: 'metamagic' }],
});

export const sorcerer: ClassDef = {
  id: 'sorcerer',
  name: 'Sorcerer',
  source: 'srd',
  summary: 'A spellcaster born with innate magic who bends spells with Sorcery Points and Metamagic.',
  hitDie: 6,
  primary: ['cha'],
  saves: ['con', 'cha'],
  skills: { count: 2, from: ['arcana', 'deception', 'insight', 'intimidation', 'persuasion', 'religion'] },
  armor: [],
  weapons: ['simple'],
  multiclass: { requires: ['cha'], armor: [], weapons: [] },
  spellcasting: {
    kind: 'full',
    ability: 'cha',
    list: 'sorcerer',
    cantrips: [4, 4, 4, 5, 5, 5, 5, 5, 5, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6],
    prepared: [2, 4, 6, 7, 9, 10, 11, 12, 14, 15, 16, 16, 17, 17, 18, 18, 19, 20, 21, 22],
  },
  subclassLevel: 3,
  columns: [
    { id: 'sorcery-points', name: 'Sorcery Points', values: [0, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20] },
  ],
  features: [
    {
      id: 'spellcasting',
      name: 'Spellcasting',
      level: 1,
      text: 'Cast Sorcerer spells using Charisma, with an Arcane Focus as your focus. You regain spell slots on a Long Rest. Whenever you gain a Sorcerer level, you can swap one cantrip and one prepared spell.',
    },
    {
      id: 'innate-sorcery',
      name: 'Innate Sorcery',
      level: 1,
      activation: 'bonus',
      uses: { count: 2, recharge: 'long' },
      text: 'As a Bonus Action, unleash your magic for 1 minute: your Sorcerer spell save DC rises by 1 and you have Advantage on attack rolls of Sorcerer spells you cast.',
    },
    {
      id: 'font-of-magic',
      name: 'Font of Magic',
      level: 2,
      activation: 'bonus',
      uses: { count: 'col:sorcery-points', recharge: 'long', pool: 'points' },
      text: 'You have Sorcery Points (see the table). Expend a spell slot to gain points equal to its level (no action). As a Bonus Action, turn points into a spell slot: level 1 costs 2, level 2 costs 3, level 3 costs 5, level 4 costs 6, level 5 costs 7 (minimum Sorcerer level 2/3/5/7/9). Created slots vanish on a Long Rest.',
    },
    metamagic(2, true),
    { id: 'subclass', name: 'Sorcerer Subclass', level: 3, text: 'Choose a Sorcerer subclass. You gain its features at Sorcerer levels 3, 6, 14 and 18.' },
    asi(4),
    {
      id: 'sorcerous-restoration',
      name: 'Sorcerous Restoration',
      level: 5,
      uses: { count: 1, recharge: 'long' },
      text: 'When you finish a Short Rest, regain expended Sorcery Points up to half your Sorcerer level (round down).',
    },
    {
      id: 'sorcery-incarnate',
      name: 'Sorcery Incarnate',
      level: 7,
      activation: 'bonus',
      cost: { feature: 'font-of-magic', amount: 2 },
      text: 'With no Innate Sorcery uses left, you can still activate it as a Bonus Action by spending 2 Sorcery Points. While Innate Sorcery is active, you can apply up to two Metamagic options to each spell.',
    },
    asi(8),
    metamagic(10, false),
    asi(12),
    asi(16),
    metamagic(17, false),
    {
      id: 'epic-boon',
      name: 'Epic Boon',
      level: 19,
      text: 'Gain an Epic Boon feat or another feat you qualify for (Boon of Dimensional Travel is recommended).',
      choices: [{ id: 'feat', kind: 'feat', count: 1, featCategories: ['epicBoon', 'general'] }],
    },
    {
      id: 'arcane-apotheosis',
      name: 'Arcane Apotheosis',
      level: 20,
      text: 'While Innate Sorcery is active, you can use one Metamagic option on each of your turns without spending Sorcery Points on it.',
    },
  ],
  equipment: {
    items: [
      { name: 'Spear', weight: 3 },
      { name: 'Dagger', quantity: 2, weight: 1 },
      { name: 'Arcane Focus (crystal)', weight: 1 },
      { name: "Dungeoneer's Pack", weight: 55 },
    ],
    gold: 28,
    goldInstead: 50,
  },
};

const elementalAffinity = (id: 'acid' | 'cold' | 'fire' | 'lightning' | 'poison', name: string): OptionDef => ({
  id,
  name,
  text: `Resistance to ${name} damage; add your CHA modifier to one damage roll of a spell that deals ${name} damage.`,
  // The CHA modifier goes on one damage roll of a spell of this type (sheet spell numbers).
  grants: { resistances: [id], spellBonus: { label: 'Elemental Affinity', damage: { ability: 'cha', types: [id], once: true } } },
});

export const draconicSorcery: SubclassDef = {
  id: 'draconic-sorcery',
  classId: 'sorcerer',
  name: 'Draconic Sorcery',
  source: 'srd',
  summary: 'Magic inherited from a dragon: tough scales, draconic spells, elemental power and, later, wings.',
  features: [
    {
      id: 'draconic-resilience',
      name: 'Draconic Resilience',
      level: 3,
      text: 'Your Hit Point maximum increases by 3, and by 1 more for each Sorcerer level after 3. While you wear no armor, your base AC is 10 + DEX modifier + CHA modifier.',
      grants: { unarmoredAc: { abilities: ['cha'] }, hpPerLevel: 1 },
    },
    {
      id: 'draconic-spells-3',
      name: 'Draconic Spells',
      level: 3,
      text: 'You always have these spells prepared. Sorcerer 3: Alter Self, Chromatic Orb, Command, Dragon’s Breath. 5: Fear, Fly. 7: Arcane Eye, Charm Monster. 9: Legend Lore, Summon Dragon.',
      grants: { spells: [{ id: 'alter-self' }, { id: 'chromatic-orb' }, { id: 'command' }, { id: 'dragons-breath' }] },
    },
    { id: 'draconic-spells-5', name: 'Draconic Spells', level: 5, hidden: true, text: 'Fear and Fly are always prepared.', grants: { spells: [{ id: 'fear' }, { id: 'fly' }] } },
    {
      id: 'draconic-spells-7',
      name: 'Draconic Spells',
      level: 7,
      hidden: true,
      text: 'Arcane Eye and Charm Monster are always prepared.',
      grants: { spells: [{ id: 'arcane-eye' }, { id: 'charm-monster' }] },
    },
    {
      id: 'draconic-spells-9',
      name: 'Draconic Spells',
      level: 9,
      hidden: true,
      text: 'Legend Lore and Summon Dragon are always prepared.',
      grants: { spells: [{ id: 'legend-lore' }, { id: 'summon-dragon' }] },
    },
    {
      id: 'elemental-affinity',
      name: 'Elemental Affinity',
      level: 6,
      text: 'Choose Acid, Cold, Fire, Lightning or Poison. You have Resistance to it, and when you cast a spell dealing that type you add your CHA modifier to one of its damage rolls.',
      choices: [
        {
          id: 'element',
          kind: 'option',
          count: 1,
          options: [
            elementalAffinity('acid', 'Acid'),
            elementalAffinity('cold', 'Cold'),
            elementalAffinity('fire', 'Fire'),
            elementalAffinity('lightning', 'Lightning'),
            elementalAffinity('poison', 'Poison'),
          ],
        },
      ],
    },
    {
      id: 'dragon-wings',
      name: 'Dragon Wings',
      level: 14,
      activation: 'bonus',
      uses: { count: 1, recharge: 'long' },
      text: 'As a Bonus Action, sprout draconic wings for 1 hour (dismiss them freely), gaining a Fly Speed of 60 feet. You can spend 3 Sorcery Points (no action) to restore a spent use.',
    },
    {
      id: 'dragon-companion',
      name: 'Dragon Companion',
      level: 18,
      uses: { count: 1, recharge: 'long' },
      text: 'You can cast Summon Dragon without a Material component, and once per Long Rest without a spell slot. When you cast it, you can drop the Concentration requirement; the spell then lasts 1 minute.',
      grants: { spells: [{ id: 'summon-dragon', free: 'feature' }] },
    },
  ],
};
