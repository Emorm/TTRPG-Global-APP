/** Warlock and the Fiend Patron subclass, SRD 5.2.1 (CC-BY-4.0). Rules text is our own summary. */
import type { ClassDef, FeatureDef, OptionDef, SubclassDef } from '../../types';

const asi = (level: number): FeatureDef => ({
  id: `asi-${level}`,
  name: 'Ability Score Improvement',
  level,
  text: 'Gain the Ability Score Improvement feat or another general feat you qualify for.',
  choices: [{ id: 'feat', kind: 'feat', count: 1, featCategories: ['general'] }],
});

/** Every Eldritch Invocation in SRD 5.2.1. */
const INVOCATIONS: OptionDef[] = [
  {
    id: 'agonizing-blast',
    name: 'Agonizing Blast',
    text: 'Prerequisite: level 2+ Warlock, a Warlock cantrip that deals damage. Pick one such cantrip you know: add your CHA modifier to its damage rolls. Repeatable, choosing a different cantrip each time.',
  },
  {
    id: 'armor-of-shadows',
    name: 'Armor of Shadows',
    text: 'You can cast Mage Armor on yourself without expending a spell slot.',
    grants: { spells: [{ id: 'mage-armor' }] },
  },
  {
    id: 'ascendant-step',
    name: 'Ascendant Step',
    text: 'Prerequisite: level 5+ Warlock. You can cast Levitate on yourself without expending a spell slot.',
    grants: { spells: [{ id: 'levitate' }] },
  },
  {
    id: 'devils-sight',
    name: "Devil's Sight",
    text: 'Prerequisite: level 2+ Warlock. You see normally in Dim Light and Darkness, magical or not, within 120 feet.',
    grants: { senses: ["Devil's Sight 120 ft"] },
  },
  {
    id: 'devouring-blade',
    name: 'Devouring Blade',
    text: 'Prerequisite: level 12+ Warlock, Thirsting Blade. Thirsting Blade’s Extra Attack gives you two extra attacks instead of one.',
  },
  {
    id: 'eldritch-mind',
    name: 'Eldritch Mind',
    text: 'You have Advantage on CON saving throws to maintain Concentration.',
  },
  {
    id: 'eldritch-smite',
    name: 'Eldritch Smite',
    text: 'Prerequisite: level 5+ Warlock, Pact of the Blade. Once per turn when you hit with your pact weapon, expend a Pact Magic slot to deal an extra 1d8 Force damage plus 1d8 per slot level, and you can knock a Huge or smaller target Prone.',
  },
  {
    id: 'eldritch-spear',
    name: 'Eldritch Spear',
    text: 'Prerequisite: level 2+ Warlock, a Warlock cantrip that deals damage. Pick one such cantrip you know with a range of 10+ feet: its range increases by 30 feet × your Warlock level. Repeatable, choosing a different cantrip each time.',
  },
  {
    id: 'fiendish-vigor',
    name: 'Fiendish Vigor',
    text: 'Prerequisite: level 2+ Warlock. You can cast False Life on yourself without a spell slot; when you do, you get the maximum Temporary Hit Points instead of rolling.',
    grants: { spells: [{ id: 'false-life' }] },
  },
  {
    id: 'gaze-of-two-minds',
    name: 'Gaze of Two Minds',
    text: 'Prerequisite: level 5+ Warlock. As a Bonus Action, touch a willing creature and perceive through its senses until the end of your next turn; extend it each turn with a Bonus Action while on the same plane. Meanwhile you use its special senses and, within 60 feet of it, can cast spells as if from its space.',
  },
  {
    id: 'gift-of-the-depths',
    name: 'Gift of the Depths',
    text: 'Prerequisite: level 5+ Warlock. You can breathe underwater and have a Swim Speed equal to your Speed. Once per Long Rest you can cast Water Breathing without a spell slot.',
    grants: { spells: [{ id: 'water-breathing' }], senses: ['Swim Speed = Speed', 'Breathe underwater'] },
  },
  {
    id: 'gift-of-the-protectors',
    name: 'Gift of the Protectors',
    text: 'Prerequisite: level 9+ Warlock, Pact of the Tome. Your Book of Shadows gains a page that up to your CHA modifier (min 1) willing creatures can sign as an action. When a listed creature drops to 0 HP without dying outright, it goes to 1 HP instead; this works once per Long Rest. Erase a name as a Magic action.',
  },
  {
    id: 'investment-of-the-chain-master',
    name: 'Investment of the Chain Master',
    text: 'Prerequisite: level 5+ Warlock, Pact of the Chain. Your familiar gains a 40-foot Fly or Swim Speed, can attack when you command it as a Bonus Action, can turn its Bludgeoning/Piercing/Slashing damage into Necrotic or Radiant, uses your spell save DC, and you can use your Reaction to give it Resistance to damage it takes.',
  },
  {
    id: 'lessons-of-the-first-ones',
    name: 'Lessons of the First Ones',
    text: 'Prerequisite: level 2+ Warlock. Gain one Origin feat of your choice. Repeatable, choosing a different Origin feat each time.',
    choices: [{ id: 'feat', kind: 'feat', count: 1, featCategories: ['origin'] }],
  },
  {
    id: 'lifedrinker',
    name: 'Lifedrinker',
    text: 'Prerequisite: level 9+ Warlock, Pact of the Blade. Once per turn when you hit with your pact weapon, deal an extra 1d6 Necrotic, Psychic or Radiant damage, and you can spend a Hit Point Die to heal its roll + CON modifier (min 1).',
  },
  {
    id: 'mask-of-many-faces',
    name: 'Mask of Many Faces',
    text: 'Prerequisite: level 2+ Warlock. You can cast Disguise Self without expending a spell slot.',
    grants: { spells: [{ id: 'disguise-self' }] },
  },
  {
    id: 'master-of-myriad-forms',
    name: 'Master of Myriad Forms',
    text: 'Prerequisite: level 5+ Warlock. You can cast Alter Self without expending a spell slot.',
    grants: { spells: [{ id: 'alter-self' }] },
  },
  {
    id: 'misty-visions',
    name: 'Misty Visions',
    text: 'Prerequisite: level 2+ Warlock. You can cast Silent Image without expending a spell slot.',
    grants: { spells: [{ id: 'silent-image' }] },
  },
  {
    id: 'one-with-shadows',
    name: 'One with Shadows',
    text: 'Prerequisite: level 5+ Warlock. While in Dim Light or Darkness, you can cast Invisibility on yourself without expending a spell slot.',
    grants: { spells: [{ id: 'invisibility' }] },
  },
  {
    id: 'otherworldly-leap',
    name: 'Otherworldly Leap',
    text: 'Prerequisite: level 2+ Warlock. You can cast Jump on yourself without expending a spell slot.',
    grants: { spells: [{ id: 'jump' }] },
  },
  {
    id: 'pact-of-the-blade',
    name: 'Pact of the Blade',
    text: 'As a Bonus Action, conjure a Simple or Martial Melee weapon in your hand or bond with a magic weapon you touch (not one someone else is attuned or bonded to). You are proficient with it, can use it as a Spellcasting Focus, can use CHA for its attack and damage rolls, and can make it deal Necrotic, Psychic or Radiant damage. The bond ends if you use this again, the weapon is more than 5 feet away for 1 minute, or you die.',
  },
  {
    id: 'pact-of-the-chain',
    name: 'Pact of the Chain',
    text: 'You learn Find Familiar and can cast it as a Magic action without a spell slot. Your familiar can also take a special form: Imp, Pseudodragon, Quasit, Skeleton, Sphinx of Wonder, Sprite or Venomous Snake. When you take the Attack action, you can forgo one attack to let your familiar attack with its Reaction.',
    grants: { spells: [{ id: 'find-familiar' }] },
  },
  {
    id: 'pact-of-the-tome',
    name: 'Pact of the Tome',
    text: 'At the end of a Short or Long Rest you can conjure a Book of Shadows. While it is on you, you have three cantrips and two level 1 Ritual spells (from any class’s list) prepared as Warlock spells, and you can use the book as a Spellcasting Focus. You can re-pick the spells when the book appears.',
    choices: [
      { id: 'cantrips', kind: 'cantrip', count: 3, alwaysPrepared: true, label: 'Choose 3 cantrips from any class' },
      { id: 'rituals', kind: 'spell', count: 2, maxSpellLevel: 1, alwaysPrepared: true, label: 'Choose 2 level 1 spells with the Ritual tag, from any class' },
    ],
  },
  {
    id: 'repelling-blast',
    name: 'Repelling Blast',
    text: 'Prerequisite: level 2+ Warlock, a Warlock cantrip that deals damage via an attack roll. Pick one such cantrip you know: when it hits a Large or smaller creature, you can push it up to 10 feet straight away from you. Repeatable, choosing a different cantrip each time.',
  },
  {
    id: 'thirsting-blade',
    name: 'Thirsting Blade',
    text: 'Prerequisite: level 5+ Warlock, Pact of the Blade. You gain Extra Attack with your pact weapon only: attack twice with it when you take the Attack action.',
  },
  {
    id: 'visions-of-distant-realms',
    name: 'Visions of Distant Realms',
    text: 'Prerequisite: level 9+ Warlock. You can cast Arcane Eye without expending a spell slot.',
    grants: { spells: [{ id: 'arcane-eye' }] },
  },
  {
    id: 'whispers-of-the-grave',
    name: 'Whispers of the Grave',
    text: 'Prerequisite: level 7+ Warlock. You can cast Speak with Dead without expending a spell slot.',
    grants: { spells: [{ id: 'speak-with-dead' }] },
  },
  {
    id: 'witch-sight',
    name: 'Witch Sight',
    text: 'Prerequisite: level 15+ Warlock. You have Truesight with a range of 30 feet.',
    grants: { senses: ['Truesight 30 ft'] },
  },
];

const moreInvocations = (level: number, count: number): FeatureDef => ({
  id: `invocations-${level}`,
  name: 'Eldritch Invocations',
  level,
  text: `Gain ${count === 1 ? 'one more invocation' : `${count} more invocations`} (see the Invocations column).`,
  choices: [{ id: 'invocations', kind: 'option', count, options: INVOCATIONS, group: 'invocations' }],
});

const arcanum = (level: number, spellLevel: number): FeatureDef => ({
  id: `mystic-arcanum-${spellLevel}`,
  name: `Mystic Arcanum (level ${spellLevel})`,
  level,
  uses: { count: 1, recharge: 'long' },
  text:
    spellLevel === 6
      ? 'Choose one level 6 Warlock spell as your arcanum. You can cast it once without a spell slot and regain that use on a Long Rest. You gain more arcana at Warlock levels 13, 15 and 17 (levels 7, 8, 9). Whenever you gain a Warlock level, you can swap an arcanum for another Warlock spell of the same level.'
      : `Choose one level ${spellLevel} Warlock spell; cast it once without a spell slot per Long Rest.`,
  choices: [
    {
      id: 'spell',
      kind: 'spell',
      count: 1,
      spellList: 'warlock',
      maxSpellLevel: spellLevel,
      alwaysPrepared: true,
      label: `Choose a level ${spellLevel} Warlock spell`,
    },
  ],
});

export const warlock: ClassDef = {
  id: 'warlock',
  name: 'Warlock',
  source: 'srd',
  summary: 'An occultist who gains magic through a pact with a mysterious patron, recovering slots on a Short Rest.',
  hitDie: 8,
  primary: ['cha'],
  saves: ['wis', 'cha'],
  skills: { count: 2, from: ['arcana', 'deception', 'history', 'intimidation', 'investigation', 'nature', 'religion'] },
  armor: ['light'],
  weapons: ['simple'],
  multiclass: { requires: ['cha'], armor: ['light'], weapons: [] },
  spellcasting: {
    kind: 'pact',
    ability: 'cha',
    list: 'warlock',
    cantrips: [2, 2, 2, 3, 3, 3, 3, 3, 3, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4],
    prepared: [2, 3, 4, 5, 6, 7, 8, 9, 10, 10, 11, 11, 12, 12, 13, 13, 14, 14, 15, 15],
  },
  subclassLevel: 3,
  columns: [
    { id: 'invocations', name: 'Eldritch Invocations', values: [1, 3, 3, 3, 5, 5, 6, 6, 7, 7, 7, 8, 8, 8, 9, 9, 9, 10, 10, 10] },
    { id: 'spell-slots', name: 'Spell Slots', values: [1, 2, 2, 2, 2, 2, 2, 2, 2, 2, 3, 3, 3, 3, 3, 3, 4, 4, 4, 4] },
    { id: 'slot-level', name: 'Slot Level', values: [1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5] },
  ],
  features: [
    {
      id: 'eldritch-invocations',
      name: 'Eldritch Invocations',
      level: 1,
      text: 'Gain one Eldritch Invocation (more as shown in the Invocations column); you must meet its prerequisite. Whenever you gain a Warlock level, you can swap one for another you qualify for, unless it is a prerequisite for another invocation you have. An invocation can’t be taken twice unless it says it is repeatable.',
      choices: [{ id: 'invocations', kind: 'option', count: 1, options: INVOCATIONS, group: 'invocations' }],
    },
    {
      id: 'pact-magic',
      name: 'Pact Magic',
      level: 1,
      text: 'Cast Warlock spells using Charisma, with an Arcane Focus as your focus. All your Pact Magic slots are the same level (see the table) and return on a Short or Long Rest. Whenever you gain a Warlock level, you can swap one cantrip and one prepared spell.',
    },
    {
      id: 'magical-cunning',
      name: 'Magical Cunning',
      level: 2,
      uses: { count: 1, recharge: 'long' },
      text: 'Perform a 1-minute rite to regain expended Pact Magic slots, up to half your maximum (round up).',
    },
    moreInvocations(2, 2),
    { id: 'subclass', name: 'Warlock Subclass', level: 3, text: 'Choose a Warlock subclass. You gain its features at Warlock levels 3, 6, 10 and 14.' },
    asi(4),
    moreInvocations(5, 2),
    moreInvocations(7, 1),
    asi(8),
    {
      id: 'contact-patron',
      name: 'Contact Patron',
      level: 9,
      uses: { count: 1, recharge: 'long' },
      text: 'You always have Contact Other Plane prepared. Once per Long Rest you can cast it without a spell slot to reach your patron, and you automatically succeed on its saving throw.',
      grants: { spells: [{ id: 'contact-other-plane' }] },
    },
    moreInvocations(9, 1),
    arcanum(11, 6),
    asi(12),
    moreInvocations(12, 1),
    arcanum(13, 7),
    arcanum(15, 8),
    moreInvocations(15, 1),
    asi(16),
    arcanum(17, 9),
    moreInvocations(18, 1),
    {
      id: 'epic-boon',
      name: 'Epic Boon',
      level: 19,
      text: 'Gain an Epic Boon feat or another feat you qualify for (Boon of Fate is recommended).',
      choices: [{ id: 'feat', kind: 'feat', count: 1, featCategories: ['epicBoon', 'general'] }],
    },
    {
      id: 'eldritch-master',
      name: 'Eldritch Master',
      level: 20,
      text: 'When you use Magical Cunning, you regain all your expended Pact Magic slots.',
    },
  ],
  equipment: {
    items: [
      { name: 'Leather Armor', weight: 10 },
      { name: 'Sickle', weight: 2 },
      { name: 'Dagger', quantity: 2, weight: 1 },
      { name: 'Arcane Focus (orb)', weight: 3 },
      { name: 'Book (occult lore)', weight: 5 },
      { name: "Scholar's Pack", weight: 22 },
    ],
    gold: 15,
    goldInstead: 100,
  },
};

export const fiendPatron: SubclassDef = {
  id: 'fiend-patron',
  classId: 'warlock',
  name: 'Fiend Patron',
  source: 'srd',
  summary: 'A pact with a demon or devil of the Lower Planes: fire magic, stolen vitality and fiendish luck.',
  features: [
    {
      id: 'dark-ones-blessing',
      name: "Dark One's Blessing",
      level: 3,
      text: 'When you reduce an enemy to 0 HP, or someone else does so to an enemy within 10 feet of you, gain Temporary Hit Points equal to your CHA modifier + Warlock level (min 1).',
    },
    {
      id: 'fiend-spells-3',
      name: 'Fiend Spells',
      level: 3,
      text: 'You always have these spells prepared. Warlock 3: Burning Hands, Command, Scorching Ray, Suggestion. 5: Fireball, Stinking Cloud. 7: Fire Shield, Wall of Fire. 9: Geas, Insect Plague.',
      grants: { spells: [{ id: 'burning-hands' }, { id: 'command' }, { id: 'scorching-ray' }, { id: 'suggestion' }] },
    },
    {
      id: 'fiend-spells-5',
      name: 'Fiend Spells',
      level: 5,
      hidden: true,
      text: 'Fireball and Stinking Cloud are always prepared.',
      grants: { spells: [{ id: 'fireball' }, { id: 'stinking-cloud' }] },
    },
    {
      id: 'fiend-spells-7',
      name: 'Fiend Spells',
      level: 7,
      hidden: true,
      text: 'Fire Shield and Wall of Fire are always prepared.',
      grants: { spells: [{ id: 'fire-shield' }, { id: 'wall-of-fire' }] },
    },
    {
      id: 'fiend-spells-9',
      name: 'Fiend Spells',
      level: 9,
      hidden: true,
      text: 'Geas and Insect Plague are always prepared.',
      grants: { spells: [{ id: 'geas' }, { id: 'insect-plague' }] },
    },
    {
      id: 'dark-ones-own-luck',
      name: "Dark One's Own Luck",
      level: 6,
      uses: { count: 'mod:cha', recharge: 'long' },
      text: 'When you make an ability check or saving throw, add 1d10 to it, even after seeing the roll but before its effects happen. At most once per roll.',
    },
    {
      id: 'fiendish-resilience',
      name: 'Fiendish Resilience',
      level: 10,
      text: 'Whenever you finish a Short or Long Rest, choose a damage type other than Force. You have Resistance to it until you choose a different one.',
    },
    {
      id: 'hurl-through-hell',
      name: 'Hurl Through Hell',
      level: 14,
      uses: { count: 1, recharge: 'long' },
      text: 'Once per turn when you hit a creature with an attack roll, it makes a CHA save against your spell save DC. On a failure it vanishes through the Lower Planes, taking 8d10 Psychic damage (unless it is a Fiend) and being Incapacitated until the end of your next turn, when it returns. You can expend a Pact Magic slot (no action) to restore a spent use.',
    },
  ],
};
