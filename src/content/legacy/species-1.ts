/**
 * 2014 races (first wave): the Player's Handbook races with their subraces from the Player's Handbook,
 * Sword Coast Adventurer's Guide, Mordenkainen's Tome of Foes, Elemental Evil, Explorer's Guide to
 * Wildemount, Eberron dragonmarks and Plane Shift; Custom Lineage; Fizban's dragonborn; and the
 * "exotic" races in their latest official (mostly Monsters of the Multiverse) form.
 *
 * Adapted to the 2024 builder: 2014 races give no ability score increases and no languages here,
 * because the 2024 background gives both. Text is our own short summary of the mechanics.
 */
import { ARTISANS_TOOLS, MUSICAL_INSTRUMENTS } from '../srd/equipment';
import type { Ability, DamageType } from '../../rules/types';
import type { ChoiceDef, FeatureDef, OptionDef, SpeciesDef } from '../types';

const NO_ASI = 'No ability score increases or languages: in the 2024 rules your background gives both.';

/** Monsters of the Multiverse races pick INT, WIS or CHA for their trait spells. */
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

const MPMM_CAST = 'Once per Long Rest without a slot (no material component needed), or with spell slots of the right level.';
const ONCE = 'Once per Long Rest with this trait.';

const darkvision = (range: number): FeatureDef => ({
  id: range > 60 ? 'superior-darkvision' : 'darkvision',
  name: range > 60 ? 'Superior Darkvision' : 'Darkvision',
  level: 1,
  text: `Darkvision with a range of ${range} feet.`,
  grants: { darkvision: range },
});

/** 2014 Fey Ancestry: charm advantage and no magical sleep. */
const feyAncestry2014: FeatureDef = {
  id: 'fey-ancestry',
  name: 'Fey Ancestry',
  level: 1,
  text: "You have Advantage on saving throws against being Charmed, and magic can't put you to sleep.",
};
/** Monsters of the Multiverse Fey Ancestry. */
const feyAncestry: FeatureDef = { id: 'fey-ancestry', name: 'Fey Ancestry', level: 1, text: 'You have Advantage on saving throws to avoid or end the Charmed condition.' };
const trance2014: FeatureDef = {
  id: 'trance',
  name: 'Trance',
  level: 1,
  text: "You don't sleep; 4 hours of semiconscious meditation gives you the benefit of 8 hours of sleep.",
};
const trance: FeatureDef = {
  id: 'trance',
  name: 'Trance',
  level: 1,
  text: "You don't need sleep and magic can't put you to sleep. You can finish a Long Rest in 4 hours of conscious, trancelike meditation.",
};
const keenSenses: FeatureDef = { id: 'keen-senses', name: 'Keen Senses', level: 1, text: 'You have proficiency in Perception.', grants: { skills: ['perception'] } };
const sunlightSensitivity: FeatureDef = {
  id: 'sunlight-sensitivity',
  name: 'Sunlight Sensitivity',
  level: 1,
  text: 'In direct sunlight you have Disadvantage on attack rolls and on sight-based Perception checks (when you, your target or what you try to see is in the sunlight).',
};
const powerfulBuild: FeatureDef = {
  id: 'powerful-build',
  name: 'Powerful Build',
  level: 1,
  text: 'You count as one size larger for your carrying capacity and the weight you can push, drag or lift.',
};
const flight = (text = "Fly Speed equal to your walking Speed; you can't use it while wearing Medium or Heavy armor."): FeatureDef => ({
  id: 'flight',
  name: 'Flight',
  level: 1,
  text,
  grants: { senses: ['Fly Speed = Speed (no Medium/Heavy armor)'] },
});
const naturalWeapon = (id: string, name: string, what: string, dmg: string): FeatureDef => ({
  id,
  name,
  level: 1,
  text: `Your ${what} are natural weapons for Unarmed Strikes, dealing ${dmg} + STR modifier on a hit instead of the normal Bludgeoning damage.`,
  grants: { unarmed: { die: dmg.split(' ')[0] } },
});

/** One trait spell gained at a later character level (2014 races: 3rd and 5th). */
function laterSpell(prefix: string, title: string, level: number, spellId: string, spellName: string, note: string, ability?: Ability): FeatureDef {
  return {
    id: `${prefix}-${level}`,
    name: `${title}: ${spellName}`,
    level,
    text: `From character level ${level} you can cast ${spellName}. ${note}`,
    grants: { spells: [ability ? { id: spellId, ability } : { id: spellId }] },
  };
}

const weaponTraining = (id: string, name: string, weapons: string[]): FeatureDef => ({
  id,
  name,
  level: 1,
  text: `You have proficiency with the ${weapons.slice(0, -1).join(', ').toLowerCase()} and ${weapons[weapons.length - 1].toLowerCase()}.`,
  grants: { otherWeapons: weapons },
});
const ELF_WEAPONS = ['Longsword', 'Shortsword', 'Shortbow', 'Longbow'];
const elfWeaponTraining = weaponTraining('elf-weapon-training', 'Elf Weapon Training', ELF_WEAPONS);
const fleetOfFoot: FeatureDef = { id: 'fleet-of-foot', name: 'Fleet of Foot', level: 1, text: 'Your base walking Speed becomes 35 feet.', grants: { speed: 5 } };
const maskOfTheWild: FeatureDef = {
  id: 'mask-of-the-wild',
  name: 'Mask of the Wild',
  level: 1,
  text: 'You can try to Hide when only lightly obscured by foliage, heavy rain, falling snow, mist or other natural phenomena.',
};

// ── Eberron dragonmarks (Eberron: Rising from the Last War) ──────────────────
/**
 * A dragonmark subrace: a d4 intuition bonus, the mark's trait spells, and the mark's spells added
 * to your Spellcasting class's list.
 */
function dragonmark(opts: {
  id: string;
  name: string;
  intuition: [string, string];
  magic: FeatureDef[];
  list: string[];
  extra?: FeatureDef[];
  grants?: OptionDef['grants'];
  choices?: ChoiceDef[];
}): OptionDef {
  return {
    id: opts.id,
    name: `${opts.name} (Eberron)`,
    text: `Dragonmarked subrace. Adds the mark's spells (${opts.list.length} spells) to your Spellcasting or Pact Magic class list.`,
    grants: opts.grants,
    choices: opts.choices,
    features: [
      { id: `${opts.id}-intuition`, name: opts.intuition[0], level: 1, text: `When you make ${opts.intuition[1]}, roll a d4 and add it to the total.` },
      ...opts.magic,
      ...(opts.extra ?? []),
      {
        id: `${opts.id}-spells`,
        name: 'Spells of the Mark',
        level: 1,
        text: 'If you have the Spellcasting or Pact Magic feature, these spells join your class spell list.',
        grants: { listSpells: opts.list },
      },
    ],
  };
}

const findingMark = (withDarkvision: boolean): OptionDef =>
  dragonmark({
    id: 'mark-of-finding',
    name: 'Mark of Finding',
    intuition: ["Hunter's Intuition", 'a Perception or Survival check'],
    magic: [
      ...(withDarkvision ? [darkvision(60)] : []),
      {
        id: 'finders-magic',
        name: "Finder's Magic",
        level: 1,
        text: `You can cast Hunter's Mark with this trait (Wisdom). ${ONCE}`,
        grants: { spells: [{ id: 'hunters-mark', ability: 'wis' }] },
      },
      laterSpell('finders-magic', "Finder's Magic", 3, 'locate-object', 'Locate Object', ONCE, 'wis'),
    ],
    list: ['faerie-fire', 'longstrider', 'locate-animals-or-plants', 'locate-object', 'clairvoyance', 'speak-with-plants', 'divination', 'locate-creature', 'commune-with-nature'],
  });

// ── Dragonborn ─────────────────────────────────────────────────────────────
const DRAGONS_2014: [string, string, DamageType, string, 'DEX' | 'CON'][] = [
  ['black', 'Black', 'acid', '5 by 30 ft line', 'DEX'],
  ['blue', 'Blue', 'lightning', '5 by 30 ft line', 'DEX'],
  ['brass', 'Brass', 'fire', '5 by 30 ft line', 'DEX'],
  ['bronze', 'Bronze', 'lightning', '5 by 30 ft line', 'DEX'],
  ['copper', 'Copper', 'acid', '5 by 30 ft line', 'DEX'],
  ['gold', 'Gold', 'fire', '15 ft cone', 'DEX'],
  ['green', 'Green', 'poison', '15 ft cone', 'CON'],
  ['red', 'Red', 'fire', '15 ft cone', 'DEX'],
  ['silver', 'Silver', 'cold', '15 ft cone', 'CON'],
  ['white', 'White', 'cold', '15 ft cone', 'CON'],
];
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
const ancestryChoice = (withResistance: boolean): ChoiceDef => ({
  id: 'dragon',
  kind: 'option',
  count: 1,
  label: 'Draconic Ancestry',
  options: DRAGONS_2014.map(([id, name, type, area, save]) => ({
    id,
    name: `${name} (${cap(type)})`,
    text: `Breath Weapon: ${cap(type)} damage in a ${area}, ${save} save.${withResistance ? ` Resistance to ${cap(type)} damage.` : ''}`,
    grants: withResistance ? { resistances: [type] } : undefined,
  })),
});

/** Fizban's dragonborn: breath weapon shared text. */
const fizbanBreath = (area: string): FeatureDef => ({
  id: 'breath-weapon',
  name: 'Breath Weapon',
  level: 1,
  activation: 'action',
  uses: { count: 'pb', recharge: 'long' },
  roll: { dice: '{at:1=1d10,5=2d10,11=3d10,17=4d10}', kind: 'damage', label: 'Ancestry type (DEX save, half on success)' },
  text: `When you take the Attack action, you can replace one attack with a ${area} of your ancestry's damage type. Each creature there makes a DEX save (DC 8 + CON modifier + Proficiency Bonus), taking 1d10 damage on a failure or half on a success. 2d10 at level 5, 3d10 at 11, 4d10 at 17.`,
});
const fizbanAncestry = (kind: string, dragons: [string, DamageType][]): FeatureDef => ({
  id: `${kind.toLowerCase()}-ancestry`,
  name: `${kind} Ancestry`,
  level: 1,
  text: `Choose your ${kind.toLowerCase()} dragon ancestor. It sets the damage type of your Breath Weapon and your Draconic Resistance.`,
  choices: [
    {
      id: 'dragon',
      kind: 'option',
      count: 1,
      label: `${kind} Ancestry`,
      options: dragons.map(([name, type]) => ({
        id: name.toLowerCase(),
        name: `${name} (${cap(type)})`,
        text: `${cap(type)} breath, and Resistance to ${cap(type)} damage.`,
        grants: { resistances: [type] },
      })),
    },
  ],
});
const draconicResistance: FeatureDef = { id: 'draconic-resistance', name: 'Draconic Resistance', level: 1, text: 'You have Resistance to the damage type of your ancestry.' };

// ── Dwarf ──────────────────────────────────────────────────────────────────
/** Player's Handbook dwarf traits shared by every subrace except the Kaladesh dwarf. */
const DWARF_CORE: FeatureDef[] = [
  weaponTraining('dwarven-combat-training', 'Dwarven Combat Training', ['Battleaxe', 'Handaxe', 'Light Hammer', 'Warhammer']),
  {
    id: 'tool-proficiency',
    name: 'Tool Proficiency',
    level: 1,
    text: "You gain proficiency with smith's tools, brewer's supplies or mason's tools.",
    choices: [{ id: 'tool', kind: 'tool', count: 1, from: ["Smith's Tools", "Brewer's Supplies", "Mason's Tools"] }],
  },
  {
    id: 'stonecunning',
    name: 'Stonecunning',
    level: 1,
    text: 'On a History check about the origin of stonework, you count as proficient and add double your Proficiency Bonus.',
  },
];

// ── Tiefling legacies ──────────────────────────────────────────────────────
function legacy(id: string, devil: string, trait: string, cantrip: [string, string], s3: [string, string, string], s5?: [string, string, string]): OptionDef {
  const note = (lvl: string) => `Once per Long Rest with this trait${lvl ? `, as a ${lvl}-level spell` : ''}; Charisma is the casting ability.`;
  return {
    id,
    name: devil,
    text: `${trait}: ${cantrip[1]}, then ${s3[1]} at level 3${s5 ? ` and ${s5[1]} at level 5` : ''}.`,
    features: [
      { id: `${id}-cantrip`, name: `${trait}: ${cantrip[1]}`, level: 1, text: `You know ${cantrip[1]} (Charisma).`, grants: { spells: [{ id: cantrip[0], ability: 'cha' }] } },
      laterSpell(id, trait, 3, s3[0], s3[1], note(s3[2]), 'cha'),
      ...(s5 ? [laterSpell(id, trait, 5, s5[0], s5[1], note(s5[2]), 'cha')] : []),
    ],
  };
}

// ── Aasimar revelations ────────────────────────────────────────────────────
const revelationText = {
  wings: 'Spectral wings give you a Fly Speed equal to your walking Speed.',
  radiance: 'You shed Bright Light in a 10-foot radius and Dim Light 10 feet beyond; at the end of each of your turns, every creature within 10 feet takes Radiant damage equal to your Proficiency Bonus.',
  shroud:
    'On transforming, other creatures (not allies) within 10 feet that can see you make a CHA save (DC 8 + PB + CHA modifier) or are Frightened of you until the end of your next turn. Your extra damage is Necrotic.',
};

// ── Genasi ─────────────────────────────────────────────────────────────────
function genasiMagic(id: string, name: string, cantrip: [string, string], s3: [string, string], s5: [string, string]): FeatureDef[] {
  return [
    {
      id,
      name,
      level: 1,
      text: `You know ${cantrip[1]}; from level 3 you can cast ${s3[1]} and from level 5 ${s5[1]} with this trait. INT, WIS or CHA is the ability for these spells.`,
      grants: { spells: [{ id: cantrip[0] }] },
      choices: [SPELL_ABILITY],
    },
    laterSpell(id, name, 3, s3[0], s3[1], MPMM_CAST),
    laterSpell(id, name, 5, s5[0], s5[1], MPMM_CAST),
  ];
}

export const SPECIES_2014_1: SpeciesDef[] = [
  // ── Player's Handbook ────────────────────────────────────────────────────
  {
    id: 'dragonborn-2014',
    name: 'Dragonborn (2014)',
    source: 'phb2014',
    tags: ['damage'],
    summary: `Proud dragon-blooded folk with a breath weapon (2d6, recharges on a Short Rest) and resistance from their ancestor; Wildemount draconblood and ravenite options. ${NO_ASI}`,
    creatureType: 'Humanoid',
    sizes: ['medium'],
    speed: 30,
    features: [
      {
        id: 'lineage',
        name: 'Dragonborn Lineage',
        level: 1,
        text: 'Choose standard (Player\'s Handbook) dragonborn or a Wildemount variant, then your Draconic Ancestry.',
        choices: [
          {
            id: 'lineage',
            kind: 'option',
            count: 1,
            label: 'Lineage',
            options: [
              {
                id: 'standard',
                name: 'Standard Dragonborn',
                text: 'Draconic Ancestry with its Damage Resistance.',
                choices: [ancestryChoice(true)],
                features: [{ id: 'damage-resistance', name: 'Damage Resistance', level: 1, text: 'You have Resistance to the damage type of your Draconic Ancestry.' }],
              },
              {
                id: 'draconblood',
                name: 'Draconblood (Wildemount)',
                text: 'Long-tailed, persuasive dragonborn: Darkvision and Forceful Presence instead of Damage Resistance.',
                choices: [ancestryChoice(false)],
                features: [
                  darkvision(60),
                  {
                    id: 'forceful-presence',
                    name: 'Forceful Presence',
                    level: 1,
                    uses: { count: 1, recharge: 'long' },
                    text: 'Once per Long Rest, make an Intimidation or Persuasion check with Advantage.',
                  },
                ],
              },
              {
                id: 'ravenite',
                name: 'Ravenite (Wildemount)',
                text: 'Tailless, hardy dragonborn: Darkvision and Vengeful Assault instead of Damage Resistance.',
                choices: [ancestryChoice(false)],
                features: [
                  darkvision(60),
                  {
                    id: 'vengeful-assault',
                    name: 'Vengeful Assault',
                    level: 1,
                    activation: 'reaction',
                    uses: { count: 1, recharge: 'short' },
                    text: "When a creature within reach of the weapon you're holding damages you, use your Reaction to make one weapon attack against it. Once per Short or Long Rest.",
                  },
                ],
              },
            ],
          },
        ],
      },
      {
        id: 'breath-weapon',
        name: 'Breath Weapon',
        level: 1,
        activation: 'action',
        uses: { count: 1, recharge: 'short' },
        roll: { dice: '{at:1=2d6,6=3d6,11=4d6,16=5d6}', kind: 'damage', label: 'Ancestry type (save for half)' },
        text: 'Action: exhale energy in the area of your ancestry. Each creature there saves (DEX or CON by ancestry, DC 8 + CON modifier + Proficiency Bonus), taking 2d6 damage on a failure or half on a success. 3d6 at level 6, 4d6 at 11, 5d6 at 16. Once per Short or Long Rest.',
      },
    ],
  },
  {
    id: 'dwarf-2014',
    name: 'Dwarf (2014)',
    source: 'phb2014',
    summary: `Stout folk of stone with poison resistance and darkvision; hill, mountain, duergar, Mark of Warding and Kaladesh subraces. ${NO_ASI}`,
    creatureType: 'Humanoid',
    sizes: ['medium'],
    speed: 25,
    features: [
      { id: 'heavy-armor-speed', name: 'Dwarven Speed', level: 1, text: "Your Speed is 25 feet and isn't reduced by wearing Heavy armor." },
      darkvision(60),
      {
        id: 'dwarven-resilience',
        name: 'Dwarven Resilience',
        level: 1,
        text: 'You have Advantage on saving throws against poison and Resistance to Poison damage.',
        grants: { resistances: ['poison'] },
      },
      {
        id: 'subrace',
        name: 'Subrace',
        level: 1,
        text: 'Choose your dwarf subrace.',
        choices: [
          {
            id: 'subrace',
            kind: 'option',
            count: 1,
            label: 'Subrace',
            options: [
              {
                id: 'hill',
                name: 'Hill Dwarf',
                text: 'Keen-sensed and tough: +1 HP per level.',
                features: [...DWARF_CORE, { id: 'dwarven-toughness', name: 'Dwarven Toughness', level: 1, text: 'Your Hit Point maximum rises by 1, and by 1 more each time you gain a level.', grants: { hpPerLevel: 1 } }],
              },
              {
                id: 'mountain',
                name: 'Mountain Dwarf',
                text: 'Strong and hardy: Light and Medium armor training.',
                features: [...DWARF_CORE, { id: 'dwarven-armor-training', name: 'Dwarven Armor Training', level: 1, text: 'You have proficiency with Light and Medium armor.', grants: { armor: ['light', 'medium'] } }],
              },
              {
                id: 'duergar',
                name: 'Duergar (Sword Coast)',
                text: 'Gray dwarves of the Underdark: Superior Darkvision, mental resilience and innate magic, but Sunlight Sensitivity.',
                features: [
                  ...DWARF_CORE,
                  darkvision(120),
                  { id: 'duergar-resilience', name: 'Duergar Resilience', level: 1, text: 'You have Advantage on saving throws against illusions and against being Charmed or Paralyzed.' },
                  laterSpell('duergar-magic', 'Duergar Magic', 3, 'enlarge-reduce', 'Enlarge/Reduce', "On yourself only, enlarge option only, no material component, not while in direct sunlight. Once per Long Rest; Intelligence.", 'int'),
                  laterSpell('duergar-magic', 'Duergar Magic', 5, 'invisibility', 'Invisibility', "On yourself only, no material component, not while in direct sunlight. Once per Long Rest; Intelligence.", 'int'),
                  sunlightSensitivity,
                ],
              },
              dragonmark({
                id: 'mark-of-warding',
                name: 'Mark of Warding',
                intuition: ["Warder's Intuition", "an Investigation check or an ability check with Thieves' Tools"],
                magic: [
                  ...DWARF_CORE,
                  {
                    id: 'wards-and-seals',
                    name: 'Wards and Seals',
                    level: 1,
                    text: `You can cast Alarm and Mage Armor with this trait, without material components (Intelligence). ${ONCE}`,
                    grants: { spells: [{ id: 'alarm', ability: 'int' }, { id: 'mage-armor', ability: 'int' }] },
                  },
                  laterSpell('wards-and-seals', 'Wards and Seals', 3, 'arcane-lock', 'Arcane Lock', `No material component. ${ONCE}`, 'int'),
                ],
                list: ['alarm', 'armor-of-agathys', 'arcane-lock', 'knock', 'glyph-of-warding', 'magic-circle', 'secret-chest', 'faithful-hound', 'antilife-shell'],
              }),
              {
                id: 'kaladesh',
                name: 'Kaladesh Dwarf (Plane Shift, unofficial)',
                text: 'Diligent artisans of Kaladesh: +1 HP per level and expertise with two artisan tools, instead of the combat training, tool and Stonecunning traits.',
                features: [
                  { id: 'dwarven-toughness', name: 'Dwarven Toughness', level: 1, text: 'Your Hit Point maximum rises by 1, and by 1 more each time you gain a level.', grants: { hpPerLevel: 1 } },
                  {
                    id: 'artisans-expertise',
                    name: "Artisan's Expertise",
                    level: 1,
                    text: 'You gain proficiency with two kinds of artisan’s tools and double your Proficiency Bonus on checks with them. On a History check about the origin of any built structure or machinery, you count as proficient and add double your Proficiency Bonus.',
                    choices: [{ id: 'tools', kind: 'tool', count: 2, from: ARTISANS_TOOLS }],
                  },
                ],
              },
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'elf-2014',
    name: 'Elf (2014)',
    source: 'phb2014',
    summary: `Graceful fey-touched folk with darkvision, trance and Perception; high, wood, drow, eladrin, sea, shadar-kai, pallid, Mark of Shadow and Plane Shift subraces. ${NO_ASI}`,
    creatureType: 'Humanoid',
    sizes: ['medium'],
    speed: 30,
    features: [
      darkvision(60),
      feyAncestry2014,
      trance2014,
      keenSenses,
      {
        id: 'subrace',
        name: 'Subrace',
        level: 1,
        text: 'Choose your elf subrace.',
        choices: [
          {
            id: 'subrace',
            kind: 'option',
            count: 1,
            label: 'Subrace',
            options: [
              {
                id: 'high',
                name: 'High Elf',
                text: 'Keen-minded and touched by magic: a wizard cantrip and elf weapons. (The extra language is left to your background.)',
                features: [
                  elfWeaponTraining,
                  {
                    id: 'cantrip',
                    name: 'Cantrip',
                    level: 1,
                    text: 'You know one Wizard cantrip of your choice; Intelligence is its casting ability.',
                    choices: [{ id: 'cantrip', kind: 'cantrip', count: 1, spellList: 'wizard' }],
                  },
                ],
              },
              {
                id: 'wood',
                name: 'Wood Elf',
                text: 'Swift and stealthy forest elves: 35 ft Speed, Mask of the Wild and elf weapons.',
                features: [elfWeaponTraining, fleetOfFoot, maskOfTheWild],
              },
              {
                id: 'drow',
                name: 'Drow (Dark Elf)',
                text: 'Underdark elves: Superior Darkvision, innate magic and drow weapons, but Sunlight Sensitivity.',
                features: [
                  darkvision(120),
                  sunlightSensitivity,
                  { id: 'drow-magic', name: 'Drow Magic', level: 1, text: 'You know Dancing Lights (Charisma).', grants: { spells: [{ id: 'dancing-lights', ability: 'cha' }] } },
                  laterSpell('drow-magic', 'Drow Magic', 3, 'faerie-fire', 'Faerie Fire', `${ONCE} Charisma.`, 'cha'),
                  laterSpell('drow-magic', 'Drow Magic', 5, 'darkness', 'Darkness', `${ONCE} Charisma.`, 'cha'),
                  weaponTraining('drow-weapon-training', 'Drow Weapon Training', ['Rapier', 'Shortsword', 'Hand Crossbow']),
                ],
              },
              {
                id: 'eladrin',
                name: 'Eladrin (Tome of Foes)',
                text: 'Feywild elves tied to a season: Fey Step teleport with a seasonal effect from level 3.',
                features: [
                  {
                    id: 'fey-step',
                    name: 'Fey Step',
                    level: 1,
                    activation: 'bonus',
                    uses: { count: 1, recharge: 'short' },
                    text: 'Bonus Action: teleport up to 30 feet to an unoccupied space you can see. Once per Short or Long Rest. From level 3 it adds your season\'s effect (save DC 8 + PB + CHA modifier): Autumn, up to two creatures within 10 ft make a WIS save or are Charmed for 1 minute or until you or allies damage them; Winter, one creature within 5 ft before you vanish makes a WIS save or is Frightened until the end of your next turn; Spring, a willing creature within 5 ft teleports instead of you; Summer, creatures of your choice within 5 ft after you arrive take Fire damage equal to your CHA modifier (min 1). You can change season after a Long Rest.',
                  },
                ],
              },
              {
                id: 'sea',
                name: 'Sea Elf (Tome of Foes)',
                text: 'Ocean elves: Swim Speed 30, water breathing and sea weapons.',
                features: [
                  weaponTraining('sea-elf-training', 'Sea Elf Training', ['Spear', 'Trident', 'Light Crossbow', 'Net']),
                  { id: 'child-of-the-sea', name: 'Child of the Sea', level: 1, text: 'You have a Swim Speed of 30 feet and can breathe air and water.', grants: { senses: ['Swim Speed 30 ft', 'Breathes water'] } },
                  { id: 'friend-of-the-sea', name: 'Friend of the Sea', level: 1, text: 'With sounds and gestures you can get simple ideas across to any Beast with an innate Swim Speed.' },
                ],
              },
              {
                id: 'shadar-kai',
                name: 'Shadar-kai (Tome of Foes)',
                text: 'Shadowfell elves of the Raven Queen: Necrotic resistance and a short teleport.',
                features: [
                  { id: 'necrotic-resistance', name: 'Necrotic Resistance', level: 1, text: 'You have Resistance to Necrotic damage.', grants: { resistances: ['necrotic'] } },
                  {
                    id: 'blessing-of-the-raven-queen',
                    name: 'Blessing of the Raven Queen',
                    level: 1,
                    activation: 'bonus',
                    uses: { count: 1, recharge: 'long' },
                    text: 'Bonus Action: teleport up to 30 feet to an unoccupied space you can see. Once per Long Rest. From level 3 you also have Resistance to all damage until the start of your next turn after teleporting.',
                  },
                ],
              },
              {
                id: 'pallid',
                name: 'Pallid Elf (Wildemount)',
                text: 'Moon-pale, curious elves: Advantage on Investigation and Insight, and moon magic.',
                features: [
                  { id: 'incisive-sense', name: 'Incisive Sense', level: 1, text: 'You have Advantage on Investigation and Insight checks.' },
                  { id: 'blessing-of-the-moonweaver', name: 'Blessing of the Moonweaver', level: 1, text: 'You know Light (Wisdom). These trait spells need no material components.', grants: { spells: [{ id: 'light', ability: 'wis' }] } },
                  laterSpell('moonweaver', 'Blessing of the Moonweaver', 3, 'sleep', 'Sleep', `${ONCE} Wisdom.`, 'wis'),
                  laterSpell('moonweaver', 'Blessing of the Moonweaver', 5, 'invisibility', 'Invisibility', `On yourself only. ${ONCE} Wisdom.`, 'wis'),
                ],
              },
              dragonmark({
                id: 'mark-of-shadow',
                name: 'Mark of Shadow',
                intuition: ['Cunning Intuition', 'a Stealth or Performance check'],
                magic: [
                  { id: 'shape-shadows', name: 'Shape Shadows', level: 1, text: 'You know Minor Illusion (Charisma).', grants: { spells: [{ id: 'minor-illusion', ability: 'cha' }] } },
                  laterSpell('shape-shadows', 'Shape Shadows', 3, 'invisibility', 'Invisibility', `${ONCE} Charisma.`, 'cha'),
                ],
                list: ['disguise-self', 'silent-image', 'darkness', 'pass-without-trace', 'clairvoyance', 'major-image', 'greater-invisibility', 'hallucinatory-terrain', 'mislead'],
              }),
              {
                id: 'bishtahar',
                name: 'Bishtahar / Tirahar Elf (Plane Shift: Kaladesh, unofficial)',
                text: 'Countryside and wilderness elves of Kaladesh, built like wood elves.',
                features: [elfWeaponTraining, fleetOfFoot, maskOfTheWild],
              },
              {
                id: 'vahadar',
                name: 'Vahadar Elf (Plane Shift: Kaladesh, unofficial)',
                text: 'City elves of Kaladesh: a druid cantrip and elf weapons.',
                features: [
                  elfWeaponTraining,
                  {
                    id: 'cantrip',
                    name: 'Cantrip',
                    level: 1,
                    text: 'You know one Druid cantrip of your choice; Wisdom is its casting ability.',
                    choices: [{ id: 'cantrip', kind: 'cantrip', count: 1, spellList: 'druid' }],
                  },
                ],
              },
              {
                id: 'tajuru',
                name: 'Tajuru Elf (Plane Shift: Zendikar, unofficial)',
                text: 'Open-minded elves of Zendikar: two skills or tools.',
                features: [
                  { id: 'skill-versatility', name: 'Skill Versatility', level: 1, text: 'You gain proficiency in any mix of two skills or tools.', choices: [{ id: 'skill-or-tool', kind: 'skillOrTool', count: 2 }] },
                ],
              },
              {
                id: 'joraga',
                name: 'Joraga Elf (Plane Shift: Zendikar, unofficial)',
                text: 'Nomadic, aggressive elves of Zendikar, built like wood elves.',
                features: [elfWeaponTraining, fleetOfFoot, maskOfTheWild],
              },
              {
                id: 'mul-daya',
                name: 'Mul Daya Elf (Plane Shift: Zendikar, unofficial)',
                text: 'Ancestor-speaking elves of Zendikar: Superior Darkvision and death magic, but Sunlight Sensitivity.',
                features: [
                  darkvision(120),
                  sunlightSensitivity,
                  elfWeaponTraining,
                  { id: 'mul-daya-magic', name: 'Mul Daya Magic', level: 1, text: 'You know Chill Touch (Wisdom).', grants: { spells: [{ id: 'chill-touch', ability: 'wis' }] } },
                  laterSpell('mul-daya-magic', 'Mul Daya Magic', 3, 'hex', 'Hex', `${ONCE} Wisdom.`, 'wis'),
                  laterSpell('mul-daya-magic', 'Mul Daya Magic', 5, 'darkness', 'Darkness', `${ONCE} Wisdom.`, 'wis'),
                ],
              },
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'gnome-2014',
    name: 'Gnome (2014)',
    source: 'phb2014',
    summary: `Small, lively inventors with darkvision and Advantage on mental saves against magic; forest, rock, deep and Mark of Scribing subraces. ${NO_ASI}`,
    creatureType: 'Humanoid',
    sizes: ['small'],
    speed: 25,
    features: [
      darkvision(60),
      { id: 'gnome-cunning', name: 'Gnome Cunning', level: 1, text: 'You have Advantage on Intelligence, Wisdom and Charisma saving throws against magic.' },
      {
        id: 'subrace',
        name: 'Subrace',
        level: 1,
        text: 'Choose your gnome subrace.',
        choices: [
          {
            id: 'subrace',
            kind: 'option',
            count: 1,
            label: 'Subrace',
            options: [
              {
                id: 'forest',
                name: 'Forest Gnome',
                text: 'Woodland illusionists who talk with small animals.',
                features: [
                  { id: 'natural-illusionist', name: 'Natural Illusionist', level: 1, text: 'You know Minor Illusion (Intelligence).', grants: { spells: [{ id: 'minor-illusion', ability: 'int' }] } },
                  { id: 'speak-with-small-beasts', name: 'Speak with Small Beasts', level: 1, text: 'With sounds and gestures you can share simple ideas with Small or smaller Beasts.' },
                ],
              },
              {
                id: 'rock',
                name: 'Rock Gnome',
                text: "Hardy tinkers: lore about devices and tinker's tools to build clockwork trinkets.",
                features: [
                  { id: 'artificers-lore', name: "Artificer's Lore", level: 1, text: 'On a History check about magic items, alchemical objects or technology, add twice your Proficiency Bonus.' },
                  {
                    id: 'tinker',
                    name: 'Tinker',
                    level: 1,
                    text: "You have proficiency with tinker's tools. With 1 hour and 10 gp of materials you build a Tiny clockwork device (AC 5, 1 HP) that works for 24 hours (1 hour of repair extends it) or until you dismantle it as an action, recovering the materials; up to three at once. Choose: a clockwork toy that wanders 5 ft a turn making noises, a fire starter that lights a small flame as an action, or a music box that plays one song.",
                    grants: { tools: ["Tinker's Tools"] },
                  },
                ],
              },
              {
                id: 'deep',
                name: 'Deep Gnome / Svirfneblin (Elemental Evil)',
                text: 'Underdark gnomes: Superior Darkvision and stone camouflage.',
                features: [
                  darkvision(120),
                  { id: 'stone-camouflage', name: 'Stone Camouflage', level: 1, text: 'You have Advantage on Stealth checks to hide in rocky terrain.' },
                ],
              },
              dragonmark({
                id: 'mark-of-scribing',
                name: 'Mark of Scribing',
                intuition: ['Gifted Scribe', "a History check or an ability check with Calligrapher's Supplies"],
                magic: [
                  {
                    id: 'scribes-insight',
                    name: "Scribe's Insight",
                    level: 1,
                    text: `You know Message and can cast Comprehend Languages with this trait (Intelligence). ${ONCE}`,
                    grants: { spells: [{ id: 'message', ability: 'int' }, { id: 'comprehend-languages', ability: 'int' }] },
                  },
                  laterSpell('scribes-insight', "Scribe's Insight", 3, 'magic-mouth', 'Magic Mouth', `${ONCE} Intelligence.`, 'int'),
                ],
                list: ['comprehend-languages', 'illusory-script', 'animal-messenger', 'silence', 'sending', 'tongues', 'arcane-eye', 'divination', 'dream'],
              }),
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'half-elf',
    name: 'Half-Elf',
    source: 'phb2014',
    summary: `Children of two peoples with darkvision, charm resistance and either two skills or an elven heritage trait (Sword Coast variants) or a dragonmark. ${NO_ASI}`,
    creatureType: 'Humanoid',
    sizes: ['medium'],
    speed: 30,
    features: [
      darkvision(60),
      feyAncestry2014,
      {
        id: 'half-elf-versatility',
        name: 'Half-Elf Versatility',
        level: 1,
        text: 'Standard half-elves gain two skills. The Sword Coast variants trade that for an elven heritage trait; dragonmarked half-elves trade it for their mark.',
        choices: [
          {
            id: 'versatility',
            kind: 'option',
            count: 1,
            label: 'Versatility',
            options: [
              {
                id: 'skill-versatility',
                name: 'Skill Versatility',
                text: 'You gain proficiency in two skills of your choice.',
                choices: [{ id: 'skills', kind: 'skill', count: 2 }],
              },
              { id: 'elf-weapon-training', name: 'Elf Weapon Training (High/Wood Elf heritage)', text: 'Longsword, shortsword, shortbow and longbow proficiency.', grants: { otherWeapons: ELF_WEAPONS } },
              {
                id: 'cantrip',
                name: 'Cantrip (High Elf heritage)',
                text: 'You know one Wizard cantrip; Intelligence is its casting ability.',
                choices: [{ id: 'cantrip', kind: 'cantrip', count: 1, spellList: 'wizard' }],
              },
              { id: 'fleet-of-foot', name: 'Fleet of Foot (Wood Elf heritage)', text: 'Your base walking Speed becomes 35 feet.', grants: { speed: 5 } },
              { id: 'mask-of-the-wild', name: 'Mask of the Wild (Wood Elf heritage)', text: maskOfTheWild.text },
              {
                id: 'drow-magic',
                name: 'Drow Magic (Dark Elf heritage)',
                text: 'You know Dancing Lights; Faerie Fire at level 3 and Darkness at level 5, each once per Long Rest. Charisma.',
                grants: { spells: [{ id: 'dancing-lights', ability: 'cha' }] },
                features: [
                  laterSpell('drow-magic', 'Drow Magic', 3, 'faerie-fire', 'Faerie Fire', `${ONCE} Charisma.`, 'cha'),
                  laterSpell('drow-magic', 'Drow Magic', 5, 'darkness', 'Darkness', `${ONCE} Charisma.`, 'cha'),
                ],
              },
              { id: 'swim-speed', name: 'Swim Speed (Aquatic Elf heritage)', text: 'You have a Swim Speed of 30 feet.', grants: { senses: ['Swim Speed 30 ft'] } },
              dragonmark({
                id: 'mark-of-detection',
                name: 'Mark of Detection',
                intuition: ['Deductive Intuition', 'an Investigation or Insight check'],
                magic: [
                  {
                    id: 'magical-detection',
                    name: 'Magical Detection',
                    level: 1,
                    text: `You can cast Detect Magic and Detect Poison and Disease with this trait, without material components (Intelligence). ${ONCE}`,
                    grants: { spells: [{ id: 'detect-magic', ability: 'int' }, { id: 'detect-poison-and-disease', ability: 'int' }] },
                  },
                  laterSpell('magical-detection', 'Magical Detection', 3, 'see-invisibility', 'See Invisibility', `No material component. ${ONCE}`, 'int'),
                ],
                list: ['detect-magic', 'detect-poison-and-disease', 'detect-thoughts', 'find-traps', 'clairvoyance', 'nondetection', 'arcane-eye', 'divination', 'legend-lore'],
              }),
              dragonmark({
                id: 'mark-of-storm',
                name: 'Mark of Storm',
                intuition: ["Windwright's Intuition", "an Acrobatics check or an ability check with Navigator's Tools"],
                magic: [
                  { id: 'storms-boon', name: "Storm's Boon", level: 1, text: 'You have Resistance to Lightning damage.', grants: { resistances: ['lightning'] } },
                  { id: 'headwinds', name: 'Headwinds', level: 1, text: 'You know the Gust cantrip (Charisma).', grants: { spells: [{ id: 'gust', ability: 'cha' }] } },
                  laterSpell('headwinds', 'Headwinds', 3, 'gust-of-wind', 'Gust of Wind', `${ONCE} Charisma.`, 'cha'),
                ],
                list: ['feather-fall', 'fog-cloud', 'gust-of-wind', 'levitate', 'sleet-storm', 'wind-wall', 'conjure-minor-elementals', 'control-water', 'conjure-elemental'],
              }),
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'half-orc',
    name: 'Half-Orc',
    source: 'phb2014',
    summary: `Fierce, enduring folk who refuse to fall and hit hard on critical hits; or the Mark of Finding. ${NO_ASI}`,
    creatureType: 'Humanoid',
    sizes: ['medium'],
    speed: 30,
    features: [
      darkvision(60),
      {
        id: 'heritage',
        name: 'Heritage',
        level: 1,
        text: 'Standard half-orc traits, or the Mark of Finding, which replaces them.',
        choices: [
          {
            id: 'heritage',
            kind: 'option',
            count: 1,
            label: 'Heritage',
            options: [
              {
                id: 'standard',
                name: 'Standard Half-Orc',
                text: 'Menacing, Relentless Endurance and Savage Attacks.',
                features: [
                  { id: 'menacing', name: 'Menacing', level: 1, text: 'You have proficiency in Intimidation.', grants: { skills: ['intimidation'] } },
                  {
                    id: 'relentless-endurance',
                    name: 'Relentless Endurance',
                    level: 1,
                    uses: { count: 1, recharge: 'long' },
                    text: "When you drop to 0 Hit Points but aren't killed outright, you can drop to 1 Hit Point instead. Once per Long Rest.",
                  },
                  { id: 'savage-attacks', name: 'Savage Attacks', level: 1, text: "When you score a Critical Hit with a melee weapon attack, roll one of the weapon's damage dice one more time and add it to the extra damage." },
                ],
              },
              findingMark(false),
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'halfling-2014',
    name: 'Halfling (2014)',
    source: 'phb2014',
    summary: `Small, lucky and brave folk; lightfoot, stout, ghostwise, lotusden, Mark of Hospitality and Mark of Healing subraces. ${NO_ASI}`,
    creatureType: 'Humanoid',
    sizes: ['small'],
    speed: 25,
    features: [
      { id: 'lucky', name: 'Lucky', level: 1, text: 'When you roll a 1 on the d20 of an attack roll, ability check or saving throw, reroll it and use the new roll.' },
      { id: 'brave', name: 'Brave', level: 1, text: 'You have Advantage on saving throws against being Frightened.' },
      { id: 'halfling-nimbleness', name: 'Halfling Nimbleness', level: 1, text: 'You can move through the space of any creature larger than you.' },
      {
        id: 'subrace',
        name: 'Subrace',
        level: 1,
        text: 'Choose your halfling subrace.',
        choices: [
          {
            id: 'subrace',
            kind: 'option',
            count: 1,
            label: 'Subrace',
            options: [
              {
                id: 'lightfoot',
                name: 'Lightfoot',
                text: 'Affable wanderers who hide behind bigger folk.',
                features: [{ id: 'naturally-stealthy', name: 'Naturally Stealthy', level: 1, text: 'You can try to Hide when obscured only by a creature at least one size larger than you.' }],
              },
              {
                id: 'stout',
                name: 'Stout',
                text: 'Hardy halflings with poison resistance.',
                features: [
                  {
                    id: 'stout-resilience',
                    name: 'Stout Resilience',
                    level: 1,
                    text: 'You have Advantage on saving throws against poison and Resistance to Poison damage.',
                    grants: { resistances: ['poison'] },
                  },
                ],
              },
              {
                id: 'ghostwise',
                name: 'Ghostwise (Sword Coast)',
                text: 'Reclusive forest clans who speak mind to mind.',
                features: [
                  {
                    id: 'silent-speech',
                    name: 'Silent Speech',
                    level: 1,
                    text: 'You can speak telepathically to one creature at a time within 30 feet; it understands only if you share a language.',
                    grants: { senses: ['Telepathy 30 ft (one creature, shared language)'] },
                  },
                ],
              },
              {
                id: 'lotusden',
                name: 'Lotusden (Wildemount)',
                text: 'Halflings of the wild Greenwood: nature magic and hard to track.',
                features: [
                  { id: 'children-of-the-woods', name: 'Children of the Woods', level: 1, text: 'You know Druidcraft (Wisdom). These trait spells need no material components.', grants: { spells: [{ id: 'druidcraft', ability: 'wis' }] } },
                  laterSpell('children-of-the-woods', 'Children of the Woods', 3, 'entangle', 'Entangle', `${ONCE} Wisdom.`, 'wis'),
                  laterSpell('children-of-the-woods', 'Children of the Woods', 5, 'spike-growth', 'Spike Growth', `${ONCE} Wisdom.`, 'wis'),
                  {
                    id: 'timberwalk',
                    name: 'Timberwalk',
                    level: 1,
                    text: 'Checks to track you have Disadvantage, and Difficult Terrain made of nonmagical plants and undergrowth costs you no extra movement.',
                  },
                ],
              },
              dragonmark({
                id: 'mark-of-hospitality',
                name: 'Mark of Hospitality',
                intuition: ['Ever Hospitable', "a Persuasion check or an ability check with Brewer's Supplies or Cook's Utensils"],
                magic: [
                  {
                    id: 'innkeepers-magic',
                    name: "Innkeeper's Magic",
                    level: 1,
                    text: `You know Prestidigitation and can cast Purify Food and Drink and Unseen Servant with this trait (Charisma). ${ONCE}`,
                    grants: { spells: [{ id: 'prestidigitation', ability: 'cha' }, { id: 'purify-food-and-drink', ability: 'cha' }, { id: 'unseen-servant', ability: 'cha' }] },
                  },
                ],
                list: ['goodberry', 'sleep', 'aid', 'calm-emotions', 'create-food-and-water', 'tiny-hut', 'aura-of-purity', 'private-sanctum', 'hallow'],
              }),
              dragonmark({
                id: 'mark-of-healing',
                name: 'Mark of Healing',
                intuition: ['Medical Intuition', 'a Medicine check or an ability check with an Herbalism Kit'],
                magic: [
                  { id: 'healing-touch', name: 'Healing Touch', level: 1, text: `You can cast Cure Wounds with this trait (Wisdom). ${ONCE}`, grants: { spells: [{ id: 'cure-wounds', ability: 'wis' }] } },
                  laterSpell('healing-touch', 'Healing Touch', 3, 'lesser-restoration', 'Lesser Restoration', `${ONCE} Wisdom.`, 'wis'),
                ],
                list: ['cure-wounds', 'healing-word', 'lesser-restoration', 'prayer-of-healing', 'aura-of-vitality', 'mass-healing-word', 'aura-of-purity', 'aura-of-life', 'greater-restoration'],
              }),
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'human-2014',
    name: 'Human (2014)',
    source: 'phb2014',
    summary: `Ambitious, adaptable people. The standard human's only trait was its ability increase, so pick the variant (a skill and a feat), a dragonmark or a Plane Shift origin for more. ${NO_ASI}`,
    creatureType: 'Humanoid',
    sizes: ['medium'],
    speed: 30,
    features: [
      {
        id: 'variant',
        name: 'Human Variant',
        level: 1,
        text: 'Choose standard human, variant human, a dragonmark or a Plane Shift origin.',
        choices: [
          {
            id: 'variant',
            kind: 'option',
            count: 1,
            label: 'Variant',
            options: [
              { id: 'standard', name: 'Standard Human', text: 'No further traits (the 2014 +1 to every ability is replaced by your background).' },
              {
                id: 'variant',
                name: 'Variant Human',
                text: 'One skill of your choice and one feat you qualify for. (As in 2014, feat level requirements are skipped here.)',
                choices: [
                  { id: 'skill', kind: 'skill', count: 1 },
                  { id: 'feat', kind: 'feat', count: 1, featCategories: ['origin', 'general'], ignoreLevel: true },
                ],
              },
              findingMark(true),
              dragonmark({
                id: 'mark-of-handling',
                name: 'Mark of Handling',
                intuition: ['Wild Intuition', 'an Animal Handling or Nature check'],
                magic: [
                  {
                    id: 'primal-connection',
                    name: 'Primal Connection',
                    level: 1,
                    text: `You can cast Animal Friendship and Speak with Animals with this trait, without material components (Wisdom). ${ONCE}`,
                    grants: { spells: [{ id: 'animal-friendship', ability: 'wis' }, { id: 'speak-with-animals', ability: 'wis' }] },
                  },
                  { id: 'the-bigger-they-are', name: 'The Bigger They Are', level: 3, text: 'Your Animal Friendship and Speak with Animals can also target a Monstrosity with Intelligence 3 or lower.' },
                ],
                list: ['animal-friendship', 'speak-with-animals', 'beast-sense', 'calm-emotions', 'beacon-of-hope', 'conjure-animals', 'aura-of-life', 'dominate-beast', 'awaken'],
              }),
              dragonmark({
                id: 'mark-of-making',
                name: 'Mark of Making',
                intuition: ["Artisan's Intuition", "an Arcana check or an ability check with Artisan's Tools"],
                magic: [
                  { id: 'artisans-gift', name: "Artisan's Gift", level: 1, text: "You gain proficiency with one kind of artisan's tools.", choices: [{ id: 'tool', kind: 'tool', count: 1, from: ARTISANS_TOOLS }] },
                  {
                    id: 'spellsmith',
                    name: 'Spellsmith',
                    level: 1,
                    text: `You know Mending and can cast Magic Weapon with this trait; cast this way it lasts 1 hour without Concentration (Intelligence). ${ONCE}`,
                    grants: { spells: [{ id: 'mending', ability: 'int' }, { id: 'magic-weapon', ability: 'int' }] },
                  },
                ],
                list: ['identify', 'floating-disk', 'continual-flame', 'magic-weapon', 'conjure-barrage', 'elemental-weapon', 'fabricate', 'stone-shape', 'creation'],
              }),
              dragonmark({
                id: 'mark-of-passage',
                name: 'Mark of Passage',
                intuition: ['Intuitive Motion', 'an Acrobatics check or an ability check to operate or maintain a land vehicle'],
                magic: [
                  { id: 'couriers-speed', name: "Courier's Speed", level: 1, text: 'Your base walking Speed is 35 feet.', grants: { speed: 5 } },
                  { id: 'magical-passage', name: 'Magical Passage', level: 1, text: `You can cast Misty Step with this trait (Dexterity). ${ONCE}`, grants: { spells: [{ id: 'misty-step', ability: 'dex' }] } },
                ],
                list: ['expeditious-retreat', 'jump', 'misty-step', 'pass-without-trace', 'blink', 'phantom-steed', 'dimension-door', 'freedom-of-movement', 'teleportation-circle'],
              }),
              dragonmark({
                id: 'mark-of-sentinel',
                name: 'Mark of Sentinel',
                intuition: ["Sentinel's Intuition", 'an Insight or Perception check'],
                magic: [
                  { id: 'guardians-shield', name: "Guardian's Shield", level: 1, text: `You can cast Shield with this trait (Wisdom). ${ONCE}`, grants: { spells: [{ id: 'shield', ability: 'wis' }] } },
                  {
                    id: 'vigilant-guardian',
                    name: 'Vigilant Guardian',
                    level: 1,
                    activation: 'reaction',
                    uses: { count: 1, recharge: 'long' },
                    text: 'When a creature you can see within 5 feet is hit by an attack roll, use your Reaction to swap places with it; you are hit instead. Once per Long Rest.',
                  },
                ],
                list: ['compelled-duel', 'shield-of-faith', 'warding-bond', 'zone-of-truth', 'counterspell', 'protection-from-energy', 'death-ward', 'guardian-of-faith', 'arcane-hand'],
              }),
              {
                id: 'keldon',
                name: 'Keldon (Plane Shift: Dominaria, unofficial)',
                text: 'Tall warriors of icy Keld.',
                features: [
                  { id: 'natural-athlete', name: 'Natural Athlete', level: 1, text: 'You have proficiency in Athletics.', grants: { skills: ['athletics'] } },
                  { id: 'keldon-resilience', name: 'Keldon Resilience', level: 1, text: 'You have proficiency in Strength saving throws.', grants: { saves: ['str'] } },
                  { id: 'icehaven-born', name: 'Icehaven Born', level: 1, text: 'You are naturally adapted to cold climates (no penalties from extreme cold).' },
                ],
              },
              { id: 'gavony', name: 'Gavony (Plane Shift: Innistrad, unofficial)', text: 'Well-rounded humans of Gavony; their only trait was +1 to every ability, which your background replaces.' },
              {
                id: 'kessig',
                name: 'Kessig (Plane Shift: Innistrad, unofficial)',
                text: 'Swift, self-reliant farmers and woodsfolk.',
                features: [
                  { id: 'forest-folk', name: 'Forest Folk', level: 1, text: 'You have proficiency in Survival.', grants: { skills: ['survival'] } },
                  { id: 'fleet-of-foot', name: 'Fleet of Foot', level: 1, text: 'Your base walking Speed is 40 feet.', grants: { speed: 10 } },
                  { id: 'sure-footed', name: 'Sure-Footed', level: 1, text: "On a turn you Dash, Difficult Terrain costs you no extra movement." },
                  { id: 'spring-attack', name: 'Spring Attack', level: 1, text: "After you make a melee attack against a creature, it can't make Opportunity Attacks against you for the rest of your turn, hit or miss." },
                ],
              },
              {
                id: 'nephalia',
                name: 'Nephalia (Plane Shift: Innistrad, unofficial)',
                text: 'Worldly traders of the foggy coast: four skills or tools.',
                choices: [{ id: 'breadth-of-knowledge', kind: 'skillOrTool', count: 4, label: 'Breadth of Knowledge: four skills or tools' }],
              },
              {
                id: 'stensia',
                name: 'Stensia (Plane Shift: Innistrad, unofficial)',
                text: 'Hard, proud folk of the vampire-haunted highlands.',
                features: [
                  { id: 'daunting', name: 'Daunting', level: 1, text: 'You have proficiency in Intimidation.', grants: { skills: ['intimidation'] } },
                  { id: 'tough', name: 'Tough', level: 1, text: 'Your Hit Point maximum rises by 2, and by 2 more each time you gain a level.', grants: { hpPerLevel: 2 } },
                ],
              },
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'tiefling-2014',
    name: 'Tiefling (2014)',
    source: 'phb2014',
    summary: `Folk with infernal blood: darkvision, fire resistance and a legacy of devilish magic from one archdevil's bloodline, or the Sword Coast variants (the Feral variant only changed ability scores). ${NO_ASI}`,
    creatureType: 'Humanoid',
    sizes: ['medium'],
    speed: 30,
    features: [
      darkvision(60),
      { id: 'hellish-resistance', name: 'Hellish Resistance', level: 1, text: 'You have Resistance to Fire damage.', grants: { resistances: ['fire'] } },
      {
        id: 'infernal-legacy',
        name: 'Infernal Legacy',
        level: 1,
        text: 'Choose your bloodline (Asmodeus is the Player\'s Handbook default; the others are from Mordenkainen\'s Tome of Foes) or a Sword Coast variant.',
        choices: [
          {
            id: 'legacy',
            kind: 'option',
            count: 1,
            label: 'Bloodline',
            options: [
              legacy('asmodeus', 'Asmodeus', 'Infernal Legacy', ['thaumaturgy', 'Thaumaturgy'], ['hellish-rebuke', 'Hellish Rebuke', '2nd'], ['darkness', 'Darkness', '']),
              legacy('baalzebul', 'Baalzebul', 'Legacy of Maladomini', ['thaumaturgy', 'Thaumaturgy'], ['ray-of-sickness', 'Ray of Sickness', '2nd'], ['crown-of-madness', 'Crown of Madness', '']),
              legacy('dispater', 'Dispater', 'Legacy of Dis', ['thaumaturgy', 'Thaumaturgy'], ['disguise-self', 'Disguise Self', '2nd'], ['detect-thoughts', 'Detect Thoughts', '']),
              legacy('fierna', 'Fierna', 'Legacy of Phlegethos', ['friends', 'Friends'], ['charm-person', 'Charm Person', '2nd'], ['suggestion', 'Suggestion', '']),
              legacy('glasya', 'Glasya', 'Legacy of Malbolge', ['minor-illusion', 'Minor Illusion'], ['disguise-self', 'Disguise Self', '2nd'], ['invisibility', 'Invisibility', '2nd']),
              legacy('levistus', 'Levistus', 'Legacy of Stygia', ['ray-of-frost', 'Ray of Frost'], ['armor-of-agathys', 'Armor of Agathys', '2nd'], ['darkness', 'Darkness', '']),
              legacy('mammon', 'Mammon', 'Legacy of Minauros', ['mage-hand', 'Mage Hand'], ['floating-disk', "Tenser's Floating Disk", '2nd'], ['arcane-lock', 'Arcane Lock', '']),
              legacy('mephistopheles', 'Mephistopheles', 'Legacy of Cania', ['mage-hand', 'Mage Hand'], ['burning-hands', 'Burning Hands', '2nd'], ['flame-blade', 'Flame Blade', '3rd']),
              legacy('zariel', 'Zariel', 'Legacy of Avernus', ['thaumaturgy', 'Thaumaturgy'], ['searing-smite', 'Searing Smite', '2nd'], ['branding-smite', 'Branding Smite', '3rd']),
              legacy('devils-tongue', "Devil's Tongue (Sword Coast)", "Devil's Tongue", ['vicious-mockery', 'Vicious Mockery'], ['charm-person', 'Charm Person', '2nd'], ['enthrall', 'Enthrall', '']),
              legacy('hellfire', 'Hellfire (Sword Coast)', 'Hellfire', ['thaumaturgy', 'Thaumaturgy'], ['burning-hands', 'Burning Hands', '2nd'], ['darkness', 'Darkness', '']),
              {
                id: 'winged',
                name: 'Winged (Sword Coast)',
                text: 'Bat-like wings replace Infernal Legacy.',
                features: [flight("Bat-like wings give you a Fly Speed of 30 feet while you aren't wearing Heavy armor.")],
              },
            ],
          },
        ],
      },
    ],
  },

  // ── Tasha's Cauldron of Everything ───────────────────────────────────────
  {
    id: 'custom-lineage',
    name: 'Custom Lineage',
    source: 'tce2014',
    summary: `Build your own origin: Small or Medium, a feat and either darkvision or a skill. ${NO_ASI}`,
    creatureType: 'Humanoid',
    sizes: ['small', 'medium'],
    speed: 30,
    features: [
      {
        id: 'feat',
        name: 'Feat',
        level: 1,
        text: 'You gain one feat you qualify for. (As in 2014, feat level requirements are skipped here.)',
        choices: [{ id: 'feat', kind: 'feat', count: 1, featCategories: ['origin', 'general'], ignoreLevel: true }],
      },
      {
        id: 'variable-trait',
        name: 'Variable Trait',
        level: 1,
        text: 'Choose darkvision (60 feet) or proficiency in one skill.',
        choices: [
          {
            id: 'trait',
            kind: 'option',
            count: 1,
            label: 'Variable Trait',
            options: [
              { id: 'darkvision', name: 'Darkvision', text: 'Darkvision with a range of 60 feet.', grants: { darkvision: 60 } },
              { id: 'skill', name: 'Skill Proficiency', text: 'Proficiency in one skill of your choice.', choices: [{ id: 'skill', kind: 'skill', count: 1 }] },
            ],
          },
        ],
      },
    ],
  },

  // ── Fizban's Treasury of Dragons ─────────────────────────────────────────
  {
    id: 'chromatic-dragonborn',
    name: 'Chromatic Dragonborn',
    source: 'ftd2014',
    tags: ['damage'],
    summary: `Dragonborn of black, blue, green, red or white dragons: a line breath weapon and brief immunity to their element from level 5. ${NO_ASI}`,
    creatureType: 'Humanoid',
    sizes: ['medium'],
    speed: 30,
    features: [
      fizbanAncestry('Chromatic', [['Black', 'acid'], ['Blue', 'lightning'], ['Green', 'poison'], ['Red', 'fire'], ['White', 'cold']]),
      fizbanBreath('30-foot line, 5 feet wide,'),
      draconicResistance,
      {
        id: 'chromatic-warding',
        name: 'Chromatic Warding',
        level: 5,
        activation: 'action',
        uses: { count: 1, recharge: 'long' },
        text: 'Action: become immune to your ancestry\'s damage type for 1 minute. Once per Long Rest.',
      },
    ],
  },
  {
    id: 'gem-dragonborn',
    name: 'Gem Dragonborn',
    source: 'ftd2014',
    tags: ['damage', 'movement'],
    summary: `Dragonborn of the psionic gem dragons: a cone breath weapon, short-range telepathy and spectral wings from level 5. ${NO_ASI}`,
    creatureType: 'Humanoid',
    sizes: ['medium'],
    speed: 30,
    features: [
      fizbanAncestry('Gem', [['Amethyst', 'force'], ['Crystal', 'radiant'], ['Emerald', 'psychic'], ['Sapphire', 'thunder'], ['Topaz', 'necrotic']]),
      fizbanBreath('15-foot cone'),
      draconicResistance,
      {
        id: 'psionic-mind',
        name: 'Psionic Mind',
        level: 1,
        text: 'You can speak telepathically to any creature you can see within 30 feet that understands at least one language.',
        grants: { senses: ['Telepathy 30 ft'] },
      },
      {
        id: 'gem-flight',
        name: 'Gem Flight',
        level: 5,
        activation: 'bonus',
        uses: { count: 1, recharge: 'long' },
        text: 'Bonus Action: spectral wings give you a Fly Speed equal to your walking Speed, and you can hover, for 1 minute. Once per Long Rest.',
      },
    ],
  },
  {
    id: 'metallic-dragonborn',
    name: 'Metallic Dragonborn',
    source: 'ftd2014',
    tags: ['damage', 'control'],
    summary: `Dragonborn of brass, bronze, copper, gold or silver dragons: a cone breath weapon and a second, crowd-control breath from level 5. ${NO_ASI}`,
    creatureType: 'Humanoid',
    sizes: ['medium'],
    speed: 30,
    features: [
      fizbanAncestry('Metallic', [['Brass', 'fire'], ['Bronze', 'lightning'], ['Copper', 'acid'], ['Gold', 'fire'], ['Silver', 'cold']]),
      fizbanBreath('15-foot cone'),
      draconicResistance,
      {
        id: 'metallic-breath-weapon',
        name: 'Metallic Breath Weapon',
        level: 5,
        activation: 'action',
        uses: { count: 1, recharge: 'long' },
        text: 'When you take the Attack action, replace one attack with a 15-foot cone (save DC 8 + CON modifier + PB). Enervating Breath: CON save or Incapacitated until the start of your next turn. Repulsion Breath: STR save or pushed 20 feet away and knocked Prone. Once per Long Rest.',
      },
    ],
  },

  // ── Exotic races ─────────────────────────────────────────────────────────
  {
    id: 'aarakocra',
    name: 'Aarakocra',
    source: 'mpmm2014',
    tags: ['movement'],
    summary: `Bird-folk from the Plane of Air who fly at their walking speed and command the wind. ${NO_ASI}`,
    creatureType: 'Humanoid',
    sizes: ['medium'],
    speed: 30,
    features: [
      flight(),
      naturalWeapon('talons', 'Talons', 'talons', '1d6 Slashing'),
      { id: 'wind-caller', name: 'Wind Caller', level: 1, text: 'From level 3 you can cast Gust of Wind with this trait. INT, WIS or CHA is its casting ability.', choices: [SPELL_ABILITY] },
      laterSpell('wind-caller', 'Wind Caller', 3, 'gust-of-wind', 'Gust of Wind', MPMM_CAST),
    ],
  },
  {
    id: 'aasimar-2014',
    name: 'Aasimar (2014)',
    source: 'mpmm2014',
    tags: ['healing'],
    summary: `Mortals with a celestial spark (Monsters of the Multiverse version): healing hands, radiant and necrotic resistance and a revelation chosen at level 3. ${NO_ASI}`,
    creatureType: 'Humanoid',
    sizes: ['small', 'medium'],
    speed: 30,
    features: [
      darkvision(60),
      { id: 'celestial-resistance', name: 'Celestial Resistance', level: 1, text: 'You have Resistance to Necrotic and Radiant damage.', grants: { resistances: ['necrotic', 'radiant'] } },
      {
        id: 'healing-hands',
        name: 'Healing Hands',
        level: 1,
        activation: 'action',
        uses: { count: 1, recharge: 'long' },
        roll: { dice: '{pb}d4', kind: 'heal' },
        text: 'Action: touch a creature; it regains Hit Points equal to a roll of as many d4s as your Proficiency Bonus. Once per Long Rest.',
      },
      { id: 'light-bearer', name: 'Light Bearer', level: 1, text: 'You know Light (Charisma).', grants: { spells: [{ id: 'light', ability: 'cha' }] } },
      {
        id: 'celestial-revelation',
        name: 'Celestial Revelation',
        level: 3,
        activation: 'bonus',
        uses: { count: 1, recharge: 'long' },
        text: 'Bonus Action: transform for 1 minute (end it as a Bonus Action). Once on each of your turns, one target you damage with an attack or spell takes extra damage equal to your Proficiency Bonus (Radiant, or Necrotic for Necrotic Shroud). Once per Long Rest.',
        choices: [
          {
            id: 'revelation',
            kind: 'option',
            count: 1,
            label: 'Revelation',
            options: [
              { id: 'radiant-soul', name: 'Radiant Soul', text: revelationText.wings },
              { id: 'radiant-consumption', name: 'Radiant Consumption', text: revelationText.radiance },
              { id: 'necrotic-shroud', name: 'Necrotic Shroud', text: revelationText.shroud },
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'aasimar-volos',
    name: "Aasimar (Volo's, 2014)",
    source: 'mpmm2014',
    tags: ['healing'],
    summary: `The older Volo's Guide aasimar: protector, scourge or fallen, with healing and transformations that scale with your level. ${NO_ASI}`,
    creatureType: 'Humanoid',
    sizes: ['medium'],
    speed: 30,
    features: [
      darkvision(60),
      { id: 'celestial-resistance', name: 'Celestial Resistance', level: 1, text: 'You have Resistance to Necrotic and Radiant damage.', grants: { resistances: ['necrotic', 'radiant'] } },
      {
        id: 'healing-hands',
        name: 'Healing Hands',
        level: 1,
        activation: 'action',
        uses: { count: 1, recharge: 'long' },
        roll: { dice: '{level}', kind: 'heal' },
        text: 'Action: touch a creature; it regains Hit Points equal to your level. Once per Long Rest.',
      },
      { id: 'light-bearer', name: 'Light Bearer', level: 1, text: 'You know Light (Charisma).', grants: { spells: [{ id: 'light', ability: 'cha' }] } },
      {
        id: 'subrace',
        name: 'Subrace',
        level: 1,
        text: 'Choose protector, scourge or fallen. Each gains an action transformation at level 3 lasting 1 minute (end it as a Bonus Action), once per Long Rest, during which once per turn one target you damage with an attack or spell takes extra damage equal to your level.',
        choices: [
          {
            id: 'subrace',
            kind: 'option',
            count: 1,
            label: 'Subrace',
            options: [
              {
                id: 'protector',
                name: 'Protector Aasimar',
                text: 'Guardians of the weak.',
                features: [
                  {
                    id: 'radiant-soul',
                    name: 'Radiant Soul',
                    level: 3,
                    activation: 'action',
                    uses: { count: 1, recharge: 'long' },
                    text: 'Action: luminous wings give you a Fly Speed of 30 feet for 1 minute, and once per turn one target takes extra Radiant damage equal to your level.',
                  },
                ],
              },
              {
                id: 'scourge',
                name: 'Scourge Aasimar',
                text: 'Burning with a drive to destroy evil.',
                features: [
                  {
                    id: 'radiant-consumption',
                    name: 'Radiant Consumption',
                    level: 3,
                    activation: 'action',
                    uses: { count: 1, recharge: 'long' },
                    text: 'Action: for 1 minute you shed Bright Light 10 ft and Dim Light 10 ft more; at the end of each of your turns you and every creature within 10 feet take Radiant damage equal to half your level (round up). Once per turn one target takes extra Radiant damage equal to your level.',
                  },
                ],
              },
              {
                id: 'fallen',
                name: 'Fallen Aasimar',
                text: 'Inner light turned to shadow.',
                features: [
                  {
                    id: 'necrotic-shroud',
                    name: 'Necrotic Shroud',
                    level: 3,
                    activation: 'action',
                    uses: { count: 1, recharge: 'long' },
                    text: 'Action: for 1 minute you take a dreadful form. On transforming, other creatures within 10 feet that can see you make a CHA save (DC 8 + PB + CHA modifier) or are Frightened of you until the end of your next turn. Once per turn one target takes extra Necrotic damage equal to your level.',
                  },
                ],
              },
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'changeling-2014',
    name: 'Changeling (2014)',
    source: 'mpmm2014',
    tags: ['shapechange', 'social'],
    summary: `Fey shapeshifters (Monsters of the Multiverse version) who change face, voice and size at will. ${NO_ASI}`,
    creatureType: 'Fey',
    sizes: ['small', 'medium'],
    speed: 30,
    features: [
      {
        id: 'changeling-instincts',
        name: 'Changeling Instincts',
        level: 1,
        text: 'You gain proficiency in two of Deception, Insight, Intimidation, Performance and Persuasion.',
        choices: [{ id: 'skills', kind: 'skill', count: 2, from: ['deception', 'insight', 'intimidation', 'performance', 'persuasion'] }],
      },
      {
        id: 'shapechanger',
        name: 'Shapechanger',
        level: 1,
        activation: 'action',
        text: "Action: change your look and voice (coloring, hair, sex, height, weight, Small or Medium), even to seem another race, without changing your statistics. You can't copy someone you've never seen, must keep your limb layout, and your gear doesn't change. It lasts until you revert as an action or die.",
      },
    ],
  },
  {
    id: 'deep-gnome',
    name: 'Deep Gnome',
    source: 'mpmm2014',
    summary: `Svirfneblin of the Underdark: long darkvision, magic resistance, stealthy camouflage and concealing magic. ${NO_ASI}`,
    creatureType: 'Humanoid',
    sizes: ['small'],
    speed: 30,
    features: [
      darkvision(120),
      { id: 'gnome-kin', name: 'Gnome Kin', level: 1, text: 'You count as a gnome for any prerequisite or effect that needs one.' },
      { id: 'gift-of-the-svirfneblin', name: 'Gift of the Svirfneblin', level: 1, text: 'From level 3 you can cast Disguise Self, and from level 5 Nondetection, with this trait. INT, WIS or CHA is their casting ability.', choices: [SPELL_ABILITY] },
      laterSpell('svirfneblin', 'Gift of the Svirfneblin', 3, 'disguise-self', 'Disguise Self', MPMM_CAST),
      laterSpell('svirfneblin', 'Gift of the Svirfneblin', 5, 'nondetection', 'Nondetection', MPMM_CAST),
      { id: 'gnomish-magic-resistance', name: 'Gnomish Magic Resistance', level: 1, text: 'You have Advantage on Intelligence, Wisdom and Charisma saving throws against spells.' },
      {
        id: 'svirfneblin-camouflage',
        name: 'Svirfneblin Camouflage',
        level: 1,
        uses: { count: 'pb', recharge: 'long' },
        text: 'You can give yourself Advantage on a Stealth check, a number of times equal to your Proficiency Bonus per Long Rest.',
      },
    ],
  },
  {
    id: 'duergar',
    name: 'Duergar',
    source: 'mpmm2014',
    summary: `Gray dwarves of the Underdark: long darkvision, poison and mind resilience, and the power to grow or vanish. ${NO_ASI}`,
    creatureType: 'Humanoid',
    sizes: ['medium'],
    speed: 30,
    features: [
      darkvision(120),
      { id: 'dwarf-kin', name: 'Dwarf Kin', level: 1, text: 'You count as a dwarf for any prerequisite or effect that needs one.' },
      { id: 'duergar-magic', name: 'Duergar Magic', level: 1, text: 'From level 3 you can cast Enlarge/Reduce on yourself, and from level 5 Invisibility on yourself, with this trait. INT, WIS or CHA is their casting ability.', choices: [SPELL_ABILITY] },
      laterSpell('duergar-magic', 'Duergar Magic', 3, 'enlarge-reduce', 'Enlarge/Reduce', `Self only. ${MPMM_CAST}`),
      laterSpell('duergar-magic', 'Duergar Magic', 5, 'invisibility', 'Invisibility', `Self only. ${MPMM_CAST}`),
      {
        id: 'dwarven-resilience',
        name: 'Dwarven Resilience',
        level: 1,
        text: 'You have Resistance to Poison damage and Advantage on saving throws to avoid or end the Poisoned condition.',
        grants: { resistances: ['poison'] },
      },
      { id: 'psionic-fortitude', name: 'Psionic Fortitude', level: 1, text: 'You have Advantage on saving throws to avoid or end the Charmed or Stunned condition.' },
    ],
  },
  {
    id: 'eladrin',
    name: 'Eladrin',
    source: 'mpmm2014',
    summary: `Feywild elves of the seasons who teleport with a seasonal flourish. ${NO_ASI}`,
    creatureType: 'Humanoid',
    sizes: ['medium'],
    speed: 30,
    features: [
      darkvision(60),
      { id: 'elf-kin', name: 'Elf Kin', level: 1, text: 'You count as an elf for any prerequisite or effect that needs one.' },
      feyAncestry,
      {
        id: 'fey-step',
        name: 'Fey Step',
        level: 1,
        activation: 'bonus',
        uses: { count: 'pb', recharge: 'long' },
        text: "Bonus Action: teleport up to 30 feet to an unoccupied space you can see. From level 3 it adds your season's effect (save DC 8 + PB + the chosen ability): Autumn, up to two creatures within 10 ft make a WIS save or are Charmed for 1 minute or until you or allies damage them; Winter, one creature within 5 ft before you vanish makes a WIS save or is Frightened until the end of your next turn; Spring, a willing creature within 5 ft teleports instead of you; Summer, creatures of your choice within 5 ft after you arrive take Fire damage equal to your Proficiency Bonus.",
        choices: [{ ...SPELL_ABILITY, id: 'fey-step-ability', label: 'Ability for Fey Step save DCs' }],
      },
      keenSenses,
      { ...trance, text: `${trance.text} After the trance you can change your season and gain two weapon or tool proficiencies until your next Long Rest.` },
    ],
  },
  {
    id: 'fairy',
    name: 'Fairy',
    source: 'mpmm2014',
    tags: ['movement'],
    summary: `Small winged fey who fly at their walking speed and know a little fey magic. ${NO_ASI}`,
    creatureType: 'Fey',
    sizes: ['small'],
    speed: 30,
    features: [
      {
        id: 'fairy-magic',
        name: 'Fairy Magic',
        level: 1,
        text: 'You know Druidcraft; from level 3 you can cast Faerie Fire and from level 5 Enlarge/Reduce with this trait. INT, WIS or CHA is their casting ability.',
        grants: { spells: [{ id: 'druidcraft' }] },
        choices: [SPELL_ABILITY],
      },
      laterSpell('fairy-magic', 'Fairy Magic', 3, 'faerie-fire', 'Faerie Fire', MPMM_CAST),
      laterSpell('fairy-magic', 'Fairy Magic', 5, 'enlarge-reduce', 'Enlarge/Reduce', MPMM_CAST),
      flight(),
    ],
  },
  {
    id: 'firbolg',
    name: 'Firbolg',
    source: 'mpmm2014',
    summary: `Gentle forest giant-kin who turn briefly invisible and speak with beasts and plants. ${NO_ASI}`,
    creatureType: 'Humanoid',
    sizes: ['medium'],
    speed: 30,
    features: [
      {
        id: 'firbolg-magic',
        name: 'Firbolg Magic',
        level: 1,
        text: `You can cast Detect Magic and Disguise Self with this trait; your Disguise Self can make you seem up to 3 feet shorter or taller. Each ${MPMM_CAST.toLowerCase()} INT, WIS or CHA is their casting ability.`,
        grants: { spells: [{ id: 'detect-magic' }, { id: 'disguise-self' }] },
        choices: [SPELL_ABILITY],
      },
      {
        id: 'hidden-step',
        name: 'Hidden Step',
        level: 1,
        activation: 'bonus',
        uses: { count: 'pb', recharge: 'long' },
        text: 'Bonus Action: turn Invisible until the start of your next turn, or until you attack, roll damage or force a saving throw.',
      },
      powerfulBuild,
      {
        id: 'speech-of-beast-and-leaf',
        name: 'Speech of Beast and Leaf',
        level: 1,
        text: 'Beasts and Plants understand the gist of your words (you can’t understand them back), and you have Advantage on Charisma checks to influence them.',
      },
    ],
  },
  {
    id: 'air-genasi',
    name: 'Air Genasi',
    source: 'mpmm2014',
    summary: `Children of elemental air: fast, breathless, lightning-resistant and wind magic. ${NO_ASI}`,
    creatureType: 'Humanoid',
    sizes: ['small', 'medium'],
    speed: 35,
    features: [
      darkvision(60),
      { id: 'unending-breath', name: 'Unending Breath', level: 1, text: "You can hold your breath indefinitely while you aren't Incapacitated." },
      { id: 'lightning-resistance', name: 'Lightning Resistance', level: 1, text: 'You have Resistance to Lightning damage.', grants: { resistances: ['lightning'] } },
      ...genasiMagic('mingle-with-the-wind', 'Mingle with the Wind', ['shocking-grasp', 'Shocking Grasp'], ['feather-fall', 'Feather Fall'], ['levitate', 'Levitate']),
    ],
  },
  {
    id: 'earth-genasi',
    name: 'Earth Genasi',
    source: 'mpmm2014',
    summary: `Children of elemental earth who stride over rough ground and harden like stone. ${NO_ASI}`,
    creatureType: 'Humanoid',
    sizes: ['small', 'medium'],
    speed: 30,
    features: [
      darkvision(60),
      { id: 'earth-walk', name: 'Earth Walk', level: 1, text: 'Difficult Terrain costs you no extra movement while you use your walking Speed on the ground or a floor.' },
      {
        id: 'merge-with-stone',
        name: 'Merge with Stone',
        level: 1,
        activation: 'bonus',
        uses: { count: 'pb', recharge: 'long' },
        text: 'You know Blade Ward, and can cast it as a Bonus Action a number of times equal to your Proficiency Bonus per Long Rest. INT, WIS or CHA is its casting ability.',
        grants: { spells: [{ id: 'blade-ward' }] },
        choices: [SPELL_ABILITY],
      },
    ],
  },
  {
    id: 'fire-genasi',
    name: 'Fire Genasi',
    source: 'mpmm2014',
    summary: `Children of elemental fire: fire resistance and flame magic. ${NO_ASI}`,
    creatureType: 'Humanoid',
    sizes: ['small', 'medium'],
    speed: 30,
    features: [
      darkvision(60),
      { id: 'fire-resistance', name: 'Fire Resistance', level: 1, text: 'You have Resistance to Fire damage.', grants: { resistances: ['fire'] } },
      ...genasiMagic('reach-to-the-blaze', 'Reach to the Blaze', ['produce-flame', 'Produce Flame'], ['burning-hands', 'Burning Hands'], ['flame-blade', 'Flame Blade']),
    ],
  },
  {
    id: 'water-genasi',
    name: 'Water Genasi',
    source: 'mpmm2014',
    summary: `Children of elemental water: swimmers who breathe water, resist acid and call the waves. ${NO_ASI}`,
    creatureType: 'Humanoid',
    sizes: ['small', 'medium'],
    speed: 30,
    features: [
      { id: 'swim-speed', name: 'Swim Speed', level: 1, text: 'You have a Swim Speed equal to your walking Speed.', grants: { senses: ['Swim Speed = Speed'] } },
      darkvision(60),
      { id: 'acid-resistance', name: 'Acid Resistance', level: 1, text: 'You have Resistance to Acid damage.', grants: { resistances: ['acid'] } },
      { id: 'amphibious', name: 'Amphibious', level: 1, text: 'You can breathe air and water.', grants: { senses: ['Breathes water'] } },
      ...genasiMagic('call-to-the-wave', 'Call to the Wave', ['acid-splash', 'Acid Splash'], ['create-or-destroy-water', 'Create or Destroy Water'], ['water-walk', 'Water Walk']),
    ],
  },
  {
    id: 'githyanki',
    name: 'Githyanki',
    source: 'mpmm2014',
    summary: `Astral warriors who borrow skills from the Astral Sea and leap with psionics. ${NO_ASI}`,
    creatureType: 'Humanoid',
    sizes: ['medium'],
    speed: 30,
    features: [
      {
        id: 'astral-knowledge',
        name: 'Astral Knowledge',
        level: 1,
        text: 'After each Long Rest you gain proficiency in one skill and with one weapon or tool of your choice until your next Long Rest.',
        choices: [{ id: 'skill', kind: 'skill', count: 1, onSheet: true, label: 'Skill until your next Long Rest', tr: { label: 'Sonraki Uzun Dinlenmeye [Long Rest] kadar beceri' } }, { id: 'tool', kind: 'tool', count: 1, onSheet: true, label: 'Tool until your next Long Rest', tr: { label: 'Sonraki Uzun Dinlenmeye [Long Rest] kadar alet' } }],
      },
      {
        id: 'githyanki-psionics',
        name: 'Githyanki Psionics',
        level: 1,
        text: 'You know Mage Hand (the hand is invisible). From level 3 you can cast Jump and from level 5 Misty Step with this trait, without components. INT, WIS or CHA is their casting ability.',
        grants: { spells: [{ id: 'mage-hand' }] },
        choices: [SPELL_ABILITY],
      },
      laterSpell('githyanki-psionics', 'Githyanki Psionics', 3, 'jump', 'Jump', MPMM_CAST),
      laterSpell('githyanki-psionics', 'Githyanki Psionics', 5, 'misty-step', 'Misty Step', MPMM_CAST),
      { id: 'psychic-resilience', name: 'Psychic Resilience', level: 1, text: 'You have Resistance to Psychic damage.', grants: { resistances: ['psychic'] } },
    ],
  },
  {
    id: 'githzerai',
    name: 'Githzerai',
    source: 'mpmm2014',
    summary: `Disciplined monks of Limbo with steely minds and defensive psionics. ${NO_ASI}`,
    creatureType: 'Humanoid',
    sizes: ['medium'],
    speed: 30,
    features: [
      {
        id: 'githzerai-psionics',
        name: 'Githzerai Psionics',
        level: 1,
        text: 'You know Mage Hand (the hand is invisible). From level 3 you can cast Shield and from level 5 Detect Thoughts with this trait, without components. INT, WIS or CHA is their casting ability.',
        grants: { spells: [{ id: 'mage-hand' }] },
        choices: [SPELL_ABILITY],
      },
      laterSpell('githzerai-psionics', 'Githzerai Psionics', 3, 'shield', 'Shield', MPMM_CAST),
      laterSpell('githzerai-psionics', 'Githzerai Psionics', 5, 'detect-thoughts', 'Detect Thoughts', MPMM_CAST),
      { id: 'mental-discipline', name: 'Mental Discipline', level: 1, text: 'You have Advantage on saving throws to avoid or end the Charmed or Frightened condition.' },
      { id: 'psychic-resilience', name: 'Psychic Resilience', level: 1, text: 'You have Resistance to Psychic damage.', grants: { resistances: ['psychic'] } },
    ],
  },
  {
    id: 'goliath-2014',
    name: 'Goliath (2014)',
    source: 'mpmm2014',
    summary: `Mountain giant-kin (Monsters of the Multiverse version): athletic, cold-resistant and able to shrug off blows. ${NO_ASI}`,
    creatureType: 'Humanoid',
    sizes: ['medium'],
    speed: 30,
    features: [
      {
        id: 'little-giant',
        name: 'Little Giant',
        level: 1,
        text: 'You have proficiency in Athletics and count as one size larger for carrying capacity and the weight you can push, drag or lift.',
        grants: { skills: ['athletics'] },
      },
      {
        id: 'mountain-born',
        name: 'Mountain Born',
        level: 1,
        text: 'You have Resistance to Cold damage and are naturally acclimated to high altitudes, even above 20,000 feet.',
        grants: { resistances: ['cold'] },
      },
      {
        id: 'stones-endurance',
        name: "Stone's Endurance",
        level: 1,
        activation: 'reaction',
        uses: { count: 'pb', recharge: 'long' },
        roll: { dice: '1d12+{mod:con}', kind: 'other', label: 'Damage reduced' },
        text: 'When you take damage, use your Reaction to roll 1d12 + CON modifier and reduce the damage by that much.',
      },
    ],
  },
  {
    id: 'harengon',
    name: 'Harengon',
    source: 'mpmm2014',
    summary: `Rabbit-folk of the Feywild: quick to act, alert, nimble on Dexterity saves and great jumpers. ${NO_ASI}`,
    creatureType: 'Humanoid',
    sizes: ['small', 'medium'],
    speed: 30,
    features: [
      { id: 'hare-trigger', name: 'Hare-Trigger', level: 1, text: 'You add your Proficiency Bonus to your Initiative rolls.', grants: { mods: [{ target: 'initiative', value: 'pb' }] } },
      { id: 'leporine-senses', name: 'Leporine Senses', level: 1, text: 'You have proficiency in Perception.', grants: { skills: ['perception'] } },
      {
        id: 'lucky-footwork',
        name: 'Lucky Footwork',
        level: 1,
        activation: 'reaction',
        text: "When you fail a DEX save, use your Reaction to roll a d4 and add it to the save, possibly succeeding. Not while Prone or at Speed 0.",
      },
      {
        id: 'rabbit-hop',
        name: 'Rabbit Hop',
        level: 1,
        activation: 'bonus',
        uses: { count: 'pb', recharge: 'long' },
        text: 'Bonus Action: jump up to 5 × your Proficiency Bonus feet without provoking Opportunity Attacks. Only while your Speed is above 0.',
      },
    ],
  },
  {
    id: 'kenku',
    name: 'Kenku',
    source: 'mpmm2014',
    summary: `Flightless raven-folk with perfect recall and mimicry. ${NO_ASI}`,
    creatureType: 'Humanoid',
    sizes: ['small', 'medium'],
    speed: 30,
    features: [
      { id: 'expert-duplication', name: 'Expert Duplication', level: 1, text: 'You have Advantage on checks to produce an exact copy of writing or craftwork, yours or anyone\'s.' },
      {
        id: 'kenku-recall',
        name: 'Kenku Recall',
        level: 1,
        uses: { count: 'pb', recharge: 'long' },
        text: 'You gain proficiency in two skills. Before rolling a check with a skill you are proficient in, you can give yourself Advantage, a number of times equal to your Proficiency Bonus per Long Rest.',
        choices: [{ id: 'skills', kind: 'skill', count: 2 }],
      },
      {
        id: 'mimicry',
        name: 'Mimicry',
        level: 1,
        text: 'You can copy sounds and voices you have heard. A listener spots the imitation only with an Insight check against DC 8 + PB + CHA modifier.',
      },
    ],
  },
  {
    id: 'locathah',
    name: 'Locathah',
    source: 'adv2014',
    summary: `Fish-folk of the deep (Locathah Rising): scaly natural armor, swimming, and strong-willed against many conditions. ${NO_ASI}`,
    creatureType: 'Humanoid',
    sizes: ['medium'],
    speed: 30,
    features: [
      { id: 'swim-speed', name: 'Swim Speed', level: 1, text: 'You have a Swim Speed of 30 feet.', grants: { senses: ['Swim Speed 30 ft'] } },
      {
        id: 'natural-armor',
        name: 'Natural Armor',
        level: 1,
        text: 'Without armor your AC is 12 + DEX modifier; use it if your armor would give less. Shields apply as normal.',
        grants: { unarmoredAc: { abilities: [], base: 12 } },
      },
      { id: 'observant-and-athletic', name: 'Observant and Athletic', level: 1, text: 'You have proficiency in Athletics and Perception.', grants: { skills: ['athletics', 'perception'] } },
      { id: 'leviathan-will', name: 'Leviathan Will', level: 1, text: 'You have Advantage on saving throws against being Charmed, Frightened, Paralyzed, Poisoned, Stunned or put to sleep.' },
      {
        id: 'limited-amphibiousness',
        name: 'Limited Amphibiousness',
        level: 1,
        text: 'You can breathe air and water, but must be submerged at least once every 4 hours or begin to suffocate.',
        grants: { senses: ['Breathes water'] },
      },
    ],
  },
  {
    id: 'owlin',
    name: 'Owlin',
    source: 'scc2014',
    tags: ['movement'],
    summary: `Owl-folk of Strixhaven: long darkvision, silent flight. ${NO_ASI}`,
    creatureType: 'Humanoid',
    sizes: ['small', 'medium'],
    speed: 30,
    features: [darkvision(120), flight(), { id: 'silent-feathers', name: 'Silent Feathers', level: 1, text: 'You have proficiency in Stealth.', grants: { skills: ['stealth'] } }],
  },
  {
    id: 'satyr',
    name: 'Satyr',
    source: 'mpmm2014',
    summary: `Goat-legged fey revelers: fast, resistant to spells, big leapers and natural performers. ${NO_ASI}`,
    creatureType: 'Fey',
    sizes: ['medium'],
    speed: 35,
    features: [
      naturalWeapon('ram', 'Ram', 'head and horns', '1d6 Bludgeoning'),
      { id: 'magic-resistance', name: 'Magic Resistance', level: 1, text: 'You have Advantage on saving throws against spells.' },
      { id: 'mirthful-leaps', name: 'Mirthful Leaps', level: 1, text: 'On a long or high jump, even standing, roll a d8 and add that many feet; the extra distance costs movement.' },
      {
        id: 'reveler',
        name: 'Reveler',
        level: 1,
        text: 'You have proficiency in Performance and Persuasion and with one musical instrument.',
        grants: { skills: ['performance', 'persuasion'] },
        choices: [{ id: 'instrument', kind: 'tool', count: 1, from: MUSICAL_INSTRUMENTS }],
      },
    ],
  },
  {
    id: 'sea-elf',
    name: 'Sea Elf',
    source: 'mpmm2014',
    summary: `Elves of the oceans: swimmers who breathe water, resist cold and talk with sea creatures. ${NO_ASI}`,
    creatureType: 'Humanoid',
    sizes: ['medium'],
    speed: 30,
    features: [
      { id: 'elf-kin', name: 'Elf Kin', level: 1, text: 'You count as an elf for any prerequisite or effect that needs one.' },
      {
        id: 'child-of-the-sea',
        name: 'Child of the Sea',
        level: 1,
        text: 'You have a Swim Speed equal to your walking Speed, can breathe air and water, and have Resistance to Cold damage.',
        grants: { resistances: ['cold'], senses: ['Swim Speed = Speed', 'Breathes water'] },
      },
      darkvision(60),
      feyAncestry,
      { id: 'friend-of-the-sea', name: 'Friend of the Sea', level: 1, text: 'You can communicate simple ideas to any Beast with a Swim Speed; it understands you, though you can’t understand it.' },
      keenSenses,
      trance,
    ],
  },
  {
    id: 'shadar-kai',
    name: 'Shadar-kai',
    source: 'mpmm2014',
    summary: `Shadowfell elves of the Raven Queen: necrotic resistance and ghostly teleports. ${NO_ASI}`,
    creatureType: 'Humanoid',
    sizes: ['medium'],
    speed: 30,
    features: [
      { id: 'elf-kin', name: 'Elf Kin', level: 1, text: 'You count as an elf for any prerequisite or effect that needs one.' },
      {
        id: 'blessing-of-the-raven-queen',
        name: 'Blessing of the Raven Queen',
        level: 1,
        activation: 'bonus',
        uses: { count: 'pb', recharge: 'long' },
        text: 'Bonus Action: teleport up to 30 feet to an unoccupied space you can see. From level 3 you also have Resistance to all damage until the start of your next turn after teleporting.',
      },
      darkvision(60),
      feyAncestry,
      keenSenses,
      { id: 'necrotic-resistance', name: 'Necrotic Resistance', level: 1, text: 'You have Resistance to Necrotic damage.', grants: { resistances: ['necrotic'] } },
      trance,
    ],
  },
  {
    id: 'tabaxi',
    name: 'Tabaxi',
    source: 'mpmm2014',
    summary: `Curious cat-folk: climbing claws, keen senses and bursts of speed. ${NO_ASI}`,
    creatureType: 'Humanoid',
    sizes: ['small', 'medium'],
    speed: 30,
    features: [
      { id: 'climb-speed', name: 'Climb Speed', level: 1, text: 'You have a Climb Speed equal to your walking Speed.', grants: { senses: ['Climb Speed = Speed'] } },
      naturalWeapon('cats-claws', "Cat's Claws", 'claws', '1d6 Slashing'),
      { id: 'cats-talent', name: "Cat's Talent", level: 1, text: 'You have proficiency in Perception and Stealth.', grants: { skills: ['perception', 'stealth'] } },
      darkvision(60),
      {
        id: 'feline-agility',
        name: 'Feline Agility',
        level: 1,
        text: "When you move on your turn in combat, you can double your Speed until the end of the turn. You can't do it again until you move 0 feet on one of your turns.",
      },
    ],
  },
  {
    id: 'tortle',
    name: 'Tortle',
    source: 'mpmm2014',
    tags: ['defense'],
    summary: `Turtle-folk carrying their homes on their backs: a natural AC 17 shell and a defensive retreat. ${NO_ASI}`,
    creatureType: 'Humanoid',
    sizes: ['small', 'medium'],
    speed: 30,
    features: [
      naturalWeapon('claws', 'Claws', 'claws', '1d6 Slashing'),
      { id: 'hold-breath', name: 'Hold Breath', level: 1, text: 'You can hold your breath for up to 1 hour.' },
      {
        id: 'natural-armor',
        name: 'Natural Armor',
        level: 1,
        text: "Your shell gives you a base AC of 17 (DEX doesn't apply). You can't wear Light, Medium or Heavy armor, but a Shield adds its bonus.",
        grants: { unarmoredAc: { abilities: [], base: 17, noDex: true } },
      },
      {
        id: 'natures-intuition',
        name: "Nature's Intuition",
        level: 1,
        text: 'You gain proficiency in one of Animal Handling, Medicine, Nature, Perception, Stealth or Survival.',
        choices: [{ id: 'skill', kind: 'skill', count: 1, from: ['animalHandling', 'medicine', 'nature', 'perception', 'stealth', 'survival'] }],
      },
      {
        id: 'shell-defense',
        name: 'Shell Defense',
        level: 1,
        activation: 'action',
        text: "Action: withdraw into your shell. Until you emerge (Bonus Action) you have +4 AC and Advantage on STR and CON saves, but you are Prone, your Speed is 0 and can't rise, you have Disadvantage on DEX saves, you can't take Reactions, and your only possible action is the Bonus Action to emerge.",
      },
    ],
  },
  {
    id: 'triton',
    name: 'Triton',
    source: 'mpmm2014',
    summary: `Guardians of the ocean depths: amphibious, cold-resistant, with air and water magic. ${NO_ASI}`,
    creatureType: 'Humanoid',
    sizes: ['medium'],
    speed: 30,
    features: [
      { id: 'swim-speed', name: 'Swim Speed', level: 1, text: 'You have a Swim Speed equal to your walking Speed.', grants: { senses: ['Swim Speed = Speed'] } },
      { id: 'amphibious', name: 'Amphibious', level: 1, text: 'You can breathe air and water.', grants: { senses: ['Breathes water'] } },
      {
        id: 'control-air-and-water',
        name: 'Control Air and Water',
        level: 1,
        text: `You can cast Fog Cloud with this trait; from level 3 also Gust of Wind and from level 5 Water Walk. Each ${MPMM_CAST.toLowerCase()} INT, WIS or CHA is their casting ability.`,
        grants: { spells: [{ id: 'fog-cloud' }] },
        choices: [SPELL_ABILITY],
      },
      laterSpell('control-air-and-water', 'Control Air and Water', 3, 'gust-of-wind', 'Gust of Wind', MPMM_CAST),
      laterSpell('control-air-and-water', 'Control Air and Water', 5, 'water-walk', 'Water Walk', MPMM_CAST),
      darkvision(60),
      { id: 'emissary-of-the-sea', name: 'Emissary of the Sea', level: 1, text: 'You can communicate simple ideas to any Beast, Elemental or Monstrosity with a Swim Speed; it understands you, though you can’t understand it.' },
      { id: 'guardian-of-the-depths', name: 'Guardian of the Depths', level: 1, text: 'You have Resistance to Cold damage.', grants: { resistances: ['cold'] } },
    ],
  },
  {
    id: 'verdan',
    name: 'Verdan',
    source: 'aiAcq2014',
    summary: `Young, green goblinoid people (Acquisitions Incorporated) who grow from Small to Medium at level 5, with telepathy and strong wills. ${NO_ASI}`,
    creatureType: 'Humanoid',
    sizes: ['small'],
    speed: 30,
    features: [
      { id: 'growth-spurt', name: 'Growth Spurt', level: 5, text: 'At character level 5 you become Medium.' },
      { id: 'black-blood-healing', name: 'Black Blood Healing', level: 1, text: 'When you roll a 1 or 2 on a Hit Die spent at the end of a Short Rest, reroll it and use the new roll.' },
      {
        id: 'limited-telepathy',
        name: 'Limited Telepathy',
        level: 1,
        text: 'You can telepathically exchange simple ideas with any creature you can see within 30 feet that understands at least one language.',
        grants: { senses: ['Telepathy 30 ft (simple ideas)'] },
      },
      { id: 'persuasive', name: 'Persuasive', level: 1, text: 'You have proficiency in Persuasion.', grants: { skills: ['persuasion'] } },
      { id: 'telepathic-insight', name: 'Telepathic Insight', level: 1, text: 'You have Advantage on Wisdom and Charisma saving throws.' },
    ],
  },
];
