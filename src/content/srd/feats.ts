/** The feats of the SRD 5.2.1, summarised in our own words. */
import type { Ability } from '../../rules/types';
import type { ChoiceDef, FeatDef } from '../types';

const ALL: Ability[] = ['str', 'dex', 'con', 'int', 'wis', 'cha'];

/** "Increase one of these scores by 1, to a maximum of `max`." */
const plusOne = (from: Ability[] = ALL, max = 20): ChoiceDef => ({ id: 'ability', kind: 'ability', count: 1, amount: 1, from, max, label: 'Ability increase', tr: { label: 'Yetenek artışı' } });

function magicInitiate(list: 'cleric' | 'druid' | 'wizard', name: string, tr: string): FeatDef {
  return {
    id: `magic-initiate-${list}`,
    name: `Magic Initiate (${name})`,
    source: 'srd',
    category: 'origin',
    repeatable: true,
    text: `You learn two ${name} cantrips and one level 1 ${name} spell. You always have the spell prepared and can cast it once without a spell slot per Long Rest, or with your spell slots. Intelligence, Wisdom or Charisma is your spellcasting ability for these spells (your choice). Whenever you gain a level you can swap one of these spells for another from the same list. You can take this feat again with a different spell list.`,
    tr: { name: `Büyü Çırağı (${tr})` },
    choices: [
      { id: 'cantrips', kind: 'cantrip', count: 2, spellList: list },
      { id: 'spell', kind: 'spell', count: 1, spellList: list, maxSpellLevel: 1, alwaysPrepared: true },
      {
        id: 'spell-ability',
        kind: 'option',
        count: 1,
        label: 'Spellcasting ability',
        tr: { label: 'Büyü yeteneği' },
        options: [
          { id: 'int', name: 'Intelligence', text: 'Use Intelligence.', tr: { name: 'Zekâ' } },
          { id: 'wis', name: 'Wisdom', text: 'Use Wisdom.', tr: { name: 'Bilgelik' } },
          { id: 'cha', name: 'Charisma', text: 'Use Charisma.', tr: { name: 'Karizma' } },
        ],
      },
    ],
  };
}

const boon = (id: string, name: string, text: string, from: Ability[] = ALL, extra: Partial<FeatDef> = {}): FeatDef => ({
  id,
  name,
  source: 'srd',
  category: 'epicBoon',
  prerequisite: { level: 19 },
  text: `Increase one ability score by 1, to a maximum of 30. ${text}`,
  choices: [plusOne(from, 30)],
  ...extra,
});

export const SRD_FEATS: FeatDef[] = [
  // ---- Origin feats ----
  {
    id: 'alert',
    grants: { mods: [{ target: 'initiative', value: 'pb' }] },
    name: 'Alert',
    source: 'srd',
    category: 'origin',
    text: 'Add your Proficiency Bonus to Initiative rolls. Right after you roll Initiative, you can swap your result with that of a willing ally in the same combat (not while either of you is Incapacitated).',
    tr: { name: 'Tetikte (Alert)' },
  },
  magicInitiate('cleric', 'Cleric', 'Rahip'),
  magicInitiate('druid', 'Druid', 'Druid'),
  magicInitiate('wizard', 'Wizard', 'Büyücü'),
  {
    id: 'savage-attacker',
    name: 'Savage Attacker',
    source: 'srd',
    category: 'origin',
    text: 'Once per turn when you hit with a weapon, you can roll its damage dice twice and use either roll.',
    tr: { name: 'Vahşi Saldırgan (Savage Attacker)' },
  },
  {
    id: 'skilled',
    name: 'Skilled',
    source: 'srd',
    category: 'origin',
    repeatable: true,
    text: 'You gain proficiency in any combination of three skills or tools.',
    tr: { name: 'Becerikli (Skilled)' },
    choices: [
      { id: 'skills', kind: 'skillOrTool', count: 3, label: 'Skills or tools', tr: { label: 'Beceriler veya aletler' } },
    ],
  },
  // ---- General feats ----
  {
    id: 'ability-score-improvement',
    name: 'Ability Score Improvement',
    source: 'srd',
    category: 'general',
    prerequisite: { level: 4 },
    repeatable: true,
    text: 'Increase one ability score by 2, or two ability scores by 1. A score can’t go above 20 this way.',
    tr: { name: 'Yetenek Puanı Artışı (ASI)' },
    choices: [{ id: 'ability', kind: 'ability', count: 2, amount: 1, max: 20, allowRepeat: true, label: '+2 to one score, or +1 to two', tr: { label: 'Bir puana +2 ya da ikisine +1' } }],
  },
  {
    id: 'grappler',
    name: 'Grappler',
    source: 'srd',
    category: 'general',
    prerequisite: { level: 4, anyAbility: { str: 13, dex: 13 } },
    text: 'Increase STR or DEX by 1 (max 20). When you hit with an Unarmed Strike as part of the Attack action, you can both deal damage and use the Grapple option (once per turn). You have Advantage on attack rolls against a creature you are grappling, and moving a creature you grapple costs you no extra movement if it is your size or smaller.',
    tr: { name: 'Güreşçi (Grappler)' },
    choices: [plusOne(['str', 'dex'])],
  },
  // ---- Fighting Style feats ----
  {
    id: 'archery',
    grants: { mods: [{ target: 'attack', value: 2, weapon: 'ranged' }] },
    name: 'Archery',
    source: 'srd',
    category: 'fightingStyle',
    prerequisite: { feature: 'fighting-style' },
    text: 'You gain a +2 bonus to attack rolls you make with Ranged weapons.',
    tr: { name: 'Okçuluk (Archery)' },
  },
  {
    id: 'defense',
    name: 'Defense',
    source: 'srd',
    category: 'fightingStyle',
    prerequisite: { feature: 'fighting-style' },
    text: 'While you wear Light, Medium or Heavy armor, you gain a +1 bonus to Armor Class.',
    tr: { name: 'Savunma (Defense)' },
  },
  {
    id: 'great-weapon-fighting',
    name: 'Great Weapon Fighting',
    source: 'srd',
    category: 'fightingStyle',
    prerequisite: { feature: 'fighting-style' },
    text: 'When you roll damage for a melee attack with a weapon you hold in two hands, treat any 1 or 2 on a damage die as a 3 (the weapon must be Two-Handed or Versatile).',
    tr: { name: 'Büyük Silah Dövüşü (Great Weapon Fighting)' },
  },
  {
    id: 'two-weapon-fighting',
    name: 'Two-Weapon Fighting',
    source: 'srd',
    category: 'fightingStyle',
    prerequisite: { feature: 'fighting-style' },
    text: 'When you make the extra attack from attacking with a Light weapon, add your ability modifier to its damage if you aren’t already.',
    tr: { name: 'İki Silahla Dövüş (Two-Weapon Fighting)' },
  },
  // ---- Epic Boons ----
  boon('boon-of-combat-prowess', 'Boon of Combat Prowess', 'When you miss with an attack roll, you can hit instead. Once you do, you can’t again until the start of your next turn.'),
  boon('boon-of-dimensional-travel', 'Boon of Dimensional Travel', 'Right after you take the Attack action or the Magic action, you can teleport up to 30 feet to an unoccupied space you can see.'),
  boon(
    'boon-of-fate',
    'Boon of Fate',
    'When you or another creature within 60 feet of you succeeds or fails a D20 Test, you can roll 2d4 and add or subtract the total from the d20 roll. Once used, you can’t again until you roll Initiative or finish a Short or Long Rest.',
    ALL,
    { uses: { count: 1, recharge: 'short' }, roll: { dice: '2d4', kind: 'other', label: 'Add to or subtract from the d20' } },
  ),
  boon(
    'boon-of-irresistible-offense',
    'Boon of Irresistible Offense',
    'Your Bludgeoning, Piercing and Slashing damage ignores Resistance. When you roll a 20 on an attack roll, deal extra damage of the attack’s type equal to the score you increased with this feat.',
    ['str', 'dex'],
  ),
  boon(
    'boon-of-spell-recall',
    'Boon of Spell Recall',
    'You can cast one of your prepared spells of level 1–4 without a spell slot. Once you do, you can’t again until you finish a Long Rest.',
    ['int', 'wis', 'cha'],
    { prerequisite: { level: 19, spellcasting: true }, uses: { count: 1, recharge: 'long' } },
  ),
  boon(
    'boon-of-the-night-spirit',
    'Boon of the Night Spirit',
    'While in Dim Light or Darkness you can give yourself the Invisible condition as a Bonus Action; it ends right after you take an action, Bonus Action or Reaction. While in Dim Light or Darkness you have Resistance to all damage except Psychic and Radiant.',
    ALL,
    { activation: 'bonus' },
  ),
  boon('boon-of-truesight', 'Boon of Truesight', 'You have Truesight with a range of 60 feet.', ALL, { grants: { senses: ['Truesight 60 ft'] } }),
];

/** Mechanic tags shown on each feat and used by filters (lower case; see Tagged in ../types). */
const TAGS: Record<string, string[]> = {
  'alert': ['buff'],
  'magic-initiate-cleric': ['utility'],
  'magic-initiate-druid': ['utility'],
  'magic-initiate-wizard': ['utility'],
  'savage-attacker': ['damage'],
  'skilled': ['utility'],
  'grappler': ['control'],
  'archery': ['buff'],
  'defense': ['defense'],
  'great-weapon-fighting': ['damage'],
  'two-weapon-fighting': ['damage'],
  'boon-of-combat-prowess': ['buff'],
  'boon-of-dimensional-travel': ['movement'],
  'boon-of-fate': ['buff', 'debuff'],
  'boon-of-irresistible-offense': ['damage'],
  'boon-of-spell-recall': ['utility'],
  'boon-of-the-night-spirit': ['defense'],
  'boon-of-truesight': ['detection'],
};

for (const feat of SRD_FEATS) {
  if (TAGS[feat.id]) feat.tags = TAGS[feat.id];
}
