/**
 * 2014-era Unearthed Arcana (playtest) subclasses, part 1: Barbarian, Bard, Cleric, Druid, Fighter and
 * Monk drafts published 2015–2022, before the One D&D playtest. Ids end in `-ua2014` so they never clash
 * with the published versions. Feature levels are the playtest's (2014 rules); the builder moves any
 * feature below the 2024 class's subclass level up to it. Text is our own short summary of the rules.
 */
import type { FeatureDef, OptionDef, SubclassDef } from '../types';

/** Class levels 1–20, for pools that equal your level. */
const LEVEL = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20];

/** Four superiority dice from level 3, five at 7, six at 15 (the 2014 Battle Master count). */
const SUPERIORITY_DICE = [4, 4, 4, 4, 4, 4, 5, 5, 5, 5, 5, 5, 5, 5, 6, 6, 6, 6, 6, 6];

/**
 * Subclass spells at the 2014 levels (cleric 1/3/5/7/9, others 3/5/7/9): a visible feature listing them
 * all that grants the first batch, then hidden features granting the rest.
 */
function subclassSpells(sub: string, name: string, text: string, table: [number, string[]][]): FeatureDef[] {
  return table.map(([level, ids], i) =>
    i === 0
      ? { id: `${sub}-spells-${level}`, name, level, text: `You always have these spells prepared. ${text}`, grants: { spells: ids.map((id) => ({ id })) } }
      : { id: `${sub}-spells-${level}`, name: `${name} (level ${level})`, level, hidden: true, text: 'More subclass spells are always prepared.', grants: { spells: ids.map((id) => ({ id })) } },
  );
}

/** The 2014 Divine Strike at cleric level 8; it takes the place of the 2024 Blessed Strikes. */
function divineStrike(damage: string): FeatureDef {
  return {
    id: 'divine-strike',
    name: 'Divine Strike',
    level: 8,
    replaces: ['blessed-strikes', 'improved-blessed-strikes'],
    roll: { dice: '{at:8=1d8,14=2d8}', kind: 'damage', label: damage.replace(/ damage$/i, ''), onHit: { oncePerTurn: true } },
    text: `Once on each of your turns when you hit a creature with a weapon attack, the attack deals an extra 1d8 ${damage} (2d8 from level 14).`,
  };
}

/** The 2014 Potent Spellcasting at cleric level 8; it takes the place of the 2024 Blessed Strikes. */
const POTENT_SPELLCASTING: FeatureDef = {
  id: 'potent-spellcasting',
  name: 'Potent Spellcasting',
  level: 8,
  replaces: ['blessed-strikes', 'improved-blessed-strikes'],
  text: 'Add your Wisdom modifier to the damage you deal with any Cleric cantrip.',
  grants: { spellBonus: { damage: { ability: 'wis', cantripsOnly: true, classes: ['cleric'] } } },
};

/** A hidden feature that adds one more pick to an option group (Arcane Shots, runes). */
function morePicks(id: string, level: number, name: string, group: string, options: OptionDef[]): FeatureDef {
  return {
    id: `${id}-${level}`,
    name,
    level,
    hidden: true,
    text: `You learn one more ${name.toLowerCase()}.`,
    choices: [{ id, kind: 'option', count: 1, group, label: `Choose 1 ${name.toLowerCase()}`, options }],
  };
}

// ---------------------------------------------------------------------------------------------
// Barbarian

const beastUa: SubclassDef = {
  id: 'path-of-the-beast-ua2014',
  classId: 'barbarian',
  name: 'Path of the Beast (UA 2014)',
  source: 'ua2014',
  summary: 'Playtest: UA Subclasses Part 1 (2020). A barbarian whose rage brings out a bite, claws or tail.',
  features: [
    {
      id: 'form-of-the-beast',
      name: 'Form of the Beast',
      level: 3,
      text: 'Each time you rage, pick a natural melee weapon that lasts until the rage ends. Bite: 1d8 Piercing; once per turn when it damages a creature you regain HP equal to your CON modifier (minimum 1). Claws: 1d6 Slashing; when you attack with them as part of the Attack action, make one extra claw attack. Tail: 1d12 Piercing with Reach.',
    },
    {
      id: 'bestial-soul',
      name: 'Bestial Soul',
      level: 6,
      text: 'Your natural weapons count as magical for overcoming resistance and immunity. After each Short or Long Rest, pick one until your next rest: Swim Speed equal to your Speed and water breathing; Climb Speed equal to your Speed and climbing hard surfaces (even ceilings) without checks; or, once per turn when you jump, a STR (Athletics) check whose total adds that many feet to the jump.',
    },
    {
      id: 'infectious-fury',
      name: 'Infectious Fury',
      level: 10,
      uses: { count: 'mod:con', recharge: 'long' },
      text: 'While raging, when you hit with a natural weapon, the target makes a WIS save (DC 8 + CON modifier + Proficiency Bonus). On a failure, your choice: it uses its Reaction to make a melee attack against another creature you pick, or it takes 2d12 Psychic. CON modifier uses (minimum 1) per Long Rest.',
    },
    {
      id: 'call-the-hunt',
      name: 'Call the Hunt',
      level: 14,
      uses: { count: 'mod:con', recharge: 'long' },
      text: 'When you rage, up to your CON modifier (minimum 1) willing creatures you see within 30 feet gain Reckless Attack until the rage ends; you gain Advantage on saves against being Frightened and 5 Temporary HP per creature that accepts. CON modifier uses (minimum 1) per Long Rest.',
    },
  ],
};

const giantUa: SubclassDef = {
  id: 'path-of-the-giant-ua2014',
  classId: 'barbarian',
  name: 'Path of the Giant (UA 2014)',
  source: 'ua2014',
  summary: 'Playtest: UA Giant Options (2022). A barbarian who grows huge and hurls elemental weapons while raging.',
  features: [
    {
      id: 'giant-power',
      name: 'Giant Power',
      level: 3,
      text: 'You learn Giant (or another language if you know it) and the Druidcraft or Thaumaturgy cantrip, cast with Wisdom.',
      grants: { languages: ['Giant'] },
      choices: [{ id: 'cantrip', kind: 'cantrip', count: 1, from: ['druidcraft', 'thaumaturgy'] }],
    },
    {
      id: 'giants-havoc',
      name: "Giant's Havoc",
      level: 3,
      text: 'While raging, your Rage Damage bonus also applies to ranged attacks with thrown weapons using Strength, your reach grows by 5 feet, and you become Large (if smaller and there is room), along with your gear.',
    },
    {
      id: 'elemental-cleaver',
      roll: { dice: '{at:6=1d6,14=2d6}', kind: 'damage', onHit: { name: 'Elemental Cleaver (while raging)', whileEffect: 'rage' } },
      name: 'Elemental Cleaver',
      level: 6,
      activation: 'bonus',
      text: 'When you rage, infuse a held weapon with Acid, Cold, Fire, Lightning or Thunder until the rage ends: its damage becomes that type, it deals +1d6 of that type, and it gains the thrown property (20/60 ft.), returning to your hand after a throw. A Bonus Action switches the type. Only works for you.',
    },
    {
      id: 'mighty-impel',
      name: 'Mighty Impel',
      level: 10,
      activation: 'bonus',
      text: 'While raging, move a Medium or smaller creature within your reach to an unoccupied space you see within 30 feet of you. An unwilling target makes a STR save (DC 8 + Proficiency Bonus + STR modifier) to resist; if left in midair, it falls and lands Prone.',
    },
    {
      id: 'demiurgic-colossus',
      name: 'Demiurgic Colossus',
      level: 14,
      text: 'When you rage, your reach grows by 10 feet instead and you can become Huge; Mighty Impel works on Large or smaller creatures, and Elemental Cleaver deals +2d6.',
    },
  ],
};

const WILD_SURGE_UA = [
  '1: Each creature within 30 feet takes 1d10 Necrotic; you gain Temporary HP equal to the total dealt.',
  '2: Teleport up to 20 feet to a space you see; repeat as a Bonus Action on each of your turns while raging.',
  '3: 1d4 flumph-like spirits appear within 30 feet and fly 30 feet randomly; at the end of your turn they burst, and creatures within 5 feet of any make a DEX save or take 2d8 Force.',
  '4: +2 AC while raging; a creature within 10 feet that hits you takes Force damage equal to your CON modifier.',
  '5: The ground within 10 feet of you is Difficult Terrain while you rage.',
  '6: Each creature within 30 feet makes a WIS save or has Disadvantage on attacks against you until the start of your next turn.',
  '7: A held weapon deals Psychic damage and gains the light and thrown (20/60 ft.) properties while you rage; it returns to your hand at the end of your turn if dropped or thrown.',
  '8: A 5-foot-wide, 60-foot line of light: each creature in it makes a CON save or takes 2d8 Radiant and is Blinded until the start of your next turn.',
];

const wildSoulUa: SubclassDef = {
  id: 'path-of-the-wild-soul-ua2014',
  classId: 'barbarian',
  name: 'Path of the Wild Soul (UA 2014)',
  source: 'ua2014',
  summary: 'Playtest: UA Barbarian and Monk (2019). A Feywild-touched barbarian whose rage sets off random magic.',
  features: [
    {
      id: 'lingering-magic',
      name: 'Lingering Magic',
      level: 3,
      uses: { count: 'mod:con', recharge: 'long' },
      text: 'Cast Detect Magic without a slot or components, using Constitution; you glow in colours that match the schools you sense. CON modifier uses (minimum 1) per Long Rest.',
      grants: { spells: [{ id: 'detect-magic', ability: 'con' }] },
    },
    {
      id: 'wild-surge',
      name: 'Wild Surge',
      level: 3,
      text: `When you rage, roll a d8 for an effect (save DC 8 + Proficiency Bonus + CON modifier). ${WILD_SURGE_UA.join(' ')}`,
    },
    {
      id: 'magic-reserves',
      name: 'Magic Reserves',
      level: 6,
      activation: 'action',
      text: 'Touch a creature and roll a d4 (d6 from level 14): it recovers an expended spell slot of that level, or gains 5 × the roll in Temporary HP if it cannot. You take 5 × the roll in Force damage.',
    },
    {
      id: 'arcane-rebuke',
      roll: { dice: '3d6', kind: 'damage', label: 'Force' },
      name: 'Arcane Rebuke',
      level: 10,
      activation: 'reaction',
      text: 'While raging, when a creature forces you to make a saving throw, use your Reaction to deal 3d6 Force damage to it.',
    },
    {
      id: 'chaotic-fury',
      name: 'Chaotic Fury',
      level: 14,
      activation: 'bonus',
      text: 'While raging, use a Bonus Action to roll again on the Wild Surge table, replacing your current effect.',
    },
  ],
};

// ---------------------------------------------------------------------------------------------
// Bard

const creationUa: SubclassDef = {
  id: 'college-of-creation-ua2014',
  classId: 'bard',
  name: 'College of Creation (UA 2014)',
  source: 'ua2014',
  summary: 'Playtest: UA Subclasses Part 2 (2020). A bard who draws on the Song of Creation to conjure and animate objects.',
  features: [
    {
      id: 'note-of-potential',
      name: 'Note of Potential',
      level: 3,
      text: 'When you give Bardic Inspiration, a tiny intangible note can orbit the creature until the die is lost. It can spend the note: after adding the die to an attack roll, each other creature within 5 feet makes a CON save against your spell save DC or takes Thunder damage equal to the roll; after adding it to a save, gain Temporary HP equal to the roll + your CHA modifier (if it has none); when adding it to an ability check, reroll the die and pick either result.',
    },
    {
      id: 'animating-performance',
      name: 'Animating Performance',
      level: 6,
      activation: 'action',
      uses: { count: 1, recharge: 'long' },
      text: 'Animate a Large or smaller nonmagical item you see within 30 feet for 1 hour: a Dancing Item (AC 16, HP = its CON mod + your CHA mod + 5 × Bard level, Speed 40 ft., immune to poison, charm, exhaustion and form changes). It acts after you and only Dodges unless you use a Bonus Action (or your Bardic Inspiration Bonus Action) to command it; its slam uses your spell attack for 1d8 + CHA modifier Force, and it can Dodge as a Bonus Action after slamming. One at a time; once per Long Rest, or again by spending a level 3+ spell slot.',
    },
    {
      id: 'performance-of-creation',
      name: 'Performance of Creation',
      level: 14,
      activation: 'action',
      uses: { count: 1, recharge: 'long' },
      text: 'Create a Large or smaller nonmagical item worth up to 20 × your Bard level gp within 10 feet. It lasts until the end of your next turn; using your action each turn extends it, and after a full minute it stays for hours equal to your Bard level. One at a time; once per Long Rest, or again by spending a level 5+ spell slot.',
    },
  ],
};

const SPIRIT_TALES_UA = [
  '1 Beast: for 1 minute, Advantage on WIS (Perception) checks and on attacks against a creature with another enemy of it within 5 feet.',
  '2 Warrior: melee spell attack against the target, dealing Force equal to two inspiration rolls + CHA modifier on a hit.',
  '3 Friends: the target and one creature within 5 feet of it each regain one inspiration roll + CHA modifier HP.',
  '4 Runaway: the target teleports up to 30 feet with its Reaction, and up to your CHA modifier (minimum 1) creatures within 30 feet of it can do the same.',
  '5 Avenger: for 1 minute, when a creature within 30 feet of the target is damaged, it can use its Reaction to deal one inspiration roll of Force to the attacker.',
  '6 Hero: Temporary HP equal to one inspiration roll + your Bard level, and +10 feet Speed while they last.',
  '7 Fey: WIS save or Charmed until the end of its next turn, spending its action attacking a creature you pick.',
  '8 Dark Spirit: Invisible until the end of its next turn or until it hits; that hit adds one inspiration roll of Necrotic and Frightens the victim until the end of its next turn.',
  '9 Giant: creatures of the target\'s choice within 30 feet of it make a STR save, taking two inspiration rolls of Force and falling Prone on a failure, half and no Prone on a success.',
  '10 Dragon: the target breathes a 30-foot cone of fire; DEX save for three inspiration rolls of Fire, half on a success.',
  '11 Celestial: regains two inspiration rolls + your Bard level HP and ends a disease or the Blinded, Deafened, Paralyzed, Petrified or Poisoned condition.',
  '12 Unknown: INT save or three inspiration rolls of Psychic and unable to speak for 1 minute.',
];

const spiritsUa: SubclassDef = {
  id: 'college-of-spirits-ua2014',
  classId: 'bard',
  name: 'College of Spirits (UA 2014)',
  source: 'ua2014',
  summary: 'Playtest: UA Subclasses Part 4 (2020). A bard who channels tales told by spirits through a medium.',
  features: [
    {
      id: 'guiding-whispers',
      name: 'Guiding Whispers',
      level: 3,
      text: 'You learn Guidance (it does not count against your cantrips known), and it has a range of 60 feet for you.',
      grants: { spells: [{ id: 'guidance' }] },
    },
    {
      id: 'spiritual-focus',
      name: 'Spiritual Focus',
      level: 3,
      text: 'A candle, crystal ball, talking board, tarokka deck or skull can be your spellcasting focus for Bard spells. From level 6, when a Bard spell cast through it deals damage or restores HP, roll a d6 and add it to one roll of the spell.',
    },
    {
      id: 'tales-from-beyond',
      name: 'Tales from Beyond',
      level: 3,
      activation: 'bonus',
      text: `Holding your Spiritual Focus, spend a Bardic Inspiration use as a Bonus Action and roll your inspiration die on the Spirits' Tales table. You keep one tale until you bestow it or finish a rest; as an action, bestow it on a creature you see within 30 feet (you included). Saves use your spell save DC. ${SPIRIT_TALES_UA.join(' ')}`,
    },
    {
      id: 'spirit-session',
      name: 'Spirit Session',
      level: 6,
      uses: { count: 1, recharge: 'long' },
      text: 'Hold an hour-long ritual (it can be during a rest) with up to your Proficiency Bonus creatures, you included. You learn one Divination or Necromancy spell from any class, of a level you can cast and no higher than the number of participants; it counts as a Bard spell until you start a Long Rest. Once per Long Rest.',
    },
    {
      id: 'mystical-connection',
      name: 'Mystical Connection',
      level: 14,
      text: 'When you use Tales from Beyond, you can roll a d6 on the table instead of spending Bardic Inspiration; the tale still uses your inspiration die for its effects.',
    },
  ],
};

const satireUa: SubclassDef = {
  id: 'college-of-satire-ua2014',
  classId: 'bard',
  name: 'College of Satire (UA 2014)',
  source: 'ua2014',
  summary: 'Playtest: UA Kits of Old (2015). A jester who uses jokes and acrobatics to expose the powerful.',
  features: [
    {
      id: 'bonus-proficiencies',
      name: 'Bonus Proficiencies',
      level: 3,
      text: "You gain Thieves' Tools, Sleight of Hand and one more skill of your choice (any you already have can be swapped for another skill).",
      grants: { tools: ["Thieves' Tools"], skills: ['sleightOfHand'] },
      choices: [{ id: 'skill', kind: 'skill', count: 1 }],
    },
    {
      id: 'tumbling-fool',
      name: 'Tumbling Fool',
      level: 3,
      activation: 'bonus',
      text: 'Tumble: for the rest of your turn you gain the benefits of Dash and Disengage, a Climb Speed equal to your Speed, and take half damage from falling.',
    },
    {
      id: 'fools-insight',
      name: "Fool's Insight",
      level: 6,
      uses: { count: 'mod:cha', recharge: 'long' },
      text: 'Cast Detect Thoughts CHA modifier times per Long Rest without a slot. A creature that succeeds on its save against your deeper probe commits an embarrassing social blunder.',
      grants: { spells: [{ id: 'detect-thoughts', free: 'feature' }] },
    },
    {
      id: 'fools-luck',
      name: "Fool's Luck",
      level: 14,
      roll: { dice: '1{col:bardic-die}', kind: 'other', label: 'Added to the roll' },
      text: 'After you fail an ability check or save or miss an attack, spend a Bardic Inspiration use and add the roll. If that turns it into a success, the GM can later subtract the same number from one of your attacks or checks; you cannot use this again until that penalty has been applied.',
    },
  ],
};

const loreholdBardUa: SubclassDef = {
  id: 'mage-of-lorehold-bard-ua2014',
  setting: 'strixhaven',
  classId: 'bard',
  name: 'Mage of Lorehold (UA 2014)',
  source: 'ua2014',
  summary: 'Playtest: UA Mages of Strixhaven (2021). A history-minded bard who calls an ancient spirit into a statue. (Also a Warlock and Wizard option in the UA.)',
  features: [
    ...subclassSpells('lorehold', 'Lorehold Spells', 'You learn Sacred Flame and Comprehend Languages; they and these spells do not count against your spells known. Level 3: Knock, Locate Object. Level 5: Speak with Dead, Spirit Guardians. Level 7: Arcane Eye, Stone Shape. Level 9: Destructive Wave, Legend Lore.', [
      [3, ['sacred-flame', 'comprehend-languages', 'knock', 'locate-object']],
      [5, ['speak-with-dead', 'spirit-guardians']],
      [7, ['arcane-eye', 'stone-shape']],
      [9, ['destructive-wave', 'legend-lore']],
    ]),
    {
      id: 'ancient-companion',
      name: 'Ancient Companion',
      level: 3,
      text: 'After a Short or Long Rest, bind a Healer, Sage or Warrior spirit to a Medium statue within 10 feet (AC 14, +2 for Warrior; HP 5 + 5 × your class level; immune to poison, charm and exhaustion; may drop to 1 HP instead of 0 with a CON save of DC 5 + damage, unless a critical hit). It acts after you, Dodging unless you command it with a Bonus Action. Spirit Strike: your spell attack, 1d8 + 2 + PB Force. Healer: action gives a creature within 15 feet 1d8 + PB Temporary HP. Sage: you and allies within 15 feet get +2 to INT and WIS checks. Warrior: Reaction adds a d4 to a STR or DEX save of a creature within 5 feet. As an action, touch it and spend a spell slot to heal it 10 HP per slot level. It perishes at 0 HP, on your death or when you bind another.',
    },
    {
      id: 'lessons-of-the-past',
      name: 'Lessons of the Past',
      level: 6,
      text: 'Your companion grants you a benefit by type. Healer: your HP maximum rises by your class level and spells that heal you restore +1d8. Sage: Advantage on Arcana, History, Nature and Religion checks, and once per turn a spell of level 1+ that damages a creature deals +1d8 Force. Warrior: when you cast a cantrip with your action, make one weapon attack too, dealing +1d8 Radiant on a hit.',
    },
    {
      id: 'lorehold-capstone',
      name: 'Lorehold Feature (level 14)',
      level: 14,
      text: 'At your level-14 subclass feature, pick one of the remaining Lorehold features.',
      choices: [
        {
          id: 'lorehold-14',
          kind: 'option',
          count: 1,
          options: [
            { id: 'war-echoes', name: 'War Echoes', text: 'Once per turn when a creature you see hits a target with an attack, use your Reaction to force the target to make a WIS save against your spell save DC; on a failure it is vulnerable to one damage type of the attack (including that attack) until the end of its next turn. Proficiency Bonus uses per Long Rest.' },
            { id: 'historys-whims', name: "History's Whims", text: 'As a Bonus Action, enter chronal chaos for 1 minute (ends if Incapacitated). On entering and at the start of each of your turns pick a different benefit than last round: Luck (+1d6 to saves against damaging effects), Resistance (Bludgeoning, Piercing and Slashing) or Swiftness (+15 feet Speed, no Opportunity Attacks against you). Once per Long Rest, or again by spending a level 4+ spell slot.' },
          ],
        },
      ],
    },
  ],
};

const silverquillBardUa: SubclassDef = {
  id: 'mage-of-silverquill-bard-ua2014',
  setting: 'strixhaven',
  classId: 'bard',
  name: 'Mage of Silverquill (UA 2014)',
  source: 'ua2014',
  summary: 'Playtest: UA Mages of Strixhaven (2021). A bard whose words of power hex foes and bolster friends. (Also a Warlock and Wizard option in the UA.)',
  features: [
    {
      id: 'eloquent-apprentice',
      name: 'Eloquent Apprentice',
      level: 3,
      text: 'You learn Sacred Flame or Vicious Mockery (it does not count against your cantrips known) and gain two skills from Deception, Insight, Intimidation, Performance and Persuasion.',
      choices: [
        { id: 'cantrip', kind: 'cantrip', count: 1, from: ['sacred-flame', 'vicious-mockery'] },
        { id: 'skills', kind: 'skill', count: 2, from: ['deception', 'insight', 'intimidation', 'performance', 'persuasion'] },
      ],
    },
    {
      id: 'silvery-barbs',
      name: 'Silvery Barbs',
      level: 3,
      activation: 'reaction',
      uses: { count: 1, recharge: 'long' },
      text: 'Right after a creature you see within 60 feet succeeds on an attack roll, check or save, it rerolls and takes the lower result (unless immune to being Charmed). If it now fails, another creature you see within 60 feet (you included) may reroll one attack, check or save within 1 minute and keep the higher. Once it causes a failure, you need a Long Rest to use it again, or restore it by expending a level 1+ spell slot.',
    },
    {
      id: 'inky-shroud',
      name: 'Inky Shroud',
      level: 6,
      uses: { count: 1, recharge: 'long' },
      text: 'You learn Darkness. Once per Long Rest cast it without a slot: you see normally in it, and a creature you see that starts its turn in it can take 2d10 Psychic damage. Normal castings with slots lack these extras.',
      grants: { spells: [{ id: 'darkness', free: 'feature' }] },
    },
    {
      id: 'silverquill-capstone',
      name: 'Silverquill Feature (level 14)',
      level: 14,
      text: 'At your level-14 subclass feature, pick one of the remaining Silverquill features.',
      choices: [
        {
          id: 'silverquill-14',
          kind: 'option',
          count: 1,
          options: [
            { id: 'infusion-of-eloquence', name: 'Infusion of Eloquence', text: "When you cast a damaging spell, change its damage to Psychic or Radiant; each creature it damages takes extra damage equal to your Proficiency Bonus and is Frightened (Psychic) or Charmed (Radiant) by you until the start of your next turn. Proficiency Bonus uses per Long Rest." },
            { id: 'word-of-power', name: 'Word of Power', text: 'Deadly Despair: when Silvery Barbs makes a target fail, it becomes vulnerable to a damage type you pick until the start of your next turn. Selfless Invocation: when a creature you see within 60 feet takes damage, use your Reaction to give it Resistance to that damage; you take Psychic damage equal to what it takes.' },
          ],
        },
      ],
    },
  ],
};

// ---------------------------------------------------------------------------------------------
// Cleric

const fateUa: SubclassDef = {
  id: 'fate-domain-ua2014',
  classId: 'cleric',
  name: 'Fate Domain (UA 2014)',
  source: 'ua2014',
  summary: 'Playtest: UA Wonders of the Multiverse (2022). A cleric of destiny who reads omens and tugs on strands of fate.',
  features: [
    ...subclassSpells('fate', 'Fate Domain Spells', 'Level 1: Dissonant Whispers, Heroism. Level 3: See Invisibility, Warding Bond. Level 5: Beacon of Hope, Clairvoyance. Level 7: Death Ward, Divination. Level 9: Commune, Geas.', [
      [1, ['dissonant-whispers', 'heroism']],
      [3, ['see-invisibility', 'warding-bond']],
      [5, ['beacon-of-hope', 'clairvoyance']],
      [7, ['death-ward', 'divination']],
      [9, ['commune', 'geas']],
    ]),
    {
      id: 'omens-and-portents',
      name: 'Omens and Portents',
      level: 1,
      uses: { count: 1, recharge: 'long' },
      text: 'Once per Long Rest, cast Augury without a slot or components. Until that rest, divinations with a chance of no or random answer (Augury, Commune, Divination) have that chance cut by 25 percent.',
      grants: { spells: [{ id: 'augury' }] },
    },
    {
      id: 'ties-that-bind',
      name: 'Ties That Bind',
      level: 1,
      activation: 'action',
      uses: { count: 'pb', recharge: 'long' },
      text: 'Touch a creature or object to bind it to you for 1 hour (an unwilling creature resists with a WIS save against your spell save DC). On the same plane you sense its direction and movement, and once per turn a slot spell that damages or heals it adds 1d6. Proficiency Bonus uses per Long Rest.',
    },
    {
      id: 'strands-of-fate',
      cost: { feature: 'channel-divinity' },
      name: 'Channel Divinity: Strands of Fate',
      level: 2,
      activation: 'bonus',
      text: 'Spend Channel Divinity to watch the strands for up to 1 minute (concentration). Meanwhile, when another creature you see makes an attack roll or ability check, use your Reaction to give it Advantage or Disadvantage.',
    },
    {
      id: 'insightful-striking',
      name: 'Insightful Striking',
      level: 6,
      activation: 'bonus',
      uses: { count: 'pb', recharge: 'long' },
      text: 'Pick a creature you see within 30 feet. Until the end of your next turn, either your next attack roll against it gains +1d6, or its next save against your spell loses 1d6. Proficiency Bonus uses per Long Rest.',
    },
    POTENT_SPELLCASTING,
    {
      id: 'visions-of-the-future',
      name: 'Visions of the Future',
      level: 17,
      uses: { count: 1, recharge: 'long' },
      text: 'Once per Long Rest, cast Foresight without a slot; it lasts 1 minute when cast this way.',
      grants: { spells: [{ id: 'foresight' }] },
    },
  ],
};

const cityUa: SubclassDef = {
  id: 'city-domain-ua2014',
  classId: 'cleric',
  name: 'City Domain (UA 2014)',
  source: 'ua2014',
  summary: 'Playtest: UA Modern Magic (2015). A cleric of modern cities, their people and their utilities.',
  features: [
    ...subclassSpells('city', 'City Domain Spells', 'Level 1: Comprehend Languages, Remote Access. Level 3: Find Vehicle, Heat Metal. Level 5: Lightning Bolt, Protection from Ballistics. Level 7: Locate Creature, Synchronicity. Level 9: Commune with City, Shutdown. (The Modern Magic spells and the On/Off cantrip are not in the app; ask your GM.)', [
      [1, ['comprehend-languages']],
      [3, ['heat-metal']],
      [5, ['lightning-bolt']],
      [7, ['locate-creature']],
    ]),
    {
      id: 'bonus-cantrip',
      name: 'Bonus Cantrip',
      level: 1,
      text: 'You learn the On/Off cantrip (a Modern Magic spell that switches devices on or off) in addition to your cantrips.',
    },
    {
      id: 'bonus-proficiencies',
      name: 'Bonus Proficiencies',
      level: 1,
      text: 'You gain proficiency with sidearms (modern firearms) and land vehicles.',
      grants: { otherWeapons: ['Sidearms'], tools: ['Vehicles (Land)'] },
    },
    {
      id: 'heart-of-the-city',
      name: 'Heart of the City',
      level: 1,
      uses: { count: 'mod:wis', recharge: 'long' },
      text: 'In a city, gain Advantage on one CHA (Deception, Intimidation or Persuasion) check and count as proficient in that skill for it. WIS modifier uses (minimum 1) per Long Rest.',
    },
    {
      id: 'spirits-of-the-city',
      cost: { feature: 'channel-divinity' },
      name: 'Channel Divinity: Spirits of the City',
      level: 2,
      activation: 'action',
      text: 'City utilities within 30 feet work perfectly or shut down for 1 minute (your choice). Each hostile creature within 30 feet makes a CHA save or is knocked Prone or Restrained by urban hazards (your choice); a Restrained creature escapes with a STR (Athletics) or DEX (Acrobatics) check against your spell save DC.',
    },
    {
      id: 'block-watch',
      name: 'Block Watch',
      level: 6,
      text: 'In an urban area you count as proficient in Insight and Perception and double your Proficiency Bonus for them.',
    },
    divineStrike('Psychic damage'),
    {
      id: 'express-transit',
      name: 'Express Transit',
      level: 17,
      uses: { count: 1, recharge: 'short' },
      text: 'From a mass-transit stop in a city, teleport to any other such stop in that city as if by Teleport to a permanent circle you know. Once per Short or Long Rest.',
    },
  ],
};

const protectionUa: SubclassDef = {
  id: 'protection-domain-ua2014',
  classId: 'cleric',
  name: 'Protection Domain (UA 2014)',
  source: 'ua2014',
  summary: 'Playtest: UA Cleric (2016). A heavily armoured cleric who shields the weak.',
  features: [
    ...subclassSpells('protection', 'Protection Domain Spells', "Level 1: Compelled Duel, Protection from Evil and Good. Level 3: Aid, Protection from Poison. Level 5: Protection from Energy, Slow. Level 7: Guardian of Faith, Otiluke's Resilient Sphere. Level 9: Antilife Shell, Wall of Force.", [
      [1, ['compelled-duel', 'protection-from-evil-and-good']],
      [3, ['aid', 'protection-from-poison']],
      [5, ['protection-from-energy', 'slow']],
      [7, ['guardian-of-faith', 'resilient-sphere']],
      [9, ['antilife-shell', 'wall-of-force']],
    ]),
    {
      id: 'bonus-proficiency',
      name: 'Bonus Proficiency',
      level: 1,
      text: 'You gain proficiency with Heavy armor.',
      grants: { armor: ['heavy'] },
    },
    {
      id: 'shield-of-the-faithful',
      name: 'Shield of the Faithful',
      level: 1,
      activation: 'reaction',
      text: 'When a creature attacks a target other than you within 5 feet of you, and you see both, impose Disadvantage on the attack roll.',
    },
    {
      id: 'radiant-defense',
      cost: { feature: 'channel-divinity' }, roll: { dice: '2d10+{level}', kind: 'damage', label: 'Radiant' },
      name: 'Channel Divinity: Radiant Defense',
      level: 2,
      activation: 'action',
      text: 'Cloak an ally you see within 30 feet: the first creature to hit it with an attack within 1 minute takes 2d10 + your Cleric level Radiant damage.',
    },
    {
      id: 'blessed-healer',
      name: 'Blessed Healer',
      level: 6,
      text: 'When a spell you cast with a slot restores HP to someone other than you, you regain 2 + the spell level HP.',
      grants: { spellBonus: { heal: { flat: 2, perSlotLevel: 1, slotOnly: true, self: true } } },
    },
    divineStrike('Radiant damage'),
    {
      id: 'indomitable-defense',
      name: 'Indomitable Defense',
      level: 17,
      text: 'You have Resistance to two of Bludgeoning, Necrotic, Piercing, Radiant and Slashing, chosen again after each Short or Long Rest. As an action, hand this resistance to a creature you touch until its next rest, or take it back as a Bonus Action.',
    },
  ],
};

const twilightClericUa: SubclassDef = {
  id: 'twilight-domain-ua2014',
  classId: 'cleric',
  name: 'Twilight Domain (UA 2014)',
  source: 'ua2014',
  summary: 'Playtest: UA Cleric, Druid and Wizard (2019). A cleric who guards travellers through the dark.',
  features: [
    ...subclassSpells('twilight', 'Twilight Domain Spells', "Level 1: Faerie Fire, Sleep. Level 3: Darkness, Invisibility. Level 5: Leomund's Tiny Hut, Aura of Vitality. Level 7: Aura of Life, Greater Invisibility. Level 9: Circle of Power, Dream.", [
      [1, ['faerie-fire', 'sleep']],
      [3, ['darkness', 'invisibility']],
      [5, ['tiny-hut', 'aura-of-vitality']],
      [7, ['aura-of-life', 'greater-invisibility']],
      [9, ['circle-of-power', 'dream']],
    ]),
    {
      id: 'bonus-proficiencies',
      name: 'Bonus Proficiencies',
      level: 1,
      text: 'You gain proficiency with Martial weapons and Heavy armor.',
      grants: { weapons: ['martial'], armor: ['heavy'] },
    },
    {
      id: 'eyes-of-night',
      name: 'Eyes of Night',
      level: 1,
      activation: 'action',
      uses: { count: 'mod:wis', recharge: 'long' },
      text: 'You have Darkvision with no range limit. As an action, share it for 10 minutes with any number of creatures you see within 10 feet; WIS modifier uses (minimum 1) per Long Rest.',
      grants: { darkvision: 300, senses: ['Darkvision (unlimited range)'] },
    },
    {
      id: 'vigilant-blessing',
      name: 'Vigilant Blessing',
      level: 1,
      activation: 'action',
      text: 'Touch a creature (you included): its next Initiative roll has Advantage. Ends after that roll or when you use this again.',
    },
    {
      id: 'twilight-sanctuary',
      cost: { feature: 'channel-divinity' }, roll: { dice: '1d8', kind: 'temp' },
      name: 'Channel Divinity: Twilight Sanctuary',
      level: 2,
      activation: 'action',
      text: 'A 30-foot sphere of dim light surrounds you for 1 minute. When a creature ends its turn inside, you can give it 1d8 Temporary HP or end one effect Charming or Frightening it.',
    },
    {
      id: 'steps-of-the-brave',
      name: 'Steps of the Brave',
      level: 6,
      activation: 'bonus',
      text: 'You have Advantage on saves against being Frightened. In dim light or darkness, a Bonus Action gives you a Fly Speed equal to your Speed until the end of your next turn.',
    },
    divineStrike('Psychic damage'),
    {
      id: 'midnight-shroud',
      name: 'Midnight Shroud',
      level: 17,
      text: 'When you cast Darkness with a slot, up to your WIS modifier (minimum 1) creatures you see, you included, can see through it.',
    },
  ],
};

const unityUa: SubclassDef = {
  id: 'unity-domain-ua2014',
  classId: 'cleric',
  name: 'Unity Domain (UA 2014)',
  source: 'ua2014',
  summary: 'Playtest: UA Subclasses Part 2 (2020). A cleric of bonds who links allies to share strength and harm.',
  features: [
    ...subclassSpells('unity', 'Unity Domain Spells', "Level 1: Heroism, Shield of Faith. Level 3: Aid, Warding Bond. Level 5: Beacon of Hope, Sending. Level 7: Aura of Purity, Guardian of Faith. Level 9: Greater Restoration, Rary's Telepathic Bond.", [
      [1, ['heroism', 'shield-of-faith']],
      [3, ['aid', 'warding-bond']],
      [5, ['beacon-of-hope', 'sending']],
      [7, ['aura-of-purity', 'guardian-of-faith']],
      [9, ['greater-restoration', 'telepathic-bond']],
    ]),
    {
      id: 'emboldening-bond',
      name: 'Emboldening Bond',
      level: 1,
      activation: 'action',
      uses: { count: 1, recharge: 'long' },
      text: 'Bond two willing creatures you see within 30 feet (you can be one) for 1 hour. While within 30 feet of each other, each can add a d4 to one attack roll, check or save per turn. Once per Long Rest, or again by spending a spell slot.',
    },
    {
      id: 'shared-burden',
      cost: { feature: 'channel-divinity' },
      name: 'Channel Divinity: Shared Burden',
      level: 2,
      activation: 'reaction',
      text: 'When a creature you see within 30 feet takes damage, spread that damage between it and up to your WIS modifier (minimum 1) other willing creatures you see; each takes at least 1, then resistances and vulnerabilities apply.',
    },
    {
      id: 'protective-bond',
      name: 'Protective Bond',
      level: 6,
      activation: 'reaction',
      text: 'While your bonded creatures are within 30 feet of each other, one can use its Reaction when the other takes damage to give it Resistance to all damage until the end of the turn.',
    },
    POTENT_SPELLCASTING,
    {
      id: 'enduring-unity',
      name: 'Enduring Unity',
      level: 17,
      text: "Your bonds work anywhere on the same plane. When one bonded creature drops to 0 HP, its partner gains, for 1 minute or until the first regains HP: Advantage on attack rolls, checks and saves, Resistance to all damage, and an action to touch the fallen partner and spend any number of its own Hit Dice to heal them.",
    },
  ],
};

// ---------------------------------------------------------------------------------------------
// Druid

const primevalUa: SubclassDef = {
  id: 'circle-of-the-primeval-ua2014',
  classId: 'druid',
  name: 'Circle of the Primeval (UA 2014)',
  source: 'ua2014',
  summary: 'Playtest: UA Giant Options (2022). A druid bonded to the spirit of a prehistoric behemoth.',
  features: [
    {
      id: 'keeper-of-old',
      name: 'Keeper of Old',
      level: 2,
      text: 'You gain proficiency in History and add a d4 to INT (History) checks.',
      grants: { skills: ['history'], mods: [{ target: 'check', skill: 'history', value: '1d4' }] },
    },
    {
      id: 'primeval-companion',
      name: 'Primeval Companion',
      level: 2,
      activation: 'action',
      text: 'Spend a Wild Shape use to summon your primeval companion within 30 feet (Medium Beast; AC 13 + PB; HP 5 + 5 × Druid level; Speed 30 ft.; Darkvision 60 ft.). It acts after you and only Dodges unless you command it with a Bonus Action. Strike: +2 + PB to hit, 1d8 + PB Bludgeoning, Piercing or Slashing. Intercept Attack (Reaction): when a creature within 5 feet of it is hit, it takes half the damage instead. It lasts until it drops to 0 HP, you die, or you summon it again. Add it on the Companions screen to track its HP.',
    },
    {
      id: 'prehistoric-conduit',
      name: 'Prehistoric Conduit',
      level: 6,
      text: 'Spells you cast with a range other than Self can start from your companion. It has Advantage on saves against your spells, taking no damage on a success and half on a failure when a save would halve damage.',
    },
    {
      id: 'titanic-bond',
      name: 'Titanic Bond',
      level: 10,
      text: 'Your companion is Large and can be given a Climb or Swim Speed equal to its Speed when summoned. Once per turn while it is present, when you hit a creature or damage one you see with a spell, it makes a WIS save against your spell save DC or is Frightened of you until the end of your next turn.',
    },
    {
      id: 'scourge-of-the-ancients',
      name: 'Scourge of the Ancients',
      level: 14,
      text: 'When you command your companion, spend a spell slot to empower it for 1 hour: it becomes Huge with 10 × slot level Temporary HP, its Strike deals +1d8 + slot level, and its Speed rises by 5 × slot level feet.',
    },
  ],
};

const starsUa: SubclassDef = {
  id: 'circle-of-stars-ua2014',
  classId: 'druid',
  name: 'Circle of Stars (UA 2014)',
  source: 'ua2014',
  summary: 'Playtest: UA Subclasses Part 3 (2020). A druid who reads the constellations and takes a starry form.',
  features: [
    {
      id: 'star-map',
      name: 'Star Map',
      level: 2,
      uses: { count: 'mod:wis', recharge: 'long' },
      text: 'You have a Tiny star map that is a Druid spellcasting focus (remade with a 1-hour ceremony). Using it, cast Augury or Guiding Bolt without a slot or preparing them, WIS modifier times (minimum 1) per Long Rest.',
      grants: { spells: [{ id: 'augury', free: 'feature', noSlots: true }, { id: 'guiding-bolt', free: 'feature', noSlots: true }] },
    },
    {
      id: 'starry-form',
      name: 'Starry Form',
      level: 2,
      activation: 'action',
      text: 'Spend a Wild Shape use to take a glowing starry form for 10 minutes (bright light 10 ft., dim 10 ft. more), keeping your statistics. Pick a constellation: Chalice (when a slot spell heals someone, you or a creature within 30 feet regains 1d8 + half your Druid level HP), Archer (Bonus Action ranged spell attack at a creature within 60 feet for 1d8 + WIS modifier Radiant) or Dragon (treat d20 rolls of 9 or lower as 10 on INT or WIS checks and CON saves to keep concentration). Turning it on here spends the Wild Shape use.',
    },
    {
      id: 'starry-form-archer',
      name: 'Starry Form: Archer',
      level: 2,
      activation: 'bonus',
      roll: { dice: '1d8+{mod:wis}', kind: 'damage', label: 'Radiant' },
      text: 'While in Starry Form with the Archer constellation: as a Bonus Action, make a ranged spell attack at a creature within 60 feet for 1d8 + WIS modifier Radiant on a hit.',
    },
    {
      id: 'starry-form-chalice',
      name: 'Starry Form: Chalice',
      level: 2,
      roll: { dice: '1d8+{at:2=1,4=2,6=3,8=4,10=5,12=6,14=7,16=8,18=9,20=10}', kind: 'heal', touch: true },
      text: 'While in Starry Form with the Chalice constellation: when a spell you cast with a slot restores HP, you or another creature within 30 feet regains 1d8 + half your Druid level HP.',
    },
    {
      id: 'starry-form-dragon',
      name: 'Starry Form: Dragon',
      level: 2,
      text: 'While in Starry Form with the Dragon constellation: on an INT or WIS check, or a CON save to keep Concentration, treat a d20 roll of 9 or lower as a 10. Turn it on with Starry Form.',
    },
    {
      id: 'cosmic-omen',
      roll: { dice: '1d6', kind: 'other', label: 'Add or subtract' },
      name: 'Cosmic Omen',
      level: 6,
      activation: 'reaction',
      uses: { count: 'mod:wis', recharge: 'long' },
      text: 'After each Long Rest roll a d6. Even (Weal): when a creature you see within 30 feet makes an attack roll, save or check, use your Reaction to add 1d6. Odd (Woe): subtract 1d6 instead. WIS modifier uses per Long Rest.',
    },
    {
      id: 'full-of-stars',
      name: 'Full of Stars',
      level: 10,
      text: 'In Starry Form you have Resistance to Bludgeoning, Piercing and Slashing damage (added when Starry Form is turned on).',
    },
    {
      id: 'star-flare',
      name: 'Star Flare',
      level: 14,
      activation: 'action',
      uses: { count: 1, recharge: 'long' },
      roll: { dice: '4d10', kind: 'damage', label: 'Radiant' },
      text: 'A 30-foot-radius burst at a point within 120 feet: willing creatures in it can teleport up to 30 feet; the rest make a CON save against your spell save DC or take 4d10 Radiant and are Blinded until the end of your next turn. Once per Long Rest, or again by spending a level 5+ slot.',
    },
  ],
};

const twilightDruidUa: SubclassDef = {
  id: 'circle-of-twilight-ua2014',
  classId: 'druid',
  name: 'Circle of Twilight (UA 2014)',
  source: 'ua2014',
  summary: 'Playtest: UA Druid (2016). A druid who hunts the undead and guards the cycle of life and death.',
  features: [
    {
      id: 'harvests-scythe',
      name: "Harvest's Scythe",
      level: 2,
      uses: { count: LEVEL, recharge: 'long', pool: 'dice' },
      roll: { dice: '1d10', kind: 'damage', label: 'Necrotic' },
      text: "You have a pool of d10s equal to your Druid level. When a spell deals damage, spend up to half your Druid level of them to add their roll as Necrotic damage. If it kills a hostile creature, you or an ally you see within 30 feet regains 2 HP per die spent (5 per die if an Undead died). Regained on a Long Rest.",
    },
    {
      id: 'speech-beyond-the-grave',
      name: 'Speech Beyond the Grave',
      level: 6,
      uses: { count: 1, recharge: 'short' },
      text: 'Cast Speak with Dead without material components; you and the corpse understand each other whatever its language or intellect. Once per Short or Long Rest.',
      grants: { spells: [{ id: 'speak-with-dead', free: 'feature', noSlots: true }] },
    },
    {
      id: 'watcher-at-the-threshold',
      name: 'Watcher at the Threshold',
      level: 10,
      text: "You have Resistance to Necrotic and Radiant damage, and while you aren't Incapacitated, allies within 30 feet have Advantage on death saving throws.",
      grants: { resistances: ['necrotic', 'radiant'] },
    },
    {
      id: 'paths-of-the-dead',
      name: 'Paths of the Dead',
      level: 14,
      uses: { count: 1, recharge: 'short' },
      text: 'Cast Etherealness with this feature once per Short or Long Rest.',
      grants: { spells: [{ id: 'etherealness', free: 'feature', noSlots: true }] },
    },
  ],
};

const wildfireUa: SubclassDef = {
  id: 'circle-of-wildfire-ua2014',
  classId: 'druid',
  name: 'Circle of Wildfire (UA 2014)',
  source: 'ua2014',
  summary: 'Playtest: UA Cleric, Druid and Wizard (2019). A druid bonded to a spirit of renewing flame.',
  features: [
    {
      id: 'wildfire-cantrip',
      name: 'Circle Spells',
      level: 2,
      text: 'You learn Fire Bolt. Circle spells, always prepared: Level 3: Locate Animals or Plants, Scorching Ray. Level 5: Fireball, Plant Growth. Level 7: Aura of Life, Fire Shield. Level 9: Flame Strike, Raise Dead.',
      grants: { spells: [{ id: 'fire-bolt' }] },
    },
    ...subclassSpells('wildfire', 'Wildfire Circle Spells', 'See Circle Spells.', [
      [3, ['locate-animals-or-plants', 'scorching-ray']],
      [5, ['fireball', 'plant-growth']],
      [7, ['aura-of-life', 'fire-shield']],
      [9, ['flame-strike', 'raise-dead']],
    ]).map((f, i) => (i === 0 ? { ...f, hidden: true } : f)),
    {
      id: 'summon-wildfire',
      name: 'Summon Wildfire',
      level: 2,
      activation: 'action',
      roll: { dice: '2d10', kind: 'damage', label: 'Fire' },
      text: 'Spend a Wild Shape use to summon your wildfire spirit within 30 feet for 1 hour (turn it on here; add the spirit on the Companions screen to track its HP); creatures within 10 feet of it (not you) make a DEX save against your spell save DC or take 2d10 Fire. Small elemental: AC 13, HP = its CON mod + your WIS mod + 5 × Druid level, Speed 20 ft., fly 30 ft. (hover), immune to fire. It acts after you, Dodging unless you use a Bonus Action. Flame Seed: +4 ranged attack (30 ft.), 1d6 + 2 Fire. Fiery Teleportation (once per rest): it and willing creatures within 5 feet teleport up to 30 feet; creatures within 10 feet of where it was make a DEX save or take 1d6 + 2 Fire. Its bonuses rise by 1 with each Proficiency Bonus increase.',
    },
    {
      id: 'enhanced-bond',
      name: 'Enhanced Bond',
      level: 6,
      text: 'While your spirit is summoned, a spell you cast that deals Fire damage or heals adds a d8 to one roll (added to your spells while Summon Wildfire is on), and your spells with a range other than Self can start from the spirit.',
    },
    {
      id: 'flames-of-life',
      name: 'Flames of Life',
      level: 10,
      activation: 'reaction',
      uses: { count: 'mod:wis', recharge: 'long' },
      roll: { dice: '2d10+{mod:wis}', kind: 'heal', touch: true, orDamage: 'Fire' },
      text: 'When a Small or larger creature you see dies within 30 feet of you or your spirit, flames rise from it for 1 minute. The first creature you see touch them regains HP or takes Fire damage (your choice) equal to 2d10 + WIS modifier. WIS modifier uses (minimum 1) per Long Rest.',
    },
    {
      id: 'blazing-endurance',
      name: 'Blazing Endurance',
      level: 14,
      uses: { count: 1, recharge: 'long' },
      roll: { dice: '{level}+{level}+{level}+{level}+{level}', kind: 'temp', label: 'Temporary HP', also: { dice: '2d10+{level}', kind: 'damage', label: 'Fire' } },
      text: 'When you drop to 0 HP without dying outright, you drop to 1 HP instead, gain 5 × Druid level Temporary HP, and creatures of your choice you see within 30 feet take 2d10 + Druid level Fire. Once per Long Rest.',
    },
  ],
};

const prismariDruidUa: SubclassDef = {
  id: 'mage-of-prismari-druid-ua2014',
  setting: 'strixhaven',
  classId: 'druid',
  name: 'Mage of Prismari (UA 2014)',
  source: 'ua2014',
  summary: 'Playtest: UA Mages of Strixhaven (2021). An artist-druid who dances elemental energy into motion. (Also a Sorcerer and Wizard option in the UA.)',
  features: [
    {
      id: 'creative-skills',
      name: 'Creative Skills',
      level: 2,
      text: 'You gain two skills from Acrobatics, Athletics, Nature and Performance.',
      choices: [{ id: 'skills', kind: 'skill', count: 2, from: ['acrobatics', 'athletics', 'nature', 'performance'] }],
    },
    {
      id: 'kinetic-artistry',
      name: 'Kinetic Artistry',
      level: 2,
      activation: 'bonus',
      uses: { count: 'pb', recharge: 'long' },
      roll: { dice: '1d4+{mod:wis}', kind: 'damage', label: 'Fire (Scorching Whirl)' },
      text: 'Dash as a Bonus Action and add one effect until the end of your turn. Boreal Sweep: walk on water, and a creature you move away from within 5 feet makes a STR save against your spell save DC or falls Prone (once per creature per turn). Scorching Whirl: once, creatures within 5 feet make a DEX save or take 1d4 + spellcasting modifier Fire. Thunderlight Jaunt: move through creatures and provoke no Opportunity Attacks. Proficiency Bonus uses per Long Rest.',
    },
    {
      id: 'favored-medium',
      name: 'Favored Medium',
      level: 6,
      text: 'Pick Cold, Fire or Lightning (changeable after a Long Rest, on the sheet): you have Resistance to it, and when you cast a slot spell dealing that type, creatures of your choice within 5 feet of you also resist it until the end of your next turn.',
      choices: [
        {
          id: 'medium',
          kind: 'option',
          count: 1,
          onSheet: true,
          label: 'Favored Medium',
          options: [
            { id: 'cold', name: 'Cold', text: 'Resistance to Cold damage.', grants: { resistances: ['cold'] } },
            { id: 'fire', name: 'Fire', text: 'Resistance to Fire damage.', grants: { resistances: ['fire'] } },
            { id: 'lightning', name: 'Lightning', text: 'Resistance to Lightning damage.', grants: { resistances: ['lightning'] } },
          ],
        },
      ],
    },
    {
      id: 'focused-expression',
      name: 'Focused Expression',
      level: 10,
      roll: { dice: '1d6', kind: 'damage', label: 'of your Favored Medium' },
      text: 'Once per turn when you damage a target, by your Favored Medium: Cold, one target takes +1d6 Cold and makes a CON save or loses 10 feet of Speed until the end of its next turn; Fire, one target takes +1d6 Fire and a creature within 30 feet gains 1d6 Temporary HP; Lightning, one target takes +1d6 Lightning and makes a DEX save or cannot take Reactions until the end of its next turn.',
    },
    {
      id: 'impeccable-physicality',
      name: 'Impeccable Physicality',
      level: 14,
      text: 'You gain proficiency in DEX saves (if you lack it), and treat d20 rolls of 9 or lower on DEX saves as 10.',
      grants: { saves: ['dex'], mods: [{ target: 'save', ability: 'dex', value: 0, minD20: 10 }] },
    },
  ],
};

const witherbloomDruidUa: SubclassDef = {
  id: 'mage-of-witherbloom-druid-ua2014',
  setting: 'strixhaven',
  classId: 'druid',
  name: 'Mage of Witherbloom (UA 2014)',
  source: 'ua2014',
  summary: 'Playtest: UA Mages of Strixhaven (2021). A druid who channels the flow between life and decay. (Also a Warlock option in the UA.)',
  features: [
    ...subclassSpells('witherbloom', 'Witherbloom Spells', 'You learn Spare the Dying, Cure Wounds and Inflict Wounds. Level 3: Lesser Restoration, Ray of Enfeeblement. Level 5: Revivify, Vampiric Touch. Level 7: Blight, Greater Restoration. Level 9: Antilife Shell, Mass Cure Wounds.', [
      [2, ['spare-the-dying', 'cure-wounds', 'inflict-wounds']],
      [3, ['lesser-restoration', 'ray-of-enfeeblement']],
      [5, ['revivify', 'vampiric-touch']],
      [7, ['blight', 'greater-restoration']],
      [9, ['antilife-shell', 'mass-cure-wounds']],
    ]),
    {
      id: 'essence-tap',
      name: 'Essence Tap',
      level: 2,
      activation: 'bonus',
      uses: { count: 'pb', recharge: 'long' },
      text: 'Empower yourself for 1 minute with one benefit. Overgrowth: now and as a Bonus Action on later turns, spend and roll a Hit Die to heal that much + your spellcasting modifier. Withering Strike: your damage can become Necrotic and ignores Necrotic resistance. Proficiency Bonus uses per Long Rest.',
    },
    {
      id: 'witherbloom-brew',
      name: 'Witherbloom Brew',
      level: 6,
      uses: { count: 'pb', recharge: 'long' },
      roll: { dice: '2d6', kind: 'heal', touch: true, label: 'Quickening', orDamage: 'Poison (Toxifying)' },
      text: 'You gain the Herbalism Kit. After a Long Rest, brew Proficiency Bonus potions (each needs a flask, lasts 24 hours, used with an action). Fortifying: Resistance to Cold, Fire, Necrotic, Poison or Radiant (chosen when brewed) for 1 hour. Quickening: regain 2d6 HP and end a disease or the Charmed, Frightened, Paralyzed, Poisoned or Stunned condition. Toxifying: coat a weapon; its next hit within 1 hour deals +2d6 Poison and the target makes a CON save against your spell save DC or is Poisoned for 1 minute.',
      grants: { tools: ['Herbalism Kit'] },
    },
    {
      id: 'witherbloom-adept',
      name: 'Witherbloom Adept',
      level: 10,
      text: 'Once per turn when a spell of yours deals Necrotic damage or restores HP, one target takes extra damage or regains extra HP equal to your Proficiency Bonus (added to your spell numbers).',
      grants: {
        spellBonus: { heal: { flat: 4 }, damage: { flat: 4, types: ['necrotic'], once: true } },
        atLevel: [
          { level: 13, grants: { spellBonus: { heal: { flat: 5 }, damage: { flat: 5, types: ['necrotic'], once: true } } } },
          { level: 17, grants: { spellBonus: { heal: { flat: 6 }, damage: { flat: 6, types: ['necrotic'], once: true } } } },
        ],
      },
    },
    {
      id: 'withering-vortex',
      name: 'Withering Vortex',
      level: 14,
      uses: { count: 'pb', recharge: 'long' },
      text: 'When a slot spell deals Necrotic damage to creatures that are not Undead or Constructs, pick one of them: another creature you see within 30 feet regains HP equal to half the damage that creature took. Proficiency Bonus uses per Long Rest.',
    },
  ],
};

// ---------------------------------------------------------------------------------------------
// Fighter

const ARCANE_SHOTS_V1: OptionDef[] = [
  { id: 'beguiling-arrow', name: 'Beguiling Arrow', text: "On a hit, the target can't attack a chosen ally within 30 feet of it or include that ally in harmful areas until the end of your next turn (no effect if immune to Charmed; ends if that ally damages it)." },
  { id: 'brute-bane-arrow', name: 'Brute Bane Arrow', text: "On a hit, the target's Bludgeoning, Piercing and Slashing damage from attacks is halved until the end of your next turn." },
  { id: 'bursting-arrow', name: 'Bursting Arrow', text: 'On a hit, each creature within 10 feet of the target takes 2d6 Force.' },
  { id: 'defending-arrow', name: 'Defending Arrow', text: 'On a hit, the target has Disadvantage on its next attack roll before the end of your next turn.' },
  { id: 'grasping-arrow', name: 'Grasping Arrow', text: 'On a hit, brambles cut the target\'s Speed by 10 feet and deal 2d6 Slashing if it moves without teleporting, for 1 minute; a DC 10 STR check (an action, by it or anyone who can touch it) tears them off.' },
  { id: 'piercing-arrow', name: 'Piercing Arrow', text: 'The arrow flies in a 1-foot-wide, 30-foot line; make a separate attack against each creature in it.' },
  { id: 'seeking-arrow', name: 'Seeking Arrow', text: "As an action, attack a creature you saw in the last minute: the arrow turns corners and ignores half and three-quarters cover and Disadvantage from long range or not seeing it. It misses if out of range or there is no path. You know if it hits, not where the target is." },
  { id: 'shadow-arrow', name: 'Shadow Arrow', text: "On a hit, the target can't see beyond 30 feet until the end of your next turn." },
];

const arcaneArcherUa: SubclassDef = {
  id: 'arcane-archer-ua2014',
  classId: 'fighter',
  name: 'Arcane Archer (UA 2014)',
  source: 'ua2014',
  summary: 'Playtest: UA Fighter (2016), first version. An elven-trained archer who conjures magic arrows with special effects.',
  features: [
    {
      id: 'arcane-arrow',
      roll: { dice: '{at:3=2d6,18=4d6}', kind: 'damage', label: 'Force' },
      name: 'Arcane Arrow',
      level: 3,
      activation: 'bonus',
      uses: { count: 2, recharge: 'short' },
      text: 'As a Bonus Action, create a magic arrow in your hand that lasts until the end of the turn or until fired from a Shortbow or Longbow; it deals +2d6 Force on a hit (4d6 from level 18). You learn two Arcane Shot options (one more at levels 7, 10, 15 and 18) and can apply one to each arrow you create. Two uses per Short or Long Rest.',
      choices: [{ id: 'shots', kind: 'option', count: 2, group: 'arcane-shots', label: 'Choose 2 Arcane Shot options', options: ARCANE_SHOTS_V1 }],
    },
    {
      id: 'archers-lore',
      name: "Archer's Lore",
      level: 3,
      text: 'You gain two skills from Arcana, Athletics, Nature, Perception, Stealth and Survival.',
      choices: [{ id: 'skills', kind: 'skill', count: 2, from: ['arcana', 'athletics', 'nature', 'perception', 'stealth', 'survival'] }],
    },
    {
      id: 'conjure-arrows',
      name: 'Conjure Arrows',
      level: 7,
      activation: 'action',
      text: 'Conjure 20 nonmagical arrows into your hand or quiver; they vanish after 10 minutes or when you use this again.',
    },
    morePicks('shots', 7, 'Arcane Shot option', 'arcane-shots', ARCANE_SHOTS_V1),
    morePicks('shots', 10, 'Arcane Shot option', 'arcane-shots', ARCANE_SHOTS_V1),
    {
      id: 'ever-ready-arrow',
      name: 'Ever-Ready Arrow',
      level: 15,
      text: 'One minute after you spend your last Arcane Arrow use, you regain one.',
    },
    morePicks('shots', 15, 'Arcane Shot option', 'arcane-shots', ARCANE_SHOTS_V1),
    {
      id: 'deadly-arrow',
      name: 'Deadly Arrow',
      level: 18,
      text: 'Your Arcane Arrow deals +4d6 Force instead of +2d6.',
    },
    morePicks('shots', 18, 'Arcane Shot option', 'arcane-shots', ARCANE_SHOTS_V1),
  ],
};

const ARCANE_SHOTS_V2: OptionDef[] = [
  { id: 'banishing-arrow', name: 'Banishing Arrow', text: 'On a hit, the target makes a CHA save or is banished to the Feywild until the end of its next turn (Speed 0, Incapacitated), then returns. From level 18 it also takes 2d6 Force.' },
  { id: 'brute-bane-arrow', name: 'Brute Bane Arrow', text: 'On a hit, +2d6 Necrotic and a CON save; on a failure its attack damage is halved until the start of your next turn. 4d6 at level 18.' },
  { id: 'bursting-arrow', name: 'Bursting Arrow', text: 'On a hit, the target and each creature within 10 feet of it take 2d6 Force. 4d6 at level 18.' },
  { id: 'grasping-arrow', name: 'Grasping Arrow', text: 'On a hit, +2d6 Poison, Speed -10 feet, and 2d6 Slashing the first time each turn it moves without teleporting, for 1 minute or until you use this again; a STR (Athletics) check against your save DC (an action) removes the brambles. 4d6 at level 18.' },
  { id: 'mind-scrambling-arrow', name: 'Mind-Scrambling Arrow', text: "On a hit, +2d6 Psychic and a WIS save; on a failure it can't attack a chosen ally within 30 feet or include it in harmful areas until the start of your next turn (ends if that ally damages it). 4d6 at level 18." },
  { id: 'piercing-arrow', name: 'Piercing Arrow', text: 'No attack roll: a 1-foot-wide, 30-foot line through objects and cover; each creature in it makes a DEX save, taking the arrow\'s damage +1d6 Piercing on a failure or half on a success. 2d6 at level 18.' },
  { id: 'seeking-arrow', name: 'Seeking Arrow', text: "No attack roll: pick a creature seen in the last minute and in range; the arrow turns corners, ignoring half and three-quarters cover. DEX save: on a failure it takes the arrow's damage +1d6 Force and you learn its location; on a success, half damage. 2d6 at level 18." },
  { id: 'shadow-arrow', name: 'Shadow Arrow', text: "On a hit, +2d6 Psychic and a WIS save or it can't see beyond 5 feet until the start of your next turn. 4d6 at level 18." },
];

const arcaneArcherV2Ua: SubclassDef = {
  id: 'arcane-archer-v2-ua2014',
  classId: 'fighter',
  name: 'Arcane Archer (Revised, UA 2014)',
  source: 'ua2014',
  summary: 'Playtest: UA Revised Subclasses (2017), second version. An elven-trained archer who weaves spell effects into magic arrows.',
  features: [
    {
      id: 'magic-arrow',
      name: 'Magic Arrow',
      level: 3,
      text: 'A nonmagical arrow you fire from a Shortbow or Longbow can become magical, with +1 to attack and damage, until it hits or misses.',
    },
    {
      id: 'arcane-shot',
      name: 'Arcane Shot',
      level: 3,
      uses: { count: 2, recharge: 'short' },
      text: 'You learn two Arcane Shot options (one more at levels 7, 10, 15 and 18). Once per turn, when you fire a magic arrow as part of the Attack action, apply one (decided on a hit unless it needs no attack roll). Saves use DC 8 + Proficiency Bonus + INT modifier. Two uses per Short or Long Rest; options improve at level 18.',
      choices: [{ id: 'shots', kind: 'option', count: 2, group: 'arcane-shots', label: 'Choose 2 Arcane Shot options', options: ARCANE_SHOTS_V2 }],
    },
    {
      id: 'arcane-archers-lore',
      name: "Arcane Archer's Lore",
      level: 3,
      text: 'You gain proficiency in Arcana or Nature.',
      choices: [{ id: 'skill', kind: 'skill', count: 1, from: ['arcana', 'nature'] }],
    },
    {
      id: 'curving-shot',
      name: 'Curving Shot',
      level: 7,
      activation: 'bonus',
      text: 'When you miss with a magic arrow, use a Bonus Action to reroll the attack against another target within 60 feet of the first.',
    },
    morePicks('shots', 7, 'Arcane Shot option', 'arcane-shots', ARCANE_SHOTS_V2),
    morePicks('shots', 10, 'Arcane Shot option', 'arcane-shots', ARCANE_SHOTS_V2),
    {
      id: 'ever-ready-shot',
      name: 'Ever-Ready Shot',
      level: 15,
      text: 'When you roll Initiative with no Arcane Shot uses left, you regain one.',
    },
    morePicks('shots', 15, 'Arcane Shot option', 'arcane-shots', ARCANE_SHOTS_V2),
    morePicks('shots', 18, 'Arcane Shot option', 'arcane-shots', ARCANE_SHOTS_V2),
  ],
};

const bruteUa: SubclassDef = {
  id: 'brute-ua2014',
  classId: 'fighter',
  name: 'Brute (UA 2014)',
  source: 'ua2014',
  summary: 'Playtest: UA Three Subclasses (2018). A simple, tough warrior who hits very hard.',
  features: [
    {
      id: 'brute-force',
      roll: { dice: '{at:3=1d4,10=1d6,16=1d8,20=1d10}', kind: 'damage', onHit: { name: 'Brute Force' } },
      name: 'Brute Force',
      level: 3,
      text: 'When you hit with a weapon you are proficient with and deal damage, add 1d4 (1d6 at level 10, 1d8 at 16, 1d10 at 20).',
    },
    {
      id: 'brutish-durability',
      name: 'Brutish Durability',
      level: 7,
      text: 'Add 1d6 to every saving throw. If this lifts a death saving throw to 20 or more, it counts as rolling a 20.',
    },
    {
      id: 'additional-fighting-style',
      name: 'Additional Fighting Style',
      level: 10,
      text: 'You gain a second Fighting Style.',
      choices: [{ id: 'style', kind: 'feat', count: 1, featCategories: ['fightingStyle'] }],
    },
    {
      id: 'devastating-critical',
      name: 'Devastating Critical',
      level: 15,
      text: 'When you score a Critical Hit with a weapon, add your Fighter level to its damage.',
    },
    {
      id: 'survivor',
      roll: { dice: '5+{mod:con}', kind: 'heal' },
      name: 'Survivor',
      level: 18,
      text: 'At the start of each of your turns in combat, regain 5 + CON modifier HP if you have no more than half your HP left (but not 0).',
    },
  ],
};

const cavalierUa: SubclassDef = {
  id: 'cavalier-ua2014',
  classId: 'fighter',
  name: 'Cavalier (UA 2014)',
  source: 'ua2014',
  summary: 'Playtest: UA Revised Class Options (2017). A mounted warrior and protector who fights with superiority dice.',
  features: [
    {
      id: 'bonus-proficiency',
      name: 'Bonus Proficiency',
      level: 3,
      text: 'You gain one skill from Animal Handling, History, Insight, Performance and Persuasion, or one language instead.',
      choices: [{ id: 'skill', kind: 'skill', count: 1, from: ['animalHandling', 'history', 'insight', 'performance', 'persuasion'] }],
    },
    {
      id: 'born-to-the-saddle',
      name: 'Born to the Saddle',
      level: 3,
      text: 'Advantage on saves to stay mounted; land on your feet if you fall no more than 10 feet from your mount and are not Incapacitated; mounting or dismounting costs only 5 feet of movement.',
    },
    {
      id: 'unwavering-mark',
      name: 'Unwavering Mark',
      level: 3,
      uses: { count: SUPERIORITY_DICE, recharge: 'short' },
      roll: { dice: '{at:3=1d8,10=1d10,18=1d12}', kind: 'other', label: 'Superiority Die' },
      text: 'You have four Superiority Dice (d8s; five at level 7, six at 15), regained on a Short or Long Rest, and know four maneuvers (one per attack). Control Mount: add the die to an Animal Handling check to influence a ridden mount. Precision Attack: add the die to a weapon attack roll. Trip Attack: on a hit add the die to damage; a Large or smaller target makes a STR save (DC 8 + PB + STR modifier) or falls Prone. Warding Maneuver (Reaction, holding a weapon or shield): when you or a creature within 5 feet is hit, add the die to its AC; if still hit, it has Resistance to the damage.',
    },
    {
      id: 'ferocious-charger',
      name: 'Ferocious Charger',
      level: 7,
      text: 'You can spend up to two dice on Trip Attack, adding both to damage; with two dice the target has Disadvantage on its save.',
    },
    {
      id: 'improved-combat-superiority',
      name: 'Improved Combat Superiority',
      level: 10,
      text: 'Your Superiority Dice become d10s, and d12s at level 18.',
    },
    {
      id: 'relentless',
      name: 'Relentless',
      level: 15,
      text: 'When you roll Initiative with no Superiority Dice left, you regain one.',
    },
  ],
};

const knightUa: SubclassDef = {
  id: 'knight-ua2014',
  classId: 'fighter',
  name: 'Knight (UA 2014)',
  source: 'ua2014',
  summary: 'Playtest: UA Fighter (2016). An armoured mounted defender who locks down the strongest foe.',
  features: [
    {
      id: 'born-to-the-saddle',
      name: 'Born to the Saddle',
      level: 3,
      text: 'Mounting or dismounting costs only 5 feet of movement; Advantage on saves to stay mounted; land on your feet after a fall of less than 10 feet if not Incapacitated.',
    },
    {
      id: 'implacable-mark',
      name: 'Implacable Mark',
      level: 3,
      uses: { count: 3, recharge: 'short' },
      text: 'A creature you hit with a melee weapon attack is marked until the end of your next turn (unless it cannot be Frightened): it has Disadvantage on attacks against anyone but you or others who marked it. If it is within 5 feet on its turn and moves or makes such a disadvantaged attack, you can make a melee attack against it with Advantage as a special Reaction (even if you used your Reaction this round, but not this turn), dealing extra damage equal to your Fighter level. Three special attacks per Short or Long Rest.',
    },
    {
      id: 'noble-cavalry',
      name: 'Noble Cavalry',
      level: 7,
      text: 'You gain two skills from Animal Handling, History, Insight, Persuasion and Religion, or one language instead.',
      choices: [{ id: 'skills', kind: 'skill', count: 2, from: ['animalHandling', 'history', 'insight', 'persuasion', 'religion'] }],
    },
    {
      id: 'hold-the-line',
      name: 'Hold the Line',
      level: 10,
      activation: 'reaction',
      text: 'When a creature moves at least 1 foot within 5 feet of you, make one melee weapon attack against it: on a hit it takes extra damage equal to half your Fighter level and its Speed is 0 until the end of the turn.',
    },
    {
      id: 'rapid-strike',
      name: 'Rapid Strike',
      level: 15,
      activation: 'bonus',
      text: 'When you have Advantage on a weapon attack on your turn, give it up to make one more weapon attack against the same target as a Bonus Action.',
    },
    {
      id: 'defenders-blade',
      name: "Defender's Blade",
      level: 18,
      text: 'You can make Opportunity Attacks even after using your Reaction this round (but not this turn), and gain +1 AC in heavy armor.',
    },
  ],
};

const monsterHunterUa: SubclassDef = {
  id: 'monster-hunter-ua2014',
  classId: 'fighter',
  name: 'Monster Hunter (UA 2014)',
  source: 'ua2014',
  summary: 'Playtest: UA Gothic Heroes (2015). A hunter of undead, lycanthropes and other horrors.',
  features: [
    {
      id: 'bonus-proficiencies',
      name: 'Bonus Proficiencies',
      level: 3,
      text: 'You gain two skills from Arcana, History, Insight, Investigation, Nature and Perception (a tool of your choice can replace one).',
      choices: [{ id: 'skills', kind: 'skill', count: 2, from: ['arcana', 'history', 'insight', 'investigation', 'nature', 'perception'] }],
    },
    {
      id: 'combat-superiority',
      name: 'Combat Superiority',
      level: 3,
      uses: { count: SUPERIORITY_DICE, recharge: 'short' },
      roll: { dice: '{at:3=1d8,10=1d10,18=1d12}', kind: 'other', label: 'Superiority Die' },
      text: 'You have four Superiority Dice (d8s; five at level 7, six at 15), regained on a Short or Long Rest. Precision Attack: add a die to a weapon attack roll. Sharpened Attack: add a die to weapon damage; a concentration save it causes has Disadvantage. Sharpened Senses: add a die to a Perception check to find something hidden or an Insight check to spot a lie. Superior Willpower: add a die to an INT, WIS or CHA save.',
    },
    {
      id: 'hunters-mysticism',
      name: "Hunter's Mysticism",
      level: 3,
      uses: { count: 1, recharge: 'long' },
      text: 'You can cast Detect Magic as a ritual, and Protection from Evil and Good once per Long Rest, using Wisdom. You learn Abyssal, Celestial or Infernal.',
      grants: { spells: [{ id: 'detect-magic', ability: 'wis' }, { id: 'protection-from-evil-and-good', ability: 'wis' }] },
      choices: [{ id: 'language', kind: 'language', count: 1, from: ['Abyssal', 'Celestial', 'Infernal'] }],
    },
    {
      id: 'monster-slayer',
      name: 'Monster Slayer',
      level: 7,
      text: 'You can spend two dice on a damage roll; against an Aberration, Fey, Fiend or Undead both deal their maximum.',
    },
    {
      id: 'improved-combat-superiority',
      name: 'Improved Combat Superiority',
      level: 10,
      text: 'Your Superiority Dice become d10s, and d12s at level 18.',
    },
    {
      id: 'relentless',
      name: 'Relentless',
      level: 15,
      text: 'When you roll Initiative with no Superiority Dice left, you regain one.',
    },
  ],
};

const psiKnightUa: SubclassDef = {
  id: 'psi-knight-ua2014',
  classId: 'fighter',
  name: 'Psi Knight (UA 2014)',
  source: 'ua2014',
  summary: 'Playtest: UA Psionic Options Revisited (2020). A fighter who adds telekinetic force to blades and shields.',
  features: [
    {
      id: 'psionic-talent',
      name: 'Psionic Talent',
      level: 3,
      text: 'You have a Psionic Talent die (d6; d8 at level 5, d10 at 11, d12 at 17). Rolling its maximum shrinks it one size (a d4 rolled at 4 is unusable until a Long Rest); rolling a 1 grows it one size up to its start. It resets on a Long Rest. Protective Field (Reaction): when you or a creature you see within 30 feet takes damage, reduce it by the roll + INT modifier (minimum 1). Psi-Powered Leap: add twice (roll + INT modifier) feet to a jump for 1 foot of movement. Telekinetic Strike: once per turn after you deal weapon damage to a target within 30 feet, add the roll as Force damage.',
    },
    {
      id: 'psi-replenishment',
      name: 'Psi Replenishment',
      level: 3,
      activation: 'bonus',
      uses: { count: 1, recharge: 'long' },
      text: 'Restore your Psionic Talent die to its starting size. Once per Long Rest.',
    },
    {
      id: 'telekinetic-adept',
      name: 'Telekinetic Adept',
      level: 7,
      text: 'Psionic Thrust: a Telekinetic Strike target makes a STR save (DC 8 + PB + INT modifier) or is knocked Prone or moved 10 feet horizontally. Telekinetic Movement: as an action while your die is available, move a Large or smaller loose object or a willing creature (not you) within 30 feet up to 30 feet, or a Tiny object to or from your hand; the die shrinks one size.',
    },
    {
      id: 'psi-enhanced-metabolism',
      name: 'Psi-Enhanced Metabolism',
      level: 10,
      text: 'You have Resistance to Poison and Psychic damage and immunity to the Poisoned condition.',
      grants: { resistances: ['poison', 'psychic'], conditionImmunities: ['poisoned'] },
    },
    {
      id: 'bulwark-of-force',
      name: 'Bulwark of Force',
      level: 15,
      activation: 'bonus',
      uses: { count: 1, recharge: 'long' },
      text: 'Up to your INT modifier (minimum 1) creatures you see within 30 feet, you included, gain half cover for 1 minute or until you are Incapacitated. Once per Long Rest, or again by shrinking your Psionic Talent die.',
    },
    {
      id: 'telekinetic-master',
      name: 'Telekinetic Master',
      level: 18,
      text: 'While your die is available, cast Telekinesis without components, using Intelligence; the die shrinks one size.',
      grants: { spells: [{ id: 'telekinesis', ability: 'int' }] },
    },
  ],
};

const psychicWarriorUa: SubclassDef = {
  id: 'psychic-warrior-ua2014',
  classId: 'fighter',
  name: 'Psychic Warrior (UA 2014)',
  source: 'ua2014',
  summary: 'Playtest: UA Fighter, Rogue and Wizard (2019). A fighter whose mind powers psychic strikes and telekinetic barriers.',
  features: [
    {
      id: 'telekinetic-hand',
      name: 'Telekinetic Hand',
      level: 3,
      text: 'You learn Mage Hand, cast without components and with an optionally invisible hand, using Intelligence.',
      grants: { spells: [{ id: 'mage-hand', ability: 'int' }] },
    },
    {
      id: 'psionic-armament',
      name: 'Psionic Armament',
      level: 3,
      text: 'After each Long Rest choose one until your next. Augmented Defenses: when you or a creature you see within 30 feet takes damage, use your Reaction to reduce it by 1d10 (1d12 at level 10). Augmented Strikes: once per turn when you hit with a weapon, deal +1d4 Psychic (1d6 at level 10).',
    },
    {
      id: 'strength-of-mind',
      roll: { dice: '2d6+{mod:int}', kind: 'damage', label: 'Force' },
      name: 'Strength of Mind',
      level: 7,
      activation: 'bonus',
      uses: { count: 'mod:int', recharge: 'long' },
      text: 'A creature you see within 20 feet makes a STR save (DC 8 + PB + INT modifier): on a failure it takes 2d6 + INT modifier Force and is pushed or pulled 15 feet; on a success half damage and no move. INT modifier uses (minimum 1) per Long Rest.',
    },
    {
      id: 'telekinetic-bulwark',
      name: 'Telekinetic Bulwark',
      level: 10,
      uses: { count: 1, recharge: 'long' },
      text: 'When you take the Attack action, give up one attack to raise a 10-foot-radius bastion for 1 minute: you and allies in it have half cover and Advantage on STR saves. Once per Long Rest or after using Second Wind.',
    },
    {
      id: 'agonizing-strikes',
      roll: { dice: '2d10', kind: 'damage', label: 'Psychic', onHit: { weapon: 'any', spends: true, name: 'Agonizing Strikes' } },
      name: 'Agonizing Strikes',
      level: 15,
      uses: { count: 'mod:int', recharge: 'long' },
      text: 'When you hit with a weapon, deal +2d10 Psychic; the target makes a CON save (DC 8 + PB + INT modifier) or falls Prone and has Disadvantage on ability checks until the end of your next turn. INT modifier uses (minimum 1) per Long Rest.',
    },
    {
      id: 'psychic-dreadnought',
      name: 'Psychic Dreadnought',
      level: 18,
      activation: 'reaction',
      uses: { count: 1, recharge: 'long' },
      text: 'When you take damage, for 1 minute (or until Incapacitated) you regain 10 HP at the start of each turn, gain +10 feet Speed, and stand from Prone for 5 feet of movement. Once per Long Rest.',
    },
  ],
};

const RUNES_UA: OptionDef[] = [
  { id: 'hill-rune', name: 'Haug (Hill Rune)', text: 'Advantage on saves against being Poisoned and Resistance to Poison. Invoke (Bonus Action): Resistance to Bludgeoning, Piercing and Slashing for 1 minute.' },
  { id: 'fire-rune', name: 'Ild (Fire Rune)', text: 'Double your Proficiency Bonus on checks using a tool proficiency. Invoke on a weapon hit: the target makes a STR save or is Restrained by burning shackles for 1 minute, taking 2d6 Fire at the start of each of its turns (save again at the end of each turn).' },
  { id: 'frost-rune', name: 'Ise (Frost Rune)', text: 'Advantage on Animal Handling and Intimidation checks. Invoke (Bonus Action): +2 Strength for 10 minutes (can exceed 20, max 30).' },
  { id: 'cloud-rune', name: 'Skye (Cloud Rune)', text: 'Advantage on Sleight of Hand and Deception checks. Invoke (Reaction): when you or a creature you see within 30 feet is hit, redirect the attack to another creature within 30 feet of you (not the attacker), using the same roll.' },
  { id: 'stone-rune', name: 'Stein (Stone Rune)', text: 'Advantage on Insight checks and Darkvision 60 feet (or +30 feet). Invoke (Reaction): when a creature you see ends its turn within 30 feet, it makes a WIS save or is Charmed for 1 minute: Speed 0 and Incapacitated, ending if it takes damage or is shaken awake.' },
  { id: 'storm-rune', name: 'Uvar (Storm Rune)', text: "Advantage on Arcana checks and you can't be surprised while not Incapacitated. Invoke (Bonus Action): for 1 minute, use your Reaction to give Advantage or Disadvantage to an attack roll, save or check made by a creature you see within 60 feet." },
];

const runeKnightUa: SubclassDef = {
  id: 'rune-knight-ua2014',
  classId: 'fighter',
  name: 'Rune Knight (UA 2014)',
  source: 'ua2014',
  summary: 'Playtest: UA Fighter, Ranger and Rogue (2019). A fighter who carves giant runes into gear and grows to giant size.',
  features: [
    {
      id: 'bonus-proficiencies',
      name: 'Bonus Proficiencies',
      level: 3,
      text: "You gain Smith's Tools and learn Giant.",
      grants: { tools: ["Smith's Tools"], languages: ['Giant'] },
    },
    {
      id: 'rune-magic',
      name: 'Rune Magic',
      level: 3,
      text: 'You know two runes (three at level 7, four at 10, five at 15) and can swap one when you gain a Fighter level. After each Long Rest, inscribe each rune on a different weapon, armor or shield; you get its passive benefit while wearing or carrying it, and can invoke it once per Short or Long Rest (twice from level 15). Save DC 8 + PB + INT modifier.',
      choices: [{ id: 'runes', kind: 'option', count: 2, group: 'runes', label: 'Choose 2 runes', options: RUNES_UA }],
    },
    {
      id: 'giant-might',
      roll: { dice: '{at:3=1d6,10=1d8}', kind: 'damage', onHit: { name: 'Giant Might (while active)' } },
      name: 'Giant Might',
      level: 3,
      activation: 'bonus',
      uses: { count: 2, recharge: 'long' },
      text: 'For 1 minute you become Large (if smaller and there is room), have Advantage on STR checks and saves, and your weapon attacks deal +1d6 (1d8 from level 10). Two uses per Long Rest.',
    },
    {
      id: 'defensive-runes',
      name: 'Defensive Runes',
      level: 7,
      activation: 'reaction',
      text: 'When another creature you see within 60 feet is hit, give it a bonus to AC against that attack equal to 1 + INT modifier (minimum +2). You learn a third rune.',
      choices: [{ id: 'runes', kind: 'option', count: 1, group: 'runes', label: 'Choose 1 rune', options: RUNES_UA }],
    },
    {
      id: 'great-stature',
      name: 'Great Stature',
      level: 10,
      text: 'You grow 3d4 inches taller, Giant Might deals +1d8, and you learn a fourth rune.',
      choices: [{ id: 'runes', kind: 'option', count: 1, group: 'runes', label: 'Choose 1 rune', options: RUNES_UA }],
    },
    {
      id: 'rune-magic-mastery',
      name: 'Rune Magic Mastery',
      level: 15,
      text: 'You can invoke each rune twice per Short or Long Rest, and you learn a fifth rune.',
      choices: [{ id: 'runes', kind: 'option', count: 1, group: 'runes', label: 'Choose 1 rune', options: RUNES_UA }],
    },
    {
      id: 'blessing-of-the-all-father',
      name: 'Blessing of the All Father',
      level: 18,
      text: 'When you use Giant Might, one willing creature you see within 60 feet gains its benefits too.',
    },
  ],
};

const samuraiUa: SubclassDef = {
  id: 'samurai-ua2014',
  classId: 'fighter',
  name: 'Samurai (UA 2014)',
  source: 'ua2014',
  summary: 'Playtest: UA Fighter (2016). A warrior of unbreakable fighting spirit.',
  features: [
    {
      id: 'bonus-proficiency',
      name: 'Bonus Proficiency',
      level: 3,
      text: 'You gain one skill from History, Insight, Performance and Persuasion, or one language instead.',
      choices: [{ id: 'skill', kind: 'skill', count: 1, from: ['history', 'insight', 'performance', 'persuasion'] }],
    },
    {
      id: 'fighting-spirit',
      name: 'Fighting Spirit',
      level: 3,
      activation: 'bonus',
      uses: { count: 3, recharge: 'short' },
      text: 'Until the end of your next turn you have Advantage on all attack rolls and Resistance to Bludgeoning, Piercing and Slashing. Three uses per Short or Long Rest.',
    },
    {
      id: 'elegant-courtier',
      name: 'Elegant Courtier',
      level: 7,
      text: 'Add your WIS modifier to CHA checks to persuade or please nobles and other high-status people. You gain History, Insight or Persuasion, or one language instead.',
      choices: [{ id: 'skill', kind: 'skill', count: 1, from: ['history', 'insight', 'persuasion'] }],
    },
    {
      id: 'tireless-spirit',
      name: 'Tireless Spirit',
      level: 10,
      text: 'You gain proficiency in WIS saves (if you already have it, INT or CHA saves instead).',
      grants: { saves: ['wis'] },
    },
    {
      id: 'rapid-strike',
      name: 'Rapid Strike',
      level: 15,
      activation: 'bonus',
      text: 'When you have Advantage on a weapon attack on your turn, give it up to make one more weapon attack against the same target as a Bonus Action.',
    },
    {
      id: 'strength-before-death',
      name: 'Strength Before Death',
      level: 18,
      uses: { count: 1, recharge: 'long' },
      text: 'When damage would drop you to 0 HP, delay it and take an immediate extra turn; the damage lands when that turn ends (resistances you gain meanwhile apply). Once per Long Rest.',
    },
  ],
};

const scoutUa: SubclassDef = {
  id: 'scout-ua2014',
  classId: 'fighter',
  name: 'Scout (UA 2014)',
  source: 'ua2014',
  summary: 'Playtest: UA Kits of Old (2015). A lightly armoured fighter who finds safe paths through the wilds.',
  features: [
    {
      id: 'bonus-proficiencies',
      name: 'Bonus Proficiencies',
      level: 3,
      text: "You gain three skills from Acrobatics, Athletics, Investigation, Medicine, Nature, Perception, Stealth and Survival (Thieves' Tools can replace one).",
      choices: [{ id: 'skills', kind: 'skill', count: 3, from: ['acrobatics', 'athletics', 'investigation', 'medicine', 'nature', 'perception', 'stealth', 'survival'] }],
    },
    {
      id: 'combat-superiority',
      name: 'Combat Superiority',
      level: 3,
      uses: { count: SUPERIORITY_DICE, recharge: 'short' },
      roll: { dice: '{at:3=1d8,10=1d10,18=1d12}', kind: 'other', label: 'Superiority Die' },
      text: "You have four Superiority Dice (d8s; five at level 7, six at 15), regained on a Short or Long Rest. Survival Superiority: add half a die (round up) to a check using Athletics, Nature, Perception, Stealth or Survival proficiency. Precision Attack: add a die to a weapon attack roll. Scout's Evasion (Reaction, light or medium armor): when hit, add a die to AC; if still hit, take half damage.",
    },
    {
      id: 'natural-explorer',
      name: 'Natural Explorer',
      level: 3,
      text: 'Pick a favored terrain (arctic, coast, desert, forest, grassland, mountain, swamp or Underdark), plus one more at levels 7 and 15. Your Proficiency Bonus doubles on INT and WIS checks about it with proficient skills. Traveling there for an hour or more: difficult terrain does not slow your group, you cannot get lost except by magic, you stay alert while doing other tasks, you can move stealthily at normal pace alone, you forage twice the food, and tracking reveals the number, size and age of the trail.',
    },
    {
      id: 'improved-combat-superiority',
      name: 'Improved Combat Superiority',
      level: 10,
      text: 'Your Superiority Dice become d10s, and d12s at level 18.',
    },
    {
      id: 'relentless',
      name: 'Relentless',
      level: 15,
      text: 'When you roll Initiative with no Superiority Dice left, you regain one.',
    },
  ],
};

const sharpshooterUa: SubclassDef = {
  id: 'sharpshooter-ua2014',
  classId: 'fighter',
  name: 'Sharpshooter (UA 2014)',
  source: 'ua2014',
  summary: 'Playtest: UA Fighter (2016). A sniper who picks off foes at range.',
  features: [
    {
      id: 'steady-aim',
      name: 'Steady Aim',
      level: 3,
      activation: 'bonus',
      uses: { count: 3, recharge: 'short' },
      text: 'Aim at a creature you see within range of your ranged weapon: this turn, your attacks with it against that target ignore half and three-quarters cover and deal +2 + half your Fighter level damage on each hit. Three uses per Short or Long Rest.',
    },
    {
      id: 'careful-eyes',
      name: 'Careful Eyes',
      level: 7,
      activation: 'bonus',
      text: 'You can take the Search action as a Bonus Action, and you gain Perception, Investigation or Survival.',
      choices: [{ id: 'skill', kind: 'skill', count: 1, from: ['perception', 'investigation', 'survival'] }],
    },
    {
      id: 'close-quarters-shooting',
      name: 'Close-Quarters Shooting',
      level: 10,
      text: "Being within 5 feet of an enemy doesn't give Disadvantage on your ranged attacks, and a creature within 5 feet you hit with a ranged attack on your turn can't take Reactions until the end of the turn.",
    },
    {
      id: 'rapid-strike',
      name: 'Rapid Strike',
      level: 15,
      activation: 'bonus',
      text: 'When you have Advantage on a weapon attack on your turn, give it up to make one more weapon attack against the same target as a Bonus Action.',
    },
    {
      id: 'snap-shot',
      name: 'Snap Shot',
      level: 18,
      text: 'If you take the Attack action on your first turn of a combat, make one extra ranged weapon attack as part of it.',
    },
  ],
};

// ---------------------------------------------------------------------------------------------
// Monk (2014 "ki points" are the 2024 Monk's Focus Points)

const ascendantDragonUa: SubclassDef = {
  id: 'way-of-the-ascendant-dragon-ua2014',
  classId: 'monk',
  name: 'Way of the Ascendant Dragon (UA 2014)',
  source: 'ua2014',
  summary: 'Playtest: UA Subclasses Part 5 (2020). A monk whose ki echoes dragons: elemental breath, wings and a fearsome aura.',
  features: [
    {
      id: 'draconic-disciple',
      name: 'Draconic Disciple',
      level: 3,
      text: 'Your Unarmed Strike damage can become Acid, Cold, Fire, Lightning or Poison. You learn Draconic. When you fail a CHA (Intimidation or Persuasion) check, reroll it with your Reaction; once that turns a failure into a success, wait for a Long Rest.',
      grants: { languages: ['Draconic'] },
    },
    {
      id: 'breath-of-the-dragon',
      name: 'Breath of the Dragon',
      level: 3,
      uses: { count: 'pb', recharge: 'long' },
      text: 'Replace one attack of the Attack action with a 20-foot cone or 30-foot line (5 feet wide) of Acid, Cold, Fire, Lightning or Poison: DEX save against your ki save DC, two Martial Arts die rolls of damage (three from level 11), half on a success. Proficiency Bonus uses per Long Rest, then 1 ki each.',
    },
    {
      id: 'wings-unfurled',
      name: 'Wings Unfurled',
      level: 6,
      uses: { count: 'pb', recharge: 'long' },
      text: 'When you use Step of the Wind, spectral wings give you a Fly Speed equal to your Speed until the end of your turn. Proficiency Bonus uses per Long Rest, then 1 extra ki each.',
    },
    {
      id: 'aspect-of-the-wyrm',
      name: 'Aspect of the Wyrm',
      level: 11,
      activation: 'bonus',
      uses: { count: 1, recharge: 'long' },
      text: 'A 30-foot aura of Acid, Cold, Fire, Lightning or Poison for 1 minute: you and allies in it resist that type, and when one of you is hit by a creature in the aura, the one hit can use its Reaction to deal one Martial Arts die of that type to the attacker. Once per Long Rest, or again for 4 ki.',
    },
    {
      id: 'ascendant-aspect',
      name: 'Ascendant Aspect',
      level: 17,
      text: 'You gain Blindsight 30 feet. Creatures damaged by your breath take one Martial Arts die of its type at the start of each of their turns until they succeed on the save at the end of a turn. Activating Aspect of the Wyrm deals 4d10 Acid, Cold, Fire, Lightning or Poison to any creatures you choose in the aura.',
      grants: { senses: ['Blindsight 30 ft'] },
    },
  ],
};

const astralSelfUa: SubclassDef = {
  id: 'way-of-the-astral-self-ua2014',
  classId: 'monk',
  name: 'Way of the Astral Self (UA 2014)',
  source: 'ua2014',
  summary: 'Playtest: UA Barbarian and Monk (2019). A monk who summons spectral arms, face and body of their astral self.',
  features: [
    {
      id: 'arms-of-the-astral-self',
      name: 'Arms of the Astral Self',
      level: 3,
      activation: 'bonus',
      text: 'Spend 2 ki to summon spectral arms for 10 minutes. You can use WIS instead of STR for Strength checks and saves. The arms are monk weapons with 10-foot reach dealing Radiant or Necrotic damage, using WIS for attack and damage. After using the Attack action with them, make one extra arm attack as a Bonus Action (two at level 11, three at 17).',
    },
    {
      id: 'visage-of-the-astral-self',
      name: 'Visage of the Astral Self',
      level: 6,
      activation: 'bonus',
      text: 'Spend 1 ki (as a Bonus Action or while summoning the arms) for a spectral mask for 10 minutes: Advantage on Insight and Intimidation checks, and you see normally in magical and nonmagical darkness to 120 feet.',
    },
    {
      id: 'awakening-of-the-astral-self',
      name: 'Awakening of the Astral Self',
      level: 11,
      text: 'With arms and visage summoned: Deflect Energy (Reaction, reduce Acid, Cold, Fire, Force or Lightning damage by 1d10 + WIS modifier + Monk level); once per turn an arm hit adds your Martial Arts die; and you can speak so only one creature within 30 feet hears you, or be heard up to 600 feet away.',
    },
    {
      id: 'complete-astral-self',
      name: 'Complete Astral Self',
      level: 17,
      activation: 'bonus',
      text: 'Spend 10 ki to summon your whole astral self for 10 minutes: +2 AC while not Incapacitated, Extra Attack makes three arm attacks instead of two, and when a creature within 10 feet drops to 0 HP, use your Reaction to regain ki equal to your WIS modifier (minimum 1).',
    },
  ],
};

const kenseiUa: SubclassDef = {
  id: 'way-of-the-kensei-ua2014',
  classId: 'monk',
  name: 'Way of the Kensei (UA 2014)',
  source: 'ua2014',
  summary: 'Playtest: UA Monk (2016). A monk who treats chosen martial weapons as an extension of the body.',
  features: [
    {
      id: 'path-of-the-kensei',
      name: 'Path of the Kensei',
      level: 3,
      text: 'Gain proficiency with three martial weapons; they are kensei weapons. With one, pick STR or DEX and weapon die or Martial Arts die. When you hit with one during the Attack action, a Bonus Action deals +1d4 Bludgeoning to that target and any other you hit with it this action. If you make an Unarmed Strike during the Attack action while holding one, gain +2 AC until the start of your next turn.',
    },
    {
      id: 'one-with-the-blade',
      name: 'One with the Blade',
      level: 6,
      activation: 'bonus',
      uses: { count: 1, recharge: 'short' },
      text: 'Kensei weapon attacks count as magical for overcoming resistance and immunity. Precise Strike: pick a creature within 30 feet; your next weapon attack against it this turn adds double your Proficiency Bonus. Once per Short or Long Rest.',
    },
    {
      id: 'sharpen-the-blade',
      name: 'Sharpen the Blade',
      level: 11,
      activation: 'bonus',
      text: 'Spend up to 3 ki to give a weapon you touch an equal bonus to attack and damage rolls while you wield it, for 1 minute.',
    },
    {
      id: 'unerring-accuracy',
      name: 'Unerring Accuracy',
      level: 17,
      text: 'On each of your turns, reroll one weapon attack that misses.',
    },
  ],
};

const mercyUa: SubclassDef = {
  id: 'way-of-mercy-ua2014',
  classId: 'monk',
  name: 'Way of Mercy (UA 2014)',
  source: 'ua2014',
  summary: 'Playtest: UA Subclasses Part 1 (2020). A masked healer who mends the hurt and ends the hopeless.',
  features: [
    {
      id: 'implements-of-mercy',
      name: 'Implements of Mercy',
      level: 3,
      text: "You gain Insight or Medicine, the Herbalism Kit and the Poisoner's Kit.",
      grants: { tools: ['Herbalism Kit', "Poisoner's Kit"] },
      choices: [{ id: 'skill', kind: 'skill', count: 1, from: ['insight', 'medicine'] }],
    },
    {
      id: 'hands-of-healing',
      roll: { dice: '{col:martial-arts}+{mod:wis}', kind: 'heal' },
      name: 'Hands of Healing',
      level: 3,
      activation: 'action',
      text: 'Spend 1 ki to touch a creature and restore a Martial Arts die roll + WIS modifier HP. During Flurry of Blows you can swap one strike for this at no ki cost.',
    },
    {
      id: 'hands-of-harm',
      roll: { dice: '{col:martial-arts}', kind: 'damage', label: 'Necrotic', onHit: { oncePerTurn: true, name: 'Hands of Harm (1 ki)' } },
      name: 'Hands of Harm',
      level: 3,
      text: 'Once per turn when you hit with an Unarmed Strike, spend 1 ki to add one Martial Arts die of Necrotic damage, or three dice if the target is Incapacitated or Poisoned.',
    },
    {
      id: 'noxious-aura',
      name: 'Noxious Aura',
      level: 6,
      activation: 'bonus',
      text: 'Spend 1 ki for a 5-foot toxic aura lasting 1 minute: ranged attacks against you have Disadvantage, and other creatures starting their turn in it make a CON save or are Poisoned until the end of your next turn and take Poison damage equal to your WIS modifier.',
    },
    {
      id: 'healing-technique',
      name: 'Healing Technique',
      level: 11,
      text: 'Hands of Healing can also end a disease or the Blinded, Deafened, Paralyzed or Poisoned condition.',
    },
    {
      id: 'hand-of-mercy',
      name: 'Hand of Mercy',
      level: 17,
      activation: 'action',
      text: 'Touch a creature and spend 4 ki: it makes a CON save (may fail willingly) or falls into suspended animation for up to your Monk level in days: Paralyzed, immune to all damage, its curses, diseases and poisons paused, and seemingly dead. One creature at a time.',
    },
  ],
};

const tranquilityUa: SubclassDef = {
  id: 'way-of-tranquility-ua2014',
  classId: 'monk',
  name: 'Way of Tranquility (UA 2014)',
  source: 'ua2014',
  summary: 'Playtest: UA Monk (2016). A peacemaker monk who heals allies and calms violence.',
  features: [
    {
      id: 'path-of-tranquility',
      name: 'Path of Tranquility',
      level: 3,
      text: 'Cast Sanctuary on yourself without material components; it lasts up to 8 hours, its DC is 8 + PB + WIS modifier, and a creature that saves is immune for 1 hour. You must wait 1 minute between castings.',
      grants: { spells: [{ id: 'sanctuary', ability: 'wis' }] },
    },
    {
      id: 'healing-hands',
      name: 'Healing Hands',
      level: 3,
      activation: 'action',
      uses: { count: [10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 110, 120, 130, 140, 150, 160, 170, 180, 190, 200], recharge: 'long', pool: 'heal' },
      text: 'You have a healing pool of 10 × Monk level HP, refilled on a Long Rest. Touch a creature to restore HP from it, or spend 5 to cure a disease or neutralize a poison (each separately). During Flurry of Blows you can swap one strike for this. No effect on Undead or Constructs.',
    },
    {
      id: 'emissary-of-peace',
      name: 'Emissary of Peace',
      level: 6,
      text: 'Advantage on honest CHA checks to calm violence or counsel peace (not when Deception or Intimidation applies). You gain Performance or Persuasion.',
      choices: [{ id: 'skill', kind: 'skill', count: 1, from: ['performance', 'persuasion'] }],
    },
    {
      id: 'douse-the-flames-of-war',
      name: 'Douse the Flames of War',
      level: 11,
      activation: 'action',
      text: "Touch a creature: unless it is missing HP, it makes a WIS save (DC 8 + PB + WIS modifier) or for 1 minute can't attack or cast spells that deal damage or force saves. Ends if it or an ally it sees is attacked, damaged or forced to save.",
    },
    {
      id: 'anger-of-a-gentle-soul',
      name: 'Anger of a Gentle Soul',
      level: 17,
      activation: 'reaction',
      uses: { count: 1, recharge: 'short' },
      text: 'When you see a creature drop another to 0 HP, add your Monk level to your damage rolls against it until the end of your next turn. Once per Short or Long Rest.',
    },
  ],
};

export const UA_SUBCLASSES_2014_1: SubclassDef[] = [
  beastUa,
  giantUa,
  wildSoulUa,
  creationUa,
  spiritsUa,
  satireUa,
  loreholdBardUa,
  silverquillBardUa,
  fateUa,
  cityUa,
  protectionUa,
  twilightClericUa,
  unityUa,
  primevalUa,
  starsUa,
  twilightDruidUa,
  wildfireUa,
  prismariDruidUa,
  witherbloomDruidUa,
  arcaneArcherUa,
  arcaneArcherV2Ua,
  bruteUa,
  cavalierUa,
  knightUa,
  monsterHunterUa,
  psiKnightUa,
  psychicWarriorUa,
  runeKnightUa,
  samuraiUa,
  scoutUa,
  sharpshooterUa,
  ascendantDragonUa,
  astralSelfUa,
  kenseiUa,
  mercyUa,
  tranquilityUa,
];
