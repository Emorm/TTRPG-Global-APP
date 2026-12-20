/**
 * SRD 5.2.1 spells of levels 4–9 (D&D 2024 free rules, CC-BY-4.0).
 * Descriptions are short summaries in our own words, not the SRD text.
 */
import type { SpellDef, SpellSchool } from '../types';

type SpellInput = Omit<SpellDef, 'id' | 'source' | 'components' | 'concentration' | 'ritual'> & {
  /** Verbal/somatic components, e.g. 'VS', 'V', 'S'. */
  comp: string;
  /** Material component, short. */
  m?: string;
  /** Defaults to true when the duration starts with "Up to". */
  concentration?: boolean;
  ritual?: boolean;
};

const slug = (name: string) =>
  name
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

function spell({ comp, m, concentration, ritual, ...rest }: SpellInput): SpellDef {
  return {
    id: slug(rest.name),
    source: 'srd',
    ...rest,
    components: m ? { v: comp.includes('V'), s: comp.includes('S'), m } : { v: comp.includes('V'), s: comp.includes('S') },
    concentration: concentration ?? rest.duration.startsWith('Up to'),
    ritual: ritual ?? false,
  };
}

const L4 = 4;
const L5 = 5;
const L6 = 6;
const L7 = 7;
const L8 = 8;
const L9 = 9;
const abj: SpellSchool = 'abjuration';
const con: SpellSchool = 'conjuration';
const div: SpellSchool = 'divination';
const enc: SpellSchool = 'enchantment';
const evo: SpellSchool = 'evocation';
const ill: SpellSchool = 'illusion';
const nec: SpellSchool = 'necromancy';
const tra: SpellSchool = 'transmutation';

const LIST: SpellDef[] = [
  // ───────────────────────────── Level 4 ─────────────────────────────
  spell({
    name: 'Arcane Eye', level: L4, school: div, classes: ['cleric', 'wizard'],
    castingTime: 'Action', range: '30 feet', comp: 'VS', m: 'a bit of bat fur', duration: 'Up to 1 hour',
    effect: 'Scout',
    text: 'You create an Invisible, floating eye with Darkvision 60 ft that sees in every direction. As a Bonus Action you can move it up to 30 feet; it can pass through openings as small as 1 inch.',
  }),
  spell({
    name: 'Aura of Life', level: L4, school: abj, classes: ['cleric', 'paladin'],
    castingTime: 'Action', range: 'Self', comp: 'V', duration: 'Up to 10 minutes',
    effect: 'Buff',
    text: 'A 30-foot Emanation surrounds you. Allies in it have Resistance to Necrotic damage and their Hit Point maximum can\'t be reduced, and an ally there with 0 HP regains 1 HP when it starts its turn in the aura.',
  }),
  spell({
    name: 'Banishment', level: L4, school: abj, classes: ['cleric', 'paladin', 'sorcerer', 'warlock', 'wizard'],
    castingTime: 'Action', range: '30 feet', comp: 'VS', m: 'a pentacle', duration: 'Up to 1 minute',
    attackOrSave: 'CHA save', effect: 'Banish',
    text: 'One creature you can see makes a CHA save; on a failure it is sent to a harmless demiplane and is Incapacitated there until the spell ends. If it is from another plane and the spell lasts the full minute, it goes back to its home plane instead of returning.',
    upcast: 'One extra creature for each slot level above 4.',
  }),
  spell({
    name: 'Black Tentacles', level: L4, school: con, classes: ['wizard'],
    castingTime: 'Action', range: '90 feet', comp: 'VS', m: 'a tentacle', duration: 'Up to 1 minute',
    attackOrSave: 'STR save', effect: '3d6 Bludgeoning',
    text: 'Writhing tentacles fill a 20-foot square, which becomes Difficult Terrain. A creature in the area when it appears, or that enters it or ends its turn there, makes a STR save or takes 3d6 Bludgeoning damage and is Restrained; a Restrained creature can take an action to make a STR (Athletics) check against your spell save DC to escape.',
  }),
  spell({
    name: 'Blight', level: L4, school: nec, classes: ['druid', 'sorcerer', 'warlock', 'wizard'],
    castingTime: 'Action', range: '30 feet', comp: 'VS', duration: 'Instantaneous',
    attackOrSave: 'CON save', effect: '8d8 Necrotic',
    text: 'One creature makes a CON save, taking 8d8 Necrotic damage on a failure or half on a success. Plant creatures save with Disadvantage and take maximum damage; a nonmagical plant that isn\'t a creature simply withers and dies.',
    upcast: '+1d8 damage for each slot level above 4.',
  }),
  spell({
    name: 'Charm Monster', level: L4, school: enc, classes: ['bard', 'druid', 'sorcerer', 'warlock', 'wizard'],
    castingTime: 'Action', range: '30 feet', comp: 'VS', duration: '1 hour',
    attackOrSave: 'WIS save', effect: 'Charmed',
    text: 'One creature makes a WIS save (with Advantage if you or your allies are fighting it) or is Charmed by you until the spell ends or you or your allies damage it. It knows it was charmed when the spell ends.',
    upcast: 'One extra creature for each slot level above 4.',
  }),
  spell({
    name: 'Compulsion', level: L4, school: enc, classes: ['bard'],
    castingTime: 'Action', range: '30 feet', comp: 'VS', duration: 'Up to 1 minute',
    attackOrSave: 'WIS save', effect: 'Charmed, forced move',
    text: 'Each creature of your choice that you can see in range makes a WIS save or is Charmed. As a Bonus Action you name a direction, and each Charmed target must spend its movement on its next turn going that way; it repeats the save at the end of each of its turns.',
  }),
  spell({
    name: 'Confusion', level: L4, school: enc, classes: ['bard', 'druid', 'sorcerer', 'wizard'],
    castingTime: 'Action', range: '90 feet', comp: 'VS', m: 'three nut shells', duration: 'Up to 1 minute',
    attackOrSave: 'WIS save', effect: 'Control',
    text: 'Each creature in a 10-foot-radius Sphere makes a WIS save. On a failure it can\'t take Reactions and rolls 1d10 at the start of each turn to see whether it wanders, does nothing, attacks a random creature, or acts normally; it repeats the save at the end of each of its turns.',
    upcast: 'The Sphere\'s radius grows by 5 feet for each slot level above 4.',
  }),
  spell({
    name: 'Conjure Minor Elementals', level: L4, school: con, classes: ['druid', 'wizard'],
    castingTime: 'Action', range: 'Self', comp: 'VS', duration: 'Up to 10 minutes',
    effect: '+2d8 elemental',
    text: 'Elemental spirits fill a 15-foot Emanation around you, which is Difficult Terrain for your enemies. Whenever one of your attacks hits a creature in the Emanation, it takes an extra 2d8 Acid, Cold, Fire or Lightning damage (your choice when you cast).',
    upcast: '+1d8 extra damage for each slot level above 4.',
  }),
  spell({
    name: 'Conjure Woodland Beings', level: L4, school: con, classes: ['druid', 'ranger'],
    castingTime: 'Action', range: 'Self', comp: 'VS', duration: 'Up to 10 minutes',
    attackOrSave: 'WIS save', effect: '5d8 Force',
    text: 'Fey spirits fill a 10-foot Emanation around you, and you can Disengage as a Bonus Action. When you cast it and whenever the Emanation enters a creature\'s space or a creature enters it or ends its turn there (once per turn), that creature makes a WIS save, taking 5d8 Force damage on a failure or half on a success.',
    upcast: '+1d8 damage for each slot level above 4.',
  }),
  spell({
    name: 'Control Water', level: L4, school: tra, classes: ['cleric', 'druid', 'wizard'],
    castingTime: 'Action', range: '300 feet', comp: 'VS', m: 'a mixture of water and dust', duration: 'Up to 10 minutes',
    effect: 'Control',
    text: 'You control standing or flowing water in a Cube up to 100 feet on a side: flood it, part it, redirect its flow, or create a whirlpool. You can switch the effect as a Magic action; a whirlpool can pull creatures in and batter them.',
  }),
  spell({
    name: 'Death Ward', level: L4, school: abj, classes: ['cleric', 'paladin'],
    castingTime: 'Action', range: 'Touch', comp: 'VS', duration: '8 hours',
    effect: 'Buff',
    text: 'The first time the target would drop to 0 Hit Points, it drops to 1 HP instead and the spell ends. If it is hit by an effect that would kill it outright without dealing damage, that effect is negated and the spell ends.',
  }),
  spell({
    name: 'Dimension Door', level: L4, school: con, classes: ['bard', 'sorcerer', 'warlock', 'wizard'],
    castingTime: 'Action', range: '500 feet', comp: 'V', duration: 'Instantaneous',
    effect: 'Teleport',
    text: 'You teleport to a spot within range that you can see, picture, or describe by distance and direction, and can bring one willing creature of your size or smaller within 5 feet. If the spot is occupied, you and the other creature each take 4d6 Force damage and the teleport fails.',
  }),
  spell({
    name: 'Divination', level: L4, school: div, classes: ['cleric', 'druid', 'wizard'],
    castingTime: 'Action', range: 'Self', comp: 'VS', m: 'incense worth 25+ GP, consumed', duration: 'Instantaneous',
    ritual: true, effect: 'Answer',
    text: 'You ask one question about a goal, event or activity happening within the next 7 days and get a truthful (possibly cryptic) reply. Each extra casting before a Long Rest has a cumulative 25% chance of giving a random reading.',
  }),
  spell({
    name: 'Dominate Beast', level: L4, school: enc, classes: ['druid', 'ranger', 'sorcerer'],
    castingTime: 'Action', range: '60 feet', comp: 'VS', duration: 'Up to 1 minute',
    attackOrSave: 'WIS save', effect: 'Charmed',
    text: 'A Beast makes a WIS save (with Advantage if you or allies are fighting it) or is Charmed and follows your telepathic commands. Each time it takes damage it repeats the save, ending the spell on a success.',
    upcast: 'Lasts up to 10 minutes with a level 5 slot, 1 hour with level 6, 8 hours with level 7+.',
  }),
  spell({
    name: 'Fabricate', level: L4, school: tra, classes: ['wizard'],
    castingTime: '10 minutes', range: '120 feet', comp: 'VS', duration: 'Instantaneous',
    effect: 'Utility',
    text: 'You turn raw materials into a finished product of the same material, such as wood into a bridge or flax into clothes, up to a 10-foot Cube (5-foot Cube for minerals). Fine items like jewelry or weapons need proficiency with the matching tools.',
  }),
  spell({
    name: 'Faithful Hound', level: L4, school: con, classes: ['wizard'],
    castingTime: 'Action', range: '30 feet', comp: 'VS', m: 'a silver whistle', duration: '8 hours',
    attackOrSave: 'Melee attack', effect: '4d8 Force',
    text: 'An Invisible phantom watchdog guards a spot, sees Invisible and Ethereal creatures, and barks loudly when an unwelcome creature comes within 30 feet. At the start of each of your turns it bites one enemy within 5 feet of it, using your spell attack bonus, for 4d8 Force damage.',
  }),
  spell({
    name: 'Fire Shield', level: L4, school: evo, classes: ['druid', 'sorcerer', 'wizard'],
    castingTime: 'Action', range: 'Self', comp: 'VS', m: 'a bit of phosphorus or a firefly', duration: '10 minutes',
    effect: '2d8 Fire/Cold',
    text: 'Wispy flames wreathe you: a warm shield gives Resistance to Cold damage, a chill shield Resistance to Fire damage. Whenever a creature within 5 feet hits you with a melee attack, it takes 2d8 Fire (warm) or Cold (chill) damage.',
  }),
  spell({
    name: 'Freedom of Movement', level: L4, school: abj, classes: ['bard', 'cleric', 'druid', 'ranger'],
    castingTime: 'Action', range: 'Touch', comp: 'VS', m: 'a leather strap', duration: '1 hour',
    effect: 'Buff',
    text: 'For the duration, the target ignores Difficult Terrain, its Speed can\'t be reduced, and it can\'t be Paralyzed or Restrained by magic. It can spend 5 feet of movement to escape a grapple, and being underwater doesn\'t penalize its movement or attacks.',
    upcast: 'One extra creature for each slot level above 4.',
  }),
  spell({
    name: 'Giant Insect', level: L4, school: con, classes: ['druid'],
    castingTime: 'Action', range: '60 feet', comp: 'VS', duration: 'Up to 10 minutes',
    effect: 'Summon',
    text: 'You summon a giant centipede, spider or wasp spirit that uses the Giant Insect stat block; it obeys your commands, acting on your turn, and you command it as part of your Bonus Action. It vanishes at 0 HP or when the spell ends.',
    upcast: 'Use the slot\'s level for the spell level in the stat block.',
  }),
  spell({
    name: 'Greater Invisibility', level: L4, school: ill, classes: ['bard', 'sorcerer', 'wizard'],
    castingTime: 'Action', range: 'Touch', comp: 'VS', duration: 'Up to 1 minute',
    effect: 'Invisible',
    text: 'A creature you touch has the Invisible condition for the duration, and it doesn\'t end when the creature attacks or casts spells.',
  }),
  spell({
    name: 'Guardian of Faith', level: L4, school: con, classes: ['cleric'],
    castingTime: 'Action', range: '30 feet', comp: 'V', duration: '8 hours',
    attackOrSave: 'DEX save', effect: '20 Radiant',
    text: 'A Large spectral guardian occupies a space you choose. An enemy that moves within 10 feet of it for the first time on a turn, or starts its turn there, makes a DEX save, taking 20 Radiant damage on a failure or half on a success; the guardian vanishes after dealing 60 damage in total.',
  }),
  spell({
    name: 'Hallucinatory Terrain', level: L4, school: ill, classes: ['bard', 'druid', 'warlock', 'wizard'],
    castingTime: '10 minutes', range: '300 feet', comp: 'VS', m: 'a mushroom', duration: '24 hours',
    effect: 'Illusion',
    text: 'Natural terrain in a 150-foot Cube looks, sounds and smells like another kind of natural terrain; structures and creatures are unchanged. A creature can take the Study action to make an INT (Investigation) check against your spell save DC to see through it.',
  }),
  spell({
    name: 'Ice Storm', level: L4, school: evo, classes: ['druid', 'sorcerer', 'wizard'],
    castingTime: 'Action', range: '300 feet', comp: 'VS', m: 'a mitten', duration: 'Instantaneous',
    attackOrSave: 'DEX save', effect: '2d10 Bludg. + 4d6 Cold',
    text: 'Hail pounds a 20-foot-radius, 40-foot-high Cylinder. Each creature there makes a DEX save, taking 2d10 Bludgeoning and 4d6 Cold damage on a failure or half on a success, and the area is Difficult Terrain until the end of your next turn.',
    upcast: '+1d10 Bludgeoning damage for each slot level above 4.',
  }),
  spell({
    name: 'Locate Creature', level: L4, school: div, classes: ['bard', 'cleric', 'druid', 'paladin', 'ranger', 'wizard'],
    castingTime: 'Action', range: 'Self', comp: 'VS', m: 'fur from a bloodhound', duration: 'Up to 1 hour',
    effect: 'Detect',
    text: 'You sense the direction of a creature you are familiar with, or the nearest creature of a specific kind you have seen up close, if it is within 1,000 feet. Running water at least 10 feet wide blocks the spell, as does the target being in a different form you haven\'t seen.',
  }),
  spell({
    name: 'Phantasmal Killer', level: L4, school: ill, classes: ['bard', 'wizard'],
    castingTime: 'Action', range: '120 feet', comp: 'VS', duration: 'Up to 1 minute',
    attackOrSave: 'WIS save', effect: '4d10 Psychic',
    text: 'One creature makes a WIS save. On a failure it takes 4d10 Psychic damage and has Disadvantage on ability checks and attack rolls, repeating the save at the end of each of its turns (taking 4d10 again on each failure); on any success it takes half damage and the spell ends.',
    upcast: '+1d10 damage for each slot level above 4.',
  }),
  spell({
    name: 'Polymorph', level: L4, school: tra, classes: ['bard', 'druid', 'sorcerer', 'wizard'],
    castingTime: 'Action', range: '60 feet', comp: 'VS', m: 'a caterpillar cocoon', duration: 'Up to 1 hour',
    attackOrSave: 'WIS save', effect: 'Transform',
    text: 'A creature makes a WIS save (willing ones can skip it) or turns into a Beast whose Challenge Rating is no higher than its own (or its level), gaining Temporary HP equal to the Beast\'s HP. It uses the Beast\'s game statistics but keeps its personality, can\'t speak or cast spells, and reverts when the Temporary HP is gone or the spell ends.',
  }),
  spell({
    name: 'Private Sanctum', level: L4, school: abj, classes: ['wizard'],
    castingTime: '10 minutes', range: '120 feet', comp: 'VS', m: 'a thin sheet of lead', duration: '24 hours',
    effect: 'Ward',
    text: 'You ward a Cube up to 100 feet on a side, choosing any of: sound can\'t pass its edge, it looks dark and foggy from outside, divination sensors can\'t enter it, creatures in it can\'t be targeted by divination, and nothing can teleport or plane-shift into or out of it. Casting it in the same place every day for a year makes it permanent.',
    upcast: 'The Cube can be 100 feet larger on a side for each slot level above 4.',
  }),
  spell({
    name: 'Resilient Sphere', level: L4, school: abj, classes: ['wizard'],
    castingTime: 'Action', range: '30 feet', comp: 'VS', m: 'a glass sphere', duration: 'Up to 1 minute',
    attackOrSave: 'DEX save', effect: 'Imprison',
    text: 'A Large or smaller creature or object is enclosed in a sphere of force (a creature makes a DEX save to avoid it). Nothing passes through the sphere, it can\'t be damaged, and the creature inside can roll it at half Speed; Disintegrate destroys it.',
  }),
  spell({
    name: 'Secret Chest', level: L4, school: con, classes: ['wizard'],
    castingTime: 'Action', range: 'Touch', comp: 'VS', m: 'a chest worth 5,000+ GP and a Tiny replica worth 50+ GP', duration: 'Until dispelled',
    effect: 'Utility',
    text: 'You hide a chest (up to 12 cubic feet of contents) on the Ethereal Plane, and can recall it with a Magic action while touching its replica, or send it back again. After 60 days there is a cumulative 5% chance each day that the effect ends and the chest is lost.',
  }),
  spell({
    name: 'Stone Shape', level: L4, school: tra, classes: ['cleric', 'druid', 'wizard'],
    castingTime: 'Action', range: 'Touch', comp: 'VS', m: 'soft clay', duration: 'Instantaneous',
    effect: 'Utility',
    text: 'You reshape a Medium or smaller stone object, or a section of stone no more than 5 feet in any dimension, into any form, such as a weapon, coffer or passage. Simple hinges or latches are possible, but not fine mechanisms.',
  }),
  spell({
    name: 'Stoneskin', level: L4, school: tra, classes: ['druid', 'ranger', 'sorcerer', 'wizard'],
    castingTime: 'Action', range: 'Touch', comp: 'VS', m: 'diamond dust worth 100+ GP, consumed', duration: 'Up to 1 hour',
    effect: 'Resistance',
    text: 'A willing creature\'s flesh becomes hard as stone, giving it Resistance to Bludgeoning, Piercing and Slashing damage for the duration.',
  }),
  spell({
    name: 'Vitriolic Sphere', level: L4, school: evo, classes: ['sorcerer', 'wizard'],
    castingTime: 'Action', range: '150 feet', comp: 'VS', m: 'a drop of bile', duration: 'Instantaneous',
    attackOrSave: 'DEX save', effect: '10d4 Acid',
    text: 'An acid orb bursts in a 20-foot-radius Sphere. Each creature there makes a DEX save; on a failure it takes 10d4 Acid damage plus 5d4 Acid at the end of its next turn, on a success only half the first damage.',
    upcast: '+2d4 to the initial damage for each slot level above 4.',
  }),
  spell({
    name: 'Wall of Fire', level: L4, school: evo, classes: ['druid', 'sorcerer', 'wizard'],
    castingTime: 'Action', range: '120 feet', comp: 'VS', m: 'a piece of charcoal', duration: 'Up to 1 minute',
    attackOrSave: 'DEX save', effect: '5d8 Fire',
    text: 'You create an opaque wall of fire up to 60 feet long, 20 feet high and 1 foot thick, or a ring 20 feet across. Creatures in it when it appears make a DEX save for 5d8 Fire damage (half on success); one side you choose deals 5d8 Fire to a creature that ends its turn within 10 feet of it or inside the wall, and to one entering the wall.',
    upcast: '+1d8 damage for each slot level above 4.',
  }),

  // ───────────────────────────── Level 5 ─────────────────────────────
  spell({
    name: 'Animate Objects', level: L5, school: tra, classes: ['bard', 'sorcerer', 'wizard'],
    castingTime: 'Action', range: '120 feet', comp: 'VS', duration: 'Up to 1 minute',
    attackOrSave: 'Melee attack', effect: 'Summon',
    text: 'Nonmagical objects in range that nobody is wearing or carrying come to life as Animated Objects under your control, up to a number equal to your spellcasting modifier (a Large object counts as two, a Huge one as three). You command them with a Bonus Action; each Slam uses your spell attack bonus and deals Force damage based on its size.',
    upcast: 'Slam damage rises by 1d4 (Medium or smaller), 1d6 (Large) or 1d12 (Huge) for each slot level above 5.',
  }),
  spell({
    name: 'Antilife Shell', level: L5, school: abj, classes: ['druid'],
    castingTime: 'Action', range: 'Self', comp: 'VS', duration: 'Up to 1 hour',
    effect: 'Ward',
    text: 'A 10-foot Emanation around you keeps out every creature other than Constructs and Undead: they can\'t enter it or reach through it, though they can still cast spells or make ranged attacks into it. If you move so that a blocked creature would be forced through, the spell ends.',
  }),
  spell({
    name: 'Arcane Hand', level: L5, school: evo, classes: ['sorcerer', 'wizard'],
    castingTime: 'Action', range: '120 feet', comp: 'VS', m: 'an eggshell and a glove', duration: 'Up to 1 minute',
    attackOrSave: 'Melee attack', effect: '5d8 Force',
    text: 'A Large hand of force appears (AC 20, HP equal to your HP maximum). As a Bonus Action you move it 60 feet and use it to punch (melee spell attack, 5d8 Force), shove a creature away, grapple and crush a creature (2d6 + your spellcasting modifier Bludgeoning each turn), or give you Half Cover by interposing.',
    upcast: 'Punch +2d8 and crush +2d6 damage for each slot level above 5.',
  }),
  spell({
    name: 'Awaken', level: L5, school: tra, classes: ['bard', 'druid'],
    castingTime: '8 hours', range: 'Touch', comp: 'VS', m: 'an agate worth 1,000+ GP, consumed', duration: 'Instantaneous',
    effect: 'Utility',
    text: 'A Huge or smaller Beast or Plant with Intelligence 3 or less gains Intelligence 10 and the ability to speak one language you know; a plant also gains the ability to move. It is Charmed by you for 30 days or until you or allies harm it.',
  }),
  spell({
    name: 'Cloudkill', level: L5, school: con, classes: ['sorcerer', 'wizard'],
    castingTime: 'Action', range: '120 feet', comp: 'VS', duration: 'Up to 10 minutes',
    attackOrSave: 'CON save', effect: '5d8 Poison',
    text: 'A 20-foot-radius Sphere of poisonous, Heavily Obscuring fog appears. A creature in it when it appears, or entering it or ending its turn there, makes a CON save, taking 5d8 Poison damage on a failure or half on a success; the cloud drifts 10 feet away from you at the start of each of your turns.',
    upcast: '+1d8 damage for each slot level above 5.',
  }),
  spell({
    name: 'Commune', level: L5, school: div, classes: ['cleric'],
    castingTime: '1 minute', range: 'Self', comp: 'VS', m: 'incense', duration: '1 minute',
    ritual: true, effect: 'Answer',
    text: 'You contact a deity or divine proxy and ask up to three yes-or-no questions, getting a correct answer to each (or "unclear"). Each extra casting before a Long Rest has a cumulative 25% chance of getting no answer.',
  }),
  spell({
    name: 'Commune with Nature', level: L5, school: div, classes: ['druid', 'ranger'],
    castingTime: '1 minute', range: 'Self', comp: 'VS', duration: 'Instantaneous',
    ritual: true, effect: 'Answer',
    text: 'You learn up to three facts about the land within 3 miles of you (300 feet underground), such as the locations of terrain, water, plants, animals, settlements or powerful creatures.',
  }),
  spell({
    name: 'Cone of Cold', level: L5, school: evo, classes: ['druid', 'sorcerer', 'wizard'],
    castingTime: 'Action', range: 'Self (60-foot cone)', comp: 'VS', m: 'a small crystal or glass cone', duration: 'Instantaneous',
    attackOrSave: 'CON save', effect: '8d8 Cold',
    text: 'Each creature in a 60-foot Cone makes a CON save, taking 8d8 Cold damage on a failure or half on a success. A creature killed by it becomes a frozen statue until it thaws.',
    upcast: '+1d8 damage for each slot level above 5.',
  }),
  spell({
    name: 'Conjure Elemental', level: L5, school: con, classes: ['druid', 'wizard'],
    castingTime: 'Action', range: '60 feet', comp: 'VS', duration: 'Up to 10 minutes',
    attackOrSave: 'DEX save', effect: '8d8 elemental',
    text: 'You call up a Large, intangible elemental spirit of air, earth, fire or water. When a creature enters its space or starts its turn within 5 feet of it, you can force a DEX save if the spirit isn\'t holding anyone: on a failure the creature takes 8d8 Thunder, Bludgeoning, Fire or Cold damage (by element) and is Restrained until the spell ends, repeating the save each turn.',
    upcast: '+2d8 damage for each slot level above 5.',
  }),
  spell({
    name: 'Contact Other Plane', level: L5, school: div, classes: ['warlock', 'wizard'],
    castingTime: '1 minute', range: 'Self', comp: 'V', duration: '1 minute',
    ritual: true, attackOrSave: 'INT save (DC 15)', effect: 'Answer',
    text: 'You contact an extraplanar entity and make a DC 15 INT save. On a failure you take 6d6 Psychic damage and are Incapacitated until your next Long Rest; on a success you can ask up to five questions, each answered with a word or short phrase.',
  }),
  spell({
    name: 'Contagion', level: L5, school: nec, classes: ['cleric', 'druid'],
    castingTime: 'Action', range: 'Touch', comp: 'VS', duration: '7 days',
    attackOrSave: 'CON save', effect: '11d8 Necrotic',
    text: 'The target makes a CON save or takes 11d8 Necrotic damage and is Poisoned, with Disadvantage on saves of an ability you choose. It repeats the save at the end of each turn: three successes end the spell, three failures make it last the full 7 days.',
  }),
  spell({
    name: 'Creation', level: L5, school: ill, classes: ['sorcerer', 'wizard'],
    castingTime: '1 minute', range: '30 feet', comp: 'VS', m: 'a paintbrush', duration: 'Special',
    effect: 'Create object',
    text: 'You make a nonliving object of plant or mineral matter that fits in a 5-foot Cube. How long it lasts depends on the material, from 1 day for plant matter down to 1 minute for precious metals or gems; it can\'t be used as a material component.',
    upcast: 'The Cube grows by 5 feet for each slot level above 5.',
  }),
  spell({
    name: 'Dispel Evil and Good', level: L5, school: abj, classes: ['cleric', 'paladin'],
    castingTime: 'Action', range: 'Self', comp: 'VS', m: 'powdered silver and iron', duration: 'Up to 1 minute',
    attackOrSave: 'CHA save', effect: 'Ward',
    text: 'Celestials, Elementals, Fey, Fiends and Undead have Disadvantage on attack rolls against you. You can end the spell early to break an enchantment (end Charmed, Frightened or possession on a creature you touch) or to send one such creature home (CHA save).',
  }),
  spell({
    name: 'Dominate Person', level: L5, school: enc, classes: ['bard', 'sorcerer', 'wizard'],
    castingTime: 'Action', range: '60 feet', comp: 'VS', duration: 'Up to 1 minute',
    attackOrSave: 'WIS save', effect: 'Charmed',
    text: 'A Humanoid makes a WIS save (with Advantage if you or allies are fighting it) or is Charmed and obeys your telepathic commands. Each time it takes damage it repeats the save, ending the spell on a success.',
    upcast: 'Lasts up to 10 minutes with a level 6 slot, 1 hour with level 7, 8 hours with level 8+.',
  }),
  spell({
    name: 'Dream', level: L5, school: ill, classes: ['bard', 'warlock', 'wizard'],
    castingTime: '1 minute', range: 'Special', comp: 'VS', m: 'a handful of sand', duration: '8 hours',
    attackOrSave: 'WIS save', effect: '3d6 Psychic',
    text: 'You or a willing creature enter the dreams of a creature on the same plane to converse with it. A messenger can make it a nightmare: the target makes a WIS save or gains no benefit from its rest and takes 3d6 Psychic damage on waking.',
  }),
  spell({
    name: 'Flame Strike', level: L5, school: evo, classes: ['cleric'],
    castingTime: 'Action', range: '60 feet', comp: 'VS', m: 'a pinch of sulfur', duration: 'Instantaneous',
    attackOrSave: 'DEX save', effect: '5d6 Fire + 5d6 Radiant',
    text: 'A column of divine fire fills a 10-foot-radius, 40-foot-high Cylinder. Each creature in it makes a DEX save, taking 5d6 Fire and 5d6 Radiant damage on a failure or half on a success.',
    upcast: '+1d6 Fire and +1d6 Radiant for each slot level above 5.',
  }),
  spell({
    name: 'Geas', level: L5, school: enc, classes: ['bard', 'cleric', 'druid', 'paladin', 'wizard'],
    castingTime: '1 minute', range: '60 feet', comp: 'V', duration: '30 days',
    attackOrSave: 'WIS save', effect: 'Charmed, 5d10 Psychic',
    text: 'A creature that can understand you makes a WIS save or is Charmed and must follow a command you give. Each time it acts directly against the command it takes 5d10 Psychic damage (at most once per day).',
    upcast: 'Lasts 365 days with a level 7–8 slot, or until ended by certain spells with a level 9 slot.',
  }),
  spell({
    name: 'Greater Restoration', level: L5, school: abj, classes: ['bard', 'cleric', 'druid', 'paladin', 'ranger'],
    castingTime: 'Action', range: 'Touch', comp: 'VS', m: 'diamond dust worth 100+ GP, consumed', duration: 'Instantaneous',
    effect: 'Cure',
    text: 'You remove one of these from a creature: 1 Exhaustion level, the Charmed or Petrified condition, one curse (including attunement to a cursed item), a reduction to one ability score, or a reduction to its Hit Point maximum.',
  }),
  spell({
    name: 'Hallow', level: L5, school: abj, classes: ['cleric'],
    castingTime: '24 hours', range: 'Touch', comp: 'VS', m: 'incense worth 1,000+ GP, consumed', duration: 'Until dispelled',
    effect: 'Ward',
    text: 'You bless an area up to 60 feet in radius: Celestials, Elementals, Fey, Fiends and Undead can\'t enter it and can\'t charm, frighten or possess anyone in it. You also bind one extra effect to it, such as Courage, Darkness, Daylight, Peaceful Rest, Extradimensional Interference, Fear, Resistance or Vulnerability.',
  }),
  spell({
    name: 'Hold Monster', level: L5, school: enc, classes: ['bard', 'sorcerer', 'warlock', 'wizard'],
    castingTime: 'Action', range: '90 feet', comp: 'VS', m: 'a straight piece of iron', duration: 'Up to 1 minute',
    attackOrSave: 'WIS save', effect: 'Paralyzed',
    text: 'A creature you can see makes a WIS save or is Paralyzed for the duration. It repeats the save at the end of each of its turns, ending the spell on itself on a success.',
    upcast: 'One extra creature for each slot level above 5.',
  }),
  spell({
    name: 'Insect Plague', level: L5, school: con, classes: ['cleric', 'druid', 'sorcerer'],
    castingTime: 'Action', range: '300 feet', comp: 'VS', m: 'a locust', duration: 'Up to 10 minutes',
    attackOrSave: 'CON save', effect: '4d10 Piercing',
    text: 'A swarm of locusts fills a 20-foot-radius Sphere that is Lightly Obscured and Difficult Terrain. A creature there when it appears, or entering it or ending its turn there, makes a CON save, taking 4d10 Piercing damage on a failure or half on a success.',
    upcast: '+1d10 damage for each slot level above 5.',
  }),
  spell({
    name: 'Legend Lore', level: L5, school: div, classes: ['bard', 'cleric', 'wizard'],
    castingTime: '10 minutes', range: 'Self', comp: 'VS', m: 'incense worth 250+ GP (consumed) and four ivory strips worth 50+ GP each', duration: 'Instantaneous',
    effect: 'Information',
    text: 'You name or describe a famous person, place or object and learn significant lore about it, such as legends and rumors. The more you already know, the more precise the information.',
  }),
  spell({
    name: 'Mass Cure Wounds', level: L5, school: abj, classes: ['bard', 'cleric', 'druid'],
    castingTime: 'Action', range: '60 feet', comp: 'VS', duration: 'Instantaneous',
    effect: 'Heal 5d8+mod',
    text: 'Up to six creatures in a 30-foot-radius Sphere each regain 5d8 + your spellcasting modifier Hit Points.',
    upcast: '+1d8 healing for each slot level above 5.',
  }),
  spell({
    name: 'Mislead', level: L5, school: ill, classes: ['bard', 'warlock', 'wizard'],
    castingTime: 'Action', range: 'Self', comp: 'S', duration: 'Up to 1 hour',
    effect: 'Invisible, decoy',
    text: 'You become Invisible and an illusory double of you appears. As a Bonus Action you can move the double up to twice your Speed and make it gesture or speak, and you can see and hear through it; your invisibility ends if you attack or cast a spell.',
  }),
  spell({
    name: 'Modify Memory', level: L5, school: enc, classes: ['bard', 'wizard'],
    castingTime: 'Action', range: '30 feet', comp: 'VS', duration: 'Up to 1 minute',
    attackOrSave: 'WIS save', effect: 'Charmed',
    text: 'A creature makes a WIS save (with Advantage if fighting you) or is Charmed and Incapacitated while you reshape its memory of an event from the last 24 hours lasting up to 10 minutes. The change takes hold if you keep concentrating for the full minute.',
    upcast: 'You can alter memories up to 7 days (level 6), 30 days (7), 365 days (8) or any time (9) in the past.',
  }),
  spell({
    name: 'Passwall', level: L5, school: tra, classes: ['wizard'],
    castingTime: 'Action', range: '30 feet', comp: 'VS', m: 'a pinch of sesame seeds', duration: '1 hour',
    effect: 'Utility',
    text: 'A passage up to 5 feet wide, 8 feet tall and 20 feet deep opens in a wood, plaster or stone surface. When it closes, anything still inside is safely pushed out to the nearest open space.',
  }),
  spell({
    name: 'Planar Binding', level: L5, school: abj, classes: ['bard', 'cleric', 'druid', 'warlock', 'wizard'],
    castingTime: '1 hour', range: '60 feet', comp: 'VS', m: 'a jewel worth 1,000+ GP, consumed', duration: '24 hours',
    attackOrSave: 'CHA save', effect: 'Bind',
    text: 'A Celestial, Elemental, Fey or Fiend in range (usually summoned first) makes a CHA save or must serve you for the duration, following your commands as best it can.',
    upcast: 'Lasts 10 days (level 6), 30 days (7), 180 days (8) or 366 days (9).',
  }),
  spell({
    name: 'Raise Dead', level: L5, school: nec, classes: ['bard', 'cleric', 'paladin'],
    castingTime: '1 hour', range: 'Touch', comp: 'VS', m: 'a diamond worth 500+ GP, consumed', duration: 'Instantaneous',
    effect: 'Revive',
    text: 'A creature dead no longer than 10 days, whose soul is willing, returns to life with 1 HP; mortal wounds and nonmagical poisons are healed, but missing body parts aren\'t restored. It takes a −4 penalty to D20 Tests that drops by 1 after each Long Rest.',
  }),
  spell({
    name: 'Reincarnate', level: L5, school: nec, classes: ['druid'],
    castingTime: '1 hour', range: 'Touch', comp: 'VS', m: 'rare oils worth 1,000+ GP, consumed', duration: 'Instantaneous',
    effect: 'Revive',
    text: 'A dead Humanoid (dead no longer than 10 days, soul willing) gets a new adult body of a randomly rolled species and returns to life. It keeps its memories and capabilities but its species traits change.',
  }),
  spell({
    name: 'Scrying', level: L5, school: div, classes: ['bard', 'cleric', 'druid', 'warlock', 'wizard'],
    castingTime: '10 minutes', range: 'Self', comp: 'VS', m: 'a focus worth 1,000+ GP', duration: 'Up to 10 minutes',
    attackOrSave: 'WIS save', effect: 'Scout',
    text: 'You spy on a creature on the same plane, which makes a WIS save modified by how well you know it and whether you have a body part or likeness of it. On a failure an Invisible sensor appears near it and you see and hear through it; you can target a familiar location instead.',
  }),
  spell({
    name: 'Seeming', level: L5, school: ill, classes: ['bard', 'sorcerer', 'wizard'],
    castingTime: 'Action', range: '30 feet', comp: 'VS', duration: '8 hours',
    attackOrSave: 'CHA save', effect: 'Disguise',
    text: 'You change the appearance of any number of creatures you can see (unwilling ones make a CHA save), including clothing and gear; height can change by up to a foot. A creature can take the Study action and pass an INT (Investigation) check to see through it.',
  }),
  spell({
    name: 'Summon Dragon', level: L5, school: con, classes: ['wizard'],
    castingTime: 'Action', range: '60 feet', comp: 'VS', m: 'an object with a dragon image worth 500+ GP', duration: 'Up to 1 hour',
    effect: 'Summon',
    text: 'You summon a Draconic Spirit that uses its stat block, acts right after you, and obeys your commands; it is Resistant to a damage type you choose and has a breath weapon. It vanishes at 0 HP or when the spell ends.',
    upcast: 'Use the slot\'s level for the spell level in the stat block.',
  }),
  spell({
    name: 'Telekinesis', level: L5, school: tra, classes: ['sorcerer', 'wizard'],
    castingTime: 'Action', range: '60 feet', comp: 'VS', duration: 'Up to 10 minutes',
    attackOrSave: 'STR save', effect: 'Control',
    text: 'As a Magic action on each of your turns you move a Huge or smaller creature (STR save to resist) or an object up to 1,000 pounds up to 30 feet within range. A moved creature is Restrained until the end of your next turn; you can also finely manipulate objects.',
  }),
  spell({
    name: 'Telepathic Bond', level: L5, school: div, classes: ['bard', 'wizard'],
    castingTime: 'Action', range: '30 feet', comp: 'VS', m: 'two eggshells', duration: '1 hour',
    ritual: true, effect: 'Communication',
    text: 'Up to eight willing creatures are linked telepathically and can communicate with one another at any distance on the same plane, even without a shared language.',
  }),
  spell({
    name: 'Teleportation Circle', level: L5, school: con, classes: ['bard', 'sorcerer', 'wizard'],
    castingTime: '1 minute', range: '10 feet', comp: 'VM', m: 'rare inks worth 50+ GP, consumed', duration: '1 round',
    effect: 'Teleport',
    text: 'You draw a 5-foot-radius circle linked to a permanent teleportation circle whose sigil sequence you know on the same plane. Any creature entering it before the end of your next turn appears at the destination circle.',
  }),
  spell({
    name: 'Tree Stride', level: L5, school: con, classes: ['druid', 'ranger'],
    castingTime: 'Action', range: 'Self', comp: 'VS', duration: 'Up to 1 minute',
    effect: 'Teleport',
    text: 'Once per turn you can step into a living tree at least your size and come out of another tree of the same kind within 500 feet, using 5 feet of movement.',
  }),
  spell({
    name: 'Wall of Force', level: L5, school: evo, classes: ['wizard'],
    castingTime: 'Action', range: '120 feet', comp: 'VS', m: 'a shard of glass', duration: 'Up to 10 minutes',
    effect: 'Wall',
    text: 'An Invisible wall of force appears: a dome or globe up to 10 feet in radius, or ten connected 10-foot-square panels. Nothing physical passes through it, it can\'t be damaged or dispelled by Dispel Magic, and Disintegrate destroys it; it extends into the Ethereal Plane.',
  }),
  spell({
    name: 'Wall of Stone', level: L5, school: evo, classes: ['druid', 'sorcerer', 'wizard'],
    castingTime: 'Action', range: '120 feet', comp: 'VS', m: 'a cube of granite', duration: 'Up to 10 minutes',
    attackOrSave: 'DEX save', effect: 'Wall',
    text: 'A wall of ten 10-by-10-foot stone panels, 6 inches thick (or 10-by-20 panels 3 inches thick), rises; each 10-foot section has AC 15 and 30 HP per inch of thickness. Creatures caught by it can make a DEX save to move aside, and if you concentrate for the full duration the wall becomes permanent.',
  }),

  // ───────────────────────────── Level 6 ─────────────────────────────
  spell({
    name: 'Blade Barrier', level: L6, school: evo, classes: ['cleric'],
    castingTime: 'Action', range: '90 feet', comp: 'VS', duration: 'Up to 10 minutes',
    attackOrSave: 'DEX save', effect: '6d10 Force',
    text: 'A wall of whirling blades up to 100 feet long, 20 feet high and 5 feet thick (or a 60-foot ring) gives Three-Quarters Cover and is Difficult Terrain. A creature that enters it or ends its turn there makes a DEX save, taking 6d10 Force damage on a failure or half on a success.',
  }),
  spell({
    name: 'Chain Lightning', level: L6, school: evo, classes: ['sorcerer', 'wizard'],
    castingTime: 'Action', range: '150 feet', comp: 'VS', m: 'three silver pins', duration: 'Instantaneous',
    attackOrSave: 'DEX save', effect: '10d8 Lightning',
    text: 'Lightning hits one target and then leaps to up to three other targets within 30 feet of it. Each makes a DEX save, taking 10d8 Lightning damage on a failure or half on a success.',
    upcast: 'One extra leap for each slot level above 6.',
  }),
  spell({
    name: 'Circle of Death', level: L6, school: nec, classes: ['sorcerer', 'warlock', 'wizard'],
    castingTime: 'Action', range: '150 feet', comp: 'VS', m: 'powdered black pearl worth 500+ GP', duration: 'Instantaneous',
    attackOrSave: 'CON save', effect: '8d8 Necrotic',
    text: 'Negative energy fills a 60-foot-radius Sphere. Each creature there makes a CON save, taking 8d8 Necrotic damage on a failure or half on a success.',
    upcast: '+2d8 damage for each slot level above 6.',
  }),
  spell({
    name: 'Conjure Fey', level: L6, school: con, classes: ['druid'],
    castingTime: 'Action', range: '60 feet', comp: 'VS', duration: 'Up to 10 minutes',
    attackOrSave: 'Melee attack', effect: '3d12+mod Psychic',
    text: 'A Medium fey spirit appears next to a creature and makes a melee spell attack: on a hit it deals 3d12 + your spellcasting modifier Psychic damage and the target is Frightened of it until the start of your next turn. As a Bonus Action on later turns it can teleport up to 30 feet and attack again.',
    upcast: '+2d12 damage for each slot level above 6.',
  }),
  spell({
    name: 'Contingency', level: L6, school: abj, classes: ['wizard'],
    castingTime: '10 minutes', range: 'Self', comp: 'VS', m: 'a gem-encrusted statuette of you worth 1,500+ GP', duration: '10 days',
    effect: 'Stored spell',
    text: 'You store a spell of level 5 or lower that can target you, along with a trigger condition. When the condition first occurs, the stored spell takes effect on you and Contingency ends; you can have only one Contingency at a time.',
  }),
  spell({
    name: 'Create Undead', level: L6, school: nec, classes: ['cleric', 'warlock', 'wizard'],
    castingTime: '1 minute', range: '10 feet', comp: 'VS', m: 'one black onyx worth 150+ GP per corpse', duration: 'Instantaneous',
    effect: 'Summon undead',
    text: 'Cast only at night: up to three corpses of Medium or Small Humanoids become Ghouls under your control. You command them with a Bonus Action for 24 hours, and can recast the spell before then to keep control.',
    upcast: 'Level 7: four Ghouls; level 8: five Ghouls or two Ghasts/Wights; level 9: six Ghouls, three Ghasts/Wights or two Mummies.',
  }),
  spell({
    name: 'Disintegrate', level: L6, school: tra, classes: ['sorcerer', 'wizard'],
    castingTime: 'Action', range: '60 feet', comp: 'VS', m: 'a lodestone and dust', duration: 'Instantaneous',
    attackOrSave: 'DEX save', effect: '10d6+40 Force',
    text: 'A creature makes a DEX save or takes 10d6 + 40 Force damage; if this drops it to 0 HP it is disintegrated into dust. It also destroys a Large or smaller nonmagical object, or a 10-foot cube of one, and any wall of force.',
    upcast: '+3d6 damage for each slot level above 6.',
  }),
  spell({
    name: 'Eyebite', level: L6, school: nec, classes: ['bard', 'sorcerer', 'warlock', 'wizard'],
    castingTime: 'Action', range: 'Self', comp: 'VS', duration: 'Up to 1 minute',
    attackOrSave: 'WIS save', effect: 'Control',
    text: 'When you cast it and as a Magic action on later turns, one creature within 60 feet makes a WIS save or suffers one effect: Asleep (Unconscious until damaged or shaken awake), Panicked (Frightened and must move away from you), or Sickened (Poisoned, repeating the save each turn).',
  }),
  spell({
    name: 'Find the Path', level: L6, school: div, classes: ['bard', 'cleric', 'druid'],
    castingTime: '1 minute', range: 'Self', comp: 'VS', m: 'divination tools worth 100+ GP', duration: 'Up to 1 day',
    effect: 'Guidance',
    text: 'You name a specific fixed location on the same plane that you are familiar with, and always know the most direct physical route to it and which way to go at each fork.',
  }),
  spell({
    name: 'Flesh to Stone', level: L6, school: tra, classes: ['druid', 'sorcerer', 'wizard'],
    castingTime: 'Action', range: '60 feet', comp: 'VS', m: 'a cockatrice feather', duration: 'Up to 1 minute',
    attackOrSave: 'CON save', effect: 'Restrained → Petrified',
    text: 'A creature makes a CON save or is Restrained as its flesh hardens. It repeats the save at the end of each turn: three successes end the spell, three failures turn it to stone (Petrified) permanently if you keep concentrating for the full duration.',
  }),
  spell({
    name: 'Forbiddance', level: L6, school: abj, classes: ['cleric'],
    castingTime: '10 minutes', range: 'Touch', comp: 'VS', m: 'ruby dust worth 1,000+ GP', duration: '1 day',
    ritual: true, attackOrSave: 'No save', effect: '5d10 Radiant/Necrotic',
    text: 'An area of up to 40,000 square feet (30 feet high) can\'t be entered by teleportation or planar travel. Creatures of types you choose (Celestial, Elemental, Fey, Fiend or Undead) take 5d10 Radiant or Necrotic damage when they enter it or end their turn there; recasting daily for 30 days makes it permanent.',
  }),
  spell({
    name: 'Freezing Sphere', level: L6, school: evo, classes: ['sorcerer', 'wizard'],
    castingTime: 'Action', range: '300 feet', comp: 'VS', m: 'a miniature crystal sphere', duration: 'Instantaneous',
    attackOrSave: 'CON save', effect: '10d6 Cold',
    text: 'A frigid globe bursts in a 60-foot-radius Sphere; each creature there makes a CON save, taking 10d6 Cold damage on a failure or half on a success, and water in the area freezes. You can instead hold the globe to throw or launch it later (it explodes after 1 minute).',
    upcast: '+1d6 damage for each slot level above 6.',
  }),
  spell({
    name: 'Globe of Invulnerability', level: L6, school: abj, classes: ['sorcerer', 'wizard'],
    castingTime: 'Action', range: 'Self', comp: 'VS', m: 'a glass bead', duration: 'Up to 1 minute',
    effect: 'Ward',
    text: 'A 10-foot Emanation of shimmering energy blocks spells of level 5 or lower cast from outside it: they can\'t affect anything inside, even if cast with a higher slot.',
    upcast: 'Blocks spells one level higher for each slot level above 6.',
  }),
  spell({
    name: 'Guards and Wards', level: L6, school: abj, classes: ['bard', 'wizard'],
    castingTime: '1 hour', range: 'Touch', comp: 'VS', m: 'a silver rod worth 10+ GP', duration: '24 hours',
    effect: 'Ward',
    text: 'You ward up to 2,500 square feet: corridors fill with fog, doors are Arcane Locked, stairs fill with webs, and creatures get turned around at intersections. You add one more effect (such as Dancing Lights, Magic Mouth, Stinking Cloud, Gust of Wind or Suggestion), and recasting daily for a year makes it permanent.',
  }),
  spell({
    name: 'Harm', level: L6, school: nec, classes: ['cleric'],
    castingTime: 'Action', range: '60 feet', comp: 'VS', duration: 'Instantaneous',
    attackOrSave: 'CON save', effect: '14d6 Necrotic',
    text: 'A creature makes a CON save, taking 14d6 Necrotic damage on a failure or half on a success. On a failure its Hit Point maximum is also reduced by the damage taken (to no less than 1) until it finishes a Long Rest.',
  }),
  spell({
    name: 'Heal', level: L6, school: abj, classes: ['cleric', 'druid'],
    castingTime: 'Action', range: '60 feet', comp: 'VS', duration: 'Instantaneous',
    effect: 'Heal 70',
    text: 'A creature regains 70 Hit Points and is cured of the Blinded, Deafened and Poisoned conditions.',
    upcast: '+10 healing for each slot level above 6.',
  }),
  spell({
    name: "Heroes' Feast", level: L6, school: con, classes: ['bard', 'cleric', 'druid'],
    castingTime: '10 minutes', range: 'Self', comp: 'VS', m: 'a gem-encrusted bowl worth 1,000+ GP, consumed', duration: 'Instantaneous',
    effect: 'Buff',
    text: 'A feast for up to twelve creatures takes 1 hour to eat. For 24 hours afterward each diner has Resistance to Poison damage, Immunity to the Frightened and Poisoned conditions, and a Hit Point maximum 2d10 higher (gaining that many HP).',
  }),
  spell({
    name: 'Instant Summons', level: L6, school: con, classes: ['wizard'],
    castingTime: '1 minute', range: 'Touch', comp: 'VS', m: 'a sapphire worth 1,000+ GP', duration: 'Until dispelled',
    ritual: true, effect: 'Utility',
    text: 'You mark an object of 10 pounds or less with the sapphire. Later you can crush the sapphire as a Magic action to teleport the object to your hand; if someone else holds it, you learn who and roughly where instead.',
  }),
  spell({
    name: 'Irresistible Dance', level: L6, school: enc, classes: ['bard', 'wizard'],
    castingTime: 'Action', range: '30 feet', comp: 'V', duration: 'Up to 1 minute',
    attackOrSave: 'WIS save', effect: 'Charmed',
    text: 'A creature makes a WIS save; on a success it only dances until the end of its next turn. On a failure it is Charmed: it must spend all its movement dancing in place, has Disadvantage on DEX saves and attack rolls, attacks against it have Advantage, and it can use its action to repeat the save.',
  }),
  spell({
    name: 'Magic Jar', level: L6, school: nec, classes: ['wizard'],
    castingTime: '1 minute', range: 'Self', comp: 'VS', m: 'a gem, crystal or reliquary worth 500+ GP', duration: 'Until dispelled',
    attackOrSave: 'CHA save', effect: 'Possession',
    text: 'Your soul moves into a container while your body lies inert. From there you can try to possess a Humanoid within 100 feet (CHA save), taking over its body with your mental scores and its physical ones while its soul is trapped in the jar.',
  }),
  spell({
    name: 'Mass Suggestion', level: L6, school: enc, classes: ['bard', 'sorcerer', 'warlock', 'wizard'],
    castingTime: 'Action', range: '60 feet', comp: 'VM', m: 'a snake\'s tongue', duration: '24 hours',
    attackOrSave: 'WIS save', effect: 'Charmed',
    text: 'Up to twelve creatures that can hear and understand you make a WIS save or are Charmed and pursue a reasonable course of action you suggest (25 words or fewer). The spell ends for a creature when it completes the suggestion or you or allies damage it.',
    upcast: 'Lasts 10 days (level 7), 30 days (8) or 366 days (9).',
  }),
  spell({
    name: 'Move Earth', level: L6, school: tra, classes: ['druid', 'sorcerer', 'wizard'],
    castingTime: 'Action', range: '120 feet', comp: 'VS', m: 'a miniature shovel', duration: 'Up to 2 hours',
    effect: 'Terrain',
    text: 'You reshape dirt, sand or clay in an area up to 40 feet on a side, raising or lowering it, digging trenches or building walls; the change completes over 10 minutes and you can pick a new area every 10 minutes. It can\'t move stone or buildings directly.',
  }),
  spell({
    name: 'Planar Ally', level: L6, school: con, classes: ['cleric'],
    castingTime: '10 minutes', range: '60 feet', comp: 'VS', duration: 'Instantaneous',
    effect: 'Summon',
    text: 'You beseech a powerful entity, which sends a Celestial, Elemental or Fiend loyal to it. You then bargain for its service, usually paying in gold or magic items according to how long and dangerous the task is.',
  }),
  spell({
    name: 'Programmed Illusion', level: L6, school: ill, classes: ['bard', 'wizard'],
    castingTime: 'Action', range: '120 feet', comp: 'VS', m: 'jade dust worth 25+ GP', duration: 'Until dispelled',
    effect: 'Illusion',
    text: 'You set up an illusion of an object, creature or phenomenon in a 30-foot Cube that plays out for up to 5 minutes when a trigger you describe occurs, then can trigger again after 10 minutes. A creature can take the Study action and pass an INT (Investigation) check to recognize it.',
  }),
  spell({
    name: 'Sunbeam', level: L6, school: evo, classes: ['cleric', 'druid', 'sorcerer', 'wizard'],
    castingTime: 'Action', range: 'Self (60-foot line)', comp: 'VS', m: 'a magnifying glass', duration: 'Up to 1 minute',
    attackOrSave: 'CON save', effect: '6d8 Radiant',
    text: 'A 5-foot-wide, 60-foot Line of sunlight: each creature in it makes a CON save, taking 6d8 Radiant damage and becoming Blinded until your next turn on a failure, or half damage on a success. You can repeat the beam as a Magic action on later turns, and you shed sunlight in a 30-foot radius.',
  }),
  spell({
    name: 'Transport via Plants', level: L6, school: con, classes: ['druid'],
    castingTime: 'Action', range: '10 feet', comp: 'VS', duration: '1 minute',
    effect: 'Teleport',
    text: 'You link a Large or bigger plant within range to another plant on the same plane that you have seen or touched. Any creature can step into the first plant and exit from the second using 5 feet of movement.',
  }),
  spell({
    name: 'True Seeing', level: L6, school: div, classes: ['bard', 'cleric', 'sorcerer', 'warlock', 'wizard'],
    castingTime: 'Action', range: 'Touch', comp: 'VS', m: 'mushroom powder worth 25+ GP, consumed', duration: '1 hour',
    effect: 'Truesight',
    text: 'A willing creature gains Truesight with a range of 120 feet for the duration.',
  }),
  spell({
    name: 'Wall of Ice', level: L6, school: evo, classes: ['wizard'],
    castingTime: 'Action', range: '120 feet', comp: 'VS', m: 'a piece of quartz', duration: 'Up to 10 minutes',
    attackOrSave: 'DEX save', effect: '10d6 Cold',
    text: 'A wall of ice made of ten 10-foot-square panels (1 foot thick) or a dome up to 10 feet in radius appears; creatures in its area make a DEX save, taking 10d6 Cold damage on a failure or half on a success. Each section has AC 12 and 30 HP (Vulnerable to Fire), and a destroyed section leaves frigid air that deals 5d6 Cold (CON save) to creatures moving through it.',
    upcast: '+2d6 damage when it appears and +1d6 for the frigid air for each slot level above 6.',
  }),
  spell({
    name: 'Wall of Thorns', level: L6, school: con, classes: ['druid'],
    castingTime: 'Action', range: '120 feet', comp: 'VS', m: 'a handful of thorns', duration: 'Up to 10 minutes',
    attackOrSave: 'DEX save', effect: '7d8 Piercing',
    text: 'A wall of thorny brush up to 60 feet long, 10 feet high and 5 feet thick (or a 20-foot-diameter circle) blocks sight. Creatures in it when it appears make a DEX save for 7d8 Piercing damage (half on success); moving through costs 4 feet per foot, and a creature entering it or ending its turn there makes a DEX save for 7d8 Slashing (half on success).',
    upcast: '+1d8 to both damage rolls for each slot level above 6.',
  }),
  spell({
    name: 'Wind Walk', level: L6, school: tra, classes: ['druid'],
    castingTime: '1 minute', range: '30 feet', comp: 'VS', m: 'a candle', duration: '8 hours',
    effect: 'Travel',
    text: 'You and up to ten willing creatures turn into clouds with a Fly Speed of 300 feet that can hover, with Resistance to Bludgeoning, Piercing and Slashing damage. In cloud form a creature can only Dash or take a Magic action to change back (taking 1 minute), and it floats down safely if the spell ends while flying.',
  }),
  spell({
    name: 'Word of Recall', level: L6, school: con, classes: ['cleric'],
    castingTime: 'Action', range: '5 feet', comp: 'V', duration: 'Instantaneous',
    effect: 'Teleport',
    text: 'You and up to five willing creatures within 5 feet teleport to a sanctuary you designated earlier by casting this spell in a place dedicated to your deity.',
  }),

  // ───────────────────────────── Level 7 ─────────────────────────────
  spell({
    name: 'Arcane Sword', level: L7, school: evo, classes: ['bard', 'wizard'],
    castingTime: 'Action', range: '90 feet', comp: 'VS', m: 'a miniature sword worth 250+ GP', duration: 'Up to 1 minute',
    attackOrSave: 'Melee attack', effect: '4d12+mod Force',
    text: 'A spectral sword appears and makes a melee spell attack against a creature within 5 feet of it, dealing 4d12 + your spellcasting modifier Force damage on a hit. As a Bonus Action on later turns you can move it up to 30 feet and attack again.',
  }),
  spell({
    name: 'Conjure Celestial', level: L7, school: con, classes: ['cleric'],
    castingTime: 'Action', range: '90 feet', comp: 'VS', duration: 'Up to 10 minutes',
    attackOrSave: 'DEX save', effect: '6d12 Radiant / Heal 4d12+mod',
    text: 'A 10-foot-radius, 40-foot-high Cylinder of divine light appears, and you can move it up to 30 feet on your turn. When a creature enters it or ends its turn there, you choose: Searing Light (DEX save, 6d12 Radiant on a failure, half on a success) or Healing Light (it regains 4d12 + your spellcasting modifier HP), once per creature per turn.',
    upcast: '+1d12 to the damage and healing for each slot level above 7.',
  }),
  spell({
    name: 'Delayed Blast Fireball', level: L7, school: evo, classes: ['sorcerer', 'wizard'],
    castingTime: 'Action', range: '150 feet', comp: 'VS', m: 'a ball of bat guano and sulfur', duration: 'Up to 1 minute',
    attackOrSave: 'DEX save', effect: '12d6 Fire',
    text: 'A glowing bead sits at a point you choose and explodes in a 20-foot-radius Sphere when the spell ends: each creature makes a DEX save, taking 12d6 Fire damage on a failure or half on a success. Each of your turns that you keep concentrating adds +1d6, and a creature touching the bead may throw it or set it off.',
    upcast: '+1d6 base damage for each slot level above 7.',
  }),
  spell({
    name: 'Divine Word', level: L7, school: evo, classes: ['cleric'],
    castingTime: 'Bonus Action', range: '30 feet', comp: 'V', duration: 'Instantaneous',
    attackOrSave: 'CHA save', effect: 'HP-based',
    text: 'Each creature you choose makes a CHA save; on a failure, by current HP: 50 or less Deafened 1 minute, 40 or less also Blinded 10 minutes, 30 or less also Stunned 1 hour, 20 or less dies. Celestials, Elementals, Fey and Fiends that fail are also sent back to their home plane for 24 hours.',
  }),
  spell({
    name: 'Etherealness', level: L7, school: con, classes: ['bard', 'cleric', 'sorcerer', 'warlock', 'wizard'],
    castingTime: 'Action', range: 'Self', comp: 'VS', duration: 'Up to 8 hours', concentration: false,
    effect: 'Planar travel',
    text: 'You step into the border of the Ethereal Plane, where you can move in any direction and see and hear the overlapping plane dimly, but can only affect other ethereal things. When the spell ends you return to the plane you left.',
    upcast: 'Up to three willing creatures you touch can join you for each slot level above 7.',
  }),
  spell({
    name: 'Finger of Death', level: L7, school: nec, classes: ['sorcerer', 'warlock', 'wizard'],
    castingTime: 'Action', range: '60 feet', comp: 'VS', duration: 'Instantaneous',
    attackOrSave: 'CON save', effect: '7d8+30 Necrotic',
    text: 'A creature makes a CON save, taking 7d8 + 30 Necrotic damage on a failure or half on a success. A Humanoid killed by it rises at the start of your next turn as a Zombie permanently under your command.',
  }),
  spell({
    name: 'Fire Storm', level: L7, school: evo, classes: ['cleric', 'druid', 'sorcerer'],
    castingTime: 'Action', range: '150 feet', comp: 'VS', duration: 'Instantaneous',
    attackOrSave: 'DEX save', effect: '7d10 Fire',
    text: 'Up to ten connected 10-foot Cubes fill with flame. Each creature in them makes a DEX save, taking 7d10 Fire damage on a failure or half on a success; you can leave plants in the area unharmed.',
  }),
  spell({
    name: 'Forcecage', level: L7, school: evo, classes: ['bard', 'warlock', 'wizard'],
    castingTime: 'Action', range: '100 feet', comp: 'VS', m: 'ruby dust worth 1,500+ GP, consumed', duration: '1 hour',
    attackOrSave: 'CHA save', effect: 'Imprison',
    text: 'An immobile, Invisible prison of force traps creatures in a 20-foot cage of bars or a solid 10-foot box. Nothing physical gets through (spells and breath can pass the bars), and a creature trying to teleport or plane-shift out must first pass a CHA save.',
  }),
  spell({
    name: 'Magnificent Mansion', level: L7, school: con, classes: ['bard', 'wizard'],
    castingTime: '1 minute', range: '300 feet', comp: 'VS', m: 'a miniature door worth 15+ GP', duration: '24 hours',
    effect: 'Shelter',
    text: 'You open a shimmering door to an extradimensional mansion of up to fifty 10-foot cubes, furnished as you like and staffed by 100 invisible servants, with a feast for 100 people. Only creatures you designate can enter, and anything taken out of it vanishes.',
  }),
  spell({
    name: 'Mirage Arcane', level: L7, school: ill, classes: ['bard', 'druid', 'wizard'],
    castingTime: '10 minutes', range: 'Sight', comp: 'VS', duration: '10 days',
    effect: 'Illusion',
    text: 'Terrain in an area up to 1 mile square looks, sounds, smells and even feels like terrain you choose, and the illusion\'s physical features can be touched and used (an illusory bridge holds weight). Truesight reveals the true terrain, but the illusion still affects that creature.',
  }),
  spell({
    name: 'Plane Shift', level: L7, school: con, classes: ['cleric', 'druid', 'sorcerer', 'warlock', 'wizard'],
    castingTime: 'Action', range: 'Touch', comp: 'VS', m: 'a forked metal rod worth 250+ GP', duration: 'Instantaneous',
    attackOrSave: 'Melee attack + CHA save', effect: 'Planar travel',
    text: 'You and up to eight willing creatures holding hands travel to another plane, arriving at or near a destination you name. Alternatively, hit an unwilling creature with a melee spell attack and it makes a CHA save or is sent to a plane you choose.',
  }),
  spell({
    name: 'Prismatic Spray', level: L7, school: evo, classes: ['bard', 'sorcerer', 'wizard'],
    castingTime: 'Action', range: 'Self (60-foot cone)', comp: 'VS', duration: 'Instantaneous',
    attackOrSave: 'DEX save', effect: '12d6 varies',
    text: 'Each creature in a 60-foot Cone makes a DEX save and rolls 1d8 for its ray: red, orange, yellow, green or blue deal 12d6 Fire, Acid, Lightning, Poison or Cold (half on a success); indigo Restrains and can Petrify; violet Blinds and can banish to another plane; 8 means two rays.',
  }),
  spell({
    name: 'Project Image', level: L7, school: ill, classes: ['bard', 'wizard'],
    castingTime: 'Action', range: '500 miles', comp: 'VS', m: 'a statuette of you worth 5+ GP', duration: 'Up to 1 day',
    effect: 'Illusion, scout',
    text: 'An illusory copy of you appears somewhere you have seen within range. You can see and hear through it, move it up to twice your Speed as a Magic action, and make it talk and gesture; physical interaction reveals it as an illusion.',
  }),
  spell({
    name: 'Regenerate', level: L7, school: tra, classes: ['bard', 'cleric', 'druid'],
    castingTime: '1 minute', range: 'Touch', comp: 'VS', m: 'a prayer wheel', duration: '1 hour',
    effect: 'Heal 4d8+15',
    text: 'A creature regains 4d8 + 15 Hit Points, then 1 HP at the start of each of its turns for the duration. Lost limbs and other body parts regrow after 2 minutes.',
  }),
  spell({
    name: 'Resurrection', level: L7, school: nec, classes: ['bard', 'cleric'],
    castingTime: '1 hour', range: 'Touch', comp: 'VS', m: 'a diamond worth 1,000+ GP, consumed', duration: 'Instantaneous',
    effect: 'Revive',
    text: 'A creature dead for no more than a century (not of old age, soul willing) returns to life with all its Hit Points, healed of wounds, poisons and curses, and missing body parts are restored. It has a −4 penalty to D20 Tests that drops by 1 after each Long Rest.',
  }),
  spell({
    name: 'Reverse Gravity', level: L7, school: tra, classes: ['druid', 'sorcerer', 'wizard'],
    castingTime: 'Action', range: '100 feet', comp: 'VS', m: 'a lodestone and iron filings', duration: 'Up to 1 minute',
    attackOrSave: 'DEX save', effect: 'Control',
    text: 'Gravity reverses in a 50-foot-radius, 100-foot-high Cylinder: unanchored creatures and objects fall upward to the top (a creature can make a DEX save to grab something fixed). When the spell ends, everything falls back down.',
  }),
  spell({
    name: 'Sequester', level: L7, school: tra, classes: ['wizard'],
    castingTime: 'Action', range: 'Touch', comp: 'VS', m: 'gem dust worth 5,000+ GP, consumed', duration: 'Until dispelled',
    effect: 'Hide',
    text: 'A willing creature or an object becomes Invisible and can\'t be found by divination; a creature also falls into suspended animation and stops aging. You can set a condition that ends the spell, such as a date or an event.',
  }),
  spell({
    name: 'Simulacrum', level: L7, school: ill, classes: ['wizard'],
    castingTime: '12 hours', range: 'Touch', comp: 'VS', m: 'powdered ruby worth 1,500+ GP, consumed', duration: 'Until dispelled',
    effect: 'Duplicate',
    text: 'You make an obedient duplicate of a Beast or Humanoid that stays within range during the casting; it has the original\'s statistics but half its Hit Point maximum and no equipment. It can\'t regain spell slots or gain levels, and casting this spell again destroys any earlier simulacrum.',
  }),
  spell({
    name: 'Symbol', level: L7, school: abj, classes: ['bard', 'cleric', 'druid', 'wizard'],
    castingTime: '1 minute', range: 'Touch', comp: 'VS', m: 'powdered diamond worth 1,000+ GP, consumed', duration: 'Until dispelled or triggered',
    attackOrSave: 'Varies', effect: '10d10 Necrotic / condition',
    text: 'You inscribe a hidden harmful glyph on a surface or closable object, with a trigger you choose. When triggered it fills a 60-foot-radius Sphere for 10 minutes with one effect, such as Death (CON save, 10d10 Necrotic, half on success), Discord, Fear, Pain, Sleep or Stunning.',
  }),
  spell({
    name: 'Teleport', level: L7, school: con, classes: ['bard', 'sorcerer', 'wizard'],
    castingTime: 'Action', range: '10 feet', comp: 'V', duration: 'Instantaneous',
    effect: 'Teleport',
    text: 'You and up to eight willing creatures (or one object) teleport to a destination on the same plane. How close you land depends on how well you know it: you may arrive on target, off target, in a similar area, or have a mishap that deals 3d10 Force damage.',
  }),

  // ───────────────────────────── Level 8 ─────────────────────────────
  spell({
    name: 'Animal Shapes', level: L8, school: tra, classes: ['druid'],
    castingTime: 'Action', range: '30 feet', comp: 'VS', duration: '24 hours',
    effect: 'Transform',
    text: 'Any number of willing creatures turn into Large or smaller Beasts of CR 4 or lower, each gaining Temporary HP equal to the form\'s HP. They keep their mental scores and personality but can\'t speak or cast spells; as a Magic action you can change their forms again.',
  }),
  spell({
    name: 'Antimagic Field', level: L8, school: abj, classes: ['cleric', 'wizard'],
    castingTime: 'Action', range: 'Self', comp: 'VS', m: 'iron filings', duration: 'Up to 1 hour',
    effect: 'Antimagic',
    text: 'A 10-foot Emanation around you suppresses magic: spells can\'t be cast in it, spell effects and magic items are suppressed inside it, and magical teleportation and planar travel can\'t enter or leave. Artifacts and deities\' magic are unaffected.',
  }),
  spell({
    name: 'Antipathy/Sympathy', level: L8, school: enc, classes: ['bard', 'druid', 'wizard'],
    castingTime: '1 hour', range: '60 feet', comp: 'VS', m: 'a mix of vinegar and honey', duration: '10 days',
    attackOrSave: 'WIS save', effect: 'Frightened / Charmed',
    text: 'A Huge or smaller creature or object, or a 200-foot Cube, repels or attracts a kind of creature you name. Antipathy: such a creature within 120 feet makes a WIS save or is Frightened and must stay away; Sympathy: it makes a WIS save or is Charmed and must approach and stay close.',
  }),
  spell({
    name: 'Befuddlement', level: L8, school: enc, classes: ['bard', 'druid', 'warlock', 'wizard'],
    castingTime: 'Action', range: '150 feet', comp: 'VS', m: 'a key ring with no keys', duration: 'Instantaneous',
    attackOrSave: 'INT save', effect: '10d12 Psychic',
    text: 'A creature makes an INT save, taking 10d12 Psychic damage on a failure or half on a success. On a failure it also can\'t cast spells or take the Magic action; it repeats the save every 30 days, and Greater Restoration, Heal or Wish ends the effect.',
  }),
  spell({
    name: 'Clone', level: L8, school: nec, classes: ['wizard'],
    castingTime: '1 hour', range: 'Touch', comp: 'VS', m: 'a diamond worth 1,000+ GP (consumed) and a sealable vessel worth 2,000+ GP', duration: 'Instantaneous',
    effect: 'Backup body',
    text: 'You grow an inert duplicate of a living Medium or Small creature in a vessel; it matures in 120 days. If the original dies afterward and its soul is willing, the soul moves into the clone, which has the original\'s memories and abilities but not its equipment.',
  }),
  spell({
    name: 'Control Weather', level: L8, school: tra, classes: ['cleric', 'druid', 'wizard'],
    castingTime: '10 minutes', range: 'Self', comp: 'VS', m: 'burning incense', duration: 'Up to 8 hours',
    effect: 'Weather',
    text: 'You take control of the weather within 5 miles of you (outdoors only), shifting precipitation, temperature and wind one stage at a time. Changes take 1d4 × 10 minutes to arrive and fade naturally when the spell ends.',
  }),
  spell({
    name: 'Demiplane', level: L8, school: con, classes: ['sorcerer', 'warlock', 'wizard'],
    castingTime: 'Action', range: '60 feet', comp: 'S', duration: '1 hour',
    effect: 'Shelter',
    text: 'A shadowy door on a flat surface leads to an empty 30-foot-cube room of wood or stone. When the spell ends, anything inside stays there; each casting can create a new demiplane or link to one you made before.',
  }),
  spell({
    name: 'Dominate Monster', level: L8, school: enc, classes: ['bard', 'sorcerer', 'warlock', 'wizard'],
    castingTime: 'Action', range: '60 feet', comp: 'VS', duration: 'Up to 1 hour',
    attackOrSave: 'WIS save', effect: 'Charmed',
    text: 'A creature makes a WIS save (with Advantage if you or allies are fighting it) or is Charmed and obeys your telepathic commands. Each time it takes damage it repeats the save, ending the spell on a success.',
    upcast: 'Lasts up to 8 hours with a level 9 slot.',
  }),
  spell({
    name: 'Earthquake', level: L8, school: tra, classes: ['cleric', 'druid', 'sorcerer'],
    castingTime: 'Action', range: '500 feet', comp: 'VS', m: 'a fractured rock', duration: 'Up to 1 minute',
    attackOrSave: 'DEX save', effect: 'Prone, fissures',
    text: 'The ground shakes in a 100-foot-radius circle, which becomes Difficult Terrain. Creatures on the ground make a DEX save or fall Prone, concentrating creatures must save to keep concentration, fissures can swallow creatures, and structures take 50 Bludgeoning damage each turn and may collapse.',
  }),
  spell({
    name: 'Glibness', level: L8, school: tra, classes: ['bard', 'warlock'],
    castingTime: 'Action', range: 'Self', comp: 'V', duration: '1 hour',
    effect: 'Buff',
    text: 'When you make a Charisma check, you can treat a d20 roll of 15 or lower as a 16. Magic that would detect whether you are lying always says you are truthful.',
  }),
  spell({
    name: 'Holy Aura', level: L8, school: abj, classes: ['cleric'],
    castingTime: 'Action', range: 'Self', comp: 'VS', m: 'a reliquary worth 1,000+ GP', duration: 'Up to 1 minute',
    attackOrSave: 'CON save', effect: 'Buff',
    text: 'Creatures you choose in a 30-foot Emanation shed Dim Light, have Advantage on saving throws, and attacks against them have Disadvantage. A Fiend or Undead that hits one of them with a melee attack makes a CON save or is Blinded until the spell ends.',
  }),
  spell({
    name: 'Incendiary Cloud', level: L8, school: con, classes: ['druid', 'sorcerer', 'wizard'],
    castingTime: 'Action', range: '150 feet', comp: 'VS', duration: 'Up to 1 minute',
    attackOrSave: 'DEX save', effect: '10d8 Fire',
    text: 'A 20-foot-radius Sphere of Heavily Obscuring embers appears and drifts 10 feet in a direction you choose at the start of each of your turns. A creature in it when it appears, or entering it or ending its turn there, makes a DEX save, taking 10d8 Fire damage on a failure or half on a success.',
  }),
  spell({
    name: 'Maze', level: L8, school: con, classes: ['wizard'],
    castingTime: 'Action', range: '60 feet', comp: 'VS', duration: 'Up to 10 minutes',
    attackOrSave: 'No save', effect: 'Banish',
    text: 'A creature is banished to a labyrinthine demiplane. It can take a Study action each turn to make a DC 20 INT (Investigation) check, escaping on a success; when the spell ends it returns to where it was.',
  }),
  spell({
    name: 'Mind Blank', level: L8, school: abj, classes: ['bard', 'wizard'],
    castingTime: 'Action', range: 'Touch', comp: 'VS', duration: '24 hours',
    effect: 'Protection',
    text: 'A willing creature has Immunity to Psychic damage and the Charmed condition, and is unaffected by anything that would read its thoughts, sense its emotions, learn whether it is lying or locate it, including divination sensors (even Wish can\'t bypass this).',
  }),
  spell({
    name: 'Power Word Stun', level: L8, school: enc, classes: ['bard', 'sorcerer', 'warlock', 'wizard'],
    castingTime: 'Action', range: '60 feet', comp: 'V', duration: 'Instantaneous',
    attackOrSave: 'CON save', effect: 'Stunned',
    text: 'A creature with 150 HP or fewer is Stunned and repeats a CON save at the end of each of its turns to end it. A creature with more HP instead has a Speed of 0 until the start of your next turn.',
  }),
  spell({
    name: 'Sunburst', level: L8, school: evo, classes: ['cleric', 'druid', 'sorcerer', 'wizard'],
    castingTime: 'Action', range: '150 feet', comp: 'VS', m: 'a piece of sunstone', duration: 'Instantaneous',
    attackOrSave: 'CON save', effect: '12d6 Radiant',
    text: 'Sunlight floods a 60-foot-radius Sphere. Each creature there makes a CON save, taking 12d6 Radiant damage and being Blinded for 1 minute on a failure (repeating the save each turn) or half damage on a success; it also dispels magical Darkness in the area.',
  }),
  spell({
    name: 'Tsunami', level: L8, school: con, classes: ['druid'],
    castingTime: '1 minute', range: 'Sight', comp: 'VS', duration: 'Up to 6 rounds',
    attackOrSave: 'STR save', effect: '6d10 Bludgeoning',
    text: 'A wall of water up to 300 feet long, 300 feet high and 50 feet thick crashes down: creatures in it make a STR save, taking 6d10 Bludgeoning damage on a failure or half on a success. On each of your later turns the wave moves 50 feet away from you, shrinks, and hits creatures it reaches again with 1d10 less damage.',
  }),

  // ───────────────────────────── Level 9 ─────────────────────────────
  spell({
    name: 'Astral Projection', level: L9, school: nec, classes: ['cleric', 'warlock', 'wizard'],
    castingTime: '1 hour', range: '10 feet', comp: 'VS', m: 'for each creature, a jacinth worth 1,000+ GP and a silver bar worth 100+ GP, consumed', duration: 'Until dispelled',
    effect: 'Planar travel',
    text: 'You and up to eight willing creatures project your astral bodies into the Astral Plane, leaving your physical bodies in suspended animation. Each astral body is tied to its body by a silver cord; if the cord is cut, the creature dies.',
  }),
  spell({
    name: 'Foresight', level: L9, school: div, classes: ['bard', 'druid', 'warlock', 'wizard'],
    castingTime: '1 minute', range: 'Touch', comp: 'VS', m: 'a hummingbird feather', duration: '8 hours',
    effect: 'Advantage',
    text: 'A willing creature has Advantage on D20 Tests, and other creatures have Disadvantage on attack rolls against it, for the duration.',
  }),
  spell({
    name: 'Gate', level: L9, school: con, classes: ['cleric', 'sorcerer', 'warlock', 'wizard'],
    castingTime: 'Action', range: '60 feet', comp: 'VS', m: 'a diamond worth 5,000+ GP', duration: 'Up to 1 minute',
    effect: 'Portal',
    text: 'You open a circular portal 5 to 20 feet across to a specific place on another plane. If you name a particular creature when casting, it is pulled through the gate to you (deities and similar rulers can\'t be).',
  }),
  spell({
    name: 'Imprisonment', level: L9, school: abj, classes: ['warlock', 'wizard'],
    castingTime: '1 minute', range: '30 feet', comp: 'VS', m: 'a statuette of the target worth 5,000+ GP', duration: 'Until dispelled',
    attackOrSave: 'WIS save', effect: 'Imprison',
    text: 'A creature makes a WIS save or is magically bound in a form of imprisonment you choose: Burial, Chaining, Hedged Prison, Minimus Containment or Slumber. You set a special condition that releases it.',
  }),
  spell({
    name: 'Mass Heal', level: L9, school: abj, classes: ['cleric'],
    castingTime: 'Action', range: '60 feet', comp: 'VS', duration: 'Instantaneous',
    effect: 'Heal 700',
    text: 'You restore up to 700 Hit Points, split as you choose among any number of creatures you can see in range. Each creature healed is also cured of the Blinded, Deafened and Poisoned conditions.',
  }),
  spell({
    name: 'Meteor Swarm', level: L9, school: evo, classes: ['sorcerer', 'wizard'],
    castingTime: 'Action', range: '1 mile', comp: 'VS', duration: 'Instantaneous',
    attackOrSave: 'DEX save', effect: '20d6 Fire + 20d6 Bludg.',
    text: 'Four blazing meteors strike points you choose, each exploding in a 40-foot-radius Sphere. Each creature in an area makes a DEX save, taking 20d6 Fire and 20d6 Bludgeoning damage on a failure or half on a success; a creature in several spheres is affected only once.',
  }),
  spell({
    name: 'Power Word Heal', level: L9, school: enc, classes: ['bard', 'cleric'],
    castingTime: 'Action', range: '60 feet', comp: 'V', duration: 'Instantaneous',
    effect: 'Heal all',
    text: 'A creature regains all its Hit Points and is cured of the Charmed, Frightened, Paralyzed, Poisoned and Stunned conditions. If it is Prone, it can use its Reaction to stand up.',
  }),
  spell({
    name: 'Power Word Kill', level: L9, school: enc, classes: ['bard', 'sorcerer', 'warlock', 'wizard'],
    castingTime: 'Action', range: '60 feet', comp: 'V', duration: 'Instantaneous',
    effect: 'Death / 12d12 Psychic',
    text: 'A creature with 100 HP or fewer dies instantly. Otherwise it takes 12d12 Psychic damage.',
  }),
  spell({
    name: 'Prismatic Wall', level: L9, school: abj, classes: ['bard', 'wizard'],
    castingTime: 'Action', range: '60 feet', comp: 'VS', duration: '10 minutes',
    attackOrSave: 'DEX save', effect: 'Wall, 12d6 per layer',
    text: 'A shimmering wall (up to 90 feet long and 30 feet high) or globe (up to 30 feet across) of seven colored layers appears; creatures that can see it within 20 feet make a CON save or are Blinded for 1 minute. Each layer blocks something and deals 12d6 Fire, Acid, Lightning, Poison or Cold, or Restrains, or Blinds/banishes a creature passing through it (DEX save), and each must be destroyed in order.',
  }),
  spell({
    name: 'Shapechange', level: L9, school: tra, classes: ['druid', 'wizard'],
    castingTime: 'Action', range: 'Self', comp: 'VS', m: 'a jade circlet worth 1,500+ GP', duration: 'Up to 1 hour',
    effect: 'Transform',
    text: 'You turn into a creature with a Challenge Rating no higher than your level that isn\'t a Construct or Undead, gaining Temporary HP equal to its HP and its game statistics while keeping your mental scores. You can change into a different form as a Magic action.',
  }),
  spell({
    name: 'Storm of Vengeance', level: L9, school: con, classes: ['druid'],
    castingTime: 'Action', range: '1 mile', comp: 'VS', duration: 'Up to 1 minute',
    attackOrSave: 'CON save', effect: '2d6 Thunder, then varies',
    text: 'A 300-foot-radius storm cloud forms: creatures under it make a CON save or take 2d6 Thunder damage and are Deafened. On later turns it brings acid rain (4d6 Acid), lightning bolts (10d6 Lightning, DEX save), hailstones (2d6 Bludgeoning) and finally freezing wind and rain.',
  }),
  spell({
    name: 'Time Stop', level: L9, school: tra, classes: ['sorcerer', 'wizard'],
    castingTime: 'Action', range: 'Self', comp: 'V', duration: 'Instantaneous',
    effect: 'Extra turns',
    text: 'Time stops for everyone else and you take 1d4 + 1 turns in a row. The spell ends early if anything you do in that time affects another creature or an object someone else is carrying, or if you move more than 1,000 feet from where you cast it.',
  }),
  spell({
    name: 'True Polymorph', level: L9, school: tra, classes: ['bard', 'warlock', 'wizard'],
    castingTime: 'Action', range: '30 feet', comp: 'VS', m: 'a drop of mercury, a dollop of gum arabic and a wisp of smoke', duration: 'Up to 1 hour',
    attackOrSave: 'WIS save', effect: 'Transform',
    text: 'You turn a creature (WIS save if unwilling) into another creature, a creature into an object, or an object into a creature, within CR and size limits. If you keep concentrating for the full hour the change becomes permanent until dispelled.',
  }),
  spell({
    name: 'True Resurrection', level: L9, school: nec, classes: ['cleric', 'druid'],
    castingTime: '1 hour', range: 'Touch', comp: 'VS', m: 'diamonds worth 25,000+ GP, consumed', duration: 'Instantaneous',
    effect: 'Revive',
    text: 'A creature dead for no more than 200 years (not of old age) returns to life with all its Hit Points, cured of poisons, diseases and curses, with any missing parts restored. If its body is gone, you can name it and a new body is created for it.',
  }),
  spell({
    name: 'Weird', level: L9, school: ill, classes: ['warlock', 'wizard'],
    castingTime: 'Action', range: '120 feet', comp: 'VS', duration: 'Up to 1 minute',
    attackOrSave: 'WIS save', effect: '10d10 Psychic',
    text: 'Each creature of your choice in a 30-foot-radius Sphere makes a WIS save. On a failure it takes 10d10 Psychic damage and is Frightened, then repeats the save at the end of each of its turns, taking 5d10 Psychic on a failure and ending the effect on a success; on a success it takes half damage.',
  }),
  spell({
    name: 'Wish', level: L9, school: con, classes: ['sorcerer', 'wizard'],
    castingTime: 'Action', range: 'Self', comp: 'V', duration: 'Instantaneous',
    effect: 'Anything',
    text: 'The simplest use duplicates any spell of level 8 or lower without its material components. Any other wish is up to the GM and causes stress: until a Long Rest you take 1d10 Necrotic damage per spell level each time you cast a spell, your Strength drops to 3 for 2d4 days, and there is a 33% chance you can never cast Wish again.',
  }),
];

export const SPELLS_4_9: SpellDef[] = LIST.sort((a, b) => a.level - b.level || a.name.localeCompare(b.name));
