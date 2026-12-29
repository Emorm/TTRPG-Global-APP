/**
 * Special feat categories, in our own words: Eberron Dragonmarks (and their Greater marks), Planar Pacts,
 * Ravenloft Dark Gifts, and the Unearthed Arcana Wild Talents, Paths of Villainy and Path of Ceremorphosis.
 */
import type { Ability } from '../../rules/types';
import type { ChoiceDef, FeatDef } from '../types';

const ALL: Ability[] = ['str', 'dex', 'con', 'int', 'wis', 'cha'];
const MENTAL: Ability[] = ['int', 'wis', 'cha'];

/** "Increase one of these scores by 1, to a maximum of 20." */
const plusOne = (from: Ability[] = ALL): ChoiceDef => ({ id: 'ability', kind: 'ability', count: 1, amount: 1, from, max: 20, label: 'Ability increase', tr: { label: 'Yetenek artışı' } });

/** Intelligence, Wisdom or Charisma as the spellcasting ability of the feat's spells. */
const castAbility: ChoiceDef = {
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

const sp = (...ids: string[]) => ids.map((id) => ({ id }));
const spCha = (...ids: string[]) => ids.map((id) => ({ id, ability: 'cha' as Ability }));
const spInt = (...ids: string[]) => ids.map((id) => ({ id, ability: 'int' as Ability }));

// ---- Dragonmarks (Eberron: Forge of the Artificer) ----

const ONCE = 'once per Long Rest without a spell slot, or with your spell slots';

function mark(id: string, name: string, text: string, extra: Partial<FeatDef> = {}): FeatDef {
  return {
    id,
    name,
    source: 'eberron',
    category: 'dragonmark',
    prerequisite: { other: 'Eberron campaign; no other dragonmark' },
    text,
    choices: [castAbility],
    ...extra,
  };
}

function greaterMark(id: string, name: string, base: string, text: string, extra: Partial<FeatDef> = {}): FeatDef {
  return {
    id,
    name,
    source: 'eberron',
    category: 'general',
    prerequisite: { level: 4, feats: [base] },
    text,
    choices: [plusOne()],
    ...extra,
  };
}

const MARK_SPELLS = 'Spells of the Mark: if you have Spellcasting or Pact Magic, these join your spell list:';

const BASE_MARKS = [
  'aberrant-dragonmark',
  'mark-of-detection',
  'mark-of-finding',
  'mark-of-handling',
  'mark-of-healing',
  'mark-of-hospitality',
  'mark-of-making',
  'mark-of-passage',
  'mark-of-scribing',
  'mark-of-sentinel',
  'mark-of-shadow',
  'mark-of-storm',
  'mark-of-warding',
];

const DRAGONMARKS: FeatDef[] = [
  {
    id: 'aberrant-dragonmark',
    name: 'Aberrant Dragonmark',
    source: 'eberron',
    category: 'dragonmark',
    prerequisite: { other: 'Eberron campaign; no other dragonmark' },
    activation: 'reaction',
    uses: { count: 1, recharge: 'long' },
    text: 'Aberrant Fortitude: once per Long Rest, when you fail a Constitution save, use your Reaction to add 1d4 to it. Aberrant Magic: you learn a Sorcerer cantrip and a level 1 Sorcerer spell (always prepared; Constitution is the casting ability); cast the spell once per Short or Long Rest without a slot, or with slots. Aberrant Surge: when you cast that spell you may spend and roll a Hit Point Die: on an even roll gain that many Temporary HP; on an odd roll another creature within 30 ft (or you, if none) takes that much Force damage.',
    choices: [
      { id: 'cantrip', kind: 'cantrip', count: 1, spellList: 'sorcerer' },
      { id: 'spell', kind: 'spell', count: 1, spellList: 'sorcerer', maxSpellLevel: 1, alwaysPrepared: true },
    ],
  },
  mark(
    'mark-of-detection',
    'Mark of Detection',
    `Deductive Intuition: add 1d4 to Intelligence (Investigation) and Wisdom (Insight) checks. Magical Detection: Detect Magic and Detect Poison and Disease are always prepared; cast each ${ONCE}. From character level 3, See Invisibility works the same way. ${MARK_SPELLS} Detect Evil and Good, Identify (1); Detect Thoughts, Find Traps (2); Clairvoyance, Nondetection (3); Arcane Eye, Divination (4); Legend Lore (5).`,
    { grants: { atLevel: [{ level: 3, grants: { spells: sp('see-invisibility') } }], spells: sp('detect-magic', 'detect-poison-and-disease'), listSpells: ['detect-evil-and-good', 'identify', 'detect-thoughts', 'find-traps', 'clairvoyance', 'nondetection', 'arcane-eye', 'divination', 'legend-lore'] } },
  ),
  mark(
    'mark-of-finding',
    'Mark of Finding',
    `Hunter's Intuition: add 1d4 to Wisdom (Perception) and Wisdom (Survival) checks. Finder's Magic: Hunter's Mark is always prepared; cast it ${ONCE}. From character level 3, Locate Object works the same way. ${MARK_SPELLS} Faerie Fire, Longstrider (1); Locate Animals or Plants, Mind Spike (2); Clairvoyance, Speak with Plants (3); Divination, Locate Creature (4); Commune with Nature (5).`,
    { grants: { atLevel: [{ level: 3, grants: { spells: sp('locate-object') } }], spells: sp('hunters-mark'), listSpells: ['faerie-fire', 'longstrider', 'locate-animals-or-plants', 'mind-spike', 'clairvoyance', 'speak-with-plants', 'divination', 'locate-creature', 'commune-with-nature'] } },
  ),
  mark(
    'mark-of-handling',
    'Mark of Handling',
    `Wild Intuition: add 1d4 to Intelligence (Nature) and Wisdom (Animal Handling) checks. Primal Connection: Animal Friendship and Speak with Animals are always prepared; cast each ${ONCE}. Monstrous Connections: from character level 3, both spells can also target a Monstrosity with Intelligence 3 or lower. ${MARK_SPELLS} Command, Find Familiar (1); Beast Sense, Calm Emotions (2); Beacon of Hope, Conjure Animals (3); Aura of Life, Dominate Beast (4); Awaken (5).`,
    { grants: { spells: sp('animal-friendship', 'speak-with-animals'), listSpells: ['command', 'find-familiar', 'beast-sense', 'calm-emotions', 'beacon-of-hope', 'conjure-animals', 'aura-of-life', 'dominate-beast', 'awaken'] } },
  ),
  mark(
    'mark-of-healing',
    'Mark of Healing',
    `Medical Intuition: add 1d4 to Wisdom (Medicine) checks and Herbalism Kit checks. Healing Touch: Cure Wounds is always prepared; cast it ${ONCE}. From character level 3, Lesser Restoration works the same way. ${MARK_SPELLS} False Life, Healing Word (1); Arcane Vigor, Prayer of Healing (2); Aura of Vitality, Mass Healing Word (3); Aura of Life, Aura of Purity (4); Greater Restoration (5).`,
    { grants: { atLevel: [{ level: 3, grants: { spells: sp('lesser-restoration') } }], spells: sp('cure-wounds'), listSpells: ['false-life', 'healing-word', 'arcane-vigor', 'prayer-of-healing', 'aura-of-vitality', 'mass-healing-word', 'aura-of-life', 'aura-of-purity', 'greater-restoration'] } },
  ),
  mark(
    'mark-of-hospitality',
    'Mark of Hospitality',
    `Ever Hospitable: add 1d4 to Charisma (Persuasion) checks and checks with Brewer's Supplies or Cook's Utensils. Innkeeper's Magic: Purify Food and Drink and Unseen Servant are always prepared; cast each ${ONCE}. From character level 3, Calm Emotions works the same way. ${MARK_SPELLS} Goodberry, Sleep (1); Aid, Enhance Ability (2); Create Food and Water, Tiny Hut (3); Aura of Purity, Private Sanctum (4); Hallow (5).`,
    { grants: { atLevel: [{ level: 3, grants: { spells: sp('calm-emotions') } }], spells: sp('purify-food-and-drink', 'unseen-servant'), listSpells: ['goodberry', 'sleep', 'aid', 'enhance-ability', 'create-food-and-water', 'tiny-hut', 'aura-of-purity', 'private-sanctum', 'hallow'] } },
  ),
  mark(
    'mark-of-making',
    'Mark of Making',
    `Artisan's Intuition: add 1d4 to Intelligence (Arcana) checks and checks with Artisan's Tools. Spellsmith: you know Mending, and Magic Weapon is always prepared; cast it ${ONCE}. ${MARK_SPELLS} Identify, Floating Disk (1); Continual Flame, Spiritual Weapon (2); Conjure Barrage, Elemental Weapon (3); Fabricate, Stone Shape (4); Creation (5).`,
    { grants: { spells: sp('mending', 'magic-weapon'), listSpells: ['identify', 'floating-disk', 'continual-flame', 'spiritual-weapon', 'conjure-barrage', 'elemental-weapon', 'fabricate', 'stone-shape', 'creation'] } },
  ),
  mark(
    'mark-of-passage',
    'Mark of Passage',
    `Courier's Speed: your Speed rises by 5 feet. Intuitive Motion: add 1d4 to Strength (Athletics) and Dexterity (Acrobatics) checks. Magical Passage: Misty Step is always prepared; cast it ${ONCE}. ${MARK_SPELLS} Expeditious Retreat, Jump (1); Find Steed, Pass without Trace (2); Blink, Phantom Steed (3); Dimension Door, Freedom of Movement (4); Teleportation Circle (5).`,
    { grants: { speed: 5, spells: sp('misty-step'), listSpells: ['expeditious-retreat', 'jump', 'find-steed', 'pass-without-trace', 'blink', 'phantom-steed', 'dimension-door', 'freedom-of-movement', 'teleportation-circle'] } },
  ),
  mark(
    'mark-of-scribing',
    'Mark of Scribing',
    `Gifted Scribe: add 1d4 to Intelligence (History) checks and Calligrapher's Supplies checks. Scribe's Insight: you know Message, and Comprehend Languages is always prepared; cast it ${ONCE}. From character level 3, Magic Mouth works the same way. ${MARK_SPELLS} Command, Illusory Script (1); Animal Messenger, Silence (2); Sending, Tongues (3); Arcane Eye, Confusion (4); Dream (5).`,
    { grants: { atLevel: [{ level: 3, grants: { spells: sp('magic-mouth') } }], spells: sp('message', 'comprehend-languages'), listSpells: ['command', 'illusory-script', 'animal-messenger', 'silence', 'sending', 'tongues', 'arcane-eye', 'confusion', 'dream'] } },
  ),
  mark(
    'mark-of-sentinel',
    'Mark of Sentinel',
    `Sentinel's Intuition: add 1d4 to Wisdom (Insight) and Wisdom (Perception) checks. Guardian's Shield: Shield is always prepared; cast it ${ONCE}. Vigilant Guardian: when an attack hits a creature you can see within 5 ft, use your Reaction to swap places with it and take the hit instead (Proficiency Bonus uses per Long Rest). ${MARK_SPELLS} Compelled Duel, Shield of Faith (1); Warding Bond, Zone of Truth (2); Counterspell, Protection from Energy (3); Death Ward, Guardian of Faith (4); Arcane Hand (5).`,
    { activation: 'reaction', uses: { count: 'pb', recharge: 'long' }, grants: { spells: sp('shield'), listSpells: ['compelled-duel', 'shield-of-faith', 'warding-bond', 'zone-of-truth', 'counterspell', 'protection-from-energy', 'death-ward', 'guardian-of-faith', 'arcane-hand'] } },
  ),
  mark(
    'mark-of-shadow',
    'Mark of Shadow',
    `Cunning Intuition: add 1d4 to Dexterity (Stealth) and Charisma (Performance) checks. Shape Shadows: you know Minor Illusion, and Invisibility is always prepared; cast it ${ONCE}. ${MARK_SPELLS} Disguise Self, Silent Image (1); Darkness, Pass without Trace (2); Clairvoyance, Major Image (3); Greater Invisibility, Hallucinatory Terrain (4); Mislead (5).`,
    { grants: { spells: sp('minor-illusion', 'invisibility'), listSpells: ['disguise-self', 'silent-image', 'darkness', 'pass-without-trace', 'clairvoyance', 'major-image', 'greater-invisibility', 'hallucinatory-terrain', 'mislead'] } },
  ),
  mark(
    'mark-of-storm',
    'Mark of Storm',
    `Windwright's Intuition: add 1d4 to Dexterity (Acrobatics) checks and Navigator's Tools checks. Storm's Boon: Resistance to Lightning damage. Storm Magic: you know Thunderclap; from character level 3, Gust of Wind is always prepared and you can cast it ${ONCE}. ${MARK_SPELLS} Feather Fall, Fog Cloud (1); Levitate, Shatter (2); Sleet Storm, Wind Wall (3); Conjure Minor Elementals, Control Water (4); Conjure Elemental (5).`,
    { grants: { atLevel: [{ level: 3, grants: { spells: sp('gust-of-wind') } }], resistances: ['lightning'], spells: sp('thunderclap'), listSpells: ['feather-fall', 'fog-cloud', 'levitate', 'shatter', 'sleet-storm', 'wind-wall', 'conjure-minor-elementals', 'control-water', 'conjure-elemental'] } },
  ),
  mark(
    'mark-of-warding',
    'Mark of Warding',
    `Warder's Intuition: add 1d4 to Intelligence (Investigation) checks and Thieves' Tools checks. Wards and Seals: Alarm and Mage Armor are always prepared; cast each ${ONCE}. From character level 3, Arcane Lock works the same way. ${MARK_SPELLS} Armor of Agathys, Sanctuary (1); Arcanist's Magic Aura, Knock (2); Glyph of Warding, Magic Circle (3); Faithful Hound, Secret Chest (4); Antilife Shell (5).`,
    { grants: { atLevel: [{ level: 3, grants: { spells: sp('arcane-lock') } }], spells: sp('alarm', 'mage-armor'), listSpells: ['armor-of-agathys', 'sanctuary', 'arcanists-magic-aura', 'knock', 'glyph-of-warding', 'magic-circle', 'faithful-hound', 'secret-chest', 'antilife-shell'] } },
  ),
  // Greater marks: General feats from level 4.
  greaterMark(
    'greater-aberrant-mark',
    'Greater Aberrant Mark',
    'aberrant-dragonmark',
    'Improved Fortitude: your Aberrant Fortitude die becomes a d6 and recharges on a Short or Long Rest. Mark of Inspiration: when you cast a cantrip, you can spend and roll one or two Hit Point Dice; you gain Temporary HP equal to the total + your Constitution modifier, and one other creature you choose within 30 ft takes Force damage equal to the total (Proficiency Bonus uses per Long Rest).',
    { choices: [plusOne(['con'])], uses: { count: 'pb', recharge: 'long' } },
  ),
  greaterMark('greater-mark-of-detection', 'Greater Mark of Detection', 'mark-of-detection', 'Improved Intuition: your Deductive Intuition die becomes a d6. Shared Detection: when you cast See Invisibility through your mark without a slot, one creature you can see within 30 ft gains its benefits too.'),
  greaterMark('greater-mark-of-finding', 'Greater Mark of Finding', 'mark-of-finding', "Improved Intuition: your Hunter's Intuition die becomes a d6. Improved Finding: when you cast Hunter's Mark through your mark without a slot, its range doubles and you can deny the target the Invisible condition for the duration."),
  greaterMark(
    'greater-mark-of-handling',
    'Greater Mark of Handling',
    'mark-of-handling',
    'Improved Intuition: your Wild Intuition die becomes a d6. Improved Handling: while mounted, right after you hit a target within 5 ft of your mount with a melee attack, the mount can use its Reaction to move up to its Speed or make one attack. Subdue Animal: as a Magic action, a Beast or Monstrosity you can see within 30 ft must make a Wisdom save (DC 8 + Wisdom modifier + Proficiency Bonus) or be Frightened until the start of your next turn (Proficiency Bonus uses per Long Rest).',
    { activation: 'action', uses: { count: 'pb', recharge: 'long' } },
  ),
  greaterMark(
    'greater-mark-of-healing',
    'Greater Mark of Healing',
    'mark-of-healing',
    'Improved Intuition: your Medical Intuition die becomes a d6. Improved Healing: you can cast Cure Wounds through your mark without a slot a number of times equal to your Proficiency Bonus per Long Rest, and whenever you cast Cure Wounds, any 1 or 2 on its healing dice counts as a 3.',
    { uses: { count: 'pb', recharge: 'long' } },
  ),
  greaterMark(
    'greater-mark-of-hospitality',
    'Greater Mark of Hospitality',
    'mark-of-hospitality',
    'Improved Intuition: your Ever Hospitable die becomes a d6. Inspired Hospitality: once per Long Rest, when you cast Purify Food and Drink you can instead refresh creatures you choose within 30 ft: each loses 1 Exhaustion level and gains Temporary HP equal to your Proficiency Bonus + your Intelligence, Wisdom or Charisma modifier (chosen with the feat).',
    { uses: { count: 1, recharge: 'long' } },
  ),
  greaterMark('greater-mark-of-making', 'Greater Mark of Making', 'mark-of-making', "Improved Intuition: your Artisan's Intuition die becomes a d6. Improved Making: when you cast Magic Weapon through your mark without a slot, it is cast as a level 3 spell."),
  greaterMark('greater-mark-of-passage', 'Greater Mark of Passage', 'mark-of-passage', 'Improved Intuition: your Intuitive Motion die becomes a d6. Inspired Passage: when you cast Misty Step through your mark without a slot, up to two willing creatures you can see within 30 ft can each use a Reaction to teleport up to 30 ft to an empty space they can see.'),
  greaterMark(
    'greater-mark-of-scribing',
    'Greater Mark of Scribing',
    'mark-of-scribing',
    'Improved Intuition: your Gifted Scribe die becomes a d6. Inspired Scribing: once per Long Rest, when you cast Comprehend Languages you can extend it to up to three willing creatures you can see within 30 ft; for its duration you all can speak telepathically with each other within 1 mile.',
    { uses: { count: 1, recharge: 'long' } },
  ),
  greaterMark('greater-mark-of-sentinel', 'Greater Mark of Sentinel', 'mark-of-sentinel', "Improved Intuition: your Sentinel's Intuition die becomes a d6. Improved Sentinel: when you use Vigilant Guardian, you can also make one weapon attack or Unarmed Strike as part of that Reaction."),
  greaterMark('greater-mark-of-shadow', 'Greater Mark of Shadow', 'mark-of-shadow', 'Improved Intuition: your Cunning Intuition die becomes a d6. Improved Shadow: when you cast Invisibility through your mark without a slot, it is cast as a level 3 spell.'),
  greaterMark('greater-mark-of-storm', 'Greater Mark of Storm', 'mark-of-storm', "Improved Intuition: your Windwright's Intuition die becomes a d6. Improved Storm: when you cast Gust of Wind through your mark without a slot, you also have a Fly Speed of 60 feet for its duration."),
  greaterMark(
    'greater-mark-of-warding',
    'Greater Mark of Warding',
    'mark-of-warding',
    "Improved Intuition: your Warder's Intuition die becomes a d6. Improved Warding: when a creature attacks you or a creature you can see within 30 ft, use your Reaction to give that attack Disadvantage (Proficiency Bonus uses per Long Rest).",
    { activation: 'reaction', uses: { count: 'pb', recharge: 'long' } },
  ),
  {
    id: 'potent-dragonmark',
    name: 'Potent Dragonmark',
    source: 'eberron',
    category: 'general',
    prerequisite: { level: 4, feats: BASE_MARKS, other: 'Any dragonmark feat' },
    text: "Increase your dragonmark's spellcasting ability by 1 (max 20). Dragonmark Preparation: the spells of your mark's Spells of the Mark table are always prepared. Dragonmark Spellcasting: you gain one extra spell slot usable only for your dragonmark's spells; its level is half your character level rounded up (max 5), and it returns on a Short or Long Rest.",
    uses: { count: 1, recharge: 'short' },
    choices: [plusOne(['con', 'int', 'wis', 'cha'])],
  },
];

// ---- Planar Pacts (D&D Beyond Drops) ----

const NO_OTHER_PACT = 'No other Planar Pact feat';

const PLANAR_PACTS: FeatDef[] = [
  {
    id: 'fey-pact',
    name: 'Fey Pact',
    source: 'dndbDrops',
    category: 'planarPact',
    prerequisite: { other: NO_OTHER_PACT },
    text: 'Fey Bond: you learn Sylvan (or another language if you already know it) and gain proficiency in Nature. Fey Cantrips: you learn Druidcraft and one Divination or Enchantment cantrip; Intelligence, Wisdom or Charisma is their spellcasting ability. Honeyed Words: when you fail a Charisma (Deception or Persuasion) check you can reroll and must use the new roll; once that turns a failure into a success, you can’t do it again until a Long Rest.',
    grants: { skills: ['nature'], spells: sp('druidcraft') },
    choices: [
      { id: 'language', kind: 'language', count: 1, label: 'Sylvan, or another language if you know it' },
      { id: 'cantrip', kind: 'cantrip', count: 1, label: 'Divination or Enchantment cantrip' },
      castAbility,
    ],
  },
  {
    id: 'infernal-pact',
    name: 'Infernal Pact',
    source: 'dndbDrops',
    category: 'planarPact',
    prerequisite: { other: NO_OTHER_PACT },
    text: 'Infernal Resistance: Resistance to Fire or Poison damage (your choice). Infernal Sight: Darkvision 30 ft (or 30 ft more if you already have it), and magical Darkness doesn’t hinder it. Silver-Tongued: proficiency in Deception.',
    grants: { skills: ['deception'], darkvision: 30, senses: ['Sees through magical Darkness (Darkvision)'] },
    choices: [{ id: 'resistance', kind: 'damageType', count: 1, from: ['fire', 'poison'] }],
  },
  {
    id: 'shadow-pact',
    name: 'Shadow Pact',
    source: 'dndbDrops',
    category: 'planarPact',
    prerequisite: { other: NO_OTHER_PACT },
    text: 'Darkvision: 60 ft, or 30 ft more if you already have it. Shadow Blood: while wholly in Dim Light or Darkness, you can reroll any 1 on dice that restore your Hit Points (must use the new roll). Shroud of Shadows: as a Bonus Action, fill a 5-foot Emanation around you with Dim Light for 1 minute (ends early if you dismiss it or are Incapacitated); Proficiency Bonus uses per Long Rest.',
    activation: 'bonus',
    uses: { count: 'pb', recharge: 'long' },
    grants: { darkvision: 60 },
  },
  {
    id: 'upper-planes-pact',
    name: 'Upper Planes Pact',
    source: 'dndbDrops',
    category: 'planarPact',
    prerequisite: { other: NO_OTHER_PACT },
    text: 'Celestial Lore: proficiency in Religion. Celestial Resistance: Resistance to Radiant damage. Detect Evil and Good is always prepared (Intelligence, Wisdom or Charisma); cast it once per Short or Long Rest without a slot, or with your slots.',
    uses: { count: 1, recharge: 'short' },
    grants: { skills: ['religion'], resistances: ['radiant'], spells: sp('detect-evil-and-good') },
    choices: [castAbility],
  },
  // Greater pacts: General feats from level 4 that need the matching pact.
  {
    id: 'elysium-diplomat',
    name: 'Elysium Diplomat',
    source: 'dndbDrops',
    category: 'general',
    prerequisite: { level: 4, feats: ['upper-planes-pact'] },
    activation: 'reaction',
    text: 'Celestial Communicator: you learn two languages. Divine Calm: Hostile creatures don’t give you Disadvantage on Charisma (Persuasion) checks to influence them. Quick Retreat: when an enemy ends its turn within 5 ft of you, use your Reaction to move up to half your Speed without provoking Opportunity Attacks.',
    choices: [plusOne(MENTAL), { id: 'languages', kind: 'language', count: 2 }],
  },
  {
    id: 'fey-sentinel',
    name: 'Fey Sentinel',
    source: 'dndbDrops',
    category: 'general',
    prerequisite: { level: 4, feats: ['fey-pact'] },
    activation: 'reaction',
    uses: { count: 1, recharge: 'short' },
    text: 'Fading Target: once per Short or Long Rest, when an enemy you can see misses you with an attack roll, use your Reaction to turn Invisible until the start of your next turn. Fey Shift: when you Dash, you can trade the extra movement for a teleport of up to half your Speed to an empty space you can see. Nature’s Roots: Entangle is always prepared; cast it once per Long Rest without a slot, or with slots (using the ability this feat raised). From character level 5, Plant Growth works the same way.',
    grants: { atLevel: [{ level: 5, grants: { spells: sp('plant-growth') } }], spells: sp('entangle') },
    choices: [plusOne(MENTAL)],
  },
  {
    id: 'fey-tormentor',
    name: 'Fey Tormentor',
    source: 'dndbDrops',
    category: 'general',
    prerequisite: { level: 4, feats: ['fey-pact'] },
    text: 'Faerie Time Warp: as a Bonus Action, one creature you can see within 60 ft makes a Wisdom save (DC 8 + the raised ability’s modifier + Proficiency Bonus) or loses 10 ft of Speed and takes −2 AC until the start of your next turn (Proficiency Bonus uses per Long Rest). Hag’s Hex: Hex is always prepared; cast it once per Long Rest without a slot, or with slots (using the raised ability). From character level 5, Bestow Curse works the same way.',
    activation: 'bonus',
    uses: { count: 'pb', recharge: 'long' },
    grants: { atLevel: [{ level: 5, grants: { spells: sp('bestow-curse') } }], spells: sp('hex') },
    choices: [plusOne(MENTAL)],
  },
  {
    id: 'infernal-bulwark',
    name: 'Infernal Bulwark',
    source: 'dndbDrops',
    category: 'general',
    prerequisite: { level: 4, feats: ['infernal-pact'] },
    text: 'Devil’s Flesh: with no armor and no Shield, your base AC is 10 + Dexterity modifier + the modifier of the ability this feat raised. Infernal Protection: Armor of Agathys is always prepared (Charisma); once per Long Rest cast it without a slot as a level 2 spell dealing Fire instead of Cold, or cast it with slots. Vengeful Surge: when you succeed on a save a creature you can see within 60 ft forced on you, use your Reaction to deal it 1d10 Fire damage (Proficiency Bonus uses per Long Rest).',
    activation: 'reaction',
    uses: { count: 'pb', recharge: 'long' },
    grants: { spells: spCha('armor-of-agathys') },
    choices: [plusOne(['con', 'cha'])],
  },
  {
    id: 'infernal-dragoon',
    name: 'Infernal Dragoon',
    source: 'dndbDrops',
    category: 'general',
    prerequisite: { level: 4, feats: ['infernal-pact'] },
    text: 'Devilish Aura: as a Magic action, creatures you choose within 30 ft make a Charisma save (DC 8 + the raised ability’s modifier + Proficiency Bonus) or are Frightened until the end of their next turn; a creature that succeeds is immune for 24 hours. Devil’s Favor: when you make a D20 Test, add the raised ability’s modifier to it (Proficiency Bonus uses per Long Rest). Diabolic Empowerment: Magic Weapon is always prepared (Charisma); once per Long Rest cast it without a slot and it lasts 8 hours, or cast it with slots.',
    uses: { count: 'pb', recharge: 'long' },
    grants: { spells: spCha('magic-weapon') },
    choices: [plusOne(['con', 'cha'])],
  },
  {
    id: 'shadow-trapper',
    name: 'Shadow Trapper',
    source: 'dndbDrops',
    category: 'general',
    prerequisite: { level: 4, feats: ['shadow-pact'] },
    text: 'Dangerous Shroud: you have Advantage on attack rolls against creatures inside your Shroud of Shadows. Sorrowful Embrace: a creature you are grappling makes a Wisdom save at the start of its turn (DC 8 + the raised ability’s modifier + Proficiency Bonus) or takes Psychic damage equal to half your character level + that modifier.',
    choices: [plusOne(['str', 'wis'])],
  },
  {
    id: 'shadow-weaver',
    name: 'Shadow Weaver',
    source: 'dndbDrops',
    category: 'general',
    prerequisite: { level: 4, feats: ['shadow-pact'] },
    text: 'Create Shadow: Darkness is always prepared; cast it once per Long Rest without a slot, or with slots (using the raised ability). When you cast it, you and up to your Proficiency Bonus creatures you choose can see normally in that Darkness. Manipulate Shadow: as a Bonus Action, grow or shrink your Darkness radius by 5 ft (5 to 25 ft) or move it to a point within 60 ft of you.',
    activation: 'bonus',
    grants: { spells: sp('darkness') },
    choices: [plusOne(MENTAL)],
  },
  {
    id: 'ysgardian-warrior',
    name: 'Ysgardian Warrior',
    source: 'dndbDrops',
    category: 'general',
    prerequisite: { level: 4, feats: ['upper-planes-pact'] },
    text: 'Ysgardian Spirit: once per Short or Long Rest, when you become Bloodied, your next attack roll before the end of your next turn has Advantage, and on a hit it deals extra damage of its type equal to your Proficiency Bonus.',
    uses: { count: 1, recharge: 'short' },
    choices: [plusOne(['str', 'dex', 'con'])],
  },
];

// ---- Dark Gifts (Ravenloft: The Horrors Within) ----

const RAVENLOFT = { other: 'Ravenloft campaign (a Dark Gift)' };

const DARK_GIFTS: FeatDef[] = [
  {
    id: 'aberrant-anatomy',
    name: 'Aberrant Anatomy',
    source: 'ravenloft',
    category: 'darkGift',
    prerequisite: RAVENLOFT,
    text: 'Breathless: you can hold your breath for 1 hour. Extrasensory Perception: proficiency and Expertise in Perception, and Blindsight 15 ft. Warping Flesh (drawback): right after you roll a 1 on a D20 Test, make a Constitution save (DC 13 + Proficiency Bonus) or be Stunned until the end of your next turn.',
    grants: { skills: ['perception'], expertise: ['perception'], senses: ['Blindsight 15 ft', 'Hold breath 1 hour'] },
  },
  {
    id: 'echoing-soul',
    name: 'Echoing Soul',
    source: 'ravenloft',
    category: 'darkGift',
    prerequisite: RAVENLOFT,
    text: 'Channelled Prowess: proficiency in two skills, and Expertise in one skill you are proficient in (you can swap the Expertise on a Long Rest). Inherent Tongues: one extra language. Intrusive Echoes (drawback): right after you roll a 1 on a D20 Test, make a Constitution save (DC 13 + Proficiency Bonus) or be Incapacitated, with half Speed, until the end of your next turn.',
    choices: [
      { id: 'skills', kind: 'skill', count: 2 },
      { id: 'expertise', kind: 'expertise', count: 1 },
      { id: 'language', kind: 'language', count: 1 },
    ],
  },
  {
    id: 'gathered-whispers',
    name: 'Gathered Whispers',
    source: 'ravenloft',
    category: 'darkGift',
    prerequisite: RAVENLOFT,
    text: 'Spirit Whispers: you learn Message (no Material component); Augury is always prepared, castable once per Long Rest without a slot or components, or with slots (Intelligence, Wisdom or Charisma). Unearthly Scream: when an attack hits you, use your Reaction to add your Proficiency Bonus to your AC against it (Proficiency Bonus uses per Long Rest). Voices from Beyond (drawback): right after you roll a 1 on a D20 Test, make a Wisdom save (DC 13 + Proficiency Bonus) or be Deafened, with Disadvantage on ability checks and attack rolls, until the end of your next turn.',
    activation: 'reaction',
    uses: { count: 'pb', recharge: 'long' },
    grants: { spells: sp('message', 'augury') },
    choices: [castAbility],
  },
  {
    id: 'living-shadow',
    name: 'Living Shadow',
    source: 'ravenloft',
    category: 'darkGift',
    prerequisite: RAVENLOFT,
    text: 'Grasping Shadow: you learn Mage Hand, needing no components (Intelligence, Wisdom or Charisma). Lengthened Strike: when you make a melee attack as part of the Attack or Magic action on your turn, its reach can be 10 ft longer (Proficiency Bonus uses per Long Rest). Ominous Will (drawback): right after you roll a 1 on a D20 Test, make a Wisdom save (DC 13 + Proficiency Bonus) or be Incapacitated until the start of your next turn, then roll a d8 for what the shadow makes you do: 1, wander your full Speed in a random direction; 2–6, stay put and make one melee attack against a random creature in reach; 7–8, fall Prone and end your turn.',
    uses: { count: 'pb', recharge: 'long' },
    grants: { spells: sp('mage-hand') },
    choices: [castAbility],
  },
  {
    id: 'mist-walker',
    name: 'Mist Walker',
    source: 'ravenloft',
    category: 'darkGift',
    prerequisite: RAVENLOFT,
    text: 'Domain Traveler: when you enter the Mists toward a domain you know by name, you count as carrying its Mist talisman (a Darklord’s closed borders still hold). Mist Walk: when you take damage or fail a save to avoid or end Grappled or Restrained, use your Reaction to teleport up to 15 ft to an empty space you can see (Proficiency Bonus uses per Long Rest). Poisoned Roots (drawback): after a Long Rest, the land within 10 miles turns on you; each Short Rest there requires a Constitution save (DC 13 + Proficiency Bonus) or the rest gives no benefit.',
    activation: 'reaction',
    uses: { count: 'pb', recharge: 'long' },
  },
  {
    id: 'second-skin',
    name: 'Second Skin',
    source: 'ravenloft',
    category: 'darkGift',
    prerequisite: RAVENLOFT,
    text: 'Alternate Form: Alter Self is always prepared (Intelligence, Wisdom or Charisma); once per Long Rest cast it without a slot or components and without Concentration, or cast it with slots. Involuntary Change (drawback): roll a d6 for your trigger (1 a certain moon phase, 2 a certain flower’s scent, 3 temple bells, 4 a certain melody, 5 bare skin touching silver, 6 seeing someone who looks like a certain person). When it happens, make a Charisma save (DC 13 + Proficiency Bonus) at the start of your next turn; on a failure you change at once through Alternate Form, or are Stunned until the start of your next turn if that use is spent.',
    grants: { spells: sp('alter-self') },
    choices: [castAbility],
  },
  {
    id: 'symbiotic-being',
    name: 'Symbiotic Being',
    source: 'ravenloft',
    category: 'darkGift',
    prerequisite: RAVENLOFT,
    text: 'Entwined Existence: a second being shares your body; it can’t be targeted and lives and dies with you. Second Mind: proficiency in one of Arcana, Deception, History, Insight, Intimidation, Investigation, Nature, Perception, Persuasion or Religion, and one language. Sustained Symbiosis: when you fail a save, use your Reaction and spend a Hit Point Die, adding the roll to the save (Proficiency Bonus uses per Long Rest). Symbiotic Agenda (drawback): right after you roll a 1 on a D20 Test, make a Charisma save (DC 13 + Proficiency Bonus) or be Charmed for 1d12 hours, pursuing the being’s goals; repeat the save whenever you take damage. The GM may also call for it when you act against the being.',
    activation: 'reaction',
    uses: { count: 'pb', recharge: 'long' },
    choices: [
      { id: 'skill', kind: 'skill', count: 1, from: ['arcana', 'deception', 'history', 'insight', 'intimidation', 'investigation', 'nature', 'perception', 'persuasion', 'religion'] },
      { id: 'language', kind: 'language', count: 1 },
    ],
  },
  {
    id: 'touch-of-death',
    name: 'Touch of Death',
    source: 'ravenloft',
    category: 'darkGift',
    prerequisite: RAVENLOFT,
    text: 'Death Touch: you learn Chill Touch, needing no components, and its Necrotic damage ignores Resistance (Intelligence, Wisdom or Charisma). Pull of the Grave (drawback): you have Disadvantage on Death Saving Throws.',
    grants: { spells: sp('chill-touch') },
    choices: [castAbility],
  },
  {
    id: 'watchers',
    name: 'Watchers',
    source: 'ravenloft',
    category: 'darkGift',
    prerequisite: RAVENLOFT,
    text: 'Borrowed Eyes: Beast Sense and Speak with Animals are always prepared; cast each once per Long Rest without a slot, or with slots. Heightened Suspicion: add 1d4 to checks made with the Search action. Incessant Watchers (drawback): Disadvantage on saves against scrying; right after you roll a 1 on a D20 Test, make a Wisdom save (DC 13 + Proficiency Bonus) or have Disadvantage on D20 Tests for 1 minute, repeating the save at the end of each of your turns.',
    grants: { spells: sp('beast-sense', 'speak-with-animals') },
  },
];

// ---- Wild Talents (UA: The Psion) ----

const NO_OTHER_TALENT = { other: "Can't have another Wild Talent feat" };

function talent(id: string, name: string, text: string, extra: Partial<FeatDef> = {}): FeatDef {
  return {
    id,
    name,
    source: 'ua',
    category: 'wildTalent',
    prerequisite: NO_OTHER_TALENT,
    text: `${text} (UA: The Psion)`,
    choices: [castAbility],
    ...extra,
  };
}

const FREE = 'castable once per Long Rest without a slot, or with your slots';

const WILD_TALENTS: FeatDef[] = [
  talent('atmokinesis', 'Atmokinesis', `Lightning Jolt: once per turn, when a spell or attack you hit with deals Bludgeoning, Piercing, Slashing or Psychic damage, you can make it Lightning. Psionic Talent: you know Shocking Grasp, and Fog Cloud is always prepared, ${FREE}; from character level 3, Gust of Wind works the same way. These spells need no Verbal or Material components (Intelligence, Wisdom or Charisma).`, { grants: { atLevel: [{ level: 3, grants: { spells: sp('gust-of-wind') } }], spells: sp('shocking-grasp', 'fog-cloud') } }),
  talent('biokinesis', 'Biokinesis', `Bend Life Energy: when a spell you cast restores Hit Points, add 1d4 to the total (Proficiency Bonus uses per Long Rest). Psionic Talent: you know Spare the Dying, and Healing Word is always prepared, ${FREE}; from character level 3, Arcane Vigor works the same way. No Verbal or Material components (Intelligence, Wisdom or Charisma).`, { uses: { count: 'pb', recharge: 'long' }, grants: { atLevel: [{ level: 3, grants: { spells: sp('arcane-vigor') } }], spells: sp('spare-the-dying', 'healing-word') } }),
  talent('clairsentience', 'Clairsentience', `Minor Foreknowledge: when you take the Search action, you have Advantage on its checks (Proficiency Bonus uses per Long Rest). Psionic Talent: you know Guidance, and Detect Evil and Good is always prepared, ${FREE}; from character level 3, See Invisibility works the same way. No Verbal or Material components (Intelligence, Wisdom or Charisma).`, { uses: { count: 'pb', recharge: 'long' }, grants: { atLevel: [{ level: 3, grants: { spells: sp('see-invisibility') } }], spells: sp('guidance', 'detect-evil-and-good') } }),
  talent('cryokinesis', 'Cryokinesis', `Ice Manipulation: once per turn, when a spell or attack you hit with deals Bludgeoning, Piercing, Slashing or Psychic damage, you can make it Cold. Psionic Talent: you know Ray of Frost, and Armor of Agathys and Ice Knife are always prepared, each ${FREE}. No Verbal or Material components (Intelligence, Wisdom or Charisma).`, { grants: { spells: sp('ray-of-frost', 'armor-of-agathys', 'ice-knife') } }),
  talent('empath', 'Empath', `Emotional Sense: when you take the Influence action, you have Advantage on its checks (Proficiency Bonus uses per Long Rest). Psionic Talent: Charm Person is always prepared, ${FREE}; from character level 3, Calm Emotions works the same way. No Verbal components (Intelligence, Wisdom or Charisma).`, { uses: { count: 'pb', recharge: 'long' }, grants: { atLevel: [{ level: 3, grants: { spells: sp('calm-emotions') } }], spells: sp('charm-person') } }),
  talent('flesh-morpher', 'Flesh Morpher', `Flexible Flesh: add your Intelligence modifier (min +1) to a Dexterity (Acrobatics or Sleight of Hand) check (Proficiency Bonus uses per Long Rest). Psionic Talent: Longstrider is always prepared, ${FREE}; from character level 3, Alter Self works the same way. No Verbal components (Intelligence, Wisdom or Charisma).`, { uses: { count: 'pb', recharge: 'long' }, grants: { atLevel: [{ level: 3, grants: { spells: sp('alter-self') } }], spells: sp('longstrider') } }),
  talent('mind-whisperer', 'Mind Whisperer', `Limited Telepathy: once per Short or Long Rest, as a Magic action, link telepathically with a creature you can see within 120 ft for 1 hour; you can talk mind to mind within 120 ft if you share a language. Psionic Talent: you know Mind Sliver, and Dissonant Whispers is always prepared, ${FREE}. No Verbal or Material components (Intelligence, Wisdom or Charisma).`, { activation: 'action', uses: { count: 1, recharge: 'short' }, grants: { spells: sp('mind-sliver', 'dissonant-whispers') } }),
  talent('psi-trickster', 'Psi Trickster', `Cunning Mind: add your Intelligence modifier (min +1) to a Charisma (Deception or Persuasion) check (Proficiency Bonus uses per Long Rest). Psionic Talent: you know Minor Illusion, and Disguise Self is always prepared, ${FREE}. No Verbal or Material components (Intelligence, Wisdom or Charisma).`, { uses: { count: 'pb', recharge: 'long' }, grants: { spells: sp('minor-illusion', 'disguise-self') } }),
  talent('psykineticist', 'Psykineticist', `Psi Boost: when you take the Dash action, your Speed rises by 10 ft until the start of your next turn (Proficiency Bonus uses per Long Rest). Psionic Talent: you know Telekinetic Fling, and Thunderwave is always prepared, ${FREE}. No Verbal components (Intelligence, Wisdom or Charisma).`, { uses: { count: 'pb', recharge: 'long' }, grants: { spells: sp('telekinetic-fling', 'thunderwave') } }),
  talent('pyrokinesis', 'Pyrokinesis', `Firestarter: once per turn, when a spell or attack you hit with deals Bludgeoning, Piercing, Slashing or Psychic damage, you can make it Fire. Psionic Talent: you know Produce Flame, and Burning Hands is always prepared, ${FREE}; from character level 3, Scorching Ray works the same way. No Verbal or Material components (Intelligence, Wisdom or Charisma).`, { grants: { atLevel: [{ level: 3, grants: { spells: sp('scorching-ray') } }], spells: sp('produce-flame', 'burning-hands') } }),
];

// ---- Paths of Villainy (UA: Villainous Options) ----

const DK = ['death-knight-initiate', 'deathly-presence', 'dread-authority', 'harbinger-of-doom', 'unholy-steed'];
const LICH = ['lich-initiate', 'arcane-restoration', 'transfer-life', 'undead-grasp'];
const VILLAIN = '(UA: Villainous Options)';

function villain(id: string, name: string, text: string, extra: Partial<FeatDef>): FeatDef {
  return { id, name, source: 'ua', category: 'villainy', text: `${text} ${VILLAIN}`, ...extra };
}

const VILLAINY: FeatDef[] = [
  // Path of the Death Knight
  villain(
    'death-knight-initiate',
    'Death Knight Initiate',
    'Death Points: you have Death Points equal to your Proficiency Bonus, regained on a Long Rest. Dread Strike: Wrathful Smite is always prepared (Charisma); cast it by spending 1 Death Point instead of a slot, or with slots. When you use a Death Point, the target has Disadvantage on Wisdom saves to avoid or end the spell.',
    { prerequisite: { level: 4, feature: 'weapon-mastery' }, uses: { count: 'pb', recharge: 'long' }, grants: { spells: spCha('wrathful-smite') }, choices: [plusOne(['str', 'cha'])] },
  ),
  villain(
    'deathly-presence',
    'Deathly Presence',
    'Awful Presence: Fear is always prepared (Charisma); cast it by spending 1 Death Point instead of a slot, or with slots. When you use a Death Point, each creature that fails its save also takes 7 (2d6) Psychic damage.',
    { prerequisite: { level: 8, feats: ['death-knight-initiate'] }, grants: { spells: spCha('fear') }, choices: [plusOne(['str', 'con', 'cha'])] },
  ),
  villain(
    'dread-authority',
    'Dread Authority',
    'Dread Command: Command is always prepared (Charisma); cast it by spending 1 Death Point instead of a slot, or with slots. When you use a Death Point, Undead targets have Disadvantage on the save.',
    { prerequisite: { feats: ['death-knight-initiate'] }, grants: { spells: spCha('command') }, choices: [plusOne(['con', 'cha'])] },
  ),
  villain(
    'harbinger-of-doom',
    'Harbinger of Doom',
    'Ill Omen: Bane is always prepared (Charisma); cast it by spending 1 Death Point instead of a slot, or with slots. When you use a Death Point, affected targets subtract 1d6 instead of 1d4.',
    { prerequisite: { feats: ['death-knight-initiate'] }, grants: { spells: spCha('bane') }, choices: [plusOne(['str', 'con', 'cha'])] },
  ),
  villain(
    'unholy-steed',
    'Unholy Steed',
    'Spectral Steed: Find Steed is always prepared (Charisma); cast it by spending 1 Death Point instead of a slot, or with slots. When you use a Death Point, the steed is a Fiend and creatures you choose have Disadvantage on the Wisdom save against its Fell Glare.',
    { prerequisite: { level: 8, feats: ['death-knight-initiate'] }, grants: { spells: spCha('find-steed') }, choices: [plusOne(['str', 'con'])] },
  ),
  villain(
    'death-knight-ascension',
    'Death Knight Ascension',
    'Undead: your creature type becomes Undead. Unholy Anatomy: Resistance to Necrotic and Poison damage, and no Exhaustion from thirst, hunger or suffocation. Hellfire Orb: as a Magic action, spend 1–5 Death Points to hurl an orb at a point within 120 ft; each creature in a 20-ft-radius Sphere makes a Dexterity save (DC 8 + Charisma modifier + Proficiency Bonus), taking 2d6 Fire and 2d6 Necrotic damage per point spent on a failure, or half as much on a success.',
    { prerequisite: { level: 12, feats: DK, other: 'Two Path of the Death Knight feats' }, activation: 'action', grants: { resistances: ['necrotic', 'poison'] }, choices: [plusOne(['str', 'cha'])] },
  ),
  // Path of the Lich
  villain(
    'lich-initiate',
    'Lich Initiate',
    'Spirit Jar: over a Long Rest, bind your soul to a Tiny object that matters to you (only one at a time; a new one destroys the old). Its AC is your spell save DC and its HP equal your spellcasting modifier + character level; if it is destroyed you gain 2 Exhaustion levels and lose Soul Siphon until you make a new one. Soul Siphon: when you, or another creature within 10 ft of you, drop a Humanoid enemy to 0 HP, you consume its soul (only True Resurrection or Wish restores it); the first creature you hit with an attack on your next turn takes 1d6 + your spellcasting modifier extra Necrotic damage.',
    { prerequisite: { level: 4, spellcasting: true }, choices: [plusOne(MENTAL)] },
  ),
  villain(
    'arcane-restoration',
    'Arcane Restoration',
    'Essence Rejuvenation: once per Short or Long Rest, when Soul Siphon consumes a soul, regain expended spell slots with a combined level of up to 4.',
    { prerequisite: { feats: ['lich-initiate'] }, uses: { count: 1, recharge: 'short' }, choices: [plusOne(MENTAL)] },
  ),
  villain(
    'transfer-life',
    'Transfer Life',
    'Soul Transference: when Soul Siphon consumes a soul, one creature you choose within 60 ft gains Temporary HP equal to your Proficiency Bonus + spellcasting modifier (min 1).',
    { prerequisite: { feats: ['lich-initiate'] }, choices: [plusOne(MENTAL)] },
  ),
  villain(
    'undead-grasp',
    'Undead Grasp',
    'Paralyzing Touch: you learn Chill Touch (or another cantrip if you know it), using Intelligence, Wisdom or Charisma. When Chill Touch deals damage, you can spend a spell slot of level 1+: the target takes an extra 1d10 Necrotic damage per slot level and must make a Constitution save against your spell save DC or be Paralyzed until the start of your next turn.',
    { prerequisite: { feats: ['lich-initiate'] }, grants: { spells: sp('chill-touch') }, choices: [plusOne(MENTAL), castAbility] },
  ),
  villain(
    'lich-ascension',
    'Lich Ascension',
    'Undead: your creature type becomes Undead. Unholy Anatomy: Resistance to Necrotic and Poison damage, and no Exhaustion from thirst, hunger or suffocation. Frightening Gaze: Fear is always prepared (Intelligence, Wisdom or Charisma); cast it without a slot a number of times equal to that modifier (min 1) per Long Rest. Rejuvenation: if you die while your spirit jar exists, you re-form with full HP within 5 ft of it in 1d10 days, unless revived first.',
    { prerequisite: { level: 12, feats: LICH, other: 'Two Path of the Lich feats' }, grants: { resistances: ['necrotic', 'poison'], spells: sp('fear') }, choices: [plusOne(MENTAL), castAbility] },
  ),
];

// ---- Path of Ceremorphosis (UA: Underdark Options) ----

const CEREMORPH = '(UA: Underdark Options)';
const TELEPATHY = 'Telepathy: 10 ft, or 10 ft more if you already have it.';

const CEREMORPHOSIS: FeatDef[] = [
  {
    id: 'tadpole-host',
    name: 'Tadpole Host',
    source: 'ua',
    category: 'ceremorphosis',
    prerequisite: { level: 4 },
    text: `You learn Mind Sliver (Intelligence). Psionic Power: you have Psionic Energy Dice (d6) equal to your Proficiency Bonus, regained on a Long Rest; this path's features use only these dice, and later path feats grow the die. Psionic Overload: whenever you deal Psychic damage, you can spend and roll one die to add its result as extra Psychic damage. ${CEREMORPH}`,
    uses: { count: 'pb', recharge: 'long' },
    grants: { spells: spInt('mind-sliver') },
    choices: [plusOne(['int'])],
  },
  {
    id: 'tadpoles-safeguard',
    name: "Tadpole's Safeguard",
    source: 'ua',
    category: 'ceremorphosis',
    prerequisite: { feats: ['tadpole-host'] },
    text: `Your path's Psionic Energy Dice become d8s. ${TELEPATHY} Warding Backlash: Shield is always prepared (Intelligence); cast it by spending a Psionic Energy Die instead of a slot, or with slots. If you used a die and the attack misses, roll the die: the attacker takes that much Psychic damage. ${CEREMORPH}`,
    grants: { spells: spInt('shield'), senses: ['Telepathy 10 ft'] },
    choices: [plusOne(['con', 'int'])],
  },
  {
    id: 'illithid-thrallmaker',
    name: 'Illithid Thrallmaker',
    source: 'ua',
    category: 'ceremorphosis',
    prerequisite: { feats: ['tadpole-host'] },
    text: `Your path's Psionic Energy Dice become d8s. ${TELEPATHY} Persuasive Presence: Charm Person is always prepared (Intelligence); cast it by spending a Psionic Energy Die instead of a slot, or with slots. If you used a die, roll it: one target subtracts half the roll (rounded up) from its save. ${CEREMORPH}`,
    grants: { spells: spInt('charm-person'), senses: ['Telepathy 10 ft'] },
    choices: [plusOne(['int', 'cha'])],
  },
  {
    id: 'ulitharids-might',
    name: "Ulitharid's Might",
    source: 'ua',
    category: 'ceremorphosis',
    prerequisite: { feats: ['tadpole-host'] },
    text: `Your path's Psionic Energy Dice become d8s. ${TELEPATHY} Extended Tentacles: two long tentacles grow around your mouth; you can make Unarmed Strikes with them, with 5 ft more reach. ${CEREMORPH}`,
    grants: { senses: ['Telepathy 10 ft'] },
    choices: [plusOne(['str', 'dex', 'con'])],
  },
  {
    id: 'full-ceremorphosis',
    name: 'Full Ceremorphosis',
    source: 'ua',
    category: 'ceremorphosis',
    prerequisite: { level: 12, feats: ['tadpoles-safeguard', 'illithid-thrallmaker', 'ulitharids-might'], other: 'Two other Path of Ceremorphosis feats' },
    repeatable: true,
    text: `Your path's Psionic Energy Dice become d10s (d12s if already d10s). Your creature type becomes Aberration. Choose an Illithid Specialization; you can take this feat again with a different one. ${CEREMORPH}`,
    choices: [
      plusOne(['int']),
      {
        id: 'specialization',
        kind: 'option',
        count: 1,
        label: 'Illithid Specialization',
        options: [
          {
            id: 'brain-seeking-tentacles',
            name: 'Brain-Seeking Tentacles',
            text: 'Once per turn, when you hit with an Unarmed Strike as part of the Attack action, you can use both its Damage and Grapple options. You can spend and roll a Psionic Energy Die: the target takes extra Psychic damage equal to the roll + your Intelligence modifier and subtracts half the roll (rounded up) from its save against the grapple. The die is not spent if this drops the target to 0 HP.',
          },
          {
            id: 'mind-flayer-spells',
            name: 'Mind Flayer Spells',
            text: 'Detect Thoughts, Levitate and Mind Blast are always prepared (Intelligence). Cast each by spending a Psionic Energy Die instead of a slot, or with slots.',
            grants: { spells: spInt('detect-thoughts', 'levitate', 'mind-blast') },
          },
        ],
      },
    ],
  },
];

export const FEATS_3: FeatDef[] = [...DRAGONMARKS, ...PLANAR_PACTS, ...DARK_GIFTS, ...WILD_TALENTS, ...VILLAINY, ...CEREMORPHOSIS];

/** Mechanic tags shown on each feat and used by filters (lower case; see Tagged in ../types). */
const TAGS: Record<string, string[]> = {
  'aberrant-dragonmark': ['damage', 'defense'],
  'mark-of-detection': ['detection'],
  'mark-of-finding': ['detection'],
  'mark-of-handling': ['social'],
  'mark-of-healing': ['healing'],
  'mark-of-hospitality': ['utility', 'social'],
  'mark-of-making': ['utility', 'buff'],
  'mark-of-passage': ['movement'],
  'mark-of-scribing': ['utility', 'social'],
  'mark-of-sentinel': ['defense'],
  'mark-of-shadow': ['utility'],
  'mark-of-storm': ['defense', 'damage'],
  'mark-of-warding': ['defense'],
  'greater-aberrant-mark': ['damage'],
  'greater-mark-of-detection': ['detection'],
  'greater-mark-of-finding': ['detection'],
  'greater-mark-of-handling': ['control'],
  'greater-mark-of-healing': ['healing'],
  'greater-mark-of-hospitality': ['healing', 'buff'],
  'greater-mark-of-making': ['buff'],
  'greater-mark-of-passage': ['movement'],
  'greater-mark-of-scribing': ['social'],
  'greater-mark-of-sentinel': ['defense', 'damage'],
  'greater-mark-of-shadow': ['utility'],
  'greater-mark-of-storm': ['movement'],
  'greater-mark-of-warding': ['defense', 'debuff'],
  'potent-dragonmark': ['utility'],
  'fey-pact': ['social'],
  'infernal-pact': ['defense', 'social'],
  'shadow-pact': ['utility'],
  'upper-planes-pact': ['defense', 'detection'],
  'elysium-diplomat': ['social', 'movement'],
  'fey-sentinel': ['defense', 'movement'],
  'fey-tormentor': ['debuff'],
  'infernal-bulwark': ['defense', 'damage'],
  'infernal-dragoon': ['control', 'buff'],
  'shadow-trapper': ['damage'],
  'shadow-weaver': ['control'],
  'ysgardian-warrior': ['damage'],
  'aberrant-anatomy': ['detection'],
  'echoing-soul': ['utility'],
  'gathered-whispers': ['defense', 'detection'],
  'living-shadow': ['utility'],
  'mist-walker': ['movement', 'defense'],
  'second-skin': ['shapechange'],
  'symbiotic-being': ['defense'],
  'touch-of-death': ['damage'],
  'watchers': ['detection'],
  'atmokinesis': ['damage'],
  'biokinesis': ['healing'],
  'clairsentience': ['detection'],
  'cryokinesis': ['damage', 'defense'],
  'empath': ['social'],
  'flesh-morpher': ['shapechange', 'movement'],
  'mind-whisperer': ['social'],
  'psi-trickster': ['social'],
  'psykineticist': ['movement', 'damage'],
  'pyrokinesis': ['damage'],
  'death-knight-initiate': ['damage'],
  'deathly-presence': ['control'],
  'dread-authority': ['control'],
  'harbinger-of-doom': ['debuff'],
  'unholy-steed': ['summon'],
  'death-knight-ascension': ['damage'],
  'lich-initiate': ['damage'],
  'arcane-restoration': ['utility'],
  'transfer-life': ['buff'],
  'undead-grasp': ['control', 'damage'],
  'lich-ascension': ['control'],
  'tadpole-host': ['damage'],
  'tadpoles-safeguard': ['defense'],
  'illithid-thrallmaker': ['social', 'control'],
  'ulitharids-might': ['damage'],
  'full-ceremorphosis': ['damage'],
};

for (const feat of FEATS_3) {
  if (TAGS[feat.id]) feat.tags = TAGS[feat.id];
}
