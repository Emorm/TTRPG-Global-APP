/** The sixteen species of the World of Warcraft homebrew book, summarised in our own words. */
import type { ChoiceDef, FeatureDef, OptionDef, SpeciesDef } from '../types';

/** Lineage spells use one of these as their spellcasting ability (the player's pick). */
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

const LEGACY_CAST = 'Always prepared; cast it once without a spell slot per Long Rest, or with your spell slots.';

/** A level 3 or level 5 species spell. */
function spellAt(id: string, name: string, level: 3 | 5, spell: string, spellName: string): FeatureDef {
  return { id: `${id}-${level}`, name: `${name}: level ${level} spell`, level, text: `${spellName}. ${LEGACY_CAST}`, grants: { spells: [{ id: spell }] } };
}

/** One lineage option: a level 1 benefit, spells at levels 3 and 5. */
function lineage(
  id: string,
  name: string,
  text: string,
  spell3: [string, string],
  spell5: [string, string],
  extra: Partial<OptionDef> = {},
): OptionDef {
  return {
    id,
    name,
    text: `${text} Level 3: ${spell3[1]}. Level 5: ${spell5[1]}.`,
    ...extra,
    features: [spellAt(id, name, 3, spell3[0], spell3[1]), spellAt(id, name, 5, spell5[0], spell5[1]), ...(extra.features ?? [])],
  };
}

const DARKVISION_60: FeatureDef = { id: 'darkvision', name: 'Darkvision', level: 1, text: 'Darkvision with a range of 60 feet.', grants: { darkvision: 60 } };
const DARKVISION_120: FeatureDef = { id: 'darkvision', name: 'Darkvision', level: 1, text: 'Darkvision with a range of 120 feet.', grants: { darkvision: 120 } };

export const SPECIES_WOW: SpeciesDef[] = [
  {
    id: 'dracthyr',
    name: 'Dracthyr',
    source: 'wow',
    tags: ['shapechange', 'movement'],
    summary: 'Dragon soldiers woken from a long sleep, who glide, shove with wing and tail, and can take a humanoid guise.',
    creatureType: 'Dragon',
    sizes: ['medium'],
    speed: 30,
    features: [
      DARKVISION_60,
      {
        id: 'gliding-wings',
        name: 'Gliding Wings',
        level: 1,
        text: 'In your natural form and not Incapacitated, subtract 100 feet from any fall when working out its damage, and you can drift up to 2 feet sideways for every foot you fall.',
      },
      {
        id: 'natural-weaponry',
        name: 'Natural Weaponry',
        level: 1,
        activation: 'bonus',
        text: 'In your natural form, you can make an Unarmed Strike with your wings or tail as a Bonus Action, using it only to Shove.',
      },
      {
        id: 'visage',
        name: 'Visage',
        level: 1,
        activation: 'action',
        text: 'As a Magic action, switch between your dragon form and one humanoid form fixed when you create the character. Your gear and statistics stay the same.',
      },
      {
        id: 'draconic-flight',
        name: 'Draconic Flight',
        level: 5,
        activation: 'bonus',
        uses: { count: 1, recharge: 'long' },
        text: 'As a Bonus Action, gain a Fly Speed equal to your Speed for 10 minutes.',
      },
    ],
  },
  {
    id: 'draenei',
    name: 'Draenei',
    source: 'wow',
    tags: ['healing'],
    summary: 'Tall, horned exiles from another world with a gift for holy (or demonic) magic; choose an Eredar lineage.',
    creatureType: 'Humanoid',
    sizes: ['medium'],
    speed: 30,
    features: [
      DARKVISION_60,
      {
        id: 'eredar-lineage',
        name: 'Eredar Lineage',
        level: 1,
        text: 'Choose a lineage. It gives you a resistance and a cantrip at level 1, and more spells at levels 3 and 5.',
        choices: [
          {
            id: 'lineage',
            kind: 'option',
            count: 1,
            label: 'Lineage',
            options: [
              lineage('draenei', 'Draenei', 'Resistance to Necrotic damage. You know Spare the Dying.', ['healing-word', 'Healing Word'], ['prayer-of-healing', 'Prayer of Healing'], {
                grants: { resistances: ['necrotic'], spells: [{ id: 'spare-the-dying' }] },
              }),
              lineage('krokul', 'Krokul', 'Resistance to Poison damage. You know Poison Spray.', ['ray-of-sickness', 'Ray of Sickness'], ['hold-person', 'Hold Person'], {
                grants: { resistances: ['poison'], spells: [{ id: 'poison-spray' }] },
              }),
              lineage('lightforged', 'Lightforged', 'Resistance to Radiant damage. You know Sacred Flame.', ['guiding-bolt', 'Guiding Bolt'], ['aid', 'Aid'], {
                grants: { resistances: ['radiant'], spells: [{ id: 'sacred-flame' }] },
              }),
              lineage('manari', "Man'ari", 'Resistance to Fire damage. You know Fire Bolt.', ['hellish-rebuke', 'Hellish Rebuke'], ['darkness', 'Darkness'], {
                grants: { resistances: ['fire'], spells: [{ id: 'fire-bolt' }] },
              }),
            ],
          },
          SPELL_ABILITY,
        ],
      },
      {
        id: 'heroic-presence',
        name: 'Heroic Presence',
        level: 1,
        uses: { count: 1, recharge: 'short' },
        text: 'When you cast a spell from your Eredar Lineage without having Heroic Inspiration, you gain Heroic Inspiration.',
      },
    ],
  },
  {
    id: 'dwarf-wow',
    name: 'Dwarf (Warcraft)',
    source: 'wow',
    tags: ['defense'],
    summary: 'The dwarf clans of Azeroth (Bronzebeard, Dark Iron, Frostborn, Wildhammer); same rules as the Dwarf.',
    creatureType: 'Humanoid',
    sizes: ['medium'],
    speed: 30,
    features: [
      DARKVISION_120,
      {
        id: 'dwarven-resilience',
        name: 'Dwarven Resilience',
        level: 1,
        text: 'You have Resistance to Poison damage and Advantage on saving throws to avoid or end the Poisoned condition.',
        grants: { resistances: ['poison'] },
      },
      { id: 'dwarven-toughness', name: 'Dwarven Toughness', level: 1, text: 'Your Hit Point maximum increases by 1, and by 1 again every time you gain a level.', grants: { hpPerLevel: 1 } },
      {
        id: 'stonecunning',
        name: 'Stonecunning',
        level: 1,
        activation: 'bonus',
        uses: { count: 'pb', recharge: 'long' },
        text: 'As a Bonus Action, gain Tremorsense with a range of 60 feet for 10 minutes while on or touching a stone surface.',
      },
      {
        id: 'clan',
        name: 'Clan',
        level: 1,
        text: 'Choose a clan for your story; it changes no rules.',
        choices: [
          {
            id: 'clan',
            kind: 'option',
            count: 1,
            label: 'Clan',
            options: [
              { id: 'bronzebeard', name: 'Bronzebeard', text: 'Story only.' },
              { id: 'dark-iron', name: 'Dark Iron', text: 'Story only.' },
              { id: 'frostborn', name: 'Frostborn', text: 'Story only.' },
              { id: 'wildhammer', name: 'Wildhammer', text: 'Story only.' },
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'earthen',
    name: 'Earthen',
    source: 'wow',
    tags: ['healing', 'damage'],
    summary: 'Titan-made stone folk studded with gems: a healing energy cone, poison resistance and better short rests.',
    creatureType: 'Humanoid',
    sizes: ['medium'],
    speed: 30,
    features: [
      DARKVISION_120,
      {
        id: 'azerite-surge',
        name: 'Azerite Surge',
        level: 1,
        activation: 'action',
        uses: { count: 'pb', recharge: 'long' },
        roll: { dice: '{at:1=1d10,5=2d10,11=3d10,17=4d10}', kind: 'damage', label: 'Radiant (DEX save, half on success); same dice heal your picks' },
        text: 'When you take the Attack action, replace one attack with a 15-foot Cone of energy. Creatures you choose in it regain 1d10 HP; every other creature makes a DEX save (DC 8 + CON modifier + Proficiency Bonus), taking 1d10 Radiant damage on a failure or half on a success. Both become 2d10 at level 5, 3d10 at 11 and 4d10 at 17.',
      },
      {
        id: 'earthen-resilience',
        name: 'Earthen Resilience',
        level: 1,
        text: 'You have Resistance to Poison damage and Advantage on saving throws to avoid or end the Poisoned condition.',
        grants: { resistances: ['poison'] },
      },
      { id: 'ingest-minerals', name: 'Ingest Minerals', level: 1, text: "You eat stone, and going without food doesn't give you Exhaustion." },
      { id: 'quiet-contemplation', name: 'Quiet Contemplation', level: 1, text: 'Each Hit Point Die you spend during a Short Rest restores 1 extra Hit Point.' },
    ],
  },
  {
    id: 'elf-wow',
    name: 'Elf (Warcraft)',
    source: 'wow',
    summary: 'The elves of Azeroth, divided over magic; choose a Blood Elf, Night Elf, Nightborne, Void Elf or High Elf lineage.',
    creatureType: 'Humanoid',
    sizes: ['medium'],
    speed: 30,
    features: [
      DARKVISION_60,
      {
        id: 'elven-lineage',
        name: 'Elven Lineage',
        level: 1,
        text: 'Choose a lineage. It gives you a benefit at level 1 and spells at levels 3 and 5.',
        choices: [
          {
            id: 'lineage',
            kind: 'option',
            count: 1,
            label: 'Lineage',
            options: [
              lineage('blood-elf', 'Blood Elf', 'You know Prestidigitation; after each Long Rest you can swap it for another Wizard cantrip.', ['detect-magic', 'Detect Magic'], ['arcane-vigor', 'Arcane Vigor'], {
                grants: { spells: [{ id: 'prestidigitation' }] },
              }),
              lineage('night-elf', 'Night Elf', 'You are proficient in Stealth and can take the Hide action as a Bonus Action while in Dim Light or Darkness.', ['longstrider', 'Longstrider'], ['pass-without-trace', 'Pass without Trace'], {
                grants: { skills: ['stealth'] },
              }),
              lineage('nightborne', 'Nightborne', 'Your Darkvision becomes 120 feet. You know Arcane Pulse.', ['faerie-fire', 'Faerie Fire'], ['darkness', 'Darkness'], {
                grants: { darkvision: 120, spells: [{ id: 'arcane-pulse' }] },
              }),
              lineage('void-elf', 'Void Elf', 'Your Darkvision becomes 120 feet. You know Mind Sliver.', ['entropic-embrace', 'Entropic Embrace'], ['misty-step', 'Misty Step'], {
                grants: { darkvision: 120, spells: [{ id: 'mind-sliver' }] },
              }),
              lineage('high-elf', 'High Elf', 'You know Prestidigitation; after a Long Rest you can swap it for another Wizard cantrip.', ['detect-magic', 'Detect Magic'], ['misty-step', 'Misty Step'], {
                grants: { spells: [{ id: 'prestidigitation' }] },
              }),
            ],
          },
          SPELL_ABILITY,
        ],
      },
      { id: 'fey-ancestry', name: 'Fey Ancestry', level: 1, text: 'You have Advantage on saving throws to avoid or end the Charmed condition.' },
      {
        id: 'keen-senses',
        name: 'Keen Senses',
        level: 1,
        text: 'You gain proficiency in Insight, Perception or Survival.',
        choices: [{ id: 'skill', kind: 'skill', count: 1, from: ['insight', 'perception', 'survival'] }],
      },
      { id: 'trance', name: 'Trance', level: 1, text: "You don't need to sleep, and magic can't put you to sleep. You finish a Long Rest in 4 hours of conscious, trance-like meditation." },
    ],
  },
  {
    id: 'forsaken',
    name: 'Forsaken',
    source: 'wow',
    tags: ['damage'],
    summary: 'Undead who won back their own will: necrotic resistance, no need to eat, breathe or sleep, and a life-draining touch.',
    creatureType: 'Undead',
    sizes: ['small', 'medium'],
    speed: 30,
    features: [
      DARKVISION_60,
      { id: 'deathly-endurance', name: 'Deathly Endurance', level: 1, text: 'You have Resistance to Necrotic damage.', grants: { resistances: ['necrotic'] } },
      {
        id: 'everlasting',
        name: 'Everlasting',
        level: 1,
        text: "Hunger, thirst and suffocation don't give you Exhaustion. You don't need sleep and magic can't put you to sleep; you finish a Long Rest in 4 hours of motionless, conscious rest.",
      },
      {
        id: 'touch-of-the-grave',
        name: 'Touch of the Grave',
        level: 1,
        uses: { count: 1, recharge: 'long' },
        roll: { dice: '{pb}d4', kind: 'damage', label: 'Necrotic (you regain the same in HP)', onHit: { spends: true, name: 'Touch of the Grave' } },
        text: 'When you deal damage to a creature, roll a number of d4s equal to your Proficiency Bonus: it takes that much extra Necrotic damage, and you regain Hit Points equal to the extra damage dealt.',
      },
      { id: 'will-of-the-forsaken', name: 'Will of the Forsaken', level: 1, text: 'You have Advantage on saving throws to avoid or end the Charmed or Frightened condition.' },
    ],
  },
  {
    id: 'gnome-wow',
    name: 'Gnome (Warcraft)',
    source: 'wow',
    summary: 'The gnomes of Azeroth: a flesh-and-blood Gnome, or a Mechagnome (a Construct) built to keep going.',
    creatureType: 'Humanoid (Gnome) or Construct (Mechagnome)',
    sizes: ['small'],
    speed: 30,
    features: [
      {
        id: 'gnome-kind',
        name: 'Gnome Kind',
        level: 1,
        text: 'Choose whether you are a Gnome or a Mechagnome.',
        choices: [
          {
            id: 'kind',
            kind: 'option',
            count: 1,
            label: 'Kind',
            options: [
              {
                id: 'gnome',
                name: 'Gnome',
                text: 'Humanoid. Darkvision 60 feet; Advantage on Intelligence, Wisdom and Charisma saving throws; you know Mending and Prestidigitation and can spend 10 minutes casting Prestidigitation to build a Tiny clockwork device (AC 5, 1 HP) with one Prestidigitation effect, up to three at once.',
                grants: { darkvision: 60, spells: [{ id: 'mending' }, { id: 'prestidigitation' }] },
                choices: [SPELL_ABILITY],
              },
              {
                id: 'mechagnome',
                name: 'Mechagnome',
                text: 'Construct, no Darkvision. You gain Built for Success, Emergency Fail-Safe, Mechanical Nature, Sentry’s Rest and Specialized Design.',
                grants: { resistances: ['poison'] },
                choices: [{ id: 'tools', kind: 'tool', count: 2 }],
                features: [
                  {
                    id: 'built-for-success',
                    name: 'Built for Success',
                    level: 1,
                    uses: { count: 'pb', recharge: 'long' },
                    roll: { dice: '1d4', kind: 'other', label: 'Added to the D20 Test' },
                    text: 'After you roll a D20 Test but before you know the result, you can add 1d4 to it.',
                  },
                  {
                    id: 'emergency-fail-safe',
                    name: 'Emergency Fail-Safe',
                    level: 1,
                    activation: 'reaction',
                    uses: { count: 1, recharge: 'short' },
                    text: 'While Bloodied, take a Reaction to spend one Hit Point Die and regain HP equal to the roll + your CON modifier (minimum 1).',
                  },
                  {
                    id: 'mechanical-nature',
                    name: 'Mechanical Nature',
                    level: 1,
                    text: "Resistance to Poison damage and Advantage on saving throws to avoid or end the Paralyzed and Poisoned conditions. Hunger, thirst and suffocation don't give you Exhaustion.",
                  },
                  { id: 'sentrys-rest', name: "Sentry's Rest", level: 1, text: "You don't need sleep; you finish a Long Rest in 6 hours of motionless, conscious rest." },
                  { id: 'specialized-design', name: 'Specialized Design', level: 1, text: 'You gain proficiency with two tools of your choice.' },
                ],
              },
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'goblin',
    name: 'Goblin',
    source: 'wow',
    tags: ['damage'],
    summary: 'Small, greedy, brilliant cartel inventors who hit big foes harder and slip away as a Bonus Action.',
    creatureType: 'Humanoid',
    sizes: ['small'],
    speed: 30,
    features: [
      DARKVISION_60,
      { id: 'fey-ancestry', name: 'Fey Ancestry', level: 1, text: 'You have Advantage on saving throws to avoid or end the Charmed condition.' },
      {
        id: 'fury-of-the-small',
        name: 'Fury of the Small',
        level: 1,
        uses: { count: 'pb', recharge: 'long' },
        roll: { dice: '{pb}', kind: 'damage', label: 'Same type', onHit: { spends: true, oncePerTurn: true, name: 'Fury of the Small (larger target)' } },
        text: 'Once per turn, when you damage a creature larger than you with an attack or spell, add extra damage of the same type equal to your Proficiency Bonus.',
      },
      { id: 'nimble-escape', name: 'Nimble Escape', level: 1, activation: 'bonus', text: 'You can take the Disengage or Hide action as a Bonus Action on each of your turns.' },
    ],
  },
  {
    id: 'haranir',
    name: 'Haranir',
    source: 'wow',
    summary: 'Tall guardians of the glowing land beneath the World Trees, skilled in nature and plant magic.',
    creatureType: 'Humanoid',
    sizes: ['medium'],
    speed: 30,
    features: [
      DARKVISION_120,
      { id: 'gift-of-the-world-trees', name: 'Gift of the World Trees', level: 1, text: 'You gain proficiency in Nature and Survival.', grants: { skills: ['nature', 'survival'] } },
      {
        id: 'haranir-magic',
        name: 'Haranir Magic',
        level: 1,
        text: 'You know Druidcraft and Thorn Whip. Level 3: Entangle. Level 5: Spike Growth.',
        grants: { spells: [{ id: 'druidcraft' }, { id: 'thorn-whip' }] },
        choices: [SPELL_ABILITY],
      },
      spellAt('haranir-magic', 'Haranir Magic', 3, 'entangle', 'Entangle'),
      spellAt('haranir-magic', 'Haranir Magic', 5, 'spike-growth', 'Spike Growth'),
    ],
  },
  {
    id: 'human-wow',
    name: 'Human (Warcraft)',
    source: 'wow',
    summary: 'The human kingdoms of Azeroth; same rules as the Human, with extra Warcraft Origin feats to pick from.',
    creatureType: 'Humanoid',
    sizes: ['small', 'medium'],
    speed: 30,
    features: [
      { id: 'resourceful', name: 'Resourceful', level: 1, text: 'You gain Heroic Inspiration whenever you finish a Long Rest.' },
      { id: 'skillful', name: 'Skillful', level: 1, text: 'You gain proficiency in one skill of your choice.', choices: [{ id: 'skill', kind: 'skill', count: 1 }] },
      {
        id: 'versatile',
        name: 'Versatile',
        level: 1,
        text: 'You gain an Origin feat of your choice; Arathi Heritage, Child of the Sea and Will to Survive are good Warcraft picks.',
        choices: [{ id: 'feat', kind: 'feat', count: 1, featCategories: ['origin'] }],
      },
    ],
  },
  {
    id: 'orc-wow',
    name: 'Orc (Warcraft)',
    source: 'wow',
    tags: ['movement'],
    summary: 'The orcs of Azeroth who rebuilt around Orgrimmar; same rules as the Orc.',
    creatureType: 'Humanoid',
    sizes: ['medium'],
    speed: 30,
    features: [
      {
        id: 'adrenaline-rush',
        name: 'Adrenaline Rush',
        level: 1,
        activation: 'bonus',
        uses: { count: 'pb', recharge: 'short' },
        roll: { dice: '{pb}', kind: 'temp' },
        text: 'Take the Dash action as a Bonus Action and gain Temporary Hit Points equal to your Proficiency Bonus.',
      },
      DARKVISION_120,
      {
        id: 'relentless-endurance',
        name: 'Relentless Endurance',
        level: 1,
        uses: { count: 1, recharge: 'long' },
        text: 'When you drop to 0 Hit Points without being killed outright, you can drop to 1 Hit Point instead.',
      },
    ],
  },
  {
    id: 'pandaren',
    name: 'Pandaren',
    source: 'wow',
    summary: 'Big, cheerful bear folk who shrug off falls, rest well and strike then step away.',
    creatureType: 'Humanoid',
    sizes: ['medium'],
    speed: 30,
    features: [
      DARKVISION_60,
      { id: 'bouncy', name: 'Bouncy', level: 1, text: 'You have Resistance to Bludgeoning damage from falling.' },
      { id: 'inner-peace', name: 'Inner Peace', level: 1, text: 'Each Hit Point Die you spend during a Short Rest restores 1 extra Hit Point.' },
      {
        id: 'quaking-palm',
        name: 'Quaking Palm',
        level: 1,
        text: "When you hit a creature with a melee attack on your turn, your movement doesn't provoke Opportunity Attacks from it for the rest of that turn.",
      },
      {
        id: 'philosophy',
        name: 'Philosophy',
        level: 1,
        text: 'Choose a philosophy for your story; it changes no rules.',
        choices: [
          {
            id: 'philosophy',
            kind: 'option',
            count: 1,
            label: 'Philosophy',
            options: [
              { id: 'tushui', name: 'Tushui', text: 'Think first. Story only.' },
              { id: 'huojin', name: 'Huojin', text: 'Act first. Story only.' },
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'tauren',
    name: 'Tauren',
    source: 'wow',
    tags: ['control'],
    summary: 'Huge, calm bull folk with goring horns and a lineage power: a trampling charge, a war stomp or a thick hide.',
    creatureType: 'Humanoid',
    sizes: ['medium'],
    speed: 30,
    features: [
      { id: 'horns', name: 'Horns', level: 1, text: 'When you hit with an Unarmed Strike and deal damage, you can deal 1d6 + your STR modifier Piercing damage instead.', grants: { unarmed: { die: '1d6' } } },
      {
        id: 'goring-rush',
        name: 'Goring Rush',
        level: 1,
        activation: 'bonus',
        text: 'Right after you Dash and move at least 20 feet on your turn, you can make one Unarmed Strike as a Bonus Action.',
      },
      {
        id: 'hammering-horns',
        name: 'Hammering Horns',
        level: 1,
        activation: 'bonus',
        text: 'Right after you hit a creature within 5 feet with a melee attack as part of the Attack action, you can Shove it with an Unarmed Strike as a Bonus Action; a push moves it up to 10 feet.',
      },
      {
        id: 'tauren-lineage',
        name: 'Tauren Lineage',
        level: 1,
        text: 'Choose a lineage. Its save DC is 8 + your Proficiency Bonus + your STR, CON or WIS modifier (chosen with the lineage).',
        choices: [
          {
            id: 'lineage',
            kind: 'option',
            count: 1,
            label: 'Lineage',
            options: [
              {
                id: 'highmountain',
                name: 'Highmountain',
                text: 'As an action, charge up to your Speed through other creatures’ spaces without provoking Opportunity Attacks. Each Medium or smaller creature whose space you enter (once per turn) makes a STR save or takes damage equal to your Proficiency Bonus + STR modifier and falls Prone.',
              },
              {
                id: 'mulgore',
                name: 'Mulgore',
                text: 'When you take the Attack action and are not Prone, flying, climbing or swimming, replace one attack with a war stomp: creatures you choose in a 5-foot Emanation make a CON save or are Stunned until the end of this turn.',
              },
              { id: 'taunka', name: 'Taunka', text: '+1 to your AC and Resistance to Cold damage.', grants: { resistances: ['cold'], ac: 1 } },
            ],
          },
          {
            id: 'dc-ability',
            kind: 'option',
            count: 1,
            label: 'Ability for the save DC',
            options: [
              { id: 'str', name: 'Strength', text: 'Use Strength for the save DC.' },
              { id: 'con', name: 'Constitution', text: 'Use Constitution for the save DC.' },
              { id: 'wis', name: 'Wisdom', text: 'Use Wisdom for the save DC.' },
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'troll',
    name: 'Troll',
    source: 'wow',
    summary: 'Tall, tusked folk of old empires whose wounds knit fast and who fight hardest when hurt; choose a lineage.',
    creatureType: 'Humanoid',
    sizes: ['medium'],
    speed: 30,
    features: [
      DARKVISION_60,
      { id: 'bloodied-frenzy', name: 'Bloodied Frenzy', level: 1, text: 'While Bloodied, you have Advantage on attack rolls.' },
      {
        id: 'troll-healing',
        name: 'Troll Healing',
        level: 1,
        text: "When you spend Hit Point Dice during a Short Rest, don't roll: each die counts as its maximum, plus your CON modifier.",
      },
      {
        id: 'troll-lineage',
        name: 'Troll Lineage',
        level: 1,
        text: 'Choose a lineage.',
        choices: [
          {
            id: 'lineage',
            kind: 'option',
            count: 1,
            label: 'Lineage',
            options: [
              { id: 'amani', name: 'Amani', text: 'When you spend Heroic Inspiration, you regain one spent Hit Point Die.' },
              {
                id: 'darkspear',
                name: 'Darkspear',
                text: 'When you Dash, Difficult Terrain of ice, rubble, snow or undergrowth costs you no extra movement until the end of the turn.',
              },
              { id: 'zandalari', name: 'Zandalari', text: 'When you roll a 1 on the d20 of a D20 Test, you gain Heroic Inspiration at the end of that turn.' },
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'vulpera',
    name: 'Vulpera',
    source: 'wow',
    summary: 'Small desert fox folk of the caravans: fire resistance, a knack for dodging the first hit, and nimble footwork.',
    creatureType: 'Humanoid',
    sizes: ['small'],
    speed: 30,
    features: [
      DARKVISION_60,
      { id: 'fire-resistance', name: 'Fire Resistance', level: 1, text: 'You have Resistance to Fire damage.', grants: { resistances: ['fire'] } },
      {
        id: 'nose-for-trouble',
        name: 'Nose for Trouble',
        level: 1,
        text: 'The first time you take damage after rolling Initiative, reduce that damage by your character level (minimum 0).',
      },
      {
        id: 'vulpera-nimbleness',
        name: 'Vulpera Nimbleness',
        level: 1,
        text: 'You can move through the space of a creature one size larger than you, but you can’t end your move there.',
      },
    ],
  },
  {
    id: 'worgen',
    name: 'Worgen',
    source: 'wow',
    tags: ['shapechange'],
    summary: 'Courtly Gilneans carrying a tamed wolf curse, who shift into a bestial form at the start of a fight.',
    creatureType: 'Humanoid',
    sizes: ['medium'],
    speed: 30,
    features: [
      DARKVISION_60,
      {
        id: 'darkflight',
        name: 'Darkflight',
        level: 1,
        activation: 'bonus',
        uses: { count: 'pb', recharge: 'long' },
        roll: { dice: '{pb}+{pb}', kind: 'temp' },
        text: 'As a Bonus Action, take a bestial form for 1 minute (end it early as a Bonus Action) and gain Temporary HP equal to twice your Proficiency Bonus. While transformed, your Speed rises by 10 feet, you have Resistance to Necrotic damage, and when a creature ends its turn within 5 feet of you, you can take a Reaction to move up to 10 feet without provoking Opportunity Attacks.',
      },
      {
        id: 'instinctual-shift',
        name: 'Instinctual Shift',
        level: 1,
        text: 'When you roll Initiative, you can use Darkflight immediately without an action if you have a use left.',
      },
    ],
  },
];
