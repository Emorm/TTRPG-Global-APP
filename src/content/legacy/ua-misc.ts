/**
 * 2014-era Unearthed Arcana (playtest) races, feats, backgrounds and spells, as listed on the 2014 wiki
 * (dnd5e.wikidot.com). One D&D / 2024 playtest material is not included.
 *
 * Playtest content: every entry has source 'ua2014', an id ending in `-ua2014` (so it never clashes with
 * the published version) and a name ending in "(UA 2014)". Summaries and texts open with "Playtest:".
 * Adapted like the rest of the 2014 content: races give no ability score increases or languages (the
 * 2024 background gives both), general feats need character level 4, backgrounds take the 2024 shape.
 * All text is our own short summary of the mechanics.
 */
import type { Ability, DamageType, Skill } from '../../rules/types';
import { ARTISANS_TOOLS, MUSICAL_INSTRUMENTS } from '../srd/equipment';
import type { BackgroundDef, ChoiceDef, FeatDef, FeatPrerequisite, FeatureDef, OptionDef, SpeciesDef, SpellDef, StartingItem } from '../types';

const SRC = 'ua2014';
const NO_ASI = 'No ability score increases or languages: in the 2024 rules your background gives both.';
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

// ───────────────────────────── Shared helpers ─────────────────────────────

const ALL: Ability[] = ['str', 'dex', 'con', 'int', 'wis', 'cha'];
const MENTAL: Ability[] = ['int', 'wis', 'cha'];
const ABILITY_NAMES: Record<Ability, string> = { str: 'STR', dex: 'DEX', con: 'CON', int: 'INT', wis: 'WIS', cha: 'CHA' };

/** INT, WIS or CHA as the casting ability for trait or feat spells. */
const SPELL_ABILITY: ChoiceDef = {
  id: 'spell-ability',
  kind: 'option',
  count: 1,
  label: 'Spellcasting ability for these spells',
  tr: { label: 'Bu büyüler için büyü yeteneği' },
  options: [
    { id: 'int', name: 'Intelligence', text: 'Use Intelligence.', tr: { name: 'Zekâ' } },
    { id: 'wis', name: 'Wisdom', text: 'Use Wisdom.', tr: { name: 'Bilgelik' } },
    { id: 'cha', name: 'Charisma', text: 'Use Charisma.', tr: { name: 'Karizma' } },
  ],
};

const trait = (id: string, name: string, text: string, extra: Partial<FeatureDef> = {}): FeatureDef => ({ id, name, level: 1, text, ...extra });
const darkvision = (range = 60): FeatureDef => trait(range > 60 ? 'superior-darkvision' : 'darkvision', range > 60 ? 'Superior Darkvision' : 'Darkvision', `Darkvision with a range of ${range} feet.`, { grants: { darkvision: range } });

// ───────────────────────────── Species ─────────────────────────────

/** 2014 elf traits shared by the Avariel and Grugach subraces. */
const ELF_2014: FeatureDef[] = [
  darkvision(60),
  trait('keen-senses', 'Keen Senses', 'You have proficiency in Perception.', { grants: { skills: ['perception'] } }),
  trait('fey-ancestry', 'Fey Ancestry', "Advantage on saving throws against being Charmed, and magic can't put you to sleep."),
  trait('trance', 'Trance', "You don't sleep; 4 hours of semiconscious meditation give you the benefit of 8 hours of sleep."),
];

/** UA Draconic Options dragonborn: shared breath weapon. */
const uaBreath = (area: string): FeatureDef =>
  trait('breath-weapon', 'Breath Weapon', `When you take the Attack action, you can swap one attack for a ${area} of your ancestry's damage type. Each creature there makes a DEX save (DC 8 + CON modifier + PB): 2d8 damage on a failure, half on a success. 3d8 at level 5, 4d8 at 11, 5d8 at 17. PB uses per Long Rest.`, {
    activation: 'action',
    uses: { count: 'pb', recharge: 'long' },
  });
const uaAncestry = (kind: string, dragons: [string, DamageType][]): FeatureDef =>
  trait(`${kind.toLowerCase()}-ancestry`, `${kind} Ancestry`, `Pick a ${kind.toLowerCase()} dragon ancestor: it sets the damage type of your Breath Weapon and Draconic Resistance.`, {
    choices: [
      {
        id: 'dragon',
        kind: 'option',
        count: 1,
        label: `${kind} Ancestry`,
        options: dragons.map(([name, type]) => ({ id: name.toLowerCase(), name: `${name} (${cap(type)})`, text: `${cap(type)} breath; Resistance to ${cap(type)}.`, grants: { resistances: [type] } })),
      },
    ],
  });
const draconicResistance = trait('draconic-resistance', 'Draconic Resistance', 'You have Resistance to the damage type of your ancestry.');

/** Monsters-of-the-Multiverse-style "cast once per Long Rest, or with slots" note. */
const ONCE_OR_SLOTS = 'Once per Long Rest without a slot, or with any spell slots you have.';

export const UA_SPECIES_2014: SpeciesDef[] = [
  // ── Unearthed Arcana lineage pages ──
  {
    id: 'autognome-ua2014',
    name: 'Autognome (UA 2014)',
    source: SRC,
    summary: `Playtest: a gnome-built mechanical person (Travelers of the Multiverse). ${NO_ASI}`,
    creatureType: 'Construct',
    sizes: ['small'],
    speed: 30,
    features: [
      trait('armored-casing', 'Armored Casing', 'Without armor, your base AC is 13 + DEX modifier.', { grants: { unarmoredAc: { abilities: [], base: 13 } } }),
      trait('built-for-success', 'Built for Success', 'After seeing the d20 (before the result), add a d4 to one of your attack rolls, ability checks or saving throws. PB uses per Long Rest.', { uses: { count: 'pb', recharge: 'long' } }),
      trait('mechanical-nature', 'Mechanical Nature', "Resistance to Poison, immunity to disease, and Advantage on saves against being Paralyzed or Poisoned. You don't need to eat, drink or breathe.", { grants: { resistances: ['poison'] } }),
      trait('sentrys-rest', "Sentry's Rest", 'You spend a Long Rest in an inactive state for at least 6 hours instead of sleeping; you look inert but are not unconscious.'),
      trait('specialized-design', 'Specialized Design', 'You gain proficiency with two tools of your choice.', { choices: [{ id: 'tools', kind: 'tool', count: 2 }] }),
      trait('true-life', 'True Life', 'When Mending is cast on you, you can spend and roll a Hit Die to regain that many HP + CON modifier (min 1). Cure Wounds, Healing Word and Spare the Dying work on you.'),
    ],
  },
  {
    id: 'giff-ua2014',
    name: 'Giff (UA 2014)',
    source: SRC,
    summary: `Playtest: big hippo-headed brawlers (Travelers of the Multiverse). ${NO_ASI}`,
    creatureType: 'Humanoid',
    sizes: ['medium'],
    speed: 30,
    features: [
      trait('swim', 'Swimmer', 'You have a Swim Speed equal to your walking Speed.', { grants: { senses: ['Swim Speed = Speed'] } }),
      trait('damage-dealer', 'Damage Dealer', 'Once per turn, when you roll a 1 on a damage die of a melee attack, you can reroll it and use the new roll.'),
      trait('hippo-build', 'Hippo Build', 'Advantage on STR checks and STR saving throws, and you count as one size larger for carrying capacity and the weight you can push, drag or lift.'),
    ],
  },
  {
    id: 'glitchling-ua2014',
    name: 'Glitchling (UA 2014)',
    source: SRC,
    summary: `Playtest: winged constructs of planar law (Wonders of the Multiverse). ${NO_ASI}`,
    creatureType: 'Construct',
    sizes: ['medium'],
    speed: 30,
    features: [
      trait('armored-plating', 'Armored Plating', 'Without armor, your base AC is 14 + DEX modifier.', { grants: { unarmoredAc: { abilities: [], base: 14 } } }),
      trait('balance-chaos', 'Balance Chaos', 'When you roll 9 or lower on the d20 of an attack roll or saving throw, you can treat it as a 10. PB uses per Long Rest.', { uses: { count: 'pb', recharge: 'long' } }),
      trait('living-construct', 'Living Construct', 'Cure Wounds, Healing Word, Mass Cure Wounds, Mass Healing Word and Spare the Dying work on you.'),
      trait('ordered-mind', 'Ordered Mind', 'Advantage on WIS (Insight) checks and on saves to avoid or end the Charmed condition.'),
      trait('vestigial-wings', 'Vestigial Wings', 'When you move, you can gain a Fly Speed equal to your walking Speed until the end of the turn; you fall if you end the turn in the air without support. PB uses per Long Rest.', { uses: { count: 'pb', recharge: 'long' } }),
    ],
  },
  {
    id: 'hadozee-ua2014',
    name: 'Hadozee (UA 2014)',
    source: SRC,
    summary: `Playtest: gliding simian folk (Travelers of the Multiverse). ${NO_ASI}`,
    creatureType: 'Humanoid',
    sizes: ['medium', 'small'],
    speed: 30,
    features: [
      trait('climber', 'Climber', 'You have a Climb Speed equal to your walking Speed.', { grants: { senses: ['Climb Speed = Speed'] } }),
      trait('dexterous-feet', 'Dexterous Feet', 'You can take the Use an Object action as a Bonus Action.', { activation: 'bonus' }),
      trait('glide', 'Glide', 'Unless Incapacitated or in Heavy armor, you can glide: when falling, move up to 5 feet sideways per foot you drop, and use your Reaction to take no fall damage.', { activation: 'reaction' }),
    ],
  },
  {
    id: 'kender-ua2014',
    name: 'Kender (UA 2014)',
    source: SRC,
    summary: `Playtest: fearless, curious little folk of Krynn, first draft (Heroes of Krynn). ${NO_ASI}`,
    creatureType: 'Humanoid',
    sizes: ['small'],
    speed: 30,
    features: [
      trait('brave', 'Brave', 'Advantage on saves to avoid or end the Frightened condition.'),
      trait('taunt', 'Taunt', 'Bonus Action: a creature within 60 ft that can hear and understand you makes a WIS save (DC 8 + PB + CHA modifier) or has Disadvantage on attack rolls until the start of your next turn. PB uses per Long Rest.', { activation: 'bonus', uses: { count: 'pb', recharge: 'long' } }),
      {
        id: 'kender-ace',
        name: 'Kender Ace',
        level: 3,
        activation: 'bonus',
        uses: { count: 'pb', recharge: 'long' },
        text: 'From character level 3, as a Bonus Action, reach into a container you carry and roll a d6 for a glimmering item that vanishes after 1 hour: 1 5d6 GP; 2 a Light simple weapon; 3 adventuring gear worth up to 1 GP and 1 lb; 4 a random trinket; 5 a crowbar or grappling hook; 6 a tool worth up to 10 GP.',
      },
    ],
  },
  {
    id: 'kender-revised-ua2014',
    name: 'Kender, Revised (UA 2014)',
    source: SRC,
    summary: `Playtest: fearless, curious little folk of Krynn, second draft (Heroes of Krynn Revisited). ${NO_ASI}`,
    creatureType: 'Humanoid',
    sizes: ['small'],
    speed: 30,
    features: [
      trait('fearless', 'Fearless', 'You are immune to the Frightened condition.', { grants: { conditionImmunities: ['frightened'] } }),
      trait('kender-curiosity', 'Kender Curiosity', 'Proficiency in Insight, Investigation, Sleight of Hand, Stealth or Survival.', {
        choices: [{ id: 'skill', kind: 'skill', count: 1, from: ['insight', 'investigation', 'sleightOfHand', 'stealth', 'survival'] }],
      }),
      trait('taunt', 'Taunt', 'Bonus Action: a creature within 60 ft that can hear and understand you makes a WIS save (DC 8 + PB + your INT, WIS or CHA modifier, chosen now) or has Disadvantage on attack rolls against anyone but you until the start of your next turn. PB uses per Long Rest.', {
        activation: 'bonus',
        uses: { count: 'pb', recharge: 'long' },
        choices: [{ ...SPELL_ABILITY, label: 'Ability for the Taunt DC' }],
      }),
    ],
  },
  {
    id: 'owlfolk-ua2014',
    name: 'Owlfolk (UA 2014)',
    source: SRC,
    summary: `Playtest: silent-winged owl people (Folk of the Feywild; later Owlin). ${NO_ASI}`,
    creatureType: 'Humanoid',
    sizes: ['medium', 'small'],
    speed: 30,
    features: [
      darkvision(90),
      trait('magic-sight', 'Magic Sight', 'You can cast Detect Magic as a ritual (INT, WIS or CHA is its ability), or normally with spell slots.', { grants: { spells: [{ id: 'detect-magic' }] }, choices: [SPELL_ABILITY] }),
      trait('nimble-flight', 'Nimble Flight', 'Fly Speed equal to your walking Speed. When you fall, you can use your Reaction for a DC 10 DEX save to stop and hover until the start of your next turn.', { grants: { senses: ['Fly Speed = Speed'] } }),
      trait('silent-feathers', 'Silent Feathers', 'You have proficiency in Stealth.', { grants: { skills: ['stealth'] } }),
    ],
  },
  {
    id: 'plasmoid-ua2014',
    name: 'Plasmoid (UA 2014)',
    source: SRC,
    summary: `Playtest: shapeless ooze folk (Travelers of the Multiverse). ${NO_ASI}`,
    creatureType: 'Ooze',
    sizes: ['medium', 'small'],
    speed: 30,
    features: [
      trait('amorphous', 'Amorphous', 'You can squeeze through a 1-inch gap if you wear and carry nothing, and you have Advantage on checks to start or escape a grapple.'),
      darkvision(60),
      trait('hold-breath', 'Hold Breath', 'You can hold your breath for 1 hour.'),
      trait('natural-resilience', 'Natural Resilience', 'Resistance to Acid and Poison, and Advantage on saves against being Poisoned.', { grants: { resistances: ['acid', 'poison'] } }),
      trait('shape-self', 'Shape Self', 'Unless Incapacitated, reshape freely (head, up to two arms and legs, or a limbless blob). As a Bonus Action, extend or absorb a pseudopod up to 10 ft long that can handle objects, open unlocked doors and containers, and lift up to 10 lb, but cannot attack or use magic items.', { activation: 'bonus' }),
    ],
  },
  {
    id: 'rabbitfolk-ua2014',
    name: 'Rabbitfolk (UA 2014)',
    source: SRC,
    summary: `Playtest: lucky, springy fey rabbits (Folk of the Feywild; later Harengon). ${NO_ASI}`,
    creatureType: 'Humanoid',
    sizes: ['medium', 'small'],
    speed: 30,
    features: [
      trait('hare-trigger', 'Hare-Trigger', 'Add your Proficiency Bonus to Initiative rolls.'),
      trait('leporine-senses', 'Leporine Senses', 'You have proficiency in Perception.', { grants: { skills: ['perception'] } }),
      trait('lucky-footwork', 'Lucky Footwork', 'When you fail a DEX save, use your Reaction to roll a d4 and add it, possibly turning it into a success.', { activation: 'reaction' }),
      trait('rabbit-hop', 'Rabbit Hop', 'Once on each of your turns after walking at least 5 feet, hop d12 feet in any direction without spending movement (not while your Speed is 0).'),
    ],
  },
  {
    id: 'revenant-ua2014',
    name: 'Revenant (UA 2014)',
    source: SRC,
    summary: `Playtest: risen from an unjust death to finish one task (Gothic Heroes). The UA applies it to any race; here it is built on the 2014 human. ${NO_ASI}`,
    creatureType: 'Humanoid',
    sizes: ['medium'],
    speed: 30,
    features: [
      trait('relentless-nature', 'Relentless Nature', 'The GM gives you a concrete goal tied to your death. Until it is done: you regain 1 HP at the start of your turn if below half your HP maximum; if you die you return to life 24 hours later (reforming within 1 mile if your body was destroyed, without destroyed gear); and you know the distance and direction to every creature tied to the goal on your plane. Once the goal is done you die for good and cannot be raised.'),
    ],
  },
  {
    id: 'thri-kreen-ua2014',
    name: 'Thri-kreen (UA 2014)',
    source: SRC,
    summary: `Playtest: four-armed insectile telepaths (Travelers of the Multiverse). ${NO_ASI}`,
    creatureType: 'Monstrosity',
    sizes: ['medium', 'small'],
    speed: 30,
    features: [
      trait('chameleon-carapace', 'Chameleon Carapace', 'Without armor, your base AC is 13 + DEX modifier. As an action, change color to match your surroundings for Advantage on DEX (Stealth) checks to hide there.', { grants: { unarmoredAc: { abilities: [], base: 13 } } }),
      darkvision(60),
      trait('secondary-arms', 'Secondary Arms', "Your two smaller arms work like normal arms, but they can wield only Light weapons and can't hold a shield."),
      trait('sleepless-revitalization', 'Sleepless Revitalization', "You don't need sleep and can stay conscious through a Long Rest, as long as you avoid strenuous activity."),
      trait('thri-kreen-telepathy', 'Thri-kreen Telepathy', 'You can link minds with any number of willing creatures you see within 120 ft that know a language; a link breaks beyond 120 ft, if either of you is Incapacitated, or at will.', { grants: { senses: ['Telepathy 120 ft (willing creatures)'] } }),
    ],
  },
  {
    id: 'viashino-ua2014',
    name: 'Viashino (UA 2014)',
    source: SRC,
    summary: `Playtest: fiery, quick-tempered lizard folk of Ravnica (Races of Ravnica). ${NO_ASI}`,
    creatureType: 'Humanoid',
    sizes: ['medium'],
    speed: 30,
    features: [
      trait('bite', 'Bite', 'Your bite is a natural weapon for Unarmed Strikes: 1d4 + STR modifier Piercing damage.', { grants: { unarmed: { die: '1d4' } } }),
      trait('lashing-tail', 'Lashing Tail', 'Right after a creature within 5 ft damages you with a melee attack, use your Reaction to make an Unarmed Strike with your bladed tail against it: 1d4 + STR modifier Slashing damage.', { activation: 'reaction' }),
      trait('wiry-frame', 'Wiry Frame', 'Proficiency in Acrobatics or Stealth.', { choices: [{ id: 'skill', kind: 'skill', count: 1, from: ['acrobatics', 'stealth'] }] }),
    ],
  },

  // ── UA versions shown on published lineage pages ──
  {
    id: 'changeling-ua2014',
    name: 'Changeling (UA 2014)',
    source: SRC,
    summary: `Playtest: shapeshifters of Eberron, early draft (Races of Eberron). ${NO_ASI}`,
    creatureType: 'Humanoid',
    sizes: ['medium'],
    speed: 30,
    features: [
      trait('change-appearance', 'Change Appearance', "As an action, take on a new look or return to your own: height, weight, face, voice, coloring and so on, even another species, but not another size or body shape, and not someone you've never seen. Your gear doesn't change, and you revert when you die. If someone grows suspicious, you have Advantage on Deception checks to keep the ruse.", { activation: 'action' }),
      trait('unsettling-visage', 'Unsettling Visage', 'When a creature you see attacks you, use your Reaction (before knowing the result) to give it Disadvantage. This reveals your nature to creatures within 30 ft who can see you. Once per Short or Long Rest.', { activation: 'reaction', uses: { count: 1, recharge: 'short' } }),
      trait('divergent-persona', 'Divergent Persona', 'You gain one tool proficiency and an alternate identity tied to it; while in that persona, your Proficiency Bonus is doubled for checks with that tool.', { choices: [{ id: 'tool', kind: 'tool', count: 1 }] }),
    ],
  },
  {
    id: 'kalashtar-ua2014',
    name: 'Kalashtar (UA 2014)',
    source: SRC,
    summary: `Playtest: humans bound to a dream spirit, early draft (Races of Eberron). ${NO_ASI}`,
    creatureType: 'Humanoid',
    sizes: ['medium'],
    speed: 30,
    features: [
      trait('dual-mind', 'Dual Mind', 'When you make a WIS saving throw, use your Reaction (before or after rolling, before effects) to gain Advantage on it.', { activation: 'reaction' }),
      trait('mental-discipline', 'Mental Discipline', 'You have Resistance to Psychic damage.', { grants: { resistances: ['psychic'] } }),
      trait('mind-link', 'Mind Link', 'You can speak telepathically to a creature you see within 60 ft that knows a language. As a Bonus Action while doing so, let it reply telepathically until the start of your next turn if it is within 60 ft and can see you.', { grants: { senses: ['Telepathy 60 ft'] } }),
      trait('psychic-glamour', 'Psychic Glamour', 'Pick Insight, Intimidation, Performance or Persuasion: you have Advantage on every check with that skill.', {
        choices: [
          {
            id: 'glamour',
            kind: 'option',
            count: 1,
            label: 'Psychic Glamour skill',
            options: (['insight', 'intimidation', 'performance', 'persuasion'] as const).map((s) => ({ id: s, name: cap(s), text: `Advantage on ${cap(s)} checks.` })),
          },
        ],
      }),
      trait('severed-from-dreams', 'Severed from Dreams', "You sleep but don't dream: you are immune to magic that needs you to dream (such as Dream), though not to magic that puts you to sleep."),
    ],
  },
  {
    id: 'warforged-ua2014',
    name: 'Warforged (UA 2014)',
    source: SRC,
    summary: `Playtest: living constructs built for war, Wayfinder's Guide draft with its three subraces. ${NO_ASI}`,
    creatureType: 'Humanoid',
    sizes: ['medium'],
    speed: 30,
    features: [
      trait('warforged-resilience', 'Warforged Resilience', "Advantage on saves against being Poisoned and Resistance to Poison; immune to disease; you don't eat, drink, breathe or sleep, suffer no Exhaustion from skipping rest, and magic can't put you to sleep.", { grants: { resistances: ['poison'] } }),
      trait('sentrys-rest', "Sentry's Rest", 'A Long Rest means at least 6 hours inactive and motionless instead of sleeping; you seem inert but stay conscious and aware.'),
      trait('integrated-protection', 'Integrated Protection', "Armor gives you no benefit (a shield still does). After each Long Rest pick a mode: Darkwood Core: AC 11 + DEX (+ PB if trained in Light armor). Composite Plating (needs Medium armor training): AC 13 + DEX (max 2) + PB. Heavy Plating (needs Heavy armor training): AC 16 + PB and Disadvantage on Stealth. The app's AC uses Darkwood Core without the PB; adjust for the other modes.", {
        grants: { unarmoredAc: { abilities: [], base: 11 } },
      }),
      trait('subrace', 'Warforged Subrace', 'Choose your design.', {
        choices: [
          {
            id: 'subrace',
            kind: 'option',
            count: 1,
            label: 'Warforged subrace',
            options: [
              {
                id: 'envoy',
                name: 'Envoy',
                text: 'Specialized Design: one skill and one tool of your choice. Integrated Tool: one tool you are proficient with is built into you; with hands free, your Proficiency Bonus is doubled for checks with it.',
                choices: [
                  { id: 'skill', kind: 'skill', count: 1 },
                  { id: 'tool', kind: 'tool', count: 1 },
                ],
              },
              { id: 'juggernaut', name: 'Juggernaut', text: 'Iron Fists: your Unarmed Strikes can deal 1d4 + STR modifier Bludgeoning. Powerful Build: you count as one size larger for carrying, pushing, dragging and lifting.', grants: { unarmed: { die: '1d4' } } },
              { id: 'skirmisher', name: 'Skirmisher', text: 'Swift: +5 feet walking Speed. Light Step: traveling alone for an hour or more, you can move stealthily at a normal pace.', grants: { speed: 5 } },
            ],
          },
        ],
      }),
    ],
  },
  {
    id: 'shifter-ua2014',
    name: 'Shifter (UA 2014)',
    source: SRC,
    summary: `Playtest: the UA Eberron shifter, with the Cliffwalk and Razorclaw subraces that were never published. ${NO_ASI}`,
    creatureType: 'Humanoid',
    sizes: ['medium'],
    speed: 30,
    features: [
      darkvision(60),
      trait('shifting', 'Shifting', 'As a Bonus Action, take on a bestial look for 1 minute (or until you die or revert as a Bonus Action), gaining Temporary HP equal to your level + CON modifier (min 1), plus your subrace benefit. Once per Short or Long Rest.', {
        activation: 'bonus',
        uses: { count: 1, recharge: 'short' },
      }),
      trait('subrace', 'Shifter Subrace', 'Choose your shifter heritage.', {
        choices: [
          {
            id: 'subrace',
            kind: 'option',
            count: 1,
            label: 'Shifter subrace',
            options: [
              { id: 'cliffwalk', name: 'Cliffwalk', text: 'While shifted, you have a Climb Speed of 30 feet.' },
              { id: 'razorclaw', name: 'Razorclaw', text: 'While shifted, you can make an Unarmed Strike as a Bonus Action; it can use DEX for attack and damage and deals Slashing damage.' },
            ],
          },
        ],
      }),
    ],
  },
  {
    id: 'chromatic-dragonborn-ua2014',
    name: 'Chromatic Dragonborn (UA 2014)',
    source: SRC,
    summary: `Playtest: dragonborn of chromatic dragon descent (Draconic Options). ${NO_ASI}`,
    creatureType: 'Humanoid',
    sizes: ['medium'],
    speed: 30,
    features: [
      uaAncestry('Chromatic', [['Black', 'acid'], ['Blue', 'lightning'], ['Green', 'poison'], ['Red', 'fire'], ['White', 'cold']]),
      uaBreath('30-foot line, 5 feet wide,'),
      draconicResistance,
      { id: 'chromatic-warding', name: 'Chromatic Warding', level: 3, activation: 'action', uses: { count: 1, recharge: 'long' }, text: 'From character level 3, as an action, become immune to your ancestry damage type for 10 minutes. Once per Long Rest.' },
    ],
  },
  {
    id: 'metallic-dragonborn-ua2014',
    name: 'Metallic Dragonborn (UA 2014)',
    source: SRC,
    summary: `Playtest: dragonborn of metallic dragon descent (Draconic Options). ${NO_ASI}`,
    creatureType: 'Humanoid',
    sizes: ['medium'],
    speed: 30,
    features: [
      uaAncestry('Metallic', [['Brass', 'fire'], ['Bronze', 'lightning'], ['Copper', 'acid'], ['Gold', 'fire'], ['Silver', 'cold']]),
      uaBreath('15-foot line, 5 feet wide,'),
      draconicResistance,
      { id: 'metallic-breath-weapon', name: 'Metallic Breath Weapon', level: 3, activation: 'action', uses: { count: 1, recharge: 'long' }, text: 'From character level 3, you can swap one attack of the Attack action for a 15-ft cone of gas (DC 8 + CON modifier + PB). Pick one: each creature passes a STR save or is pushed 20 ft away and knocked Prone; or each creature passes a CON save or is Incapacitated until the start of your next turn. Once per Long Rest.' },
    ],
  },
  {
    id: 'gem-dragonborn-ua2014',
    name: 'Gem Dragonborn (UA 2014)',
    source: SRC,
    summary: `Playtest: dragonborn of gem dragon descent (Draconic Options). ${NO_ASI}`,
    creatureType: 'Humanoid',
    sizes: ['medium'],
    speed: 30,
    features: [
      uaAncestry('Gem', [['Amethyst', 'force'], ['Crystal', 'radiant'], ['Emerald', 'psychic'], ['Sapphire', 'thunder'], ['Topaz', 'necrotic']]),
      uaBreath('15-foot line, 5 feet wide,'),
      draconicResistance,
      trait('psionic-mind', 'Psionic Mind', "You can speak telepathically to a creature you see within 30 ft that knows a language; it can't answer telepathically.", { grants: { senses: ['Telepathy 30 ft (one-way)'] } }),
      { id: 'gem-flight', name: 'Gem Flight', level: 3, activation: 'bonus', uses: { count: 1, recharge: 'long' }, text: 'From character level 3, as a Bonus Action, grow spectral gem wings for 1 minute: a Fly Speed equal to your walking Speed, and you can hover. Once per Long Rest.' },
    ],
  },
  {
    id: 'kobold-ua2014',
    name: 'Kobold (UA 2014)',
    source: SRC,
    summary: `Playtest: small dragon-blooded folk, early draft (Draconic Options). ${NO_ASI}`,
    creatureType: 'Humanoid',
    sizes: ['small'],
    speed: 30,
    features: [
      darkvision(60),
      trait('draconic-legacy', 'Draconic Legacy', 'Choose how your draconic connection shows.', {
        choices: [
          {
            id: 'legacy',
            kind: 'option',
            count: 1,
            label: 'Draconic legacy',
            options: [
              { id: 'fearless', name: 'Steadfast', text: 'Advantage on saves to avoid or end the Frightened condition.' },
              { id: 'cantrip', name: 'Draconic Magic', text: 'You learn one Sorcerer cantrip (INT, WIS or CHA is its ability).', choices: [{ id: 'cantrip', kind: 'cantrip', count: 1, spellList: 'sorcerer' }, SPELL_ABILITY] },
              { id: 'tail', name: 'Tail', text: 'Your tail is a natural weapon for Unarmed Strikes: 1d6 + STR modifier Bludgeoning.', grants: { unarmed: { die: '1d6' } } },
            ],
          },
        ],
      }),
      trait('draconic-roar', 'Draconic Roar', 'Bonus Action: roar at enemies within 10 ft. Until the end of your next turn, you and your allies have Advantage on attack rolls against those of them that heard it. PB uses per Long Rest.', { activation: 'bonus', uses: { count: 'pb', recharge: 'long' } }),
    ],
  },
  {
    id: 'hobgoblin-ua2014',
    name: 'Hobgoblin (UA 2014)',
    source: SRC,
    summary: `Playtest: fey-touched hobgoblins who thrive on reciprocity (Folk of the Feywild). ${NO_ASI}`,
    creatureType: 'Humanoid',
    sizes: ['medium'],
    speed: 30,
    features: [
      darkvision(60),
      trait('fey-ancestry', 'Fey Ancestry', 'Advantage on saves to avoid or end the Charmed condition.'),
      trait('fey-gift', 'Fey Gift', 'Take the Help action as a Bonus Action, PB times per Long Rest. From level 3, whenever you Help (action or Bonus Action) add one: Hospitality: you and the helped creature each gain 1d6 + PB Temporary HP. Passage: you both gain +10 ft walking Speed until the start of your next turn. Spite: until the start of your next turn, the first creature either of you hits with an attack has Disadvantage on its next attack roll within 1 minute.', {
        activation: 'bonus',
        uses: { count: 'pb', recharge: 'long' },
      }),
      trait('fortune-from-the-many', 'Fortune from the Many', 'When you miss an attack or fail an ability check or save, add +1 per ally you can see within 30 ft (max +5). PB uses per Long Rest.', { uses: { count: 'pb', recharge: 'long' } }),
    ],
  },
  {
    id: 'fairy-ua2014',
    name: 'Fairy (UA 2014)',
    source: SRC,
    summary: `Playtest: small winged fey folk, early draft (Folk of the Feywild). ${NO_ASI}`,
    creatureType: 'Fey',
    sizes: ['small'],
    speed: 30,
    features: [
      trait('fairy-flight', 'Fairy Flight', 'Magical Fly Speed equal to your walking Speed, and you can hover.', { grants: { senses: ['Fly Speed = Speed (hover)'] } }),
      trait('fairy-magic', 'Fairy Magic', `You know Druidcraft and Faerie Fire. Faerie Fire: ${ONCE_OR_SLOTS} INT, WIS or CHA is their ability.`, {
        grants: { spells: [{ id: 'druidcraft' }, { id: 'faerie-fire' }] },
        choices: [SPELL_ABILITY],
      }),
      trait('fey-passage', 'Fey Passage', 'You can squeeze through a space as narrow as 1 inch.'),
    ],
  },
  {
    id: 'dhampir-ua2014',
    name: 'Dhampir (UA 2014)',
    source: SRC,
    summary: `Playtest: half-vampiric hungerers, early draft (Gothic Lineages). ${NO_ASI}`,
    creatureType: 'Humanoid and Undead',
    sizes: ['medium', 'small'],
    speed: 35,
    features: [
      darkvision(60),
      trait('spider-climb', 'Spider Climb', 'Climb Speed equal to your walking Speed. From level 3 you can also move on walls and upside down on ceilings with your hands free.', { grants: { senses: ['Climb Speed = Speed'] } }),
      trait('vampiric-bite', 'Vampiric Bite', 'Your bite is a natural simple melee weapon you are proficient with: 1d4 Piercing, adding your CON modifier to attack and damage; Advantage while you have half your HP or less. On a hit against a creature that is not a Construct or Undead, PB times per Long Rest you can either heal HP equal to the damage, or add the damage as a bonus to your next ability check or attack roll.', {
        uses: { count: 'pb', recharge: 'long' },
      }),
    ],
  },
  {
    id: 'hexblood-ua2014',
    name: 'Hexblood (UA 2014)',
    source: SRC,
    summary: `Playtest: hag-touched folk, early draft (Gothic Lineages). ${NO_ASI}`,
    creatureType: 'Fey and Humanoid',
    sizes: ['medium', 'small'],
    speed: 30,
    features: [
      darkvision(60),
      trait('fey-resilience', 'Fey Resilience', 'Advantage on saves to avoid or end the Charmed condition.'),
      trait('hex-magic', 'Hex Magic', `You can cast Disguise Self and Hex, each ${ONCE_OR_SLOTS.toLowerCase()} INT, WIS or CHA is their ability.`, {
        grants: { spells: [{ id: 'disguise-self' }, { id: 'hex' }] },
        choices: [SPELL_ABILITY],
      }),
      trait('magic-token', 'Magic Token', 'As an action, pull out a nail, tooth or lock of hair that stays magical until your next Long Rest. Within 10 miles on the same plane you can, as an action, send a 25-word telepathic message to whoever holds it, or spend an action to see and hear through it for 1 minute (Blinded and Deafened to your own surroundings), which destroys it. Once per Long Rest.', {
        activation: 'action',
        uses: { count: 1, recharge: 'long' },
      }),
    ],
  },
  {
    id: 'reborn-ua2014',
    name: 'Reborn (UA 2014)',
    source: SRC,
    summary: `Playtest: returned from death with faded memories, early draft (Gothic Lineages). ${NO_ASI}`,
    creatureType: 'Humanoid and Construct or Undead (your choice)',
    sizes: ['medium', 'small'],
    speed: 30,
    features: [
      darkvision(60),
      trait('deathless-nature', 'Deathless Nature', "Advantage on saves against disease and being Poisoned, Resistance to Poison, and Advantage on Death Saving Throws. You don't eat, drink, breathe or sleep, and magic can't put you to sleep; a Long Rest takes 4 hours of motionless, conscious inactivity.", {
        grants: { resistances: ['poison'] },
      }),
      trait('knowledge-from-a-past-life', 'Knowledge from a Past Life', 'When you make an ability check with a skill, add a d6. PB uses per Long Rest.', { uses: { count: 'pb', recharge: 'long' } }),
    ],
  },
  {
    id: 'avariel-ua2014',
    name: 'Avariel Elf (UA 2014)',
    source: SRC,
    summary: `Playtest: winged elves (Elf Subraces), built on the 2014 elf. ${NO_ASI}`,
    creatureType: 'Humanoid',
    sizes: ['medium'],
    speed: 30,
    features: [
      ...ELF_2014,
      trait('flight', 'Flight', "Fly Speed of 30 feet; you can't use it while wearing Medium or Heavy armor.", { grants: { senses: ['Fly Speed 30 ft (no Medium/Heavy armor)'] } }),
    ],
  },
  {
    id: 'grugach-ua2014',
    name: 'Grugach Elf (UA 2014)',
    source: SRC,
    summary: `Playtest: reclusive wild elves of Greyhawk (Elf Subraces), built on the 2014 elf. ${NO_ASI}`,
    creatureType: 'Humanoid',
    sizes: ['medium'],
    speed: 30,
    features: [
      ...ELF_2014,
      trait('grugach-weapon-training', 'Grugach Weapon Training', 'You have proficiency with the spear, shortbow, longbow and net.', { grants: { otherWeapons: ['Spear', 'Shortbow', 'Longbow', 'Net'] } }),
      trait('cantrip', 'Cantrip', 'You know one Druid cantrip; Wisdom is its spellcasting ability.', { choices: [{ id: 'cantrip', kind: 'cantrip', count: 1, spellList: 'druid' }] }),
    ],
  },
  {
    id: 'abyssal-tiefling-ua2014',
    name: 'Abyssal Tiefling (UA 2014)',
    source: SRC,
    summary: `Playtest: tieflings of demonic blood with random daily magic (That Old Black Magic), built on the 2014 tiefling. ${NO_ASI}`,
    creatureType: 'Humanoid',
    sizes: ['medium'],
    speed: 30,
    features: [
      darkvision(60),
      trait('hellish-resistance', 'Hellish Resistance', 'You have Resistance to Fire damage (2014 tiefling trait).', { grants: { resistances: ['fire'] } }),
      trait('abyssal-arcana', 'Abyssal Arcana', 'After each Long Rest, roll a d6 for a cantrip (at will): 1 Dancing Lights, 2 True Strike, 3 Light, 4 Message, 5 Spare the Dying, 6 Prestidigitation. From level 3 also roll for a level 1 spell: 1 Burning Hands, 2 Charm Person, 3 Magic Missile, 4 Cure Wounds, 5 Hideous Laughter, 6 Thunderwave. From level 5 also roll for a level 2 spell: 1 Alter Self, 2 Darkness, 3 Invisibility, 4 Levitate, 5 Mirror Image, 6 Spider Climb. Each spell works once until your next Long Rest and is cast as if with a level 2 slot; reroll a result you had last time. Note the rolls on your sheet.'),
      trait('abyssal-fortitude', 'Abyssal Fortitude', 'Your Hit Point maximum increases by half your level (minimum 1).', { grants: { hp: 1, atLevel: [4, 6, 8, 10, 12, 14, 16, 18, 20].map((level) => ({ level, grants: { hp: 1 } })) } }),
    ],
  },
];

// ───────────────────────────── Feats ─────────────────────────────

const plusOne = (from: Ability[] = ALL): ChoiceDef => ({ id: 'ability', kind: 'ability', count: 1, amount: 1, from, max: 20, label: 'Ability increase', tr: { label: 'Yetenek artışı' } });
const incText = (from: Ability[]) => (from.length === 6 ? 'Increase one ability score by 1 (max 20).' : `Increase ${from.map((a) => ABILITY_NAMES[a]).join(', ').replace(/, (\w+)$/, ' or $1')} by 1 (max 20).`);

/** A general UA feat: level 4 (the 2024 rule) plus the playtest's own prerequisites. */
const ua = (slug: string, name: string, article: string, text: string, extra: Partial<FeatDef> = {}, prereq: FeatPrerequisite = {}): FeatDef => ({
  id: `${slug}-ua2014`,
  name: `${name} (UA 2014)`,
  source: SRC,
  category: 'general',
  ...extra,
  prerequisite: { level: 4, ...prereq },
  text: `Playtest: ${text} [UA: ${article}]`,
});
/** A half-feat: the ability increase comes first in the text and as an 'ability' choice. */
const half = (slug: string, name: string, article: string, from: Ability[], text: string, extra: Partial<FeatDef> = {}, prereq: FeatPrerequisite = {}): FeatDef =>
  ua(slug, name, article, `${incText(from)} ${text}`, { ...extra, choices: [plusOne(from), ...(extra.choices ?? [])] }, prereq);

/** UA "Feats for Skills": +1 to the skill's ability, proficiency (or Expertise) and a perk. */
const skillFeat = (slug: string, name: string, ability: Ability, skill: Skill, skillName: string, perk: string, extra: Partial<FeatDef> = {}): FeatDef =>
  half(slug, name, 'Feats for Skills', [ability], `You gain proficiency in ${skillName}, or double your Proficiency Bonus for it if already proficient. ${perk}`, { ...extra, grants: { skills: [skill], ...(extra.grants ?? {}) } });

/** UA tool feats: +1, the tool (or Expertise with it) and a perk. */
const toolFeat = (slug: string, name: string, ability: Ability, tool: string, perk: string): FeatDef =>
  half(slug, name, 'Feats', [ability], `You gain proficiency with ${tool}, or double your Proficiency Bonus with it if already proficient. ${perk}`, { grants: { tools: [tool] } });

const DRAGONBORN = ['dragonborn', 'dragonborn-2014', 'chromatic-dragonborn-ua2014', 'metallic-dragonborn-ua2014', 'gem-dragonborn-ua2014'];
const DWARF = ['dwarf', 'dwarf-2014', 'duergar'];
const GNOME = ['gnome', 'gnome-2014', 'deep-gnome'];
const TIEFLING = ['tiefling', 'tiefling-2014', 'abyssal-tiefling-ua2014'];
const HALF_ELF = ['half-elf', 'khoravar'];
const HALF_ORC = ['half-orc', 'orc', 'orc-2014'];
const HUMAN = ['human', 'human-2014'];

const CASTER_CLASSES = ['sorcerer', 'warlock', 'wizard', 'sorcerer-2014', 'warlock-2014', 'wizard-2014'];

/** UA 2015 dragonmark: least marks at level 1, lesser at 5, greater at 9. */
const MARKS: [string, string, Ability, string[], string, string][] = [
  ['detection', 'Detection', 'wis', ['detect-magic', 'mage-hand'], 'detect-thoughts', 'clairvoyance'],
  ['finding', 'Finding', 'wis', ['detect-magic', 'mage-hand'], 'locate-object', 'clairvoyance'],
  ['handling', 'Handling', 'wis', ['druidcraft', 'speak-with-animals'], 'beast-sense', 'conjure-animals'],
  ['healing', 'Healing', 'wis', ['cure-wounds', 'spare-the-dying'], 'lesser-restoration', 'revivify'],
  ['hospitality', 'Hospitality', 'cha', ['friends', 'unseen-servant'], 'rope-trick', 'tiny-hut'],
  ['making', 'Making', 'int', ['identify', 'mending'], 'magic-weapon', 'fabricate'],
  ['passage', 'Passage', 'int', ['expeditious-retreat', 'light'], 'misty-step', 'teleportation-circle'],
  ['scribing', 'Scribing', 'int', ['comprehend-languages', 'message'], 'sending', 'tongues'],
  ['sentinel', 'Sentinel', 'wis', ['blade-ward', 'compelled-duel'], 'blur', 'protection-from-energy'],
  ['shadow', 'Shadow', 'cha', ['dancing-lights', 'disguise-self'], 'darkness', 'nondetection'],
  ['storm', 'Storm', 'int', ['fog-cloud', 'shocking-grasp'], 'gust-of-wind', 'sleet-storm'],
  ['warding', 'Warding', 'int', ['alarm', 'resistance'], 'arcane-lock', 'magic-circle'],
];
const nice = (id: string) => id.split('-').map(cap).join(' ');
const MARK_OPTIONS: OptionDef[] = MARKS.map(([id, name, ab, least, lesser, greater]) => ({
  id,
  name: `Mark of ${name}`,
  text: `${ABILITY_NAMES[ab]}: ${least.map(nice).join(' and ')}; ${nice(lesser)} from level 5; ${nice(greater)} from level 9.`,
  grants: {
    spells: least.map((s) => ({ id: s, ability: ab })),
    atLevel: [
      { level: 5, grants: { spells: [{ id: lesser, ability: ab }] } },
      { level: 9, grants: { spells: [{ id: greater, ability: ab }] } },
    ],
  },
}));

/** Strike of the Giants (UA) options. */
const UA_STRIKES: OptionDef[] = [
  { id: 'hill', name: 'Hill Giant', text: "+1d6 damage of the weapon's type; a creature passes a STR save or falls Prone." },
  { id: 'stone', name: 'Stone Giant', text: '+1d6 Force; a creature passes a STR save or is pushed 10 ft straight away.' },
  { id: 'frost', name: 'Frost Giant', text: '+1d6 Cold; a creature passes a CON save or its Speed is 0 until the start of your next turn.' },
  { id: 'fire', name: 'Fire Giant', text: '+1d8 Fire.' },
  { id: 'cloud', name: 'Cloud Giant', text: '+1d4 Thunder; a creature passes a WIS save or you are Invisible to it until the start of your next turn.' },
  { id: 'storm', name: 'Storm Giant', text: '+1d6 Lightning; a creature passes a CON save or has Disadvantage on attack rolls until the start of your next turn.' },
];

/** Scion of the Outer Planes (UA) planes: resistance and cantrip. */
const UA_PLANES: [string, string, DamageType, string][] = [
  ['astral', 'Astral Plane', 'psychic', 'message'],
  ['chaotic', 'Chaotic Outer Plane', 'necrotic', 'minor-illusion'],
  ['evil', 'Evil Outer Plane', 'necrotic', 'chill-touch'],
  ['good', 'Good Outer Plane', 'radiant', 'sacred-flame'],
  ['lawful', 'Lawful Outer Plane', 'radiant', 'guidance'],
  ['outlands', 'The Outlands', 'psychic', 'mage-hand'],
];

const RUNES_V1: [string, string][] = [
  ['Blood', 'false-life'], ['Cloud', 'fog-cloud'], ['Death', 'ray-of-sickness'], ['Dragon', 'chromatic-orb'], ['Enemy', 'bane'], ['Fire', 'burning-hands'], ['Friend', 'bless'],
  ['Frost', 'armor-of-agathys'], ['Hill', 'goodberry'], ['Journey', 'longstrider'], ['King', 'command'], ['Light', 'guiding-bolt'], ['Life', 'cure-wounds'], ['Mountain', 'jump'],
  ['Shield', 'shield'], ['Stone', 'sanctuary'], ['Storm', 'thunderwave'], ['War', 'heroism'], ['Wind', 'feather-fall'],
];
const RUNES_V2: [string, string][] = [
  ['Death', 'ray-of-sickness'], ['Dragon', 'chromatic-orb'], ['Enemy', 'disguise-self'], ['Friend', 'speak-with-animals'], ['Journey', 'longstrider'], ['King', 'command'], ['Mountain', 'entangle'], ['Sacred', 'sanctuary'],
];
const runeList = (r: [string, string][]) => r.map(([n, s]) => `${n} (${nice(s)})`).join(', ');

const KRYNN = 'Heroes of Krynn';
const GIANT = 'Giant Options';
const WONDERS = 'Wonders of the Multiverse';
const RACES = 'Feats for Races';
const PSI = 'Psionic Options Revisited';

const highSorceryAdept = (slug: string, name: string, schools: ['evocation' | 'abjuration' | 'divination', 'necromancy' | 'conjuration' | 'transmutation'], perk: string, alignment?: string): FeatDef =>
  ua(slug, name, KRYNN, `You learn one level 2 ${cap(schools[0])} or ${cap(schools[1])} spell, castable once per Long Rest without a slot or with your slots (your Initiate of High Sorcery ability). ${perk}`, {
    choices: [{ id: 'spell', kind: 'spell', count: 1, schools, minSpellLevel: 2, maxSpellLevel: 2, alwaysPrepared: true, label: `Level 2 ${cap(schools[0])} or ${cap(schools[1])} spell` }],
  }, { feats: ['initiate-of-high-sorcery-ua2014'], ...(alignment ? { other: alignment } : {}) });

const giantV1 = (slug: string, name: string, level: number, text: string, extra: Partial<FeatDef> = {}): FeatDef => ua(slug, name, GIANT, text, extra, { level });
const giantV2 = (slug: string, name: string, giant: string, from: Ability[], text: string, extra: Partial<FeatDef> = {}): FeatDef =>
  half(slug, name, WONDERS, from, text, extra, { feats: ['strike-of-the-giants-ua2014'], other: `Strike of the Giants (${giant})` });
const planar = (slug: string, name: string, plane: string | undefined, text: string, extra: Partial<FeatDef> = {}, plusAny = true): FeatDef => {
  const prereq: FeatPrerequisite = { feats: ['scion-of-the-outer-planes-ua2014'], ...(plane ? { other: `Scion of the Outer Planes (${plane})` } : {}) };
  return plusAny ? half(slug, name, WONDERS, ALL, text, extra, prereq) : ua(slug, name, WONDERS, text, extra, prereq);
};
const elementalScion = (slug: string, name: string, cantrip: string, text: string, extra: Partial<FeatDef> = {}): FeatDef =>
  ua(slug, name, WONDERS, `You learn ${nice(cantrip)} (INT, WIS or CHA is its ability). ${text}`, {
    ...extra,
    grants: { spells: [{ id: cantrip }, ...(extra.grants?.spells ?? [])] },
    choices: [SPELL_ABILITY],
  }, { other: '1st-level feat in the playtest (a background can grant it)' });

const FIRST_LEVEL = '1st-level feat in the playtest (a background can grant it)';

export const UA_FEATS_2014: FeatDef[] = [
  // ── Feats for Skills (2017) ──
  skillFeat('acrobat', 'Acrobat', 'dex', 'acrobatics', 'Acrobatics', 'As a Bonus Action, make a DC 15 DEX (Acrobatics) check: on a success, Difficult Terrain costs you no extra movement this turn.', { activation: 'bonus' }),
  skillFeat('animal-handler', 'Animal Handler', 'wis', 'animalHandling', 'Animal Handling', "As a Bonus Action, command a friendly Beast within 60 ft that can hear you and isn't obeying anyone else: set its move and action for its next turn, or give a general order lasting 1 minute.", { activation: 'bonus' }),
  skillFeat('arcanist', 'Arcanist', 'int', 'arcana', 'Arcana', 'You learn Prestidigitation and Detect Magic; cast Detect Magic once per Long Rest without a slot.', { grants: { spells: [{ id: 'prestidigitation', ability: 'int' }, { id: 'detect-magic', ability: 'int' }] } }),
  skillFeat('brawny', 'Brawny', 'str', 'athletics', 'Athletics', 'You count as one size larger for carrying capacity.'),
  skillFeat('diplomat', 'Diplomat', 'cha', 'persuasion', 'Persuasion', "After 1 minute of talking with a creature that understands you, make a Persuasion check against its WIS (Insight): on a success it is Charmed by you while within 60 ft and for 1 minute after. It fails automatically if you or your allies are fighting it."),
  skillFeat('empathic', 'Empathic', 'wis', 'insight', 'Insight', "As an action, contest your Insight against the CHA (Deception) of a Humanoid you see within 30 ft: on a success you have Advantage on attack rolls and ability checks against it until the end of your next turn.", { activation: 'action' }),
  skillFeat('historian', 'Historian', 'int', 'history', 'History', "When you take the Help action for another creature's ability check, make a DC 15 History check: on a success its check gains your Proficiency Bonus (it must understand you)."),
  skillFeat('investigator', 'Investigator', 'int', 'investigation', 'Investigation', 'You can take the Search action as a Bonus Action.', { activation: 'bonus' }),
  skillFeat('medic', 'Medic', 'wis', 'medicine', 'Medicine', "During a Short Rest, tend up to six willing Beasts and Humanoids with a DC 15 Medicine check each: a success lets that creature take the maximum on one Hit Die it spends this rest."),
  skillFeat('menacing', 'Menacing', 'cha', 'intimidation', 'Intimidation', "When you take the Attack action, swap one attack for an Intimidation check against the WIS (Insight) of a Humanoid within 30 ft that can see and hear you: on a success it is Frightened until the end of your next turn; on a failure you can't try this on it for 1 hour."),
  skillFeat('naturalist', 'Naturalist', 'int', 'nature', 'Nature', 'You learn Druidcraft and Detect Poison and Disease; cast the latter once per Long Rest without a slot.', { grants: { spells: [{ id: 'druidcraft', ability: 'int' }, { id: 'detect-poison-and-disease', ability: 'int' }] } }),
  skillFeat('perceptive', 'Perceptive', 'wis', 'perception', 'Perception', "Light obscurement doesn't give you Disadvantage on Perception checks while you can both see and hear."),
  skillFeat('performer', 'Performer', 'cha', 'performance', 'Performance', "While performing, contest your Performance against the WIS (Insight) of a Humanoid that sees and hears you: on a success it has Disadvantage on Perception and Investigation checks until you stop."),
  skillFeat('quick-fingered', 'Quick-Fingered', 'dex', 'sleightOfHand', 'Sleight of Hand', 'As a Bonus Action, make a Sleight of Hand check to plant or hide an object on someone, lift a purse or pick a pocket.', { activation: 'bonus' }),
  skillFeat('silver-tongued', 'Silver-Tongued', 'cha', 'deception', 'Deception', "When you take the Attack action, swap one attack for a Deception check against the WIS (Insight) of a Humanoid within 30 ft that can see and hear you: on a success, until the end of your next turn your movement provokes no Opportunity Attacks from it and you have Advantage on attacks against it; on a failure you can't try it on that target for 1 hour."),
  skillFeat('stealthy', 'Stealthy', 'dex', 'stealth', 'Stealth', 'While hidden, you can move up to 10 ft in the open without being revealed if you end out of clear sight.'),
  skillFeat('survivalist', 'Survivalist', 'wis', 'survival', 'Survival', 'You learn Alarm and can cast it once per Long Rest without a slot.', { grants: { spells: [{ id: 'alarm', ability: 'wis' }] } }),
  skillFeat('theologian', 'Theologian', 'int', 'religion', 'Religion', 'You learn Thaumaturgy and Detect Evil and Good; cast the latter once per Long Rest without a slot.', { grants: { spells: [{ id: 'thaumaturgy', ability: 'int' }, { id: 'detect-evil-and-good', ability: 'int' }] } }),

  // ── Feats (2016): tools and weapons ──
  toolFeat('alchemist', 'Alchemist', 'int', "Alchemist's Supplies", 'As an action, identify a potion you can see within 5 ft as if you had tasted it. During a Short Rest with your supplies, boost one Potion of Healing: if drunk within 1 hour after the rest, it heals its maximum.'),
  toolFeat('burglar', 'Burglar', 'dex', "Thieves' Tools", ''),
  toolFeat('gourmand', 'Gourmand', 'con', "Cook's Utensils", "As an action, tell whether food or drink within 5 ft that you can see and smell is poisoned. During a Long Rest with supplies, cook a meal for up to six: each eater regains 2 extra Hit Dice at the end of the rest and has Advantage on CON saves against disease for 24 hours."),
  toolFeat('master-of-disguise', 'Master of Disguise', 'cha', 'Disguise Kit', 'After observing a creature for 1 hour, spend 8 hours with a disguise kit to craft a disguise of it that you can put on as an action (checks still apply).'),
  ua('blade-mastery', 'Blade Mastery', 'Feats', 'With a shortsword, longsword, scimitar, rapier or greatsword: +1 to attack rolls; on your turn you can use your Reaction to take a parrying stance (+1 AC until the start of your next turn while holding it); Advantage on Opportunity Attacks with it.', { grants: { mods: [{ target: 'attack', value: 1, weapons: ['Shortsword', 'Longsword', 'Scimitar', 'Rapier', 'Greatsword'] }] } }),
  ua('flail-mastery', 'Flail Mastery', 'Feats', 'With a flail: +1 to attack rolls; as a Bonus Action, gain +2 to hit shield-bearing targets this turn; when you hit with an Opportunity Attack, the target passes a STR save (DC 8 + PB + STR modifier) or falls Prone.', { grants: { mods: [{ target: 'attack', value: 1, weapons: ['Flail'] }] } }),
  ua('spear-mastery', 'Spear Mastery', 'Feats', "With a spear: +1 to attack rolls; its damage die becomes d8 (d10 two-handed) unless already improved; as a Bonus Action, pick a creature at least 20 ft away: if it moves into your reach on its next turn (without Disengaging), attack it with your Reaction for +1d8 Piercing (+1d10 two-handed) on a hit; as a Bonus Action, add 5 ft of reach this turn.", { grants: { mods: [{ target: 'attack', value: 1, weapons: ['Spear'] }] } }),
  ua('fell-handed', 'Fell Handed', 'Feats', "With a handaxe, battleaxe, greataxe, warhammer or maul: +1 to attack rolls; with Advantage on a melee hit, also knock the target Prone if the lower die would have hit; with Disadvantage on a miss, deal STR modifier Bludgeoning if the higher die would have hit; when you Help an ally's melee attack, it gains +2 more against a shield-user.", { grants: { mods: [{ target: 'attack', value: 1, weapons: ['Handaxe', 'Battleaxe', 'Greataxe', 'Warhammer', 'Maul'] }] } }),

  // ── Feats for Races (2017) ──
  half('barbed-hide', 'Barbed Hide', RACES, ['con', 'cha'], 'You gain proficiency in Intimidation (or Expertise if proficient). As a Bonus Action, extend or retract barbs; while out, at the start of each of your turns, creatures you grapple or that grapple you take 1d6 Piercing.', { activation: 'bonus', grants: { skills: ['intimidation'] } }, { species: TIEFLING }),
  ua('critter-friend', 'Critter Friend', RACES, 'You gain proficiency in Animal Handling (or Expertise if proficient). You can cast Speak with Animals at will, and Animal Friendship once per Long Rest without a slot; Wisdom is their ability.', {
    grants: { skills: ['animalHandling'], spells: [{ id: 'speak-with-animals', ability: 'wis' }, { id: 'animal-friendship', ability: 'wis' }] },
  }, { species: GNOME, other: 'Forest Gnome' }),
  ua('dragon-wings', 'Dragon Wings', RACES, "You grow wings: a Fly Speed of 20 ft while not in Heavy armor and not over your carrying capacity.", { grants: { senses: ['Fly Speed 20 ft (no Heavy armor)'] } }, { species: DRAGONBORN }),
  half('everybodys-friend', "Everybody's Friend", RACES, ['cha'], 'You gain proficiency in Deception and Persuasion (Expertise in either you already have).', { grants: { skills: ['deception', 'persuasion'] } }, { species: HALF_ELF }),
  half('grudge-bearer', 'Grudge-Bearer', RACES, ['str', 'con', 'wis'], 'Pick a creature type (or two humanoid peoples) as your foes. In the first round of combat you have Advantage on attacks against them; their Opportunity Attacks against you have Disadvantage; and you add double your Proficiency Bonus to INT checks to recall lore about them.', {}, { species: DWARF }),
  half('human-determination', 'Human Determination', RACES, ALL, 'Give yourself Advantage on one attack roll, ability check or saving throw. Once per Short or Long Rest.', { uses: { count: 1, recharge: 'short' } }, { species: HUMAN }),
  ua('orcish-aggression', 'Orcish Aggression', RACES, 'As a Bonus Action, move up to your Speed toward an enemy you can see or hear, ending closer to it.', { activation: 'bonus' }, { species: HALF_ORC }),
  half('wonder-maker', 'Wonder Maker', RACES, ['dex', 'int'], "Double your Proficiency Bonus on checks with Tinker's Tools. Your Tinker trait can also make: an alarm (rings for 1 minute, heard 300 ft, when a creature comes within 15 ft without the password), a calculator, a lifter (hoist five times your normal lift), a pocket watch, or a weather sensor (predicts the next 4 hours within 1 mile).", {}, { species: GNOME, other: 'Rock Gnome' }),

  // ── Feats (2020) ──
  half('practiced-expert', 'Practiced Expert', 'Feats (2020)', ALL, 'You gain one skill or tool proficiency, and Expertise in one of your skill or tool proficiencies.', {
    choices: [{ id: 'proficiency', kind: 'skillOrTool', count: 1 }, { id: 'expertise', kind: 'expertise', count: 1 }],
  }),
  half('shield-training', 'Shield Training', 'Feats (2020)', ['str', 'dex', 'con'], 'You gain Shield training, can don or doff a shield as your free object interaction, and can use a shield as a spellcasting focus if you have Spellcasting or Pact Magic.', { grants: { armor: ['shields'] } }),
  ua('tandem-tactician', 'Tandem Tactician', 'Feats (2020)', 'You can take the Help action as a Bonus Action. When you Help allies attack a creature, the range grows by 10 ft and you can help two allies attacking that same creature.', { activation: 'bonus' }),
  half('tracker', 'Tracker', 'Feats (2020)', ['wis'], "You learn Hunter's Mark (Wisdom), castable once per Long Rest without a slot or with your slots, and you have Advantage on WIS (Survival) checks to track creatures.", { grants: { spells: [{ id: 'hunters-mark', ability: 'wis' }] } }),

  // ── Psionic Options Revisited (2020) ──
  half('wild-talent', 'Wild Talent', PSI, ALL, "You gain a Psionic Talent die (d6; d8 at level 5, d10 at 11, d12 at 17). Add it to an ability check with the raised ability, or once per turn swap it in for one damage die of a hit with that ability. Rolling its maximum shrinks the die a size (past d4 it is spent until a Long Rest); rolling a 1 grows it back. It resets on a Long Rest. Once per Long Rest, restore it as a Bonus Action. (Only one Psionic Talent die: keep the largest.)", { activation: 'bonus' }),
  half('metabolic-control', 'Metabolic Control', PSI, ['str', 'dex', 'con'], 'With your Psionic Talent die available: as an action, sustain yourself for 24 hours without food or water (the die shrinks a size); or once per Long Rest, meditate 1 minute for the benefits of a Short Rest (the die shrinks a size).', {}, { feats: ['wild-talent-ua2014'], other: 'or a Psionic Talent feature' }),
  ua('tower-of-iron-will', 'Tower of Iron Will', PSI, 'When you or a creature you see within 30 ft fails a saving throw, use your Reaction to roll your Psionic Talent die and add it to the save.', { activation: 'reaction' }, { feats: ['wild-talent-ua2014'], other: 'or a Psionic Talent feature' }),

  // ── Eberron (2015) ──
  {
    id: 'dragonmark-ua2014',
    name: 'Dragonmark (UA 2014)',
    source: SRC,
    category: 'dragonmark',
    prerequisite: { level: 4, other: 'No other dragonmark' },
    text: 'Playtest: you bear the mark of a dragonmarked house. You cast its spells innately at their lowest level, each once per Long Rest (material components still needed): the least mark spells now, the lesser mark spell from level 5, the greater mark spell from level 9. [UA: Eberron]',
    choices: [{ id: 'mark', kind: 'option', count: 1, label: 'Dragonmark', options: MARK_OPTIONS }],
  },

  // ── Heroes of Krynn (2022) ──
  ua('initiate-of-high-sorcery', 'Initiate of High Sorcery', KRYNN, 'Pick a moon of Krynn: you learn one of its cantrips and one level 1 Wizard spell of its schools, castable once per Long Rest without a slot or with your slots. INT, WIS or CHA is their ability. Nuitari: Chill Touch, Mage Hand or Vicious Mockery; Evocation or Necromancy. Lunitari: Guidance, Message or Prestidigitation; Divination or Transmutation. Solinari: Produce Flame, Resistance or Spare the Dying; Abjuration or Conjuration.', {
    choices: [
      {
        id: 'moon',
        kind: 'option',
        count: 1,
        label: 'Moon',
        options: (
          [
            ['nuitari', 'Nuitari (black moon)', ['chill-touch', 'mage-hand', 'vicious-mockery'], ['evocation', 'necromancy']],
            ['lunitari', 'Lunitari (red moon)', ['guidance', 'message', 'prestidigitation'], ['divination', 'transmutation']],
            ['solinari', 'Solinari (white moon)', ['produce-flame', 'resistance', 'spare-the-dying'], ['abjuration', 'conjuration']],
          ] as [string, string, string[], ['evocation' | 'divination' | 'abjuration', 'necromancy' | 'transmutation' | 'conjuration']][]
        ).map(([id, name, cantrips, schools]) => ({
          id,
          name,
          text: `Cantrip: ${cantrips.map(nice).join(', ')}. Level 1 Wizard spell: ${cap(schools[0])} or ${cap(schools[1])}.`,
          choices: [
            { id: `${id}-cantrip`, kind: 'cantrip', count: 1, from: cantrips, label: 'Cantrip' },
            { id: `${id}-spell`, kind: 'spell', count: 1, spellList: 'wizard', schools, maxSpellLevel: 1, alwaysPrepared: true, label: 'Level 1 spell' },
          ],
        })),
      },
      SPELL_ABILITY,
    ],
  }, { other: `Apprentice of High Sorcery (Mage of High Sorcery background); ${FIRST_LEVEL}` }),
  highSorceryAdept('adept-of-the-black-robes', 'Adept of the Black Robes', ['evocation', 'necromancy'], 'Life Channel: when a creature you see within 60 ft fails a save against your spell, spend Hit Dice equal to the spell level; roll half that many (rounded up) and add the total to its damage.', 'Non-good alignment'),
  highSorceryAdept('adept-of-the-red-robes', 'Adept of the Red Robes', ['divination', 'transmutation'], 'Magical Balance: when you roll 9 or lower on the d20 of an attack roll, ability check or save, use your Reaction to treat it as a 10. PB uses per Long Rest.'),
  highSorceryAdept('adept-of-the-white-robes', 'Adept of the White Robes', ['abjuration', 'conjuration'], 'Protective Ward: when you or a creature you see within 30 ft takes damage, use your Reaction and a spell slot to reduce it by d4s equal to the slot level + your spellcasting modifier.', 'Non-evil alignment'),
  ua('divinely-favored', 'Divinely Favored', KRYNN, 'You learn Thaumaturgy and one level 1 spell by alignment (evil: Warlock or Wizard; good: Cleric or Wizard; neutral: Druid or Wizard), castable once per Long Rest without a slot or with your slots. INT, WIS or CHA is their ability, and you can use a holy symbol as a focus for spells with that ability.', {
    grants: { spells: [{ id: 'thaumaturgy' }] },
    choices: [
      {
        id: 'alignment',
        kind: 'option',
        count: 1,
        label: 'Alignment',
        options: (
          [
            ['evil', 'Evil', 'warlock'],
            ['good', 'Good', 'cleric'],
            ['neutral', 'Neutral', 'druid'],
          ] as const
        ).map(([id, name, list]) => ({
          id,
          name,
          text: `A level 1 ${cap(list)} or Wizard spell.`,
          choices: [{ id: `${id}-spell`, kind: 'spell' as const, count: 1, spellList: list, extraLists: ['wizard'], maxSpellLevel: 1, alwaysPrepared: true, label: 'Level 1 spell' }],
        })),
      },
      SPELL_ABILITY,
    ],
  }, { other: FIRST_LEVEL }),
  half('divine-communications', 'Divine Communications', KRYNN, MENTAL, 'Raise the ability you chose for Divinely Favored. You learn Celestial and two other languages. You can cast Augury and Commune without a slot (each then needs 1d4 Long Rests to recover), or with your slots.', {
    grants: { languages: ['Celestial'], spells: [{ id: 'augury' }, { id: 'commune' }] },
    choices: [{ id: 'languages', kind: 'language', count: 2 }],
  }, { feats: ['divinely-favored-ua2014'] }),
  ua('squire-of-solamnia', 'Squire of Solamnia', KRYNN, 'You gain Medium armor and Martial weapon training, Advantage on saves to stay mounted, and once per Long Rest, when a creature you see within 30 ft makes a save, use your Reaction to give it Advantage (it must hear and understand you).', {
    activation: 'reaction',
    uses: { count: 1, recharge: 'long' },
    grants: { armor: ['medium'], weapons: ['martial'] },
  }, { other: `Squire of the Knights of Solamnia (Knight of Solamnia background); ${FIRST_LEVEL}` }),
  half('knight-of-the-crown', 'Knight of the Crown', KRYNN, ['str', 'dex'], 'Tactical Teamwork: when a creature you see within 30 ft attacks another creature within 5 ft of you, use your Reaction to give it Advantage. PB uses per Long Rest.', { activation: 'reaction', uses: { count: 'pb', recharge: 'long' } }, { feats: ['squire-of-solamnia-ua2014'] }),
  half('knight-of-the-rose', 'Knight of the Rose', KRYNN, ['con', 'cha'], "Bolstering Rally: when you roll Initiative, up to three other creatures you see within 30 ft each gain Temporary HP equal to a roll of your Hit Die + PB + the raised ability's modifier. PB uses per Long Rest.", { uses: { count: 'pb', recharge: 'long' } }, { feats: ['squire-of-solamnia-ua2014'] }),
  ua('knight-of-the-sword', 'Knight of the Sword', KRYNN, 'You gain proficiency in INT, WIS or CHA saves. Willpower: right after you or a creature you see within 30 ft fails an INT, WIS or CHA save, spend a Hit Die and add its roll to the save; once this turns a failure into a success, you need a Long Rest to do it again.', {
    choices: [
      {
        id: 'save',
        kind: 'option',
        count: 1,
        label: 'Saving throw proficiency',
        options: MENTAL.map((a) => ({ id: a, name: `${ABILITY_NAMES[a]} saves`, text: `Proficiency in ${ABILITY_NAMES[a]} saving throws.`, grants: { saves: [a] } })),
      },
    ],
  }, { feats: ['squire-of-solamnia-ua2014'] }),

  // ── Giant Options (2022, first draft) ──
  ua('elemental-touched', 'Elemental Touched', GIANT, 'You learn Druidcraft or Thaumaturgy (INT, WIS or CHA). After each Long Rest attune to an element; as a Bonus Action, PB times per Long Rest: Air: Fly Speed equal to your Speed until the end of the turn (you fall if still aloft). Earth: ground within 30 ft becomes Difficult Terrain for 1 minute, which you ignore. Fire: your movement provokes no Opportunity Attacks this turn. Water: a creature within 15 ft passes a STR save (DC 8 + casting modifier + PB; it may choose to fail) or is pushed 10 ft.', {
    activation: 'bonus',
    uses: { count: 'pb', recharge: 'long' },
    choices: [{ id: 'cantrip', kind: 'cantrip', count: 1, from: ['druidcraft', 'thaumaturgy'], label: 'Druidcraft or Thaumaturgy' }, SPELL_ABILITY],
  }, { other: FIRST_LEVEL }),
  ua('outsized-might', 'Outsized Might', GIANT, 'You gain proficiency in Athletics or Acrobatics, count as one size larger for carrying, pushing, dragging and lifting, and have Advantage on saves against being moved or knocked Prone.', {
    choices: [{ id: 'skill', kind: 'skill', count: 1, from: ['athletics', 'acrobatics'] }],
  }, { other: FIRST_LEVEL }),
  ua('rune-carver-apprentice', 'Rune Carver Apprentice', GIANT, `After each Long Rest, mark a nonmagical object you touch with a rune and learn its level 1 spell until your next Long Rest. While you wear or carry the object, cast that spell once without a slot or material components, or with your slots (INT, WIS or CHA). Runes: ${runeList(RUNES_V1)}.`, {
    choices: [{ id: 'rune', kind: 'spell', count: 1, from: RUNES_V1.map(([, s]) => s), alwaysPrepared: true, label: "Today's rune spell" }, SPELL_ABILITY],
  }, { other: FIRST_LEVEL }),
  ua('rune-carver-adept', 'Rune Carver Adept', GIANT, 'After each Long Rest you can mark a number of objects equal to your Proficiency Bonus, each with a different rune from Rune Carver Apprentice (one rune per object).', {}, { feats: ['rune-carver-apprentice-ua2014'] }),
  giantV1('ember-of-the-fire-giant', 'Ember of the Fire Giant', 8, 'Resistance to Fire. Searing Ignition: swap one attack of the Attack action for a burst of flame: creatures you choose within 15 ft that can see you make a DEX save (DC 8 + PB + CON modifier): 2d6 + PB Fire damage and Blinded until the start of your next turn, or half damage on a success. PB uses per Long Rest.', { uses: { count: 'pb', recharge: 'long' }, grants: { resistances: ['fire'] } }),
  giantV1('fury-of-the-frost-giant', 'Fury of the Frost Giant', 4, 'Resistance to Cold. Frigid Vengeance: when a creature hits you with an attack, use your Reaction to force a WIS save (DC 8 + PB + CON modifier) or it is Frightened of you until the start of its next turn. PB uses per Long Rest.', { activation: 'reaction', uses: { count: 'pb', recharge: 'long' }, grants: { resistances: ['cold'] } }),
  giantV1('guile-of-the-cloud-giant', 'Guile of the Cloud Giant', 8, 'Misty Form: once per Long Rest cast Blur without a slot, material components or Concentration (or normally with slots); INT, WIS or CHA is its ability. Silver Tongue: proficiency in Deception or Persuasion with doubled Proficiency Bonus.', {
    grants: { spells: [{ id: 'blur' }] },
    choices: [{ id: 'skill', kind: 'skill', count: 1, from: ['deception', 'persuasion'] }, SPELL_ABILITY],
  }),
  giantV1('keenness-of-the-stone-giant', 'Keenness of the Stone Giant', 4, 'Dreamer\'s Magic: you learn Detect Thoughts and one level 1 Abjuration or Divination spell, each once per Long Rest without a slot or with your slots (INT, WIS or CHA). Mountain Sight: Darkvision 60 ft (+30 ft if you already have it).', {
    grants: { spells: [{ id: 'detect-thoughts' }], darkvision: 60 },
    choices: [{ id: 'spell', kind: 'spell', count: 1, schools: ['abjuration', 'divination'], maxSpellLevel: 1, alwaysPrepared: true, label: 'Level 1 Abjuration or Divination spell' }, SPELL_ABILITY],
  }),
  giantV1('soul-of-the-storm-giant', 'Soul of the Storm Giant', 8, "Maelstrom Aura: once per Long Rest, as a Bonus Action, a 10-ft aura of wind and lightning surrounds you for 1 minute (until Incapacitated): attacks against you have Disadvantage, and you can halve the Speed of a creature that starts its turn in it until the start of its next turn. Storm's Oracle: once per Long Rest cast Divination as a ritual without material components (INT, WIS or CHA).", {
    activation: 'bonus',
    uses: { count: 1, recharge: 'long' },
    grants: { spells: [{ id: 'divination' }] },
    choices: [SPELL_ABILITY],
  }),
  giantV1('vigor-of-the-hill-giant', 'Vigor of the Hill Giant', 4, 'Bulwark: when an effect would move you 5+ ft or knock you Prone, use your Reaction to stay put and upright. Hearty Health: when a spell heals you, regain extra HP equal to your CON modifier, PB times per Long Rest.', { activation: 'reaction', uses: { count: 'pb', recharge: 'long' } }),

  // ── Wonders of the Multiverse (2022) ──
  ua('strike-of-the-giants', 'Strike of the Giants', WONDERS, 'Pick a kind of giant. As a Bonus Action, empower your next hit with a melee or thrown weapon within 1 minute (save DC 8 + PB + STR or CON modifier). PB uses per Long Rest.', {
    activation: 'bonus',
    uses: { count: 'pb', recharge: 'long' },
    choices: [{ id: 'giant', kind: 'option', count: 1, label: 'Giant', options: UA_STRIKES }],
  }, { other: FIRST_LEVEL }),
  giantV2('ember-of-the-fire-giant-revised', 'Ember of the Fire Giant, Revised', 'Fire Giant', ['str', 'con', 'wis'], "Resistance to Fire. Searing Ignition: swap one attack of the Attack action for a burst of flame: creatures you choose within 15 ft that can see you make a DEX save (DC 8 + PB + the raised ability's modifier): 1d8 + PB Fire and Blinded until the start of your next turn, or half damage on a success. PB uses per Long Rest.", { uses: { count: 'pb', recharge: 'long' }, grants: { resistances: ['fire'] } }),
  giantV2('fury-of-the-frost-giant-revised', 'Fury of the Frost Giant, Revised', 'Frost Giant', ['str', 'con', 'wis'], "Resistance to Cold. Frigid Retaliation: right after a creature you see within 30 ft hits and damages you, use your Reaction to force a CON save (DC 8 + PB + the raised ability's modifier): on a fail it takes 1d8 + PB Cold and its Speed is halved until the end of its next turn. PB uses per Long Rest.", { activation: 'reaction', uses: { count: 'pb', recharge: 'long' }, grants: { resistances: ['cold'] } }),
  giantV2('guile-of-the-cloud-giant-revised', 'Guile of the Cloud Giant, Revised', 'Cloud Giant', ['dex', 'con', 'cha'], 'Cloudy Escape: when a creature you see hits you with an attack, use your Reaction to resist its damage, then teleport to a space you see within 30 ft. Uses per Long Rest: half your PB, rounded up.', { activation: 'reaction' }),
  giantV2('keenness-of-the-stone-giant-revised', 'Keenness of the Stone Giant, Revised', 'Stone Giant', ['str', 'con', 'wis'], "Stone Throw: as a Bonus Action, imbue a palm-sized rock; it becomes a magic thrown weapon you are proficient with (range 60/180): 1d10 Bludgeoning and a STR save (DC 8 + PB + the raised ability's modifier) or fall Prone. It lasts until it hits or you finish a Long Rest; PB rocks per Long Rest. Cavernous Sight: Darkvision 60 ft (+60 ft if you already have it).", { activation: 'bonus', uses: { count: 'pb', recharge: 'long' }, grants: { darkvision: 60 } }),
  giantV2('soul-of-the-storm-giant-revised', 'Soul of the Storm Giant, Revised', 'Storm Giant', MENTAL, "Maelstrom Aura: as a Bonus Action, a 10-ft aura surrounds you until the start of your next turn (or until Incapacitated): attacks against you have Disadvantage, and a creature starting its turn in it can be forced to make a STR save (DC 8 + PB + the raised ability's modifier) or have its Speed halved until the start of its next turn. PB uses per Long Rest.", { activation: 'bonus', uses: { count: 'pb', recharge: 'long' } }),
  giantV2('vigor-of-the-hill-giant-revised', 'Vigor of the Hill Giant, Revised', 'Hill Giant', ['con'], 'Bulwark: when an effect would move you 5+ ft or knock you Prone, use your Reaction to stay put and upright.', { activation: 'reaction' }),
  ua('rune-carver-apprentice-revised', 'Rune Carver Apprentice, Revised', WONDERS, `You learn Comprehend Languages (once per Long Rest without a slot, or with slots) and two runes. After each Long Rest, mark a nonmagical object you touch with a rune you know and learn its level 1 spell until your next Long Rest; while you wear or carry it, cast that spell once without a slot or material components, or with your slots (INT, WIS or CHA). Swap one known rune when you gain a level. Runes: ${runeList(RUNES_V2)}.`, {
    grants: { spells: [{ id: 'comprehend-languages' }] },
    choices: [{ id: 'runes', kind: 'spell', count: 2, from: RUNES_V2.map(([, s]) => s), alwaysPrepared: true, label: 'Two runes (their spells)' }, SPELL_ABILITY],
  }, { other: FIRST_LEVEL }),
  half('rune-carver-adept-revised', 'Rune Carver Adept, Revised', WONDERS, MENTAL, 'Raise your Rune Carver Apprentice ability. When you cast a rune spell, or a spell of the same school as your marked rune\'s spell, invoke runic power on a creature you see within 30 ft (once per spell, PB times per Long Rest): Battle Runes: Advantage on its next attack roll before the end of its next turn. Healing Runes: Temporary HP equal to your level. Runic Winds: +10 ft walking Speed and no Opportunity Attacks against its movement until the end of its turn.', {
    uses: { count: 'pb', recharge: 'long' },
  }, { feats: ['rune-carver-apprentice-revised-ua2014'] }),
  ua('cartomancer', 'Cartomancer', WONDERS, 'Card Focus: a deck of cards is your spellcasting focus; when a damaging spell cast through it hurts a creature you see, add a d4 to that damage, PB times per Long Rest. Card Tricks: you learn Prestidigitation and can disguise its components as chatter and card handling. Hidden Ace: after a Long Rest, store a 1-action spell you know of level up to your PB in a card; cast it later as a Bonus Action by flourishing the card.', {
    uses: { count: 'pb', recharge: 'long' },
    grants: { spells: [{ id: 'prestidigitation' }] },
  }, { classes: CASTER_CLASSES }),
  elementalScion('scion-of-elemental-air', 'Scion of Elemental Air', 'minor-illusion', "Wind's Glide: as a Bonus Action, gain a Fly Speed equal to your walking Speed until the end of your turn (you fall if still aloft). PB uses per Long Rest.", { activation: 'bonus', uses: { count: 'pb', recharge: 'long' } }),
  elementalScion('scion-of-elemental-earth', 'Scion of Elemental Earth', 'druidcraft', 'Earthen Shield: as a Bonus Action, raise a bulwark that gives you or a creature within 30 ft Half Cover until the start of your next turn. PB uses per Long Rest.', { activation: 'bonus', uses: { count: 'pb', recharge: 'long' } }),
  elementalScion('scion-of-elemental-fire', 'Scion of Elemental Fire', 'dancing-lights', 'Fervent Blaze: you also learn Produce Flame (same ability) and can cast it as a Bonus Action PB times per Long Rest.', { activation: 'bonus', uses: { count: 'pb', recharge: 'long' }, grants: { spells: [{ id: 'produce-flame' }] } }),
  elementalScion('scion-of-elemental-water', 'Scion of Elemental Water', 'thaumaturgy', 'Wave Surge: as a Bonus Action, a creature you see within 15 ft makes a STR save (DC 8 + PB + your chosen modifier; it may choose to fail) or is pushed or pulled up to 10 ft. PB uses per Long Rest.', { activation: 'bonus', uses: { count: 'pb', recharge: 'long' } }),
  ua('scion-of-the-outer-planes', 'Scion of the Outer Planes', WONDERS, 'Pick a type of plane: you gain its Resistance and its cantrip, castable without material components (INT, WIS or CHA). Astral: Psychic, Message. Chaotic: Necrotic, Minor Illusion. Evil: Necrotic, Chill Touch. Good: Radiant, Sacred Flame. Lawful: Radiant, Guidance. Outlands: Psychic, Mage Hand.', {
    choices: [
      {
        id: 'plane',
        kind: 'option',
        count: 1,
        label: 'Plane',
        options: UA_PLANES.map(([id, name, type, cantrip]) => ({ id, name, text: `${cap(type)} Resistance; ${nice(cantrip)}.`, grants: { resistances: [type], spells: [{ id: cantrip }] } })),
      },
      SPELL_ABILITY,
    ],
  }, { other: FIRST_LEVEL }),
  planar('agent-of-order', 'Agent of Order', 'Lawful Outer Plane', "Stasis Strike: once per turn when you damage a creature you see within 60 ft, deal +1d8 Force and force a WIS save (DC 8 + PB + the raised ability's modifier) or it is Restrained until the start of your next turn. PB uses per Long Rest.", { uses: { count: 'pb', recharge: 'long' } }),
  planar('baleful-scion', 'Baleful Scion', 'Evil Outer Plane', 'Life-Draining Grasp: once per turn when you hit with a melee weapon attack, deal +1d6 + PB Necrotic and regain that many HP. PB uses per Long Rest.', { uses: { count: 'pb', recharge: 'long' } }),
  planar('cohort-of-chaos', 'Cohort of Chaos', 'Chaotic Outer Plane', 'Chaotic Flare: on a 1 or 20 on an attack roll or save (or as a Bonus Action, PB times per Long Rest), roll a d4 for a flare lasting until the end of your next turn (no new flare until it ends): 1 Disruption Field: other creatures starting their turn in or first entering a 10-ft sphere around you take 1d8 Force. 2 Battle Fury: a creature you see has Advantage on attacks and Disadvantage on ability checks. 3 Unbound: spend movement to teleport that far to a space you see. 4 Wailing Winds: everyone within 60 ft, you included, has Disadvantage on WIS saves.', { activation: 'bonus', uses: { count: 'pb', recharge: 'long' } }),
  planar('righteous-heritor', 'Righteous Heritor', 'Good Outer Plane', 'Soothe Pain: when you or a creature you see within 30 ft takes damage, use your Reaction to reduce it by 1d10 + PB. PB uses per Long Rest.', { activation: 'reaction', uses: { count: 'pb', recharge: 'long' } }),
  planar('outlands-envoy', 'Outlands Envoy', undefined, 'You learn Misty Step and Tongues; cast each once per Long Rest without a slot (Tongues then needs no material component), or with your slots. Your Scion ability applies.', { grants: { spells: [{ id: 'misty-step' }, { id: 'tongues' }] } }),
  planar('planar-wanderer', 'Planar Wanderer', undefined, "Planar Adaptation: after each Long Rest, gain Resistance to Acid, Cold or Fire until the next. Portal Cracker: as an action, make a DC 20 WIS (Survival) check on a portal within 5 ft: success forces it open or shut for 1 hour (its key then needs a DC 20 INT (Arcana) check as an action); failure deals you 3d8 Force and you can't retry that portal until a Long Rest. Portal Sense: you know the direction to the last portal you used on this plane, and once per Long Rest, as an action, find portals within 30 ft not behind Total Cover.", {}, false),
];

// ───────────────────────────── Backgrounds ─────────────────────────────

const POUCH: StartingItem = { name: 'Pouch', weight: 1 };
const COMMON: StartingItem = { name: 'Common Clothes', weight: 3 };
const TRAVELER: StartingItem = { name: "Traveler's Clothes", weight: 4 };
const ITEM = (name: string, weight = 0): StartingItem => ({ name, weight });
const gear = (items: StartingItem[], gold: number) => ({ items, gold, goldInstead: 50 });
const featNote = (feat: string) => trait('feat-note', 'Origin Feat', `In the playtest this background grants the ${feat} feat, given here as your origin feat.`);

export const UA_BACKGROUNDS_2014: BackgroundDef[] = [
  {
    id: 'gate-warden-ua2014',
    name: 'Gate Warden (UA 2014)',
    source: SRC,
    summary: 'Playtest: you grew up beside a planar portal and learned its ways (Wonders of the Multiverse). (2014, adapted)',
    abilities: ['con', 'wis', 'cha'],
    feat: 'scion-of-the-outer-planes-ua2014',
    skills: ['persuasion', 'survival'],
    tool: "Thieves' Tools",
    equipment: gear([ITEM('Ring of keys to unknown locks'), ITEM('Blank Book', 5), ITEM('Ink Pen'), ITEM('Black Ink (bottle)'), TRAVELER, POUCH], 10),
    features: [trait('planar-infusion', 'Planar Infusion', 'You gain the Scion of the Outer Planes feat (your origin feat here), and you know where to get free modest food and lodging in the community where you grew up.')],
  },
  {
    id: 'giant-foundling-ua2014',
    name: 'Giant Foundling (UA 2014)',
    source: SRC,
    summary: 'Playtest: you were raised by or among giants (Wonders of the Multiverse). (2014, adapted)',
    abilities: ['str', 'con', 'wis'],
    feat: 'strike-of-the-giants-ua2014',
    skills: ['intimidation', 'survival'],
    tool: "Mason's Tools",
    equipment: gear([ITEM('Backpack', 5), TRAVELER, ITEM('Stone or sprig from home'), POUCH], 10),
    features: [featNote('Strike of the Giants')],
  },
  {
    id: 'knight-of-solamnia-ua2014',
    name: 'Knight of Solamnia (UA 2014)',
    source: SRC,
    summary: 'Playtest: you train under the strict code of the Knights of Solamnia (Heroes of Krynn). (2014, adapted)',
    abilities: ['str', 'con', 'cha'],
    feat: 'squire-of-solamnia-ua2014',
    skills: ['athletics', 'survival'],
    tool: { id: 'musical-instrument', kind: 'tool', count: 1, from: MUSICAL_INSTRUMENTS, label: 'Musical Instrument', tr: { label: 'Müzik Aleti' } },
    equipment: gear([ITEM('Insignia of rank'), ITEM('Playing Cards'), COMMON, POUCH], 10),
    features: [featNote('Squire of Solamnia')],
  },
  {
    id: 'mage-of-high-sorcery-ua2014',
    name: 'Mage of High Sorcery (UA 2014)',
    source: SRC,
    summary: "Playtest: you study under Krynn's Mages of High Sorcery and the three moons (Heroes of Krynn). (2014, adapted)",
    abilities: ['int', 'wis', 'cha'],
    feat: 'initiate-of-high-sorcery-ua2014',
    skills: ['arcana', 'history'],
    tool: "Calligrapher's Supplies",
    equipment: gear([ITEM('Colored Ink (bottle)'), ITEM('Ink Pen'), COMMON, POUCH], 10),
    features: [featNote('Initiate of High Sorcery')],
  },
  {
    id: 'planar-philosopher-ua2014',
    name: 'Planar Philosopher (UA 2014)',
    source: SRC,
    summary: 'Playtest: you follow a philosophy about the nature of the planes (Wonders of the Multiverse). (2014, adapted)',
    abilities: ['int', 'wis', 'cha'],
    feat: 'scion-of-the-outer-planes-ua2014',
    skills: ['arcana', 'persuasion'],
    tool: "Calligrapher's Supplies",
    equipment: gear([COMMON, POUCH], 10),
    features: [trait('conviction', 'Conviction', "You gain the Scion of the Outer Planes feat (your origin feat here), and members of your faction give you free modest food and lodging at their holdings and homes. The pouch's 10 GP is in coins from many worlds and planes.")],
  },
  {
    id: 'rune-carver-ua2014',
    name: 'Rune Carver (UA 2014)',
    source: SRC,
    summary: 'Playtest: you practice the runecraft first devised by giants (Wonders of the Multiverse). (2014, adapted)',
    abilities: ['dex', 'int', 'wis'],
    feat: 'rune-carver-apprentice-revised-ua2014',
    skills: ['history', 'perception'],
    tool: { id: 'artisans-tools', kind: 'tool', count: 1, from: ARTISANS_TOOLS, label: "Artisan's Tools", tr: { label: 'Zanaatkâr Aletleri' } },
    equipment: gear([ITEM("Artisan's Tools (same as above)"), ITEM('Small Knife'), ITEM('Whetstone', 1), COMMON, POUCH], 10),
    features: [featNote('Rune Carver Apprentice')],
  },
];

// ───────────────────────────── Spells ─────────────────────────────

const sp = (id: string, name: string, article: string, s: Omit<SpellDef, 'id' | 'name' | 'source'>): SpellDef => ({
  id: `${id}-ua2014`,
  name: `${name} (UA 2014)`,
  source: SRC,
  ...s,
  text: `Playtest: ${s.text} [UA: ${article}]`,
});
const SWW = ['sorcerer', 'warlock', 'wizard'];
const MM = 'Modern Magic';
const SS = 'Starter Spells';
const DO = 'Draconic Options';
const FRW = 'Fighter, Rogue, and Wizard';
const OBM = 'That Old Black Magic';
const V = { v: true, s: false };
const VS = { v: true, s: true };
const VSM = (m: string) => ({ v: true, s: true, m });

export const UA_SPELLS_2014: SpellDef[] = [
  // ── Cantrips ──
  sp('hand-of-radiance', 'Hand of Radiance', SS, {
    level: 0, school: 'evocation', classes: ['cleric'], castingTime: 'Action', range: '5 feet', components: VS, duration: 'Instantaneous', concentration: false, ritual: false,
    attackOrSave: 'CON save', effect: '1d6 Radiant',
    text: 'Radiance flares from your raised hand: each creature you choose within 5 feet that you can see makes a CON save or takes 1d6 Radiant damage.',
    upcast: 'Damage rises to 2d6 at level 5, 3d6 at level 11 and 4d6 at level 17.',
  }),
  sp('on-off', 'On/Off', MM, {
    level: 0, school: 'transmutation', classes: SWW, castingTime: 'Action', range: '60 feet', components: VS, duration: 'Instantaneous', concentration: false, ritual: false,
    text: 'Technomagic: switch an electronic device within range on or off, if it has a plain on/off control reachable from outside. Devices that need a software shutdown are unaffected.',
  }),
  sp('virtue', 'Virtue', SS, {
    level: 0, school: 'abjuration', classes: ['cleric'], castingTime: 'Action', range: 'Touch', components: VS, duration: '1 round', concentration: false, ritual: false,
    effect: '1d4+mod Temp HP',
    text: 'A creature you touch with at least 1 HP gains 1d4 + your spellcasting modifier Temporary HP, which vanish when the spell ends.',
  }),

  // ── Level 1 ──
  sp('acid-stream', 'Acid Stream', 'Spells and Magic Tattoos', {
    level: 1, school: 'evocation', classes: ['sorcerer', 'wizard'], castingTime: 'Action', range: 'Self (30-foot line)', components: VSM('a bit of rotten food'), duration: 'Up to 1 minute', concentration: true, ritual: false,
    attackOrSave: 'DEX save', effect: '3d4 Acid per turn',
    text: 'A 30-foot-long, 5-foot-wide line of acid: each creature in it makes a DEX save or is coated, taking 3d4 Acid damage at the start of each of its turns until the spell ends or someone uses an action to clean it off.',
    upcast: '+1d4 damage per slot level above 1.',
  }),
  sp('arcane-weapon', 'Arcane Weapon', 'The Artificer Returns', {
    level: 1, school: 'transmutation', classes: ['artificer'], castingTime: 'Bonus Action', range: 'Self', components: VS, duration: 'Up to 1 hour', concentration: true, ritual: false,
    effect: '+1d6 chosen type',
    text: 'A simple or martial weapon you hold deals an extra 1d6 Acid, Cold, Fire, Lightning, Poison or Thunder damage (your pick) on hits and counts as magical. Change the type as a Bonus Action.',
    upcast: 'With a level 3+ slot, Concentration can last up to 8 hours.',
  }),
  sp('guiding-hand', 'Guiding Hand', SS, {
    level: 1, school: 'divination', classes: ['bard', 'cleric', 'druid', 'wizard'], castingTime: '1 minute', range: '5 feet', components: VS, duration: 'Up to 8 hours', concentration: true, ritual: true,
    text: 'A Tiny glowing hand appears and leads you toward a major mapped landmark you name on your plane, staying 5 feet ahead as you follow and beckoning every 1d4 minutes when you stop. It fails if no map shows the place, and vanishes if you teleport or change planes.',
  }),
  sp('healing-elixir', 'Healing Elixir', SS, {
    level: 1, school: 'conjuration', classes: ['warlock', 'wizard'], castingTime: '1 minute', range: 'Self', components: VSM("alchemist's supplies"), duration: '24 hours', concentration: false, ritual: false,
    effect: 'Heal 2d4+2',
    text: 'You make a vial of elixir that lasts 24 hours or until used. A creature can drink it or give it to another as an action; the drinker regains 2d4 + 2 HP.',
  }),
  sp('id-insinuation', 'Id Insinuation', FRW, {
    level: 1, school: 'enchantment', classes: SWW, castingTime: 'Action', range: '60 feet', components: VS, duration: 'Up to 1 minute', concentration: true, ritual: false,
    attackOrSave: 'WIS save', effect: 'Incapacitated, 1d12 Psychic',
    text: 'A creature you see makes a WIS save or is Incapacitated. At the end of each of its turns it takes 1d12 Psychic damage and repeats the save, ending the spell on a success.',
  }),
  sp('infallible-relay', 'Infallible Relay', MM, {
    level: 1, school: 'divination', classes: SWW, castingTime: '1 minute', range: 'Self', components: VSM('a mobile phone'), duration: 'Up to 10 minutes', concentration: true, ritual: false,
    attackOrSave: 'CHA save',
    text: "Technomagic: the phone or similar device nearest a creature you have spoken with (within 100 feet of it, same plane) rings; it makes a CHA save or must answer. The clear call can't drop; it needs another CHA save to hang up. Fails if no device is near the target.",
  }),
  sp('puppet', 'Puppet', SS, {
    level: 1, school: 'enchantment', classes: ['bard', 'warlock', 'wizard'], castingTime: 'Action', range: '120 feet', components: V, duration: 'Instantaneous', concentration: false, ritual: false,
    attackOrSave: 'CON save',
    text: "A Humanoid you see makes a CON save or moves up to its Speed in a direction you choose, and you can make it drop what it holds. Humanoids immune to being Charmed are unaffected.",
  }),
  sp('remote-access', 'Remote Access', MM, {
    level: 1, school: 'transmutation', classes: SWW, castingTime: 'Action', range: '120 feet', components: VS, duration: '10 minutes', concentration: false, ritual: false,
    text: "Technomagic: operate one electronic device within range as if holding it, using only functions a hand user could reach.",
  }),
  sp('sense-emotion', 'Sense Emotion', SS, {
    level: 1, school: 'divination', classes: ['bard', 'warlock', 'wizard'], castingTime: 'Action', range: 'Self', components: VS, duration: 'Up to 1 minute', concentration: true, ritual: false,
    text: "On casting and as your action each turn, learn the main emotion of a Humanoid you see within 30 feet. Non-humanoids and creatures immune to being Charmed read as calm.",
  }),
  sp('sudden-awakening', 'Sudden Awakening', SS, {
    level: 1, school: 'enchantment', classes: ['bard', 'ranger', 'sorcerer', 'wizard'], castingTime: 'Bonus Action', range: '10 feet', components: V, duration: 'Instantaneous', concentration: false, ritual: false,
    text: 'Sleeping creatures you choose within range wake, and Prone creatures within range can stand without spending movement.',
  }),
  sp('unearthly-chorus', 'Unearthly Chorus', SS, {
    level: 1, school: 'illusion', classes: ['bard'], castingTime: 'Action', range: 'Self (30-foot radius)', components: V, duration: 'Up to 10 minutes', concentration: true, ritual: false,
    attackOrSave: 'CHA save',
    text: 'Music surrounds you (heard 100 feet away) and you have Advantage on Performance checks. As a Bonus Action each turn, a creature within 30 feet that sees you and hears it makes a CHA save (auto-success if you or allies attack it) or is friendly while it hears the music and 1 hour after; you have Advantage on Deception and Persuasion against it.',
  }),
  sp('wild-cunning', 'Wild Cunning', SS, {
    level: 1, school: 'transmutation', classes: ['druid', 'ranger'], castingTime: 'Action', range: '120 feet', components: VS, duration: 'Instantaneous', concentration: false, ritual: true,
    text: 'Nature spirits help with one task within range: find tracks (Advantage on Survival to follow them for 1 hour), food, clean water or shelter; or set up or pack away a camp with your gear.',
  }),

  // ── Level 2 ──
  sp('arcane-hacking', 'Arcane Hacking', MM, {
    level: 2, school: 'transmutation', classes: SWW, castingTime: 'Action', range: 'Self', components: VSM('hacking tools'), duration: 'Up to 1 hour', concentration: true, ritual: false,
    text: "Technomagic: Advantage on INT checks with hacking tools to break a foreign system's encryption or security, and you can break level 2 or lower protective spells (Arcane Lock, Glyph of Warding) with a hacking check against the caster's DC.",
    upcast: "With a level 3+ slot, you can try to counter a spell guarding the system of that level or lower.",
  }),
  sp('digital-phantom', 'Digital Phantom', MM, {
    level: 2, school: 'abjuration', classes: SWW, castingTime: 'Action', range: 'Self', components: VSM('a small piece of copper wire'), duration: 'Up to 1 hour', concentration: true, ritual: false,
    text: 'Technomagic: you and chosen users on your local network get +10 to INT checks to avoid detection in a computer system, and every trace of you is erased when you leave it.',
  }),
  sp('find-vehicle', 'Find Vehicle', MM, {
    level: 2, school: 'conjuration', classes: ['paladin', 'sorcerer', 'warlock', 'wizard'], castingTime: '10 minutes', range: '30 feet', components: VS, duration: '8 hours', concentration: false, ritual: false,
    text: "Technomagic: a celestial, fey or fiendish spirit takes the form of a nonmilitary land vehicle of your choice, with normal vehicle statistics. While driving it you are proficient, double your Proficiency Bonus on driving checks, and can extend self-only spells to it. It vanishes at 0 HP or when dismissed; one at a time.",
    upcast: 'Level 3: a water vehicle for six; level 5: an air vehicle for ten; level 7: any vehicle the GM allows.',
  }),
  sp('icingdeaths-frost', "Icingdeath's Frost", DO, {
    level: 2, school: 'evocation', classes: ['sorcerer', 'wizard'], castingTime: 'Action', range: 'Self (15-foot cone)', components: { v: false, s: true, m: 'a vial of meltwater' }, duration: 'Instantaneous', concentration: false, ritual: false,
    attackOrSave: 'CON save', effect: '3d8 Cold, Speed 0',
    text: 'A cone of icy energy: each creature in it makes a CON save, taking 3d8 Cold damage and being encased in ice (Speed 0) for 1 minute or until someone uses an action to break it on a failure, or half damage only on a success.',
    upcast: '+1d8 damage per slot level above 2.',
  }),
  sp('mental-barrier', 'Mental Barrier', FRW, {
    level: 2, school: 'abjuration', classes: SWW, castingTime: 'Reaction', range: 'Self', components: V, duration: '1 round', concentration: false, ritual: false,
    effect: 'Adv. INT/WIS/CHA saves',
    text: 'Cast when you must make an INT, WIS or CHA save: until the start of your next turn you have Advantage on those saves and Resistance to Psychic damage.',
  }),
  sp('mind-thrust', 'Mind Thrust', PSI, {
    level: 2, school: 'enchantment', classes: SWW, castingTime: 'Bonus Action', range: '60 feet', components: VS, duration: '1 round', concentration: false, ritual: false,
    attackOrSave: 'INT save', effect: '3d6 Psychic',
    text: 'A creature you see makes an INT save. On a failure it takes 3d6 Psychic damage, has no Reaction until the end of its next turn, and on that turn gets only one of its move, action or Bonus Action. On a success, half damage only.',
    upcast: 'One more target per slot level above 2 (all within 30 feet of each other).',
  }),
  sp('nathairs-mischief', "Nathair's Mischief", DO, {
    level: 2, school: 'illusion', classes: ['bard', 'sorcerer', 'wizard'], castingTime: 'Action', range: '60 feet', components: { v: false, s: true, m: 'a piece of crust from an apple pie' }, duration: 'Up to 1 minute', concentration: true, ritual: false,
    text: 'Fill a 20-foot cube with mischief and roll a d4: 1 WIS save or Charmed by you; 2 DEX save or Blinded; 3 WIS save or Incapacitated with giggles and moving randomly; 4 the cube is Difficult Terrain. Effects last until the start of your next turn; then you can move the cube 10 feet and roll again.',
  }),
  sp('spray-of-cards', 'Spray of Cards', WONDERS, {
    level: 2, school: 'conjuration', classes: ['bard', 'sorcerer', 'warlock', 'wizard'], castingTime: 'Action', range: 'Self (15-foot cone)', components: VSM('a deck of cards'), duration: 'Instantaneous', concentration: false, ritual: false,
    attackOrSave: 'WIS or DEX save', effect: 'Blinded or 2d10 Force',
    text: 'Spectral cards fill a 15-foot cone. Blinding: each creature makes a WIS save or is Blinded until the end of its next turn. Cutting: each creature makes a DEX save, taking 2d10 Force damage on a failure or half on a success.',
    upcast: 'Cutting damage +1d10 for every two slot levels above 2.',
  }),
  sp('thought-shield', 'Thought Shield', FRW, {
    level: 2, school: 'abjuration', classes: SWW, castingTime: 'Action', range: 'Touch', components: VS, duration: '8 hours', concentration: false, ritual: false,
    text: "The touched creature's mind can't be read or detected, telepathy reaches it only if it allows, and it has Advantage on saves against effects that test whether it is lying.",
  }),

  // ── Level 3 ──
  sp('antagonize', 'Antagonize', WONDERS, {
    level: 3, school: 'enchantment', classes: ['bard', 'sorcerer', 'warlock', 'wizard'], castingTime: 'Action', range: '30 feet', components: VSM('a playing card depicting a rogue'), duration: 'Instantaneous', concentration: false, ritual: false,
    attackOrSave: 'WIS save', effect: '4d4 Psychic',
    text: 'A creature within range makes a WIS save. On a failure it takes 4d4 Psychic damage and must use its Reaction to make a melee attack against another creature you choose; if none is in reach, it has Disadvantage on its next attack roll before the start of your next turn.',
    upcast: '+1d4 damage per slot level above 3.',
  }),
  sp('conjure-lesser-demon', 'Conjure Lesser Demon', OBM, {
    level: 3, school: 'conjuration', classes: ['sorcerer', 'wizard'], castingTime: 'Action', range: '60 feet', components: VSM('a vial of blood from an intelligent humanoid killed within the past 24 hours'), duration: 'Up to 1 hour', concentration: true, ritual: false,
    text: 'Summon up to eight manes or dretches, hostile to everyone; they act as a group on their own initiative and attack the nearest non-demons. You can use the blood to draw a protective circle around your space that they cannot cross or target into.',
    upcast: 'Level 6–7: sixteen demons; level 8–9: thirty-two.',
  }),
  sp('flame-stride', 'Flame Stride', DO, {
    level: 3, school: 'transmutation', classes: ['artificer', 'ranger', 'sorcerer', 'wizard'], castingTime: 'Bonus Action', range: 'Self', components: VS, duration: 'Up to 1 minute', concentration: true, ritual: false,
    effect: '+20 ft Speed, 1d6 Fire',
    text: 'Your Speed rises by 20 feet and your movement provokes no Opportunity Attacks. A creature or unattended object you move within 5 feet of takes 1d6 Fire damage (once per turn each).',
    upcast: 'Per slot level above 3: +5 feet Speed and +1d6 damage.',
  }),
  sp('haywire', 'Haywire', MM, {
    level: 3, school: 'enchantment', classes: SWW, castingTime: 'Action', range: '90 feet', components: VS, duration: 'Up to 1 minute', concentration: true, ritual: false,
    attackOrSave: 'WIS save',
    text: 'Technomagic: electronics in a 10-foot-radius sphere go haywire (a held device only if its holder fails a WIS save). Each of your turns roll a d6 per device: 1 shuts down until restarted; 2–4 does not work; 5 shocks its holder and one creature within 5 feet (DEX save, 6d6 Lightning, half on success); 6 works normally.',
    upcast: 'Radius +5 feet per slot level above 3.',
  }),
  sp('house-of-cards', 'House of Cards', WONDERS, {
    level: 3, school: 'conjuration', classes: ['artificer', 'bard', 'sorcerer', 'wizard'], castingTime: '1 minute', range: 'Touch', components: VSM('a deck of cards'), duration: '24 hours', concentration: false, ritual: false,
    text: "A three-story house of giant cards rises around you (30-, 20- and 10-foot square floors with ramps and open doorways), lifting creatures in the area; those inside or on top have Half Cover. Each card has AC 10 and 1 HP (immune to Poison and Psychic); whenever one is destroyed, roll a d6 and on 5–6 the house collapses and the spell ends.",
  }),
  sp('invisibility-to-cameras', 'Invisibility to Cameras', MM, {
    level: 3, school: 'illusion', classes: SWW, castingTime: 'Action', range: '10 feet', components: VSM('a scrap of black paper'), duration: 'Up to 1 minute', concentration: true, ritual: false,
    text: 'Technomagic: four creatures you choose within range, and what they carry, cannot be detected by cameras or electronic sensors. They remain visible to the eye.',
  }),
  sp('protection-from-ballistics', 'Protection from Ballistics', MM, {
    level: 3, school: 'abjuration', classes: SWW, castingTime: 'Action', range: 'Touch', components: VSM('a shell casing'), duration: 'Up to 10 minutes', concentration: true, ritual: false,
    text: 'Technomagic: the touched creature has Resistance to nonmagical bullet (ballistic) damage.',
  }),
  sp('psionic-blast', 'Psionic Blast', FRW, {
    level: 3, school: 'evocation', classes: SWW, castingTime: 'Action', range: 'Self (30-foot cone)', components: V, duration: 'Instantaneous', concentration: false, ritual: false,
    attackOrSave: 'DEX save', effect: '5d8 Force, push, Prone',
    text: 'A wave of mental force fills a 30-foot cone: each creature makes a DEX save, taking 5d8 Force damage, being pushed 20 feet away and knocked Prone on a failure, or half damage only on a success.',
    upcast: '+1d8 damage per slot level above 3.',
  }),
  sp('summon-warrior-spirit', 'Summon Warrior Spirit', WONDERS, {
    level: 3, school: 'conjuration', classes: SWW, castingTime: 'Action', range: '90 feet', components: VSM('a gilded playing card depicting a knight worth at least 300 gp'), duration: 'Up to 1 hour', concentration: true, ritual: false,
    text: "A barbarian, fighter or monk warrior spirit (Medium Undead; AC 13 + spell level, +2 for the fighter; HP 30, or 20 for the monk, +10 per level above 3) appears and fights for you, acting right after you and obeying your commands (it Dodges otherwise). It makes attacks equal to half the spell level: a reckless greataxe-style strike (1d12 + 3 + level Slashing, with Advantage, but attacks against it gain Advantage), a rallying strike that grants an ally 1d6 Temporary HP (1d6 + 3 + level Piercing, melee or thrown 20/60), or an unarmed strike that can knock Prone (1d4 + 3 + level, plus a Bonus Action Flurry strike), all using your spell attack.",
    upcast: "Use the slot's level in the stat block.",
  }),

  // ── Level 4 ──
  sp('conjure-barlgura', 'Conjure Barlgura', OBM, {
    level: 4, school: 'conjuration', classes: ['sorcerer', 'wizard'], castingTime: 'Action', range: '60 feet', components: VS, duration: 'Up to 10 minutes', concentration: false, ritual: false,
    text: 'A barlgura appears, hostile to all non-demons: on its own initiative it charges and attacks the nearest one it perceives (random if tied, wandering if none). With blood of a recently slain intelligent humanoid you can draw a circle around your space it cannot cross or target into.',
  }),
  sp('conjure-knowbot', 'Conjure Knowbot', MM, {
    level: 4, school: 'conjuration', classes: SWW, castingTime: 'Action', range: 'Touch', components: VS, duration: '10 minutes', concentration: false, ritual: false,
    text: 'Technomagic: a semi-sentient program appears in the touched computer system. As a Bonus Action you can have it perform a computer task that would take an action, using your INT and proficiencies (hacking tools included). Bond range 500 feet; beyond it, it fades in 2d4 rounds unless you return.',
    upcast: 'With a level 5+ slot: 1 hour, 1,000-foot bond, and it keeps working on its last task out of range.',
  }),
  sp('conjure-shadow-demon', 'Conjure Shadow Demon', OBM, {
    level: 4, school: 'conjuration', classes: ['sorcerer', 'wizard'], castingTime: 'Action', range: '60 feet', components: VSM('a vial of blood from an intelligent humanoid killed within the past 24 hours'), duration: 'Up to 1 hour', concentration: true, ritual: false,
    text: "A shadow demon obeys you on its own initiative while it can attack each turn and doesn't start its turn in bright light; otherwise it contests your CHA check (auto-winning beyond 100 feet) and breaks free if it wins. The blood can draw a protective circle around your space it cannot cross or target into.",
  }),
  sp('ego-whip', 'Ego Whip', FRW, {
    level: 4, school: 'enchantment', classes: ['bard', 'sorcerer', 'warlock', 'wizard'], castingTime: 'Action', range: '30 feet', components: V, duration: 'Up to 1 minute', concentration: true, ritual: false,
    attackOrSave: 'INT save',
    text: "A creature you see makes an INT save or has Disadvantage on attack rolls, ability checks and saves and can't cast spells; it repeats the save at the end of each of its turns, ending the spell on a success.",
  }),
  sp('raulothims-psychic-lance', "Raulothim's Psychic Lance", DO, {
    level: 4, school: 'enchantment', classes: ['bard', 'sorcerer', 'warlock', 'wizard'], castingTime: 'Action', range: '120 feet', components: V, duration: 'Instantaneous', concentration: false, ritual: false,
    attackOrSave: 'INT save', effect: '10d6 Psychic',
    text: "Target a creature you see, or name one: a named creature in range gets no benefit from cover or invisibility (if it isn't in range, the slot is not spent). It makes an INT save or takes 10d6 Psychic damage and is Incapacitated until the start of your next turn.",
    upcast: '+1d6 damage per slot level above 4.',
  }),
  sp('spirit-of-death', 'Spirit of Death', WONDERS, {
    level: 4, school: 'necromancy', classes: SWW, castingTime: 'Action', range: '60 feet', components: VSM('a gilded playing card depicting an avatar of death worth at least 400 gp'), duration: 'Up to 1 minute', concentration: true, ritual: false,
    text: 'A reaper spirit (Medium Undead; AC 11 + spell level; HP 40 + 10 per level above 4; fly 30 ft, hover; moves through objects) appears within 10 feet of a creature you see and haunts it, acting after you and attacking only that creature: half the spell level in scythe attacks with Advantage (1d10 + 3 + level Necrotic). Once per day it can frighten the target (WIS save; Speed 0 while Frightened). It vanishes at 0 HP or when the haunted creature drops to 0.',
    upcast: "Use the slot's level in the stat block.",
  }),
  sp('synchronicity', 'Synchronicity', MM, {
    level: 4, school: 'enchantment', classes: SWW, castingTime: 'Action', range: 'Touch', components: VS, duration: 'Up to 1 hour', concentration: true, ritual: false,
    text: "Technomagic: the touched creature meets no mundane delays (green lights, waiting elevators), moves at full speed through crowds, imposes Disadvantage on Opportunity Attacks its movement provokes, and has Advantage on Stealth and driving checks. Two such creatures in conflict contest CHA.",
  }),
  sp('system-backdoor', 'System Backdoor', MM, {
    level: 4, school: 'transmutation', classes: SWW, castingTime: '1 minute', range: 'Self', components: VSM('hacking tools'), duration: 'Up to 1 hour', concentration: true, ritual: false,
    text: 'Technomagic: create a hidden administrator login on a foreign computer system without technomagic protection, beating technomagic spells of level 3 or lower. When it ends, the login vanishes and logs show activity but no traceable user.',
    upcast: 'With a level 5+ slot, bypass technomagic spells up to the slot level.',
  }),

  // ── Level 5 ──
  sp('commune-with-city', 'Commune with City', MM, {
    level: 5, school: 'divination', classes: SWW, castingTime: '1 minute', range: 'Self', components: VS, duration: 'Instantaneous', concentration: false, ritual: true,
    text: 'Technomagic: learn up to three facts about the area within 1 mile (600 feet underground): terrain and water, notable buildings, plants, animals or people, powerful (CR 1+) celestials, fey, fiends, elementals or undead, planar influences, or power lines, wireless signals and active transit.',
  }),
  sp('conjure-vrock', 'Conjure Vrock', OBM, {
    level: 5, school: 'conjuration', classes: ['sorcerer', 'wizard'], castingTime: 'Action', range: '60 feet', components: VSM('a gem worth at least 100 gp, which the spell consumes'), duration: 'Up to 1 hour', concentration: true, ritual: false,
    text: "A vrock obeys you while the GM's secret CHA check for you (bonus = gem value / 20; DC 10, +2 each round) succeeds at the start of its turns. On a failure it breaks free and sells its services for treasure, attacking the nearest creatures for 1d6 rounds if no one pays before going home. You can draw a blood circle around your space it cannot cross.",
  }),
  sp('shutdown', 'Shutdown', MM, {
    level: 5, school: 'transmutation', classes: SWW, castingTime: 'Action', range: '120 feet', components: VS, duration: 'Up to 1 minute', concentration: true, ritual: false,
    attackOrSave: 'CON save',
    text: "Technomagic: unattended electronic devices within range shut down; a creature using one keeps it running with a CON save. No device in range can start up while the spell lasts.",
  }),
  sp('summon-draconic-spirit', 'Summon Draconic Spirit', DO, {
    level: 5, school: 'conjuration', classes: ['druid', 'sorcerer', 'wizard'], castingTime: 'Action', range: '60 feet', components: VSM("an art object from a dragon's hoard, worth at least 500 gp"), duration: 'Up to 1 hour', concentration: true, ritual: false,
    text: 'A chromatic, gem or metallic draconic spirit (Large Dragon; AC 14 + spell level; HP 50 + 10 per level above 5; fly 80, swim 30) fights for you, acting after you. Each turn it breathes a 30-foot cone (DEX save, 2d6 of one of its resisted types) and bites/claws half the spell level times (1d6 + 4 + level Piercing). You share one of its resistances while it lasts.',
    upcast: "Use the slot's level in the stat block.",
  }),

  // ── Level 6 ──
  sp('fizbans-platinum-shield', "Fizban's Platinum Shield", DO, {
    level: 6, school: 'abjuration', classes: ['sorcerer', 'wizard'], castingTime: 'Action', range: '60 feet', components: VSM('a platinum-plated dragon scale, worth at least 500 gp'), duration: 'Up to 1 minute', concentration: true, ritual: false,
    text: 'A silvery field (dim light 5 feet) surrounds a creature: it has Half Cover, Resistance to Acid, Cold, Fire, Lightning and Poison, and takes no damage on a successful DEX save for half (half on a failure). Move the field to another creature within 60 feet of it as a Bonus Action.',
  }),
  sp('otherworldly-form', 'Otherworldly Form', 'Spells and Magic Tattoos', {
    level: 6, school: 'transmutation', classes: ['cleric', 'sorcerer', 'warlock', 'wizard'], castingTime: 'Action', range: 'Self', components: VSM('an object engraved with a symbol of the Outer Planes, worth at least 500 gp'), duration: 'Up to 1 minute', concentration: true, ritual: false,
    effect: '+2 AC, fly 40, two attacks',
    text: 'Take a Lower or Upper Planes form: immunity to Fire and Poison damage and Poisoned (Lower) or Radiant and Necrotic damage and Charmed (Upper); spectral wings (Fly 40 feet); +2 AC; magical weapon attacks that can use your spellcasting modifier; and two attacks per Attack action (unless you already have Extra Attack).',
  }),
  sp('psychic-crush', 'Psychic Crush', FRW, {
    level: 6, school: 'enchantment', classes: SWW, castingTime: 'Action', range: '60 feet', components: VS, duration: '1 minute', concentration: false, ritual: false,
    attackOrSave: 'INT save', effect: '12d6 Psychic, Stunned',
    text: 'A creature you see makes an INT save: on a failure it takes 12d6 Psychic damage and is Stunned, repeating the save at the end of each of its turns; on a success, half damage only.',
  }),

  // ── Level 7 ──
  sp('conjure-hezrou', 'Conjure Hezrou', OBM, {
    level: 7, school: 'conjuration', classes: ['sorcerer', 'wizard'], castingTime: 'Action', range: '60 feet', components: VSM('food worth at least 100 gp, which the spell consumes'), duration: 'Up to 1 hour', concentration: true, ritual: false,
    text: "A hezrou obeys you while the GM's secret CHA check for you (bonus = food value / 20; DC 10, +2 each round) succeeds at the start of its turns. If it fails, it breaks free to devour corpses or attack and eat the nearest creatures, returning to the Abyss below half HP. You can draw a blood circle around your space it cannot cross.",
  }),
  sp('draconic-transformation', 'Draconic Transformation', DO, {
    level: 7, school: 'transmutation', classes: ['druid', 'sorcerer', 'wizard'], castingTime: 'Bonus Action', range: 'Self', components: VSM('a statuette of a dragon, worth at least 500 gp'), duration: 'Up to 1 minute', concentration: true, ritual: false,
    attackOrSave: 'DEX save', effect: '3d8 Force cone',
    text: 'You gain Blindsight 30 feet and spectral wings (Fly 40 feet). On casting and as a Bonus Action on later turns, breathe a 30-foot cone: DEX save, 3d8 Force damage, half on a success.',
  }),
];
