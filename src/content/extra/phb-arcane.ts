/**
 * Spellcaster subclasses from the Player's Handbook (2024) that the SRD lacks: Bard, Paladin,
 * Sorcerer and Wizard. Text is our own short summary of the rules.
 */
import { savantFeatures } from '../srd/classes/wizard';
import type { FeatureDef, SubclassDef } from '../types';

type SpellRow = [level: number, spells: [id: string, name: string][]];

/** Subclass spells: one visible feature at the first level listing every spell, hidden ones granting the later batches. */
function subclassSpells(sub: string, title: string, rows: SpellRow[]): FeatureDef[] {
  const list = rows.map(([level, spells]) => `Level ${level}: ${spells.map((s) => s[1]).join(', ')}.`).join(' ');
  return rows.map(([level, spells], i) => {
    const names = spells.map((s) => s[1]);
    const joined = names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}` : names[0];
    return {
      id: `${sub}-spells-${level}`,
      name: title,
      level,
      ...(i === 0 ? { text: `You always have these spells prepared once you reach the class level shown. ${list}` } : { hidden: true, text: `${joined} ${names.length > 1 ? 'are' : 'is'} always prepared.` }),
      grants: { spells: spells.map(([id]) => ({ id })) },
    };
  });
}

// ---------------------------------------------------------------------------------------------
// Bard

export const dance: SubclassDef = {
  id: 'dance',
  classId: 'bard',
  name: 'College of Dance',
  source: 'phb2024',
  summary: 'A bard who fights with graceful, unarmored footwork and moves allies across the battlefield.',
  features: [
    {
      id: 'dazzling-footwork',
      name: 'Dazzling Footwork',
      level: 3,
      text: 'While you wear no armor and carry no Shield: you have Advantage on Charisma (Performance) checks that involve dancing; your base AC is 10 + DEX modifier + CHA modifier; when you spend Bardic Inspiration as part of an action, Bonus Action or Reaction, you can also make one Unarmed Strike; and your Unarmed Strikes can use DEX and deal Bludgeoning damage equal to a roll of your Bardic Inspiration die + DEX modifier (without spending it).',
      grants: {
        unarmoredAc: { abilities: ['cha'], noShield: true },
        unarmed: { die: 'col:bardic-die', dex: true, unarmored: true },
        // Dance Virtuoso: a reminder with Performance checks (the sheet can't tell when one involves dancing).
        mods: [{ target: 'check', value: 0, skill: 'performance', advantage: true, vs: 'dancing', when: 'unarmored' }],
      },
    },
    {
      id: 'inspiring-movement',
      name: 'Inspiring Movement',
      level: 6,
      activation: 'reaction',
      text: 'When an enemy you can see ends its turn within 5 feet of you, take a Reaction and spend a Bardic Inspiration use to move up to half your Speed; one ally within 30 feet can then use its Reaction to move up to half its Speed. None of this movement provokes Opportunity Attacks.',
    },
    {
      id: 'tandem-footwork',
      name: 'Tandem Footwork',
      level: 6,
      roll: { dice: '1{col:bardic-die}', kind: 'other', label: 'Initiative bonus for you and allies within 30 ft' },
      text: "When you roll Initiative and aren't Incapacitated, you can spend a Bardic Inspiration use: roll the die, and you and each ally within 30 feet who can see or hear you add the roll to Initiative.",
    },
    {
      id: 'leading-evasion',
      name: 'Leading Evasion',
      level: 14,
      text: "When you make a DEX save to take half damage, you take no damage on a success and half on a failure. Creatures within 5 feet of you making the same save share this benefit. It doesn't work while you are Incapacitated.",
    },
  ],
};

export const glamour: SubclassDef = {
  id: 'glamour',
  classId: 'bard',
  name: 'College of Glamour',
  source: 'phb2024',
  summary: 'A bard touched by the Feywild whose beguiling presence charms, frightens and commands.',
  features: [
    {
      id: 'beguiling-magic',
      name: 'Beguiling Magic',
      level: 3,
      uses: { count: 1, recharge: 'long' },
      text: 'You always have Charm Person and Mirror Image prepared. Right after you cast an Enchantment or Illusion spell with a spell slot, a creature you can see within 60 feet makes a WIS save against your spell save DC or is Charmed or Frightened (your choice) for 1 minute, repeating the save at the end of each of its turns. Once per Long Rest, or restore it by spending a Bardic Inspiration use.',
      grants: { spells: [{ id: 'charm-person' }, { id: 'mirror-image' }] },
    },
    {
      id: 'mantle-of-inspiration',
      name: 'Mantle of Inspiration',
      level: 3,
      activation: 'bonus',
      text: 'As a Bonus Action, spend a Bardic Inspiration use and roll the die. Up to your CHA modifier (min 1) creatures within 60 feet each gain Temporary Hit Points equal to twice the roll and can use their Reaction to move up to their Speed without provoking Opportunity Attacks.',
    },
    {
      id: 'mantle-of-majesty',
      name: 'Mantle of Majesty',
      level: 6,
      activation: 'bonus',
      uses: { count: 1, recharge: 'long' },
      text: 'You always have Command prepared. As a Bonus Action, cast it without a slot and take on an unearthly majesty for 1 minute (as Concentration); during it you can cast Command as a Bonus Action without a slot, and creatures Charmed by you automatically fail the save. Once per Long Rest, or restore it by spending a level 3+ slot.',
      grants: { spells: [{ id: 'command' }] },
    },
    {
      id: 'unbreakable-majesty',
      name: 'Unbreakable Majesty',
      level: 14,
      activation: 'bonus',
      uses: { count: 1, recharge: 'short' },
      text: 'As a Bonus Action, take on a majestic presence for 1 minute or until Incapacitated. The first time each turn a creature hits you with an attack roll, it makes a CHA save against your spell save DC or the attack misses instead. Once per Short or Long Rest.',
    },
  ],
};

export const valor: SubclassDef = {
  id: 'valor',
  classId: 'bard',
  name: 'College of Valor',
  source: 'phb2024',
  summary: 'A bard who sings of heroes and fights beside them with martial weapons and battle magic.',
  features: [
    {
      id: 'combat-inspiration',
      name: 'Combat Inspiration',
      level: 3,
      text: 'A creature holding your Bardic Inspiration die can also use it to: add the roll to its AC with its Reaction when hit by an attack roll, possibly causing a miss; or add the roll to the damage right after it hits with an attack roll.',
    },
    {
      id: 'martial-training',
      name: 'Martial Training',
      level: 3,
      text: 'You gain proficiency with Martial weapons and training with Medium armor and Shields, and you can use a Simple or Martial weapon as a Spellcasting Focus.',
      grants: { weapons: ['martial'], armor: ['medium', 'shields'] },
    },
    {
      id: 'extra-attack',
      name: 'Extra Attack',
      level: 6,
      text: 'You can attack twice, instead of once, whenever you take the Attack action on your turn. You can replace one of those attacks with casting a cantrip that takes an action.',
    },
    {
      id: 'battle-magic',
      name: 'Battle Magic',
      level: 14,
      activation: 'bonus',
      text: 'After you cast a spell that takes an action, you can make one weapon attack as a Bonus Action.',
    },
  ],
};

// ---------------------------------------------------------------------------------------------
// Paladin

export const ancients: SubclassDef = {
  id: 'ancients',
  classId: 'paladin',
  name: 'Oath of the Ancients',
  source: 'phb2024',
  summary: 'Sworn to protect light, life and beauty; wields nature magic and shrugs off mortal decay.',
  features: [
    ...subclassSpells('ancients', 'Oath of the Ancients Spells', [
      [3, [['ensnaring-strike', 'Ensnaring Strike'], ['speak-with-animals', 'Speak with Animals']]],
      [5, [['misty-step', 'Misty Step'], ['moonbeam', 'Moonbeam']]],
      [9, [['plant-growth', 'Plant Growth'], ['protection-from-energy', 'Protection from Energy']]],
      [13, [['ice-storm', 'Ice Storm'], ['stoneskin', 'Stoneskin']]],
      [17, [['commune-with-nature', 'Commune with Nature'], ['tree-stride', 'Tree Stride']]],
    ]),
    {
      id: 'natures-wrath',
      name: "Nature's Wrath",
      level: 3,
      activation: 'action',
      text: 'As a Magic action, spend a Channel Divinity use to conjure spectral vines: each creature of your choice within 15 feet makes a STR save or is Restrained for 1 minute, repeating the save at the end of each of its turns.',
    },
    {
      id: 'aura-of-warding',
      name: 'Aura of Warding',
      level: 7,
      text: 'You and your allies have Resistance to Necrotic, Psychic and Radiant damage while in your Aura of Protection.',
      grants: { resistances: ['necrotic', 'psychic', 'radiant'] },
    },
    {
      id: 'undying-sentinel',
      name: 'Undying Sentinel',
      level: 15,
      uses: { count: 1, recharge: 'long' },
      roll: { dice: '{level}+{level}+{level}', kind: 'heal' },
      text: "When you drop to 0 HP and aren't killed outright, you can drop to 1 HP instead and then regain Hit Points equal to three times your Paladin level. Once per Long Rest. You also can't be aged magically and stop visibly aging.",
    },
    {
      id: 'elder-champion',
      name: 'Elder Champion',
      level: 20,
      activation: 'bonus',
      uses: { count: 1, recharge: 'long' },
      roll: { dice: '10', kind: 'heal', label: 'Start of your turn' },
      text: 'As a Bonus Action, become an ancient force of nature for 1 minute: enemies in your aura have Disadvantage on saves against your spells and Channel Divinity, you regain 10 HP at the start of each of your turns, and spells that take an action can be cast as a Bonus Action. Once per Long Rest, or restore it by spending a level 5 slot.',
    },
  ],
};

export const glory: SubclassDef = {
  id: 'glory',
  classId: 'paladin',
  name: 'Oath of Glory',
  source: 'phb2024',
  summary: 'Sworn to deeds worthy of legend; a peerless athlete who inspires and protects allies.',
  features: [
    ...subclassSpells('glory', 'Oath of Glory Spells', [
      [3, [['guiding-bolt', 'Guiding Bolt'], ['heroism', 'Heroism']]],
      [5, [['enhance-ability', 'Enhance Ability'], ['magic-weapon', 'Magic Weapon']]],
      [9, [['haste', 'Haste'], ['protection-from-energy', 'Protection from Energy']]],
      [13, [['compulsion', 'Compulsion'], ['freedom-of-movement', 'Freedom of Movement']]],
      [17, [['legend-lore', 'Legend Lore'], ['yolandes-regal-presence', "Yolande's Regal Presence"]]],
    ]),
    {
      id: 'inspiring-smite',
      name: 'Inspiring Smite',
      level: 3,
      roll: { dice: '2d8+{level}', kind: 'temp', label: 'Shared out' },
      text: 'Right after you cast Divine Smite, you can spend a Channel Divinity use to share out 2d8 + your Paladin level Temporary Hit Points among creatures of your choice within 30 feet, you included.',
    },
    {
      id: 'peerless-athlete',
      name: 'Peerless Athlete',
      level: 3,
      activation: 'bonus',
      text: 'As a Bonus Action, spend a Channel Divinity use: for 1 hour you have Advantage on Strength (Athletics) and Dexterity (Acrobatics) checks, and your Long and High Jumps go 10 feet farther (costing movement as normal).',
    },
    {
      id: 'aura-of-alacrity',
      name: 'Aura of Alacrity',
      level: 7,
      text: 'Your Speed increases by 10 feet. An ally who enters your Aura of Protection for the first time on a turn, or starts its turn there, gains 10 feet of Speed until the end of its next turn.',
      grants: { speed: 10 },
    },
    {
      id: 'glorious-defense',
      name: 'Glorious Defense',
      level: 15,
      activation: 'reaction',
      uses: { count: 'mod:cha', recharge: 'long' },
      text: 'When you or a creature you can see within 10 feet is hit by an attack roll, take a Reaction to add your CHA modifier (min +1) to the target’s AC against it. If the attack then misses, you can make one weapon attack against the attacker as part of this Reaction, if it is in range.',
    },
    {
      id: 'living-legend',
      name: 'Living Legend',
      level: 20,
      activation: 'bonus',
      uses: { count: 1, recharge: 'long' },
      text: 'As a Bonus Action, become legendary for 10 minutes: Advantage on Charisma checks; once per turn when you miss with a weapon attack you can hit instead; and when you fail a save you can use your Reaction to reroll it. Once per Long Rest, or restore it by spending a level 5 slot.',
    },
  ],
};

export const vengeance: SubclassDef = {
  id: 'vengeance',
  classId: 'paladin',
  name: 'Oath of Vengeance',
  source: 'phb2024',
  summary: 'Sworn to punish grievous wrongdoing; hunts down a chosen foe relentlessly.',
  features: [
    ...subclassSpells('vengeance', 'Oath of Vengeance Spells', [
      [3, [['bane', 'Bane'], ['hunters-mark', "Hunter's Mark"]]],
      [5, [['hold-person', 'Hold Person'], ['misty-step', 'Misty Step']]],
      [9, [['haste', 'Haste'], ['protection-from-energy', 'Protection from Energy']]],
      [13, [['banishment', 'Banishment'], ['dimension-door', 'Dimension Door']]],
      [17, [['hold-monster', 'Hold Monster'], ['scrying', 'Scrying']]],
    ]),
    {
      id: 'vow-of-enmity',
      name: 'Vow of Enmity',
      level: 3,
      text: 'When you take the Attack action, you can spend a Channel Divinity use to swear vengeance on a creature you can see within 30 feet: you have Advantage on attacks against it for 1 minute or until you use this again. If it drops to 0 HP first, you can move the vow to another creature within 30 feet (no action).',
    },
    {
      id: 'relentless-avenger',
      name: 'Relentless Avenger',
      level: 7,
      text: 'When you hit with an Opportunity Attack, you can reduce the target’s Speed to 0 until the end of the turn and then move up to half your Speed as part of the same Reaction, without provoking Opportunity Attacks.',
    },
    {
      id: 'soul-of-vengeance',
      name: 'Soul of Vengeance',
      level: 15,
      activation: 'reaction',
      text: 'Right after the target of your Vow of Enmity makes an attack roll, hit or miss, you can take a Reaction to make a melee attack against it if it is within reach.',
    },
    {
      id: 'avenging-angel',
      name: 'Avenging Angel',
      level: 20,
      activation: 'bonus',
      uses: { count: 1, recharge: 'long' },
      text: 'As a Bonus Action, transform for 10 minutes: you gain a Fly Speed of 60 feet and can hover, and each enemy that starts its turn in your Aura of Protection makes a WIS save against your spell save DC or is Frightened for 1 minute or until it takes damage; attacks against it have Advantage. Once per Long Rest, or restore it by spending a level 5 slot.',
    },
  ],
};

// ---------------------------------------------------------------------------------------------
// Sorcerer

export const aberrant: SubclassDef = {
  id: 'aberrant',
  classId: 'sorcerer',
  name: 'Aberrant Sorcery',
  source: 'phb2024',
  summary: 'Power from an alien influence: telepathy, psionic spells and a body that can warp itself.',
  features: [
    ...subclassSpells('aberrant', 'Psionic Spells', [
      [
        3,
        [
          ['arms-of-hadar', 'Arms of Hadar'],
          ['calm-emotions', 'Calm Emotions'],
          ['detect-thoughts', 'Detect Thoughts'],
          ['dissonant-whispers', 'Dissonant Whispers'],
          ['mind-sliver', 'Mind Sliver'],
        ],
      ],
      [5, [['hunger-of-hadar', 'Hunger of Hadar'], ['sending', 'Sending']]],
      [7, [['black-tentacles', 'Black Tentacles'], ['summon-aberration', 'Summon Aberration']]],
      [9, [['telepathic-bond', 'Telepathic Bond'], ['telekinesis', 'Telekinesis']]],
    ]),
    {
      id: 'telepathic-speech',
      name: 'Telepathic Speech',
      level: 3,
      activation: 'bonus',
      text: 'As a Bonus Action, link minds with a creature you can see within 30 feet for a number of minutes equal to your Sorcerer level. You can speak telepathically while within a number of miles equal to your CHA modifier (min 1), using a language the other knows. Linking with another creature ends the previous link.',
    },
    {
      id: 'psionic-sorcery',
      name: 'Psionic Sorcery',
      level: 6,
      text: 'You can cast a level 1+ Psionic Spell by spending Sorcery Points equal to its level instead of a slot. Cast that way, it needs no Verbal or Somatic components, and no Material ones unless they are consumed or have a cost.',
    },
    {
      id: 'psychic-defenses',
      name: 'Psychic Defenses',
      level: 6,
      text: 'You have Resistance to Psychic damage, and Advantage on saves to avoid or end the Charmed and Frightened conditions.',
      grants: { resistances: ['psychic'], mods: [{ target: 'save', value: 0, advantage: true, vs: 'charmed' }, { target: 'save', value: 0, advantage: true, vs: 'frightened' }] },
    },
    {
      id: 'revelation-in-flesh',
      name: 'Revelation in Flesh',
      level: 14,
      activation: 'bonus',
      text: 'As a Bonus Action, spend 1+ Sorcery Points to transform for 10 minutes, gaining one benefit per point: a Swim Speed of twice your Speed and water breathing; a Fly Speed equal to your Speed with hover; seeing Invisible creatures within 60 feet not behind Total Cover; or squeezing through 1-inch gaps and spending 5 feet of movement to escape nonmagical restraints or a grapple.',
    },
    {
      id: 'warping-implosion',
      name: 'Warping Implosion',
      level: 18,
      activation: 'action',
      uses: { count: 1, recharge: 'long' },
      roll: { dice: '3d10', kind: 'damage', label: 'Force' },
      text: 'As a Magic action, teleport up to 120 feet to an unoccupied space you can see. Each creature within 30 feet of where you left makes a STR save against your spell save DC, taking 3d10 Force damage and being pulled toward that space on a failure, or half damage only on a success. Once per Long Rest, or restore it by spending 5 Sorcery Points.',
    },
  ],
};

export const clockwork: SubclassDef = {
  id: 'clockwork',
  classId: 'sorcerer',
  name: 'Clockwork Sorcery',
  source: 'phb2024',
  summary: 'Magic of cosmic order: cancelling luck, warding allies and imposing perfect balance.',
  features: [
    ...subclassSpells('clockwork', 'Clockwork Spells', [
      [3, [['aid', 'Aid'], ['alarm', 'Alarm'], ['lesser-restoration', 'Lesser Restoration'], ['protection-from-evil-and-good', 'Protection from Evil and Good']]],
      [5, [['dispel-magic', 'Dispel Magic'], ['protection-from-energy', 'Protection from Energy']]],
      [7, [['freedom-of-movement', 'Freedom of Movement'], ['summon-construct', 'Summon Construct']]],
      [9, [['greater-restoration', 'Greater Restoration'], ['wall-of-force', 'Wall of Force']]],
    ]),
    {
      id: 'restore-balance',
      name: 'Restore Balance',
      level: 3,
      activation: 'reaction',
      uses: { count: 'mod:cha', recharge: 'long' },
      text: 'When a creature you can see within 60 feet is about to roll a d20 with Advantage or Disadvantage, take a Reaction to cancel both for that roll.',
    },
    {
      id: 'bastion-of-law',
      name: 'Bastion of Law',
      level: 6,
      activation: 'action',
      text: 'As a Magic action, spend 1 to 5 Sorcery Points to ward yourself or a creature you can see within 30 feet with that many d8s. When the warded creature takes damage, it can spend any of the dice, rolling them to reduce the damage by the total. The ward lasts until your next Long Rest or until you use this again.',
    },
    {
      id: 'trance-of-order',
      name: 'Trance of Order',
      level: 14,
      activation: 'bonus',
      uses: { count: 1, recharge: 'long' },
      text: "As a Bonus Action, enter a trance for 1 minute: attack rolls against you can't have Advantage, and you can treat a d20 roll of 9 or lower on your D20 Tests as a 10. Once per Long Rest, or restore it by spending 5 Sorcery Points.",
    },
    {
      id: 'clockwork-cavalcade',
      name: 'Clockwork Cavalcade',
      level: 18,
      activation: 'action',
      uses: { count: 1, recharge: 'long' },
      text: 'As a Magic action, fill a 30-foot Cube from you with spirits of order: restore up to 100 HP divided among creatures of your choice in it, repair damaged objects fully inside it, and end spells of level 6 or lower on creatures and objects of your choice in it. Once per Long Rest, or restore it by spending 7 Sorcery Points.',
    },
  ],
};

export const wildMagic: SubclassDef = {
  id: 'wild-magic',
  classId: 'sorcerer',
  name: 'Wild Magic Sorcery',
  source: 'phb2024',
  summary: 'Chaotic innate magic that can surge unpredictably and bend luck itself.',
  features: [
    {
      id: 'wild-magic-surge',
      name: 'Wild Magic Surge',
      level: 3,
      text: 'Once per turn, right after you cast a Sorcerer spell with a spell slot, you can roll a d20; on a 20, roll on the Wild Magic Surge table. A surge that is a spell is too wild for Metamagic.',
    },
    {
      id: 'tides-of-chaos',
      name: 'Tides of Chaos',
      level: 3,
      uses: { count: 1, recharge: 'long' },
      text: 'Gain Advantage on one D20 Test before you roll. Until you regain this after a Long Rest, casting a Sorcerer spell with a spell slot automatically triggers a Wild Magic Surge roll and restores the use.',
    },
    {
      id: 'bend-luck',
      name: 'Bend Luck',
      level: 6,
      activation: 'reaction',
      roll: { dice: '1d4', kind: 'other', label: 'Add or subtract' },
      text: 'Right after another creature you can see rolls the d20 for a D20 Test, take a Reaction and spend 1 Sorcery Point to roll 1d4 and add it to or subtract it from the roll.',
    },
    {
      id: 'controlled-chaos',
      name: 'Controlled Chaos',
      level: 14,
      text: 'Whenever you roll on the Wild Magic Surge table, you can roll twice and use either result.',
    },
    {
      id: 'tamed-surge',
      name: 'Tamed Surge',
      level: 18,
      uses: { count: 1, recharge: 'long' },
      text: 'Right after you cast a Sorcerer spell with a spell slot, you can pick any effect from the Wild Magic Surge table except the last row instead of rolling, making any rolls it calls for. Once per Long Rest.',
    },
  ],
};

// ---------------------------------------------------------------------------------------------
// Wizard

export const abjurer: SubclassDef = {
  id: 'abjurer',
  classId: 'wizard',
  name: 'Abjurer',
  source: 'phb2024',
  summary: 'A specialist in protective magic who shields self and allies with an arcane ward and breaks enemy spells.',
  features: [
    ...savantFeatures('abjuration', 'Abjuration'),
    {
      id: 'arcane-ward',
      name: 'Arcane Ward',
      level: 3,
      // The ward's Hit Points: spend them as it absorbs damage.
      uses: { count: 'f:2*level+int', recharge: 'long', pool: 'points' },
      text: 'When you cast an Abjuration spell with a slot, you can create a ward on yourself until your next Long Rest, with HP equal to twice your Wizard level + INT modifier. It takes damage for you (after your Resistances and Vulnerabilities). Casting an Abjuration spell with a slot restores HP equal to twice the slot level, or you can spend a slot as a Bonus Action to do the same. Once created, you can’t create it again until a Long Rest.',
    },
    {
      id: 'projected-ward',
      name: 'Projected Ward',
      level: 6,
      activation: 'reaction',
      text: 'When a creature you can see within 30 feet takes damage, take a Reaction to have your Arcane Ward absorb it; the creature takes anything left over.',
    },
    {
      id: 'spell-breaker',
      name: 'Spell Breaker',
      level: 10,
      text: "You always have Counterspell and Dispel Magic prepared. You can cast Dispel Magic as a Bonus Action and add your Proficiency Bonus to its check. If either spell fails to stop a spell, its slot isn't expended.",
      grants: { spells: [{ id: 'counterspell' }, { id: 'dispel-magic' }] },
    },
    {
      id: 'spell-resistance',
      name: 'Spell Resistance',
      level: 14,
      text: 'You have Advantage on saving throws against spells and Resistance to the damage of spells.',
      grants: { mods: [{ target: 'save', value: 0, advantage: true, vs: 'spells' }] },
    },
  ],
};

export const diviner: SubclassDef = {
  id: 'diviner',
  classId: 'wizard',
  name: 'Diviner',
  source: 'phb2024',
  summary: 'A specialist in Divination who glimpses the future and bends rolls to match it.',
  features: [
    ...savantFeatures('divination', 'Divination'),
    {
      id: 'portent',
      name: 'Portent',
      level: 3,
      text: 'After each Long Rest, roll two d20s and record them. Before you or a creature you can see makes a D20 Test, you can replace the roll with one of these numbers, once per turn. Each number works once; unused ones are lost at your next Long Rest.',
    },
    {
      id: 'expert-divination',
      name: 'Expert Divination',
      level: 6,
      text: 'When you cast a Divination spell with a level 2+ slot, you regain one expended slot of a lower level, no higher than level 5.',
    },
    {
      id: 'the-third-eye',
      name: 'The Third Eye',
      level: 10,
      activation: 'bonus',
      uses: { count: 1, recharge: 'short' },
      text: 'As a Bonus Action, gain one benefit until you start a Short or Long Rest: Darkvision 120 feet; the ability to read any language; or casting See Invisibility without a slot. Once per Short or Long Rest.',
    },
    {
      id: 'greater-portent',
      name: 'Greater Portent',
      level: 14,
      text: 'You roll three d20s for Portent instead of two.',
    },
  ],
};

export const illusionist: SubclassDef = {
  id: 'illusionist',
  classId: 'wizard',
  name: 'Illusionist',
  source: 'phb2024',
  summary: 'A specialist in Illusion whose phantasms can summon creatures and even become real.',
  features: [
    ...savantFeatures('illusion', 'Illusion'),
    {
      id: 'improved-illusions',
      name: 'Improved Illusions',
      level: 3,
      text: 'Your Illusion spells need no Verbal components, and those with a range of 10+ feet gain 60 feet of range. You know Minor Illusion (or another Wizard cantrip if you already know it) without it counting against your cantrips; you can cast it as a Bonus Action and create both a sound and an image with one casting.',
      grants: { spells: [{ id: 'minor-illusion' }] },
    },
    {
      id: 'phantasmal-creatures',
      name: 'Phantasmal Creatures',
      level: 6,
      text: 'You always have Summon Beast and Summon Fey prepared and can make either an Illusion spell, so the creature looks spectral. You can cast each Illusion version once per Long Rest without a slot, but then the creature has half its Hit Points.',
      grants: { spells: [{ id: 'summon-beast', free: 1, recharge: 'long' }, { id: 'summon-fey', free: 1, recharge: 'long' }] },
    },
    {
      id: 'illusory-self',
      name: 'Illusory Self',
      level: 10,
      activation: 'reaction',
      uses: { count: 1, recharge: 'short' },
      text: 'When a creature hits you with an attack roll, take a Reaction to place an illusory double in the way: the attack misses. Once per Short or Long Rest, or restore it by spending a level 2+ slot.',
    },
    {
      id: 'illusory-reality',
      name: 'Illusory Reality',
      level: 14,
      activation: 'bonus',
      text: "When you cast an Illusion spell with a slot, you can make one inanimate, nonmagical object in the illusion real (on your turn, as a Bonus Action, while the spell lasts). It stays real for 1 minute and can't deal damage or cause conditions.",
    },
  ],
};

export const PHB_ARCANE_SUBCLASSES: SubclassDef[] = [
  dance,
  glamour,
  valor,
  ancients,
  glory,
  vengeance,
  aberrant,
  clockwork,
  wildMagic,
  abjurer,
  diviner,
  illusionist,
];
