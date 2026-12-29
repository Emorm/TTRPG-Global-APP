/**
 * Rogue, Sorcerer and Wizard subclasses from Ravenloft, Heroes of Faerûn, Arcana Unleashed and the
 * World of Warcraft homebrew. Text is our own short summary of the rules.
 */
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
// Rogue

export const phantom: SubclassDef = {
  id: 'phantom',
  classId: 'rogue',
  name: 'Phantom',
  source: 'ravenloft',
  summary: 'A rogue who walks the line between life and death, borrowing skills from spirits and keeping their souls as trinkets.',
  features: [
    {
      id: 'wails-from-the-grave',
      name: 'Wails from the Grave',
      level: 3,
      uses: { count: 'mod:dex', recharge: 'long' },
      roll: { dice: '{at:3=1d6,5=2d6,9=3d6,13=4d6,17=5d6}', kind: 'damage', label: 'Necrotic (second creature)' },
      text: 'Right after you deal Sneak Attack damage on your turn, pick a second creature you can see within 30 feet of the first: it takes Necrotic damage equal to half your Sneak Attack dice (rounded up). Uses equal your DEX modifier (min 1) per Long Rest.',
    },
    {
      id: 'whispers-of-the-dead',
      name: 'Whispers of the Dead',
      level: 3,
      text: 'Whenever you finish a Short or Long Rest, gain proficiency in one skill or tool you lack. It lasts until you use this feature to pick a different one.',
    },
    {
      id: 'tokens-of-the-departed',
      name: 'Tokens of the Departed',
      level: 9,
      activation: 'reaction',
      text: "You hold up to two soul trinkets (three at level 13, four at 17); a trinket more than 30 feet away teleports back to you, and a Long Rest refills you to two. When a creature you can see within 30 feet dies, take a Reaction to gain one (replacing one if full). While you have one, you have Advantage on Death Saving Throws and CON saves. Destroy one: after Sneak Attack, to use Wails from the Grave without spending a use; or as a Magic action, to cast Augury with no components (CON as the ability), or ask the trinket's spirit one question if you knew it.",
      grants: { spells: [{ id: 'augury', ability: 'con' }] },
    },
    {
      id: 'voice-of-death',
      name: 'Voice of Death',
      level: 9,
      uses: { count: 1, recharge: 'short' },
      text: 'Cast Speak with Dead without a slot or components, using DEX as the spellcasting ability, once per Short or Long Rest. You can target one of your soul trinkets instead of a corpse.',
      grants: { spells: [{ id: 'speak-with-dead', ability: 'dex' }] },
    },
    {
      id: 'ghost-walk',
      name: 'Ghost Walk',
      level: 13,
      activation: 'bonus',
      uses: { count: 1, recharge: 'long' },
      text: 'As a Bonus Action, turn spectral for 10 minutes (end it at will): Fly Speed 10 feet with hover, attack rolls against you have Disadvantage, and you can move through creatures and objects as Difficult Terrain (1d10 Force damage if you end your turn inside one). Once per Long Rest, or restore it by destroying a soul trinket.',
    },
    {
      id: 'deaths-friend',
      name: "Death's Friend",
      level: 17,
      text: 'Wails from the Grave can deal its Necrotic damage to both the first and the second creature. When you roll Initiative with no soul trinkets, you gain one.',
    },
  ],
};

export const scionOfTheThree: SubclassDef = {
  id: 'scion-of-the-three',
  classId: 'rogue',
  name: 'Scion of the Three',
  source: 'faerun',
  summary: 'A rogue sworn to Bane, Bhaal or Myrkul who leaps upon the wounded and spreads dread.',
  features: [
    {
      id: 'bloodthirst',
      name: 'Bloodthirst',
      level: 3,
      activation: 'reaction',
      uses: { count: 'mod:int', recharge: 'long' },
      text: 'When an enemy you can see within 30 feet takes damage and is Bloodied but not killed, take a Reaction to teleport to an unoccupied space you can see within 5 feet of it, then make one melee attack. Uses equal your INT modifier (min 1) per Long Rest.',
    },
    {
      id: 'dread-allegiance',
      name: 'Dread Allegiance',
      level: 3,
      text: 'Choose a dark god. You gain a Resistance and a cantrip (INT is its spellcasting ability). You can change your choice when you finish a Long Rest.',
      choices: [
        {
          id: 'allegiance',
          kind: 'option',
          count: 1,
          options: [
            { id: 'bane', name: 'Bane', text: 'Psychic Resistance and the Minor Illusion cantrip.', grants: { resistances: ['psychic'], spells: [{ id: 'minor-illusion', ability: 'int' }] } },
            { id: 'bhaal', name: 'Bhaal', text: 'Poison Resistance and the Blade Ward cantrip.', grants: { resistances: ['poison'], spells: [{ id: 'blade-ward', ability: 'int' }] } },
            { id: 'myrkul', name: 'Myrkul', text: 'Necrotic Resistance and the Chill Touch cantrip.', grants: { resistances: ['necrotic'], spells: [{ id: 'chill-touch', ability: 'int' }] } },
          ],
        },
      ],
    },
    {
      id: 'strike-fear',
      name: 'Strike Fear',
      level: 9,
      text: 'New Cunning Strike option. Terrify (1d6): the target makes a WIS save or is Frightened for 1 minute, repeating the save at the end of each of its turns; you have Advantage on attacks against it while it is Frightened this way.',
    },
    {
      id: 'aura-of-malevolence',
      name: 'Aura of Malevolence',
      level: 13,
      text: 'When you teleport with Bloodthirst, pick the space you left or the one you arrived in: each creature of your choice within 10 feet of it takes damage equal to your INT modifier, of your Dread Allegiance Resistance type. This damage ignores Resistance.',
    },
    {
      id: 'dread-incarnate',
      name: 'Dread Incarnate',
      level: 17,
      text: 'When you finish a Short Rest, regain one expended use of Bloodthirst. When you roll Sneak Attack dice, you can treat any 1 or 2 as a 3.',
    },
  ],
};

export const swashbuckler: SubclassDef = {
  id: 'swashbuckler',
  classId: 'rogue',
  name: 'Swashbuckler',
  source: 'wow',
  summary: 'A dashing duelist who darts in and out of melee and wins fights with flair.',
  features: [
    {
      id: 'fancy-footwork',
      name: 'Fancy Footwork',
      level: 3,
      text: "When you make a melee attack roll against a creature on your turn, it can't make Opportunity Attacks against you for the rest of that turn.",
    },
    {
      id: 'rakish-audacity',
      name: 'Rakish Audacity',
      level: 3,
      text: "Add your CHA modifier to Initiative rolls. You can Sneak Attack without Advantage if you are within 5 feet of the target, no other creature is within 5 feet of you, and you don't have Disadvantage on the roll.",
      grants: { mods: [{ target: 'initiative', value: 'mod:cha' }] },
    },
    {
      id: 'panache',
      name: 'Panache',
      level: 9,
      text: "New Cunning Strike options. Goad (1d6): the target makes a WIS save or, until the end of its next turn, has Disadvantage on attacks against anyone but you and can't make Opportunity Attacks against anyone but you. Awe (3d6): each creature you choose within 30 feet makes a WIS save or is Charmed until the end of your next turn.",
    },
    {
      id: 'dashing-strikes',
      name: 'Dashing Strikes',
      level: 13,
      text: 'New Cunning Strike options. Invigorate (2d6): a creature you can see within 30 feet adds 1d6 to its attack rolls and saving throws until the end of its next turn. Parrying Stance (2d6): roll 1d6 and add it to your AC until the start of your next turn.',
    },
    {
      id: 'master-duelist',
      name: 'Master Duelist',
      level: 17,
      text: 'Right after you use Sneak Attack, you can make another attack against the same target if you are within 5 feet of it and no other creature is within 5 feet of you.',
    },
  ],
};

// ---------------------------------------------------------------------------------------------
// Sorcerer

export const shadowSorcery: SubclassDef = {
  id: 'shadow-sorcery',
  classId: 'sorcerer',
  name: 'Shadow Sorcery',
  source: 'ravenloft',
  summary: 'A sorcerer touched by the Shadowfell who sees in darkness, cheats death and summons beasts of ill omen.',
  features: [
    ...subclassSpells('shadow-sorcery', 'Shadow Spells', [
      [3, [['bane', 'Bane'], ['darkness', 'Darkness'], ['inflict-wounds', 'Inflict Wounds'], ['pass-without-trace', 'Pass without Trace']]],
      [5, [['hunger-of-hadar', 'Hunger of Hadar'], ['nondetection', 'Nondetection']]],
      [7, [['greater-invisibility', 'Greater Invisibility'], ['phantasmal-killer', 'Phantasmal Killer']]],
      [9, [['contagion', 'Contagion'], ['creation', 'Creation']]],
    ]),
    {
      id: 'eyes-of-the-dark',
      name: 'Eyes of the Dark',
      level: 3,
      text: 'You have Darkvision 120 feet and Blindsight 10 feet. You can see normally through Darkness created by your own spells.',
      grants: { darkvision: 120, senses: ['Blindsight 10 ft'] },
    },
    {
      id: 'strength-of-the-grave',
      name: 'Strength of the Grave',
      level: 3,
      uses: { count: 1, recharge: 'long' },
      text: 'When you would drop to 0 HP without dying outright, make a CHA save (DC 5 + the damage taken). On a success your HP become your CHA modifier + Sorcerer level. After a success, not again until a Long Rest.',
    },
    {
      id: 'beasts-of-ill-omen',
      name: 'Beasts of Ill Omen',
      level: 6,
      activation: 'bonus',
      text: 'Spend 3 Sorcery Points to cast Summon Beast as a Bonus Action without a slot, preparing it or Material components. The shadowy beast gives enemies within 5 feet of it Disadvantage on saves against your spells. You can skip Concentration; it then lasts 1 minute and ends if you cast the spell again.',
      grants: { spells: [{ id: 'summon-beast' }] },
    },
    {
      id: 'shadow-walk',
      name: 'Shadow Walk',
      level: 14,
      activation: 'bonus',
      text: 'While in Dim Light or Darkness, teleport as a Bonus Action up to 120 feet to an unoccupied space you can see that is also in Dim Light or Darkness.',
    },
    {
      id: 'umbral-form',
      name: 'Umbral Form',
      level: 18,
      uses: { count: 1, recharge: 'long' },
      text: 'When you use Innate Sorcery, you can also take a shadowy form while it lasts: Resistance to all damage but Force and Radiant, and you move through creatures and objects as Difficult Terrain (1d10 Force damage if you end your turn inside one). Once per Long Rest, or restore it with 6 Sorcery Points.',
    },
  ],
};

export const spellfire: SubclassDef = {
  id: 'spellfire',
  classId: 'sorcerer',
  name: 'Spellfire Sorcery',
  source: 'faerun',
  summary: 'A sorcerer who channels raw spellfire to heal friends, burn foes and drink in enemy magic.',
  features: [
    {
      id: 'spellfire-burst',
      name: 'Spellfire Burst',
      level: 3,
      roll: { dice: '{at:3=1d4,14=1d8}', kind: 'damage', label: 'Fire or Radiant (Radiant Fire)' },
      text: 'Once per turn, when you spend at least 1 Sorcery Point as part of a Magic action or Bonus Action, add one effect: Bolstering Flames (you or a creature you can see within 30 feet gains 1d4 + CHA modifier Temporary HP) or Radiant Fire (a creature you can see within 30 feet takes 1d4 Fire or Radiant damage).',
    },
    ...subclassSpells('spellfire', 'Spellfire Spells', [
      [3, [['cure-wounds', 'Cure Wounds'], ['guiding-bolt', 'Guiding Bolt'], ['lesser-restoration', 'Lesser Restoration'], ['scorching-ray', 'Scorching Ray']]],
      [5, [['aura-of-vitality', 'Aura of Vitality'], ['dispel-magic', 'Dispel Magic']]],
      [7, [['fire-shield', 'Fire Shield'], ['wall-of-fire', 'Wall of Fire']]],
      [9, [['flame-strike', 'Flame Strike'], ['greater-restoration', 'Greater Restoration']]],
    ]),
    {
      id: 'absorb-spells',
      name: 'Absorb Spells',
      level: 6,
      roll: { dice: '1d4', kind: 'other', label: 'Sorcery Points regained' },
      text: 'You always have Counterspell prepared. Whenever a target fails its save against your Counterspell, you regain 1d4 Sorcery Points.',
      grants: { spells: [{ id: 'counterspell' }] },
    },
    {
      id: 'honed-spellfire',
      name: 'Honed Spellfire',
      level: 14,
      text: 'Bolstering Flames adds your Sorcerer level to the Temporary HP, and Radiant Fire deals 1d8 instead of 1d4.',
    },
    {
      id: 'crown-of-spellfire',
      name: 'Crown of Spellfire',
      level: 18,
      uses: { count: 1, recharge: 'long' },
      text: "When you use Innate Sorcery, you can fill yourself with spellfire while it lasts: Fly Speed 60 feet with hover; once per turn when hit by an attack roll, spend up to CHA modifier (min 1) Hit Point Dice and reduce the damage by their roll; and on a save for half damage you take none on a success and half on a failure (not while Incapacitated). Once per Long Rest, or restore it with 5 Sorcery Points.",
    },
  ],
};

// ---------------------------------------------------------------------------------------------
// Wizard

export const bladesinger: SubclassDef = {
  id: 'bladesinger',
  classId: 'wizard',
  name: 'Bladesinger',
  source: 'faerun',
  summary: 'A wizard who weaves blade and spell together in an elegant, unarmored battle dance.',
  features: [
    {
      id: 'bladesong',
      name: 'Bladesong',
      level: 3,
      activation: 'bonus',
      uses: { count: 'mod:int', recharge: 'long' },
      text: 'While wearing no armor and no Shield, start a Bladesong as a Bonus Action for 1 minute: AC + INT modifier (min +1), Speed +10 feet, Advantage on DEX (Acrobatics) checks, INT for attack and damage rolls with proficient weapons, and INT modifier added to Concentration saves. It ends if you are Incapacitated, don armor or a Shield, or attack two-handed. Uses equal INT modifier (min 1) per Long Rest; Arcane Recovery restores one.',
    },
    {
      id: 'training-in-war-and-song',
      name: 'Training in War and Song',
      level: 3,
      text: "You gain proficiency with Melee Martial weapons that lack the Heavy and Two-Handed properties, and can use a proficient Melee weapon as a Spellcasting Focus for Wizard spells. You gain one skill: Acrobatics, Athletics, Performance or Persuasion.",
      grants: { otherWeapons: ['Battleaxe', 'Flail', 'Longsword', 'Morningstar', 'Rapier', 'Scimitar', 'Shortsword', 'Trident', 'War Pick', 'Warhammer', 'Whip'] },
      choices: [{ id: 'skill', kind: 'skill', count: 1, from: ['acrobatics', 'athletics', 'performance', 'persuasion'] }],
    },
    {
      id: 'extra-attack',
      name: 'Extra Attack',
      level: 6,
      text: 'You can attack twice, instead of once, whenever you take the Attack action on your turn. You can replace one of those attacks with casting a Wizard cantrip that takes an action.',
    },
    {
      id: 'song-of-defense',
      name: 'Song of Defense',
      level: 10,
      activation: 'reaction',
      text: 'When you take damage while your Bladesong is active, take a Reaction and spend a spell slot to reduce the damage by five times the slot level.',
    },
    {
      id: 'song-of-victory',
      name: 'Song of Victory',
      level: 14,
      activation: 'bonus',
      text: 'After you cast a spell that takes an action, you can make one weapon attack as a Bonus Action.',
    },
  ],
};

export const conjurer: SubclassDef = {
  id: 'conjurer',
  classId: 'wizard',
  name: 'Conjurer',
  source: 'arcanaUnleashed',
  summary: 'A wizard who blinks across the battlefield and calls up sturdier, more numerous summons.',
  features: [
    {
      id: 'benign-transposition',
      name: 'Benign Transposition',
      level: 3,
      activation: 'bonus',
      uses: { count: 'mod:int', recharge: 'long' },
      text: 'As a Bonus Action, teleport up to 30 feet to an unoccupied space you can see, or swap places with a willing Medium or smaller creature in range. Uses equal your INT modifier (min 1) per Long Rest.',
    },
    {
      id: 'conjuration-savant',
      name: 'Conjuration Savant',
      level: 3,
      text: 'Add two Wizard Conjuration spells of level 2 or lower to your spellbook for free. Whenever you gain access to a new level of spell slots, add one Wizard Conjuration spell of a level you can cast for free.',
    },
    {
      id: 'distant-transposition',
      name: 'Distant Transposition',
      level: 6,
      text: 'Benign Transposition reaches 60 feet. You can spend a level 3+ spell slot (no action) to restore one of its uses.',
    },
    {
      id: 'durable-summons',
      name: 'Durable Summons',
      level: 6,
      text: 'A creature you summon or create with a Conjuration spell cast with a slot appears with Temporary HP equal to twice your Wizard level. While it has them, it resists all damage except Force, Necrotic, Psychic and Radiant.',
    },
    {
      id: 'focused-conjuration',
      name: 'Focused Conjuration',
      level: 10,
      text: "Taking damage can't break your Concentration on Conjuration spells.",
    },
    {
      id: 'splintered-summons',
      name: 'Splintered Summons',
      level: 14,
      uses: { count: 1, recharge: 'long' },
      text: 'When you cast a slotted Conjuration spell that summons a spirit with a stat block in the spell (like Summon Aberration), summon two of it instead, each in its own space in range with halved current and maximum HP; both vanish if Concentration ends. Once per Long Rest, or restore it with a level 5+ slot.',
    },
  ],
};

export const enchanter: SubclassDef = {
  id: 'enchanter',
  classId: 'wizard',
  name: 'Enchanter',
  source: 'arcanaUnleashed',
  summary: 'A wizard whose silver tongue and spells bend minds, freeze foes in place and rewrite memories.',
  features: [
    {
      id: 'enchanting-conversationalist',
      name: 'Enchanting Conversationalist',
      level: 3,
      text: 'Gain proficiency in Deception, Intimidation or Persuasion. Checks with that skill add your INT modifier (min +1).',
      choices: [{ id: 'skill', kind: 'skill', count: 1, from: ['deception', 'intimidation', 'persuasion'] }],
    },
    {
      id: 'enchantment-savant',
      name: 'Enchantment Savant',
      level: 3,
      text: 'Add two Wizard Enchantment spells of level 2 or lower to your spellbook for free. Whenever you gain access to a new level of spell slots, add one Wizard Enchantment spell of a level you can cast for free.',
    },
    {
      id: 'hypnotic-presence',
      name: 'Hypnotic Presence',
      level: 3,
      activation: 'action',
      uses: { count: 'mod:int', recharge: 'long' },
      text: 'As a Magic action, a creature you can see within 10 feet that can see or hear you makes a WIS save or is Charmed for 1 minute, during which it is Incapacitated with Speed 0. It ends early if the target moves over 10 feet away, can neither see nor hear you, or takes damage. Uses equal your INT modifier (min 1) per Long Rest.',
    },
    {
      id: 'split-enchantment',
      name: 'Split Enchantment',
      level: 6,
      uses: { count: 'mod:int', recharge: 'long' },
      text: 'When you cast a slotted Enchantment spell that targets an extra creature when upcast, you can raise its effective level by 1. Uses equal your INT modifier per Long Rest.',
    },
    {
      id: 'instinctive-charm',
      name: 'Instinctive Charm',
      level: 10,
      activation: 'reaction',
      uses: { count: 1, recharge: 'long' },
      text: 'When a creature you can see within 30 feet hits you with an attack roll, take a Reaction: it makes a WIS save or the attack misses you and instead hits another creature in range of your choice (using the same roll). Once per Long Rest, or restore it by casting a slotted Enchantment spell.',
    },
    {
      id: 'alter-memories',
      name: 'Alter Memories',
      level: 14,
      text: "When you charm creatures with a slotted Enchantment spell, one target can be unaware it is Charmed. Once before the spell ends, take a Magic action to force it to make an INT save; on a failure it forgets up to 1 + INT modifier hours (min 1, no more than the spell's duration).",
    },
  ],
};

export const necromancer: SubclassDef = {
  id: 'necromancer',
  classId: 'wizard',
  name: 'Necromancer',
  source: 'arcanaUnleashed',
  summary: 'A wizard who commands the undead, heals them with dark magic and shrugs off the touch of death.',
  features: [
    {
      id: 'necromancy-savant',
      name: 'Necromancy Savant',
      level: 3,
      text: 'Add two Wizard Necromancy spells of level 2 or lower to your spellbook for free. Whenever you gain access to a new level of spell slots, add one Wizard Necromancy spell of a level you can cast for free.',
    },
    {
      id: 'necromancy-spellbook',
      name: 'Necromancy Spellbook',
      level: 3,
      text: 'You have Necrotic Resistance and Find Familiar is in your spellbook; your familiar can be a Skeleton or Zombie, or any normal form made Undead. When you take the Attack action, you can give up one attack so your familiar attacks with its Reaction. When you cast a slotted Necromancy spell, one Undead you can see within 60 feet regains HP equal to the slot level + your Wizard level.',
      grants: { resistances: ['necrotic'], spells: [{ id: 'find-familiar' }] },
    },
    {
      id: 'grave-power',
      name: 'Grave Power',
      level: 6,
      text: 'While holding your spellbook: Arcane Recovery also removes 1 Exhaustion level, and damage from your Wizard spells and features ignores Necrotic Resistance.',
    },
    {
      id: 'undead-thralls',
      name: 'Undead Thralls',
      level: 6,
      uses: { count: 1, recharge: 'long' },
      text: 'Animate Dead is always prepared; once per Long Rest you can cast it without a slot, and you can raise its effective level by 1. While holding your spellbook, Undead you create or summon with Necromancy spells gain INT modifier + half your Wizard level extra HP, and Undead you control within 60 feet deal extra Necrotic damage equal to your INT modifier (min 1) on a hit.',
      grants: { spells: [{ id: 'animate-dead' }] },
    },
    {
      id: 'harvest-undead',
      name: 'Harvest Undead',
      level: 10,
      activation: 'reaction',
      text: "Right after you become Bloodied (but not reduced to 0 HP), take a Reaction to drop an Undead you control and can see to 0 HP and regain HP equal to your Wizard level.",
    },
    {
      id: 'deaths-master',
      name: "Death's Master",
      level: 14,
      activation: 'bonus',
      uses: { count: 1, recharge: 'long' },
      text: "While holding your spellbook: as a Bonus Action once per Long Rest, any Undead you made with Necromancy within 60 feet gain Temporary HP equal to your Wizard level. When an Undead you can see drops to 0 HP, it explodes: creatures in a 10-foot Emanation make a DEX save, taking d6s equal to half its unspent Hit Dice (min 1d6) Necrotic damage and no Reactions until their next turn, or half damage on a success. An Undead you don't control needs your Reaction and a level 5+ slot.",
    },
  ],
};

export const transmuter: SubclassDef = {
  id: 'transmuter',
  classId: 'wizard',
  name: 'Transmuter',
  source: 'arcanaUnleashed',
  summary: 'A wizard who reshapes matter and flesh, carrying a stone that empowers its bearer.',
  features: [
    {
      id: 'transmutation-savant',
      name: 'Transmutation Savant',
      level: 3,
      text: 'Add two Wizard Transmutation spells of level 2 or lower to your spellbook for free. Whenever you gain access to a new level of spell slots, add one Wizard Transmutation spell of a level you can cast for free.',
    },
    {
      id: 'transmuters-stone',
      name: "Transmuter's Stone",
      level: 3,
      text: 'After a Long Rest, make a Tiny magic stone (replacing any old one) that is a Spellcasting Focus for your Wizard spells. Its bearer gains CON save proficiency and one benefit you choose: Darkvision 60 feet (or +60 feet), Resistance to Acid, Cold, Fire, Lightning, Poison or Thunder, or Speed +10 feet. Casting a slotted Transmutation spell lets you change the benefit.',
    },
    {
      id: 'wondrous-alteration',
      name: 'Wondrous Alteration',
      level: 3,
      uses: { count: 1, recharge: 'long' },
      text: 'Alter Self is always prepared, and once per Long Rest you can cast it without a slot. While it lasts: Aquatic Adaptation lets you Dash as a Bonus Action underwater; Change Appearance gives Advantage on CHA (Deception) checks; Natural Weapons deal 2d6 and give Advantage on Concentration saves.',
      grants: { spells: [{ id: 'alter-self' }] },
    },
    {
      id: 'empowered-transmutation',
      name: 'Empowered Transmutation',
      level: 6,
      uses: { count: 'mod:int', recharge: 'long' },
      text: 'When you cast a slotted Transmutation spell that makes no attack roll and forces no save (like Fly), raise its effective level by 1. Uses equal your INT modifier (min 1) per Long Rest.',
    },
    {
      id: 'potent-stone',
      name: 'Potent Stone',
      level: 10,
      text: 'Your stone holds up to two different benefits (two Resistances must differ), and a slotted Transmutation spell can change either or both. New benefits: Mighty Build (Advantage on STR saves, one size larger for carrying) and Tremorsense 30 feet.',
    },
    {
      id: 'shape-shifter',
      name: 'Shape-Shifter',
      level: 10,
      uses: { count: 1, recharge: 'long' },
      text: 'Polymorph is always prepared, and once per Long Rest you can cast it without a slot. Once per Long Rest when you target yourself, you keep your memories, speech, INT, WIS and CHA, proficiencies, class features and feats, and can cast Transmutation spells with no costly or consumed Material component.',
      grants: { spells: [{ id: 'polymorph' }] },
    },
    {
      id: 'master-transmuter',
      name: 'Master Transmuter',
      level: 14,
      activation: 'action',
      text: 'As a Magic action, consume your stone for one effect (spend a level 7+ slot in the same action to keep it): Major Transformation (over 10 minutes turn a nonmagical object up to a 10-foot Cube into another of similar size and mass and equal or lesser value); Panacea (a creature you touch regains half its max HP and is freed of magical contagions, curses, Poisoned and Petrified); Restore Life (cast Raise Dead without a slot or components); Restore Youth (a willing creature loses all Exhaustion and looks 3d10 years younger).',
    },
  ],
};

export const SUBCLASSES_B: SubclassDef[] = [
  phantom,
  scionOfTheThree,
  swashbuckler,
  shadowSorcery,
  spellfire,
  bladesinger,
  conjurer,
  enchanter,
  necromancer,
  transmuter,
];
