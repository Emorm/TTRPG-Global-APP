/**
 * 2014-era Unearthed Arcana (playtest) classes: the 2016 Revised Ranger (with its own conclaves, and
 * able to take the 2024 Ranger subclasses too) and the 2017 Mystic (psi points, disciplines and
 * talents, six Mystic Orders), plus the UA class feature variants that never reached print in the same
 * form. Source `ua2014`; ids end in `-ua2014`. All text is our own short summary.
 */
import type { ChoiceDef, ClassDef, FeatureDef, OptionDef, OptionalFeatureDef, SubclassDef } from '../types';
import { FIGHTING_STYLES_2014, FIGHTING_STYLES_TCE } from './classes-1';

const SOURCE = 'ua2014';

const asi = (level: number): FeatureDef => ({
  id: `asi-${level}`,
  name: 'Ability Score Improvement',
  level,
  text: 'Raise one ability score by 2 or two scores by 1 (max 20), or take a general feat you qualify for instead.',
  choices: [{ id: 'feat', kind: 'feat', count: 1, featCategories: ['general'] }],
});

// ---- Fighting Style options (PHB, TCE and UA) ----

const byId = (list: OptionDef[], ...ids: string[]): OptionDef[] => list.filter((o) => ids.includes(o.id));

const UA_STYLES: Record<string, OptionDef> = {
  closeQuarters: {
    id: 'close-quarters-shooter',
    name: 'Close Quarters Shooter (UA)',
    text: 'Being within 5 feet of a hostile creature gives your ranged attacks no Disadvantage, your ranged attacks ignore half and three-quarters cover against targets within 30 feet, and you get +1 to ranged attack rolls.',
  },
  mariner: {
    id: 'mariner',
    name: 'Mariner (UA)',
    text: 'While you wear no heavy armor and use no shield, you have a Swim Speed and a Climb Speed equal to your Speed and +1 AC.',
  },
  tunnelFighter: {
    id: 'tunnel-fighter',
    name: 'Tunnel Fighter (UA)',
    text: 'As a Bonus Action, take a defensive stance until the start of your next turn: you can make Opportunity Attacks without spending your Reaction, and you can use your Reaction to make a melee attack against a creature that moves more than 5 feet while within your reach.',
  },
  interceptionUa: {
    id: 'interception',
    name: 'Interception (UA)',
    text: 'While you wield a shield or a Simple or Martial weapon, when a creature you can see hits a target within 5 feet of you, use your Reaction to reduce that damage by 1d10 + your Proficiency Bonus (minimum 0).',
  },
  unarmedUa: {
    id: 'unarmed-fighting-ua',
    name: 'Unarmed Fighting (UA)',
    text: 'Your Unarmed Strikes deal 1d6 + STR bludgeoning damage (1d8 if you strike with both hands free). When you start a grapple, you can deal 1d4 bludgeoning damage to the creature, and again whenever you hit it with a melee attack until the grapple ends.',
  },
  thrownUa: {
    id: 'thrown-weapon-fighting-ua',
    name: 'Thrown Weapon Fighting (UA)',
    text: 'You can draw a Thrown weapon as part of the attack with it, and you deal +1 damage when you hit with a ranged attack using a thrown weapon.',
  },
  blindUa: {
    id: 'blind-fighting-ua',
    name: 'Blind Fighting (UA)',
    text: "Not seeing a creature doesn't give you Disadvantage on attack rolls against it, as long as it isn't hidden from you.",
  },
  druidicWarrior: {
    id: 'druidic-warrior',
    name: 'Druidic Warrior',
    text: 'Learn two Druid cantrips; they count as Ranger spells for you and use Wisdom. Each time you gain a Ranger level, you can swap one for another Druid cantrip.',
    choices: [{ id: 'cantrips', kind: 'cantrip', count: 2, spellList: 'druid' }],
  },
  blessedWarrior: {
    id: 'blessed-warrior',
    name: 'Blessed Warrior',
    text: 'Learn two Cleric cantrips; they count as Paladin spells for you and use Charisma. Each time you gain a Paladin level, you can swap one for another Cleric cantrip.',
    choices: [{ id: 'cantrips', kind: 'cantrip', count: 2, spellList: 'cleric' }],
  },
};

const styleChoice = (options: OptionDef[]): ChoiceDef[] => [
  { id: 'style', kind: 'option', count: 1, options, group: 'fighting-style', label: 'Choose a Fighting Style' },
];

const RANGER_BASE = byId(FIGHTING_STYLES_2014, 'archery', 'defense', 'dueling', 'two-weapon-fighting');
const PALADIN_BASE = byId(FIGHTING_STYLES_2014, 'defense', 'dueling', 'great-weapon-fighting', 'protection');

/** The Revised Ranger page lists the PHB four plus the UA styles of the time. */
const REVISED_RANGER_STYLES: OptionDef[] = [
  ...RANGER_BASE,
  UA_STYLES.closeQuarters,
  UA_STYLES.mariner,
  UA_STYLES.tunnelFighter,
  UA_STYLES.druidicWarrior,
  UA_STYLES.blindUa,
  UA_STYLES.interceptionUa,
  { ...byId(FIGHTING_STYLES_TCE, 'thrown-weapon-fighting')[0], name: 'Thrown Weapon Fighting (UA)' },
  UA_STYLES.unarmedUa,
];

// ---------------------------------------------------------------------------------------------
// Ranger (Revised, UA 2014)

const FAVORED_ENEMIES = ['Beasts', 'Fey', 'Humanoids', 'Monstrosities', 'Undead'];
const GREATER_ENEMIES = ['Aberrations', 'Celestials', 'Constructs', 'Dragons', 'Elementals', 'Fiends', 'Giants'];
const languageChoice: ChoiceDef = { id: 'language', kind: 'language', count: 1, label: 'A language (usually one your favored enemy speaks)' };

const rangerRevised: ClassDef = {
  id: 'ranger-revised-ua2014',
  name: 'Ranger (Revised, UA 2014)',
  source: SOURCE,
  summary: 'Playtest: the 2016 Revised Ranger, with a damage bonus against favored enemies, combat-ready Natural Explorer and Ranger Conclaves.',
  hitDie: 10,
  primary: ['dex', 'wis'],
  saves: ['str', 'dex'],
  skills: {
    count: 3,
    from: ['animalHandling', 'athletics', 'insight', 'investigation', 'nature', 'perception', 'stealth', 'survival'],
  },
  armor: ['light', 'medium', 'shields'],
  weapons: ['simple', 'martial'],
  multiclass: { requires: ['dex', 'wis'], armor: ['light', 'medium', 'shields'], weapons: ['simple', 'martial'], skills: 1 },
  spellcasting: {
    kind: 'half',
    ability: 'wis',
    list: 'ranger',
    fromLevel: 2,
    prepared: [0, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11],
  },
  subclassLevel: 3,
  subclassesFrom: 'ranger',
  features: [
    {
      id: 'favored-enemy',
      name: 'Favored Enemy',
      level: 1,
      // +2 damage against favored enemies, +4 from Greater Favored Enemy (level 6).
      roll: { dice: '{at:1=2,6=4}', kind: 'damage', onHit: { name: 'Favored Enemy (favored enemy target)' } },
      text: 'Choose a favored enemy type: Beasts, Fey, Humanoids, Monstrosities or Undead. You deal +2 damage with weapon attacks against creatures of that type, and you have Advantage on Wisdom (Survival) checks to track them and Intelligence checks to recall lore about them. You also learn one language of your choice.',
      choices: [
        {
          id: 'enemy',
          kind: 'option',
          count: 1,
          group: 'favored-enemy',
          label: 'Choose a favored enemy',
          options: FAVORED_ENEMIES.map((t) => ({ id: t.toLowerCase(), name: t, text: `${t} are your favored enemy.` })),
        },
        languageChoice,
      ],
    },
    {
      id: 'natural-explorer',
      name: 'Natural Explorer',
      level: 1,
      text: 'You ignore difficult terrain, have Advantage on Initiative rolls, and on your first turn of a combat you have Advantage on attack rolls against creatures that have not acted yet. Traveling 1+ hour in the wild: difficult terrain does not slow your group, it can only get lost by magic, you stay alert while doing other tasks, alone you can move stealthily at normal pace, you forage twice the food, and tracking tells you the exact number, sizes and timing of the creatures.',
    },
    {
      id: 'fighting-style',
      name: 'Fighting Style',
      level: 2,
      text: 'Choose a Fighting Style. You can never take the same style twice.',
      choices: styleChoice(REVISED_RANGER_STYLES),
    },
    {
      id: 'spellcasting',
      name: 'Spellcasting',
      level: 2,
      text: 'You cast Ranger spells using Wisdom. You know a set number of Ranger spells (Spells Known column: 2 at level 2, up to 11 at level 19), each of a level you have slots for; whenever you gain a Ranger level you can swap one known spell for another.',
    },
    {
      id: 'subclass',
      name: 'Ranger Conclave',
      level: 3,
      text: 'Choose a Ranger Conclave (Beast, Hunter or Deep Stalker) or a Ranger subclass. A conclave gives features at Ranger levels 3, 5, 7, 11 and 15.',
    },
    {
      id: 'primeval-awareness',
      name: 'Primeval Awareness',
      level: 3,
      activation: 'action',
      text: "As an action, you can convey simple ideas to a beast through sounds and gestures and read its mood: its emotional state, whether magic affects it, its immediate needs and what might stop it attacking (not usable on a beast you attacked in the last 10 minutes). By concentrating for 1 uninterrupted minute (as for a spell), you sense which of your favored enemies are within 5 miles, and each group's number, direction and distance.",
    },
    asi(4),
    {
      id: 'extra-attack',
      name: 'Extra Attack',
      level: 5,
      text: 'You can attack twice, instead of once, whenever you take the Attack action on your turn. (In the playtest this came from the Hunter and Deep Stalker conclaves; the Beast Conclave trades it for Coordinated Attack. The app grants it here so Ranger subclasses get it too.)',
    },
    {
      id: 'greater-favored-enemy',
      name: 'Greater Favored Enemy',
      level: 6,
      text: 'Choose a greater favored enemy: Aberrations, Celestials, Constructs, Dragons, Elementals, Fiends or Giants. You gain your Favored Enemy benefits against it (including one more language), your damage bonus against all your favored enemies becomes +4, and you have Advantage on saves against the spells and abilities of greater favored enemies.',
      choices: [
        {
          id: 'enemy',
          kind: 'option',
          count: 1,
          group: 'greater-favored-enemy',
          label: 'Choose a greater favored enemy',
          options: GREATER_ENEMIES.map((t) => ({ id: t.toLowerCase(), name: t, text: `${t} are your greater favored enemy.` })),
        },
        languageChoice,
      ],
    },
    asi(8),
    { id: 'fleet-of-foot', name: 'Fleet of Foot', level: 8, activation: 'bonus', text: 'You can take the Dash action as a Bonus Action on your turn.' },
    {
      id: 'hide-in-plain-sight',
      name: 'Hide in Plain Sight',
      level: 10,
      text: 'When you try to hide on your turn, you can choose not to move that turn. If you stay still, creatures trying to detect you take -10 to Wisdom (Perception) checks until the start of your next turn. Moving or falling Prone ends it, and anything that reveals you still does. If you are still hidden on your next turn, you can keep it going.',
    },
    asi(12),
    {
      id: 'vanish',
      name: 'Vanish',
      level: 14,
      activation: 'bonus',
      text: "You can Hide as a Bonus Action, and you can't be tracked by nonmagical means unless you choose to leave a trail.",
    },
    asi(16),
    {
      id: 'feral-senses',
      name: 'Feral Senses',
      level: 18,
      text: "Not seeing a creature doesn't give you Disadvantage on attacks against it, and you know where Invisible creatures within 30 feet are unless they hide from you or you are Blinded or Deafened.",
      grants: { senses: ['Feral Senses: no Disadvantage against unseen creatures; you sense Invisible creatures within 30 ft'] },
    },
    asi(19),
    {
      id: 'foe-slayer',
      name: 'Foe Slayer',
      level: 20,
      roll: { dice: '{mod:wis}', kind: 'damage', onHit: { oncePerTurn: true } },
      text: 'Once on each of your turns, add your Wisdom modifier to the attack roll or the damage roll of one of your attacks, before or after rolling but before the effects apply.',
    },
  ],
  equipment: {
    items: [
      { name: 'Scale Mail', weight: 45 },
      { name: 'Shortsword', quantity: 2, weight: 2 },
      { name: "Explorer's Pack", weight: 59 },
      { name: 'Longbow', weight: 2 },
      { name: 'Arrows', quantity: 20, weight: 0.05, kind: 'consumable' },
      { name: 'Quiver', weight: 1 },
    ],
    gold: 0,
    goldInstead: 125,
  },
};

// ---------------------------------------------------------------------------------------------
// Mystic (UA 2014, the 2017 version)

type DiscRow = [id: string, name: string, order: string, text: string];

/** Psionic disciplines: psychic focus benefit, then each option with its psi cost. */
const DISCIPLINE_ROWS: DiscRow[] = [
  // Avatar
  [
    'crown-of-despair',
    'Crown of Despair',
    'Avatar',
    'Focus: Advantage on Charisma (Intimidation). Crowned in Sorrow (1-7 psi): action, a creature within 60 ft makes a CHA save: 1d8 Psychic per point and no Reactions until its next turn (half damage on a success). Call to Inaction (2 psi; conc. 10 min): after 1 minute of talk, action: WIS save or it sits Incapacitated; ends if it or an ally it sees is attacked or hurt (charm-immune creatures succeed; a success goes unnoticed). Visions of Despair (3 psi, +1d6 per extra point): action, 60 ft, CHA save: 3d6 Psychic and Speed 0 until the end of its next turn (half on a success). Dolorous Mind (5 psi; conc. 1 min): action, 60 ft, CHA save or Incapacitated with Speed 0; it repeats the save at the end of each turn.',
  ],
  [
    'crown-of-disgust',
    'Crown of Disgust',
    'Avatar',
    'Focus: the ground within 5 ft of you is difficult terrain for enemies that can be Frightened. Eye of Horror (1-7 psi): action, 60 ft, CHA save: 1d6 Psychic per point and it cannot move closer to you until the end of its next turn (half damage on a success). Wall of Repulsion (3 psi; conc. 10 min): action, an invisible wall up to 30 ft long, 10 ft high and 1 ft thick within 60 ft; a creature trying to cross makes a WIS save or cannot until the start of its next turn. Visions of Disgust (5 psi; conc. 1 min): action, 60 ft, WIS save: 5d6 Psychic, then 1d6 Psychic per creature within 5 ft of it at the end of each of its turns (success: half the first damage only). World of Horror (7 psi; conc. 1 min): action, up to six creatures within 60 ft make CHA saves: 8d6 Psychic and Frightened (Speed 0, can only use actions to make melee attacks), repeating the save each turn (half damage on a success).',
  ],
  [
    'crown-of-rage',
    'Crown of Rage',
    'Avatar',
    'Focus: enemies within 5 ft of you have Disadvantage on melee attacks against anyone but you. Primal Fury (1-7 psi): action, 60 ft, CHA save: 1d6 Psychic per point and it uses its Reaction to move its Speed straight at its nearest enemy. Fighting Words (2 psi; conc. 10 min): after 1 minute of talk, action: WIS save or it attacks a creature you name when it next sees it, fighting for 5 rounds; ends early if others attack it. Mindless Courage (2 psi): bonus action, 60 ft, WIS save or until the end of your next turn it can only move toward the nearest enemy it sees. Punishing Fury (5 psi; conc. 1 min): bonus action, 60 ft, WIS save or whenever it makes a melee attack, creatures within 5 ft of it can use their Reaction to attack it. Charm-immune creatures resist all of these.',
  ],
  [
    'mantle-of-command',
    'Mantle of Command',
    'Avatar',
    'Focus: if you did not move on your turn, at its end you can use your Reaction to let an ally within 30 ft move half its Speed along a path you choose. Coordinated Movement (2 psi): bonus action, up to five allies within 60 ft can use their Reaction to move half their Speed along paths you choose. Commander’s Sight (2 psi; conc. 1 round): action, pick a creature within 60 ft; your allies have Advantage on attacks against it until your next turn. Command to Strike (3 psi): action, an ally within 60 ft uses its Reaction to take the Attack action against targets you pick. Strategic Mind (5 psi; conc. 1 min): action; allies within 60 ft can use a Bonus Action on their turn to Dash, Disengage or add 1d4 to every attack roll that turn. Overwhelming Attack (7 psi): action, up to five allies within 60 ft use their Reaction to take the Attack action against targets you pick.',
  ],
  [
    'mantle-of-courage',
    'Mantle of Courage',
    'Avatar',
    'Focus: you and allies within 10 ft who can see you have Advantage on saves against being Frightened. Incite Courage (2 psi): bonus action, end Frightened on up to six creatures within 60 ft. Aura of Victory (1-7 psi; conc. 10 min): bonus action; whenever an enemy you can see drops to 0 HP, you and allies within 30 ft gain Temporary HP equal to twice the points spent. Pillar of Confidence (6 psi; conc. 1 round): action, you and up to five creatures within 60 ft each gain one extra action before the end of your next turn, usable only for one weapon attack, Dash or Disengage.',
  ],
  [
    'mantle-of-fear',
    'Mantle of Fear',
    'Avatar',
    'Focus: Advantage on Charisma (Intimidation). Incite Fear (2 psi; conc. 1 min): action, 60 ft, WIS save or Frightened of you; it can resave when it ends a turn where it cannot see you. Unsettling Aura (3 psi; conc. 1 hr): bonus action; enemies within 60 ft that see you spend 1 extra foot for every foot they move toward you (fear-immune creatures ignore it). Incite Panic (5 psi; conc. 1 min): action, up to eight creatures within 90 ft that see you; at the start of each of their turns they make a WIS save or are Frightened until their next turn and you roll a die: odd, it moves half its Speed randomly and does nothing else; even, it makes one melee attack against a random creature in reach. Three successes end it.',
  ],
  [
    'mantle-of-fury',
    'Mantle of Fury',
    'Avatar',
    'Focus: in combat, you and allies who start their turn within 10 ft of you get +5 ft Speed that turn. Incite Fury (2 psi; conc. 1 min): bonus action, up to three allies within 60 ft (you can be one) add 1d4 to melee weapon damage rolls. Mindless Charge (2 psi): bonus action, up to three creatures within 60 ft can use their Reaction to move their Speed straight toward their nearest enemy. Aura of Bloodletting (3 psi; conc. 1 min): bonus action; you and every creature within 60 ft have Advantage on melee attack rolls. Overwhelming Fury (5 psi; conc. 1 min): action, 60 ft, CHA save or it can only use its actions to make melee attacks, repeating the save each turn.',
  ],
  [
    'mantle-of-joy',
    'Mantle of Joy',
    'Avatar',
    'Focus: Advantage on Charisma (Persuasion). Soothing Presence (1-7 psi): bonus action, up to three creatures within 60 ft gain 3 Temporary HP per point. Comforting Aura (2 psi; conc. 1 min): bonus action, up to three allies you can see (you can be one) add 1d4 to their saving throws. Aura of Jubilation (3 psi; conc. 1 min): bonus action; creatures within 60 ft that see you have Disadvantage on Perception and Investigation checks. Beacon of Recovery (5 psi): bonus action, you and up to five allies within 60 ft immediately repeat the save against every effect that allows one at the start or end of a turn.',
  ],
  // Awakened
  [
    'aura-sight',
    'Aura Sight',
    'Awakened',
    'Focus: Advantage on Wisdom (Insight). Assess Foe (2 psi): bonus action, learn the current HP, immunities, resistances and vulnerabilities of a creature you see. Read Moods (2 psi): bonus action, learn a one-word mood for up to six creatures you see. View Aura (3 psi; conc. 1 hr): action; while you can see the creature you know its HP, mood and whether magic or psionics affect it, and you have Advantage on Insight and Charisma checks against it. Perceive the Unseen (5 psi; conc. 1 min): bonus action, you see every creature, even hidden or Invisible ones, in any light.',
  ],
  [
    'intellect-fortress',
    'Intellect Fortress',
    'Awakened',
    'Focus: Resistance to Psychic damage. Psychic Backlash (2 psi): Reaction, give Disadvantage to an attack against you by an attacker you see; if it still hits, the attacker takes 2d10 Psychic. Psychic Parry (1-7 psi): Reaction when you make an INT, WIS or CHA save, +1 to it per point (after rolling, before the result). Psychic Redoubt (5 psi; conc. 10 min): action, any creatures you choose within 30 ft gain Resistance to Psychic damage and Advantage on INT, WIS and CHA saves.',
  ],
  [
    'mantle-of-awe',
    'Mantle of Awe',
    'Awakened',
    'Focus: bonus to Charisma checks equal to half your INT modifier (minimum +1). Charming Presence (1-7 psi): action, roll 2d8 per point; creatures within 30 ft, lowest HP maximum first (skipping Incapacitated, charm-immune and fighting creatures), are Charmed for 10 minutes while their HP maximum fits in the remaining total, seeing you as a friendly acquaintance. Center of Attention (2 psi; conc. 1 min): action, 60 ft, CHA save or every other creature is invisible to it; ends if it takes damage or loses sight and sound of you. Invoke Awe (7 psi; conc. 10 min): action, up to five creatures within 60 ft make an INT save or are Charmed: they obey your spoken commands short of obvious self-harm and only attack those they saw attack you or already hated; they resave each turn.',
  ],
  [
    'precognition',
    'Precognition',
    'Awakened',
    'Focus: Advantage on Initiative rolls. Precognitive Hunch (2 psi; conc. 1 min): bonus action, add 1d4 to your attack rolls, saves and ability checks. All-Around Sight (3 psi): Reaction when an attack hits you, give it Disadvantage, possibly making it miss. Danger Sense (5 psi; conc. 8 hr): action; you cannot be surprised, attacks against you cannot have Advantage, and you get +10 Initiative. Victory Before Battle (7 psi): when you roll Initiative, you and up to five creatures within 60 ft get +10 to it.',
  ],
  [
    'psychic-assault',
    'Psychic Assault',
    'Awakened',
    'Focus: +2 damage with psionic talents that deal Psychic damage. Psionic Blast (1-7 psi): action, a creature within 60 ft takes 1d8 Psychic per point (no save). Ego Whip (3 psi): action, 60 ft, INT save: 3d8 Psychic and on its next turn its action can only Dodge, Disengage or Hide (half damage on a success). Id Insinuation (5 psi): action, 60 ft, INT save: 5d8 Psychic and on its next turn its action can only Dodge or Attack (half on a success). Psychic Blast (6 psi, or 7 for +2d8): action, 60-ft cone, INT save, 8d8 Psychic, half on a success. Psychic Crush (7 psi): action, a 20-ft cube within 120 ft, INT save: 8d8 Psychic and Stunned until the end of your next turn (half on a success).',
  ],
  [
    'psychic-disruption',
    'Psychic Disruption',
    'Awakened',
    'Focus: Advantage on Charisma (Deception). Distracting Haze (1-7 psi; conc. 1 min): action, 60 ft, INT save: 1d10 Psychic per point and it cannot see beyond 10 ft until your concentration ends (half damage on a success). Daze (3 psi): action, 60 ft, INT save or Incapacitated until the end of your next turn or until it takes damage. Mind Storm (5 psi, +1d6 per extra point): action, a 20-ft-radius sphere within 60 ft, WIS save: 6d8 Psychic and Disadvantage on saves until the end of your next turn (half on a success).',
  ],
  [
    'psychic-inquisition',
    'Psychic Inquisition',
    'Awakened',
    'Focus: you know when a creature talking to you telepathically lies. Hammer of Inquisition (1-7 psi): action, 60 ft, INT save: 1d10 Psychic per point and Disadvantage on its next WIS save before the end of your next turn (half on a success). Forceful Query (2 psi): action, ask a yes-or-no question of a creature within 30 ft that sees and hears you; WIS save or it answers truthfully (charm-immune creatures are unaffected). Ransack Mind (5 psi; conc. 1 hr): probe a creature you see within 30 ft; at full duration it makes three INT saves, and 1/2/3 failures reveal its key memories of the last 12/24/48 hours. Phantom Idea (6 psi; conc. 1 hr): as Ransack Mind, but you plant a trivial or life-defining idea or memory that lasts 4/24/48 hours.',
  ],
  [
    'telepathic-contact',
    'Telepathic Contact',
    'Awakened',
    'Focus: your Telepathy reaches up to six creatures at once (you gain Telepathy while focused if you lack it). Exacting Query (2 psi), Occluded Mind (2 psi), Broken Will (5 psi): action, a creature you are in telepathic contact with makes an INT save or, respectively, truthfully answers one question, believes a statement of up to ten words about you or something it sees for 5 minutes, or lets you choose its movement and action on its next turn; on a success you cannot try it on that creature again until a Long Rest. Psychic Grip (6 psi; conc. 1 min): action, 60 ft, INT save or Paralyzed, resaving each turn; on a failed resave you can use your Reaction to move it half its Speed. Psychic Domination (7 psi; conc. 1 min): action, 60 ft, INT save or you control its actions and movement, resaving each turn. Charm-immune creatures resist all but Psychic Grip.',
  ],
  // Immortal
  [
    'adaptive-body',
    'Adaptive Body',
    'Immortal',
    'Focus: you need not eat, breathe or sleep, and 8 hours of light activity count as a Long Rest. Environmental Adaptation (2 psi): action, you or a creature you touch ignores extreme heat and cold (not the damage types) for 1 hour. Adaptive Shield (3 psi): Reaction when you take Acid, Cold, Fire, Lightning or Thunder damage, gain Resistance to that type, including the trigger, until the end of your next turn. Energy Adaptation (5 psi; conc. 1 hr): action, a creature you touch gains Resistance to one of those types. Energy Immunity (7 psi; conc. 1 hr): as Energy Adaptation, but Immunity.',
  ],
  [
    'bestial-form',
    'Bestial Form',
    'Immortal',
    'Focus: Advantage on Wisdom (Animal Handling). Bestial Claws (1-7 psi): make a melee weapon attack against a creature within 5 ft that deals 1d10 Slashing per point. Bestial Transformation (total of the traits picked): bonus action, for 1 hour (end it as a bonus action) gain any of: Amphibious (2) breathe water; Climbing (2) Climb Speed equal to your Speed; Flight (5) Fly Speed equal to your Speed; Keen Senses (2) Advantage on Perception checks; Perfect Senses (3) see Invisible things within 10 ft, even while Blinded; Swimming (2) Swim Speed equal to your Speed; Tough Hide (2) +2 AC.',
  ],
  [
    'brute-force',
    'Brute Force',
    'Immortal',
    'Focus: Advantage on Strength (Athletics). Brute Strike (1-7 psi): bonus action, your next melee hit this turn deals +1d6 per point of its damage type. Knock Back (1-7 psi): Reaction when you hit with a melee attack, STR save or the target is pushed 10 ft per point; if it strikes an object it stops and takes 1d6 Bludgeoning per point. Mighty Leap (1-7 psi): as part of your move, jump up to 20 ft per point in any direction. Feat of Strength (2 psi): bonus action, +5 to Strength checks until the end of your next turn.',
  ],
  [
    'celerity',
    'Celerity',
    'Immortal',
    'Focus: +10 ft walking Speed. Rapid Step (1-7 psi): bonus action, +10 ft walking Speed (and Climb and Swim Speed) per point this turn. Agile Defense (2 psi): bonus action, take the Dodge action. Blur of Motion (2 psi): action, you are Invisible while you move this turn. Surge of Speed (2 psi): bonus action, this turn you provoke no Opportunity Attacks and have a Climb Speed equal to your Speed. Surge of Action (5 psi): bonus action, Dash or make one weapon attack.',
  ],
  [
    'corrosive-metabolism',
    'Corrosive Metabolism',
    'Immortal',
    'Focus: Resistance to Acid and Poison damage. Corrosive Touch (1-7 psi): action, a creature in reach makes a DEX save, taking 1d10 Acid per point (half on a success). Venom Strike (1-7 psi): action, a creature within 30 ft makes a CON save: 1d6 Poison per point and Poisoned until the end of your next turn (half and not Poisoned on a success). Acid Spray (2 psi): Reaction when you take Piercing or Slashing damage, each creature within 5 ft takes 2d6 Acid. Breath of the Black Dragon (5 psi, +1d6 per extra point): 60-ft by 5-ft line, CON save, 6d6 Acid, half on a success. Breath of the Green Dragon (7 psi): 90-ft cone, CON save, 10d6 Poison, half on a success.',
  ],
  [
    'diminution',
    'Diminution',
    'Immortal',
    'Focus: Advantage on Dexterity (Stealth). Miniature Form (2 psi; conc. 10 min): bonus action, become Tiny: +5 to Stealth checks and you slip through 6-inch gaps without squeezing. Toppling Shift (2 psi): bonus action, a creature within 5 ft makes a STR save or falls Prone. Sudden Shift (5 psi): Reaction when an attack hits you, it misses instead and you move 5 ft without provoking Opportunity Attacks. Microscopic Form (7 psi; conc. 10 min): bonus action, shrink below Tiny: +10 Stealth, +5 AC, pass through 1-inch gaps, but no weapon attacks.',
  ],
  [
    'giant-growth',
    'Giant Growth',
    'Immortal',
    'Focus: your reach grows by 5 ft. Ogre Form (2 psi; conc. 1 min): bonus action, gain 10 Temporary HP; until concentration ends your melee weapon hits deal +1d4 Bludgeoning, your reach grows by 5 ft and you become Large if smaller. Giant Form (7 psi; conc. 1 min): as Ogre Form but 30 Temporary HP, +2d6 Bludgeoning, +10 ft reach and Huge size.',
  ],
  [
    'iron-durability',
    'Iron Durability',
    'Immortal',
    'Focus: +1 AC. Iron Hide (1-7 psi): Reaction when an attack hits you, +1 AC per point until the end of your next turn, including against that attack. Steel Hide (2 psi): bonus action, Resistance to Bludgeoning, Piercing and Slashing damage until the end of your next turn. Iron Resistance (7 psi; conc. 1 hr): action, Resistance to one of Bludgeoning, Piercing or Slashing damage.',
  ],
  [
    'psionic-restoration',
    'Psionic Restoration',
    'Immortal',
    'Focus: as a bonus action, touch a creature at 0 HP to stabilize it. Mend Wounds (1-7 psi): action, a creature you touch regains 1d8 HP per point. Restore Health (3 psi): action, touch a creature to end Blinded, Deafened, Paralyzed or Poisoned, or one disease. Restore Life (5 psi): action, touch a creature that died within the last minute; it returns with 1 HP (not if it died of old age or lacks vital parts). Restore Vigor (7 psi): action, touch a creature to undo reductions to one ability score, end one effect lowering its HP maximum, or remove one Exhaustion level.',
  ],
  [
    'psionic-weapon',
    'Psionic Weapon',
    'Immortal',
    'Focus: choose a held weapon or your Unarmed Strike; its damage becomes Psychic and magical (before Mystic level 6 you do not add STR or DEX to that damage). Ethereal Weapon (1 psi): bonus action; your next attack with it this turn needs no attack roll: the target makes a DEX save against your discipline DC, taking the normal damage and effects on a failure, or half damage and no effects on a success. Lethal Strike (1-7 psi): bonus action, your next hit with it this turn deals +1d10 Psychic per point. Augmented Weapon (5 psi; conc. 10 min): bonus action, a Simple or Martial weapon you touch becomes a +3 magic weapon.',
  ],
  // Nomad
  [
    'nomadic-arrow',
    'Nomadic Arrow',
    'Nomad',
    'Focus: your ranged weapon attacks ignore Disadvantage (a roll that would have had it cannot gain Advantage either). Speed Dart (1-7 psi): bonus action, your next hit this turn with a ranged weapon you hold deals +1d10 Psychic per point. Seeking Missile (2 psi): Reaction when you miss with a ranged weapon attack, roll the attack again. Faithful Archer (5 psi; conc. 1 min): bonus action, at the start of each of your turns you make an extra attack with that ranged weapon (no action); a thrown weapon returns to your hand after each attack.',
  ],
  [
    'nomadic-chameleon',
    'Nomadic Chameleon',
    'Nomad',
    'Focus: Advantage on Dexterity (Stealth). Chameleon (2 psi): action, try to hide even if you cannot normally; you stay hidden at the end of the turn only if you then meet the usual requirements. Step from Sight (3 psi, +1 per extra target within 60 ft; conc. 1 min): bonus action, the targets turn Invisible until your concentration ends or right after they affect a creature with an attack, spell or other ability. Enduring Invisibility (7 psi; conc. 1 min): bonus action, you are Invisible until your concentration ends.',
  ],
  [
    'nomadic-mind',
    'Nomadic Mind',
    'Nomad',
    'Focus: when you focus on this, gain proficiency in one skill or tool, or the ability to read and write one language, while focused. Wandering Mind (2-6 psi; conc. 10 min): after the full duration, gain proficiency for 1 hour in one skill per 2 points from Animal Handling, Arcana, History, Medicine, Nature, Performance, Religion and Survival. Find Creature (2 psi; conc. 1 hr): after the full duration, learn the general area (1 to 3 miles across) or plane where a specific creature is. Item Lore (3 psi; conc. 1 hr): staying within 5 ft of an item for the full duration gives you the effect of Identify on it. Psychic Speech (5 psi): action, for 1 hour you understand every language you hear or read, and anyone who knows a language understands you. Wandering Eye (6 psi; conc. 1 hr): action, an invisible sensor within 60 ft with normal sight and 60-ft Darkvision; as an action move it 30 ft, any distance on your plane, through 1-inch openings. Phasing Eye (7 psi; conc. 1 hr): as Wandering Eye, but it can pass through solid objects (the effect ends if it stops inside one).',
  ],
  [
    'nomadic-step',
    'Nomadic Step',
    'Nomad',
    'Focus: after you teleport on your turn, you get +10 ft walking Speed that turn (once per turn). Step of a Dozen Paces (1-7 psi): if you have not moved this turn, bonus action, teleport 20 ft per point to a space you see; your Speed is 0 for the rest of the turn. Nomadic Anchor (1 psi): action, place an invisible anchor within 120 ft for 8 hours; this discipline can teleport you to it instead, unseen, if it is in range. Defensive Step (2 psi): Reaction when hit, +4 AC against that attack, then teleport up to 10 ft. There and Back Again (2 psi): bonus action, teleport 20 ft and move up to half your Speed; at the end of your turn you can teleport back to where you started. Transposition (3 psi): if you have not moved, bonus action, swap places with an ally within 60 ft; your Speed becomes 0. Baleful Transposition (5 psi): action, a creature within 120 ft makes a WIS save or swaps places with you. Phantom Caravan (6 psi): action, you and up to six willing creatures within 60 ft teleport up to 1 mile to a spot you can see. Nomad’s Gate (7 psi; conc. 1 hr): action, link a 5-ft cube next to you with one within 1 mile you saw in the last 24 hours; entering either teleports a creature to the other.',
  ],
  [
    'third-eye',
    'Third Eye',
    'Nomad',
    'Focus: Darkvision 60 ft (or +10 ft if yours is already 60 ft or more). Tremorsense (2 psi; conc. 1 min): bonus action, Tremorsense 30 ft. Unwavering Eye (2 psi): bonus action, Advantage on Wisdom checks for 1 minute. Piercing Sight (3 psi; conc. 1 min): bonus action, see through objects up to 1 ft thick within 30 ft. Truesight (5 psi; conc. 1 min): bonus action, Truesight 30 ft.',
  ],
  // Wu Jen
  [
    'mastery-of-air',
    'Mastery of Air',
    'Wu Jen',
    'Focus: no falling damage, and you ignore difficult terrain while walking. Wind Step (1-7 psi): as part of your move, fly 20 ft per point; you fall if you end in the air. Wind Stream (1-7 psi): action, a 30-ft by 5-ft line, STR save: 1d8 Bludgeoning per point and Prone (half, not Prone on a success). Cloak of Air (3 psi; conc. 10 min): bonus action; attacks against you have Disadvantage, and when a creature you see misses you with a melee attack you can use your Reaction to make it repeat the attack against itself. Wind Form (5 psi; conc. 10 min): bonus action, Fly Speed 60 ft. Misty Form (6 psi; conc. 1 min): action, become mist: Resistance to Bludgeoning, Piercing and Slashing, you can only take the Dash action, and you pass through 1-inch openings. Animate Air (7 psi; conc. 1 hr): action, an Air Elemental obeying your commands appears within 120 ft.',
  ],
  [
    'mastery-of-fire',
    'Mastery of Fire',
    'Wu Jen',
    'Focus: Resistance to Fire damage and +2 to your damage rolls. Combustion (1-7 psi; conc. 1 min): action, a creature or object within 120 ft makes a CON save: 1d10 Fire per point and it burns for 1d6 Fire at the end of each of its turns until your concentration ends or an action douses it (half and no burning on a success). Rolling Flame (3 psi; conc. 1 min): action, a 20-ft cube of fire within 5 ft; creatures in it when it appears or ending a turn there take 5 Fire. Detonation (5 psi): action, a 20-ft-radius sphere within 120 ft, CON save: 7d6 Fire and Prone (half on a success). Fire Form (5 psi; conc. 1 min): bonus action, creatures ending their turn within 5 ft of you take 3d6 Fire. Animate Fire (7 psi; conc. 1 hr): action, a Fire Elemental obeying your commands appears within 120 ft.',
  ],
  [
    'mastery-of-force',
    'Mastery of Force',
    'Wu Jen',
    'Focus: Advantage on Strength checks. Push (1-7 psi): action, a creature within 60 ft makes a STR save: 1d8 Force per point and pushed 5 ft per point (half, no push on a success). Move (2-7 psi): action, move an unattended, unsecured object (up to 20 ft on a side) within 60 ft up to 60 ft; max weight 25/50/250/500/1,000 lb for 2/3/5/6/7 points; dropped on a creature, it deals 2d6/4d6/6d6/7d6/8d6 Bludgeoning unless the creature makes a DC 10 DEX save. Inertial Armor (2 psi): action, for 8 hours while unarmored your base AC is 14 + DEX and you resist Force damage. Telekinetic Barrier (3 psi; conc. 10 min): action, a clear wall 40 ft long, 10 ft high and 1 inch thick within 60 ft; each 10-ft section has AC 10 and 10 HP. Grasp (3 psi; conc. 1 min): action, a creature within 60 ft makes a STR save or is Grappled by you at up to 60 ft (escape is contested by your psionic ability + Proficiency Bonus, +1 per psi point you spend); while it is held, as an action: Crush (1-7 psi) 1d6 Bludgeoning per point, or Move (1-7 psi) 5 ft per point, even into the air.',
  ],
  [
    'mastery-of-ice',
    'Mastery of Ice',
    'Wu Jen',
    'Focus: Resistance to Cold damage. Ice Spike (1-7 psi): action, a creature within 120 ft makes a DEX save: 1d8 Cold per point and its Speed is halved until the start of your next turn (half damage on a success). Ice Sheet (2 psi): action, ground in a 20-ft radius within 60 ft ices over for 10 minutes: difficult terrain, and moving more than 10 ft on it needs a DEX save to avoid falling Prone (sliding down any slope). Frozen Sanctuary (3 psi): bonus action, gain 20 Temporary HP. Frozen Rain (5 psi, +1d6 per extra point; conc. 1 min): action, a 20-ft-radius sphere within 120 ft, CON save: 6d6 Cold and Speed 0 until concentration ends (an action and a STR (Athletics) check against your DC frees it; half damage on a success). Ice Barrier (6 psi; conc. 10 min): action, a wall of ice 60 ft long, 15 ft high and 1 ft thick within 60 ft; each 10-ft section has AC 12 and 30 HP, and a creature damaging it in melee takes that much Cold damage.',
  ],
  [
    'mastery-of-light-and-darkness',
    'Mastery of Light and Darkness',
    'Wu Jen',
    'Focus: darkness within 30 ft of you, magical or not, does not hinder your sight. Darkness (1-7 psi): action, magical darkness that blocks Darkvision fills a 10-ft radius per point around a point within 60 ft, suppressing light from spells of level 2 or lower. Light (2 psi; conc. 1 min): action, an object you touch sheds 20 ft of bright and 20 ft of dim light, or a creature you touch does so unless it makes a DEX save; a glowing creature cannot hide and attacks against it have Advantage. Shadow Beasts (3 psi; conc. 1 min): action, two Shadows obeying your commands appear within 60 ft. Radiant Beam (5 psi, +1d6 per extra point; conc. 1 min): action, a creature within 60 ft makes a DEX save: 6d6 Radiant and Blinded until concentration ends, resaving each turn (half and not Blinded on a success).',
  ],
  [
    'mastery-of-water',
    'Mastery of Water',
    'Wu Jen',
    'Focus: a Swim Speed equal to your walking Speed, and you can breathe underwater. Desiccate (1-7 psi): action, a creature within 60 ft makes a CON save, taking 1d10 Necrotic per point (half on a success). Watery Grasp (2 psi, +1d6 per extra point): action, a wave fills a 20-ft square that touches the space within 5 ft of you; STR save: 2d6 Bludgeoning, Prone and pulled up to 10 ft toward you (half damage only on a success). Water Whip (3 psi, +1d6 per extra point): action, a 60-ft by 5-ft line, STR save: 3d6 Bludgeoning and you can move it to any space touching the line (half on a success). Water Breathing (5 psi): action, you and up to ten willing creatures within 60 ft can breathe water for 24 hours. Water Sphere (6 psi; conc. 1 min): action, a creature within 60 ft makes a DEX save or is trapped in water: Speed halved, Disadvantage on its attacks, cannot see past 10 ft, and attacks against it also have Disadvantage; it resaves each turn. Animate Water (7 psi; conc. 1 hr): action, a Water Elemental obeying your commands appears within 120 ft.',
  ],
  [
    'mastery-of-weather',
    'Mastery of Weather',
    'Wu Jen',
    'Focus: Resistance to Lightning and Thunder damage. Cloud Steps (1-7 psi; conc. 10 min): action, a solid spiral stair of cloud fills a 10-ft square and rises 20 ft per point. Hungry Lightning (1-7 psi): action, a creature within 60 ft makes a DEX save (with Disadvantage in heavy armor), taking 1d8 Lightning per point (half on a success). Wall of Clouds (2 psi; conc. 10 min): action, a wall 60 ft long, 15 ft high and 1 ft thick within 60 ft that blocks sight but not movement. Whirlwind (2 psi): action, a 20-ft-radius sphere within 60 ft; each creature makes a STR save or takes 1d6 Bludgeoning and is moved to a space of your choice inside it; loose objects up to 100 lb also move. Lightning Leap (5 psi, +1d6 per extra point): action, a 60-ft by 5-ft line, DEX save, 6d6 Lightning (half on a success), then you can teleport to a space the line touched. Wall of Thunder (6 psi; conc. 10 min): action, a 60-ft by 15-ft wall, 1 ft thick, within 60 ft; moving through it costs double, and a creature entering it for the first time on a turn or starting there makes a STR save or takes 6d6 Thunder, is pushed 30 ft and falls Prone. Thunder Clap (7 psi): action, a 20-ft-radius sphere within 60 ft, CON save: 8d6 Thunder and Stunned until the end of your next turn (half on a success).',
  ],
  [
    'mastery-of-wood-and-earth',
    'Mastery of Wood and Earth',
    'Wu Jen',
    'Focus: +1 AC. Animate Weapon (1-7 psi): action, a one-handed melee weapon you hold flies at a creature within 30 ft and attacks it, using your discipline attack modifier for attack and damage, dealing +1d10 Force per point; it then returns to you. Warp Weapon (2 psi): action, a creature within 60 ft holding a nonmagical weapon makes a STR save or cannot attack with it until the end of your next turn. Warp Armor (3 psi): action, a creature within 60 ft wearing nonmagical armor makes a CON save or its AC becomes 10 + DEX until the end of your next turn. Wall of Wood (3 psi; conc. 1 hr): action, a wall 60 ft long, 15 ft high and 1 ft thick within 60 ft; each 5-ft section has AC 12 and 100 HP, and breaking one leaves a 5-ft hole. Armored Form (6 psi; conc. 1 min): bonus action, Resistance to Bludgeoning, Piercing and Slashing damage. Animate Earth (7 psi; conc. 1 hr): action, an Earth Elemental obeying your commands appears within 120 ft.',
  ],
];

const DISCIPLINES: OptionDef[] = DISCIPLINE_ROWS.map(([id, name, order, text]) => ({ id, name, text: `${order} discipline. ${text}` }));
const orderDisciplines = (order: string): OptionDef[] => DISCIPLINES.filter((d) => d.text.startsWith(`${order} discipline.`));

const TALENTS: OptionDef[] = [
  { id: 'beacon', name: 'Beacon', text: 'Bonus action: you shed bright light in a 20-ft radius and dim light 20 ft beyond, in any color, for 1 hour; end it as a bonus action.' },
  { id: 'blade-meld', name: 'Blade Meld', text: "Bonus action: a one-handed melee weapon you hold fuses to your hand for 1 minute; you can't drop it and it can't be taken from you." },
  { id: 'blind-spot', name: 'Blind Spot', text: 'Action: a creature you see within 120 ft makes a WIS save or you are invisible to it until the end of your next turn.' },
  {
    id: 'delusion',
    name: 'Delusion',
    text: 'Action: a creature you see within 60 ft alone perceives a sound (whisper to scream) or a still, non-reflective image fitting in a 5-ft cube, lasting 1 minute; the image vanishes if touched and affects sight only.',
  },
  {
    id: 'energy-beam',
    name: 'Energy Beam',
    text: 'Action: a creature you see within 90 ft makes a DEX save or takes 1d8 Acid, Cold, Fire, Lightning or Thunder damage (your pick). 2d8 at level 5, 3d8 at 11, 4d8 at 17.',
  },
  { id: 'light-step', name: 'Light Step', text: 'Bonus action: +10 ft walking Speed for the rest of your turn, and the first time you stand up this turn it costs no movement (if your Speed is above 0).' },
  {
    id: 'mind-meld',
    name: 'Mind Meld',
    text: 'Bonus action: talk telepathically with a willing creature (INT 2+) you see within 120 ft until the end of the turn, even without a shared language, and gain perfect recall of one memory it chooses.',
  },
  {
    id: 'mind-slam',
    name: 'Mind Slam',
    text: 'Action: a creature you see within 60 ft makes a CON save or takes 1d6 Force damage, and if it takes any and is Large or smaller it falls Prone. 2d6 at level 5, 3d6 at 11, 4d6 at 17.',
  },
  { id: 'mind-thrust', name: 'Mind Thrust', text: 'Action: a creature you see within 120 ft makes an INT save or takes 1d10 Psychic damage. 2d10 at level 5, 3d10 at 11, 4d10 at 17.' },
  { id: 'mystic-charm', name: 'Mystic Charm', text: 'Action: a humanoid you see within 120 ft makes a CHA save or is Charmed by you until the end of your next turn.' },
  {
    id: 'mystic-hand',
    name: 'Mystic Hand',
    text: 'Action: move or handle an unattended object of up to 10 lb within 30 ft, up to 30 ft in any direction (open an unlocked door, tip a mug); it drops at the end of your turn if left in the air.',
  },
  {
    id: 'psychic-hammer',
    name: 'Psychic Hammer',
    text: 'Action: a creature you see within 120 ft makes a STR save or takes 1d6 Force damage, and if it takes any and is Large or smaller you can move it up to 10 ft in a straight line (not upward unless it is already airborne or underwater). 2d6 at level 5, 3d6 at 11, 4d6 at 17.',
  },
];

const disciplineChoice = (count = 1): ChoiceDef => ({
  id: 'disciplines',
  kind: 'option',
  count,
  options: DISCIPLINES,
  group: 'disciplines',
  label: count === 1 ? 'Choose a psionic discipline' : `Choose ${count} psionic disciplines`,
});
const talentChoice: ChoiceDef = { id: 'talents', kind: 'option', count: 1, options: TALENTS, group: 'talents', label: 'Choose a psionic talent' };

const moreDisciplines = (level: number): FeatureDef => ({
  id: `disciplines-${level}`,
  name: 'Psionic Disciplines',
  level,
  text: 'Learn one more psionic discipline.',
  choices: [disciplineChoice()],
});
const moreTalents = (level: number): FeatureDef => ({
  id: `talents-${level}`,
  name: 'Psionic Talents',
  level,
  text: 'Learn one more psionic talent.',
  choices: [talentChoice],
});

const mystic: ClassDef = {
  id: 'mystic-ua2014',
  name: 'Mystic (UA 2014)',
  source: SOURCE,
  summary: 'Playtest: a psionic master who spends psi points on disciplines, knows at-will talents and follows a Mystic Order (2017 UA).',
  hitDie: 8,
  primary: ['int'],
  saves: ['int', 'wis'],
  skills: { count: 2, from: ['arcana', 'history', 'insight', 'medicine', 'nature', 'perception', 'religion'] },
  armor: ['light'],
  weapons: ['simple'],
  multiclass: { requires: ['int'], armor: ['light'], weapons: [] },
  subclassLevel: 1,
  columns: [
    { id: 'psi-points', name: 'Psi Points', values: [4, 6, 14, 17, 27, 32, 38, 44, 57, 64, 64, 64, 64, 64, 64, 64, 64, 71, 71, 71] },
    { id: 'psi-limit', name: 'Psi Limit', values: [2, 2, 3, 3, 5, 5, 6, 6, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7] },
    { id: 'talents', name: 'Talents Known', values: [1, 1, 2, 2, 2, 2, 2, 2, 2, 3, 3, 3, 3, 3, 3, 3, 4, 4, 4, 4] },
    { id: 'disciplines', name: 'Disciplines Known', values: [1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 5, 6, 6, 6, 7, 7, 7, 8, 8, 8] },
  ],
  features: [
    {
      id: 'psionics',
      name: 'Psionics',
      level: 1,
      text: 'Psionics is magic separate from spellcasting, with no components. You know psionic talents (minor at-will effects; Talents Known column) and psionic disciplines (Disciplines Known column). Whenever you gain a Mystic level you can swap one discipline for another. Intelligence is your psionic ability: discipline save DC = 8 + Proficiency Bonus + INT modifier; discipline attack = Proficiency Bonus + INT modifier. Discipline concentration works like spell concentration, and you cannot concentrate on a spell and a discipline at once.',
      choices: [disciplineChoice(), talentChoice],
    },
    {
      id: 'psi-points',
      name: 'Psi Points',
      level: 1,
      uses: { count: 'col:psi-points', recharge: 'long', pool: 'points' },
      text: 'You have a pool of psi points (Psi Points column) to fuel discipline options; talents cost none. You regain all of them on a Long Rest. You cannot spend more than your Psi Limit on one use of a discipline (2 at level 1, up to 7 from level 9).',
    },
    {
      id: 'psychic-focus',
      name: 'Psychic Focus',
      level: 1,
      activation: 'bonus',
      text: "As a Bonus Action, choose one discipline you know and gain its psychic focus benefit until you are Incapacitated or switch to another (one at a time). It doesn't stop you using other disciplines; talents have no focus.",
    },
    {
      id: 'subclass',
      name: 'Mystic Order',
      level: 1,
      text: 'Choose a Mystic Order: Avatar, Awakened, Immortal, Nomad, Soul Knife or Wu Jen. It gives features at Mystic levels 1, 3, 6 and 14.',
    },
    {
      id: 'mystical-recovery',
      name: 'Mystical Recovery',
      level: 2,
      activation: 'bonus',
      text: 'Right after you spend psi points on a discipline, you can take a Bonus Action to regain HP equal to the points spent.',
    },
    {
      id: 'telepathy',
      name: 'Telepathy',
      level: 2,
      text: 'You can speak telepathically to any creature you can see within 120 feet; it understands you if it knows at least one language or is telepathic.',
      grants: { senses: ['Telepathy 120 ft'] },
    },
    moreDisciplines(3),
    moreTalents(3),
    asi(4),
    {
      id: 'strength-of-mind',
      name: 'Strength of Mind',
      level: 4,
      text: 'When you finish a Short or Long Rest, you can trade your Wisdom saving throw proficiency for Strength, Dexterity, Constitution or Charisma until your next Short or Long Rest.',
    },
    moreDisciplines(5),
    moreDisciplines(7),
    asi(8),
    {
      id: 'potent-psionics',
      name: 'Potent Psionics',
      roll: { dice: '{at:1=1d8,14=2d8}', kind: 'damage', label: 'Psychic', onHit: { oncePerTurn: true } },
      level: 8,
      text: 'Once on each of your turns when you hit a creature with a weapon, deal an extra 1d8 Psychic damage (2d8 from level 14). You also add your Intelligence modifier to the damage of your psionic talents.',
    },
    moreDisciplines(9),
    moreTalents(10),
    {
      id: 'consumptive-power',
      name: 'Consumptive Power',
      level: 10,
      uses: { count: 1, recharge: 'long' },
      text: 'Once per Long Rest, pay a discipline’s psi cost with Hit Points instead. Your current HP and HP maximum both drop by that amount (it can’t be reduced), and the maximum returns on a Long Rest.',
    },
    {
      id: 'psionic-mastery',
      name: 'Psionic Mastery',
      level: 11,
      activation: 'action',
      uses: { count: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 4, 4], recharge: 'long' },
      text: 'As an action, gain 9 special psi points (11 from level 15) that can only be spent on disciplines used with an action or bonus action, and only these points can pay for them; unspent ones vanish on a Long Rest. You can concentrate on several disciplines paid with them at once (starting one ends other concentration; concentrating on anything else ends them). One use per Long Rest, two at 13, three at 15, four at 17.',
    },
    moreDisciplines(12),
    asi(12),
    { id: 'potent-psionics-14', name: 'Potent Psionics', level: 14, hidden: true, text: 'Potent Psionics now deals 2d8 Psychic damage.' },
    moreDisciplines(15),
    asi(16),
    moreTalents(17),
    moreDisciplines(18),
    asi(19),
    {
      id: 'psionic-body',
      name: 'Psionic Body',
      level: 20,
      text: 'You have Resistance to Bludgeoning, Piercing and Slashing damage, you stop aging, and you are immune to disease, Poison damage and the Poisoned condition. If you die, roll a d20: on 10+ you drop to 0 HP and fall Unconscious instead, then you and your gear vanish and reappear 1d3 days later at a spot of your choice on the plane where you died, with the benefits of a Long Rest.',
      grants: { resistances: ['bludgeoning', 'piercing', 'slashing'], immunities: ['poison'], conditionImmunities: ['poisoned'] },
    },
  ],
  equipment: {
    items: [
      { name: 'Spear', weight: 3 },
      { name: 'Leather Armor', weight: 10 },
      { name: 'Light Crossbow', weight: 5 },
      { name: 'Crossbow Bolts', quantity: 20, weight: 0.075, kind: 'consumable' },
      { name: "Scholar's Pack", weight: 10 },
    ],
    gold: 0,
    goldInstead: 125,
  },
};

export const UA_CLASSES_2014: ClassDef[] = [rangerRevised, mystic];

// ---------------------------------------------------------------------------------------------
// Revised Ranger conclaves

const RANGER_ID = 'ranger-revised-ua2014';

const beastConclave: SubclassDef = {
  id: 'beast-conclave-ua2014',
  classId: RANGER_ID,
  name: 'Beast Conclave (UA 2014)',
  source: SOURCE,
  summary: 'Playtest: a ranger bound by magic to a loyal animal companion that grows with them.',
  features: [
    {
      id: 'animal-companion',
      name: 'Animal Companion',
      level: 3,
      text: 'With 8 hours of work and 50 gp of rare herbs and fine food, you call an animal companion from the wild: usually an ape, black bear, boar, giant badger, giant weasel, mule, panther or wolf (the GM may pick by terrain). You have one at a time. If it dies, 8 hours and 25 gp let you give its spirit a new body, even with no remains; restoring an old companion sends the current one away.',
    },
    {
      id: 'companions-bond',
      name: "Companion's Bond",
      level: 3,
      text: 'Your companion loses Multiattack, obeys your commands and rolls its own Initiative (acting on its own if you are absent or Incapacitated). It uses your Proficiency Bonus and also adds it to its AC and damage rolls, is proficient in two skills you choose and in all saving throws, gains a Hit Die for every Ranger level after 3rd, and gets an Ability Score Improvement whenever you do. It shares your alignment and ideal, moves stealthily at normal pace with you, and benefits from your Favored Enemy and Greater Favored Enemy.',
    },
    {
      id: 'coordinated-attack',
      name: 'Coordinated Attack',
      level: 5,
      replaces: ['extra-attack'],
      text: 'When you take the Attack action on your turn, your companion can use its Reaction to make a melee attack if it can see you. (Beast Conclave rangers get this instead of Extra Attack.)',
    },
    { id: 'beasts-defense', name: "Beast's Defense", level: 7, text: 'While your companion can see you, it has Advantage on all saving throws.' },
    {
      id: 'storm-of-claws-and-fangs',
      name: 'Storm of Claws and Fangs',
      level: 11,
      text: 'Your companion can use its action to make a melee attack, with a separate roll, against each creature of its choice within 5 feet of it.',
    },
    {
      id: 'superior-beasts-defense',
      name: "Superior Beast's Defense",
      level: 15,
      text: 'When an attacker your companion can see hits it, the companion can use its Reaction to halve the damage.',
    },
  ],
};

const hunterConclave: SubclassDef = {
  id: 'hunter-conclave-ua2014',
  classId: RANGER_ID,
  name: 'Hunter Conclave (UA 2014)',
  source: SOURCE,
  summary: 'Playtest: a weapon master who picks a hunting technique at each tier; Extra Attack at level 5.',
  features: [
    {
      id: 'hunters-prey',
      name: "Hunter's Prey",
      level: 3,
      text: 'Choose one technique.',
      choices: [
        {
          id: 'prey',
          kind: 'option',
          count: 1,
          options: [
            { id: 'colossus-slayer', roll: { dice: '1d8', kind: 'damage', onHit: { oncePerTurn: true } }, name: 'Colossus Slayer', text: 'Once per turn, a weapon hit deals an extra 1d8 damage to a creature that is below its HP maximum.' },
            { id: 'giant-killer', name: 'Giant Killer', text: 'When a Large or bigger creature you can see within 5 feet hits or misses you with an attack, you can use your Reaction to attack it right after.' },
            { id: 'horde-breaker', name: 'Horde Breaker', text: 'Once on each of your turns when you make a weapon attack, you can attack another creature within 5 feet of the first target and in range with the same weapon.' },
          ],
        },
      ],
    },
    {
      id: 'defensive-tactics',
      name: 'Defensive Tactics',
      level: 7,
      text: 'Choose one technique.',
      choices: [
        {
          id: 'defense',
          kind: 'option',
          count: 1,
          options: [
            { id: 'escape-the-horde', name: 'Escape the Horde', text: 'Opportunity Attacks against you have Disadvantage.' },
            { id: 'multiattack-defense', name: 'Multiattack Defense', text: "After a creature hits you with an attack, you get +4 AC against that creature's later attacks this turn." },
            { id: 'steel-will', name: 'Steel Will', text: 'You have Advantage on saves against being Frightened.' },
          ],
        },
      ],
    },
    {
      id: 'multiattack',
      name: 'Multiattack',
      level: 11,
      text: 'Choose one technique.',
      choices: [
        {
          id: 'multiattack',
          kind: 'option',
          count: 1,
          options: [
            { id: 'volley', name: 'Volley', text: 'As an action, make a ranged attack (separate roll, ammunition for each) against any number of creatures within 10 feet of a point you can see in range.' },
            { id: 'whirlwind-attack', name: 'Whirlwind Attack', text: 'As an action, make a melee attack (separate roll each) against any number of creatures within 5 feet of you.' },
          ],
        },
      ],
    },
    {
      id: 'superior-hunters-defense',
      name: "Superior Hunter's Defense",
      level: 15,
      text: 'Choose one technique.',
      choices: [
        {
          id: 'superior-defense',
          kind: 'option',
          count: 1,
          options: [
            { id: 'evasion', name: 'Evasion', text: 'When an effect lets you make a DEX save for half damage, you take none on a success and half on a failure.' },
            { id: 'stand-against-the-tide', name: 'Stand Against the Tide', text: 'When a hostile creature misses you with a melee attack, you can use your Reaction to make it repeat the attack against another creature of your choice (not itself).' },
            { id: 'uncanny-dodge', name: 'Uncanny Dodge', text: 'When an attacker you can see hits you, you can use your Reaction to halve the damage.' },
          ],
        },
      ],
    },
  ],
};

const deepStalkerSpells: [number, string, string][] = [
  [3, 'disguise-self', 'Disguise Self'],
  [5, 'rope-trick', 'Rope Trick'],
  [9, 'glyph-of-warding', 'Glyph of Warding'],
  [13, 'greater-invisibility', 'Greater Invisibility'],
  [17, 'seeming', 'Seeming'],
];

const deepStalkerConclave: SubclassDef = {
  id: 'deep-stalker-conclave-ua2014',
  classId: RANGER_ID,
  name: 'Deep Stalker Conclave (UA 2014)',
  source: SOURCE,
  summary: 'Playtest: an Underdark ambusher with long darkvision, shadow magic and relentless attacks; Extra Attack at level 5.',
  features: [
    {
      id: 'underdark-scout',
      name: 'Underdark Scout',
      level: 3,
      text: "On your first turn of a combat, your Speed rises by 10 feet and, if you take the Attack action, you make one extra attack. Creatures gain nothing from Darkvision when trying to spot you in darkness or dim light, or when the GM decides whether you can hide from them.",
    },
    {
      id: 'deep-stalker-magic',
      name: 'Deep Stalker Magic',
      level: 3,
      text: `You gain Darkvision 90 ft (if you already had Darkvision, its range grows by 30 ft instead). You also learn extra spells that count as Ranger spells but not against your Spells Known: ${deepStalkerSpells.map(([l, , n]) => `${n} (level ${l})`).join(', ')}.`,
      grants: { darkvision: 90, spells: [{ id: 'disguise-self' }] },
    },
    ...deepStalkerSpells.slice(1).map(([level, id, name]): FeatureDef => ({
      id: `deep-stalker-spells-${level}`,
      name: 'Deep Stalker Magic',
      level,
      hidden: true,
      text: `You learn ${name}.`,
      grants: { spells: [{ id }] },
    })),
    { id: 'iron-mind', name: 'Iron Mind', level: 7, text: 'You gain proficiency in Wisdom saving throws.', grants: { saves: ['wis'] } },
    { id: 'stalkers-flurry', name: "Stalker's Flurry", level: 11, text: 'Once on each of your turns when you miss with an attack, you can make another attack.' },
    {
      id: 'stalkers-dodge',
      name: "Stalker's Dodge",
      level: 15,
      activation: 'reaction',
      text: "When a creature attacks you without Advantage, you can use your Reaction to give the attack Disadvantage, before or after the roll but before the outcome is known.",
    },
  ],
};

// ---------------------------------------------------------------------------------------------
// Mystic Orders

const MYSTIC_ID = 'mystic-ua2014';

const bonusDisciplines = (order: string): FeatureDef => ({
  id: 'bonus-disciplines',
  name: 'Bonus Disciplines',
  level: 1,
  text: `Learn two extra psionic disciplines from the ${order} disciplines. They don't count against your Disciplines Known.`,
  choices: [{ id: 'bonus-disciplines', kind: 'option', count: 2, options: orderDisciplines(order), group: 'disciplines', label: `Choose 2 ${order} disciplines` }],
});

const orderOfTheAvatar: SubclassDef = {
  id: 'order-of-the-avatar-ua2014',
  classId: MYSTIC_ID,
  name: 'Order of the Avatar (UA 2014)',
  source: SOURCE,
  summary: 'Playtest: a mystic who shapes emotions, inspiring allies and unnerving foes with auras.',
  features: [
    bonusDisciplines('Avatar'),
    { id: 'armor-training', name: 'Armor Training', level: 1, text: 'You gain proficiency with medium armor and shields.', grants: { armor: ['medium', 'shields'] } },
    { id: 'avatar-of-battle', name: 'Avatar of Battle', level: 3, text: 'While you are not Incapacitated, allies within 30 feet who can see you get +2 to Initiative rolls.' },
    {
      id: 'avatar-of-healing',
      name: 'Avatar of Healing',
      level: 6,
      text: 'While you are not Incapacitated, allies within 30 feet who can see you regain extra HP equal to your INT modifier (minimum 0) whenever a psionic discipline heals them.',
    },
    { id: 'avatar-of-speed', name: 'Avatar of Speed', level: 14, text: 'While you are not Incapacitated, allies within 30 feet who can see you can Dash as a Bonus Action.' },
  ],
};

const orderOfTheAwakened: SubclassDef = {
  id: 'order-of-the-awakened-ua2014',
  classId: MYSTIC_ID,
  name: 'Order of the Awakened (UA 2014)',
  source: SOURCE,
  summary: 'Playtest: a mystic of pure intellect who reads objects, bends minds and becomes a ghostly form.',
  features: [
    bonusDisciplines('Awakened'),
    {
      id: 'awakened-talent',
      name: 'Awakened Talent',
      level: 1,
      text: 'Gain proficiency in two of: Animal Handling, Deception, Insight, Intimidation, Investigation, Perception, Persuasion.',
      choices: [{ id: 'skills', kind: 'skill', count: 2, from: ['animalHandling', 'deception', 'insight', 'intimidation', 'investigation', 'perception', 'persuasion'] }],
    },
    {
      id: 'psionic-investigation',
      name: 'Psionic Investigation',
      level: 3,
      uses: { count: 1, recharge: 'short' },
      text: 'Hold an object and concentrate for 10 minutes: see the last creature that held it in the past 24 hours from its point of view, and see and hear events within 20 feet of it over the past hour. You can also leave a sensor in it for 24 hours; as an action you learn its distance and direction and see its surroundings until your next turn. Once per Short or Long Rest.',
    },
    {
      id: 'psionic-surge',
      name: 'Psionic Surge',
      level: 6,
      text: "Give a target Disadvantage on its save against one of your disciplines or talents; your psychic focus ends and you can't use it again until you finish a Short or Long Rest (not usable while your focus is unavailable).",
    },
    {
      id: 'spectral-form',
      name: 'Spectral Form',
      level: 14,
      activation: 'action',
      uses: { count: 1, recharge: 'long' },
      text: "As an action, become ghostly for 10 minutes (end it as an action): Resistance to all damage, half Speed, and you can move through creatures and objects but can't end your move inside them. Once per Long Rest.",
    },
  ],
};

const orderOfTheImmortal: SubclassDef = {
  id: 'order-of-the-immortal-ua2014',
  classId: MYSTIC_ID,
  name: 'Order of the Immortal (UA 2014)',
  source: SOURCE,
  summary: 'Playtest: a mystic who hardens body with psionics, notoriously hard to kill.',
  features: [
    bonusDisciplines('Immortal'),
    {
      id: 'immortal-durability',
      name: 'Immortal Durability',
      level: 1,
      text: 'Your HP maximum rises by 1 per Mystic level (the app counts character levels). Without armor or a shield, your base AC is 10 + DEX + CON.',
      grants: { hpPerLevel: 1, unarmoredAc: { abilities: ['con'], noShield: true } },
    },
    {
      id: 'psionic-resilience',
      name: 'Psionic Resilience',
      level: 3,
      text: 'At the start of each of your turns, if you have at least 1 HP, gain Temporary HP equal to your INT modifier (minimum 0).',
    },
    {
      id: 'surge-of-health',
      name: 'Surge of Health',
      level: 6,
      activation: 'reaction',
      text: "When you take damage, use your Reaction to halve it; your psychic focus ends and you can't use it again until you finish a Short or Long Rest (not usable while your focus is unavailable).",
    },
    {
      id: 'immortal-will',
      name: 'Immortal Will',
      level: 14,
      text: 'At the end of your turn while at 0 HP, you can spend 5 psi points to regain HP equal to your Mystic level + CON modifier.',
    },
  ],
};

const orderOfTheNomad: SubclassDef = {
  id: 'order-of-the-nomad-ua2014',
  classId: MYSTIC_ID,
  name: 'Order of the Nomad (UA 2014)',
  source: SOURCE,
  summary: 'Playtest: a wandering seeker of knowledge who borrows skills from the noosphere and teleports at will.',
  features: [
    bonusDisciplines('Nomad'),
    {
      id: 'breadth-of-knowledge',
      name: 'Breadth of Knowledge',
      level: 1,
      text: 'Each time you finish a Long Rest, gain two proficiencies until your next Long Rest: two skills, two tools or one of each; either can be a language instead.',
    },
    {
      id: 'memory-of-one-thousand-steps',
      name: 'Memory of One Thousand Steps',
      level: 3,
      activation: 'reaction',
      uses: { count: 1, recharge: 'short' },
      text: 'When an attack hits you, use your Reaction to teleport to an unoccupied space you occupied since the start of your last turn; the attack misses. Once per Short or Long Rest.',
    },
    { id: 'superior-teleportation', name: 'Superior Teleportation', level: 6, text: 'When a psionic discipline teleports you, you can add up to 10 feet to the distance.' },
    {
      id: 'effortless-journey',
      name: 'Effortless Journey',
      level: 14,
      text: 'Once on each of your turns, give up to 30 feet of movement to teleport that far to an unoccupied space you can see.',
    },
  ],
};

const orderOfTheSoulKnife: SubclassDef = {
  id: 'order-of-the-soul-knife-ua2014',
  classId: MYSTIC_ID,
  name: 'Order of the Soul Knife (UA 2014)',
  source: SOURCE,
  summary: 'Playtest: a mystic who forgoes extra disciplines to fight with blades of psychic energy.',
  features: [
    {
      id: 'martial-training',
      name: 'Martial Training',
      level: 1,
      text: 'You gain proficiency with medium armor and martial weapons.',
      grants: { armor: ['medium'], weapons: ['martial'] },
    },
    {
      id: 'soul-knife',
      name: 'Soul Knife',
      level: 1,
      activation: 'bonus',
      text: "As a Bonus Action, manifest psychic blades from both fists (you can't hold anything in those hands; dismiss them as a Bonus Action). They are martial melee weapons with Finesse and Light that deal 1d8 Psychic damage. As a Bonus Action you can also ready them to parry: +2 AC until the start of your next turn or until you are Incapacitated.",
    },
    {
      id: 'hone-the-blade',
      name: 'Hone the Blade',
      level: 3,
      text: 'Spend psi points to give your soul knives a bonus to attack and damage rolls for 10 minutes: 2 psi for +1, 5 psi for +2, 7 psi for +4.',
    },
    { id: 'consumptive-knife', name: 'Consumptive Knife', level: 6, text: 'Whenever you kill an enemy with a soul knife attack, you regain 2 psi points.' },
    {
      id: 'phantom-knife',
      name: 'Phantom Knife',
      level: 14,
      activation: 'action',
      text: "As an action, make one soul knife attack that treats the target's AC as 10.",
    },
  ],
};

const orderOfTheWuJen: SubclassDef = {
  id: 'order-of-the-wu-jen-ua2014',
  classId: MYSTIC_ID,
  name: 'Order of the Wu Jen (UA 2014)',
  source: SOURCE,
  summary: 'Playtest: a reclusive mystic who seizes the elements and rewrites reality, dabbling in wizardry.',
  features: [
    bonusDisciplines('Wu Jen'),
    {
      id: 'hermits-study',
      name: "Hermit's Study",
      level: 1,
      text: 'Gain proficiency in two of: Animal Handling, Arcana, History, Insight, Medicine, Nature, Perception, Religion, Survival.',
      choices: [
        {
          id: 'skills',
          kind: 'skill',
          count: 2,
          from: ['animalHandling', 'arcana', 'history', 'insight', 'medicine', 'nature', 'perception', 'religion', 'survival'],
        },
      ],
    },
    {
      id: 'elemental-attunement',
      name: 'Elemental Attunement',
      level: 3,
      text: "When a creature's resistance reduces a discipline's damage, you can spend 1 psi point to make that use ignore the resistance (not if it would push the cost above your Psi Limit).",
    },
    {
      id: 'arcane-dabbler',
      name: 'Arcane Dabbler',
      level: 6,
      activation: 'bonus',
      text: 'Learn three Wizard spells of levels 1-3; they are always prepared. As a Bonus Action, spend psi points (within your Psi Limit) to create a spell slot that lasts until used or a Long Rest: level 1 for 2, level 2 for 3, level 3 for 5, level 4 for 6, level 5 for 7. Each time you gain a Mystic level you can swap one of the spells.',
      choices: [{ id: 'spells', kind: 'spell', count: 3, spellList: 'wizard', maxSpellLevel: 3, alwaysPrepared: true, label: 'Choose 3 Wizard spells (levels 1-3)' }],
    },
    {
      id: 'elemental-mastery',
      name: 'Elemental Mastery',
      level: 14,
      activation: 'reaction',
      text: 'When you take damage of a type you resist, you can spend 2 psi points as a Reaction to take none of it and gain Immunity to that type until the end of your next turn.',
    },
  ],
};

export const UA_CLASS_SUBCLASSES_2014: SubclassDef[] = [
  beastConclave,
  hunterConclave,
  deepStalkerConclave,
  orderOfTheAvatar,
  orderOfTheAwakened,
  orderOfTheImmortal,
  orderOfTheNomad,
  orderOfTheSoulKnife,
  orderOfTheWuJen,
];

// ---------------------------------------------------------------------------------------------
// UA class feature variants for the 2014 classes (only the ones that differ from what Tasha's printed)

const ua = (classId: string) => ({ source: SOURCE, classId }) as const;

export const UA_CLASS_OPTIONALS_2014: OptionalFeatureDef[] = [
  {
    ...ua('fighter-2014'),
    id: 'fighter-2014-fighting-style-ua',
    name: 'Fighting Style (UA Options)',
    level: 1,
    replaces: ['fighting-style'],
    text: "Playtest: your Fighting Style list also includes Tasha's styles and the UA styles Close Quarters Shooter, Mariner and Tunnel Fighter.",
    choices: styleChoice([...FIGHTING_STYLES_2014, ...FIGHTING_STYLES_TCE, UA_STYLES.closeQuarters, UA_STYLES.mariner, UA_STYLES.tunnelFighter]),
  },
  {
    ...ua('paladin-2014'),
    id: 'paladin-2014-fighting-style-ua',
    name: 'Fighting Style (UA Options)',
    level: 2,
    replaces: ['fighting-style'],
    text: "Playtest: your Fighting Style list also includes Tasha's styles and the UA styles Close Quarters Shooter, Mariner, Thrown Weapon Fighting (UA, +1 damage), Tunnel Fighter and Unarmed Fighting (UA).",
    choices: styleChoice([
      ...PALADIN_BASE,
      UA_STYLES.blessedWarrior,
      ...byId(FIGHTING_STYLES_TCE, 'blind-fighting', 'interception'),
      UA_STYLES.closeQuarters,
      UA_STYLES.mariner,
      UA_STYLES.thrownUa,
      UA_STYLES.tunnelFighter,
      UA_STYLES.unarmedUa,
    ]),
  },
  {
    ...ua('ranger-2014'),
    id: 'ranger-2014-fighting-style-ua',
    name: 'Fighting Style (UA Options)',
    level: 2,
    replaces: ['fighting-style'],
    text: "Playtest: your Fighting Style list also includes Tasha's styles and the UA styles Close Quarters Shooter, Interception, Mariner, Tunnel Fighter and Unarmed Fighting (UA).",
    choices: styleChoice([
      ...RANGER_BASE,
      ...byId(FIGHTING_STYLES_TCE, 'blind-fighting', 'thrown-weapon-fighting'),
      UA_STYLES.druidicWarrior,
      UA_STYLES.closeQuarters,
      UA_STYLES.interceptionUa,
      UA_STYLES.mariner,
      UA_STYLES.tunnelFighter,
      UA_STYLES.unarmedUa,
    ]),
  },
  {
    ...ua('sorcerer-2014'),
    id: 'sorcerer-2014-seeking-spell-ua',
    name: 'Metamagic: Seeking Spell (UA)',
    level: 3,
    text: 'Playtest version of Seeking Spell, which you can learn as one of your Metamagic options (in place of another): when you cast a spell that uses a spell attack roll or forces a DEX save, spend 1 Sorcery Point to ignore half and three-quarters cover against its targets.',
  },
  {
    ...ua('warlock-2014'),
    id: 'warlock-2014-pact-of-the-star-chain',
    name: 'Pact of the Star Chain (UA)',
    level: 3,
    replaces: ['pact-boon'],
    uses: { count: 1, recharge: 'short' },
    text: 'Playtest Pact Boon for the Seeker patron (UA). Your patron gives you a chain of starlight: while you carry it you know Augury (not counted against spells known) and can cast it as a ritual, and once per Short or Long Rest you can gain Advantage on an Intelligence check. A lost chain is replaced with a 1-hour ceremony during a rest.',
    grants: { spells: [{ id: 'augury' }] },
  },
];
