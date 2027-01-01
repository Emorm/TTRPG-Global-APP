/**
 * Martial subclasses from the Player's Handbook (2024) that the SRD lacks: Barbarian, Fighter, Monk
 * and Rogue. Text is our own short summary of the rules.
 */
import { ARTISANS_TOOLS } from '../srd/equipment';
import type { FeatureRoll, OptionDef, SubclassDef } from '../types';

/** Third-caster prepared spells by class level (Eldritch Knight, Arcane Trickster). */
const THIRD_CASTER_PREPARED = [0, 0, 3, 4, 4, 4, 5, 6, 6, 7, 8, 8, 9, 10, 10, 11, 11, 11, 12, 13];
/** Two cantrips from level 3, three from level 10. */
const THIRD_CASTER_CANTRIPS = [0, 0, 2, 2, 2, 2, 2, 2, 2, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3];

// ---------------------------------------------------------------------------------------------
// Barbarian

export const wildHeart: SubclassDef = {
  id: 'wild-heart',
  classId: 'barbarian',
  name: 'Path of the Wild Heart',
  source: 'phb2024',
  summary: 'A barbarian kin to beasts who takes on the bear, eagle or wolf when raging and speaks with animals.',
  features: [
    {
      id: 'animal-speaker',
      name: 'Animal Speaker',
      level: 3,
      text: 'You can cast Beast Sense and Speak with Animals, but only as Rituals, using Wisdom as your spellcasting ability.',
      grants: { spells: [{ id: 'beast-sense', ability: 'wis' }, { id: 'speak-with-animals', ability: 'wis' }] },
    },
    {
      id: 'rage-of-the-wilds',
      name: 'Rage of the Wilds',
      level: 3,
      text: 'Each time you enter your Rage, pick one. Bear: Resistance to every damage type except Force, Necrotic, Psychic and Radiant. Eagle: you can Dash and Disengage as part of the Bonus Action that starts the Rage, and as a Bonus Action on later turns while it lasts. Wolf: your allies have Advantage on attack rolls against enemies within 5 feet of you.',
    },
    {
      id: 'aspect-of-the-wilds',
      name: 'Aspect of the Wilds',
      level: 6,
      text: 'Choose one option; you can change it whenever you finish a Long Rest.',
      choices: [
        {
          id: 'aspect',
          kind: 'option',
          count: 1,
          options: [
            { id: 'owl', name: 'Owl', text: 'You gain Darkvision 60 feet, or 60 more feet if you already have it.', grants: { darkvision: 60 } },
            { id: 'panther', name: 'Panther', text: 'You gain a Climb Speed equal to your Speed.', grants: { senses: ['Climb Speed = Speed'] } },
            { id: 'salmon', name: 'Salmon', text: 'You gain a Swim Speed equal to your Speed.', grants: { senses: ['Swim Speed = Speed'] } },
          ],
        },
      ],
    },
    {
      id: 'nature-speaker',
      name: 'Nature Speaker',
      level: 10,
      text: 'You can cast Commune with Nature, but only as a Ritual, using Wisdom as your spellcasting ability.',
      grants: { spells: [{ id: 'commune-with-nature', ability: 'wis' }] },
    },
    {
      id: 'power-of-the-wilds',
      name: 'Power of the Wilds',
      level: 14,
      text: 'Each time you enter your Rage, pick one. Falcon: while you wear no armor you have a Fly Speed equal to your Speed. Lion: enemies within 5 feet of you have Disadvantage on attacks against anyone but you (or another Barbarian with this option). Ram: when you hit a Large or smaller creature with a melee attack, you can knock it Prone.',
    },
  ],
};

export const worldTree: SubclassDef = {
  id: 'world-tree',
  classId: 'barbarian',
  name: 'Path of the World Tree',
  source: 'phb2024',
  summary: 'A barbarian tied to the cosmic tree: rage brings shared vitality, grasping branches and leaps across space.',
  features: [
    {
      id: 'vitality-of-the-tree',
      name: 'Vitality of the Tree',
      level: 3,
      // Vitality Surge's own Temporary HP come with the Rage (barbarian.ts); this rolls Life-Giving Force's for an ally.
      roll: { dice: '{col:rage-damage}d6', kind: 'other', label: 'Life-Giving Force: Temporary HP for another creature' },
      text: 'When you enter your Rage, gain Temporary Hit Points equal to your Barbarian level. At the start of each of your turns while raging, another creature within 10 feet of you gains Temporary Hit Points equal to a roll of d6s numbering your Rage Damage bonus. These Temporary Hit Points vanish when the Rage ends.',
    },
    {
      id: 'branches-of-the-tree',
      name: 'Branches of the Tree',
      level: 6,
      activation: 'reaction',
      text: 'While raging, when a creature you can see starts its turn within 30 feet of you, take a Reaction to force a Strength save (DC 8 + STR modifier + Proficiency Bonus). On a failure it is teleported to an unoccupied space within 5 feet of you (or the nearest one you can see), and you can reduce its Speed to 0 until the end of the turn.',
    },
    {
      id: 'battering-roots',
      name: 'Battering Roots',
      level: 10,
      roll: { dice: '', kind: 'other', label: 'Push or Topple as well as its other mastery (Heavy or Versatile weapon, your turn; reach +10 ft)', onHit: { weapon: 'melee' } },
      text: 'On your turn, your reach is 10 feet longer with Melee weapons that have the Heavy or Versatile property. When you hit with such a weapon on your turn, you can apply its Push or Topple mastery in addition to another mastery property you use with it.',
    },
    {
      id: 'travel-along-the-tree',
      name: 'Travel along the Tree',
      level: 14,
      activation: 'bonus',
      text: 'When you enter your Rage, and as a Bonus Action while raging, teleport up to 60 feet to an unoccupied space you can see. Once per Rage you can make it 150 feet and bring up to six willing creatures within 10 feet of you, who arrive within 10 feet of your destination.',
    },
  ],
};

export const zealot: SubclassDef = {
  id: 'zealot',
  classId: 'barbarian',
  name: 'Path of the Zealot',
  source: 'phb2024',
  summary: 'A barbarian fuelled by a god: radiant or necrotic fury, divine healing, and a rage that defies death.',
  features: [
    {
      id: 'divine-fury',
      name: 'Divine Fury',
      level: 3,
      roll: { dice: '1d6+{at:3=1,4=2,6=3,8=4,10=5,12=6,14=7,16=8,18=9,20=10}', kind: 'damage', label: 'Necrotic or Radiant', onHit: { oncePerTurn: true, name: 'Divine Fury (while raging)', whileEffect: 'rage' } },
      text: 'On each of your turns while raging, the first creature you hit with a weapon or Unarmed Strike takes an extra 1d6 + half your Barbarian level (round down) damage, Necrotic or Radiant (your choice).',
    },
    {
      id: 'warrior-of-the-gods',
      name: 'Warrior of the Gods',
      level: 3,
      activation: 'bonus',
      uses: { count: [4, 4, 4, 4, 4, 5, 5, 5, 5, 5, 5, 6, 6, 6, 6, 6, 7, 7, 7, 7], recharge: 'long', pool: 'dice' },
      roll: { dice: '1d12', kind: 'heal' },
      text: 'You have a pool of d12s for healing: 4 dice, rising to 5 at Barbarian level 6, 6 at level 12 and 7 at level 17. As a Bonus Action, spend any number of them, roll, and regain that many Hit Points. The pool refills after a Long Rest.',
    },
    {
      id: 'fanatical-focus',
      name: 'Fanatical Focus',
      level: 6,
      text: 'Once per Rage, when you fail a saving throw, you can reroll it with a bonus equal to your Rage Damage bonus, and you must use the new roll.',
    },
    {
      id: 'zealous-presence',
      name: 'Zealous Presence',
      level: 10,
      activation: 'bonus',
      uses: { count: 1, recharge: 'long' },
      text: 'As a Bonus Action, give up to ten other creatures of your choice within 60 feet Advantage on attack rolls and saving throws until the start of your next turn. Once per Long Rest, or restore the use by spending a Rage use (no action).',
    },
    {
      id: 'rage-of-the-gods',
      name: 'Rage of the Gods',
      level: 14,
      uses: { count: 1, recharge: 'long' },
      text: 'When you enter your Rage, you can take a divine form for 1 minute or until you drop to 0 HP: you gain a Fly Speed equal to your Speed and can hover, you have Resistance to Necrotic, Psychic and Radiant damage, and when a creature within 30 feet would drop to 0 HP you can take a Reaction and spend a Rage use to set its HP to your Barbarian level instead. Once per Long Rest.',
    },
  ],
};

// ---------------------------------------------------------------------------------------------
// Fighter

const MANEUVER_LIST: OptionDef[] = [
  { id: 'ambush', name: 'Ambush', text: 'When you make a Dexterity (Stealth) check or roll Initiative, spend a die and add it to the roll, unless you are Incapacitated.' },
  {
    id: 'bait-and-switch',
    name: 'Bait and Switch',
    text: 'On your turn, spend a die and at least 5 feet of movement to swap places with a willing, non-Incapacitated creature within 5 feet, without provoking Opportunity Attacks. You or that creature adds the die roll to AC until the start of your next turn.',
  },
  {
    id: 'commanders-strike',
    name: "Commander's Strike",
    text: 'When you take the Attack action, give up one attack and spend a die: a willing creature who can see or hear you can use its Reaction to make one weapon attack or Unarmed Strike, adding the die to its damage.',
  },
  { id: 'commanding-presence', name: 'Commanding Presence', text: 'When you make a Charisma (Intimidation, Performance or Persuasion) check, spend a die and add it to the check.' },
  {
    id: 'disarming-attack',
    name: 'Disarming Attack',
    text: 'When you hit with an attack roll, spend a die and add it to the damage. The target makes a Strength save or drops one object you choose that it is holding, which lands in its space.',
  },
  {
    id: 'distracting-strike',
    name: 'Distracting Strike',
    text: 'When you hit with an attack roll, spend a die and add it to the damage. The next attack roll against that target by someone other than you, before your next turn starts, has Advantage.',
  },
  { id: 'evasive-footwork', name: 'Evasive Footwork', text: 'As a Bonus Action, spend a die to take the Disengage action and add the die roll to your AC until the start of your next turn.' },
  {
    id: 'feinting-attack',
    name: 'Feinting Attack',
    text: 'As a Bonus Action, spend a die and pick a creature within 5 feet: you have Advantage on your next attack roll against it this turn, and if it hits you add the die to the damage.',
  },
  {
    id: 'goading-attack',
    name: 'Goading Attack',
    text: 'When you hit with an attack roll, spend a die and add it to the damage. The target makes a Wisdom save or has Disadvantage on attacks against anyone but you until the end of your next turn.',
  },
  {
    id: 'lunging-attack',
    name: 'Lunging Attack',
    text: 'As a Bonus Action, spend a die and take the Dash action. If you move at least 5 feet straight toward a target right before hitting it with a melee attack this turn, add the die to the damage.',
  },
  {
    id: 'maneuvering-attack',
    name: 'Maneuvering Attack',
    text: 'When you hit with an attack roll, spend a die and add it to the damage. An ally who can see or hear you can use its Reaction to move up to half its Speed without provoking Opportunity Attacks from the target.',
  },
  {
    id: 'menacing-attack',
    name: 'Menacing Attack',
    text: 'When you hit with an attack roll, spend a die and add it to the damage. The target makes a Wisdom save or is Frightened of you until the end of your next turn.',
  },
  {
    id: 'parry',
    name: 'Parry',
    text: 'When a creature damages you with a melee attack roll, take a Reaction and spend a die to reduce the damage by the roll + your Strength or Dexterity modifier.',
  },
  { id: 'precision-attack', name: 'Precision Attack', text: 'When you miss with an attack roll, spend a die and add it to the roll, possibly turning the miss into a hit.' },
  {
    id: 'pushing-attack',
    name: 'Pushing Attack',
    text: 'When you hit with an attack roll, spend a die and add it to the damage. A Large or smaller target makes a Strength save or is pushed up to 15 feet straight away from you.',
  },
  {
    id: 'rally',
    name: 'Rally',
    text: 'As a Bonus Action, spend a die: an ally who can see or hear you gains Temporary Hit Points equal to the roll + half your Fighter level (round down).',
  },
  {
    id: 'riposte',
    name: 'Riposte',
    text: 'When a creature misses you with a melee attack roll, take a Reaction and spend a die to make a melee attack with a weapon or Unarmed Strike against it, adding the die to the damage on a hit.',
  },
  {
    id: 'sweeping-attack',
    name: 'Sweeping Attack',
    text: 'When you hit with a melee attack roll, spend a die and pick another creature within 5 feet of the target and within your reach. If the original roll would hit it, it takes damage equal to the die roll, of the same type.',
  },
  { id: 'tactical-assessment', name: 'Tactical Assessment', text: 'When you make an Intelligence (History or Investigation) or Wisdom (Insight) check, spend a die and add it to the check.' },
  {
    id: 'trip-attack',
    name: 'Trip Attack',
    text: 'When you hit with an attack roll, spend a die and add it to the damage. A Large or smaller target makes a Strength save or falls Prone.',
  },
];

/** Every maneuver spends a Superiority Die when used; some take a Bonus Action or a Reaction. */
const MANEUVER_ACTION: Record<string, 'bonus' | 'reaction'> = {
  'evasive-footwork': 'bonus',
  'feinting-attack': 'bonus',
  'lunging-attack': 'bonus',
  rally: 'bonus',
  parry: 'reaction',
  riposte: 'reaction',
};
/** Superiority Die size by Fighter level (d8, d10 at 10, d12 at 18). */
const SUPERIORITY_DIE = '{at:3=1d8,10=1d10,18=1d12}';
/** Maneuvers that add the die to the damage of the hit itself: offered on the attack rows, paid there. */
const ON_HIT_MANEUVERS: Record<string, NonNullable<FeatureRoll['onHit']>> = {
  'disarming-attack': { name: 'Disarming Attack' },
  'distracting-strike': { name: 'Distracting Strike' },
  'goading-attack': { name: 'Goading Attack' },
  'maneuvering-attack': { name: 'Maneuvering Attack' },
  'menacing-attack': { name: 'Menacing Attack' },
  'pushing-attack': { name: 'Pushing Attack' },
  'trip-attack': { name: 'Trip Attack' },
  'sweeping-attack': { name: 'Sweeping Attack', weapon: 'melee' },
};
/** What the die of every other maneuver is rolled for (the roll spends the die). */
const MANEUVER_ROLL: Record<string, FeatureRoll> = {
  ambush: { dice: SUPERIORITY_DIE, kind: 'other', label: 'Added to the Stealth check or Initiative' },
  'bait-and-switch': { dice: SUPERIORITY_DIE, kind: 'other', label: 'Added to AC' },
  'commanders-strike': { dice: SUPERIORITY_DIE, kind: 'damage', label: "Added to the ally's damage" },
  'commanding-presence': { dice: SUPERIORITY_DIE, kind: 'other', label: 'Added to the check' },
  'evasive-footwork': { dice: SUPERIORITY_DIE, kind: 'other', label: 'Added to AC' },
  'feinting-attack': { dice: SUPERIORITY_DIE, kind: 'damage', label: 'Added to the damage if the attack hits' },
  'lunging-attack': { dice: SUPERIORITY_DIE, kind: 'damage', label: 'Added to the damage of the melee hit' },
  parry: { dice: `${SUPERIORITY_DIE}+{mod:str|dex}`, kind: 'other', label: 'Damage prevented' },
  'precision-attack': { dice: SUPERIORITY_DIE, kind: 'other', label: 'Added to the attack roll' },
  rally: { dice: `${SUPERIORITY_DIE}+{half}`, kind: 'temp', label: 'Temporary Hit Points for an ally' },
  riposte: { dice: SUPERIORITY_DIE, kind: 'damage', label: 'Added to the damage if the attack hits' },
  'tactical-assessment': { dice: SUPERIORITY_DIE, kind: 'other', label: 'Added to the check' },
};
const maneuverRoll = (id: string): FeatureRoll | undefined => {
  const onHit = ON_HIT_MANEUVERS[id];
  return onHit ? { dice: SUPERIORITY_DIE, kind: 'damage', label: id === 'sweeping-attack' ? 'To a second creature' : undefined, onHit } : MANEUVER_ROLL[id];
};
const MANEUVERS: OptionDef[] = MANEUVER_LIST.map((m) => ({ ...m, activation: MANEUVER_ACTION[m.id], cost: { feature: 'combat-superiority' }, roll: maneuverRoll(m.id) }));

export const battleMaster: SubclassDef = {
  id: 'battle-master',
  classId: 'fighter',
  name: 'Battle Master',
  source: 'phb2024',
  summary: 'A student of tactics who fuels combat maneuvers with superiority dice.',
  features: [
    {
      id: 'combat-superiority',
      name: 'Combat Superiority',
      level: 3,
      uses: { count: [4, 4, 4, 4, 4, 4, 5, 5, 5, 5, 5, 5, 5, 5, 6, 6, 6, 6, 6, 6], recharge: 'short' },
      roll: { dice: SUPERIORITY_DIE, kind: 'other', label: 'Superiority Die' },
      text: 'You learn three maneuvers, fuelled by Superiority Dice (d8s): four dice, five at Fighter level 7 and six at level 15, all regained after a Short or Long Rest. Maneuver saves use DC 8 + STR or DEX modifier (your choice) + Proficiency Bonus. You can swap one maneuver whenever you gain a Fighter level; you use at most one maneuver per attack.',
      choices: [{ id: 'maneuvers', kind: 'option', count: 3, group: 'maneuvers', label: 'Choose 3 maneuvers', options: MANEUVERS }],
    },
    {
      id: 'student-of-war',
      name: 'Student of War',
      level: 3,
      text: "Gain proficiency with one kind of Artisan's Tools and one skill from the Fighter skill list.",
      choices: [
        { id: 'tool', kind: 'tool', count: 1, from: ARTISANS_TOOLS, label: "Artisan's Tools" },
        {
          id: 'skill',
          kind: 'skill',
          count: 1,
          from: ['acrobatics', 'animalHandling', 'athletics', 'history', 'insight', 'intimidation', 'persuasion', 'perception', 'survival'],
        },
      ],
    },
    {
      id: 'know-your-enemy',
      name: 'Know Your Enemy',
      level: 7,
      activation: 'bonus',
      uses: { count: 1, recharge: 'long' },
      text: 'As a Bonus Action, learn whether a creature you can see within 30 feet has any Immunities, Resistances or Vulnerabilities, and what they are. Once per Long Rest, or restore the use by spending a Superiority Die (no action).',
    },
    {
      id: 'additional-maneuvers-7',
      name: 'Additional Maneuvers',
      level: 7,
      text: 'You learn two more maneuvers and gain a fifth Superiority Die.',
      choices: [{ id: 'maneuvers', kind: 'option', count: 2, group: 'maneuvers', label: 'Choose 2 maneuvers', options: MANEUVERS }],
    },
    {
      id: 'improved-combat-superiority',
      name: 'Improved Combat Superiority',
      level: 10,
      text: 'Your Superiority Dice become d10s.',
    },
    {
      id: 'additional-maneuvers-10',
      name: 'Additional Maneuvers',
      level: 10,
      text: 'You learn two more maneuvers.',
      choices: [{ id: 'maneuvers', kind: 'option', count: 2, group: 'maneuvers', label: 'Choose 2 maneuvers', options: MANEUVERS }],
    },
    {
      id: 'relentless',
      name: 'Relentless',
      level: 15,
      roll: { dice: '1d8', kind: 'other', label: 'Free maneuver die (spends nothing)' },
      text: 'Once per turn, when you use a maneuver, you can roll a d8 and use it instead of spending a Superiority Die.',
    },
    {
      id: 'additional-maneuvers-15',
      name: 'Additional Maneuvers',
      level: 15,
      text: 'You learn two more maneuvers and gain a sixth Superiority Die.',
      choices: [{ id: 'maneuvers', kind: 'option', count: 2, group: 'maneuvers', label: 'Choose 2 maneuvers', options: MANEUVERS }],
    },
    {
      id: 'ultimate-combat-superiority',
      name: 'Ultimate Combat Superiority',
      level: 18,
      text: 'Your Superiority Dice become d12s.',
    },
  ],
};

export const eldritchKnight: SubclassDef = {
  id: 'eldritch-knight',
  classId: 'fighter',
  name: 'Eldritch Knight',
  source: 'phb2024',
  summary: 'A fighter who blends weapon skill with Wizard spells and a magically bonded weapon.',
  spellcasting: {
    kind: 'third',
    ability: 'int',
    list: 'wizard',
    fromLevel: 3,
    cantrips: THIRD_CASTER_CANTRIPS,
    prepared: THIRD_CASTER_PREPARED,
  },
  features: [
    {
      id: 'spellcasting',
      name: 'Spellcasting',
      level: 3,
      text: 'Cast Wizard spells using Intelligence, with an Arcane Focus as your focus. You know two Wizard cantrips (three at Fighter level 10) and prepare level 1+ Wizard spells as shown on your table; swap one prepared spell whenever you gain a Fighter level, and one cantrip at each Fighter level.',
    },
    {
      id: 'war-bond',
      name: 'War Bond',
      level: 3,
      activation: 'bonus',
      text: "Over a 1-hour ritual (during a Short Rest), bond with a weapon; you can have up to two bonded weapons. You can't be disarmed of a bonded weapon unless Incapacitated, and as a Bonus Action you can summon it to your hand if it is on the same plane.",
    },
    {
      id: 'war-magic',
      name: 'War Magic',
      level: 7,
      text: 'When you take the Attack action, you can replace one of the attacks with casting one of your Wizard cantrips that takes an action.',
    },
    {
      id: 'eldritch-strike',
      name: 'Eldritch Strike',
      level: 10,
      text: 'When you hit a creature with a weapon attack, it has Disadvantage on the next saving throw it makes against a spell you cast before the end of your next turn.',
    },
    {
      id: 'arcane-charge',
      name: 'Arcane Charge',
      level: 15,
      text: 'When you use Action Surge, you can teleport up to 30 feet to an unoccupied space you can see, before or after the extra action.',
    },
    {
      id: 'improved-war-magic',
      name: 'Improved War Magic',
      level: 18,
      text: 'When you take the Attack action, you can replace two of the attacks with casting one of your level 1 or 2 Wizard spells that takes an action.',
    },
  ],
};

export const psiWarrior: SubclassDef = {
  id: 'psi-warrior',
  classId: 'fighter',
  name: 'Psi Warrior',
  source: 'phb2024',
  summary: 'A fighter who channels psionic energy into shields of force, telekinetic strikes and flight.',
  features: [
    {
      id: 'psionic-power',
      name: 'Psionic Power',
      level: 3,
      uses: { count: [4, 4, 4, 4, 6, 6, 6, 6, 8, 8, 8, 8, 10, 10, 10, 10, 12, 12, 12, 12], recharge: 'long', shortRest: 1 },
      roll: { dice: '{at:3=1d6,5=1d8,11=1d10,17=1d12}+{mod:int}', kind: 'damage', label: 'Force', onHit: { oncePerTurn: true, spends: true, name: 'Psionic Strike' } },
      text: 'You have Psionic Energy Dice: 4d6 at Fighter level 3, 6d8 at 5, 8d8 at 9, 8d10 at 11, 10d10 at 13 and 12d12 at 17. Regain one after a Short Rest and all after a Long Rest. Protective Field (Reaction): when you or a creature within 30 feet takes damage, spend a die to reduce it by the roll + INT modifier (min 1). Psionic Strike: once per turn after you hit a target within 30 feet with a weapon, spend a die to add roll + INT modifier Force damage. Telekinetic Movement (Magic action): move a Large or smaller loose object or a willing creature within 30 feet up to 30 feet (or a Tiny object to or from your hand); once per Short or Long Rest, or spend a die.',
    },
    {
      id: 'protective-field',
      name: 'Protective Field',
      level: 3,
      activation: 'reaction',
      roll: { dice: '{at:3=1d6,5=1d8,11=1d10,17=1d12}+{mod:int}', kind: 'other', label: 'Damage prevented' },
      text: 'Part of Psionic Power. When you or a creature you can see within 30 feet takes damage, take a Reaction and spend one Psionic Energy Die: reduce the damage by the roll + your INT modifier (min 1).',
    },
    {
      id: 'telekinetic-movement',
      name: 'Telekinetic Movement',
      level: 3,
      activation: 'action',
      uses: { count: 1, recharge: 'short' },
      text: 'Part of Psionic Power. As a Magic action, move a Large or smaller loose object or a willing creature (not you) within 30 feet up to 30 feet, or move a Tiny object to or from your hand. Once per Short or Long Rest, or spend one Psionic Energy Die to use it again.',
    },
    {
      id: 'telekinetic-adept',
      name: 'Telekinetic Adept',
      level: 7,
      activation: 'bonus',
      uses: { count: 1, recharge: 'short' },
      text: 'Psi-Powered Leap: as a Bonus Action, gain a Fly Speed of twice your Speed until the end of the turn; once per Short or Long Rest, or spend one Psionic Energy Die to use it again. Telekinetic Thrust: when you deal Psionic Strike damage, the target makes a Strength save (DC 8 + INT modifier + Proficiency Bonus) or is knocked Prone or pushed up to 10 feet.',
    },
    {
      id: 'guarded-mind',
      name: 'Guarded Mind',
      level: 10,
      text: 'You have Resistance to Psychic damage. If you start your turn Charmed or Frightened, you can spend a Psionic Energy Die to end every effect on you causing those conditions.',
      grants: { resistances: ['psychic'] },
    },
    {
      id: 'bulwark-of-force',
      name: 'Bulwark of Force',
      level: 15,
      activation: 'bonus',
      uses: { count: 1, recharge: 'long' },
      text: 'As a Bonus Action, choose a number of creatures within 30 feet (you included) up to your INT modifier (min 1); each has Half Cover for 1 minute or until you are Incapacitated. Once per Long Rest, or spend a Psionic Energy Die to use it again.',
    },
    {
      id: 'telekinetic-master',
      name: 'Telekinetic Master',
      level: 18,
      uses: { count: 1, recharge: 'long' },
      text: 'You always have Telekinesis prepared (Intelligence is your casting ability). You can cast it without a spell slot or components once per Long Rest; spend a Psionic Energy Die to cast it this way again. While you concentrate on it, you can make one weapon attack or Unarmed Strike as a Bonus Action each turn.',
      grants: { spells: [{ id: 'telekinesis', ability: 'int', free: 'feature' }] },
    },
  ],
};

// ---------------------------------------------------------------------------------------------
// Monk

export const mercy: SubclassDef = {
  id: 'mercy',
  classId: 'monk',
  name: 'Warrior of Mercy',
  source: 'phb2024',
  summary: 'A masked healer whose touch can mend wounds or inflict them, and later even undo death.',
  features: [
    {
      id: 'hand-of-harm',
      name: 'Hand of Harm',
      level: 3,
      roll: { dice: '{col:martial-arts}+{mod:wis}', kind: 'damage', label: 'Necrotic', onHit: { weapon: 'unarmed', oncePerTurn: true, name: 'Hand of Harm (Unarmed Strike)' } },
      cost: { feature: 'monks-focus', amount: 1 },
      text: 'Once per turn when you hit with an Unarmed Strike and deal damage, spend 1 Focus Point to deal extra Necrotic damage equal to one roll of your Martial Arts die + your WIS modifier.',
    },
    {
      id: 'hand-of-healing',
      name: 'Hand of Healing',
      level: 3,
      activation: 'action',
      roll: { dice: '{col:martial-arts}+{mod:wis}', kind: 'heal', touch: true },
      cost: { feature: 'monks-focus', amount: 1, optional: true },
      text: 'As a Magic action, spend 1 Focus Point to touch a creature and restore Hit Points equal to one roll of your Martial Arts die + your WIS modifier. When you use Flurry of Blows, you can replace one of its Unarmed Strikes with this, with no Focus Point cost for the healing.',
    },
    {
      id: 'implements-of-mercy',
      name: 'Implements of Mercy',
      level: 3,
      text: 'You gain proficiency in Insight and Medicine and with the Herbalism Kit.',
      grants: { skills: ['insight', 'medicine'], tools: ['Herbalism Kit'] },
    },
    {
      id: 'physicians-touch',
      name: "Physician's Touch",
      level: 6,
      text: 'Hand of Harm can also make the target Poisoned until the end of your next turn. Hand of Healing can also end one of these conditions on the creature: Blinded, Deafened, Paralyzed, Poisoned or Stunned.',
    },
    {
      id: 'flurry-of-healing-and-harm',
      name: 'Flurry of Healing and Harm',
      level: 11,
      uses: { count: 'mod:wis', recharge: 'long' },
      text: 'When you use Flurry of Blows, you can replace each Unarmed Strike with a Hand of Healing at no Focus Point cost, and you can apply Hand of Harm to one strike without spending a Focus Point (still once per turn). You can use these free benefits a number of times equal to your WIS modifier (min 1) per Long Rest.',
    },
    {
      id: 'hand-of-ultimate-mercy',
      name: 'Hand of Ultimate Mercy',
      level: 17,
      activation: 'action',
      uses: { count: 1, recharge: 'long' },
      cost: { feature: 'monks-focus', amount: 5 },
      roll: { dice: '4d10+{mod:wis}', kind: 'other', label: 'Hit Points it returns with' },
      text: 'As a Magic action, touch the corpse of a creature that died in the last 24 hours and spend 5 Focus Points: it returns to life with 4d10 + your WIS modifier Hit Points, cured of the Blinded, Deafened, Paralyzed, Poisoned and Stunned conditions. Once per Long Rest.',
    },
  ],
};

export const shadowMonk: SubclassDef = {
  id: 'shadow-monk',
  classId: 'monk',
  name: 'Warrior of Shadow',
  source: 'phb2024',
  summary: 'A monk who wields darkness and illusion, stepping from shadow to shadow.',
  features: [
    {
      id: 'shadow-arts',
      name: 'Shadow Arts',
      level: 3,
      cost: { feature: 'monks-focus', amount: 1 },
      text: 'Darkness: spend 1 Focus Point to cast Darkness without components; you can see inside it, and at the start of each of your turns you can move its area to a point within 60 feet. You gain Darkvision 60 feet (or 60 more feet if you have it). You know the Minor Illusion cantrip, using Wisdom.',
      grants: { darkvision: 60, spells: [{ id: 'darkness', ability: 'wis', free: 'feature', noSlots: true }, { id: 'minor-illusion', ability: 'wis' }] },
    },
    {
      id: 'shadow-step',
      name: 'Shadow Step',
      level: 6,
      activation: 'bonus',
      text: 'While in Dim Light or Darkness, teleport as a Bonus Action up to 60 feet to an unoccupied space you can see that is also in Dim Light or Darkness. You then have Advantage on your next melee attack before the end of the turn.',
    },
    {
      id: 'improved-shadow-step',
      name: 'Improved Shadow Step',
      level: 11,
      cost: { feature: 'monks-focus', amount: 1, optional: true },
      text: 'You can spend 1 Focus Point to ignore the Dim Light or Darkness requirement of Shadow Step, and you can make an Unarmed Strike right after teleporting as part of the same Bonus Action.',
    },
    {
      id: 'cloak-of-shadows',
      name: 'Cloak of Shadows',
      level: 17,
      activation: 'action',
      text: 'As a Magic action while in Dim Light or Darkness, spend 3 Focus Points to shroud yourself for 1 minute (ends if you are Incapacitated or end your turn in Bright Light). While shrouded you are Invisible, can move through occupied spaces as Difficult Terrain (shunted out if you end a turn there), and can use Flurry of Blows without spending Focus Points.',
    },
  ],
};

export const elements: SubclassDef = {
  id: 'elements',
  classId: 'monk',
  name: 'Warrior of the Elements',
  source: 'phb2024',
  summary: 'A monk who channels acid, cold, fire, lightning and thunder through long-reaching strikes.',
  features: [
    {
      id: 'elemental-attunement',
      name: 'Elemental Attunement',
      level: 3,
      text: 'At the start of your turn, spend 1 Focus Point to become attuned for 10 minutes or until Incapacitated. Your Unarmed Strikes gain 10 feet of reach and can deal Acid, Cold, Fire, Lightning or Thunder damage; when they do, you can force a Strength save against your Focus save DC, moving the target up to 10 feet toward or away from you on a failure.',
    },
    {
      id: 'manipulate-elements',
      name: 'Manipulate Elements',
      level: 3,
      text: 'You know the Elementalism cantrip, using Wisdom as your spellcasting ability.',
      grants: { spells: [{ id: 'elementalism', ability: 'wis' }] },
    },
    {
      id: 'elemental-burst',
      name: 'Elemental Burst',
      level: 6,
      activation: 'action',
      roll: { dice: '{at:6=3d8,11=3d10,17=3d12}', kind: 'damage', label: 'Acid, Cold, Fire, Lightning or Thunder' },
      text: 'As a Magic action, spend 2 Focus Points to create a 20-foot-radius Sphere at a point within 120 feet, choosing Acid, Cold, Fire, Lightning or Thunder. Each creature in it makes a DEX save against your Focus save DC, taking three rolls of your Martial Arts die of that damage on a failure, or half on a success.',
    },
    {
      id: 'stride-of-the-elements',
      name: 'Stride of the Elements',
      level: 11,
      text: 'While Elemental Attunement is active, you have a Fly Speed and a Swim Speed equal to your Speed.',
    },
    {
      id: 'elemental-epitome',
      name: 'Elemental Epitome',
      level: 17,
      roll: { dice: '{col:martial-arts}', kind: 'damage', label: 'Same type as the strike', onHit: { weapon: 'unarmed', oncePerTurn: true, name: 'Empowered Strikes (attuned, Unarmed Strike)', whileEffect: 'elemental-attunement' } },
      text: 'While attuned: at the start of each turn pick Resistance to Acid, Cold, Fire, Lightning or Thunder; Step of the Wind adds 20 feet of Speed, and creatures you choose take one Martial Arts die of elemental damage when you move within 5 feet of them (once per turn each); and once per turn an Unarmed Strike hit deals an extra Martial Arts die of its damage type.',
    },
  ],
};

// ---------------------------------------------------------------------------------------------
// Rogue

export const arcaneTrickster: SubclassDef = {
  id: 'arcane-trickster',
  classId: 'rogue',
  name: 'Arcane Trickster',
  source: 'phb2024',
  summary: 'A rogue who adds Wizard spells and an invisible spectral hand to a thief’s tricks.',
  spellcasting: {
    kind: 'third',
    ability: 'int',
    list: 'wizard',
    fromLevel: 3,
    cantrips: THIRD_CASTER_CANTRIPS,
    prepared: THIRD_CASTER_PREPARED,
  },
  features: [
    {
      id: 'spellcasting',
      name: 'Spellcasting',
      level: 3,
      text: 'Cast Wizard spells using Intelligence, with an Arcane Focus as your focus. You know Mage Hand plus two other Wizard cantrips (three at Rogue level 10) and prepare level 1+ Wizard spells as shown on your table; swap one prepared spell whenever you gain a Rogue level, and one cantrip at each Rogue level.',
      grants: { spells: [{ id: 'mage-hand' }] },
    },
    {
      id: 'mage-hand-legerdemain',
      name: 'Mage Hand Legerdemain',
      level: 3,
      text: 'You can cast Mage Hand as a Bonus Action and make the hand Invisible. You can control it as a Bonus Action and make Dexterity (Sleight of Hand) checks through it.',
    },
    {
      id: 'magical-ambush',
      name: 'Magical Ambush',
      level: 9,
      text: 'If you are Invisible when you cast a spell on a creature, it has Disadvantage on saves against that spell this turn.',
    },
    {
      id: 'versatile-trickster',
      name: 'Versatile Trickster',
      level: 13,
      text: "When you use Cunning Strike's Trip option on a creature, you can also apply it to another creature within 5 feet of your spectral hand.",
    },
    {
      id: 'spell-thief',
      name: 'Spell Thief',
      level: 17,
      activation: 'reaction',
      uses: { count: 1, recharge: 'long' },
      text: 'Right after a creature casts a spell that targets you or includes you in its area, take a Reaction to force an INT save against your spell save DC. On a failure the spell has no effect on you, and if it is level 1+ and of a level you can cast, you have it prepared for 8 hours while the caster cannot cast it. Once per Long Rest.',
    },
  ],
};

export const assassin: SubclassDef = {
  id: 'assassin',
  classId: 'rogue',
  name: 'Assassin',
  source: 'phb2024',
  summary: 'A killer who strikes first and hardest, with poison, disguise and mimicry.',
  features: [
    {
      id: 'assassinate',
      name: 'Assassinate',
      grants: { mods: [{ target: 'initiative', value: 0, advantage: true }] },
      level: 3,
      text: "You have Advantage on Initiative rolls. In the first round of each combat, you have Advantage on attack rolls against any creature that hasn't taken a turn yet, and if your Sneak Attack hits that round, the target takes extra damage of the weapon's type equal to your Rogue level.",
    },
    {
      id: 'assassins-tools',
      name: "Assassin's Tools",
      level: 3,
      text: "You gain a Disguise Kit and a Poisoner's Kit and proficiency with both.",
      grants: { tools: ['Disguise Kit', "Poisoner's Kit"] },
    },
    {
      id: 'infiltration-expertise',
      name: 'Infiltration Expertise',
      level: 9,
      text: 'After studying a person for at least 1 hour, you can flawlessly mimic their speech, handwriting or both. Using Steady Aim no longer reduces your Speed to 0.',
    },
    {
      id: 'envenom-weapons',
      name: 'Envenom Weapons',
      level: 13,
      text: "When you use Cunning Strike's Poison option, a target that fails the save also takes 2d6 Poison damage, which ignores Resistance to Poison.",
    },
    {
      id: 'death-strike',
      name: 'Death Strike',
      level: 17,
      text: 'When your Sneak Attack hits in the first round of a combat, the target makes a CON save (DC 8 + DEX modifier + Proficiency Bonus) or the attack deals double damage to it.',
    },
  ],
};

export const soulknife: SubclassDef = {
  id: 'soulknife',
  classId: 'rogue',
  name: 'Soulknife',
  source: 'phb2024',
  summary: 'A psionic rogue who forms blades of psychic energy and speaks mind to mind.',
  features: [
    {
      id: 'psionic-power',
      name: 'Psionic Power',
      level: 3,
      uses: { count: [4, 4, 4, 4, 6, 6, 6, 6, 8, 8, 8, 8, 10, 10, 10, 10, 12, 12, 12, 12], recharge: 'long', pool: 'dice', shortRest: 1 },
      roll: { dice: '{at:3=1d6,5=1d8,11=1d10,17=1d12}', kind: 'other', label: 'Psionic Energy Die' },
      text: 'You have Psionic Energy Dice: 4d6 at Rogue level 3, 6d8 at 5, 8d8 at 9, 8d10 at 11, 10d10 at 13 and 12d12 at 17. Regain one after a Short Rest and all after a Long Rest. Psi-Bolstered Knack: when you fail a check with a skill or tool you are proficient with, roll a die and add it; the die is spent only if that succeeds. Psychic Whispers (Magic action): up to Proficiency Bonus creatures you can see can talk telepathically with you within 1 mile for a number of hours equal to a die roll; the first use after a Long Rest is free, later uses spend the die.',
    },
    {
      id: 'psychic-blades',
      name: 'Psychic Blades',
      level: 3,
      text: 'When you take the Attack action or make an Opportunity Attack, you can attack with a Psychic Blade from your free hand: a Simple Melee weapon with Finesse and Thrown (60/120), 1d6 Psychic + modifier, Vex mastery. It vanishes after the attack. Afterward you can attack with a second blade as a Bonus Action if your other hand is free (1d4 Psychic).',
    },
    {
      id: 'soul-blades',
      name: 'Soul Blades',
      level: 9,
      text: 'Homing Strikes: when you miss with a Psychic Blade, roll a Psionic Energy Die and add it to the attack roll; the die is spent only if the attack then hits. Psychic Teleportation (Bonus Action): spend a die, throw a blade at an unoccupied space up to 10 × the roll in feet away that you can see, and teleport there.',
    },
    {
      id: 'psychic-teleportation',
      name: 'Psychic Teleportation',
      level: 9,
      activation: 'bonus',
      roll: { dice: '{at:9=1d8,11=1d10,17=1d12}', kind: 'other', label: '× 10 feet' },
      text: 'Part of Soul Blades. As a Bonus Action, spend one Psionic Energy Die, roll it and throw a Psychic Blade at an unoccupied space you can see up to 10 × the roll in feet away; you teleport there and the blade vanishes.',
    },
    {
      id: 'psychic-veil',
      name: 'Psychic Veil',
      level: 13,
      activation: 'action',
      uses: { count: 1, recharge: 'long' },
      text: 'As a Magic action, become Invisible for 1 hour or until you dismiss it; it ends early right after you damage a creature or force it to make a save. Once per Long Rest, or spend a Psionic Energy Die to use it again.',
    },
    {
      id: 'rend-mind',
      name: 'Rend Mind',
      level: 17,
      uses: { count: 1, recharge: 'long' },
      text: 'When you deal Sneak Attack damage with a Psychic Blade, the target makes a WIS save (DC 8 + DEX modifier + Proficiency Bonus) or is Stunned for 1 minute, repeating the save at the end of each of its turns. Once per Long Rest, or spend three Psionic Energy Dice to use it again.',
    },
  ],
};

export const PHB_MARTIAL_SUBCLASSES: SubclassDef[] = [
  wildHeart,
  worldTree,
  zealot,
  battleMaster,
  eldritchKnight,
  psiWarrior,
  mercy,
  shadowMonk,
  elements,
  arcaneTrickster,
  assassin,
  soulknife,
];
