/**
 * Unearthed Arcana playtest spells (latest version of each), mostly from the Psion Update, plus
 * Mind Blast (Underdark Options). Descriptions are short summaries in our own words.
 */
import type { SpellDef } from '../types';

export const UA_SPELLS: SpellDef[] = [
  // ───────────────────────────── Cantrips ─────────────────────────────
  {
    id: 'telekinetic-fling', name: 'Telekinetic Fling', source: 'ua', level: 0, school: 'evocation',
    classes: ['psion'],
    castingTime: 'Action', range: '60 feet', components: { v: false, s: true },
    duration: 'Instantaneous', concentration: false, ritual: false,
    attackOrSave: 'Ranged attack', effect: '1d10 Force',
    text: 'Hurl a loose nonmagical object of 1 to 5 pounds within 10 feet of you at a creature in range: make a ranged spell attack, dealing 1d10 Force damage on a hit. The object then drops harmlessly.',
    upcast: 'Damage rises to 2d10 at level 5, 3d10 at level 11 and 4d10 at level 17.',
  },
  // ───────────────────────────── Level 1 ─────────────────────────────
  {
    id: 'life-siphon', name: 'Life Siphon', source: 'ua', level: 1, school: 'evocation',
    classes: ['psion'],
    castingTime: 'Action', range: '120 feet', components: { v: false, s: true },
    duration: 'Instantaneous', concentration: false, ritual: false,
    attackOrSave: 'Ranged attack', effect: '1d10 Psychic',
    text: 'Fire an orb of life-fuelled psionic energy: make a ranged spell attack, dealing 1d10 Psychic damage on a hit. You can spend one Hit Point Die to add 1d10 damage.',
    upcast: '+1d10 damage, and you can spend one more Hit Point Die, per slot level above 1.',
  },
  // ───────────────────────────── Level 2 ─────────────────────────────
  {
    id: 'ectoplasmic-trail', name: 'Ectoplasmic Trail', source: 'ua', level: 2, school: 'necromancy',
    classes: ['psion', 'warlock'],
    castingTime: 'Bonus Action', range: 'Self', components: { v: true, s: true },
    duration: 'Instantaneous', concentration: false, ritual: false,
    effect: '2d8 Necrotic, -10 ft Speed',
    text: "Until the end of your turn you can move through creatures' spaces as Difficult Terrain without provoking Opportunity Attacks (ending in one returns you to your last free space). Each creature whose space you enter is coated until the end of your next turn: -10 feet Speed and 2d8 Necrotic damage at the start of its turn.",
    upcast: 'Your Speed rises by 10 feet during the spell per slot level above 2.',
  },
  {
    id: 'ego-whip', name: 'Ego Whip', source: 'ua', level: 2, school: 'enchantment',
    classes: ['psion'],
    castingTime: 'Reaction', range: '120 feet', components: { v: true, s: false },
    duration: 'Instantaneous', concentration: false, ritual: false,
    attackOrSave: 'CHA save', effect: '-1d8 to the roll',
    text: 'Reaction when a creature you can see within 30 feet makes a CHA check or save: it makes a CHA save, and on a failure subtracts 1d8 from that check or save.',
  },
  {
    id: 'tashas-mind-whip', name: "Tasha's Mind Whip", source: 'ua', level: 2, school: 'enchantment',
    classes: ['psion', 'sorcerer', 'wizard'],
    castingTime: 'Action', range: '90 feet', components: { v: true, s: false },
    duration: 'Instantaneous', concentration: false, ritual: false,
    attackOrSave: 'INT save', effect: '3d6 Psychic',
    text: 'A creature you can see makes an INT save. On a failure it takes 3d6 Psychic damage, cannot make Opportunity Attacks until the end of its next turn, and on that turn gets only one of a move, an action or a Bonus Action; on a success it takes half damage.',
    upcast: 'One more target per slot level above 2.',
  },
  // ───────────────────────────── Level 3 ─────────────────────────────
  {
    id: 'bleeding-darkness', name: 'Bleeding Darkness', source: 'ua', level: 3, school: 'evocation',
    classes: ['psion', 'warlock', 'wizard'],
    castingTime: 'Action', range: '60 feet', components: { v: true, s: true, m: 'a vial of rare ink worth 50+ GP' },
    duration: 'Up to 1 minute', concentration: true, ritual: false,
    attackOrSave: 'CON save', effect: '3d8 Cold, Blinded',
    text: 'A 10-foot-radius void above you pours unlit magical Darkness into a 10-foot-radius, 40-foot-tall Cylinder of Difficult Terrain until your next turn. Creatures there (when it appears, on entering or ending a turn, once per turn) make a CON save or take 3d8 Cold damage and are Blinded until the end of their next turn. As a Magic action, move the void up to 20 feet and pour again.',
    upcast: '+1d8 damage per slot level above 3.',
  },
  {
    id: 'enemies-abound', name: 'Enemies Abound', source: 'ua', level: 3, school: 'enchantment',
    classes: ['bard', 'psion', 'sorcerer', 'warlock', 'wizard'],
    castingTime: 'Action', range: '120 feet', components: { v: true, s: true },
    duration: 'Up to 1 minute', concentration: true, ritual: false,
    attackOrSave: 'INT save', effect: 'Frightened',
    text: 'A creature you can see makes an INT save or is Frightened for the duration: it treats everyone as an enemy, picks targets at random among creatures in reach, and must take every Opportunity Attack it can. It repeats the save whenever it takes damage, ending the spell on a success.',
  },
  {
    id: 'intellect-fortress', name: 'Intellect Fortress', source: 'ua', level: 3, school: 'abjuration',
    classes: ['artificer', 'bard', 'psion', 'sorcerer', 'warlock', 'wizard'],
    castingTime: 'Action', range: '30 feet', components: { v: true, s: false },
    duration: 'Up to 1 hour', concentration: true, ritual: false,
    effect: 'Psychic Resistance, Adv. INT/WIS/CHA saves',
    text: 'One willing creature you can see gains Resistance to Psychic damage and Advantage on INT, WIS and CHA saving throws for the duration.',
    upcast: 'One more target per slot level above 3.',
  },
  {
    id: 'summon-astral-entity', name: 'Summon Astral Entity', source: 'ua', level: 3, school: 'conjuration',
    classes: ['psion', 'sorcerer', 'warlock', 'wizard'],
    castingTime: 'Action', range: '90 feet', components: { v: true, s: true, m: 'a gem or crystal worth 300+ GP' },
    duration: 'Up to 1 hour', concentration: true, ritual: false,
    effect: 'Summon',
    text: 'Summon a Crystal, Ectoplasmic or Ghostly psionic spirit (Medium Aberration, AC 11 + spell level, +2 for Crystal; 40 HP + 10 per level above 3; Psychic immunity; telepathy 60 ft) that acts right after you and obeys your commands. It makes attacks equal to half the spell level: Crystal Strike (melee, 1d10 + 3 + level Piercing, can halve a melee hit and teleport 30 ft), Ectoplasmic Splash (30 ft, 1d6 + 3 + level Psychic, slows nearby creatures) or Ephemeral Ray (120 ft, 1d8 + 3 + level Psychic); Ghostly ones fly 30 ft and the non-Crystal kinds pass through creatures and objects.',
    upcast: "Use the slot's level as the spell's level in the stat block.",
  },
  {
    id: 'telekinetic-crush', name: 'Telekinetic Crush', source: 'ua', level: 3, school: 'transmutation',
    classes: ['psion', 'sorcerer', 'warlock'],
    castingTime: 'Action', range: '120 feet', components: { v: true, s: false },
    duration: 'Instantaneous', concentration: false, ritual: false,
    attackOrSave: 'STR save', effect: '5d6 Force, Prone',
    text: 'Crushing force fills a 30-foot Cube in range. Each creature there makes a STR save, taking 5d6 Force damage and falling Prone on a failure, or half damage on a success.',
    upcast: '+1d6 damage per slot level above 3.',
  },
  // ───────────────────────────── Level 4 ─────────────────────────────
  {
    id: 'life-inversion-field', name: 'Life Inversion Field', source: 'ua', level: 4, school: 'abjuration',
    classes: ['cleric', 'psion', 'sorcerer'],
    castingTime: 'Action', range: 'Self', components: { v: true, s: true },
    duration: 'Up to 1 minute', concentration: true, ritual: false,
    attackOrSave: 'CON save', effect: 'Heal 4d8; Necrotic',
    text: 'You heal 4d8 Hit Points and radiate a 30-foot Emanation. Whenever you regain Hit Points, a creature you can see in it makes a CON save (once per turn) or takes Necrotic damage equal to half the healing (round up).',
    upcast: '+1d8 healing per slot level above 4.',
  },
  {
    id: 'raulothims-psychic-lance', name: "Raulothim's Psychic Lance", source: 'ua', level: 4, school: 'enchantment',
    classes: ['bard', 'psion', 'sorcerer', 'warlock', 'wizard'],
    castingTime: 'Action', range: '120 feet', components: { v: true, s: false },
    duration: 'Instantaneous', concentration: false, ritual: false,
    attackOrSave: 'INT save', effect: '7d6 Psychic, Incapacitated',
    text: "Target a creature you can see, or speak a creature's true name to target it unseen if it is in range. It makes an INT save, taking 7d6 Psychic damage and becoming Incapacitated until your next turn on a failure, or half damage on a success.",
    upcast: '+1d6 damage per slot level above 4.',
  },
  // ───────────────────────────── Level 6 ─────────────────────────────
  {
    id: 'mental-prison', name: 'Mental Prison', source: 'ua', level: 6, school: 'illusion',
    classes: ['bard', 'psion', 'sorcerer', 'wizard'],
    castingTime: 'Action', range: '60 feet', components: { v: false, s: true },
    duration: 'Up to 1 minute', concentration: true, ritual: false,
    attackOrSave: 'INT save', effect: '8d10 Psychic, Charmed',
    text: 'A creature you can see makes an INT save. On a failure it takes 8d10 Psychic damage and is Charmed (and Restrained) inside a deadly-looking illusory cell it cannot see past; leaving it or reaching through it deals 5d10 Psychic damage and ends the spell. On a success it takes half damage and the spell ends.',
  },
  {
    id: 'mind-blast', name: 'Mind Blast', source: 'ua', level: 6, school: 'evocation',
    classes: ['psion'],
    castingTime: 'Action', range: 'Self (60-foot cone)', components: { v: false, s: true },
    duration: 'Instantaneous', concentration: false, ritual: false,
    attackOrSave: 'INT save', effect: '6d8 Psychic, Stunned',
    text: 'Each creature in a 60-foot Cone makes an INT save, taking 6d8 Psychic damage and being Stunned until the start of your next turn on a failure, or half damage on a success.',
    upcast: '+1d8 damage per slot level above 6.',
  },
  {
    id: 'psionic-blast', name: 'Psionic Blast', source: 'ua', level: 6, school: 'evocation',
    classes: ['psion', 'wizard'],
    castingTime: 'Action', range: 'Self (60-foot cone)', components: { v: true, s: true, m: 'unspecified' },
    duration: 'Instantaneous', concentration: false, ritual: false,
    attackOrSave: 'INT save', effect: '6d8 Psychic, Stunned',
    text: 'A concussive psionic burst: each creature in a 60-foot Cone makes an INT save, taking 6d8 Psychic damage and being Stunned until the start of your next turn on a failure, or half damage on a success.',
    upcast: '+1d8 damage per slot level above 6.',
  },
  {
    id: 'thought-form', name: 'Thought Form', source: 'ua', level: 6, school: 'transmutation',
    classes: ['psion'],
    castingTime: 'Bonus Action', range: 'Self', components: { v: true, s: false, m: 'brain matter in a vessel worth 500+ GP' },
    duration: 'Up to 1 minute', concentration: true, ritual: false,
    effect: 'Fly 60 ft, regain slots',
    text: 'You become a psionic spirit: immune to Poison and Psychic damage and to Exhaustion, with a 60-foot hovering Fly Speed and the ability to pass through occupied spaces (1d10 Force if you end a turn inside one). As a Magic action, touch a creature and roll 1d6: it regains one spell slot of up to half the roll (round up), once per Long Rest per creature.',
  },
  // ───────────────────────────── Level 8 ─────────────────────────────
  {
    id: 'abi-dalzims-horrid-wilting', name: "Abi-Dalzim's Horrid Wilting", source: 'ua', level: 8, school: 'necromancy',
    classes: ['psion', 'sorcerer', 'wizard'],
    castingTime: 'Action', range: '150 feet', components: { v: true, s: true, m: 'a bit of sponge' },
    duration: 'Instantaneous', concentration: false, ritual: false,
    attackOrSave: 'CON save', effect: '12d8 Necrotic',
    text: 'Drain the moisture from a 30-foot Cube in range: each creature there makes a CON save, taking 12d8 Necrotic damage on a failure or half on a success. Constructs always succeed, Plants always fail, and ordinary plants in the area wither.',
  },
  // ───────────────────────────── Level 9 ─────────────────────────────
  {
    id: 'psychic-scream', name: 'Psychic Scream', source: 'ua', level: 9, school: 'enchantment',
    classes: ['bard', 'psion', 'sorcerer', 'warlock'],
    castingTime: 'Action', range: '90 feet', components: { v: false, s: true },
    duration: 'Instantaneous', concentration: false, ritual: false,
    attackOrSave: 'INT save', effect: '14d6 Psychic, Stunned',
    text: 'Up to ten creatures you can see with INT 3 or higher make an INT save, taking 14d6 Psychic damage and becoming Stunned on a failure (repeating the save at the end of each turn), or half damage on a success. A creature reduced to 0 HP by it has its head burst.',
  },
];
