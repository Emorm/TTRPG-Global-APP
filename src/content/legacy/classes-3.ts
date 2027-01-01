/**
 * 2014 versions of the Sorcerer, Warlock and Wizard (Player's Handbook 2014) and the Artificer
 * (Tasha's Cauldron of Everything, 2020), plus the TCE optional class features for them.
 * They sit beside the 2024 classes and use their subclasses (`subclassesFrom`).
 * Rules text is our own short summary.
 */
import { ARTISANS_TOOLS } from '../srd/equipment';
import type { ClassDef, FeatureDef, OptionDef, OptionalFeatureDef } from '../types';

const asi = (level: number): FeatureDef => ({
  id: `asi-${level}`,
  name: 'Ability Score Improvement',
  level,
  text: 'Gain the Ability Score Improvement feat (+2 to one score or +1 to two, max 20) or another general feat you qualify for.',
  choices: [{ id: 'feat', kind: 'feat', count: 1, featCategories: ['general'] }],
});

const slug = (s: string) =>
  s
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

/** 2014 Sorcerer / Wizard weapons: a short list of simple weapons. */
const CASTER_WEAPONS = ['Dagger', 'Dart', 'Sling', 'Quarterstaff', 'Light Crossbow'];

// =============================================================================================
// Sorcerer (2014)

const METAMAGIC_2014: OptionDef[] = [
  {
    id: 'careful-spell',
    name: 'Careful Spell',
    text: 'Cost 1 SP. When your spell forces other creatures to save, pick up to your CHA modifier of them (min 1): they automatically succeed on that save.',
  },
  {
    id: 'distant-spell',
    name: 'Distant Spell',
    text: 'Cost 1 SP. Double the range of a spell with a range of 5 feet or more, or give a Touch spell a range of 30 feet.',
  },
  {
    id: 'empowered-spell',
    name: 'Empowered Spell',
    text: 'Cost 1 SP. Reroll up to your CHA modifier (min 1) of a spell’s damage dice, keeping the new rolls. Works alongside another Metamagic option on the same spell.',
  },
  {
    id: 'extended-spell',
    name: 'Extended Spell',
    text: 'Cost 1 SP. Double the duration of a spell that lasts 1 minute or longer, up to 24 hours.',
  },
  {
    id: 'heightened-spell',
    name: 'Heightened Spell',
    text: 'Cost 3 SP. One target of a spell that forces a save has Disadvantage on its first save against it.',
  },
  {
    id: 'quickened-spell',
    name: 'Quickened Spell',
    text: 'Cost 2 SP. Cast a spell whose casting time is 1 action as a Bonus Action instead.',
  },
  {
    id: 'seeking-spell',
    name: 'Seeking Spell (TCE)',
    source: 'tce2014',
    text: 'Optional TCE option. Cost 2 SP. When you miss with a spell attack roll, reroll the d20 and use the new roll. Works alongside another Metamagic option on the same spell.',
  },
  {
    id: 'subtle-spell',
    name: 'Subtle Spell',
    text: 'Cost 1 SP. Cast a spell without its Verbal and Somatic components.',
  },
  {
    id: 'transmuted-spell',
    name: 'Transmuted Spell (TCE)',
    source: 'tce2014',
    text: 'Optional TCE option. Cost 1 SP. Swap a spell’s Acid, Cold, Fire, Lightning, Poison or Thunder damage for another type from that list.',
  },
  {
    id: 'twinned-spell',
    name: 'Twinned Spell',
    text: 'Cost SP equal to the spell’s level (1 for a cantrip). A spell that targets only one creature, can’t target more at its current level and isn’t Self range targets a second creature in range too.',
  },
];

/** 2014 costs: Heightened 3, Quickened and Seeking 2, the rest 1; Twinned (the spell's level) is paid in the cast panel. */
const METAMAGIC_2014_PAID: OptionDef[] = METAMAGIC_2014.map((o) =>
  o.id === 'twinned-spell' ? o : { ...o, cost: { feature: 'font-of-magic', amount: o.id === 'heightened-spell' ? 3 : o.id === 'quickened-spell' || o.id === 'seeking-spell' ? 2 : 1 } },
);

const metamagic = (level: number, count: number): FeatureDef => ({
  id: level === 3 ? 'metamagic' : `metamagic-${level}`,
  name: 'Metamagic',
  level,
  text:
    level === 3
      ? 'Learn two Metamagic options, used by spending Sorcery Points; one option per spell unless it says otherwise. You learn one more at Sorcerer levels 10 and 17. (Seeking and Transmuted Spell are TCE optional options.)'
      : 'Learn one more Metamagic option.',
  choices: [{ id: 'metamagic', kind: 'option', count, options: METAMAGIC_2014_PAID, group: 'metamagic' }],
});

export const sorcerer2014: ClassDef = {
  id: 'sorcerer-2014',
  name: 'Sorcerer (2014)',
  source: 'phb2014',
  summary: 'The 2014 Sorcerer: innate magic from a bloodline or strange influence, a short list of known spells, Sorcery Points and Metamagic.',
  hitDie: 6,
  primary: ['cha'],
  saves: ['con', 'cha'],
  skills: { count: 2, from: ['arcana', 'deception', 'insight', 'intimidation', 'persuasion', 'religion'] },
  armor: [],
  weapons: [],
  otherWeapons: CASTER_WEAPONS,
  multiclass: { requires: ['cha'], armor: [], weapons: [] },
  spellcasting: {
    kind: 'full',
    ability: 'cha',
    list: 'sorcerer',
    cantrips: [4, 4, 4, 5, 5, 5, 5, 5, 5, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6],
    prepared: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 12, 13, 13, 14, 14, 15, 15, 15, 15],
  },
  subclassLevel: 1,
  subclassesFrom: 'sorcerer',
  columns: [
    { id: 'sorcery-points', name: 'Sorcery Points', values: [0, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20] },
  ],
  features: [
    {
      id: 'spellcasting',
      name: 'Spellcasting',
      level: 1,
      text: 'Cast Sorcerer spells using Charisma, with an Arcane Focus as your focus. You know a fixed number of spells (Spells Known on the table), each of a level you have slots for; whenever you gain a Sorcerer level you can swap one for another Sorcerer spell. Slots return on a Long Rest.',
    },
    { id: 'subclass', name: 'Sorcerous Origin', level: 1, text: 'Choose a Sorcerer subclass (origin). You gain its features at Sorcerer levels 1, 6, 14 and 18.' },
    {
      id: 'font-of-magic',
      name: 'Font of Magic',
      level: 2,
      activation: 'bonus',
      // Sorcerous Restoration (level 20): 4 points back on each Short Rest.
      uses: { count: 'col:sorcery-points', recharge: 'long', pool: 'points', shortRest: 4, shortRestFrom: 20 },
      text: 'You have Sorcery Points (see the table), regained on a Long Rest. As a Bonus Action, expend a spell slot to gain points equal to its level, or spend points to create one slot: level 1 costs 2, level 2 costs 3, level 3 costs 5, level 4 costs 6, level 5 costs 7 (no higher). Created slots vanish on a Long Rest.',
    },
    metamagic(3, 2),
    asi(4),
    asi(8),
    metamagic(10, 1),
    asi(12),
    asi(16),
    metamagic(17, 1),
    asi(19),
    {
      id: 'sorcerous-restoration',
      name: 'Sorcerous Restoration',
      level: 20,
      text: 'Whenever you finish a Short Rest, you regain 4 expended Sorcery Points.',
    },
  ],
  equipment: {
    items: [
      { name: 'Light Crossbow', weight: 5 },
      { name: 'Crossbow Bolts', quantity: 20, weight: 0.075, kind: 'consumable' },
      { name: 'Component Pouch', weight: 2 },
      { name: "Dungeoneer's Pack", weight: 61.5 },
      { name: 'Dagger', quantity: 2, weight: 1 },
    ],
    gold: 0,
    goldInstead: 75,
  },
};

// =============================================================================================
// Warlock (2014)

/** 2014 Pact Boons (PHB + Pact of the Talisman from TCE). In the 'invocations' group so invocation prerequisites can see them. */
const PACT_BOONS: OptionDef[] = [
  {
    id: 'pact-of-the-blade',
    name: 'Pact of the Blade',
    text: 'As an action, create a melee pact weapon of any form in your empty hand; you are proficient with it and it counts as magical against resistance and immunity. It vanishes if more than 5 feet from you for 1 minute, if you summon again, dismiss it (no action) or die. A 1-hour ritual (can be during a Short Rest) binds a magic weapon (not an artifact or sentient weapon) as your pact weapon, stored in an extradimensional space and summoned from then on.',
  },
  {
    id: 'pact-of-the-chain',
    name: 'Pact of the Chain',
    text: 'You learn Find Familiar and can cast it as a ritual; it doesn’t count against your spells known. Your familiar may take a special form: imp, pseudodragon, quasit or sprite. When you take the Attack action, you can give up one of your attacks to let the familiar attack with its reaction.',
    grants: { spells: [{ id: 'find-familiar' }] },
  },
  {
    id: 'pact-of-the-tome',
    name: 'Pact of the Tome',
    text: 'Your patron gives you a Book of Shadows. Pick three cantrips from any class’s list: while the book is on you, you can cast them at will, they count as Warlock spells and don’t count against your cantrips known. A lost book can be replaced with a 1-hour ceremony during a rest.',
    choices: [{ id: 'cantrips', kind: 'cantrip', count: 3, alwaysPrepared: true, label: 'Choose 3 cantrips from any class' }],
  },
  {
    id: 'pact-of-the-talisman',
    name: 'Pact of the Talisman (TCE)',
    source: 'tce2014',
    uses: { count: 'pb', recharge: 'long' },
    roll: { dice: '1d4', kind: 'other', label: 'Added to the failed ability check' },
    text: 'Your patron gives you an amulet. When its wearer fails an ability check, they can add a d4 to the roll, possibly succeeding; this works a number of times equal to your Proficiency Bonus per Long Rest. A lost talisman can be replaced with a 1-hour ceremony during a rest.',
  },
];

type InvRow = [name: string, text: string, extra?: Partial<OptionDef>];

const lvl = (level: number, ...options: string[]): Partial<OptionDef> => ({
  prerequisite: { level, ...(options.length ? { options } : {}) },
});
const pact = (...options: string[]): Partial<OptionDef> => ({ prerequisite: { options } });
const spell = (id: string): { spells: { id: string }[] } => ({ spells: [{ id }] });
/** Eldritch Blast invocations: the Warlock must know Eldritch Blast. */
const BLAST: Partial<OptionDef> = { prerequisite: { spells: ['eldritch-blast', 'eldritch-blast-2014'] } };

/** Every 2014 Eldritch Invocation: PHB, XGE and TCE. */
const INVOCATION_ROWS: InvRow[] = [
  ['Agonizing Blast', 'Prerequisite: Eldritch Blast. Add your CHA modifier to the damage of each Eldritch Blast beam that hits.', { ...BLAST, grants: { spellBonus: { label: 'Agonizing Blast', damage: { ability: 'cha', spells: ['eldritch-blast-2014', 'eldritch-blast'] } } } }],
  ['Armor of Shadows', 'Cast Mage Armor on yourself at will, with no spell slot or material components.', { grants: spell('mage-armor') }],
  ['Ascendant Step', 'Prerequisite: level 9. Cast Levitate on yourself at will, with no spell slot or material components.', { ...lvl(9), grants: spell('levitate') }],
  ['Aspect of the Moon', 'Prerequisite: Pact of the Tome. You don’t need sleep and can’t be magically put to sleep; you can spend a Long Rest’s 8 hours on light activity, like reading your Book of Shadows and keeping watch. (XGE)', pact('pact-of-the-tome')],
  ['Beast Speech', 'Cast Speak with Animals at will, with no spell slot.', { grants: spell('speak-with-animals') }],
  ['Beguiling Influence', 'Gain proficiency in Deception and Persuasion.', { grants: { skills: ['deception', 'persuasion'] } }],
  ['Bewitching Whispers', 'Prerequisite: level 7. Once per Long Rest, cast Compulsion using a Warlock spell slot.', { ...lvl(7), grants: spell('compulsion') }],
  ['Bond of the Talisman', 'Prerequisite: level 12, Pact of the Talisman. While someone else wears your talisman, either of you can use an action to teleport to the unoccupied space nearest the other, if on the same plane. Uses equal to your Proficiency Bonus per Long Rest. (TCE)', lvl(12, 'pact-of-the-talisman')],
  [
    'Book of Ancient Secrets',
    'Prerequisite: Pact of the Tome. Your Book of Shadows gains two level 1 Ritual spells from any class list, castable only as rituals while you hold the book (they don’t count as spells known). You can also ritual-cast Warlock spells you know that have the Ritual tag, and copy found rituals of a level up to half your Warlock level (round up) into the book at 2 hours and 50 GP per spell level.',
    { ...pact('pact-of-the-tome'), choices: [{ id: 'rituals', kind: 'spell', count: 2, maxSpellLevel: 1, ritual: true, alwaysPrepared: true, label: 'Choose 2 level 1 Ritual spells from any class' }] },
  ],
  ['Chains of Carceri', 'Prerequisite: level 15, Pact of the Chain. Cast Hold Monster at will on a Celestial, Fiend or Elemental, with no spell slot or material components; once per Long Rest per creature.', { ...lvl(15, 'pact-of-the-chain'), grants: spell('hold-monster') }],
  ['Cloak of Flies', 'Prerequisite: level 5. As a Bonus Action, wrap yourself in a 5-foot aura of buzzing flies until you are Incapacitated or dismiss it (Bonus Action). You have Advantage on Intimidation checks but Disadvantage on other CHA checks, and any other creature starting its turn in the aura takes Poison damage equal to your CHA modifier (min 0). Once per Short or Long Rest. (XGE)', lvl(5)],
  ["Devil's Sight", 'You see normally in magical and nonmagical darkness out to 120 feet.', { grants: { senses: ["Devil's Sight 120 ft"] } }],
  ['Dreadful Word', 'Prerequisite: level 7. Once per Long Rest, cast Confusion using a Warlock spell slot.', { ...lvl(7), grants: spell('confusion') }],
  ['Eldritch Mind', 'You have Advantage on CON saves to keep Concentration on a spell. (TCE)', { grants: { mods: [{ target: 'concentration', value: 0, advantage: true }] } }],
  ['Eldritch Sight', 'Cast Detect Magic at will, with no spell slot.', { grants: spell('detect-magic') }],
  ['Eldritch Smite', 'Prerequisite: level 5, Pact of the Blade. Once per turn when your pact weapon hits, expend a Warlock spell slot to deal an extra 1d8 Force damage plus 1d8 per slot level, and you can knock a Huge or smaller target Prone. (XGE)', lvl(5, 'pact-of-the-blade')],
  ['Eldritch Spear', 'Prerequisite: Eldritch Blast. Eldritch Blast has a range of 300 feet.', BLAST],
  ['Eyes of the Rune Keeper', 'You can read any writing.'],
  ['Far Scribe', 'Prerequisite: level 5, Pact of the Tome. Your Book of Shadows gains a page where up to PB willing creatures can sign their names (an action each). You can cast Sending to a listed creature with no slot or material components by writing the message; replies appear on the page and fade after 1 minute. Erase a name with an action. (TCE)', { ...lvl(5, 'pact-of-the-tome'), grants: { spells: [{ id: 'sending', atWill: true }] } }],
  ['Fiendish Vigor', 'Cast False Life on yourself at will as a level 1 spell, with no spell slot or material components.', { grants: spell('false-life') }],
  ['Gaze of Two Minds', 'As an action, touch a willing Humanoid and perceive through its senses until the end of your next turn, extending it with an action each turn while on the same plane. You use its special senses but are Blinded and Deafened to your own surroundings.'],
  ['Ghostly Gaze', 'Prerequisite: level 7. As an action, see through solid objects out to 30 feet for up to 1 minute (Concentration), with Darkvision in that range; objects look like ghostly images. Once per Short or Long Rest. (XGE)', lvl(7)],
  ['Gift of the Depths', 'Prerequisite: level 5. You breathe underwater and have a Swim Speed equal to your walking Speed. Once per Long Rest, cast Water Breathing with no spell slot. (XGE)', { ...lvl(5), grants: { spells: [{ id: 'water-breathing' }], senses: ['Swim Speed = Speed', 'Breathe underwater'] } }],
  ['Gift of the Ever-Living Ones', 'Prerequisite: Pact of the Chain. While your familiar is within 100 feet, dice you roll to regain HP count as their maximum. (XGE)', pact('pact-of-the-chain')],
  ['Gift of the Protectors', 'Prerequisite: level 9, Pact of the Tome. Your Book of Shadows gains a page where up to PB willing creatures can sign (an action each). The first listed creature dropped to 0 HP but not killed outright goes to 1 HP instead; then it doesn’t work again until your Long Rest. Erase a name with an action. (TCE)', lvl(9, 'pact-of-the-tome')],
  ['Grasp of Hadar', 'Prerequisite: Eldritch Blast. Once per turn when Eldritch Blast hits a creature, you can pull it 10 feet straight toward you. (XGE)', BLAST],
  ['Improved Pact Weapon', 'Prerequisite: Pact of the Blade. Your summoned pact weapon is a Spellcasting Focus for Warlock spells, gets +1 to attack and damage rolls unless it already has a bonus, and can be a shortbow, longbow, light crossbow or heavy crossbow. (XGE)', pact('pact-of-the-blade')],
  ['Investment of the Chain Master', 'Prerequisite: Pact of the Chain. Your familiar gains a 40-foot Fly or Swim Speed (your pick); you can command it to Attack as a Bonus Action; its weapon attacks count as magical; it uses your spell save DC; and when it takes damage you can use your reaction to give it resistance to that damage. (TCE)', pact('pact-of-the-chain')],
  ['Lance of Lethargy', 'Prerequisite: Eldritch Blast. Once per turn when Eldritch Blast hits a creature, you can cut its Speed by 10 feet until the end of your next turn. (XGE)', BLAST],
  ['Lifedrinker', 'Prerequisite: level 12, Pact of the Blade. Your pact weapon deals extra Necrotic damage equal to your CHA modifier (min 1) on a hit.', lvl(12, 'pact-of-the-blade')],
  ['Maddening Hex', 'Prerequisite: level 5, Hex or a Warlock feature that curses. As a Bonus Action, deal Psychic damage equal to your CHA modifier (min 1) to a target you cursed that you can see within 30 feet, and to any creatures you choose within 5 feet of it. (XGE)', lvl(5)],
  ['Mask of Many Faces', 'Cast Disguise Self at will, with no spell slot.', { grants: spell('disguise-self') }],
  ['Master of Myriad Forms', 'Prerequisite: level 15. Cast Alter Self at will, with no spell slot.', { ...lvl(15), grants: spell('alter-self') }],
  ['Minions of Chaos', 'Prerequisite: level 9. Once per Long Rest, cast Conjure Elemental using a Warlock spell slot.', { ...lvl(9), grants: spell('conjure-elemental') }],
  ['Mire the Mind', 'Prerequisite: level 5. Once per Long Rest, cast Slow using a Warlock spell slot.', { ...lvl(5), grants: spell('slow') }],
  ['Misty Visions', 'Cast Silent Image at will, with no spell slot or material components.', { grants: spell('silent-image') }],
  ['One with Shadows', 'Prerequisite: level 5. While in dim light or darkness, use an action to turn invisible until you move, take an action or take a reaction.', lvl(5)],
  ['Otherworldly Leap', 'Prerequisite: level 9. Cast Jump on yourself at will, with no spell slot or material components.', { ...lvl(9), grants: spell('jump') }],
  ['Protection of the Talisman', 'Prerequisite: level 7, Pact of the Talisman. When the talisman’s wearer fails a saving throw, they can add a d4 to it, possibly succeeding. Uses equal to your Proficiency Bonus per Long Rest. (TCE)', lvl(7, 'pact-of-the-talisman')],
  ['Rebuke of the Talisman', 'Prerequisite: Pact of the Talisman. When an attacker you can see within 30 feet of you hits the talisman’s wearer, use your reaction to deal Psychic damage equal to your Proficiency Bonus to it and push it up to 10 feet from the wearer. (TCE)', pact('pact-of-the-talisman')],
  ['Relentless Hex', 'Prerequisite: level 7, Hex or a Warlock feature that curses. As a Bonus Action, teleport up to 30 feet to an unoccupied space you can see within 5 feet of a target you cursed and can see. (XGE)', lvl(7)],
  ['Repelling Blast', 'Prerequisite: Eldritch Blast. When an Eldritch Blast beam hits a creature, you can push it up to 10 feet straight away from you.', BLAST],
  ['Sculptor of Flesh', 'Prerequisite: level 7. Once per Long Rest, cast Polymorph using a Warlock spell slot.', { ...lvl(7), grants: spell('polymorph') }],
  ['Shroud of Shadow', 'Prerequisite: level 15. Cast Invisibility at will, with no spell slot. (XGE)', { ...lvl(15), grants: spell('invisibility') }],
  ['Sign of Ill Omen', 'Prerequisite: level 5. Once per Long Rest, cast Bestow Curse using a Warlock spell slot.', { ...lvl(5), grants: spell('bestow-curse') }],
  ['Thief of Five Fates', 'Once per Long Rest, cast Bane using a Warlock spell slot.', { grants: spell('bane') }],
  ['Thirsting Blade', 'Prerequisite: level 5, Pact of the Blade. You attack twice with your pact weapon when you take the Attack action.', lvl(5, 'pact-of-the-blade')],
  ['Tomb of Levistus', 'Prerequisite: level 5. As a reaction when you take damage, encase yourself in ice until the end of your next turn: gain 10 Temporary HP per Warlock level to soak the damage, then you have Vulnerability to Fire, Speed 0 and are Incapacitated until the ice melts (leftover Temporary HP go too). Once per Short or Long Rest. (XGE)', lvl(5)],
  ["Trickster's Escape", 'Prerequisite: level 7. Once per Long Rest, cast Freedom of Movement on yourself with no spell slot. (XGE)', { ...lvl(7), grants: spell('freedom-of-movement') }],
  ['Undying Servitude', 'Prerequisite: level 5. Once per Long Rest, cast Animate Dead with no spell slot. (TCE)', { ...lvl(5), grants: spell('animate-dead') }],
  ['Visions of Distant Realms', 'Prerequisite: level 15. Cast Arcane Eye at will, with no spell slot.', { ...lvl(15), grants: spell('arcane-eye') }],
  ['Voice of the Chain Master', 'Prerequisite: Pact of the Chain. You can talk telepathically with your familiar and perceive through its senses while on the same plane, and speak in your own voice through it while doing so.', pact('pact-of-the-chain')],
  ['Whispers of the Grave', 'Prerequisite: level 9. Cast Speak with Dead at will, with no spell slot.', { ...lvl(9), grants: spell('speak-with-dead') }],
  ['Witch Sight', 'Prerequisite: level 15. Within 30 feet and line of sight, you see the true form of shapechangers and of creatures hidden by illusion or transmutation magic.', { ...lvl(15), grants: { senses: ['Witch Sight 30 ft'] } }],
];

/**
 * Invocations you use as an action, Bonus Action or Reaction, or that add damage to a hit: each gets a small
 * feature (same text) so it shows among your actions, with its uses and dice.
 */
const INVOCATION_USE: Record<string, Omit<FeatureDef, 'id' | 'name' | 'text'>> = {
  'cloak-of-flies': { level: 5, activation: 'bonus', uses: { count: 1, recharge: 'short' } },
  // 1d8 + 1d8 per slot level, paid with a Warlock (Pact Magic) slot picked on the hit.
  'eldritch-smite': { level: 5, roll: { dice: '2d8', kind: 'damage', label: 'Force (Huge or smaller: can knock Prone)', onHit: { weapon: 'pact', oncePerTurn: true, name: 'Eldritch Smite', slot: { perLevel: '1d8', from: 1, pactOnly: true } } } },
  'gaze-of-two-minds': { level: 2, activation: 'action' },
  'ghostly-gaze': { level: 7, activation: 'action', uses: { count: 1, recharge: 'short' } },
  lifedrinker: { level: 12, roll: { dice: '{mod:cha}', kind: 'damage', label: 'Necrotic', onHit: { weapon: 'pact', name: 'Lifedrinker' } } },
  'maddening-hex': { level: 5, activation: 'bonus', roll: { dice: '{mod:cha}', kind: 'damage', label: 'Psychic' } },
  'one-with-shadows': { level: 5, activation: 'action' },
  'rebuke-of-the-talisman': { level: 2, activation: 'reaction', roll: { dice: '{pb}', kind: 'damage', label: 'Psychic' } },
  'relentless-hex': { level: 7, activation: 'bonus' },
  'tomb-of-levistus': { level: 5, activation: 'reaction', uses: { count: 1, recharge: 'short' }, roll: { dice: '{level}0', kind: 'temp' } },
  'bond-of-the-talisman': { level: 12, activation: 'action', uses: { count: 'pb', recharge: 'long' } },
  'protection-of-the-talisman': { level: 7, uses: { count: 'pb', recharge: 'long' }, roll: { dice: '1d4', kind: 'other', label: 'Added to the failed saving throw' } },
};

/** "At will" invocations cost nothing; "once per Long Rest … with no spell slot" ones get one free cast. */
const castOf = (text: string) =>
  /at will/i.test(text) ? { atWill: true } : /once per long rest, cast .* with no spell slot/i.test(text) ? { free: 1, noSlots: true } : /once per long rest, cast .* using a warlock spell slot/i.test(text) ? { free: 1, slotOnce: true } : undefined;
const INVOCATIONS_2014: OptionDef[] = INVOCATION_ROWS.map(([name, text, extra]) => {
  const cast = castOf(text);
  const grants = cast && extra?.grants?.spells ? { ...extra?.grants, spells: extra?.grants.spells.map((s) => ({ ...s, ...cast })) } : extra?.grants;
  // Xanathar's and Tasha's invocations follow their book's switch.
  const book = /\((TCE|XGE)\)\s*$/.exec(text)?.[1];
  const source = book === 'TCE' ? 'tce2014' : book === 'XGE' ? 'xge2014' : undefined;
  const id = slug(name);
  const use = INVOCATION_USE[id];
  const features: FeatureDef[] | undefined = use ? [{ id: `${id}-use`, name, text, ...use }] : undefined;
  return { id, name, text, ...extra, ...(grants ? { grants } : {}), ...(source ? { source } : {}), ...(features ? { features } : {}) };
});

const invocations = (level: number, count: number): FeatureDef => ({
  id: level === 2 ? 'eldritch-invocations' : `invocations-${level}`,
  name: 'Eldritch Invocations',
  level,
  text:
    level === 2
      ? 'Learn two Eldritch Invocations, more as shown in the Invocations column (levels 5, 7, 9, 12, 15, 18). Level prerequisites are Warlock levels. Whenever you gain a Warlock level, you can swap one invocation for another you qualify for.'
      : 'Learn one more Eldritch Invocation.',
  choices: [{ id: 'invocations', kind: 'option', count, options: INVOCATIONS_2014, group: 'invocations' }],
});

const arcanum = (level: number, spellLevel: number): FeatureDef => ({
  id: `mystic-arcanum-${spellLevel}`,
  name: `Mystic Arcanum (level ${spellLevel})`,
  level,
  text:
    spellLevel === 6
      ? 'Pick one level 6 Warlock spell as your arcanum: cast it once without a spell slot, regained on a Long Rest. You gain a level 7, 8 and 9 arcanum at Warlock levels 13, 15 and 17.'
      : `Pick one level ${spellLevel} Warlock spell; cast it once per Long Rest without a spell slot.`,
  choices: [{ id: 'spell', kind: 'spell', count: 1, spellList: 'warlock', maxSpellLevel: spellLevel, alwaysPrepared: true, cast: { free: 1, noSlots: true }, label: `Choose a level ${spellLevel} Warlock spell` }],
});

export const warlock2014: ClassDef = {
  id: 'warlock-2014',
  name: 'Warlock (2014)',
  source: 'phb2014',
  summary: 'The 2014 Warlock: a pact with a patron from level 1, a few Pact Magic slots that return on a Short Rest, Eldritch Invocations and a Pact Boon.',
  hitDie: 8,
  primary: ['cha'],
  saves: ['wis', 'cha'],
  skills: { count: 2, from: ['arcana', 'deception', 'history', 'intimidation', 'investigation', 'nature', 'religion'] },
  armor: ['light'],
  weapons: ['simple'],
  multiclass: { requires: ['cha'], armor: ['light'], weapons: ['simple'] },
  spellcasting: {
    kind: 'pact',
    ability: 'cha',
    list: 'warlock',
    cantrips: [2, 2, 2, 3, 3, 3, 3, 3, 3, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4],
    prepared: [2, 3, 4, 5, 6, 7, 8, 9, 10, 10, 11, 11, 12, 12, 13, 13, 14, 14, 15, 15],
  },
  subclassLevel: 1,
  subclassesFrom: 'warlock',
  columns: [
    { id: 'invocations', name: 'Invocations Known', values: [0, 2, 2, 2, 3, 3, 4, 4, 5, 5, 5, 6, 6, 6, 7, 7, 7, 8, 8, 8] },
    { id: 'spell-slots', name: 'Spell Slots', values: [1, 2, 2, 2, 2, 2, 2, 2, 2, 2, 3, 3, 3, 3, 3, 3, 4, 4, 4, 4] },
    { id: 'slot-level', name: 'Slot Level', values: [1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5] },
  ],
  features: [
    { id: 'subclass', name: 'Otherworldly Patron', level: 1, text: 'Choose a Warlock subclass (patron). You gain its features at Warlock levels 1, 6, 10 and 14.' },
    {
      id: 'pact-magic',
      name: 'Pact Magic',
      level: 1,
      text: 'Cast Warlock spells using Charisma, with an Arcane Focus as your focus. You know a fixed number of spells (Spells Known), each no higher than your Slot Level; all your slots are that level and return on a Short or Long Rest. Whenever you gain a Warlock level you can swap one known spell.',
    },
    invocations(2, 2),
    {
      id: 'pact-boon',
      name: 'Pact Boon',
      level: 3,
      text: 'Your patron grants one Pact Boon of your choice.',
      choices: [{ id: 'pact-boon', kind: 'option', count: 1, options: PACT_BOONS, group: 'invocations', label: 'Choose a Pact Boon' }],
    },
    asi(4),
    invocations(5, 1),
    invocations(7, 1),
    asi(8),
    invocations(9, 1),
    arcanum(11, 6),
    asi(12),
    invocations(12, 1),
    arcanum(13, 7),
    arcanum(15, 8),
    invocations(15, 1),
    asi(16),
    arcanum(17, 9),
    invocations(18, 1),
    asi(19),
    {
      id: 'eldritch-master',
      name: 'Eldritch Master',
      level: 20,
      uses: { count: 1, recharge: 'long' },
      text: 'Spend 1 minute entreating your patron to regain all your expended Pact Magic slots. Once per Long Rest.',
    },
  ],
  equipment: {
    items: [
      { name: 'Light Crossbow', weight: 5 },
      { name: 'Crossbow Bolts', quantity: 20, weight: 0.075, kind: 'consumable' },
      { name: 'Component Pouch', weight: 2 },
      { name: "Scholar's Pack", weight: 10 },
      { name: 'Leather Armor', weight: 10 },
      { name: 'Quarterstaff', weight: 4 },
      { name: 'Dagger', quantity: 2, weight: 1 },
    ],
    gold: 0,
    goldInstead: 100,
  },
};

// =============================================================================================
// Wizard (2014)

export const wizard2014: ClassDef = {
  id: 'wizard-2014',
  name: 'Wizard (2014)',
  source: 'phb2014',
  summary: 'The 2014 Wizard: a spellbook scholar who picks an arcane tradition at level 2, recovers slots on a Short Rest and masters signature spells.',
  hitDie: 6,
  primary: ['int'],
  saves: ['int', 'wis'],
  skills: { count: 2, from: ['arcana', 'history', 'insight', 'investigation', 'medicine', 'religion'] },
  armor: [],
  weapons: [],
  otherWeapons: CASTER_WEAPONS,
  multiclass: { requires: ['int'], armor: [], weapons: [] },
  spellcasting: {
    kind: 'full',
    ability: 'int',
    list: 'wizard',
    cantrips: [3, 3, 3, 4, 4, 4, 4, 4, 4, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5],
    prepared: [4, 5, 6, 7, 9, 10, 11, 12, 14, 15, 16, 16, 17, 18, 19, 21, 22, 23, 24, 25],
    spellbook: Array.from({ length: 20 }, (_, i) => 6 + 2 * i),
  },
  subclassLevel: 2,
  subclassesFrom: 'wizard',
  features: [
    {
      id: 'spellcasting',
      name: 'Spellcasting',
      level: 1,
      text: 'Cast Wizard spells using Intelligence, with an Arcane Focus as your focus. Your spellbook starts with six level 1 Wizard spells and gains two each Wizard level; copying a found spell costs 2 hours and 50 GP per spell level (1 hour and 10 GP to copy your own). After a Long Rest, prepare spells from the book (2014 rule: Wizard level + INT modifier; the app uses the 2024 count). You can ritual-cast any Ritual spell in your book without preparing it.',
    },
    {
      id: 'arcane-recovery',
      name: 'Arcane Recovery',
      level: 1,
      uses: { count: 1, recharge: 'long' },
      text: 'Once per day when you finish a Short Rest, recover expended spell slots with a combined level up to half your Wizard level (round up), none of level 6 or higher.',
    },
    { id: 'subclass', name: 'Arcane Tradition', level: 2, text: 'Choose a Wizard subclass (tradition). You gain its features at Wizard levels 2, 6, 10 and 14.' },
    asi(4),
    asi(8),
    asi(12),
    asi(16),
    {
      id: 'spell-mastery',
      name: 'Spell Mastery',
      level: 18,
      text: 'Pick a level 1 and a level 2 Wizard spell from your spellbook. While prepared, you can cast them at their lowest level without a spell slot. Swap either with 8 hours of study.',
      choices: [
        { id: 'level-1', kind: 'spell', count: 1, spellList: 'wizard', maxSpellLevel: 1, alwaysPrepared: true, label: 'Choose a level 1 Wizard spell' },
        { id: 'level-2', kind: 'spell', count: 1, spellList: 'wizard', minSpellLevel: 2, maxSpellLevel: 2, alwaysPrepared: true, label: 'Choose a level 2 Wizard spell' },
      ],
    },
    asi(19),
    {
      id: 'signature-spells',
      name: 'Signature Spells',
      level: 20,
      uses: { count: 2, recharge: 'short' },
      text: 'Pick two level 3 Wizard spells from your spellbook. They are always prepared without counting against your limit, and you can cast each once at level 3 without a spell slot, regained on a Short or Long Rest.',
      choices: [{ id: 'spells', kind: 'spell', count: 2, spellList: 'wizard', minSpellLevel: 3, maxSpellLevel: 3, alwaysPrepared: true, label: 'Choose two level 3 Wizard spells' }],
    },
  ],
  equipment: {
    items: [
      { name: 'Quarterstaff', weight: 4 },
      { name: 'Component Pouch', weight: 2 },
      { name: "Scholar's Pack", weight: 10 },
      { name: 'Spellbook', weight: 3 },
    ],
    gold: 0,
    goldInstead: 100,
  },
};

// =============================================================================================
// Artificer (TCE 2020)

type InfRow = [name: string, text: string, level?: number];

const INFUSION_ROWS: InfRow[] = [
  ['Arcane Propulsion Armor', 'Armor (attunement). The wearer gains +5 feet walking Speed; the armor can’t be removed against their will and replaces missing limbs. Its gauntlets are magic melee weapons usable only with an empty hand: proficient, 1d8 Force, Thrown (20/60), returning after each throw.', 14],
  ['Armor of Magical Strength', 'Armor (attunement). 6 charges, regaining 1d6 at dawn. Spend 1 to add the wearer’s INT modifier to a STR check or save, or as a reaction to avoid being knocked Prone.'],
  ['Boots of the Winding Path', 'Boots (attunement). As a Bonus Action, the wearer teleports up to 15 feet to an unoccupied space it can see that it occupied earlier this turn.', 6],
  ['Enhanced Arcane Focus', 'Rod, staff or wand (attunement). The holder gets +1 to spell attack rolls (+2 from Artificer level 10) and ignores half cover with spell attacks.'],
  ['Enhanced Defense', 'Armor or shield. +1 AC while worn or wielded (+2 from Artificer level 10).'],
  ['Enhanced Weapon', 'Simple or martial weapon. +1 to attack and damage rolls (+2 from Artificer level 10).'],
  ['Helm of Awareness', 'Helmet (attunement). The wearer has Advantage on Initiative and can’t be Surprised unless Incapacitated.', 10],
  ['Homunculus Servant', 'Gem or crystal worth 100+ GP. It becomes the heart of a Tiny Construct homunculus that obeys you: AC 13, HP 1 + INT modifier + Artificer level, Speed 20 ft and Fly 30 ft, Darkvision 60 ft, Evasion, immune to Poison, Exhaustion and Poisoned. It acts after you and only Dodges unless you command another action as a Bonus Action. Force Strike: ranged attack with your spell attack bonus, 30 ft, 1d4 + PB Force. Reaction: deliver one of your Touch spells within 120 feet. Mending heals it 2d6.'],
  ['Mind Sharpener', 'Armor or robes. 4 charges, regaining 1d4 at dawn. When the wearer fails a Concentration save, a reaction and 1 charge make it succeed.'],
  ['Radiant Weapon', 'Simple or martial weapon (attunement). +1 to attack and damage rolls; a Bonus Action toggles 30-foot bright light (30 more dim). 4 charges, regaining 1d4 at dawn: as a reaction right after being hit, spend 1 to Blind the attacker until the end of its next turn unless it passes a CON save against your spell save DC.', 6],
  ['Repeating Shot', 'Simple or martial weapon with Ammunition (attunement). +1 to ranged attack and damage rolls with it, ignores Loading, and makes its own magic ammunition (which vanishes after the attack) when it has none.'],
  ['Repulsion Shield', 'Shield (attunement). +1 AC. 4 charges, regaining 1d4 at dawn: as a reaction right after a melee hit, spend 1 to push the attacker up to 15 feet.', 6],
  ['Resistant Armor', 'Armor (attunement). The wearer has Resistance to one type chosen when infused: Acid, Cold, Fire, Force, Lightning, Necrotic, Poison, Psychic, Radiant or Thunder.', 6],
  ['Returning Weapon', 'Simple or martial weapon with Thrown. +1 to attack and damage rolls, and it flies back to the wielder’s hand right after a ranged attack.'],
  ['Spell-Refueling Ring', 'Ring (attunement). As an action, the wearer recovers one expended spell slot of level 3 or lower. Once per dawn.', 6],
];

/** Replicate Magic Item: the TCE replicable items by Artificer level. [name, attunement]. */
const REPLICABLE: [level: number, items: [string, boolean][]][] = [
  [2, [['Alchemy Jug', false], ['Bag of Holding', false], ['Cap of Water Breathing', false], ['Goggles of Night', false], ['Rope of Climbing', false], ['Sending Stones', false], ['Wand of Magic Detection', false], ['Wand of Secrets', false]]],
  [6, [['Boots of Elvenkind', false], ['Cloak of Elvenkind', true], ['Cloak of the Manta Ray', false], ['Eyes of Charming', true], ['Gloves of Thievery', false], ['Lantern of Revealing', false], ['Pipes of Haunting', false], ['Ring of Water Walking', false]]],
  [
    10,
    [
      ['Boots of Striding and Springing', true], ['Boots of the Winterlands', true], ['Bracers of Archery', true], ['Brooch of Shielding', true], ['Cloak of Protection', true],
      ['Eyes of the Eagle', true], ['Gauntlets of Ogre Power', true], ['Gloves of Missile Snaring', true], ['Gloves of Swimming and Climbing', true], ['Hat of Disguise', true],
      ['Headband of Intellect', true], ['Helm of Telepathy', true], ['Medallion of Thoughts', true], ['Necklace of Adaptation', true], ['Periapt of Wound Closure', true],
      ['Pipes of the Sewers', true], ['Quiver of Ehlonna', false], ['Ring of Jumping', true], ['Ring of Mind Shielding', true], ['Slippers of Spider Climbing', true],
      ['Ventilating Lungs', true], ['Winged Boots', true],
    ],
  ],
  [
    14,
    [
      ['Amulet of Health', true], ['Arcane Propulsion Arm', true], ['Belt of Hill Giant Strength', true], ['Boots of Levitation', true], ['Boots of Speed', true],
      ['Bracers of Defense', true], ['Cloak of the Bat', true], ['Dimensional Shackles', false], ['Gem of Seeing', true], ['Horn of Blasting', false],
      ['Ring of Free Action', true], ['Ring of Protection', true], ['Ring of the Ram', true],
    ],
  ],
];

const INFUSIONS_2014: OptionDef[] = [
  ...INFUSION_ROWS.map(([name, text, level]): OptionDef => ({
    id: slug(name),
    name,
    text: level ? `Prerequisite: Artificer level ${level}. ${text}` : text,
    ...(level ? { prerequisite: { level } } : {}),
  })),
  ...REPLICABLE.flatMap(([level, items]) =>
    items.map(([name, attune]): OptionDef => ({
      id: `replicate-${slug(name)}`,
      name: `Replicate Magic Item: ${name}`,
      text: `${level > 2 ? `Prerequisite: Artificer level ${level}. ` : ''}Replicate Magic Item lets you infuse the magic item ${name}${attune ? ' (requires attunement)' : ''}. Each Replicate Magic Item counts as one infusion known.`,
      ...(level > 2 ? { prerequisite: { level } } : {}),
    })),
  ),
  {
    id: 'replicate-common-item',
    name: 'Replicate Magic Item: Common item',
    text: 'Replicate Magic Item for any Common magic item that is not a potion or scroll (name it when you learn this). Can be learned more than once, naming a different item each time.',
    repeatable: true,
  },
];

const infusionChoice = (id: string, count: number) => ({
  id,
  kind: 'option' as const,
  count,
  group: 'infusions',
  options: INFUSIONS_2014,
  label: count > 1 ? `Choose ${count} infusions` : 'Choose an infusion',
});

const moreInfusions = (level: number): FeatureDef => ({
  id: `infusions-${level}`,
  name: 'Infuse Item',
  level,
  hidden: true,
  text: 'You learn two more infusions.',
  choices: [infusionChoice('infusions', 2)],
});

export const artificer2014: ClassDef = {
  id: 'artificer-2014',
  name: 'Artificer (2014)',
  source: 'tce2014',
  summary: 'The Tasha’s Artificer: a half-caster inventor who casts through tools and infuses mundane gear with magic.',
  hitDie: 8,
  primary: ['int'],
  saves: ['con', 'int'],
  skills: { count: 2, from: ['arcana', 'history', 'investigation', 'medicine', 'nature', 'perception', 'sleightOfHand'] },
  armor: ['light', 'medium', 'shields'],
  weapons: ['simple'],
  tools: ["Thieves' Tools", "Tinker's Tools"],
  toolChoices: [{ id: 'artisan', kind: 'tool', count: 1, from: ARTISANS_TOOLS, label: "Choose one type of Artisan's Tools" }],
  multiclass: {
    requires: ['int'],
    armor: ['light', 'medium', 'shields'],
    weapons: [],
    tools: [
      { id: 'thieves', kind: 'tool', count: 1, from: ["Thieves' Tools"], label: "Thieves' Tools" },
      { id: 'tinker', kind: 'tool', count: 1, from: ["Tinker's Tools"], label: "Tinker's Tools" },
    ],
  },
  spellcasting: {
    kind: 'half',
    ability: 'int',
    list: 'artificer',
    cantrips: [2, 2, 2, 2, 2, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 4, 4, 4],
    prepared: [2, 3, 4, 5, 6, 6, 7, 7, 9, 9, 10, 10, 11, 11, 12, 12, 14, 14, 15, 15],
  },
  subclassLevel: 3,
  subclassesFrom: 'artificer',
  columns: [
    { id: 'infusions-known', name: 'Infusions Known', values: [0, 4, 4, 4, 4, 6, 6, 6, 6, 8, 8, 8, 8, 10, 10, 10, 10, 12, 12, 12] },
    { id: 'infused-items', name: 'Infused Items', values: [0, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 6, 6, 6] },
  ],
  features: [
    {
      id: 'magical-tinkering',
      name: 'Magical Tinkering',
      level: 1,
      activation: 'action',
      text: "Holding Thieves' or Artisan's Tools, touch a Tiny nonmagical object as an action and give it one property: light (5-foot bright, 5 more dim), a recorded message up to 6 seconds played when tapped, a constant smell or nonverbal sound noticeable within 10 feet, or a still image or up to 25 words on a surface. It lasts until you end it (an action). You can keep up to your INT modifier (min 1) objects at once; the oldest ends if you exceed that.",
    },
    {
      id: 'spellcasting',
      name: 'Spellcasting',
      level: 1,
      text: "Cast Artificer spells using Intelligence. You must hold Thieves' Tools or Artisan's Tools you're proficient with (later, any item bearing your infusion) as your focus for every spell. After a Long Rest, prepare Artificer spells (2014 rule: INT modifier + half your Artificer level; the app uses the 2024 count). You can ritual-cast prepared Ritual spells, and swap one cantrip each time you gain a level. Round up when adding Artificer levels for multiclass slots.",
    },
    {
      id: 'infuse-item',
      name: 'Infuse Item',
      level: 2,
      text: 'Learn four infusions (more as shown in Infusions Known); swap one whenever you gain an Artificer level. After a Long Rest, touch nonmagical objects to turn them into magic items, up to the Infused Items count; each infusion in one object at a time, one infusion per object, the oldest ending if you go over. You can attune at once if needed. Infusions end when you replace the infusion, or INT modifier days (min 1) after you die.',
      choices: [infusionChoice('infusions', 4)],
    },
    { id: 'subclass', name: 'Artificer Specialist', level: 3, text: 'Choose an Artificer subclass (specialist). You gain its features at Artificer levels 3, 5, 9 and 15.' },
    {
      id: 'right-tool-for-the-job',
      name: 'The Right Tool for the Job',
      level: 3,
      text: "Holding Thieves' or Artisan's Tools, spend 1 hour (can be during a rest) to create one set of nonmagical Artisan's Tools within 5 feet. They vanish if you use this again.",
    },
    asi(4),
    moreInfusions(6),
    {
      id: 'tool-expertise',
      name: 'Tool Expertise',
      level: 6,
      text: 'Your Proficiency Bonus is doubled for any ability check that uses a tool you are proficient with.',
    },
    {
      id: 'flash-of-genius',
      name: 'Flash of Genius',
      level: 7,
      activation: 'reaction',
      uses: { count: 'mod:int', recharge: 'long' },
      text: 'When you or a creature you can see within 30 feet makes an ability check or saving throw, use your reaction to add your INT modifier to it. Uses equal to your INT modifier (min 1) per Long Rest.',
    },
    asi(8),
    moreInfusions(10),
    {
      id: 'magic-item-adept',
      name: 'Magic Item Adept',
      level: 10,
      text: 'You can attune to up to four magic items at once. Crafting a Common or Uncommon magic item takes you a quarter of the time and half the gold.',
    },
    {
      id: 'spell-storing-item',
      name: 'Spell-Storing Item',
      level: 11,
      text: 'After a Long Rest, touch a simple or martial weapon or an item you can use as a focus and store a level 1 or 2 Artificer spell with a casting time of 1 action (prepared or not). Whoever holds it can use an action to produce the spell with your spellcasting modifier (concentrating if needed). It works twice your INT modifier times (min 2) or until you store another spell.',
    },
    asi(12),
    moreInfusions(14),
    {
      id: 'magic-item-savant',
      name: 'Magic Item Savant',
      level: 14,
      text: 'You can attune to up to five magic items at once, and you ignore class, race, spell and level requirements for attuning to or using magic items.',
    },
    asi(16),
    moreInfusions(18),
    { id: 'magic-item-master', name: 'Magic Item Master', level: 18, text: 'You can attune to up to six magic items at once.' },
    asi(19),
    {
      id: 'soul-of-artifice',
      name: 'Soul of Artifice',
      level: 20,
      activation: 'reaction',
      text: 'You gain +1 to all saving throws for each magic item you are attuned to. When you drop to 0 HP but aren’t killed outright, you can use your reaction to end one of your infusions and drop to 1 HP instead.',
    },
  ],
  equipment: {
    items: [
      { name: 'Dagger', weight: 1 },
      { name: 'Light Hammer', weight: 2 },
      { name: 'Light Crossbow', weight: 5 },
      { name: 'Crossbow Bolts', quantity: 20, weight: 0.075, kind: 'consumable' },
      { name: 'Studded Leather Armor', weight: 13 },
      { name: "Thieves' Tools", weight: 1 },
      { name: "Dungeoneer's Pack", weight: 61.5 },
    ],
    gold: 0,
    goldInstead: 125,
  },
};

export const CLASSES_2014_3: ClassDef[] = [sorcerer2014, warlock2014, wizard2014, artificer2014];

// =============================================================================================
// TCE optional class features

const tce = { source: 'tce2014' } as const;

export const OPTIONALS_2014_3: OptionalFeatureDef[] = [
  {
    ...tce,
    classId: 'sorcerer-2014',
    id: 'sorcerer-2014-sorcerous-versatility',
    name: 'Sorcerous Versatility',
    level: 4,
    text: 'Each time you reach a Sorcerer level with an Ability Score Improvement (4, 8, 12, 16, 19), you can swap one Metamagic option you know for another, or one Sorcerer cantrip for another from the Sorcerer list.',
  },
  {
    ...tce,
    classId: 'sorcerer-2014',
    id: 'sorcerer-2014-magical-guidance',
    name: 'Magical Guidance',
    level: 5,
    text: 'When you fail an ability check, you can spend 1 Sorcery Point to reroll the d20 and must use the new roll.',
  },
  {
    ...tce,
    classId: 'warlock-2014',
    id: 'warlock-2014-eldritch-versatility',
    name: 'Eldritch Versatility',
    level: 4,
    text: 'Each time you reach a Warlock level with an Ability Score Improvement (4, 8, 12, 16, 19), you can do one: swap a Warlock cantrip for another, swap your Pact Boon for another, or (level 12+) swap a Mystic Arcanum spell for another Warlock spell of the same level. Replace any invocations you no longer qualify for.',
  },
  {
    ...tce,
    classId: 'wizard-2014',
    id: 'wizard-2014-cantrip-formulas',
    name: 'Cantrip Formulas',
    level: 3,
    text: 'Formulas in your spellbook let you, after each Long Rest, replace one Wizard cantrip you know with another from the Wizard list.',
  },
];
