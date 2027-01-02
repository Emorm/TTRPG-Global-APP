/**
 * 2014 subclasses for Sorcerer, Warlock, Wizard and Artificer, adapted to the 2024 classes. Feature
 * levels follow the 2014 books (Sorcerer and Warlock at 1, Wizard at 2, Artificer at 3); the engine
 * moves anything below the class's subclass level up to it. Subclasses reprinted or renamed in 2024
 * carry "(2014)" in the name and a "-2014" id. Pyromancy is from Plane Shift: Kaladesh (unofficial).
 * Text is our own short summary of the rules.
 */
import type { FeatureDef, OptionDef, SubclassDef } from '../types';
import type { DamageType } from '../../rules/types';

type SpellRow = [number, [string, string][]];

function joinNames(names: string[]): string {
  return names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}` : names[0];
}

/**
 * Subclass spells you always have (known or prepared, not counted against your spells): one visible
 * feature at the first level, hidden ones later.
 */
function subclassSpells(sub: string, title: string, intro: string, rows: SpellRow[]): FeatureDef[] {
  const list = rows.map(([level, spells]) => `Level ${level}: ${spells.map((s) => s[1]).join(', ')}.`).join(' ');
  return rows.map(([level, spells], i) => {
    const names = spells.map((s) => s[1]);
    return {
      id: `${sub}-spells-${level}`,
      name: title,
      level,
      ...(i === 0 ? { text: `${intro} ${list}` } : { hidden: true, text: `${joinNames(names)} ${names.length > 1 ? 'are' : 'is'} always prepared.` }),
      grants: { spells: spells.map(([id]) => ({ id })) },
    };
  });
}

/** Warlock patron expanded spell list: added to the Warlock list, not prepared automatically. */
function expandedList(sub: string, rows: [number, [string, string][]][], note = ''): FeatureDef {
  const list = rows.map(([level, spells]) => `${level}: ${spells.map((s) => s[1]).join(', ')}.`).join(' ');
  return {
    id: `${sub}-expanded-spells`,
    name: 'Expanded Spell List',
    level: 1,
    text: `These spells join the Warlock spell list for you (by spell level); you still have to learn them. ${list}${note ? ` ${note}` : ''}`,
    grants: { listSpells: rows.flatMap(([, spells]) => spells.map(([id]) => id)) },
  };
}

const SORCERER_SPELLS_INTRO = "You learn these spells at the Sorcerer level shown; they count as Sorcerer spells but not against your spells known.";
const ARTIFICER_SPELLS_INTRO = "From Artificer level 3 you always have these spells prepared at the level shown; they count as Artificer spells but not against your prepared spells.";
const SAVANT = (school: string): FeatureDef => ({
  id: `${school.toLowerCase()}-savant`,
  name: `${school} Savant`,
  level: 2,
  text: `Copying a ${school} spell into your spellbook takes half the usual gold and time.`,
});

// ---------------------------------------------------------------------------------------------
// Sorcerer

const aberrantMind: SubclassDef = {
  id: 'aberrant-mind-2014',
  classId: 'sorcerer',
  name: 'Aberrant Mind (2014)',
  source: 'tce2014',
  summary: 'An alien psionic touch: telepathy, mind-bending spells cast silently with sorcery points, and a body that warps at will (2014).',
  features: [
    ...subclassSpells('aberrant-mind', 'Psionic Spells', `${SORCERER_SPELLS_INTRO} When you gain a Sorcerer level you can swap one of them for a Divination or Enchantment spell of the same level from the Sorcerer, Warlock or Wizard list.`, [
      [1, [['arms-of-hadar', 'Arms of Hadar'], ['dissonant-whispers', 'Dissonant Whispers'], ['mind-sliver', 'Mind Sliver']]],
      [3, [['calm-emotions', 'Calm Emotions'], ['detect-thoughts', 'Detect Thoughts']]],
      [5, [['hunger-of-hadar', 'Hunger of Hadar'], ['sending', 'Sending']]],
      [7, [['black-tentacles', "Evard's Black Tentacles"], ['summon-aberration', 'Summon Aberration']]],
      [9, [['telepathic-bond', "Rary's Telepathic Bond"], ['telekinesis', 'Telekinesis']]],
    ]),
    {
      id: 'telepathic-speech',
      name: 'Telepathic Speech',
      level: 1,
      activation: 'bonus',
      text: 'Bonus Action: link minds with a creature you can see within 30 feet. You can talk telepathically (in a language you both know) while within a number of miles equal to your CHA modifier (min 1), for minutes equal to your Sorcerer level. It ends if you are Incapacitated, die or link someone else.',
    },
    {
      id: 'psionic-sorcery',
      name: 'Psionic Sorcery',
      level: 6,
      text: 'You can cast a level 1+ spell from your Psionic Spells by spending sorcery points equal to its level instead of a slot. Cast that way, it needs no Verbal or Somatic components, and no Material ones unless they are consumed.',
    },
    {
      id: 'psychic-defenses',
      name: 'Psychic Defenses',
      level: 6,
      text: 'You have Resistance to Psychic damage and Advantage on saves against being Charmed or Frightened.',
      grants: { resistances: ['psychic'], mods: [{ target: 'save', value: 0, advantage: true, vs: 'charmed' }, { target: 'save', value: 0, advantage: true, vs: 'frightened' }] },
    },
    {
      id: 'revelation-in-flesh',
      cost: { feature: 'font-of-magic', amount: 1 },
      name: 'Revelation in Flesh',
      level: 14,
      activation: 'bonus',
      text: 'Bonus Action: spend 1+ sorcery points to transform for 10 minutes, gaining one benefit per point: see Invisible creatures within 60 feet not behind total cover; Fly Speed equal to your Speed and hover; Swim Speed of twice your Speed and breathe water; or you and your gear turn slimy, so you squeeze through 1-inch gaps and can spend 5 feet of movement to escape nonmagical restraints or a grapple.',
    },
    {
      id: 'warping-implosion',
      name: 'Warping Implosion',
      level: 18,
      activation: 'action',
      uses: { count: 1, recharge: 'long' },
      text: 'Action: teleport to an unoccupied space you can see within 120 feet. Each creature within 30 feet of the space you left makes a STR save against your spell DC: 3d10 Force and pulled as close as possible to that space on a failure, half damage and no pull on a success. Once per Long Rest, or spend 5 sorcery points to use it again.',
    },
  ],
};

const clockworkSoul: SubclassDef = {
  id: 'clockwork-soul-2014',
  classId: 'sorcerer',
  name: 'Clockwork Soul (2014)',
  source: 'tce2014',
  summary: 'Magic from the perfect order of Mechanus: cancelling luck, warding allies and repairing the world (2014).',
  features: [
    ...subclassSpells('clockwork-soul', 'Clockwork Magic', `${SORCERER_SPELLS_INTRO} When you gain a Sorcerer level you can swap one of them for an Abjuration or Transmutation spell of the same level from the Sorcerer, Warlock or Wizard list.`, [
      [1, [['alarm', 'Alarm'], ['protection-from-evil-and-good', 'Protection from Evil and Good']]],
      [3, [['aid', 'Aid'], ['lesser-restoration', 'Lesser Restoration']]],
      [5, [['dispel-magic', 'Dispel Magic'], ['protection-from-energy', 'Protection from Energy']]],
      [7, [['freedom-of-movement', 'Freedom of Movement'], ['summon-construct', 'Summon Construct']]],
      [9, [['greater-restoration', 'Greater Restoration'], ['wall-of-force', 'Wall of Force']]],
    ]),
    {
      id: 'restore-balance',
      name: 'Restore Balance',
      level: 1,
      activation: 'reaction',
      uses: { count: 'pb', recharge: 'long' },
      text: 'Reaction: when a creature you can see within 60 feet is about to roll a d20 with Advantage or Disadvantage, cancel both for that roll.',
    },
    {
      id: 'bastion-of-law',
      cost: { feature: 'font-of-magic', amount: 1 }, roll: { dice: '1d8', kind: 'other', label: 'Ward die' },
      name: 'Bastion of Law',
      level: 6,
      activation: 'action',
      text: 'Action: spend 1–5 sorcery points to ward yourself or a creature you can see within 30 feet with that many d8s. When the warded creature takes damage, it can roll any number of the dice and reduce the damage by the total. The ward lasts until you finish a Long Rest or use this again.',
    },
    {
      id: 'trance-of-order',
      name: 'Trance of Order',
      level: 14,
      activation: 'bonus',
      uses: { count: 1, recharge: 'long' },
      text: 'Bonus Action: for 1 minute, attack rolls against you can\'t have Advantage, and you treat any d20 roll of 9 or lower on your attack rolls, ability checks and saves as a 10. Once per Long Rest, or spend 5 sorcery points to use it again.',
    },
    {
      id: 'clockwork-cavalcade',
      name: 'Clockwork Cavalcade',
      level: 18,
      activation: 'action',
      uses: { count: 1, recharge: 'long' },
      text: 'Action: spirits of order fill a 30-foot cube from you. They restore up to 100 HP split among creatures of your choice in it, fully repair damaged objects entirely inside, and end every spell of level 6 or lower on creatures and objects you choose there. Once per Long Rest, or spend 7 sorcery points to use it again.',
    },
  ],
};

const DRAGONS: [string, string][] = [
  ['Black', 'Acid'], ['Blue', 'Lightning'], ['Brass', 'Fire'], ['Bronze', 'Lightning'], ['Copper', 'Acid'],
  ['Gold', 'Fire'], ['Green', 'Poison'], ['Red', 'Fire'], ['Silver', 'Cold'], ['White', 'Cold'],
];

const draconicBloodline: SubclassDef = {
  id: 'draconic-bloodline-2014',
  classId: 'sorcerer',
  name: 'Draconic Bloodline (2014)',
  source: 'phb2014',
  summary: 'Dragon blood in your veins: scales, elemental power and, in time, wings and a dreadful presence (2014).',
  features: [
    {
      id: 'dragon-ancestor',
      name: 'Dragon Ancestor',
      level: 1,
      text: "Pick a kind of dragon as your ancestor; its damage type is used by later features. You speak, read and write Draconic, and your Proficiency Bonus is doubled on CHA checks made to deal with dragons (if it applies).",
      grants: { languages: ['Draconic'] },
      choices: [
        {
          id: 'ancestor',
          kind: 'option',
          count: 1,
          label: 'Dragon ancestor',
          // Elemental Affinity (level 6): CHA modifier on one damage roll of a spell of this type.
          options: DRAGONS.map(([color, type]) => ({
            id: color.toLowerCase(),
            name: `${color} (${type})`,
            text: `Your draconic damage type is ${type}.`,
            grants: { atLevel: [{ level: 6, grants: { spellBonus: { label: 'Elemental Affinity', damage: { ability: 'cha' as const, types: [type.toLowerCase() as DamageType], once: true } } } }] },
          })),
        },
      ],
    },
    {
      id: 'draconic-resilience',
      name: 'Draconic Resilience',
      level: 1,
      text: 'Your HP maximum rises by 1 per Sorcerer level. While you wear no armor, your AC is 13 + your DEX modifier.',
      grants: { hpPerLevel: 1, unarmoredAc: { abilities: [], base: 13 } },
    },
    {
      id: 'elemental-affinity',
      name: 'Elemental Affinity',
      level: 6,
      text: "When you cast a spell that deals your ancestry's damage type, add your CHA modifier to one damage roll of it, and you can spend 1 sorcery point to gain Resistance to that type for 1 hour.",
    },
    {
      id: 'dragon-wings',
      name: 'Dragon Wings',
      level: 14,
      activation: 'bonus',
      text: 'Bonus Action: sprout dragon wings, gaining a Fly Speed equal to your current Speed until you dismiss them as a Bonus Action. Not while wearing armor not made for them; ordinary clothing may tear.',
    },
    {
      id: 'draconic-presence',
      cost: { feature: 'font-of-magic', amount: 5 },
      name: 'Draconic Presence',
      level: 18,
      activation: 'action',
      text: 'Action, 5 sorcery points: radiate an aura of awe or fear 60 feet out for 1 minute (Concentration, as with a spell). A hostile creature starting its turn in it makes a WIS save or is Charmed (awe) or Frightened (fear) until the aura ends; a creature that succeeds is immune for 24 hours.',
    },
  ],
};

const AFFINITIES: [string, string, string][] = [
  ['good', 'Good', 'cure-wounds'],
  ['evil', 'Evil', 'inflict-wounds'],
  ['law', 'Law', 'bless'],
  ['chaos', 'Chaos', 'bane'],
  ['neutrality', 'Neutrality', 'protection-from-evil-and-good'],
];
const AFFINITY_SPELL_NAMES: Record<string, string> = {
  'cure-wounds': 'Cure Wounds',
  'inflict-wounds': 'Inflict Wounds',
  bless: 'Bless',
  bane: 'Bane',
  'protection-from-evil-and-good': 'Protection from Evil and Good',
};

const divineSoul: SubclassDef = {
  id: 'divine-soul',
  classId: 'sorcerer',
  name: 'Divine Soul',
  source: 'xge2014',
  summary: 'A sorcerer with a spark of the divine who learns Cleric spells, bends fate and grows angelic wings.',
  features: [
    {
      id: 'divine-magic',
      name: 'Divine Magic',
      level: 1,
      text: 'Whenever you learn a Sorcerer cantrip or spell, you can pick it from the Cleric list instead; it becomes a Sorcerer spell for you. Choose an affinity for your divine power; you learn its spell, which does not count against your spells known (if you replace it, use a Cleric spell). Good: Cure Wounds. Evil: Inflict Wounds. Law: Bless. Chaos: Bane. Neutrality: Protection from Evil and Good.',
      grants: { spellLists: ['cleric'] },
      choices: [
        {
          id: 'affinity',
          kind: 'option',
          count: 1,
          label: 'Divine affinity',
          options: AFFINITIES.map(([id, name, spell]) => ({
            id,
            name,
            text: `You learn ${AFFINITY_SPELL_NAMES[spell]}. Your Angelic Form wings look like ${id === 'good' || id === 'law' ? 'an eagle\u2019s' : id === 'neutrality' ? 'a dragonfly\u2019s' : 'a bat\u2019s'}.`,
            grants: { spells: [{ id: spell }] },
          })),
        },
      ],
    },
    {
      id: 'favored-by-the-gods',
      roll: { dice: '2d4', kind: 'other', label: 'Add to the roll' },
      name: 'Favored by the Gods',
      level: 1,
      uses: { count: 1, recharge: 'short' },
      text: 'When you fail a saving throw or miss with an attack roll, roll 2d4 and add it to the total, possibly changing the result. Once per Short or Long Rest.',
    },
    {
      id: 'empowered-healing',
      name: 'Empowered Healing',
      level: 6,
      text: 'When you or an ally within 5 feet rolls dice for the HP a spell restores, you can spend 1 sorcery point to reroll any of those dice once, unless you are Incapacitated. Once per turn.',
    },
    {
      id: 'angelic-form',
      name: 'Angelic Form',
      level: 14,
      activation: 'bonus',
      text: 'Bonus Action: spectral wings appear, giving you a Fly Speed of 30 feet until you are Incapacitated, die or dismiss them as a Bonus Action.',
    },
    {
      id: 'unearthly-recovery',
      name: 'Unearthly Recovery',
      level: 18,
      activation: 'bonus',
      uses: { count: 1, recharge: 'long' },
      text: 'Bonus Action while you have fewer than half your HP: regain HP equal to half your HP maximum. Once per Long Rest.',
    },
  ],
};

const lunarSorcery: SubclassDef = {
  id: 'lunar-sorcery',
  classId: 'sorcerer',
  name: 'Lunar Sorcery',
  source: 'dsdq2014',
  summary: 'Moon-touched magic that shifts between full, new and crescent phases, each with its own spells and boons.',
  features: [
    ...subclassSpells('lunar-sorcery', 'Lunar Embodiment', `${SORCERER_SPELLS_INTRO} When you finish a Long Rest, pick a phase: Full Moon, New Moon or Crescent Moon. While in it, you can cast that phase's level 1 spell once without a slot (once per Long Rest). Full Moon: Shield, Lesser Restoration, Dispel Magic, Death Ward, Rary's Telepathic Bond. New Moon: Ray of Sickness, Blindness/Deafness, Vampiric Touch, Confusion, Hold Monster. Crescent Moon: Color Spray, Alter Self, Phantom Steed, Hallucinatory Terrain, Mislead.`, [
      [1, [['shield', 'Shield'], ['ray-of-sickness', 'Ray of Sickness'], ['color-spray', 'Color Spray']]],
      [3, [['lesser-restoration', 'Lesser Restoration'], ['blindness-deafness', 'Blindness/Deafness'], ['alter-self', 'Alter Self']]],
      [5, [['dispel-magic', 'Dispel Magic'], ['vampiric-touch', 'Vampiric Touch'], ['phantom-steed', 'Phantom Steed']]],
      [7, [['death-ward', 'Death Ward'], ['confusion', 'Confusion'], ['hallucinatory-terrain', 'Hallucinatory Terrain']]],
      [9, [['telepathic-bond', "Rary's Telepathic Bond"], ['hold-monster', 'Hold Monster'], ['mislead', 'Mislead']]],
    ]),
    {
      id: 'moon-fire',
      name: 'Moon Fire',
      level: 1,
      text: 'You know Sacred Flame (it does not count against your cantrips). When you cast it, you can target two creatures within range that are within 5 feet of each other instead of one.',
      grants: { spells: [{ id: 'sacred-flame', ability: 'cha' }] },
    },
    {
      id: 'lunar-boons',
      name: 'Lunar Boons',
      level: 6,
      uses: { count: 'pb', recharge: 'long' },
      text: 'When you use Metamagic on a spell of a school tied to your current phase, you can lower its sorcery point cost by 1 (min 0). Full Moon: Abjuration and Divination. New Moon: Enchantment and Necromancy. Crescent Moon: Illusion and Transmutation.',
    },
    {
      id: 'waxing-and-waning',
      cost: { feature: 'font-of-magic', amount: 1 },
      name: 'Waxing and Waning',
      level: 6,
      activation: 'bonus',
      text: "Bonus Action, 1 sorcery point: switch to another phase. You can now cast each phase's level 1 spell once per Long Rest without a slot, as long as you are in that phase when you cast it.",
    },
    {
      id: 'lunar-empowerment',
      name: 'Lunar Empowerment',
      level: 14,
      text: 'Your phase grants a lasting boon. Full Moon: as a Bonus Action you shed (or douse) bright light 10 feet and dim light 10 more; you and creatures you choose in the bright light have Advantage on Investigation and Perception checks. New Moon: Advantage on Stealth checks, and attacks against you have Disadvantage while you are entirely in darkness. Crescent Moon: Resistance to Necrotic and Radiant damage.',
    },
    {
      id: 'lunar-phenomenon',
      name: 'Lunar Phenomenon',
      level: 18,
      activation: 'bonus',
      text: "Bonus Action (or as part of switching phase with Waxing and Waning): unleash your phase's power. Full Moon: creatures you choose within 30 feet make a CON save or are Blinded until the end of their next turn, and one creature you choose there regains 3d8 HP. New Moon: creatures you choose within 30 feet make a DEX save or take 3d10 Necrotic and have Speed 0 until the end of their next turn; you turn Invisible until the end of your next turn or until you attack or cast a spell. Crescent Moon: teleport up to 60 feet to a space you can see, taking a willing creature within 5 feet along (it lands within 5 feet of you); both of you have Resistance to all damage until the start of your next turn. Each phase's power is once per Long Rest, or spend 5 sorcery points to use it again.",
    },
  ],
};

const shadowMagic: SubclassDef = {
  id: 'shadow-magic-2014',
  classId: 'sorcerer',
  name: 'Shadow Magic (2014)',
  source: 'xge2014',
  summary: 'Power from the Shadowfell: darkvision, magical darkness, a hound of ill omen and a shadowy form (2014).',
  features: [
    {
      id: 'eyes-of-the-dark',
      name: 'Eyes of the Dark',
      level: 1,
      text: 'You have Darkvision 120 feet. From Sorcerer level 3 you know Darkness (not counted against your spells known) and can cast it with a slot or for 2 sorcery points; cast with points, you can see through it.',
      grants: { darkvision: 120 },
    },
    {
      id: 'eyes-of-the-dark-darkness',
      name: 'Eyes of the Dark',
      level: 3,
      hidden: true,
      text: 'You know the Darkness spell.',
      grants: { spells: [{ id: 'darkness' }] },
    },
    {
      id: 'strength-of-the-grave',
      name: 'Strength of the Grave',
      level: 1,
      uses: { count: 1, recharge: 'long' },
      text: 'When damage drops you to 0 HP, make a CHA save (DC 5 + the damage taken); on a success you drop to 1 HP instead. Not against Radiant damage or a Critical Hit. Once per Long Rest after a success.',
    },
    {
      id: 'hound-of-ill-omen',
      cost: { feature: 'font-of-magic', amount: 3 },
      name: 'Hound of Ill Omen',
      level: 6,
      activation: 'bonus',
      text: "Bonus Action, 3 sorcery points: summon a shadow hound against a creature you can see within 120 feet. It uses Dire Wolf statistics, but is Medium, a monstrosity, appears within 30 feet of the target with Temporary HP equal to half your Sorcerer level, moves through creatures and objects as difficult terrain (5 Force if it ends its turn inside an object), and always knows where its target is. It rolls its own initiative, can only move toward and attack its target (Opportunity Attacks only against it), and while it is within 5 feet of the target, the target has Disadvantage on saves against your spells. It vanishes at 0 HP, when the target drops to 0 HP, or after 5 minutes.",
    },
    {
      id: 'shadow-walk',
      name: 'Shadow Walk',
      level: 14,
      activation: 'bonus',
      text: 'Bonus Action while in dim light or darkness: teleport up to 120 feet to an unoccupied space you can see that is also in dim light or darkness.',
    },
    {
      id: 'umbral-form',
      cost: { feature: 'font-of-magic', amount: 6 },
      name: 'Umbral Form',
      level: 18,
      activation: 'bonus',
      text: 'Bonus Action, 6 sorcery points: become shadow for 1 minute. You have Resistance to all damage except Force and Radiant and move through creatures and objects as difficult terrain (5 Force if you end your turn inside an object). It ends early if you are Incapacitated, die or dismiss it as a Bonus Action.',
    },
  ],
};

const stormSorcery: SubclassDef = {
  id: 'storm-sorcery',
  classId: 'sorcerer',
  name: 'Storm Sorcery',
  source: 'xge2014',
  summary: 'Elemental air in your blood: short flights around your spells, storm bursts and, at last, wings of wind.',
  features: [
    {
      id: 'wind-speaker',
      name: 'Wind Speaker',
      level: 1,
      text: 'You speak, read and write Primordial, which lets you talk with speakers of Aquan, Auran, Ignan and Terran.',
      grants: { languages: ['Primordial'] },
    },
    {
      id: 'tempestuous-magic',
      name: 'Tempestuous Magic',
      level: 1,
      activation: 'bonus',
      text: 'Bonus Action, right before or after you cast a level 1+ spell: fly up to 10 feet without provoking Opportunity Attacks.',
    },
    {
      id: 'heart-of-the-storm',
      name: 'Heart of the Storm',
      level: 6,
      text: 'You have Resistance to Lightning and Thunder damage. When you start casting a level 1+ spell that deals Lightning or Thunder damage, creatures you choose that you can see within 10 feet take Lightning or Thunder damage (your pick) equal to half your Sorcerer level.',
      grants: { resistances: ['lightning', 'thunder'] },
    },
    {
      id: 'storm-guide',
      name: 'Storm Guide',
      level: 6,
      text: 'If it is raining, you can take an action to stop the rain falling in a 20-foot radius around you (end it as a Bonus Action). If it is windy, you can take a Bonus Action each round to set the wind\'s direction in a 100-foot radius around you until the end of your next turn (not its speed).',
    },
    {
      id: 'storms-fury',
      name: "Storm's Fury",
      level: 14,
      activation: 'reaction',
      text: 'Reaction when a melee attack hits you: the attacker takes Lightning damage equal to your Sorcerer level and makes a STR save against your spell DC or is pushed up to 20 feet straight away from you.',
    },
    {
      id: 'wind-soul',
      name: 'Wind Soul',
      level: 18,
      uses: { count: 1, recharge: 'short' },
      text: 'You are immune to Lightning and Thunder damage and have a magical Fly Speed of 60 feet. As an action, you can drop your Fly Speed to 30 feet for 1 hour to give up to 3 + your CHA modifier creatures within 30 feet a magical Fly Speed of 30 feet for 1 hour. Once per Short or Long Rest.',
      grants: { immunities: ['lightning', 'thunder'], senses: ['Fly Speed 60 ft'] },
    },
  ],
};

const wildMagic: SubclassDef = {
  id: 'wild-magic-2014',
  classId: 'sorcerer',
  name: 'Wild Magic (2014)',
  source: 'phb2014',
  summary: 'Chaotic magic that surges unpredictably, lends you luck and twists the fortunes of others (2014).',
  features: [
    {
      id: 'wild-magic-surge',
      name: 'Wild Magic Surge',
      level: 1,
      text: 'Once per turn, right after you cast a level 1+ Sorcerer spell, the GM can have you roll a d20; on a 1 you roll on the Wild Magic Surge table (the 2014 table, or the one in the 2024 Wild Magic Sorcery). A spell created by a surge can\'t be changed by Metamagic and lasts its full duration without Concentration.',
    },
    {
      id: 'tides-of-chaos',
      name: 'Tides of Chaos',
      level: 1,
      uses: { count: 1, recharge: 'long' },
      text: 'Give yourself Advantage on one attack roll, ability check or saving throw. Once per Long Rest; until then, the GM can have you roll on the Wild Magic Surge table right after you cast a level 1+ Sorcerer spell, which gives you the use back.',
    },
    {
      id: 'bend-luck',
      cost: { feature: 'font-of-magic', amount: 2 }, roll: { dice: '1d4', kind: 'other', label: 'Add or subtract' },
      name: 'Bend Luck',
      level: 6,
      activation: 'reaction',
      text: 'Reaction, 2 sorcery points: when a creature you can see makes an attack roll, ability check or saving throw, roll 1d4 and add it to or subtract it from the roll (your choice), after the roll but before its effects.',
    },
    {
      id: 'controlled-chaos',
      name: 'Controlled Chaos',
      level: 14,
      text: 'Whenever you roll on the Wild Magic Surge table, roll twice and use either result.',
    },
    {
      id: 'spell-bombardment',
      name: 'Spell Bombardment',
      level: 18,
      text: 'Once per turn, when you roll damage for a spell and any die shows its highest number, pick one such die, roll it again and add that roll to the damage.',
    },
  ],
};

const pyromancy: SubclassDef = {
  id: 'pyromancy',
  setting: 'kaladesh',
  classId: 'sorcerer',
  name: 'Pyromancy',
  source: 'planeShift2014',
  summary: 'Your magic is living fire that bursts from you, burns through resistance and finally can\'t burn you at all (Plane Shift: Kaladesh).',
  features: [
    {
      id: 'heart-of-fire',
      name: 'Heart of Fire',
      level: 1,
      text: 'When you start casting a level 1+ spell that deals Fire damage, creatures you choose that you can see within 10 feet take Fire damage equal to half your Sorcerer level (min 1).',
    },
    {
      id: 'fire-in-the-veins',
      name: 'Fire in the Veins',
      level: 6,
      text: 'You have Resistance to Fire damage, and your spells ignore Resistance to Fire damage.',
      grants: { resistances: ['fire'] },
    },
    {
      id: 'pyromancers-fury',
      name: "Pyromancer's Fury",
      level: 14,
      activation: 'reaction',
      text: 'Reaction when a melee attack hits you: the attacker takes Fire damage equal to your Sorcerer level, ignoring Resistance to Fire.',
    },
    {
      id: 'fiery-soul',
      name: 'Fiery Soul',
      level: 18,
      text: 'You are immune to Fire damage. Your spells and effects ignore Resistance to Fire and treat Immunity to Fire as Resistance.',
      grants: { immunities: ['fire'] },
    },
  ],
};

// ---------------------------------------------------------------------------------------------
// Warlock

const archfey: SubclassDef = {
  id: 'archfey-2014',
  classId: 'warlock',
  name: 'Archfey (2014)',
  source: 'phb2014',
  summary: 'A pact with a lord or lady of the fey: beguiling presence, misty escapes and illusory nightmares (2014).',
  features: [
    expandedList('archfey', [
      [1, [['faerie-fire', 'Faerie Fire'], ['sleep', 'Sleep']]],
      [2, [['calm-emotions', 'Calm Emotions'], ['phantasmal-force', 'Phantasmal Force']]],
      [3, [['blink', 'Blink'], ['plant-growth', 'Plant Growth']]],
      [4, [['dominate-beast', 'Dominate Beast'], ['greater-invisibility', 'Greater Invisibility']]],
      [5, [['dominate-person', 'Dominate Person'], ['seeming', 'Seeming']]],
    ]),
    {
      id: 'fey-presence',
      name: 'Fey Presence',
      level: 1,
      activation: 'action',
      uses: { count: 1, recharge: 'short' },
      text: 'Action: each creature in a 10-foot cube from you makes a WIS save against your spell DC or is Charmed or Frightened by you (your pick) until the end of your next turn. Once per Short or Long Rest.',
    },
    {
      id: 'misty-escape',
      name: 'Misty Escape',
      level: 6,
      activation: 'reaction',
      uses: { count: 1, recharge: 'short' },
      text: 'Reaction when you take damage: turn Invisible and teleport up to 60 feet to a space you can see. You stay Invisible until the start of your next turn or until you attack or cast a spell. Once per Short or Long Rest.',
    },
    {
      id: 'beguiling-defenses',
      name: 'Beguiling Defenses',
      level: 10,
      activation: 'reaction',
      text: 'You are immune to being Charmed. When a creature tries to charm you, you can use your Reaction to make it save (WIS, your spell DC) or be Charmed by you for 1 minute or until it takes damage.',
      grants: { conditionImmunities: ['charmed'] },
    },
    {
      id: 'dark-delirium',
      name: 'Dark Delirium',
      level: 14,
      activation: 'action',
      uses: { count: 1, recharge: 'short' },
      text: 'Action: a creature you can see within 60 feet makes a WIS save against your spell DC or is Charmed or Frightened by you (your pick) for 1 minute (Concentration, as with a spell), ending early if it takes damage. Meanwhile it believes it is lost in a misty realm of your design, seeing and hearing only itself, you and the illusion. Once per Short or Long Rest.',
    },
  ],
};

const celestial: SubclassDef = {
  id: 'celestial-2014',
  classId: 'warlock',
  name: 'Celestial (2014)',
  source: 'xge2014',
  summary: 'A pact with a being of the Upper Planes: healing light, radiant power and a fiery return from the brink (2014).',
  features: [
    expandedList('celestial', [
      [1, [['cure-wounds', 'Cure Wounds'], ['guiding-bolt', 'Guiding Bolt']]],
      [2, [['flaming-sphere', 'Flaming Sphere'], ['lesser-restoration', 'Lesser Restoration']]],
      [3, [['daylight', 'Daylight'], ['revivify', 'Revivify']]],
      [4, [['guardian-of-faith', 'Guardian of Faith'], ['wall-of-fire', 'Wall of Fire']]],
      [5, [['flame-strike', 'Flame Strike'], ['greater-restoration', 'Greater Restoration']]],
    ]),
    {
      id: 'bonus-cantrips',
      name: 'Bonus Cantrips',
      level: 1,
      text: 'You learn Light and Sacred Flame; they are Warlock cantrips for you and do not count against your cantrips known.',
      grants: { spells: [{ id: 'light', ability: 'cha' }, { id: 'sacred-flame', ability: 'cha' }] },
    },
    {
      id: 'healing-light',
      name: 'Healing Light',
      level: 1,
      activation: 'bonus',
      uses: { count: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21], recharge: 'long', pool: 'dice' },
      roll: { dice: '1d6', kind: 'heal' },
      text: 'You have a pool of d6s equal to 1 + your Warlock level. Bonus Action: heal a creature you can see within 60 feet by rolling up to your CHA modifier (min 1) dice from the pool. The pool refills on a Long Rest.',
    },
    {
      id: 'radiant-soul',
      name: 'Radiant Soul',
      level: 6,
      text: 'You have Resistance to Radiant damage. When you cast a spell that deals Radiant or Fire damage, add your CHA modifier to one Radiant or Fire damage roll of it against one target.',
      grants: { resistances: ['radiant'], spellBonus: { damage: { ability: 'cha', types: ['radiant', 'fire'], once: true } } },
    },
    {
      id: 'celestial-resistance',
      name: 'Celestial Resistance',
      level: 10,
      text: 'When you finish a Short or Long Rest, you gain Temporary HP equal to your Warlock level + CHA modifier, and up to five creatures you can see gain Temporary HP equal to half your Warlock level + your CHA modifier.',
    },
    {
      id: 'searing-vengeance',
      name: 'Searing Vengeance',
      level: 14,
      uses: { count: 1, recharge: 'long' },
      roll: { dice: '2d8+{mod:cha}', kind: 'damage', label: 'Radiant; Blinded until the end of the turn' },
      text: 'When you would make a Death Saving Throw at the start of your turn, you can instead regain HP equal to half your HP maximum and stand up if you like. Creatures you choose within 30 feet take 2d8 + your CHA modifier Radiant damage and are Blinded until the end of the turn. Once per Long Rest.',
    },
  ],
};

const fathomless: SubclassDef = {
  id: 'fathomless',
  classId: 'warlock',
  name: 'The Fathomless',
  source: 'tce2014',
  summary: 'A pact with a power of the ocean depths: a spectral tentacle, life underwater and watery teleportation.',
  features: [
    expandedList('fathomless', [
      [1, [['create-or-destroy-water', 'Create or Destroy Water'], ['thunderwave', 'Thunderwave']]],
      [2, [['gust-of-wind', 'Gust of Wind'], ['silence', 'Silence']]],
      [3, [['lightning-bolt', 'Lightning Bolt'], ['sleet-storm', 'Sleet Storm']]],
      [4, [['control-water', 'Control Water'], ['summon-elemental', 'Summon Elemental (water only)']]],
      [5, [['arcane-hand', "Bigby's Hand (a tentacle)"], ['cone-of-cold', 'Cone of Cold']]],
    ]),
    {
      id: 'tentacle-of-the-deeps',
      roll: { dice: '{at:1=1d8,10=2d8}', kind: 'damage', label: 'Cold' },
      name: 'Tentacle of the Deeps',
      level: 1,
      activation: 'bonus',
      uses: { count: 'pb', recharge: 'long' },
      text: 'Bonus Action: a 10-foot spectral tentacle appears at a point you can see within 60 feet for 1 minute (or until you make another). Make a melee spell attack against a creature within 10 feet of it: 1d8 Cold (2d8 from Warlock level 10) and its Speed drops by 10 feet until the start of your next turn. On later turns, a Bonus Action moves the tentacle up to 30 feet and repeats the attack.',
    },
    {
      id: 'gift-of-the-sea',
      name: 'Gift of the Sea',
      level: 1,
      text: 'You have a Swim Speed of 40 feet and can breathe underwater.',
      grants: { senses: ['Swim Speed 40 ft', 'Breathe underwater'] },
    },
    {
      id: 'oceanic-soul',
      name: 'Oceanic Soul',
      level: 6,
      text: 'You have Resistance to Cold damage. While you are fully submerged, you and any other fully submerged creature understand each other\'s speech.',
      grants: { resistances: ['cold'] },
    },
    {
      id: 'guardian-coil',
      roll: { dice: '{at:6=1d8,10=2d8}', kind: 'other', label: 'Damage prevented' },
      name: 'Guardian Coil',
      level: 6,
      activation: 'reaction',
      text: 'Reaction when you or a creature you can see takes damage within 10 feet of your tentacle: reduce the damage to one of them by 1d8 (2d8 from Warlock level 10).',
    },
    {
      id: 'grasping-tentacles',
      name: 'Grasping Tentacles',
      level: 10,
      uses: { count: 1, recharge: 'long' },
      roll: { dice: '{level}', kind: 'temp', label: 'Each time you cast Black Tentacles' },
      text: "You learn Evard's Black Tentacles (not counted against your spells known) and can cast it once per Long Rest without a slot. Whenever you cast it, you gain Temporary HP equal to your Warlock level, and damage can't break your Concentration on it.",
      grants: { spells: [{ id: 'black-tentacles' }] },
    },
    {
      id: 'fathomless-plunge',
      name: 'Fathomless Plunge',
      level: 14,
      activation: 'action',
      uses: { count: 1, recharge: 'short' },
      text: "Action: you and up to five willing creatures you can see within 30 feet teleport up to 1 mile to a body of water you've seen (pond-sized or larger) or within 30 feet of it, each landing within 30 feet of the others. Once per Short or Long Rest.",
    },
  ],
};

const fiend: SubclassDef = {
  id: 'fiend-2014',
  classId: 'warlock',
  name: 'The Fiend (2014)',
  source: 'phb2014',
  summary: 'A pact with a demon or devil: fiery spells, vitality from fallen foes and a trip through the Lower Planes (2014).',
  features: [
    expandedList('fiend', [
      [1, [['burning-hands', 'Burning Hands'], ['command', 'Command']]],
      [2, [['blindness-deafness', 'Blindness/Deafness'], ['scorching-ray', 'Scorching Ray']]],
      [3, [['fireball', 'Fireball'], ['stinking-cloud', 'Stinking Cloud']]],
      [4, [['fire-shield', 'Fire Shield'], ['wall-of-fire', 'Wall of Fire']]],
      [5, [['flame-strike', 'Flame Strike'], ['hallow', 'Hallow']]],
    ]),
    {
      id: 'dark-ones-blessing',
      roll: { dice: '{mod:cha}+{level}', kind: 'temp' },
      name: "Dark One's Blessing",
      level: 1,
      text: 'When you reduce a hostile creature to 0 HP, gain Temporary HP equal to your CHA modifier + Warlock level (min 1).',
    },
    {
      id: 'dark-ones-own-luck',
      roll: { dice: '1d10', kind: 'other', label: 'Add to the roll' },
      name: "Dark One's Own Luck",
      level: 6,
      uses: { count: 1, recharge: 'short' },
      text: 'Add 1d10 to an ability check or saving throw you make, after seeing the roll but before its effects. Once per Short or Long Rest.',
    },
    {
      id: 'fiendish-resilience',
      name: 'Fiendish Resilience',
      level: 10,
      text: 'When you finish a Short or Long Rest, pick a damage type; you have Resistance to it until you pick another. Damage from magical or silvered weapons ignores it.',
    },
    {
      id: 'hurl-through-hell',
      roll: { dice: '10d10', kind: 'damage', label: 'Psychic (not a Fiend)', onHit: { spends: true } },
      name: 'Hurl Through Hell',
      level: 14,
      uses: { count: 1, recharge: 'long' },
      text: 'When you hit a creature with an attack, it vanishes into the Lower Planes and returns at the end of your next turn to its space (or the nearest free one). A non-fiend takes 10d10 Psychic damage. Once per Long Rest.',
    },
  ],
};

const GENIES: [string, string, string, [string, string][]][] = [
  ['dao', 'Dao', 'bludgeoning', [['sanctuary', 'Sanctuary'], ['spike-growth', 'Spike Growth'], ['meld-into-stone', 'Meld into Stone'], ['stone-shape', 'Stone Shape'], ['wall-of-stone', 'Wall of Stone']]],
  ['djinni', 'Djinni', 'thunder', [['thunderwave', 'Thunderwave'], ['gust-of-wind', 'Gust of Wind'], ['wind-wall', 'Wind Wall'], ['greater-invisibility', 'Greater Invisibility'], ['seeming', 'Seeming']]],
  ['efreeti', 'Efreeti', 'fire', [['burning-hands', 'Burning Hands'], ['scorching-ray', 'Scorching Ray'], ['fireball', 'Fireball'], ['fire-shield', 'Fire Shield'], ['flame-strike', 'Flame Strike']]],
  ['marid', 'Marid', 'cold', [['fog-cloud', 'Fog Cloud'], ['blur', 'Blur'], ['sleet-storm', 'Sleet Storm'], ['control-water', 'Control Water'], ['cone-of-cold', 'Cone of Cold']]],
];

const genie: SubclassDef = {
  id: 'genie',
  classId: 'warlock',
  name: 'The Genie',
  source: 'tce2014',
  summary: 'A pact with a dao, djinni, efreeti or marid: a magic vessel to hide in, elemental wrath and, at last, a small wish.',
  features: [
    expandedList(
      'genie',
      [
        [1, [['detect-evil-and-good', 'Detect Evil and Good']]],
        [2, [['phantasmal-force', 'Phantasmal Force']]],
        [3, [['create-food-and-water', 'Create Food and Water']]],
        [4, [['phantasmal-killer', 'Phantasmal Killer']]],
        [5, [['creation', 'Creation']]],
        [9, [['wish', 'Wish']]],
      ],
      'Your genie kind adds one more spell per level 1–5 (see Genie Kind).',
    ),
    {
      id: 'genie-kind',
      name: 'Genie Kind',
      level: 1,
      text: "Choose your patron's kind. It sets your Genie's Wrath and Elemental Gift damage type and adds spells to your expanded list.",
      choices: [
        {
          id: 'kind',
          kind: 'option',
          count: 1,
          label: 'Genie kind',
          options: GENIES.map(([id, name, type, spells]): OptionDef => ({
            id,
            name,
            text: `Damage type: ${type}. Extra expanded spells: ${spells.map((s) => s[1]).join(', ')}.`,
            grants: { listSpells: spells.map(([sid]) => sid) },
            features: [
              {
                id: `genies-wrath-${id}`,
                name: "Genie's Wrath",
                level: 1,
                text: `Once on each of your turns when you hit with an attack roll, deal extra ${type[0].toUpperCase()}${type.slice(1)} damage equal to your Proficiency Bonus.`,
                roll: { dice: '{pb}', kind: 'damage', label: `${type[0].toUpperCase()}${type.slice(1)}`, onHit: { oncePerTurn: true } },
              },
              {
                id: `elemental-gift-${id}`,
                name: 'Elemental Gift',
                level: 6,
                hidden: true,
                text: `Resistance to ${type[0].toUpperCase()}${type.slice(1)} damage.`,
                grants: { resistances: [type as 'bludgeoning' | 'thunder' | 'fire' | 'cold'] },
              },
            ],
          })),
        },
      ],
    },
    {
      id: 'genies-vessel',
      name: "Genie's Vessel",
      level: 1,
      text: "Your patron gives you a Tiny vessel (lamp, urn, ring, bottle, statuette, lantern…) that is a Spellcasting Focus for your Warlock spells. Its AC is your spell save DC, its HP equal your Warlock level + Proficiency Bonus, and it is immune to Poison and Psychic damage. If it is lost or destroyed, a 1-hour ceremony (during a rest) brings a new one. While touching it: Bottled Respite (action, once per Long Rest): vanish into it, a comfortable 20-foot-radius, 20-foot-high cylinder from which you hear the area outside; stay up to twice your Proficiency Bonus in hours, leave as a Bonus Action, and you are expelled if you die or it is destroyed. Genie's Wrath: once on each of your turns when you hit with an attack roll, deal extra damage equal to your Proficiency Bonus of your genie's type.",
    },
    {
      id: 'bottled-respite',
      name: 'Bottled Respite',
      level: 1,
      activation: 'action',
      uses: { count: 1, recharge: 'long' },
      text: "Action, touching your Genie's Vessel: vanish into it for up to twice your Proficiency Bonus in hours (a Bonus Action lets you out). Once per Long Rest.",
    },
    {
      id: 'elemental-gift',
      name: 'Elemental Gift',
      level: 6,
      activation: 'bonus',
      uses: { count: 'pb', recharge: 'long' },
      text: "You have Resistance to your genie's damage type. Bonus Action: gain a Fly Speed of 30 feet (you can hover) for 10 minutes.",
    },
    {
      id: 'sanctuary-vessel',
      name: 'Sanctuary Vessel',
      level: 10,
      text: 'When you enter your vessel, up to five willing creatures you can see within 30 feet can come along; you can eject any of them as a Bonus Action. Anyone who stays inside for 10 minutes gains the benefits of a Short Rest, and adds your Proficiency Bonus to HP regained from Hit Dice spent there.',
    },
    {
      id: 'limited-wish',
      name: 'Limited Wish',
      level: 14,
      activation: 'action',
      uses: { count: 1, recharge: 'long' },
      roll: { dice: '1d4', kind: 'other', label: 'Long Rests before it returns' },
      text: "Action: speak to your vessel to produce the effect of any spell of level 6 or lower with a casting time of one action, from any class's list, ignoring its requirements and costly components. You then can't use this again until you finish 1d4 Long Rests.",
    },
  ],
};

const greatOldOne: SubclassDef = {
  id: 'great-old-one-2014',
  classId: 'warlock',
  name: 'The Great Old One (2014)',
  source: 'phb2014',
  summary: 'A pact with an unknowable entity: telepathy, warding luck, a shielded mind and enthralled servants (2014).',
  features: [
    expandedList('great-old-one', [
      [1, [['dissonant-whispers', 'Dissonant Whispers'], ['hideous-laughter', "Tasha's Hideous Laughter"]]],
      [2, [['detect-thoughts', 'Detect Thoughts'], ['phantasmal-force', 'Phantasmal Force']]],
      [3, [['clairvoyance', 'Clairvoyance'], ['sending', 'Sending']]],
      [4, [['dominate-beast', 'Dominate Beast'], ['black-tentacles', "Evard's Black Tentacles"]]],
      [5, [['dominate-person', 'Dominate Person'], ['telekinesis', 'Telekinesis']]],
    ]),
    {
      id: 'awakened-mind',
      name: 'Awakened Mind',
      level: 1,
      text: 'You can speak telepathically to any creature you can see within 30 feet; it needs no shared language, only to understand at least one language.',
      grants: { senses: ['Telepathy 30 ft'] },
    },
    {
      id: 'entropic-ward',
      name: 'Entropic Ward',
      level: 6,
      activation: 'reaction',
      uses: { count: 1, recharge: 'short' },
      text: 'Reaction when a creature makes an attack roll against you: give it Disadvantage. If it misses, your next attack roll against it before the end of your next turn has Advantage. Once per Short or Long Rest.',
    },
    {
      id: 'thought-shield',
      name: 'Thought Shield',
      level: 10,
      text: 'No one can read your thoughts unless you allow it. You have Resistance to Psychic damage, and a creature that deals Psychic damage to you takes the same amount you take.',
      grants: { resistances: ['psychic'] },
    },
    {
      id: 'create-thrall',
      name: 'Create Thrall',
      level: 14,
      activation: 'action',
      text: 'Action: touch an Incapacitated humanoid. It is Charmed by you until Remove Curse is cast on it, the condition is removed, or you use this again. You can speak with it telepathically while on the same plane.',
    },
  ],
};

const hexblade: SubclassDef = {
  id: 'hexblade-2014',
  classId: 'warlock',
  name: 'The Hexblade (2014)',
  source: 'xge2014',
  summary: 'A pact with a sentient weapon from the Shadowfell: armor, a Charisma-powered blade and a deadly curse (2014).',
  features: [
    expandedList('hexblade', [
      [1, [['shield', 'Shield'], ['wrathful-smite', 'Wrathful Smite']]],
      [2, [['blur', 'Blur'], ['branding-smite', 'Branding Smite']]],
      [3, [['blink', 'Blink'], ['elemental-weapon', 'Elemental Weapon']]],
      [4, [['phantasmal-killer', 'Phantasmal Killer'], ['staggering-smite', 'Staggering Smite']]],
      [5, [['banishing-smite', 'Banishing Smite'], ['cone-of-cold', 'Cone of Cold']]],
    ]),
    {
      id: 'hexblades-curse',
      name: "Hexblade's Curse",
      level: 1,
      activation: 'bonus',
      uses: { count: 1, recharge: 'short' },
      roll: { dice: '{level}+{mod:cha}', kind: 'heal', label: 'When the cursed target dies' },
      text: 'Bonus Action: curse a creature you can see within 30 feet for 1 minute (ends early if it dies, or you die or are Incapacitated). You add your Proficiency Bonus to damage rolls against it, your attacks against it crit on 19–20, and if it dies you regain HP equal to your Warlock level + CHA modifier (min 1). Once per Short or Long Rest.',
    },
    {
      id: 'hex-warrior',
      name: 'Hex Warrior',
      level: 1,
      text: 'You gain training with Medium armor, Shields and Martial weapons. When you finish a Long Rest, touch a weapon you are proficient with that lacks the Two-Handed property: until your next Long Rest you can use CHA instead of STR or DEX for its attack and damage rolls. With Pact of the Blade, this applies to every pact weapon you conjure, whatever its type.',
      grants: { armor: ['medium', 'shields'], weapons: ['martial'] },
    },
    {
      id: 'accursed-specter',
      name: 'Accursed Specter',
      level: 6,
      uses: { count: 1, recharge: 'long' },
      text: 'When you slay a humanoid, its spirit can rise as a Specter under your command, with Temporary HP equal to half your Warlock level and a bonus to its attack rolls equal to your CHA modifier (min +0). It has its own initiative, obeys your spoken commands and departs at the end of your next Long Rest. Once per Long Rest.',
    },
    {
      id: 'armor-of-hexes',
      name: 'Armor of Hexes',
      level: 10,
      activation: 'reaction',
      roll: { dice: '1d6', kind: 'other', label: '4 or higher: the attack misses' },
      text: 'Reaction when the target of your Hexblade\'s Curse hits you with an attack roll: roll a d6; on a 4 or higher the attack misses instead.',
    },
    {
      id: 'master-of-hexes',
      name: 'Master of Hexes',
      level: 14,
      text: "When the target of your Hexblade's Curse dies, you can move the curse to another creature you can see within 30 feet (unless you are Incapacitated); you don't regain HP from the first target's death.",
    },
  ],
};

const undead: SubclassDef = {
  id: 'undead-2014',
  classId: 'warlock',
  name: 'The Undead (2014)',
  source: 'vrgr2014',
  summary: 'A pact with a lich, vampire or other deathless power: a dreadful form, necrotic strikes and a roaming spirit (2014).',
  features: [
    expandedList('undead', [
      [1, [['bane', 'Bane'], ['false-life', 'False Life']]],
      [2, [['blindness-deafness', 'Blindness/Deafness'], ['phantasmal-force', 'Phantasmal Force']]],
      [3, [['phantom-steed', 'Phantom Steed'], ['speak-with-dead', 'Speak with Dead']]],
      [4, [['death-ward', 'Death Ward'], ['greater-invisibility', 'Greater Invisibility']]],
      [5, [['antilife-shell', 'Antilife Shell'], ['cloudkill', 'Cloudkill']]],
    ]),
    {
      id: 'form-of-dread',
      roll: { dice: '1d10+{level}', kind: 'temp' },
      name: 'Form of Dread',
      level: 1,
      activation: 'bonus',
      uses: { count: 'pb', recharge: 'long' },
      text: 'Bonus Action: transform for 1 minute. You gain 1d10 + Warlock level Temporary HP and immunity to the Frightened condition, and once on each of your turns when you hit a creature with an attack, you can make it pass a WIS save (your spell DC) or be Frightened of you until the end of your next turn.',
    },
    {
      id: 'grave-touched',
      name: 'Grave Touched',
      level: 6,
      text: "You don't need to eat, drink or breathe. Once on each of your turns when you hit a creature with an attack, you can change the damage to Necrotic; in your Form of Dread, roll one extra damage die for it.",
    },
    {
      id: 'necrotic-husk',
      name: 'Necrotic Husk',
      level: 10,
      activation: 'reaction',
      uses: { count: 1, recharge: 'long' },
      roll: { dice: '2d10+{level}', kind: 'damage', label: 'Necrotic' },
      text: 'You have Resistance to Necrotic damage (Immunity while in your Form of Dread). When you drop to 0 HP, you can use your Reaction to drop to 1 HP instead; creatures you choose within 30 feet take 2d10 + your Warlock level Necrotic damage, and you gain 1 level of Exhaustion. Then you can\'t do this again until you finish 1d4 Long Rests.',
      grants: { resistances: ['necrotic'] },
    },
    {
      id: 'spirit-projection',
      name: 'Spirit Projection',
      level: 14,
      activation: 'action',
      uses: { count: 1, recharge: 'long' },
      text: 'Action: project your spirit for up to 1 hour (Concentration, as with a spell), leaving your body Unconscious in suspended animation; harm to either affects both. Your spirit has your statistics but not your gear. While projecting: you and your body have Resistance to Bludgeoning, Piercing and Slashing; your Conjuration and Necromancy spells need no Verbal, Somatic or costless Material components; you fly at your Speed and hover, moving through creatures and objects as difficult terrain (1d10 Force if you end a turn inside one); and in your Form of Dread, once per turn when you deal Necrotic damage you heal half of it. When it ends, your spirit returns to your body or your body teleports to it. Once per Long Rest.',
    },
  ],
};

const undying: SubclassDef = {
  id: 'undying',
  classId: 'warlock',
  name: 'The Undying',
  source: 'scag2014',
  summary: 'A pact with a being that has cheated death: undead shy away, death saves heal you and age barely touches you.',
  features: [
    expandedList('undying', [
      [1, [['false-life', 'False Life'], ['ray-of-sickness', 'Ray of Sickness']]],
      [2, [['blindness-deafness', 'Blindness/Deafness'], ['silence', 'Silence']]],
      [3, [['feign-death', 'Feign Death'], ['speak-with-dead', 'Speak with Dead']]],
      [4, [['aura-of-life', 'Aura of Life'], ['death-ward', 'Death Ward']]],
      [5, [['contagion', 'Contagion'], ['legend-lore', 'Legend Lore']]],
    ]),
    {
      id: 'among-the-dead',
      name: 'Among the Dead',
      level: 1,
      text: "You learn Spare the Dying (a Warlock cantrip for you) and have Advantage on saves against disease. When an undead targets you directly with an attack or harmful spell (not an area effect), it makes a WIS save against your spell DC or must pick another target or waste it; on a success it is immune for 24 hours, as it also is if you target it with an attack or harmful spell.",
      grants: { spells: [{ id: 'spare-the-dying', ability: 'cha' }], mods: [{ target: 'save', value: 0, advantage: true, vs: 'disease' }] },
    },
    {
      id: 'defy-death',
      roll: { dice: '1d8+{mod:con}', kind: 'heal' },
      name: 'Defy Death',
      level: 6,
      uses: { count: 1, recharge: 'long' },
      text: 'When you succeed on a Death Saving Throw or stabilize a creature with Spare the Dying, you can regain 1d8 + your CON modifier HP (min 1). Once per Long Rest.',
    },
    {
      id: 'undying-nature',
      name: 'Undying Nature',
      level: 10,
      text: "You can hold your breath indefinitely and don't need food, water or sleep (you still rest to recover). You age 1 year per 10 that pass and can't be magically aged.",
    },
    {
      id: 'indestructible-life',
      roll: { dice: '1d8+{level}', kind: 'heal' },
      name: 'Indestructible Life',
      level: 14,
      activation: 'bonus',
      uses: { count: 1, recharge: 'short' },
      text: 'Bonus Action: regain 1d8 + your Warlock level HP; a severed body part you hold in place reattaches. Once per Short or Long Rest.',
    },
  ],
};

// ---------------------------------------------------------------------------------------------
// Wizard

const abjuration: SubclassDef = {
  id: 'abjuration-2014',
  classId: 'wizard',
  name: 'School of Abjuration (2014)',
  source: 'phb2014',
  summary: 'A wizard of wards and banishment who shields themself and others with an arcane ward (2014).',
  features: [
    SAVANT('Abjuration'),
    {
      id: 'arcane-ward',
      name: 'Arcane Ward',
      level: 2,
      uses: { count: 1, recharge: 'long' },
      text: 'When you cast a level 1+ Abjuration spell, you can create a ward on yourself that lasts until your next Long Rest, with HP equal to twice your Wizard level + INT modifier. Damage you take hits the ward first; leftover damage carries to you. At 0 HP it absorbs nothing but persists, and each level 1+ Abjuration spell you cast restores it by twice the spell\'s level. Once per Long Rest.',
    },
    {
      id: 'projected-ward',
      name: 'Projected Ward',
      level: 6,
      activation: 'reaction',
      text: 'Reaction when a creature you can see within 30 feet takes damage: your Arcane Ward absorbs it instead; leftover damage goes to that creature.',
    },
    {
      id: 'improved-abjuration',
      name: 'Improved Abjuration',
      level: 10,
      text: 'When an Abjuration spell you cast calls for an ability check (such as Counterspell or Dispel Magic), add your Proficiency Bonus to it.',
    },
    {
      id: 'spell-resistance',
      name: 'Spell Resistance',
      level: 14,
      text: 'You have Advantage on saving throws against spells and Resistance to damage from spells.',
      grants: { mods: [{ target: 'save', value: 0, advantage: true, vs: 'spells' }] },
    },
  ],
};

const ONE_HANDED_MELEE = ['Club', 'Dagger', 'Handaxe', 'Javelin', 'Light Hammer', 'Mace', 'Sickle', 'Spear', 'Battleaxe', 'Flail', 'Longsword', 'Morningstar', 'Rapier', 'Scimitar', 'Shortsword', 'Trident', 'War Pick', 'Warhammer', 'Whip'];

const bladesinging: SubclassDef = {
  id: 'bladesinging-2014',
  classId: 'wizard',
  name: 'Bladesinging (2014)',
  source: 'tce2014',
  summary: 'An elven tradition of sword and spell: the Bladesong makes you quick, hard to hit and deadly in melee (2014).',
  features: [
    {
      id: 'training-in-war-and-song',
      name: 'Training in War and Song',
      level: 2,
      text: 'You gain Light armor training, proficiency with one kind of one-handed melee weapon of your choice, and proficiency in Performance.',
      grants: { armor: ['light'], skills: ['performance'] },
      choices: [
        {
          id: 'weapon',
          kind: 'option',
          count: 1,
          label: 'One-handed melee weapon',
          options: ONE_HANDED_MELEE.map((w) => ({ id: w.toLowerCase().replace(/ /g, '-'), name: w, text: `Proficiency with the ${w}.`, grants: { otherWeapons: [w] } })),
        },
      ],
    },
    {
      id: 'bladesong',
      name: 'Bladesong',
      level: 2,
      activation: 'bonus',
      uses: { count: 'pb', recharge: 'long' },
      text: 'Bonus Action, without Medium or Heavy armor or a Shield: start the Bladesong for 1 minute. You add your INT modifier (min +1) to AC and to CON saves to keep Concentration, your Speed rises by 10 feet, and you have Advantage on Acrobatics checks. It ends early if you are Incapacitated, don Medium or Heavy armor or a Shield, or attack with a weapon in two hands; you can end it any time.',
    },
    {
      id: 'extra-attack',
      name: 'Extra Attack',
      level: 6,
      text: 'When you take the Attack action, you attack twice, and you can cast one of your cantrips in place of one of the attacks.',
    },
    {
      id: 'song-of-defense',
      name: 'Song of Defense',
      level: 10,
      activation: 'reaction',
      text: 'Reaction while your Bladesong is active and you take damage: expend a spell slot to reduce the damage by five times its level.',
    },
    {
      id: 'song-of-victory',
      name: 'Song of Victory',
      level: 14,
      text: 'While your Bladesong is active, add your INT modifier (min +1) to the damage of your melee weapon attacks.',
    },
  ],
};

const chronurgy: SubclassDef = {
  id: 'chronurgy',
  classId: 'wizard',
  name: 'Chronurgy Magic',
  source: 'egw2014',
  summary: 'Dunamancy of time: forcing rerolls, freezing foes in stasis, storing spells in beads and fixing the future.',
  features: [
    {
      id: 'chronal-shift',
      name: 'Chronal Shift',
      level: 2,
      activation: 'reaction',
      uses: { count: 2, recharge: 'long' },
      text: 'Reaction after you or a creature you can see within 30 feet makes an attack roll, ability check or saving throw (once you know whether it succeeded): force a reroll; the second result stands.',
    },
    {
      id: 'temporal-awareness',
      grants: { mods: [{ target: 'initiative', value: 'mod:int' }] },
      name: 'Temporal Awareness',
      level: 2,
      text: 'Add your INT modifier to your Initiative rolls.',
    },
    {
      id: 'momentary-stasis',
      name: 'Momentary Stasis',
      level: 6,
      activation: 'action',
      uses: { count: 'mod:int', recharge: 'long' },
      text: 'Action: a Large or smaller creature you can see within 60 feet makes a CON save against your spell DC or is encased until the end of your next turn or until it takes damage: Incapacitated with Speed 0.',
    },
    {
      id: 'arcane-abeyance',
      name: 'Arcane Abeyance',
      level: 10,
      uses: { count: 1, recharge: 'short' },
      text: "When you cast a spell with a slot of level 4 or lower, you can freeze it in a Tiny gray bead (AC 15, 1 HP, immune to Poison and Psychic) for 1 hour. A creature holding it can release the spell as an action, using your attack bonus and save DC but counting as the caster otherwise. The spell is lost if the bead is destroyed or the hour ends. Once per Short or Long Rest.",
    },
    {
      id: 'convergent-future',
      name: 'Convergent Future',
      level: 14,
      activation: 'reaction',
      text: 'Reaction when you or a creature you can see within 60 feet makes an attack roll, ability check or saving throw: ignore the die and declare the result is exactly the number needed to succeed, or one less. You gain 1 level of Exhaustion that only a Long Rest removes.',
    },
  ],
};

const conjuration: SubclassDef = {
  id: 'conjuration-2014',
  classId: 'wizard',
  name: 'School of Conjuration (2014)',
  source: 'phb2014',
  summary: 'A wizard who calls objects and creatures from nowhere and blinks across the battlefield (2014).',
  features: [
    SAVANT('Conjuration'),
    {
      id: 'minor-conjuration',
      name: 'Minor Conjuration',
      level: 2,
      activation: 'action',
      text: 'Action: conjure a nonmagical inanimate object you have seen, no larger than 3 feet on a side and no heavier than 10 pounds, in your hand or on the ground within 10 feet. It is clearly magical, giving off dim light 5 feet, and vanishes after 1 hour, when it takes damage or deals any, or when you use this again.',
    },
    {
      id: 'benign-transposition',
      name: 'Benign Transposition',
      level: 6,
      activation: 'action',
      uses: { count: 1, recharge: 'long' },
      text: 'Action: teleport up to 30 feet to a space you can see, or swap places with a willing Small or Medium creature within 30 feet. You regain the use after a Long Rest or when you cast a level 1+ Conjuration spell.',
    },
    {
      id: 'focused-conjuration',
      name: 'Focused Conjuration',
      level: 10,
      text: "Damage can't break your Concentration on a Conjuration spell.",
    },
    {
      id: 'durable-summons',
      name: 'Durable Summons',
      level: 14,
      text: 'Any creature you summon or create with a Conjuration spell has 30 Temporary HP.',
    },
  ],
};

const divination: SubclassDef = {
  id: 'divination-2014',
  classId: 'wizard',
  name: 'School of Divination (2014)',
  source: 'phb2014',
  summary: 'A seer who glimpses the future through portent dice and recovers magic from divinations (2014).',
  features: [
    SAVANT('Divination'),
    {
      id: 'portent',
      uses: { count: [0, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 3, 3, 3, 3, 3, 3, 3], recharge: 'long' }, roll: { dice: '1d20', kind: 'other', label: 'Portent die' },
      name: 'Portent',
      level: 2,
      text: 'When you finish a Long Rest, roll two d20s and note them (three from Wizard level 14). You can replace any attack roll, ability check or saving throw made by you or a creature you can see with one of these rolls, before the roll; each is used once and unused ones are lost at your next Long Rest. At most once per turn.',
    },
    {
      id: 'expert-divination',
      name: 'Expert Divination',
      level: 6,
      text: 'When you cast a Divination spell of level 2 or higher with a slot, you regain one expended slot of a lower level than that spell, no higher than level 5.',
    },
    {
      id: 'the-third-eye',
      name: 'The Third Eye',
      level: 10,
      activation: 'action',
      uses: { count: 1, recharge: 'short' },
      text: 'Action: gain one sense until you are Incapacitated or take a Short or Long Rest: Darkvision 60 feet; seeing into the Ethereal Plane within 60 feet; reading any language; or seeing Invisible creatures and objects within 10 feet in your line of sight. Once per Short or Long Rest.',
    },
    {
      id: 'greater-portent',
      name: 'Greater Portent',
      level: 14,
      text: 'You roll three d20s for Portent instead of two.',
    },
  ],
};

const enchantment: SubclassDef = {
  id: 'enchantment-2014',
  classId: 'wizard',
  name: 'School of Enchantment (2014)',
  source: 'phb2014',
  summary: 'A wizard who beguiles minds: a hypnotic gaze, deflected attacks, doubled charms and rewritten memories (2014).',
  features: [
    SAVANT('Enchantment'),
    {
      id: 'hypnotic-gaze',
      name: 'Hypnotic Gaze',
      level: 2,
      activation: 'action',
      text: "Action: a creature you can see within 5 feet that can see or hear you makes a WIS save against your spell DC or is Charmed until the end of your next turn: Incapacitated, Speed 0 and visibly dazed. Each later turn you can use your action to extend this to the end of your next turn; it ends if you move more than 5 feet away, it can't see or hear you, or it takes damage. Once it ends (or the creature succeeds), you can't use this on that creature again until a Long Rest.",
    },
    {
      id: 'instinctive-charm',
      name: 'Instinctive Charm',
      level: 6,
      activation: 'reaction',
      text: "Reaction when a creature you can see within 30 feet makes an attack roll against you and another creature is within the attack's range (decide before knowing if it hits): it makes a WIS save against your spell DC or must target the creature closest to it other than you or itself (its pick if tied). If it succeeds, you can't use this on it again until a Long Rest. Creatures that can't be Charmed are immune.",
    },
    {
      id: 'split-enchantment',
      name: 'Split Enchantment',
      level: 10,
      text: 'When you cast an Enchantment spell of level 1 or higher that targets only one creature, it can target a second creature.',
    },
    {
      id: 'alter-memories',
      name: 'Alter Memories',
      level: 14,
      text: "When you cast an Enchantment spell that charms creatures, you can make one of them unaware it was charmed. Before the spell ends, you can also use an action to make that creature make an INT save; on a failure it forgets up to 1 + your CHA modifier (min 1) hours of the time it spent charmed (no more than the spell's duration).",
    },
  ],
};

const evocation: SubclassDef = {
  id: 'evocation-2014',
  classId: 'wizard',
  name: 'School of Evocation (2014)',
  source: 'phb2014',
  summary: 'A blaster who shapes area spells around allies and pushes damage beyond safe limits (2014).',
  features: [
    SAVANT('Evocation'),
    {
      id: 'sculpt-spells',
      name: 'Sculpt Spells',
      level: 2,
      text: 'When you cast an Evocation spell that affects creatures you can see, choose up to 1 + the spell\'s level of them: they automatically succeed on its save and take no damage when they would take half.',
    },
    {
      id: 'potent-cantrip',
      name: 'Potent Cantrip',
      level: 6,
      text: 'When a creature succeeds on a save against your damaging cantrip, it still takes half the damage (but no other effect).',
    },
    {
      id: 'empowered-evocation',
      name: 'Empowered Evocation',
      level: 10,
      text: 'Add your INT modifier to one damage roll of any Wizard Evocation spell you cast.',
      grants: { spellBonus: { damage: { ability: 'int', schools: ['evocation'], classes: ['wizard'], once: true } } },
    },
    {
      id: 'overchannel',
      name: 'Overchannel',
      level: 14,
      text: 'When you cast a damaging Wizard spell of level 1–5, you can deal maximum damage with it. The first use per Long Rest is free; each further use before a Long Rest deals 2d12 Necrotic damage per spell level to you (1d12 more per level for each use after that), ignoring Resistance and Immunity.',
    },
  ],
};

const graviturgy: SubclassDef = {
  id: 'graviturgy',
  classId: 'wizard',
  name: 'Graviturgy Magic',
  source: 'egw2014',
  summary: 'Dunamancy of gravity: making things lighter or heavier, tugging foes around and crushing them in an event horizon.',
  features: [
    {
      id: 'adjust-density',
      name: 'Adjust Density',
      level: 2,
      activation: 'action',
      text: "Action: halve or double the weight of a Large or smaller object or creature you can see within 30 feet (Huge or smaller from Wizard level 10) for up to 1 minute (Concentration, as with a spell). Halved: +10 feet Speed, jumps twice as far, Disadvantage on STR checks and saves. Doubled: −10 feet Speed, Advantage on STR checks and saves.",
    },
    {
      id: 'gravity-well',
      name: 'Gravity Well',
      level: 6,
      text: 'When you cast a spell on a creature, you can move it 5 feet to an unoccupied space of your choice if it is willing, the spell hits it with an attack, or it fails a save against the spell.',
    },
    {
      id: 'violent-attraction',
      roll: { dice: '1d10', kind: 'damage' },
      name: 'Violent Attraction',
      level: 10,
      activation: 'reaction',
      uses: { count: 'mod:int', recharge: 'long' },
      text: "Reaction: when a creature you can see within 60 feet hits with a weapon attack, the target takes an extra 1d10 damage of the weapon's type; or when a creature within 60 feet takes falling damage, add 2d10 to it.",
    },
    {
      id: 'event-horizon',
      name: 'Event Horizon',
      level: 14,
      activation: 'action',
      uses: { count: 1, recharge: 'long' },
      text: 'Action: emit a gravity field for up to 1 minute (Concentration, as with a spell). A hostile creature starting its turn within 30 feet of you makes a STR save against your spell DC: on a failure it takes 2d10 Force and its Speed is 0 until the start of its next turn; on a success it takes half and each foot it moves this turn costs 2 extra feet. Once per Long Rest, or spend a level 3+ slot to use it again.',
    },
  ],
};

const illusion: SubclassDef = {
  id: 'illusion-2014',
  classId: 'wizard',
  name: 'School of Illusion (2014)',
  source: 'phb2014',
  summary: 'A master of figments whose illusions change on command, take hits for them and briefly become real (2014).',
  features: [
    SAVANT('Illusion'),
    {
      id: 'improved-minor-illusion',
      name: 'Improved Minor Illusion',
      level: 2,
      text: 'You learn Minor Illusion (or another Wizard cantrip if you know it already), and it does not count against your cantrips. When you cast it, you can make both a sound and an image with one casting.',
      grants: { spells: [{ id: 'minor-illusion', ability: 'int' }] },
    },
    {
      id: 'malleable-illusions',
      name: 'Malleable Illusions',
      level: 6,
      text: 'When you cast an Illusion spell lasting 1 minute or longer, you can use an action to change the nature of the illusion within the spell\'s normal limits while you can see it.',
    },
    {
      id: 'illusory-self',
      name: 'Illusory Self',
      level: 10,
      activation: 'reaction',
      uses: { count: 1, recharge: 'short' },
      text: 'Reaction when a creature attacks you: an illusory duplicate takes the blow, and the attack misses automatically. Once per Short or Long Rest.',
    },
    {
      id: 'illusory-reality',
      name: 'Illusory Reality',
      level: 14,
      activation: 'bonus',
      text: 'When you cast a level 1+ Illusion spell, you can use a Bonus Action to make one inanimate, nonmagical object in the illusion real for 1 minute, while you keep it in view. The object can\'t deal damage or directly harm anyone.',
    },
  ],
};

const necromancy: SubclassDef = {
  id: 'necromancy-2014',
  classId: 'wizard',
  name: 'School of Necromancy (2014)',
  source: 'phb2014',
  summary: 'A wizard of life and death who feeds on slain foes and commands stronger undead (2014).',
  features: [
    SAVANT('Necromancy'),
    {
      id: 'grim-harvest',
      name: 'Grim Harvest',
      level: 2,
      text: "Once per turn, when a level 1+ spell of yours kills one or more creatures, regain HP equal to twice the spell's level (three times for a Necromancy spell). Not for constructs or undead.",
    },
    {
      id: 'undead-thralls',
      name: 'Undead Thralls',
      level: 6,
      text: 'You add Animate Dead to your spellbook if it is not there. When you cast it, you can target one more corpse or pile of bones, and undead you make with Necromancy spells add your Wizard level to their HP maximum and your Proficiency Bonus to their weapon damage rolls.',
      grants: { spells: [{ id: 'animate-dead' }] },
    },
    {
      id: 'inured-to-undeath',
      name: 'Inured to Undeath',
      level: 10,
      text: "You have Resistance to Necrotic damage, and your HP maximum can't be reduced.",
      grants: { resistances: ['necrotic'] },
    },
    {
      id: 'command-undead',
      name: 'Command Undead',
      level: 14,
      activation: 'action',
      text: "Action: an undead you can see within 60 feet makes a CHA save against your spell DC (Advantage if its INT is 8+). On a success you can't use this on it again; on a failure it becomes friendly and obeys you until you use this again. An undead with INT 12+ repeats the save every hour, breaking free on a success.",
    },
  ],
};

const orderOfScribes: SubclassDef = {
  id: 'order-of-scribes',
  classId: 'wizard',
  name: 'Order of Scribes',
  source: 'tce2014',
  summary: 'A bookish wizard whose awakened spellbook swaps damage types, casts from afar and saves its owner.',
  features: [
    {
      id: 'wizardly-quill',
      name: 'Wizardly Quill',
      level: 2,
      activation: 'bonus',
      text: 'Bonus Action: create a Tiny magic quill in your free hand. It needs no ink (any color), copies spells into your spellbook in 2 minutes per spell level, and can erase what it wrote within 5 feet with a Bonus Action. It vanishes if you make another or die.',
    },
    {
      id: 'awakened-spellbook',
      name: 'Awakened Spellbook',
      level: 2,
      text: 'While holding your sentient spellbook: it is a Spellcasting Focus for Wizard spells; when you cast a Wizard spell with a slot, you can swap its damage type for one that appears in another spell in the book of the same level as the slot; and once per Long Rest you can cast a Wizard spell as a ritual at its normal casting time. A lost book can be replaced during a Short Rest by writing sigils in a blank book or attuned magic spellbook with your quill; the spells move to the new one.',
    },
    {
      id: 'manifest-mind',
      name: 'Manifest Mind',
      level: 6,
      activation: 'bonus',
      uses: { count: 1, recharge: 'long' },
      text: "Bonus Action with the book on you: the book's mind appears as a Tiny intangible spectral object within 60 feet, shedding dim light 10 feet. It sees and hears (Darkvision 60 feet) and shares that with you. A number of times per Long Rest equal to your Proficiency Bonus, you can cast a Wizard spell as if from its space. A Bonus Action moves it 30 feet. It ends beyond 300 feet from you, if Dispel Magic hits it, if the book is destroyed, if you die or dismiss it. Once per Long Rest, or expend a spell slot to summon it again.",
    },
    {
      id: 'master-scrivener',
      name: 'Master Scrivener',
      level: 10,
      text: 'When you finish a Long Rest, you can touch your quill to blank paper to copy a level 1 or 2 spell with a casting time of one action from your book onto a scroll, which casts it one level higher; only you can read it, and it vanishes when cast or at your next Long Rest. Crafting spell scrolls with your quill costs half the gold and time.',
    },
    {
      id: 'one-with-the-word',
      name: 'One with the Word',
      level: 14,
      activation: 'reaction',
      uses: { count: 1, recharge: 'long' },
      text: "With the book on you, you have Advantage on Arcana checks. Reaction when you take damage while the book's mind is manifested: dismiss it to negate the damage, then roll 3d6; spells of your choice whose levels total at least that much vanish from the book (if there aren't enough, you drop to 0 HP) and you can't cast them until you finish 1d6 Long Rests. Once per Long Rest.",
    },
  ],
};

const transmutation: SubclassDef = {
  id: 'transmutation-2014',
  classId: 'wizard',
  name: 'School of Transmutation (2014)',
  source: 'phb2014',
  summary: 'A wizard who reshapes matter, carries a transmuter\'s stone and turns into beasts at will (2014).',
  features: [
    SAVANT('Transmutation'),
    {
      id: 'minor-alchemy',
      name: 'Minor Alchemy',
      level: 2,
      text: 'You can turn a nonmagical object made wholly of wood, stone (not gemstone), iron, copper or silver into another of those materials, 1 cubic foot per 10 minutes of work. It reverts after 1 hour or when you lose Concentration (as with a spell).',
    },
    {
      id: 'transmuters-stone',
      name: "Transmuter's Stone",
      level: 6,
      text: "Spend 8 hours making a stone that grants its holder one benefit you choose: Darkvision 60 feet; +10 feet Speed while unencumbered; proficiency in CON saves; or Resistance to Acid, Cold, Fire, Lightning or Thunder (your choice). When you cast a level 1+ Transmutation spell with the stone on you, you can change its benefit. Making a new stone ends the old one.",
    },
    {
      id: 'shapechanger',
      name: 'Shapechanger',
      level: 10,
      uses: { count: 1, recharge: 'short' },
      text: 'You add Polymorph to your spellbook. Once per Short or Long Rest you can cast it without a slot, targeting only yourself and becoming a beast of CR 1 or lower.',
      grants: { spells: [{ id: 'polymorph' }] },
    },
    {
      id: 'master-transmuter',
      name: 'Master Transmuter',
      level: 14,
      activation: 'action',
      text: "Action: use up your transmuter's stone (you can't make another until a Long Rest) for one effect. Major Transformation: over 10 minutes, turn a nonmagical object up to a 5-foot cube into another nonmagical object of similar size and mass and equal or lower value. Panacea: a creature you touch loses all curses, diseases and poisons and regains all its HP. Restore Life: cast Raise Dead on a creature you touch, without a slot or knowing the spell. Restore Youth: a willing creature's apparent age drops by 3d10 years (min 13), without extending its lifespan.",
    },
  ],
};

const warMagic: SubclassDef = {
  id: 'war-magic',
  classId: 'wizard',
  name: 'War Magic',
  source: 'xge2014',
  summary: 'A battle mage who blends evocation and abjuration: deflecting blows, acting fast and storing power surges.',
  features: [
    {
      id: 'arcane-deflection',
      name: 'Arcane Deflection',
      level: 2,
      activation: 'reaction',
      text: "Reaction when an attack hits you or you fail a save: +2 AC against that attack or +4 to that save. Until the end of your next turn you can't cast spells other than cantrips.",
    },
    {
      id: 'tactical-wit',
      grants: { mods: [{ target: 'initiative', value: 'mod:int' }] },
      name: 'Tactical Wit',
      level: 2,
      text: 'Add your INT modifier to your Initiative rolls.',
    },
    {
      id: 'power-surge',
      name: 'Power Surge',
      level: 6,
      text: 'You can hold up to your INT modifier (min 1) power surges. After a Long Rest you have exactly one; you gain one when you end a spell with Dispel Magic or Counterspell, and one if you finish a Short Rest with none. Once per turn when a Wizard spell deals damage to a creature or object, spend a surge to deal extra Force damage equal to half your Wizard level.',
    },
    {
      id: 'durable-magic',
      name: 'Durable Magic',
      grants: { mods: [{ target: 'ac', value: 2, when: 'concentrating' }, { target: 'save', value: 2, when: 'concentrating' }] },
      level: 10,
      text: 'While you are concentrating on a spell, you have a +2 bonus to AC and all saving throws.',
    },
    {
      id: 'deflecting-shroud',
      name: 'Deflecting Shroud',
      level: 14,
      text: 'When you use Arcane Deflection, up to three creatures you choose within 60 feet take Force damage equal to half your Wizard level.',
    },
  ],
};

// ---------------------------------------------------------------------------------------------
// Artificer (Tasha's versions)

function toolProficiency(tool: string): FeatureDef {
  return {
    id: 'tool-proficiency',
    name: 'Tool Proficiency',
    level: 3,
    text: `You gain proficiency with ${tool} (or another kind of Artisan's Tools if you already have it).`,
    grants: { tools: [tool] },
  };
}

const alchemist: SubclassDef = {
  id: 'alchemist-2014',
  classId: 'artificer',
  name: 'Alchemist (2014)',
  source: 'tce2014',
  summary: 'An artificer who brews random experimental elixirs and boosts healing and acid, fire, necrotic or poison magic (2014).',
  features: [
    toolProficiency("Alchemist's Supplies"),
    ...subclassSpells('alchemist', 'Alchemist Spells', ARTIFICER_SPELLS_INTRO, [
      [3, [['healing-word', 'Healing Word'], ['ray-of-sickness', 'Ray of Sickness']]],
      [5, [['flaming-sphere', 'Flaming Sphere'], ['acid-arrow', "Melf's Acid Arrow"]]],
      [9, [['gaseous-form', 'Gaseous Form'], ['mass-healing-word', 'Mass Healing Word']]],
      [13, [['blight', 'Blight'], ['death-ward', 'Death Ward']]],
      [17, [['cloudkill', 'Cloudkill'], ['raise-dead', 'Raise Dead']]],
    ]),
    {
      id: 'experimental-elixir',
      name: 'Experimental Elixir',
      level: 3,
      activation: 'action',
      uses: { count: [0, 0, 1, 1, 1, 2, 2, 2, 2, 2, 2, 2, 2, 2, 3, 3, 3, 3, 3, 3], recharge: 'long' },
      roll: { dice: '2d4+{mod:int}', kind: 'heal', label: 'Healing elixir' },
      text: "After a Long Rest, with Alchemist's Supplies on you, you make a free elixir in an empty flask (two from Artificer level 6, three from 15), rolling a d6 for each one's effect. As an action you can also make one more by expending a spell slot of level 1+, choosing its effect. Drinking or feeding one to an Incapacitated creature is an action; elixirs last until drunk or your next Long Rest. 1 Healing: regain 2d4 + your INT modifier HP. 2 Swiftness: +10 feet Speed for 1 hour. 3 Resilience: +1 AC for 10 minutes. 4 Boldness: add 1d4 to attack rolls and saves for 1 minute. 5 Flight: Fly Speed 10 feet for 10 minutes. 6 Transformation: Alter Self (drinker's choice) for 10 minutes.",
    },
    {
      id: 'elixir-effect',
      name: 'Experimental Elixir: Effect',
      level: 3,
      roll: { dice: '1d6', kind: 'other', label: '1 Healing, 2 Swiftness, 3 Resilience, 4 Boldness, 5 Flight, 6 Transformation' },
      text: 'Roll a d6 for each free elixir you make after a Long Rest to see what it does (see Experimental Elixir).',
    },
    {
      id: 'alchemical-savant',
      name: 'Alchemical Savant',
      level: 5,
      text: "When you cast a spell using Alchemist's Supplies as your focus, add your INT modifier (min +1) to one roll of it that restores HP or deals Acid, Fire, Necrotic or Poison damage.",
      grants: { spellBonus: { damage: { ability: 'int', types: ['acid', 'fire', 'necrotic', 'poison'], once: true }, heal: { ability: 'int' } } },
    },
    {
      id: 'restorative-reagents',
      name: 'Restorative Reagents',
      level: 9,
      uses: { count: 'mod:int', recharge: 'long' },
      text: "Anyone who drinks one of your elixirs also gains 2d6 + your INT modifier Temporary HP (min 1). Using Alchemist's Supplies as your focus, you can cast Lesser Restoration without a slot or preparing it, a number of times per Long Rest equal to your INT modifier (min 1).",
      grants: { spells: [{ id: 'lesser-restoration', free: 'feature' }] },
    },
    {
      id: 'reagents-temp-hp',
      name: 'Restorative Reagents: Elixir',
      level: 9,
      roll: { dice: '2d6+{mod:int}', kind: 'temp', label: 'Temporary HP' },
      text: 'A creature that drinks one of your Experimental Elixirs also gains 2d6 + your INT modifier Temporary HP (minimum 1).',
    },
    {
      id: 'chemical-mastery',
      name: 'Chemical Mastery',
      level: 15,
      text: "You have Resistance to Acid and Poison damage and immunity to the Poisoned condition. Using Alchemist's Supplies as your focus, you can cast Greater Restoration and Heal each once per Long Rest without a slot, preparing them, or Material components.",
      grants: {
        resistances: ['acid', 'poison'],
        conditionImmunities: ['poisoned'],
        spells: [
          { id: 'greater-restoration', free: 1, recharge: 'long' },
          { id: 'heal', free: 1, recharge: 'long', noSlots: true },
        ],
      },
    },
  ],
};

const armorer: SubclassDef = {
  id: 'armorer-2014',
  classId: 'artificer',
  name: 'Armorer (2014)',
  source: 'tce2014',
  summary: 'An artificer fused with a suit of arcane power armor, built as a front-line Guardian or a stealthy Infiltrator (2014).',
  features: [
    {
      id: 'tools-of-the-trade',
      name: 'Tools of the Trade',
      level: 3,
      text: "You gain Heavy armor training and proficiency with Smith's Tools (or another kind of Artisan's Tools if you already have it).",
      grants: { armor: ['heavy'], tools: ["Smith's Tools"] },
    },
    ...subclassSpells('armorer', 'Armorer Spells', ARTIFICER_SPELLS_INTRO, [
      [3, [['magic-missile', 'Magic Missile'], ['thunderwave', 'Thunderwave']]],
      [5, [['mirror-image', 'Mirror Image'], ['shatter', 'Shatter']]],
      [9, [['hypnotic-pattern', 'Hypnotic Pattern'], ['lightning-bolt', 'Lightning Bolt']]],
      [13, [['fire-shield', 'Fire Shield'], ['greater-invisibility', 'Greater Invisibility']]],
      [17, [['passwall', 'Passwall'], ['wall-of-force', 'Wall of Force']]],
    ]),
    {
      id: 'arcane-armor',
      name: 'Arcane Armor',
      level: 3,
      activation: 'action',
      text: "Action, Smith's Tools in hand: the armor you wear becomes Arcane Armor until you don other armor or die. The armor works as a Spellcasting Focus for your Artificer spells. It has no Strength requirement for you, covers your whole body (helmet retracts or deploys as a Bonus Action), replaces missing limbs, can't be removed against your will, and you can don or doff it as an action.",
    },
    {
      id: 'armor-model',
      name: 'Armor Model',
      level: 3,
      text: "Choose a model for your Arcane Armor; you can change it after a Short or Long Rest with Smith's Tools in hand. Its special weapon uses your INT modifier instead of STR or DEX for attack and damage rolls.",
      choices: [
        {
          id: 'model',
          kind: 'option',
          count: 1,
          label: 'Armor model',
          options: [
            {
              id: 'guardian',
              name: 'Guardian',
              text: 'Thunder Gauntlets: each empty gauntlet is a Simple melee weapon dealing 1d8 Thunder; a creature hit has Disadvantage on attacks against anyone but you until the start of your next turn.',
              features: [
                {
                  id: 'defensive-field',
                  roll: { dice: '{level}', kind: 'temp' },
                  name: 'Defensive Field',
                  level: 3,
                  activation: 'bonus',
                  uses: { count: 'pb', recharge: 'long' },
                  text: 'Bonus Action: gain Temporary HP equal to your Artificer level, replacing any you have; you lose them if you doff the armor.',
                },
                {
                  id: 'perfected-guardian',
                  name: 'Perfected Armor: Guardian',
                  level: 15,
                  activation: 'reaction',
                  uses: { count: 'pb', recharge: 'long' },
                  text: 'Reaction when a Huge or smaller creature you can see ends its turn within 30 feet: it makes a STR save against your spell DC or is pulled up to 25 feet straight toward you; if it ends within 5 feet of you, you can make a melee weapon attack against it as part of the Reaction.',
                },
              ],
            },
            {
              id: 'infiltrator',
              name: 'Infiltrator',
              text: 'Lightning Launcher: a Simple ranged weapon (range 90/300) dealing 1d6 Lightning; once on each of your turns a hit with it deals an extra 1d6 Lightning. Powered Steps: +5 feet Speed. Dampening Field: Advantage on Stealth checks (cancelling any armor Disadvantage).',
              grants: { speed: 5 },
              features: [
                {
                  id: 'perfected-infiltrator',
                  name: 'Perfected Armor: Infiltrator',
                  level: 15,
                  text: 'A creature that takes Lightning damage from your launcher glimmers until the start of your next turn: it sheds dim light 5 feet, has Disadvantage on attacks against you, and the next attack roll against it has Advantage and deals an extra 1d6 Lightning on a hit.',
                },
              ],
            },
          ],
        },
      ],
    },
    {
      id: 'extra-attack',
      name: 'Extra Attack',
      level: 5,
      text: 'You attack twice instead of once when you take the Attack action.',
    },
    {
      id: 'armor-modifications',
      name: 'Armor Modifications',
      level: 9,
      text: "Your Arcane Armor counts as four items for Infuse Items: chest piece, boots, helmet and the special weapon; each can hold one infusion, and infusions carry over when you change model. You can infuse 2 more items at once, but they must be parts of the armor.",
    },
    {
      id: 'perfected-armor',
      name: 'Perfected Armor',
      level: 15,
      text: 'Your armor model gains a further benefit (see your model).',
    },
  ],
};

const artillerist: SubclassDef = {
  id: 'artillerist-2014',
  classId: 'artificer',
  name: 'Artillerist (2014)',
  source: 'tce2014',
  summary: 'An artificer who builds magical cannons and turns a wand, staff or rod into an arcane firearm (2014).',
  features: [
    toolProficiency("Woodcarver's Tools"),
    ...subclassSpells('artillerist', 'Artillerist Spells', ARTIFICER_SPELLS_INTRO, [
      [3, [['shield', 'Shield'], ['thunderwave', 'Thunderwave']]],
      [5, [['scorching-ray', 'Scorching Ray'], ['shatter', 'Shatter']]],
      [9, [['fireball', 'Fireball'], ['wind-wall', 'Wind Wall']]],
      [13, [['ice-storm', 'Ice Storm'], ['wall-of-fire', 'Wall of Fire']]],
      [17, [['cone-of-cold', 'Cone of Cold'], ['wall-of-force', 'Wall of Force']]],
    ]),
    {
      id: 'eldritch-cannon',
      name: 'Eldritch Cannon',
      level: 3,
      activation: 'action',
      uses: { count: 1, recharge: 'long' },
      text: "Action, with Woodcarver's or Smith's Tools: create a Small or Tiny (hand-held) cannon within 5 feet, with or without legs. It is a magical object with AC 18, HP equal to five times your Artificer level, immunity to Poison and Psychic damage, and all ability scores 10; Mending restores 2d6 HP. It lasts 1 hour, until 0 HP, or until you dismiss it as an action. Once per Long Rest, or expend a spell slot to make another; only one at a time. Bonus Action within 60 feet: activate it (and walk or climb it 15 feet if it has legs). Flamethrower: 15-foot cone, DEX save, 2d8 Fire (half on a success), lights unattended flammables. Force Ballista: ranged spell attack at a target within 120 feet, 2d8 Force and push a creature 5 feet. Protector: it and creatures you choose within 10 feet gain 1d8 + your INT modifier (min +1) Temporary HP.",
    },
    {
      id: 'activate-cannon',
      name: 'Eldritch Cannon: Activate',
      level: 3,
      activation: 'bonus',
      roll: { dice: '{at:3=2d8,9=3d8}', kind: 'damage', label: 'Fire (Flamethrower) or Force (Force Ballista)', also: { dice: '{at:3=1d8,9=2d8}+{mod:int}', kind: 'temp', label: 'Protector' } },
      text: 'Bonus Action while within 60 feet: activate your cannon (a legged cannon also walks or climbs up to 15 feet) as a Flamethrower, Force Ballista or Protector. From level 9 each of its damage rolls and the Protector roll gain 1d8.',
    },
    {
      id: 'arcane-firearm',
      name: 'Arcane Firearm',
      level: 5,
      text: "After a Long Rest, carve sigils into a wand, staff or rod with Woodcarver's Tools to make it your arcane firearm (the sigils last until you carve another). It is a Spellcasting Focus for your Artificer spells; when you cast one through it, roll a d8 and add it to one of the spell's damage rolls.",
    },
    {
      id: 'explosive-cannon',
      name: 'Explosive Cannon',
      level: 9,
      activation: 'action',
      roll: { dice: '3d8', kind: 'damage', label: 'Force (detonate)' },
      text: "Your cannon's damage rolls gain 1d8. As an action within 60 feet, you can detonate it: it is destroyed and each creature within 20 feet makes a DEX save against your spell DC, taking 3d8 Force (half on a success).",
    },
    {
      id: 'fortified-position',
      name: 'Fortified Position',
      level: 15,
      text: 'You and your allies have Half Cover within 10 feet of your cannon. You can have two cannons at once, create both with one action (not one spell slot) and activate both with one Bonus Action.',
    },
  ],
};

const battleSmith: SubclassDef = {
  id: 'battle-smith-2014',
  classId: 'artificer',
  name: 'Battle Smith (2014)',
  source: 'tce2014',
  summary: 'An artificer soldier with martial weapons, Intelligence-powered magic weapons and a loyal steel defender (2014).',
  features: [
    toolProficiency("Smith's Tools"),
    ...subclassSpells('battle-smith', 'Battle Smith Spells', ARTIFICER_SPELLS_INTRO, [
      [3, [['heroism', 'Heroism'], ['shield', 'Shield']]],
      [5, [['branding-smite', 'Branding Smite'], ['warding-bond', 'Warding Bond']]],
      [9, [['aura-of-vitality', 'Aura of Vitality'], ['conjure-barrage', 'Conjure Barrage']]],
      [13, [['aura-of-purity', 'Aura of Purity'], ['fire-shield', 'Fire Shield']]],
      [17, [['banishing-smite', 'Banishing Smite'], ['mass-cure-wounds', 'Mass Cure Wounds']]],
    ]),
    {
      id: 'battle-ready',
      name: 'Battle Ready',
      level: 3,
      text: 'You gain proficiency with Martial weapons, and you can use your INT modifier instead of STR or DEX for attack and damage rolls with magic weapons.',
      grants: { weapons: ['martial'] },
    },
    {
      id: 'steel-defender',
      name: 'Steel Defender',
      level: 3,
      text: "You build a steel defender (Medium construct, two or four legs) that obeys you. AC 15; HP 2 + your INT modifier + 5 × Artificer level (that many d8 Hit Dice); Speed 40 ft; STR 14, DEX 12, CON 14, INT 4, WIS 10, CHA 6; DEX and CON saves and Athletics add your PB, Perception adds twice your PB; immune to Poison and to Charmed, Exhaustion and Poisoned; Darkvision 60 ft; understands your languages; can't be surprised. Force-Empowered Rend: melee, your spell attack modifier, reach 5 ft, 1d8 + PB Force. Repair (3/day): it or a construct or object within 5 feet regains 2d8 + PB HP. Deflect Attack (Reaction): an attacker within 5 feet has Disadvantage against a target other than the defender. It acts right after you on your initiative, taking the Dodge action unless you use a Bonus Action to command another action (any action if you are Incapacitated). Mending heals it 2d6. If it died within the last hour, an action with Smith's Tools within 5 feet and a level 1+ spell slot revives it at full HP after 1 minute. After a Long Rest with Smith's Tools you can build a new one (the old one perishes); it perishes if you die.",
    },
    {
      id: 'command-steel-defender',
      name: 'Steel Defender: Command',
      level: 3,
      activation: 'bonus',
      roll: { dice: '1d8+{pb}', kind: 'damage', label: 'Force (Force-Empowered Rend)' },
      text: 'Bonus Action: command your steel defender to take an action, such as Force-Empowered Rend or Repair (otherwise it takes the Dodge action).',
    },
    {
      id: 'extra-attack',
      name: 'Extra Attack',
      level: 5,
      text: 'You attack twice instead of once when you take the Attack action.',
    },
    {
      id: 'arcane-jolt',
      name: 'Arcane Jolt',
      roll: { dice: '{at:9=2d6,15=4d6}', kind: 'damage', label: 'Force', onHit: { weapon: 'magic', oncePerTurn: true, spends: true } },
      level: 9,
      uses: { count: 'mod:int', recharge: 'long' },
      text: 'When you hit with a magic weapon attack or your steel defender hits, you can deal an extra 2d6 Force to the target, or heal a creature or object you can see within 30 feet of the target for 2d6 HP. Once per turn.',
    },
    {
      id: 'improved-defender',
      name: 'Improved Defender',
      level: 15,
      text: "Arcane Jolt's damage and healing rise to 4d6. Your steel defender gains +2 AC, and its Deflect Attack deals 1d4 + your INT modifier Force damage to the attacker.",
    },
  ],
};

export const SUBCLASSES_2014_4: SubclassDef[] = [
  aberrantMind,
  clockworkSoul,
  draconicBloodline,
  divineSoul,
  lunarSorcery,
  shadowMagic,
  stormSorcery,
  wildMagic,
  pyromancy,
  archfey,
  celestial,
  fathomless,
  fiend,
  genie,
  greatOldOne,
  hexblade,
  undead,
  undying,
  abjuration,
  bladesinging,
  chronurgy,
  conjuration,
  divination,
  enchantment,
  evocation,
  graviturgy,
  illusion,
  necromancy,
  orderOfScribes,
  transmutation,
  warMagic,
  alchemist,
  armorer,
  artillerist,
  battleSmith,
];
