/**
 * 2014 races, part 2: the monstrous races (Volo's / Monsters of the Multiverse), the setting races
 * (Dragonlance, Eberron, Plane Shift, Ravenloft, Ravnica, Spelljammer,
 * Theros) and two charity-module races. Adapted to the 2024 builder: no ability score increases and no
 * languages (backgrounds give both). Text is our own short summary.
 */
import type { ChoiceDef, FeatureDef, OptionDef, SpeciesDef } from '../types';

const NO_ASI = 'No ability increases or languages: your background gives those (2024 rule).';

/** Species spells use one of these as their spellcasting ability (the player's pick). */
const SPELL_ABILITY: ChoiceDef = {
  id: 'spell-ability',
  kind: 'option',
  count: 1,
  label: 'Spellcasting ability for these spells',
  options: [
    { id: 'int', name: 'Intelligence', text: 'Use Intelligence for these spells.' },
    { id: 'wis', name: 'Wisdom', text: 'Use Wisdom for these spells.' },
    { id: 'cha', name: 'Charisma', text: 'Use Charisma for these spells.' },
  ],
};

const ABILITY_NAMES = { int: 'Intelligence', wis: 'Wisdom', cha: 'Charisma' } as const;

/** A fixed spellcasting ability, written as a one-option 'spell-ability' choice so the engine picks it up. */
function fixedAbility(ability: 'int' | 'wis' | 'cha'): ChoiceDef {
  const name = ABILITY_NAMES[ability];
  return { id: 'spell-ability', kind: 'option', count: 1, label: 'Spellcasting ability', options: [{ id: ability, name, text: `${name} is the spellcasting ability for these spells.` }] };
}

const ONCE = 'once per Long Rest without a spell slot';

const darkvision = (range: number): FeatureDef => ({
  id: 'darkvision',
  name: 'Darkvision',
  level: 1,
  text: `Darkvision with a range of ${range} feet.`,
  grants: { darkvision: range },
});

const feyAncestry: FeatureDef = { id: 'fey-ancestry', name: 'Fey Ancestry', level: 1, text: 'You have Advantage on saving throws to avoid or end the Charmed condition.' };

const powerfulBuild: FeatureDef = {
  id: 'powerful-build',
  name: 'Powerful Build',
  level: 1,
  text: 'You count as one size larger for carrying capacity and for the weight you can push, drag or lift.',
};

const goblinoid = 'You count as a goblinoid for anything that requires one.';

/** Ancestral Legacy of the Ravenloft lineages: with no race to replace in the app, you take the two skills. */
const ancestralLegacy: FeatureDef = {
  id: 'ancestral-legacy',
  name: 'Ancestral Legacy',
  level: 1,
  text: 'Taken at creation (not replacing an earlier race): you gain proficiency in two skills of your choice.',
  choices: [{ id: 'skills', kind: 'skill', count: 2 }],
};

const flight = (fly: number): FeatureDef => ({
  id: 'flight',
  name: 'Flight',
  level: 1,
  text: `You have a Fly Speed of ${fly} feet, but not while wearing Medium or Heavy armor.`,
  grants: { senses: [`Fly Speed ${fly} ft (no Medium/Heavy armor)`] },
});

const menacing: FeatureDef = { id: 'menacing', name: 'Menacing', level: 1, text: 'You gain proficiency in Intimidation.', grants: { skills: ['intimidation'] } };

const relentlessEndurance: FeatureDef = {
  id: 'relentless-endurance',
  name: 'Relentless Endurance',
  level: 1,
  uses: { count: 1, recharge: 'long' },
  text: "When you drop to 0 Hit Points but aren't killed outright, you can drop to 1 Hit Point instead.",
};

const savageAttacks: FeatureDef = {
  id: 'savage-attacks',
  name: 'Savage Attacks',
  level: 1,
  text: "When you score a Critical Hit with a melee weapon attack, roll one of the weapon's damage dice one extra time and add it to the critical damage.",
};

/** One option of a "Rules version" choice (Monsters of the Multiverse vs. the original book). */
function version(id: string, name: string, text: string, extra: Partial<OptionDef> = {}): OptionDef {
  return { id, name, text, ...extra };
}

const MPMM_VERSION = version('mpmm', 'Monsters of the Multiverse (latest)', 'Use the traits listed above as they are.');

function versionChoice(options: OptionDef[], text = 'Pick which printing of this race you use. The original version swaps some traits, as its text says.'): FeatureDef {
  return { id: 'rules-version', name: 'Rules Version', level: 1, text, choices: [{ id: 'version', kind: 'option', count: 1, label: 'Rules version', options }] };
}

export const SPECIES_2014_2: SpeciesDef[] = [
  // ── Monstrous races (Monsters of the Multiverse, with the Volo's printing as an option) ──
  {
    id: 'bugbear',
    name: 'Bugbear',
    source: 'mpmm2014',
    summary: `Long-limbed fey-touched goblinoids: extra reach, sneaky, and a brutal first strike. ${NO_ASI}`,
    creatureType: 'Humanoid',
    sizes: ['medium'],
    speed: 30,
    features: [
      darkvision(60),
      { ...feyAncestry, text: `${feyAncestry.text} ${goblinoid}` },
      { id: 'long-limbed', name: 'Long-Limbed', level: 1, text: 'Your melee attacks made on your own turn have 5 feet more reach.' },
      powerfulBuild,
      {
        id: 'sneaky',
        name: 'Sneaky',
        level: 1,
        text: 'You gain proficiency in Stealth, and you can move through and stop in a space big enough for a Small creature without squeezing.',
        grants: { skills: ['stealth'] },
      },
      { id: 'surprise-attack', name: 'Surprise Attack', level: 1, roll: { dice: '2d6', kind: 'damage', onHit: { name: 'Surprise Attack (before it acts)' } }, text: "When you hit a creature with an attack roll before it has taken a turn in this combat, it takes an extra 2d6 damage." },
      versionChoice([
        MPMM_VERSION,
        version(
          'volo',
          "Volo's Guide",
          "No Fey Ancestry and no small-space movement. Surprise Attack works only against a creature you surprise, on your first turn, once per combat.",
        ),
      ]),
    ],
  },
  {
    id: 'centaur',
    name: 'Centaur',
    source: 'mpmm2014',
    tags: ['movement'],
    summary: `Fey horse-folk: fast, charging hooves and a bond with nature. ${NO_ASI}`,
    creatureType: 'Fey',
    sizes: ['medium'],
    speed: 40,
    features: [
      {
        id: 'charge',
        name: 'Charge',
        level: 1,
        activation: 'bonus',
        text: 'If you move at least 30 feet straight toward a target and hit it with a melee weapon attack that turn, you can make one Hooves attack against it as a Bonus Action.',
      },
      {
        id: 'equine-build',
        name: 'Equine Build',
        level: 1,
        text: 'You count as one size larger for carrying capacity and pushing or dragging. Climbs that need hands and feet cost you 4 extra feet per foot moved instead of 1.',
      },
      { id: 'hooves', name: 'Hooves', level: 1, text: 'Your hooves are Unarmed Strikes that deal 1d6 + STR modifier Bludgeoning damage.', grants: { unarmed: { die: '1d6' } } },
      {
        id: 'natural-affinity',
        name: 'Natural Affinity',
        level: 1,
        text: 'You gain proficiency in Animal Handling, Medicine, Nature or Survival.',
        choices: [{ id: 'skill', kind: 'skill', count: 1, from: ['animalHandling', 'medicine', 'nature', 'survival'] }],
      },
      versionChoice([
        MPMM_VERSION,
        version('ravnica-theros', 'Ravnica / Theros', 'Same traits, but your Hooves deal 1d4 + STR modifier Bludgeoning damage (Guildmaster\'s Guide to Ravnica, Mythic Odysseys of Theros).'),
      ]),
    ],
  },
  {
    id: 'goblin-2014',
    name: 'Goblin (2014)',
    source: 'mpmm2014',
    summary: `Small, nimble goblinoids who punish bigger foes and slip away. ${NO_ASI}`,
    creatureType: 'Humanoid',
    sizes: ['small'],
    speed: 30,
    features: [
      darkvision(60),
      { ...feyAncestry, text: `${feyAncestry.text} ${goblinoid}` },
      {
        id: 'fury-of-the-small',
        name: 'Fury of the Small',
        level: 1,
        uses: { count: 'pb', recharge: 'long' },
        roll: { dice: '{pb}', kind: 'damage', label: 'Same type', onHit: { spends: true, oncePerTurn: true, name: 'Fury of the Small (larger target)' } },
        text: 'Once per turn, when you damage a creature larger than you with an attack or spell, deal extra damage equal to your Proficiency Bonus.',
      },
      { id: 'nimble-escape', name: 'Nimble Escape', level: 1, activation: 'bonus', text: 'You can take the Disengage or Hide action as a Bonus Action on each of your turns.' },
      versionChoice([
        MPMM_VERSION,
        version('volo', "Volo's Guide", 'No Fey Ancestry. Fury of the Small adds damage equal to your level instead, once per Short or Long Rest.'),
      ]),
    ],
  },
  {
    id: 'hobgoblin',
    name: 'Hobgoblin',
    source: 'mpmm2014',
    summary: `Fey-touched goblinoids who thrive on reciprocity: bonus-action Help with a boon and luck from nearby allies. ${NO_ASI}`,
    creatureType: 'Humanoid',
    sizes: ['medium'],
    speed: 30,
    features: [
      darkvision(60),
      { ...feyAncestry, text: `${feyAncestry.text} ${goblinoid}` },
      {
        id: 'fey-gift',
        name: 'Fey Gift',
        level: 1,
        activation: 'bonus',
        uses: { count: 'pb', recharge: 'long' },
        text: 'You can take the Help action as a Bonus Action. From level 3, each Help also grants one boon. Hospitality: you and the helped creature gain 1d6 + PB Temporary Hit Points. Passage: you both gain 10 feet of Speed until the start of your next turn. Spite: until the start of your next turn, the first target the helped creature hits with an attack roll has Disadvantage on its next attack roll within 1 minute.',
      },
      {
        id: 'fortune-from-the-many',
        name: 'Fortune from the Many',
        level: 1,
        uses: { count: 'pb', recharge: 'long' },
        text: 'When you miss an attack or fail an ability check or saving throw, add a bonus equal to the number of allies you can see within 30 feet (maximum +3).',
      },
      versionChoice([
        MPMM_VERSION,
        version(
          'volo',
          "Volo's Guide",
          'Replaces Fey Ancestry, Fey Gift and Fortune from the Many. Martial Training: proficiency with Light armor and two martial weapons of your choice. Saving Face: once per Short or Long Rest, when you miss an attack or fail a check or save, add the number of allies you see within 30 feet (maximum +5).',
          { grants: { armor: ['light'] } },
        ),
      ]),
    ],
  },
  {
    id: 'kobold',
    name: 'Kobold',
    source: 'mpmm2014',
    summary: `Small draconic folk with a rallying cry and a dragon-touched legacy. ${NO_ASI}`,
    creatureType: 'Humanoid',
    sizes: ['small'],
    speed: 30,
    features: [
      darkvision(60),
      {
        id: 'draconic-cry',
        name: 'Draconic Cry',
        level: 1,
        activation: 'bonus',
        uses: { count: 'pb', recharge: 'long' },
        text: 'Bonus Action: cry out at enemies within 10 feet. Until the start of your next turn, you and your allies have Advantage on attack rolls against those of them that could hear you.',
      },
      {
        id: 'kobold-legacy',
        name: 'Kobold Legacy',
        level: 1,
        text: 'Choose how your draconic connection shows.',
        choices: [
          {
            id: 'legacy',
            kind: 'option',
            count: 1,
            label: 'Kobold legacy',
            options: [
              {
                id: 'craftiness',
                name: 'Craftiness',
                text: 'Proficiency in Arcana, Investigation, Medicine, Sleight of Hand or Survival.',
                choices: [{ id: 'skill', kind: 'skill', count: 1, from: ['arcana', 'investigation', 'medicine', 'sleightOfHand', 'survival'] }],
              },
              { id: 'defiance', name: 'Defiance', text: 'Advantage on saving throws to avoid or end the Frightened condition.' },
              {
                id: 'draconic-sorcery',
                name: 'Draconic Sorcery',
                text: 'You learn one Sorcerer cantrip.',
                choices: [{ id: 'cantrip', kind: 'cantrip', count: 1, spellList: 'sorcerer' }, SPELL_ABILITY],
              },
            ],
          },
        ],
      },
      versionChoice([
        MPMM_VERSION,
        version(
          'volo',
          "Volo's Guide",
          'Replaces Draconic Cry and Kobold Legacy. Grovel, Cower and Beg: as an action, once per Short or Long Rest, allies gain Advantage on attacks against enemies within 10 feet of you that can see you, until the end of your next turn. Pack Tactics: Advantage on an attack roll when an ally that isn\'t Incapacitated is within 5 feet of the target. Sunlight Sensitivity: Disadvantage on attack rolls and sight-based Perception checks when you, your target or what you look at is in direct sunlight.',
        ),
      ]),
    ],
  },
  {
    id: 'lizardfolk',
    name: 'Lizardfolk',
    source: 'mpmm2014',
    summary: `Scaly swimmers with a biting maw, natural armor and a feeding frenzy. ${NO_ASI}`,
    creatureType: 'Humanoid',
    sizes: ['medium'],
    speed: 30,
    features: [
      { id: 'swim-speed', name: 'Swimmer', level: 1, text: 'You have a Swim Speed equal to your Speed.', grants: { senses: ['Swim Speed = Speed'] } },
      { id: 'bite', name: 'Bite', level: 1, text: 'Your bite is an Unarmed Strike that deals 1d6 + STR modifier Slashing damage.', grants: { unarmed: { die: '1d6' } } },
      { id: 'hold-breath', name: 'Hold Breath', level: 1, text: 'You can hold your breath for up to 15 minutes.' },
      {
        id: 'hungry-jaws',
        name: 'Hungry Jaws',
        level: 1,
        activation: 'bonus',
        uses: { count: 'pb', recharge: 'long' },
        roll: { dice: '{pb}', kind: 'temp' },
        text: 'Bonus Action: make a Bite attack. On a hit you also gain Temporary Hit Points equal to your Proficiency Bonus.',
      },
      {
        id: 'natural-armor',
        name: 'Natural Armor',
        level: 1,
        text: 'Without armor, your base AC is 13 + your DEX modifier (use it if armor would give less). Shields work normally.',
        grants: { unarmoredAc: { abilities: [], base: 13 } },
      },
      {
        id: 'natures-intuition',
        name: "Nature's Intuition",
        level: 1,
        text: 'You gain proficiency in two of Animal Handling, Medicine, Nature, Perception, Stealth and Survival.',
        choices: [{ id: 'skills', kind: 'skill', count: 2, from: ['animalHandling', 'medicine', 'nature', 'perception', 'stealth', 'survival'] }],
      },
      versionChoice([
        MPMM_VERSION,
        version(
          'volo',
          "Volo's Guide",
          "Bite deals Piercing damage; Hungry Jaws gives Temporary Hit Points equal to your CON modifier (minimum 1), once per Short or Long Rest; the skill list leaves out Medicine. Cunning Artisan: during a Short Rest, turn bone and hide from a slain Small or larger beast, construct, dragon, monstrosity or plant into a shield, club, javelin or 1d4 darts or blowgun needles (you need a blade or artisan's tools).",
        ),
      ]),
    ],
  },
  {
    id: 'minotaur',
    name: 'Minotaur',
    source: 'mpmm2014',
    summary: `Bull-headed brutes who gore, shove and never lose their way. ${NO_ASI}`,
    creatureType: 'Humanoid',
    sizes: ['medium'],
    speed: 30,
    features: [
      { id: 'horns', name: 'Horns', level: 1, text: 'Your horns are Unarmed Strikes that deal 1d6 + STR modifier Piercing damage.', grants: { unarmed: { die: '1d6' } } },
      { id: 'goring-rush', name: 'Goring Rush', level: 1, activation: 'bonus', text: 'Right after you Dash and move at least 20 feet on your turn, you can make one Horns attack as a Bonus Action.' },
      {
        id: 'hammering-horns',
        name: 'Hammering Horns',
        level: 1,
        activation: 'bonus',
        text: 'Right after you hit with a melee attack as part of the Attack action, you can use a Bonus Action to push a target within 5 feet and no more than one size larger: it makes a STR save (DC 8 + PB + STR mod) or is pushed up to 10 feet away.',
      },
      { id: 'labyrinthine-recall', name: 'Labyrinthine Recall', level: 1, text: 'You always know which way is north and have Advantage on Wisdom (Survival) checks to navigate or track.' },
      versionChoice([
        MPMM_VERSION,
        version('ravnica-theros', 'Ravnica / Theros', 'Replaces Labyrinthine Recall with Imposing Presence: proficiency in Intimidation or Persuasion.', {
          choices: [{ id: 'skill', kind: 'skill', count: 1, from: ['intimidation', 'persuasion'] }],
        }),
      ]),
    ],
  },
  {
    id: 'orc-2014',
    name: 'Orc (2014)',
    source: 'mpmm2014',
    summary: `Tough, driven warriors: bonus-action dashes and refusing to fall. ${NO_ASI}`,
    creatureType: 'Humanoid',
    sizes: ['medium'],
    speed: 30,
    features: [
      { id: 'adrenaline-rush', name: 'Adrenaline Rush', level: 1, activation: 'bonus', uses: { count: 'pb', recharge: 'long' }, roll: { dice: '{pb}', kind: 'temp' }, text: 'You can take the Dash action as a Bonus Action, gaining Temporary Hit Points equal to your Proficiency Bonus each time.' },
      darkvision(60),
      powerfulBuild,
      relentlessEndurance,
      versionChoice([
        MPMM_VERSION,
        version(
          'volo',
          "Volo's / Eberron / Wildemount",
          'Replaces Adrenaline Rush and Relentless Endurance. Aggressive: as a Bonus Action, move up to your Speed toward an enemy you can see or hear, ending closer to it. Primal Intuition: proficiency in two of Animal Handling, Insight, Intimidation, Medicine, Nature, Perception and Survival.',
          { choices: [{ id: 'skills', kind: 'skill', count: 2, from: ['animalHandling', 'insight', 'intimidation', 'medicine', 'nature', 'perception', 'survival'] }] },
        ),
      ]),
    ],
  },
  {
    id: 'shifter-2014',
    name: 'Shifter (2014)',
    source: 'mpmm2014',
    tags: ['shapechange'],
    summary: `Lycanthrope-blooded people who let the beast out for a minute, with one of four shifting kinds. ${NO_ASI}`,
    creatureType: 'Humanoid',
    sizes: ['medium'],
    speed: 30,
    features: [
      {
        id: 'bestial-instincts',
        name: 'Bestial Instincts',
        level: 1,
        text: 'You gain proficiency in Acrobatics, Athletics, Intimidation or Survival.',
        choices: [{ id: 'skill', kind: 'skill', count: 1, from: ['acrobatics', 'athletics', 'intimidation', 'survival'] }],
      },
      darkvision(60),
      {
        id: 'shifting',
        name: 'Shifting',
        level: 1,
        activation: 'bonus',
        uses: { count: 'pb', recharge: 'long' },
        roll: { dice: '{pb}+{pb}', kind: 'temp' },
        text: 'Bonus Action: take on a bestial look for 1 minute (or until you die or revert as a Bonus Action), gaining Temporary Hit Points equal to 2 × your Proficiency Bonus, plus your shifting option.',
        choices: [
          {
            id: 'kind',
            kind: 'option',
            count: 1,
            label: 'Shifting option',
            options: [
              { id: 'beasthide', name: 'Beasthide', text: 'Gain 1d6 extra Temporary Hit Points when you shift, and +1 AC while shifted.' },
              {
                id: 'longtooth',
                name: 'Longtooth',
                text: 'When you shift, and as a Bonus Action on later turns while shifted, make a fang Unarmed Strike dealing 1d6 + STR modifier Piercing damage.',
              },
              {
                id: 'swiftstride',
                name: 'Swiftstride',
                text: 'While shifted, +10 feet Speed, and when a creature ends its turn within 5 feet of you, you can use your Reaction to move up to 10 feet without provoking Opportunity Attacks.',
              },
              {
                id: 'wildhunt',
                name: 'Wildhunt',
                text: "While shifted, Advantage on Wisdom checks, and no creature within 30 feet can attack you with Advantage unless you're Incapacitated.",
              },
            ],
          },
        ],
      },
      versionChoice([
        MPMM_VERSION,
        version(
          'eberron',
          'Eberron: Rising from the Last War',
          "Replaces Bestial Instincts with Keen Senses (Perception). Shifting is once per Short or Long Rest and gives Temporary Hit Points equal to your level + CON modifier (minimum 1). Your subrace adds a skill (Beasthide Athletics, Longtooth Intimidation, Swiftstride Acrobatics, Wildhunt Survival); Longtooth's bite is a Bonus Action only on turns after you shift; Swiftstride reacts only to enemies; Wildhunt instead gets Advantage on Wisdom checks plus Mark the Scent: once per Short or Long Rest, as a Bonus Action mark a creature within 10 feet; until your next Long Rest you double your PB on checks to find it and always know where it is within 60 feet.",
          {
            grants: { skills: ['perception'] },
            choices: [{ id: 'subrace-skill', kind: 'skill', count: 1, from: ['athletics', 'intimidation', 'acrobatics', 'survival'], label: 'Subrace skill (matches your shifting option)' }],
          },
        ),
      ]),
    ],
  },
  {
    id: 'yuan-ti',
    name: 'Yuan-Ti',
    source: 'mpmm2014',
    summary: `Serpent-blooded people who shrug off spells and poison and speak to snakes. ${NO_ASI}`,
    creatureType: 'Humanoid',
    sizes: ['small', 'medium'],
    speed: 30,
    features: [
      darkvision(60),
      { id: 'magic-resistance', name: 'Magic Resistance', level: 1, text: 'You have Advantage on saving throws against spells.' },
      {
        id: 'poison-resilience',
        name: 'Poison Resilience',
        level: 1,
        text: 'You have Resistance to Poison damage and Advantage on saves to avoid or end the Poisoned condition.',
        grants: { resistances: ['poison'] },
      },
      {
        id: 'serpentine-spellcasting',
        name: 'Serpentine Spellcasting',
        level: 1,
        text: 'You know Poison Spray, and you can cast Animal Friendship at will, targeting only snakes. Level 3: Suggestion, ' + ONCE + ', or with level 2+ slots.',
        grants: { spells: [{ id: 'poison-spray' }, { id: 'animal-friendship' }] },
        choices: [SPELL_ABILITY],
      },
      { id: 'serpentine-spellcasting-3', name: 'Serpentine Spellcasting: Suggestion', level: 3, text: `Suggestion, ${ONCE}, or with level 2+ slots.`, grants: { spells: [{ id: 'suggestion' }] } },
      versionChoice([
        MPMM_VERSION,
        version(
          'volo',
          "Volo's Guide (Pureblood)",
          'Medium only. Magic Resistance also covers other magical effects. Immunity to Poison damage and the Poisoned condition instead of Poison Resilience. Charisma is the ability for your spells.',
          { grants: { immunities: ['poison'], conditionImmunities: ['poisoned'] } },
        ),
      ]),
    ],
  },
  {
    id: 'grung',
    name: 'Grung',
    source: 'adv2014',
    summary: `Small poisonous frogfolk who climb, leap and need water daily (One Grung Above). ${NO_ASI}`,
    creatureType: 'Humanoid',
    sizes: ['small'],
    speed: 25,
    features: [
      { id: 'arboreal-alertness', name: 'Arboreal Alertness', level: 1, text: 'You gain proficiency in Perception.', grants: { skills: ['perception'] } },
      { id: 'climber', name: 'Sticky Pads', level: 1, text: 'You have a Climb Speed of 25 feet.', grants: { senses: ['Climb Speed 25 ft'] } },
      { id: 'amphibious', name: 'Amphibious', level: 1, text: 'You can breathe air and water.', grants: { senses: ['Breathes water'] } },
      {
        id: 'poison-immunity',
        name: 'Poison Immunity',
        level: 1,
        text: 'You are immune to Poison damage and the Poisoned condition.',
        grants: { immunities: ['poison'], conditionImmunities: ['poisoned'] },
      },
      {
        id: 'poisonous-skin',
        name: 'Poisonous Skin',
        level: 1,
        text: 'A creature that grapples you or touches your skin makes a DC 12 CON save or is Poisoned for 1 minute, repeating the save at the end of each turn once out of contact. You can also coat a piercing weapon as part of an attack: on a hit the target makes a DC 12 CON save or takes 2d4 Poison damage.',
      },
      { id: 'standing-leap', name: 'Standing Leap', level: 1, text: 'Your Long Jump is up to 25 feet and your High Jump up to 15 feet, with or without a running start.' },
      {
        id: 'water-dependency',
        name: 'Water Dependency',
        level: 1,
        text: 'If you go a day without immersing yourself in water for at least 1 hour, you gain 1 Exhaustion level at the end of it, removable only by magic or by an hour of immersion.',
      },
    ],
  },
  {
    id: 'goblin-dankwood',
    name: 'Dankwood Goblin',
    source: 'adv2014',
    summary: `Animal-loving forest goblins who talk with small beasts (Adventures with Muk). ${NO_ASI}`,
    creatureType: 'Humanoid',
    sizes: ['small'],
    speed: 30,
    features: [
      darkvision(60),
      { id: 'speak-with-small-beasts', name: 'Speak with Small Beasts', level: 1, text: 'With sounds and gestures you can share simple ideas with Small or smaller Beasts.' },
      { id: 'nimble-escape', name: 'Nimble Escape', level: 1, activation: 'bonus', text: 'You can take the Disengage or Hide action as a Bonus Action on each of your turns.' },
    ],
  },

  // ── Dragonlance ──────────────────────────────────────────────────────────
  {
    id: 'kender',
    name: 'Kender',
    source: 'dsdq2014',
    summary: `Fearless, curious small folk who taunt foes into attacking them. ${NO_ASI}`,
    creatureType: 'Humanoid',
    sizes: ['small'],
    speed: 30,
    features: [
      {
        id: 'fearless',
        name: 'Fearless',
        level: 1,
        uses: { count: 1, recharge: 'long' },
        text: 'You have Advantage on saves to avoid or end the Frightened condition, and when you fail one, you can succeed instead (once per Long Rest).',
      },
      {
        id: 'kender-aptitude',
        name: 'Kender Aptitude',
        level: 1,
        text: 'You gain proficiency in Insight, Investigation, Sleight of Hand, Stealth or Survival.',
        choices: [{ id: 'skill', kind: 'skill', count: 1, from: ['insight', 'investigation', 'sleightOfHand', 'stealth', 'survival'] }],
      },
      {
        id: 'taunt',
        name: 'Taunt',
        level: 1,
        activation: 'bonus',
        uses: { count: 'pb', recharge: 'long' },
        text: 'Bonus Action: needle a creature within 60 feet that can hear and understand you. It makes a WIS save (DC 8 + PB + your INT, WIS or CHA modifier, chosen once) or has Disadvantage on attack rolls against anyone but you until the start of your next turn.',
        choices: [{ ...SPELL_ABILITY, label: 'Ability for the Taunt DC' }],
      },
    ],
  },

  // ── Eberron ──────────────────────────────────────────────────────────────
  {
    id: 'kalashtar-2014',
    name: 'Kalashtar (2014)',
    source: 'erlw2014',
    summary: `Humans bonded to a dream spirit: strong-willed, psychic-resistant telepaths. ${NO_ASI}`,
    creatureType: 'Humanoid',
    sizes: ['medium'],
    speed: 30,
    features: [
      { id: 'dual-mind', name: 'Dual Mind', level: 1, text: 'You have Advantage on all Wisdom saving throws.' },
      { id: 'mental-discipline', name: 'Mental Discipline', level: 1, text: 'You have Resistance to Psychic damage.', grants: { resistances: ['psychic'] } },
      {
        id: 'mind-link',
        name: 'Mind Link',
        level: 1,
        text: 'You can speak telepathically to a creature you can see within 10 feet × your level, if it understands a language. As an action you can let one such creature answer telepathically for 1 hour (or until you end it as an action); only one creature at a time.',
        grants: { senses: ['Telepathy (10 ft × level, creatures you can see)'] },
      },
      { id: 'severed-from-dreams', name: 'Severed from Dreams', level: 1, text: "Spells and effects that need you to dream (like Dream) don't affect you; sleep effects still do." },
    ],
  },
  {
    id: 'warforged-2014',
    name: 'Warforged (2014)',
    source: 'erlw2014',
    tags: ['defense'],
    summary: `Living constructs built for war: armored bodies, no need to eat, breathe or sleep. ${NO_ASI}`,
    creatureType: 'Humanoid',
    sizes: ['medium'],
    speed: 30,
    features: [
      {
        id: 'constructed-resilience',
        name: 'Constructed Resilience',
        level: 1,
        text: "Advantage on saves against being Poisoned and Resistance to Poison damage. You don't eat, drink or breathe, are immune to disease, and don't sleep (magic can't put you to sleep).",
        grants: { resistances: ['poison'] },
      },
      {
        id: 'sentrys-rest',
        name: "Sentry's Rest",
        level: 1,
        text: 'For a Long Rest you spend at least 6 hours inactive and motionless instead of sleeping; you look inert but stay conscious and can see and hear.',
      },
      {
        id: 'integrated-protection',
        name: 'Integrated Protection',
        level: 1,
        text: "+1 AC. You can only don armor you're proficient with, and fitting or removing it takes 1 hour of contact (you can rest meanwhile); while you live, it can't be removed against your will.",
        grants: { ac: 1 },
      },
      {
        id: 'specialized-design',
        name: 'Specialized Design',
        level: 1,
        text: 'You gain proficiency in one skill and one tool of your choice.',
        choices: [
          { id: 'skill', kind: 'skill', count: 1 },
          { id: 'tool', kind: 'tool', count: 1 },
        ],
      },
    ],
  },

  // ── Plane Shift (unofficial Magic: the Gathering supplements) ────────────
  {
    id: 'aetherborn',
    name: 'Aetherborn',
    source: 'planeShift2014',
    setting: 'kaladesh',
    summary: `Short-lived beings condensed from aether (Kaladesh): necrotic resistance and a menacing air. ${NO_ASI}`,
    creatureType: 'Humanoid',
    sizes: ['medium'],
    speed: 30,
    features: [
      darkvision(60),
      { id: 'born-of-aether', name: 'Born of Aether', level: 1, text: 'You have Resistance to Necrotic damage.', grants: { resistances: ['necrotic'] } },
      menacing,
    ],
  },
  {
    id: 'aven',
    name: 'Aven',
    source: 'planeShift2014',
    setting: 'amonkhet',
    tags: ['movement'],
    summary: `Bird-headed fliers of Amonkhet, ibis-headed scholars or hawk-headed archers. ${NO_ASI}`,
    creatureType: 'Humanoid',
    sizes: ['medium'],
    speed: 25,
    features: [
      flight(30),
      {
        id: 'aven-kind',
        name: 'Aven Kind',
        level: 1,
        text: 'Choose ibis-headed or hawk-headed.',
        choices: [
          {
            id: 'kind',
            kind: 'option',
            count: 1,
            label: 'Aven kind',
            options: [
              { id: 'ibis', name: "Ibis-Headed (Kefnet's Blessing)", text: "Add half your Proficiency Bonus (round down) to Intelligence checks that don't already use it." },
              {
                id: 'hawk',
                name: 'Hawk-Headed (Hawkeyed)',
                text: "Proficiency in Perception, and attacking at long range doesn't give your ranged weapon attacks Disadvantage.",
                grants: { skills: ['perception'] },
              },
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'khenra',
    name: 'Khenra',
    source: 'planeShift2014',
    setting: 'amonkhet',
    summary: `Jackal-headed twins of Amonkhet: swift, trained with khopesh and spear, bound to a twin. ${NO_ASI}`,
    creatureType: 'Humanoid',
    sizes: ['medium'],
    speed: 35,
    features: [
      {
        id: 'khenra-weapon-training',
        name: 'Khenra Weapon Training',
        level: 1,
        text: 'You are proficient with the khopesh (treat as a scimitar-like martial weapon), spear and javelin.',
        grants: { otherWeapons: ['Khopesh', 'Spear', 'Javelin'] },
      },
      {
        id: 'khenra-twins',
        name: 'Khenra Twins',
        level: 1,
        text: "While your living twin is in sight, you can reroll a 1 on an attack roll, ability check or saving throw (you must use the new roll). If your twin is dead or you had none, you can't be Frightened.",
      },
    ],
  },
  {
    id: 'kor',
    name: 'Kor',
    source: 'planeShift2014',
    setting: 'zendikar',
    summary: `Slender, nomadic climbers of Zendikar: lucky, brave and sure-handed. ${NO_ASI}`,
    creatureType: 'Humanoid',
    sizes: ['medium'],
    speed: 30,
    features: [
      { id: 'climb-speed', name: 'Climber', level: 1, text: "You have a Climb Speed of 30 feet while you aren't encumbered or in Heavy armor.", grants: { senses: ['Climb Speed 30 ft (no Heavy armor)'] } },
      { id: 'kor-climbing', name: 'Kor Climbing', level: 1, text: 'You gain proficiency in Athletics and Acrobatics.', grants: { skills: ['athletics', 'acrobatics'] } },
      { id: 'lucky', name: 'Lucky', level: 1, text: 'When you roll a 1 on the d20 of an attack roll, ability check or saving throw, reroll it and use the new roll.' },
      { id: 'brave', name: 'Brave', level: 1, text: 'You have Advantage on saving throws against being Frightened.' },
    ],
  },
  {
    id: 'merfolk',
    name: 'Merfolk',
    source: 'planeShift2014',
    summary: `Amphibious people of Ixalan and Zendikar with a cantrip from their subrace or creed. ${NO_ASI}`,
    creatureType: 'Humanoid',
    sizes: ['medium'],
    speed: 30,
    features: [
      { id: 'swim-speed', name: 'Swimmer', level: 1, text: 'You have a Swim Speed of 30 feet.', grants: { senses: ['Swim Speed 30 ft'] } },
      { id: 'amphibious', name: 'Amphibious', level: 1, text: 'You can breathe air and water.', grants: { senses: ['Breathes water'] } },
      {
        id: 'heritage',
        name: 'Subrace or Creed',
        level: 1,
        text: 'Ixalan merfolk pick green or blue; Zendikar merfolk pick a creed.',
        choices: [
          {
            id: 'heritage',
            kind: 'option',
            count: 1,
            label: 'Subrace / creed',
            options: [
              {
                id: 'green',
                name: 'Green Merfolk (Ixalan)',
                text: 'Mask of the Wild: you can try to hide when only lightly obscured by foliage, rain, snow, mist or similar. You learn one Druid cantrip (Wisdom).',
                choices: [{ id: 'cantrip', kind: 'cantrip', count: 1, spellList: 'druid' }, fixedAbility('wis')],
              },
              {
                id: 'blue',
                name: 'Blue Merfolk (Ixalan)',
                text: 'Lore of the Waters: proficiency in History and Nature. You learn one Wizard cantrip (Intelligence).',
                grants: { skills: ['history', 'nature'] },
                choices: [{ id: 'cantrip', kind: 'cantrip', count: 1, spellList: 'wizard' }, fixedAbility('int')],
              },
              {
                id: 'emeria',
                name: 'Emeria (Wind) Creed (Zendikar)',
                text: 'Proficiency in Deception and Persuasion. You learn one Druid cantrip (Wisdom).',
                grants: { skills: ['deception', 'persuasion'] },
                choices: [{ id: 'cantrip', kind: 'cantrip', count: 1, spellList: 'druid' }, fixedAbility('wis')],
              },
              {
                id: 'ula',
                name: 'Ula (Water) Creed (Zendikar)',
                text: "Proficiency in Survival and with Navigator's Tools. You learn one Wizard cantrip (Intelligence).",
                grants: { skills: ['survival'], tools: ["Navigator's Tools"] },
                choices: [{ id: 'cantrip', kind: 'cantrip', count: 1, spellList: 'wizard' }, fixedAbility('int')],
              },
              {
                id: 'cosi',
                name: 'Cosi (Trickster) Creed (Zendikar)',
                text: 'Proficiency in Sleight of Hand and Stealth. You learn one Bard cantrip (Charisma).',
                grants: { skills: ['sleightOfHand', 'stealth'] },
                choices: [{ id: 'cantrip', kind: 'cantrip', count: 1, spellList: 'bard' }, fixedAbility('cha')],
              },
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'naga-planeshift',
    name: 'Naga (Amonkhet)',
    source: 'planeShift2014',
    setting: 'amonkhet',
    summary: `Serpent-bodied people of Amonkhet with a venomous bite and a constricting coil. ${NO_ASI}`,
    creatureType: 'Humanoid',
    sizes: ['medium'],
    speed: 30,
    features: [
      { id: 'speed-burst', name: 'Speed Burst', level: 1, activation: 'bonus', text: 'Bonus Action, with both hands free: your Speed rises by 5 feet until the end of your turn.' },
      {
        id: 'natural-weapons',
        name: 'Natural Weapons',
        level: 1,
        text: "Bite (Unarmed Strike): 1d4 + STR modifier Piercing damage, and the target makes a CON save (DC 8 + PB + CON mod) or takes 1d4 Poison damage. Constrict (Unarmed Strike): 1d6 + STR modifier Bludgeoning damage and the target is Grappled (escape DC 8 + PB + STR mod) and Restrained while grappled; you can't constrict another creature meanwhile.",
      },
      {
        id: 'poison-immunity',
        name: 'Poison Immunity',
        level: 1,
        text: 'You are immune to Poison damage and the Poisoned condition.',
        grants: { immunities: ['poison'], conditionImmunities: ['poisoned'] },
      },
      { id: 'poison-affinity', name: 'Poison Affinity', level: 1, text: "You gain proficiency with the Poisoner's Kit.", grants: { tools: ["Poisoner's Kit"] } },
    ],
  },
  {
    id: 'siren',
    name: 'Siren',
    source: 'planeShift2014',
    setting: 'ixalan',
    tags: ['movement'],
    summary: `Winged bird-folk of Ixalan who fly and charm with song. ${NO_ASI}`,
    creatureType: 'Humanoid',
    sizes: ['medium'],
    speed: 25,
    features: [
      flight(30),
      {
        id: 'sirens-song',
        name: "Siren's Song",
        level: 1,
        text: 'You know Friends and cast it without Material components (Charisma).',
        grants: { spells: [{ id: 'friends', ability: 'cha' }] },
      },
    ],
  },
  {
    id: 'vampire',
    name: 'Vampire',
    source: 'planeShift2014',
    summary: `Living vampires of Ixalan and Zendikar who drain blood to heal. ${NO_ASI}`,
    creatureType: 'Humanoid',
    sizes: ['medium'],
    speed: 30,
    features: [
      darkvision(60),
      { id: 'vampiric-resistance', name: 'Vampiric Resistance', level: 1, text: 'You have Resistance to Necrotic damage.', grants: { resistances: ['necrotic'] } },
      {
        id: 'bloodthirst',
        name: 'Bloodthirst',
        level: 1,
        text: "Make a melee attack against a willing creature or one you've Grappled or that is Incapacitated or Restrained. On a hit it takes 1 Piercing and 1d6 Necrotic damage, its Hit Point maximum drops by the Necrotic damage until it finishes a Long Rest (it dies at 0), and you regain that many Hit Points.",
      },
      {
        id: 'plane',
        name: 'Home Plane',
        level: 1,
        text: 'Your plane adds one more trait.',
        choices: [
          {
            id: 'plane',
            kind: 'option',
            count: 1,
            label: 'Home plane',
            options: [
              {
                id: 'ixalan',
                name: 'Ixalan (Feast of Blood)',
                text: 'After you drain blood with Bloodthirst, for 1 minute your Speed rises by 10 feet and you have Advantage on Strength and Dexterity checks and saving throws.',
              },
              {
                id: 'zendikar',
                name: 'Zendikar',
                text: 'Your Bloodthirst attack can use Strength or Dexterity, and a Humanoid killed by it rises as a null.',
              },
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'goblin-ixalan',
    name: 'Goblin (Ixalan)',
    source: 'planeShift2014',
    setting: 'ixalan',
    summary: `Jungle goblins of Ixalan who scramble up anything. ${NO_ASI}`,
    creatureType: 'Humanoid',
    sizes: ['small'],
    speed: 25,
    features: [
      darkvision(60),
      { id: 'agile-climber', name: 'Agile Climber', level: 1, text: "You have a Climb Speed of 25 feet, but not in Medium or Heavy armor.", grants: { senses: ['Climb Speed 25 ft (no Medium/Heavy armor)'] } },
    ],
  },
  {
    id: 'goblin-zendikar',
    name: 'Goblin (Zendikar)',
    source: 'planeShift2014',
    setting: 'zendikar',
    summary: `Hardy goblins of Zendikar, resistant to fire and psychic harm, from one of three tribes. ${NO_ASI}`,
    creatureType: 'Humanoid',
    sizes: ['small'],
    speed: 25,
    features: [
      darkvision(60),
      {
        id: 'grit',
        name: 'Grit',
        level: 1,
        text: 'You have Resistance to Fire and Psychic damage, and without armor your AC is 11 + your DEX modifier.',
        grants: { resistances: ['fire', 'psychic'], unarmoredAc: { abilities: [], base: 11 } },
      },
      {
        id: 'tribe',
        name: 'Tribe',
        level: 1,
        text: 'Choose your tribe.',
        choices: [
          {
            id: 'tribe',
            kind: 'option',
            count: 1,
            label: 'Tribe',
            options: [
              { id: 'grotag', name: 'Grotag (Tamer)', text: 'Proficiency in Animal Handling.', grants: { skills: ['animalHandling'] } },
              { id: 'lavastep', name: 'Lavastep (Grit)', text: 'Advantage on Dexterity (Stealth) checks to hide in rocky or underground places.' },
              { id: 'tuktuk', name: 'Tuktuk (Cunning)', text: "Proficiency with Thieves' Tools.", grants: { tools: ["Thieves' Tools"] } },
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'orc-ixalan',
    name: 'Orc (Ixalan)',
    source: 'planeShift2014',
    setting: 'ixalan',
    summary: `Brutal orcs of Ixalan: menacing, relentless and savage on a critical. ${NO_ASI}`,
    creatureType: 'Humanoid',
    sizes: ['medium'],
    speed: 30,
    features: [darkvision(60), menacing, relentlessEndurance, savageAttacks],
  },
  {
    id: 'minotaur-amonkhet',
    name: 'Minotaur (Amonkhet)',
    source: 'planeShift2014',
    setting: 'amonkhet',
    summary: `Horned warriors of Amonkhet: menacing, relentless and savage on a critical. ${NO_ASI}`,
    creatureType: 'Humanoid',
    sizes: ['medium'],
    speed: 30,
    features: [
      { id: 'horns', name: 'Natural Weapon', level: 1, text: 'Your horns are Unarmed Strikes that deal 1d6 + STR modifier Bludgeoning damage.', grants: { unarmed: { die: '1d6' } } },
      menacing,
      relentlessEndurance,
      savageAttacks,
    ],
  },
  {
    id: 'vedalken-kaladesh',
    name: 'Vedalken (Kaladesh)',
    source: 'planeShift2014',
    setting: 'kaladesh',
    summary: `Blue-skinned inventors of Kaladesh, steady against magic and versed in aether devices. ${NO_ASI}`,
    creatureType: 'Humanoid',
    sizes: ['medium'],
    speed: 30,
    features: [
      { id: 'vedalken-cunning', name: 'Vedalken Cunning', level: 1, text: 'You have Advantage on Intelligence, Wisdom and Charisma saving throws against magic.' },
      {
        id: 'aether-lore',
        name: 'Aether Lore',
        level: 1,
        text: 'On Intelligence (History) checks about magic items or aether-powered devices, add twice your Proficiency Bonus instead of any normal proficiency.',
      },
    ],
  },

  // ── Ravenloft (Van Richten's Guide) ──────────────────────────────────────
  {
    id: 'dhampir-2014',
    name: 'Dhampir (2014)',
    source: 'vrgr2014',
    summary: `Living people with a vampire's hunger: fast, wall-crawling, with an empowering bite. ${NO_ASI}`,
    creatureType: 'Humanoid',
    sizes: ['small', 'medium'],
    speed: 35,
    features: [
      ancestralLegacy,
      darkvision(60),
      { id: 'deathless-nature', name: 'Deathless Nature', level: 1, text: "You don't need to breathe." },
      {
        id: 'spider-climb',
        name: 'Spider Climb',
        level: 1,
        text: 'You have a Climb Speed equal to your Speed. From level 3, you can move up, down and across vertical surfaces and along ceilings with your hands free.',
        grants: { senses: ['Climb Speed = Speed'] },
      },
      {
        id: 'vampiric-bite',
        name: 'Vampiric Bite',
        level: 1,
        uses: { count: 'pb', recharge: 'long' },
        roll: { dice: '1d4+{mod:con}', kind: 'damage', label: 'Piercing (bite)' },
        text: "Your bite is a simple melee weapon you're proficient with, using CON instead of STR for attack and damage: 1d4 Piercing. You have Advantage with it while at half Hit Points or fewer. When it hits a creature that isn't a Construct or Undead, you can spend a use to either regain Hit Points equal to the Piercing damage, or add that number to your next ability check or attack roll.",
      },
    ],
  },
  {
    id: 'hexblood-2014',
    name: 'Hexblood (2014)',
    source: 'vrgr2014',
    summary: `Hag-touched fey people with a spying token, Hex and Disguise Self. ${NO_ASI}`,
    creatureType: 'Fey',
    sizes: ['small', 'medium'],
    speed: 30,
    features: [
      ancestralLegacy,
      darkvision(60),
      {
        id: 'eerie-token',
        name: 'Eerie Token',
        level: 1,
        activation: 'bonus',
        uses: { count: 1, recharge: 'long' },
        text: "Bonus Action: remove a lock of hair, nail or tooth; it stays magical until you finish a Long Rest (the part regrows). Within 10 miles of it you can, as an action, send a message of up to 25 words to whoever holds it, or enter a 1-minute trance to see and hear from the token (you're Blinded and Deafened to your own surroundings); the trance destroys the token.",
      },
      {
        id: 'hex-magic',
        name: 'Hex Magic',
        level: 1,
        text: `You can cast Disguise Self and Hex, each ${ONCE}, or with spell slots.`,
        grants: { spells: [{ id: 'disguise-self' }, { id: 'hex' }] },
        choices: [SPELL_ABILITY],
      },
    ],
  },
  {
    id: 'reborn-2014',
    name: 'Reborn (2014)',
    source: 'vrgr2014',
    summary: `People who came back from death: tireless, poison-hardy and touched by past lives. ${NO_ASI}`,
    creatureType: 'Humanoid',
    sizes: ['small', 'medium'],
    speed: 30,
    features: [
      ancestralLegacy,
      {
        id: 'deathless-nature',
        name: 'Deathless Nature',
        level: 1,
        text: "Advantage on saves against disease and being Poisoned, Resistance to Poison damage, and Advantage on Death Saving Throws. You don't eat, drink, breathe or sleep (magic can't put you to sleep); 4 hours of conscious, motionless inactivity give you a Long Rest.",
        grants: { resistances: ['poison'] },
      },
      {
        id: 'knowledge-from-a-past-life',
        name: 'Knowledge from a Past Life',
        level: 1,
        uses: { count: 'pb', recharge: 'long' },
        roll: { dice: '1d6', kind: 'other', label: 'Added to the check' },
        text: 'When you make an ability check with a skill, you can roll a d6 after seeing the d20 and add it to the check.',
      },
    ],
  },

  // ── Ravnica (Guildmaster's Guide) ────────────────────────────────────────
  {
    id: 'loxodon',
    name: 'Loxodon',
    source: 'ggr2014',
    summary: `Calm elephant-folk with thick hide, a nimble trunk and a keen nose. ${NO_ASI}`,
    creatureType: 'Humanoid',
    sizes: ['medium'],
    speed: 30,
    features: [
      powerfulBuild,
      { id: 'loxodon-serenity', name: 'Loxodon Serenity', level: 1, text: 'You have Advantage on saving throws against being Charmed or Frightened.' },
      {
        id: 'natural-armor',
        name: 'Natural Armor',
        level: 1,
        text: 'Without armor, your AC is 12 + your CON modifier (use it if armor would give less). Shields work normally.',
        grants: { unarmoredAc: { abilities: ['con'], base: 12, noDex: true } },
      },
      {
        id: 'trunk',
        name: 'Trunk',
        level: 1,
        text: "Your trunk has 5-foot reach, lifts 5 × your STR score in pounds and works as a snorkel. It can lift, drop, hold, push or pull things or creatures, open and close doors and containers, grapple, or make Unarmed Strikes, but can't wield weapons or shields, use tools or magic items, or perform Somatic components.",
      },
      { id: 'keen-smell', name: 'Keen Smell', level: 1, text: 'You have Advantage on Perception, Survival and Investigation checks that involve smell.' },
    ],
  },
  {
    id: 'simic-hybrid',
    name: 'Simic Hybrid',
    source: 'ggr2014',
    summary: `People reshaped by Simic biomancy with animal enhancements at levels 1 and 5. ${NO_ASI}`,
    creatureType: 'Humanoid',
    sizes: ['medium'],
    speed: 30,
    features: [
      darkvision(60),
      {
        id: 'animal-enhancement-1',
        name: 'Animal Enhancement',
        level: 1,
        text: 'Choose one level 1 enhancement now; you gain another at level 5.',
        choices: [
          {
            id: 'enhancement',
            kind: 'option',
            count: 1,
            label: 'Level 1 enhancement',
            group: 'simic-enhancements',
            options: [
              {
                id: 'manta-glide',
                name: 'Manta Glide',
                text: "When you fall and aren't Incapacitated, subtract up to 100 feet from the fall for damage and glide 2 feet sideways for every 1 foot down.",
              },
              { id: 'nimble-climber', name: 'Nimble Climber', text: 'You have a Climb Speed equal to your Speed.', grants: { senses: ['Climb Speed = Speed'] } },
              {
                id: 'underwater-adaptation',
                name: 'Underwater Adaptation',
                text: 'You breathe air and water and have a Swim Speed equal to your Speed.',
                grants: { senses: ['Swim Speed = Speed', 'Breathes water'] },
              },
            ],
          },
        ],
      },
      {
        id: 'animal-enhancement-5',
        name: 'Animal Enhancement (Level 5)',
        level: 5,
        text: 'Choose another enhancement: one of the level 1 options you lack, or a level 5 option.',
        choices: [
          {
            id: 'enhancement',
            kind: 'option',
            count: 1,
            label: 'Level 5 enhancement',
            group: 'simic-enhancements',
            options: [
              {
                id: 'manta-glide',
                name: 'Manta Glide',
                text: "When you fall and aren't Incapacitated, subtract up to 100 feet from the fall for damage and glide 2 feet sideways for every 1 foot down.",
              },
              { id: 'nimble-climber', name: 'Nimble Climber', text: 'You have a Climb Speed equal to your Speed.', grants: { senses: ['Climb Speed = Speed'] } },
              {
                id: 'underwater-adaptation',
                name: 'Underwater Adaptation',
                text: 'You breathe air and water and have a Swim Speed equal to your Speed.',
                grants: { senses: ['Swim Speed = Speed', 'Breathes water'] },
              },
              {
                id: 'grappling-appendages',
                name: 'Grappling Appendages',
                text: "Two extra claws or tentacles: each is an Unarmed Strike dealing 1d6 + STR modifier Bludgeoning damage, and right after a hit you can try to grapple the target as a Bonus Action. They can't use weapons, magic items or other fine equipment.",
                grants: { unarmed: { die: '1d6' } },
              },
              { id: 'carapace', name: 'Carapace', text: "+1 AC while you aren't wearing Heavy armor.", grants: { ac: 1 } },
              {
                id: 'acid-spit',
                name: 'Acid Spit',
                text: 'Action: spit acid at a creature or object you can see within 30 feet; it makes a DEX save (DC 8 + PB + CON mod) or takes 2d10 Acid damage (3d10 at level 11, 4d10 at level 17). Uses equal to your CON modifier per Long Rest.',
              },
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'vedalken',
    name: 'Vedalken',
    source: 'ggr2014',
    summary: `Cool-headed, precise blue-skinned scholars who can breathe underwater for a while. ${NO_ASI}`,
    creatureType: 'Humanoid',
    sizes: ['medium'],
    speed: 30,
    features: [
      { id: 'vedalken-dispassion', name: 'Vedalken Dispassion', level: 1, text: 'You have Advantage on all Intelligence, Wisdom and Charisma saving throws.' },
      {
        id: 'tireless-precision',
        name: 'Tireless Precision',
        level: 1,
        text: 'You gain proficiency in one of Arcana, History, Investigation, Medicine, Performance or Sleight of Hand, and with one tool. Add 1d4 to ability checks with that skill or tool.',
        choices: [
          { id: 'skill', kind: 'skill', count: 1, from: ['arcana', 'history', 'investigation', 'medicine', 'performance', 'sleightOfHand'] },
          { id: 'tool', kind: 'tool', count: 1 },
        ],
      },
      {
        id: 'partially-amphibious',
        name: 'Partially Amphibious',
        level: 1,
        uses: { count: 1, recharge: 'long' },
        text: 'You can breathe underwater for up to 1 hour by absorbing oxygen through your skin.',
      },
    ],
  },

  // ── Spelljammer (Astral Adventurer's Guide) ──────────────────────────────
  {
    id: 'astral-elf',
    name: 'Astral Elf',
    source: 'sais2014',
    summary: `Elves of the Astral Sea who blink short distances and draw new skills from shared memory. ${NO_ASI}`,
    creatureType: 'Humanoid',
    sizes: ['medium'],
    speed: 30,
    features: [
      {
        id: 'astral-fire',
        name: 'Astral Fire',
        level: 1,
        text: 'You learn Dancing Lights, Light or Sacred Flame. You count as an elf for anything that requires one.',
        choices: [{ id: 'cantrip', kind: 'cantrip', count: 1, from: ['dancing-lights', 'light', 'sacred-flame'] }, SPELL_ABILITY],
      },
      darkvision(60),
      feyAncestry,
      { id: 'keen-senses', name: 'Keen Senses', level: 1, text: 'You gain proficiency in Perception.', grants: { skills: ['perception'] } },
      {
        id: 'starlight-step',
        name: 'Starlight Step',
        level: 1,
        activation: 'bonus',
        uses: { count: 'pb', recharge: 'long' },
        text: 'Bonus Action: teleport up to 30 feet to an unoccupied space you can see.',
      },
      {
        id: 'astral-trance',
        name: 'Astral Trance',
        level: 1,
        text: "You don't sleep and magic can't put you to sleep; a Long Rest takes 4 hours of conscious trance. After each trance, gain proficiency in one skill and one weapon or tool of your choice until your next Long Rest.",
        choices: [{ id: 'skill', kind: 'skill', count: 1, onSheet: true, label: 'Skill until your next Long Rest', tr: { label: 'Sonraki Uzun Dinlenmeye [Long Rest] kadar beceri' } }, { id: 'tool', kind: 'tool', count: 1, onSheet: true, label: 'Tool until your next Long Rest', tr: { label: 'Sonraki Uzun Dinlenmeye [Long Rest] kadar alet' } }],
      },
    ],
  },
  {
    id: 'autognome',
    name: 'Autognome',
    source: 'sais2014',
    summary: `Small mechanical gnomes: armored casing, a d4 boost and repairable by magic. ${NO_ASI}`,
    creatureType: 'Construct',
    sizes: ['small'],
    speed: 30,
    features: [
      {
        id: 'armored-casing',
        name: 'Armored Casing',
        level: 1,
        text: 'Without armor, your base AC is 13 + your DEX modifier.',
        grants: { unarmoredAc: { abilities: [], base: 13 } },
      },
      {
        id: 'built-for-success',
        name: 'Built for Success',
        level: 1,
        uses: { count: 'pb', recharge: 'long' },
        roll: { dice: '1d4', kind: 'other', label: 'Added to the roll' },
        text: 'Add a d4 to an attack roll, ability check or saving throw after seeing the d20 but before the result is known.',
      },
      {
        id: 'healing-machine',
        name: 'Healing Machine',
        level: 1,
        text: 'When Mending is cast on you, you can spend a Hit Point Die and regain its roll + CON modifier (minimum 1). Cure Wounds, Healing Word, Mass Cure Wounds, Mass Healing Word and Spare the Dying work on you.',
      },
      {
        id: 'mechanical-nature',
        name: 'Mechanical Nature',
        level: 1,
        text: "Resistance to Poison damage, immunity to disease, and Advantage on saves against being Paralyzed or Poisoned. You don't eat, drink or breathe.",
        grants: { resistances: ['poison'] },
      },
      { id: 'sentrys-rest', name: "Sentry's Rest", level: 1, text: 'For a Long Rest you spend at least 6 hours inactive and motionless instead of sleeping, staying conscious.' },
      { id: 'specialized-design', name: 'Specialized Design', level: 1, text: 'You gain proficiency with two tools of your choice.', choices: [{ id: 'tools', kind: 'tool', count: 2 }] },
    ],
  },
  {
    id: 'giff',
    name: 'Giff',
    source: 'sais2014',
    summary: `Hippo-headed gun enthusiasts: mighty, swimming, firearm masters with an astral spark. ${NO_ASI}`,
    creatureType: 'Humanoid',
    sizes: ['medium'],
    speed: 30,
    features: [
      { id: 'swim-speed', name: 'Swimmer', level: 1, text: 'You have a Swim Speed equal to your Speed.', grants: { senses: ['Swim Speed = Speed'] } },
      {
        id: 'astral-spark',
        name: 'Astral Spark',
        level: 1,
        uses: { count: 'pb', recharge: 'long' },
        roll: { dice: '{pb}', kind: 'damage', label: 'Force', onHit: { spends: true, oncePerTurn: true, name: 'Astral Spark' } },
        text: 'Once per turn, when you hit with a simple or martial weapon, deal extra Force damage equal to your Proficiency Bonus.',
      },
      {
        id: 'firearms-mastery',
        name: 'Firearms Mastery',
        level: 1,
        text: "You are proficient with all firearms, ignore their Loading property, and long range doesn't give your firearm attacks Disadvantage.",
        grants: { otherWeapons: ['Firearms'] },
      },
      {
        id: 'hippo-build',
        name: 'Hippo Build',
        level: 1,
        text: 'Advantage on Strength checks and Strength saving throws; you count as one size larger for carrying capacity and the weight you can push, drag or lift.',
      },
    ],
  },
  {
    id: 'hadozee',
    name: 'Hadozee',
    source: 'sais2014',
    summary: `Gliding simian sailors with handy feet and a damage-dodging reflex. ${NO_ASI}`,
    creatureType: 'Humanoid',
    sizes: ['small', 'medium'],
    speed: 30,
    features: [
      { id: 'climb-speed', name: 'Climber', level: 1, text: 'You have a Climb Speed equal to your Speed.', grants: { senses: ['Climb Speed = Speed'] } },
      {
        id: 'dexterous-feet',
        name: 'Dexterous Feet',
        level: 1,
        activation: 'bonus',
        text: 'As a Bonus Action you can use your feet to handle an object, open or close a door or container, or pick up or set down a Tiny object.',
      },
      {
        id: 'glide',
        name: 'Glide',
        level: 1,
        activation: 'reaction',
        text: 'When you fall at least 10 feet, use your Reaction to glide horizontally up to your Speed in a direction you choose, taking no falling damage.',
      },
      {
        id: 'hadozee-dodge',
        name: 'Hadozee Dodge',
        level: 1,
        activation: 'reaction',
        uses: { count: 'pb', recharge: 'long' },
        roll: { dice: '1d6+{pb}', kind: 'other', label: 'Damage reduced' },
        text: 'When you take damage, use your Reaction to roll 1d6 + your Proficiency Bonus and reduce the damage by that much.',
      },
    ],
  },
  {
    id: 'plasmoid',
    name: 'Plasmoid',
    source: 'sais2014',
    tags: ['shapechange'],
    summary: `Shape-changing oozes that squeeze through cracks and resist acid and poison. ${NO_ASI}`,
    creatureType: 'Ooze',
    sizes: ['small', 'medium'],
    speed: 30,
    features: [
      {
        id: 'amorphous',
        name: 'Amorphous',
        level: 1,
        text: 'You can squeeze through a space 1 inch wide if you wear and carry nothing, and you have Advantage on checks to start or escape a grapple.',
      },
      darkvision(60),
      { id: 'hold-breath', name: 'Hold Breath', level: 1, text: 'You can hold your breath for 1 hour.' },
      {
        id: 'natural-resilience',
        name: 'Natural Resilience',
        level: 1,
        text: 'You have Resistance to Acid and Poison damage and Advantage on saves against being Poisoned.',
        grants: { resistances: ['acid', 'poison'] },
      },
      {
        id: 'shape-self',
        name: 'Shape Self',
        level: 1,
        activation: 'action',
        text: "Action: form a head, one or two arms and legs and makeshift hands and feet (wearing clothes and armor for your size), or return to a blob. Bonus Action: extend or reabsorb a pseudopod up to 10 feet long that can handle an object, a door or container, or a Tiny object; it can't attack, activate magic items or lift over 10 pounds.",
      },
    ],
  },
  {
    id: 'thri-kreen',
    name: 'Thri-kreen',
    source: 'sais2014',
    summary: `Four-armed insectoid telepaths with a color-shifting carapace who never sleep. ${NO_ASI}`,
    creatureType: 'Monstrosity',
    sizes: ['small', 'medium'],
    speed: 30,
    features: [
      {
        id: 'chameleon-carapace',
        name: 'Chameleon Carapace',
        level: 1,
        activation: 'action',
        text: 'Without armor, your base AC is 13 + your DEX modifier. As an action, you can match the color and texture of your surroundings, gaining Advantage on Dexterity (Stealth) checks to hide there.',
        grants: { unarmoredAc: { abilities: [], base: 13 } },
      },
      darkvision(60),
      {
        id: 'secondary-arms',
        name: 'Secondary Arms',
        level: 1,
        text: 'Your two smaller arms can handle an object, open or close a door or container, pick up or set down a Tiny object, or wield a Light weapon.',
      },
      { id: 'sleepless', name: 'Sleepless', level: 1, text: "You don't need sleep and can stay conscious through a Long Rest, as long as you avoid strenuous activity." },
      {
        id: 'thri-kreen-telepathy',
        name: 'Thri-kreen Telepathy',
        level: 1,
        text: "You can't speak non-thri-kreen languages without magic; instead you send thoughts to willing creatures within 120 feet that understand a language. The link breaks beyond 120 feet, if either of you is Incapacitated, or if either ends it.",
        grants: { senses: ['Telepathy 120 ft'] },
      },
    ],
  },

  // ── Theros (Mythic Odysseys) ─────────────────────────────────────────────
  {
    id: 'leonin',
    name: 'Leonin',
    source: 'mot2014',
    summary: `Proud lion-folk of the plains with claws and a frightening roar. ${NO_ASI}`,
    creatureType: 'Humanoid',
    sizes: ['medium'],
    speed: 35,
    features: [
      darkvision(60),
      { id: 'claws', name: 'Claws', level: 1, text: 'Your claws are Unarmed Strikes that deal 1d4 + STR modifier Slashing damage.', grants: { unarmed: { die: '1d4' } } },
      {
        id: 'hunters-instincts',
        name: "Hunter's Instincts",
        level: 1,
        text: 'You gain proficiency in Athletics, Intimidation, Perception or Survival.',
        choices: [{ id: 'skill', kind: 'skill', count: 1, from: ['athletics', 'intimidation', 'perception', 'survival'] }],
      },
      {
        id: 'daunting-roar',
        name: 'Daunting Roar',
        level: 1,
        activation: 'bonus',
        uses: { count: 1, recharge: 'short' },
        text: 'Bonus Action: creatures of your choice within 10 feet that hear you make a WIS save (DC 8 + PB + CON mod) or are Frightened of you until the end of your next turn.',
      },
    ],
  },
];
