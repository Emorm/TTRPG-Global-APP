/**
 * Origin, Fighting Style and Epic Boon feats beyond the SRD 5.2.1: the Player's Handbook 2024,
 * Heroes of Faerûn, Arcana Unleashed, World of Warcraft, Lorwyn, Ravenloft, Eberron, D&D Beyond Drops
 * and Unearthed Arcana. Summarised in our own words.
 */
import type { Ability, DamageType } from '../../rules/types';
import type { ChoiceDef, FeatDef } from '../types';

const ALL: Ability[] = ['str', 'dex', 'con', 'int', 'wis', 'cha'];
const MENTAL: Ability[] = ['int', 'wis', 'cha'];

/** "Increase one of these scores by 1, to a maximum of `max`." */
const plusOne = (from: Ability[] = ALL, max = 20): ChoiceDef => ({ id: 'ability', kind: 'ability', count: 1, amount: 1, from, max, label: 'Ability increase', tr: { label: 'Yetenek artışı' } });

/** The feat's spells use one of these as their spellcasting ability (the player's pick). */
const SPELL_ABILITY: ChoiceDef = {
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
};

const ARTISAN_TOOLS = [
  "Carpenter's Tools",
  "Leatherworker's Tools",
  "Mason's Tools",
  "Potter's Tools",
  "Smith's Tools",
  "Tinker's Tools",
  "Weaver's Tools",
  "Woodcarver's Tools",
];

const INSTRUMENTS = ['Bagpipes', 'Drum', 'Dulcimer', 'Flute', 'Horn', 'Lute', 'Lyre', 'Pan Flute', 'Shawm', 'Viol'];

const ENERGY: DamageType[] = ['acid', 'cold', 'fire', 'lightning', 'necrotic', 'poison', 'psychic', 'radiant', 'thunder'];

const WOW_HUMAN = { species: ['human', 'human-wow'], other: 'World of Warcraft campaign' };

const style = (id: string, name: string, source: string, text: string, extra: Partial<FeatDef> = {}): FeatDef => ({
  id,
  name,
  source,
  category: 'fightingStyle',
  prerequisite: { feature: 'fighting-style' },
  text,
  ...extra,
});

const boon = (id: string, name: string, source: string, text: string, from: Ability[] = ALL, extra: Partial<FeatDef> = {}): FeatDef => ({
  id,
  name,
  source,
  category: 'epicBoon',
  prerequisite: { level: 19 },
  text: `Increase ${from.length === 6 ? 'one ability score' : from.length === 1 ? 'your ' + from[0].toUpperCase() : from.map((a) => a.toUpperCase()).join(', ').replace(/, (\w+)$/, ' or $1')} by 1, to a maximum of 30. ${text}`,
  ...extra,
  choices: [plusOne(from, 30), ...(extra.choices ?? [])],
});

export const FEATS_1: FeatDef[] = [
  // ---- Origin feats ----
  {
    id: 'arathi-heritage',
    name: 'Arathi Heritage',
    source: 'wow',
    category: 'origin',
    prerequisite: WOW_HUMAN,
    text: 'You have Advantage on saves to avoid or end the Charmed condition. When you fail a save to avoid or end the Unconscious condition, you can succeed instead; after that, you must finish 1d4 Long Rests before you can do it again.',
  },
  {
    id: 'arcane-artist',
    name: 'Arcane Artist',
    source: 'arcanaUnleashed',
    category: 'origin',
    text: 'You learn Minor Illusion (INT, WIS or CHA is its ability). Once per Long Rest, when you cast an Illusion spell, one ally within 30 feet who can see you gains Heroic Inspiration.',
    uses: { count: 1, recharge: 'long' },
    grants: { spells: [{ id: 'minor-illusion' }] },
    choices: [SPELL_ABILITY],
  },
  {
    id: 'arcane-eloquence',
    name: 'Arcane Eloquence',
    source: 'arcanaUnleashed',
    category: 'origin',
    text: 'You learn Vicious Mockery (INT, WIS or CHA is its ability). Add 1d4 to your Charisma (Deception, Intimidation and Persuasion) checks.',
    grants: { spells: [{ id: 'vicious-mockery' }] },
    choices: [SPELL_ABILITY],
  },
  {
    id: 'arcane-infiltrator',
    name: 'Arcane Infiltrator',
    source: 'arcanaUnleashed',
    category: 'origin',
    text: 'You learn Friends (INT, WIS or CHA is its ability). You can take the Dodge action as a Bonus Action a number of times equal to your Proficiency Bonus per Long Rest.',
    activation: 'bonus',
    uses: { count: 'pb', recharge: 'long' },
    grants: { spells: [{ id: 'friends' }] },
    choices: [SPELL_ABILITY],
  },
  {
    id: 'arcane-omens',
    name: 'Arcane Omens',
    source: 'arcanaUnleashed',
    category: 'origin',
    text: 'You learn Guidance (INT, WIS or CHA is its ability). When you or a creature you can see within 30 feet fails a saving throw, you can take a Reaction to add 1d4 to the roll, possibly turning it into a success. Uses equal your Proficiency Bonus per Long Rest.',
    activation: 'reaction',
    uses: { count: 'pb', recharge: 'long' },
    grants: { spells: [{ id: 'guidance' }] },
    choices: [SPELL_ABILITY],
  },
  {
    id: 'arcane-overload',
    name: 'Arcane Overload',
    source: 'arcanaUnleashed',
    category: 'origin',
    text: 'You learn Fire Bolt (INT, WIS or CHA is its ability). Once per Long Rest, when an Evocation spell of yours deals damage, add your Proficiency Bonus to one of its damage rolls.',
    uses: { count: 1, recharge: 'long' },
    grants: { spells: [{ id: 'fire-bolt' }] },
    choices: [SPELL_ABILITY],
  },
  {
    id: 'arcane-safeguard',
    name: 'Arcane Safeguard',
    source: 'arcanaUnleashed',
    category: 'origin',
    text: 'You learn Resistance (INT, WIS or CHA is its ability) and can cast it as a Bonus Action a number of times equal to your Proficiency Bonus per Long Rest. When you Help an ally with an ability check, they gain Temporary Hit Points equal to your Proficiency Bonus.',
    activation: 'bonus',
    uses: { count: 'pb', recharge: 'long' },
    grants: { spells: [{ id: 'resistance' }] },
    choices: [SPELL_ABILITY],
  },
  {
    id: 'arcane-undertaker',
    name: 'Arcane Undertaker',
    source: 'arcanaUnleashed',
    category: 'origin',
    text: 'You learn one Necromancy cantrip from the Cleric or Wizard list (INT, WIS or CHA is its ability). Add 1d4 to your Intelligence (History) and Wisdom (Medicine) checks. Once per Long Rest, when you Help stabilise a creature at 0 Hit Points, you gain Heroic Inspiration.',
    uses: { count: 1, recharge: 'long' },
    choices: [
      { id: 'cantrip', kind: 'cantrip', count: 1, spellList: 'cleric', extraLists: ['wizard'], label: 'Necromancy cantrip (Cleric or Wizard)' },
      SPELL_ABILITY,
    ],
  },
  {
    id: 'child-of-the-sea',
    name: 'Child of the Sea',
    source: 'wow',
    category: 'origin',
    prerequisite: WOW_HUMAN,
    text: 'You can hold your breath for 2 + your Constitution modifier minutes (minimum 1), and you have a Swim Speed equal to your Speed.',
    grants: { senses: ['Swim Speed = Speed'] },
  },
  {
    id: 'child-of-the-sun',
    name: 'Child of the Sun',
    source: 'lorwyn',
    category: 'origin',
    text: 'You and allies within 10 feet of you have Advantage on saves to avoid or end the Blinded condition. You always have Faerie Fire prepared (INT, WIS or CHA is its ability) and can cast it once per Long Rest without a slot, or with slots; cast without a slot, damage can’t break your Concentration on it.',
    uses: { count: 1, recharge: 'long' },
    grants: { spells: [{ id: 'faerie-fire' }] },
    choices: [SPELL_ABILITY],
  },
  {
    id: 'crafter',
    name: 'Crafter',
    source: 'phb2024',
    category: 'origin',
    text: 'You gain proficiency with three Artisan’s Tools, and nonmagical items cost you 20% less. When you finish a Long Rest you can craft one simple item tied to a tool you know (e.g. a ladder, rope, net or caltrops); it falls apart at the end of your next Long Rest.',
    choices: [{ id: 'tools', kind: 'tool', count: 3, from: ARTISAN_TOOLS, label: "Artisan's Tools" }],
  },
  {
    id: 'cult-of-the-dragon-initiate',
    name: 'Cult of the Dragon Initiate',
    source: 'faerun',
    category: 'origin',
    text: 'You know Draconic (or another language if you already do). As a Magic action, one creature you can see within 30 feet makes a WIS save (DC 8 + WIS mod + PB) or is Frightened until the end of your next turn; on a success or when it ends, it is immune for 24 hours. Once per Short or Long Rest, frightening a creature gives you Heroic Inspiration if you lack it.',
    activation: 'action',
    uses: { count: 1, recharge: 'short' },
    grants: { languages: ['Draconic'] },
  },
  {
    id: 'emerald-enclave-fledgling',
    name: 'Emerald Enclave Fledgling',
    source: 'faerun',
    category: 'origin',
    text: 'You always have Speak with Animals prepared and can cast it with slots (INT, WIS or CHA is its ability); cast as a Ritual it lasts 8 hours. When you take the Help action, you can swap places with a willing, non-Incapacitated ally within 5 feet without provoking Opportunity Attacks.',
    grants: { spells: [{ id: 'speak-with-animals' }] },
    choices: [SPELL_ABILITY],
  },
  {
    id: 'familiar-friend',
    name: 'Familiar Friend',
    source: 'arcanaUnleashed',
    category: 'origin',
    text: 'You always have Find Familiar prepared (INT, WIS or CHA is its ability) and can cast it once per Long Rest with no slot or Material components, or with slots. Your familiar gains extra HP equal to twice your level. While it is within 5 feet, you have Advantage on checks with skills you are proficient in, a number of times equal to your PB per Long Rest.',
    uses: { count: 'pb', recharge: 'long' },
    grants: { spells: [{ id: 'find-familiar' }] },
    choices: [SPELL_ABILITY],
  },
  {
    id: 'harper-agent',
    name: 'Harper Agent',
    source: 'faerun',
    category: 'origin',
    text: 'You know Thieves’ Cant and gain proficiency with one Musical Instrument. When you Help an ally’s attack, the target can be up to 30 feet from you instead of 5, as long as it can see or hear you.',
    grants: { languages: ["Thieves' Cant"] },
    choices: [{ id: 'instrument', kind: 'tool', count: 1, from: INSTRUMENTS, label: 'Musical Instrument' }],
  },
  {
    id: 'healer',
    name: 'Healer',
    source: 'phb2024',
    category: 'origin',
    text: 'As a Utilize action, spend a use of a Healer’s Kit to let a creature within 5 feet spend one Hit Point Die; it regains the roll plus your Proficiency Bonus. Whenever you roll a 1 on a healing die for a spell or this feat, reroll it and use the new roll.',
    activation: 'action',
  },
  {
    id: 'lords-alliance-agent',
    name: 'Lords’ Alliance Agent',
    source: 'faerun',
    category: 'origin',
    text: 'Once per turn when you score a Critical Hit, an ally within 30 feet who can see or hear you gains Heroic Inspiration if they lack it. When an enemy you can see damages an ally within 5 feet of you, you have Advantage on your next attack against it before the end of your next turn.',
  },
  {
    id: 'lucky',
    name: 'Lucky',
    source: 'phb2024',
    category: 'origin',
    text: 'You have Luck Points equal to your Proficiency Bonus, regained on a Long Rest. Spend one to give yourself Advantage on a D20 Test, or to give Disadvantage to an attack roll made against you.',
    uses: { count: 'pb', recharge: 'long' },
  },
  {
    id: 'musician',
    name: 'Musician',
    source: 'phb2024',
    category: 'origin',
    text: 'You gain proficiency with three Musical Instruments. When you finish a Short or Long Rest, you can play a song and give Heroic Inspiration to allies who hear it, up to your Proficiency Bonus in number.',
    choices: [{ id: 'instruments', kind: 'tool', count: 3, from: INSTRUMENTS, label: 'Musical Instruments' }],
  },
  {
    id: 'portal-jumper',
    name: 'Portal Jumper',
    source: 'arcanaUnleashed',
    category: 'origin',
    text: 'You have Resistance to Necrotic, Psychic or Radiant damage (your choice). Once per turn, you can spend 15 feet of movement to teleport to an unoccupied space you can see within 15 feet, a number of times equal to your PB per Long Rest.',
    uses: { count: 'pb', recharge: 'long' },
    choices: [{ id: 'resistance', kind: 'damageType', count: 1, from: ['necrotic', 'psychic', 'radiant'], label: 'Resistance' }],
  },
  {
    id: 'purple-dragon-rook',
    name: 'Purple Dragon Rook',
    source: 'faerun',
    category: 'origin',
    text: 'You gain proficiency in Insight, Performance or Persuasion. Once per Long Rest when you roll Initiative and aren’t Incapacitated, up to your PB creatures you can see within 30 feet gain Heroic Inspiration.',
    uses: { count: 1, recharge: 'long' },
    choices: [{ id: 'skill', kind: 'skill', count: 1, from: ['insight', 'performance', 'persuasion'] }],
  },
  {
    id: 'shadowmoor-hexer',
    name: 'Shadowmoor Hexer',
    source: 'lorwyn',
    category: 'origin',
    text: 'You always have Hex prepared (INT, WIS or CHA is its ability) and can cast it once per Long Rest without a slot, or with slots. Once per turn, when a creature under your Hex hits you with an attack, it takes Psychic damage equal to your Proficiency Bonus.',
    uses: { count: 1, recharge: 'long' },
    grants: { spells: [{ id: 'hex' }] },
    choices: [SPELL_ABILITY],
  },
  {
    id: 'sharp-eye',
    name: 'Sharp Eye',
    source: 'ravenloft',
    category: 'origin',
    text: 'When you take the Search or Study action, you can give yourself Advantage on the check. Uses equal your Proficiency Bonus per Long Rest, and a use is only spent if the check succeeds.',
    uses: { count: 'pb', recharge: 'long' },
  },
  {
    id: 'spellfire-spark',
    name: 'Spellfire Spark',
    source: 'faerun',
    category: 'origin',
    text: 'Once per turn while not Incapacitated, damage you take from a spell or magical effect is reduced by 1d4. You learn Sacred Flame (INT, WIS or CHA is its ability) and can cast it as a Bonus Action a number of times equal to your PB per Long Rest.',
    activation: 'bonus',
    uses: { count: 'pb', recharge: 'long' },
    grants: { spells: [{ id: 'sacred-flame' }] },
    choices: [SPELL_ABILITY],
  },
  {
    id: 'survivor',
    name: 'Survivor',
    source: 'ravenloft',
    category: 'origin',
    text: 'When your Initiative d20 shows 9 or lower, you can reroll it and must use the new roll. Once per Long Rest, when you fail a save to avoid or end Charmed or Frightened, you can take a Reaction to add your Proficiency Bonus to it.',
    activation: 'reaction',
    uses: { count: 1, recharge: 'long' },
  },
  {
    id: 'tavern-brawler',
    name: 'Tavern Brawler',
    source: 'phb2024',
    category: 'origin',
    text: 'Your Unarmed Strike deals 1d4 + STR modifier Bludgeoning damage, and you reroll 1s on its damage dice. You are proficient with improvised weapons. Once per turn, when you hit with an Unarmed Strike as part of the Attack action, you can also push the target 5 feet.',
    grants: { unarmed: { die: '1d4' }, otherWeapons: ['Improvised weapons'] },
  },
  {
    id: 'tireless-reveler',
    name: 'Tireless Reveler',
    source: 'dndbDrops',
    category: 'origin',
    text: 'When an ally you can see within 60 feet spends Heroic Inspiration, you gain Heroic Inspiration if you lack it. Uses equal your Proficiency Bonus per Short or Long Rest.',
    uses: { count: 'pb', recharge: 'short' },
  },
  {
    id: 'tough',
    name: 'Tough',
    source: 'phb2024',
    category: 'origin',
    text: 'Your Hit Point maximum increases by 2 for every character level you have, now and later.',
    grants: { hpPerLevel: 2 },
  },
  {
    id: 'transmuted-anatomy',
    name: 'Transmuted Anatomy',
    source: 'arcanaUnleashed',
    category: 'origin',
    text: 'Your Speed increases by 5 feet, and you have Advantage on saves against being shape-changed against your will. When you fail a CON save, you can take a Reaction to add 1d4 to it, a number of times equal to your PB per Long Rest.',
    activation: 'reaction',
    uses: { count: 'pb', recharge: 'long' },
    grants: { speed: 5 },
  },
  {
    id: 'tyro-of-the-gauntlet',
    name: 'Tyro of the Gauntlet',
    source: 'faerun',
    category: 'origin',
    text: 'When a non-Incapacitated ally within 5 feet would be pushed or pulled, you can take a Reaction to stop it. When you take the Ready action, the next attack against you before the start of your next turn has Disadvantage.',
    activation: 'reaction',
  },
  {
    id: 'vampire-hunter',
    name: 'Vampire Hunter',
    source: 'dndbDrops',
    category: 'origin',
    text: 'You have Advantage on checks to escape nonmagical restraints or the Grappled condition. Once per Short or Long Rest, when you take Necrotic damage, you can take a Reaction to roll a number of d6s equal to your PB and reduce the damage by the total.',
    activation: 'reaction',
    uses: { count: 1, recharge: 'short' },
  },
  {
    id: 'vampires-plaything',
    name: 'Vampire’s Plaything',
    source: 'dndbDrops',
    category: 'origin',
    text: 'On a Long Rest you can fill an empty vial with a Potion of Healing or Antitoxin that vanishes at your next Long Rest. You can Dash or Disengage as a Bonus Action a number of times equal to your PB per Long Rest. Your former vampire master can speak to you telepathically on the same plane, and you can share your senses with it.',
    activation: 'bonus',
    uses: { count: 'pb', recharge: 'long' },
  },
  {
    id: 'will-to-survive',
    name: 'Will to Survive',
    source: 'wow',
    category: 'origin',
    prerequisite: WOW_HUMAN,
    text: 'While you are Incapacitated but not Unconscious, you can ignore the Incapacitated condition on your turn; if you do, you gain 1 Exhaustion level.',
  },
  {
    id: 'zhentarim-ruffian',
    name: 'Zhentarim Ruffian',
    source: 'faerun',
    category: 'origin',
    text: 'Roll damage for your Opportunity Attacks twice and use either total. If you have Heroic Inspiration when you roll Initiative, you can spend it to give yourself and your allies Advantage on that Initiative roll.',
  },
  // UA14 Villainous Options Revisited
  {
    id: 'atoners-grace',
    name: 'Atoner’s Grace',
    source: 'ua',
    category: 'origin',
    text: '(UA: Villainous Options Revisited) A creature’s Hostile attitude doesn’t give you Disadvantage on Charisma (Persuasion) checks to influence it. When you take the Disengage or Influence action, any creatures you choose within 5 feet gain Advantage on their next ability check or save before the start of your next turn.',
  },
  {
    id: 'raised-by-cultists',
    name: 'Raised By Cultists',
    source: 'ua',
    category: 'origin',
    text: '(UA: Villainous Options Revisited) When you become Bloodied, you can take a Reaction to gain Heroic Inspiration. When an ally within 5 feet makes a CON save to keep Concentration, you can take a Reaction to give them Advantage on it.',
    activation: 'reaction',
  },
  {
    id: 'trapper',
    name: 'Trapper',
    source: 'ua',
    category: 'origin',
    text: '(UA: Villainous Options Revisited) You have Advantage on Intelligence (Investigation) checks made with the Study action. At a Fast pace you have no Disadvantage on Perception or Survival checks, and at a Normal pace you have Advantage on them. You can set a Hunting Trap as a Bonus Action, and add your PB to its save DC and escape DC.',
  },
  {
    id: 'underhanded',
    name: 'Underhanded',
    source: 'ua',
    category: 'origin',
    text: '(UA: Villainous Options Revisited) Right after you roll Initiative, you can move up to 10 feet. When a creature one size larger or smaller than you misses you with an Opportunity Attack, you can take a Reaction to knock it Prone if you have a free hand.',
    activation: 'reaction',
  },

  // ---- Fighting Style feats ----
  style('arcane-warrior', 'Arcane Warrior', 'arcanaUnleashed', 'You learn two Wizard cantrips (INT, WIS or CHA is their ability). Whenever you gain a level, you can swap one of them for another Wizard cantrip.', {
    choices: [{ id: 'cantrips', kind: 'cantrip', count: 2, spellList: 'wizard' }, SPELL_ABILITY],
  }),
  style('blind-fighting', 'Blind Fighting', 'phb2024', 'You have Blindsight with a range of 10 feet.', { grants: { senses: ['Blindsight 10 ft'] } }),
  style('dueling', 'Dueling', 'phb2024', 'While you wield a Melee weapon in one hand and no other weapons, you get a +2 bonus to its damage rolls.', { grants: { mods: [{ target: 'damage', value: 2, weapon: 'melee', when: 'oneHanded' }] } }),
  style('interception', 'Interception', 'phb2024', 'When a creature you can see hits a target other than you within 5 feet of you, you can take a Reaction to reduce the damage by 1d10 + your Proficiency Bonus. You must be holding a Shield or a Simple or Martial weapon.', { activation: 'reaction' }),
  style('pack-fighting', 'Pack Fighting', 'dndbDrops', 'Your melee attacks deal +1 damage when a non-Incapacitated ally is within 5 feet of the target, or +2 if that ally also has this feat.'),
  style('prone-fighting', 'Prone Fighting', 'dndbDrops', 'Being Prone doesn’t give you Disadvantage on attack rolls, and doesn’t give attackers Advantage against you.'),
  style('protection', 'Protection', 'phb2024', 'When a creature you can see attacks a target other than you within 5 feet of you, you can take a Reaction to interpose your Shield: that attack and every other attack against the target has Disadvantage until the start of your next turn while you stay within 5 feet of it.', { activation: 'reaction' }),
  style('thrown-weapon-fighting', 'Thrown Weapon Fighting', 'phb2024', 'You get a +2 bonus to damage when you hit with a ranged attack using a weapon with the Thrown property.', { grants: { mods: [{ target: 'damage', value: 2, weapon: 'thrown' }] } }),
  style('unarmed-fighting', 'Unarmed Fighting', 'phb2024', 'Your Unarmed Strike deals 1d6 + STR modifier Bludgeoning damage, or 1d8 if you hold no weapons or Shield. At the start of each of your turns, you can deal 1d4 Bludgeoning damage to one creature you have Grappled.', { grants: { unarmed: { die: '1d6' } } }),

  // ---- Epic Boons ----
  boon('boon-of-blazing-dawn', 'Boon of Blazing Dawn', 'dndbDrops', 'You are immune to Radiant damage, and your weapon attacks can deal Radiant damage instead of their usual type. Once per turn when you hit with Radiant damage, you can shed sunlight (Bright Light 30 ft, Dim Light 30 ft more) until the start of your next turn.', ALL, {
    grants: { immunities: ['radiant'] },
  }),
  boon('boon-of-bloodshed', 'Boon of Bloodshed', 'faerun', 'When an enemy you can see drops to 0 HP, you have Advantage on your next attack before the end of your next turn. Once per turn while Bloodied, an attack of yours can deal extra damage of its type equal to your Proficiency Bonus.'),
  boon('boon-of-bountiful-health', 'Boon of Bountiful Health', 'faerun', 'Whenever you gain Temporary Hit Points, you gain 5 more. When you spend Hit Point Dice to heal, each die counts as its maximum.'),
  boon('boon-of-communication', 'Boon of Communication', 'faerun', 'Hostile creatures don’t give you Disadvantage on checks to influence them. You understand the literal meaning of any spoken, signed or written language, and you have telepathy out to 120 feet.', MENTAL, {
    grants: { senses: ['Telepathy 120 ft'] },
  }),
  boon('boon-of-desperate-resilience', 'Boon of Desperate Resilience', 'faerun', 'While Bloodied, you have Resistance to all damage except Force.', ['str', 'con']),
  boon('boon-of-energy-resistance', 'Boon of Energy Resistance', 'phb2024', 'Pick two of Acid, Cold, Fire, Lightning, Necrotic, Poison, Psychic, Radiant and Thunder: you have Resistance to them (you can change them on a Long Rest). When you take damage of a chosen type, you can take a Reaction to force a creature you can see within 60 feet (not behind Total Cover) to make a DEX save (DC 8 + CON mod + PB) or take 2d12 + your CON modifier damage of that type.', ALL, {
    activation: 'reaction',
    choices: [{ id: 'resistances', kind: 'damageType', count: 2, from: ENERGY, label: 'Resistances' }],
  }),
  boon('boon-of-erupting-spellpower', 'Boon of Erupting Spellpower', 'arcanaUnleashed', 'When you cast a damaging spell with a spell slot, you can treat every 1 or 2 on its damage dice as a 3, and creatures it damages are also knocked Prone. You regain this when you roll Initiative or finish a Short or Long Rest.', MENTAL, {
    prerequisite: { level: 19, spellcasting: true },
    uses: { count: 1, recharge: 'short' },
  }),
  boon('boon-of-exquisite-radiance', 'Boon of Exquisite Radiance', 'faerun', 'Creatures you reduce to 0 HP can’t be turned into Undead. Once per Long Rest, when you roll Radiant damage, every die can count as its maximum.', ALL, {
    uses: { count: 1, recharge: 'long' },
  }),
  boon('boon-of-fluid-forms', 'Boon of Fluid Forms', 'faerun', 'Once per Long Rest, as a Magic action you can turn into a Beast, Humanoid or Monstrosity of CR 10 or lower for 1 hour, gaining Temporary HP equal to its HP plus 20. You use its stat block but keep your type, alignment, personality, mental scores, HP, Hit Dice, proficiencies, speech and Spellcasting. It ends when the Temporary HP are gone or you revert as a Magic action.', MENTAL, {
    activation: 'action',
    uses: { count: 1, recharge: 'long' },
  }),
  boon('boon-of-fortitude', 'Boon of Fortitude', 'phb2024', 'Your Hit Point maximum increases by 40. Once per turn when you regain Hit Points, you regain extra equal to your Constitution modifier.', ALL, { grants: { hp: 40 } }),
  boon('boon-of-fortunes-favor', 'Boon of Fortune’s Favor', 'faerun', 'When you fail a saving throw, you can reroll it and must use the new roll. Once you do, you can’t again until the start of your next turn.'),
  boon('boon-of-looming-shadows', 'Boon of Looming Shadows', 'dndbDrops', 'When you take the Attack action, your reach with Melee weapons increases by 10 feet until the end of the turn. You can take the Dodge action as a Bonus Action.', ALL, {
    activation: 'bonus',
  }),
  boon('boon-of-magic-school-mastery', 'Boon of Magic School Mastery', 'arcanaUnleashed', 'Pick a school of magic. You always have a level 1 spell of that school from your class list prepared and can cast it without a slot or components. You also always have a spell of level 7 or lower from that school prepared and can cast it once per Long Rest without a slot. Both can also be cast with slots. You can take this feat again for another school.', MENTAL, {
    prerequisite: { level: 19, spellcasting: true },
    repeatable: true,
    uses: { count: 1, recharge: 'long' },
    choices: [
      {
        id: 'school',
        kind: 'option',
        count: 1,
        label: 'School of magic',
        options: [
          { id: 'abjuration', name: 'Abjuration', text: 'Abjuration spells.' },
          { id: 'conjuration', name: 'Conjuration', text: 'Conjuration spells.' },
          { id: 'divination', name: 'Divination', text: 'Divination spells.' },
          { id: 'enchantment', name: 'Enchantment', text: 'Enchantment spells.' },
          { id: 'evocation', name: 'Evocation', text: 'Evocation spells.' },
          { id: 'illusion', name: 'Illusion', text: 'Illusion spells.' },
          { id: 'necromancy', name: 'Necromancy', text: 'Necromancy spells.' },
          { id: 'transmutation', name: 'Transmutation', text: 'Transmutation spells.' },
        ],
      },
    ],
  }),
  boon('boon-of-misty-escape', 'Boon of Misty Escape', 'dndbDrops', 'Once per Long Rest, when you drop to 0 HP without dying, you can drop to 1 HP instead and cast Gaseous Form on yourself with no slot or action. In that form your Fly Speed is 20 feet and you regain 10 HP at the start of each of your turns.', MENTAL, {
    uses: { count: 1, recharge: 'long' },
  }),
  boon('boon-of-poison-mastery', 'Boon of Poison Mastery', 'faerun', 'You are immune to Poison damage and the Poisoned condition. Once per turn, when you deal Poison damage, every die counts as its maximum.', ALL, {
    grants: { immunities: ['poison'], conditionImmunities: ['poisoned'] },
  }),
  boon('boon-of-recovery', 'Boon of Recovery', 'phb2024', 'Once per Long Rest, when you would drop to 0 HP, you drop to 1 HP instead and regain half your HP maximum. You also have a pool of ten d10s: as a Bonus Action, spend any number and regain HP equal to the roll. The pool refills on a Long Rest.', ALL, {
    uses: { count: 1, recharge: 'long' },
  }),
  boon('boon-of-revelry', 'Boon of Revelry', 'faerun', 'You always have Irresistible Dance prepared and can cast it once per Long Rest without a slot, or with slots; it needs no components and damage can’t break your Concentration on it. A creature Charmed by it can’t cast spells with Verbal components.', MENTAL, {
    uses: { count: 1, recharge: 'long' },
    grants: { spells: [{ id: 'irresistible-dance' }] },
  }),
  boon('boon-of-siberys', 'Boon of Siberys', 'eberron', 'Pick a Sorcerer spell of level 8 or lower, or a Siberys dragonmark spell (True Seeing, Teleport, Animal Shapes, Regenerate, Heroes’ Feast, Demiplane, Plane Shift, Symbol, Mind Blank, Project Image, Control Weather or Maze). You always have it prepared (INT, WIS or CHA is its ability) and can cast it once per Short or Long Rest without a slot or components, or with slots.', ALL, {
    prerequisite: { level: 19, other: 'Eberron campaign' },
    uses: { count: 1, recharge: 'short' },
    choices: [
      {
        id: 'spell',
        kind: 'spell',
        count: 1,
        spellList: 'sorcerer',
        maxSpellLevel: 8,
        alwaysPrepared: true,
        extraSpells: ['true-seeing', 'teleport', 'animal-shapes', 'regenerate', 'heroes-feast', 'demiplane', 'plane-shift', 'symbol', 'mind-blank', 'project-image', 'control-weather', 'maze'],
        label: 'Siberys spell',
      },
      SPELL_ABILITY,
    ],
  }),
  boon('boon-of-skill', 'Boon of Skill', 'phb2024', 'You gain proficiency in every skill, and Expertise in one skill of your choice.', ALL, {
    grants: {
      skills: ['acrobatics', 'animalHandling', 'arcana', 'athletics', 'deception', 'history', 'insight', 'intimidation', 'investigation', 'medicine', 'nature', 'perception', 'performance', 'persuasion', 'religion', 'sleightOfHand', 'stealth', 'survival'],
    },
    choices: [{ id: 'expertise', kind: 'expertise', count: 1 }],
  }),
  boon('boon-of-speed', 'Boon of Speed', 'phb2024', 'As a Bonus Action you can Disengage, which also ends the Grappled condition on you. Your Speed increases by 30 feet.', ALL, {
    activation: 'bonus',
    grants: { speed: 30 },
  }),
  boon('boon-of-terror', 'Boon of Terror', 'faerun', 'You are immune to Frightened and gain proficiency and Expertise in Intimidation. Once per Short or Long Rest, when a Frightened creature you can see starts its turn within 60 feet (not behind Total Cover), you can take a Reaction to force a WIS save (DC 8 + CHA mod + PB); on a failure it spends its turn fleeing from you.', ['cha'], {
    activation: 'reaction',
    uses: { count: 1, recharge: 'short' },
    grants: { skills: ['intimidation'], expertise: ['intimidation'], conditionImmunities: ['frightened'] },
  }),
  boon('boon-of-the-bright-sun', 'Boon of the Bright Sun', 'faerun', 'As a Bonus Action you shine sunlight in a 30-foot Emanation that dispels magical Darkness, until you end it, die or are Incapacitated. While it shines, you and allies you can see in it gain 10 Temporary HP at the start of each of your turns.', ['con', 'wis', 'cha'], {
    activation: 'bonus',
  }),
  boon('boon-of-the-furious-storm', 'Boon of the Furious Storm', 'faerun', 'You have Resistance to Lightning and Thunder damage, and Immunity to them while Bloodied. Creatures have Disadvantage on saves against your spells that deal Lightning or Thunder damage.', MENTAL, {
    prerequisite: { level: 19, spellcasting: true },
    grants: { resistances: ['lightning', 'thunder'] },
  }),
  boon('boon-of-the-iron-mind', 'Boon of the Iron Mind', 'arcanaUnleashed', 'You lose Concentration only when you start another Concentration effect, become Petrified or Unconscious, or die.'),
  boon('boon-of-the-soul-drinker', 'Boon of the Soul Drinker', 'faerun', 'You have Resistance to Cold and Necrotic damage. Once per Short or Long Rest, when an enemy within 120 feet drops to 0 HP, you can take a Reaction to regain 50 Hit Points.', ALL, {
    activation: 'reaction',
    uses: { count: 1, recharge: 'short' },
    grants: { resistances: ['cold', 'necrotic'] },
  }),
  // UA14 Villainous Options Revisited
  boon('boon-of-the-bandit-king', 'Boon of the Bandit King', 'ua', '(UA: Villainous Options Revisited) You have Advantage on Sleight of Hand checks to pick pockets. Once per Short or Long Rest, after a successful pickpocket you can have the target hand the item over willingly and be Charmed for 1 minute or until it takes damage. You don’t provoke Opportunity Attacks when you leave a creature’s reach.', ALL, {
    uses: { count: 1, recharge: 'short' },
  }),
  boon('boon-of-the-cleansed-heart', 'Boon of the Cleansed Heart', 'ua', '(UA: Villainous Options Revisited) You can cast Dispel Evil and Good without a slot, but not its Dismissal option. You are immune to Necrotic damage; when you would take Necrotic damage while not Incapacitated, you can deal 2d8 Radiant damage to any creatures you choose in a 10-foot Emanation.', ALL, {
    grants: { immunities: ['necrotic'], spells: [{ id: 'dispel-evil-and-good' }] },
  }),
  boon('boon-of-the-hunters-eye', 'Boon of the Hunter’s Eye', 'ua', '(UA: Villainous Options Revisited) When you damage a creature you mean to knock out and it is left with 20 HP or fewer, it drops to 0 HP instead. When you roll Initiative, you can pick a creature you can see and learn its Immunities, Resistances and Vulnerabilities.'),
  boon('boon-of-unwavering-devotion', 'Boon of Unwavering Devotion', 'ua', '(UA: Villainous Options Revisited) You automatically succeed on saves to avoid or end possession and on saves against visual illusions, which look transparent to you. When a creature you can see succeeds on a WIS save against your effect, you can take a Reaction to make it reroll; you regain this when you roll Initiative or finish a Short or Long Rest.', ALL, {
    activation: 'reaction',
    uses: { count: 1, recharge: 'short' },
  }),
];
