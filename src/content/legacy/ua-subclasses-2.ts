/**
 * 2014-era Unearthed Arcana (2015–2022 playtests, before One D&D) subclasses for Paladin, Ranger, Rogue,
 * Sorcerer, Warlock, Wizard and Artificer, adapted to the 2024 classes. Playtest material: every id ends
 * in "-ua2014", every name in "(UA 2014)", every summary opens with "Playtest:". Feature levels follow the
 * UA documents; the engine moves anything below the class's subclass level up to it. Revisions the wiki
 * keeps as separate pages are separate entries. The Strixhaven "Mage of …" subclasses work for several
 * classes, so each class gets its own copy (`mage-of-<college>-<class>-ua2014`). Text is our own short
 * summary of the rules.
 */
import type { FeatureDef, OptionDef, SubclassDef } from '../types';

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
    const ids = spells.map(([id]) => id).filter((id) => id !== '');
    return {
      id: `${sub}-spells-${level}`,
      name: title,
      level,
      ...(i === 0 ? { text: `${intro} ${list}` } : { hidden: true, text: `${joinNames(names)} ${names.length > 1 ? 'are' : 'is'} always prepared.` }),
      ...(ids.length ? { grants: { spells: ids.map((id) => ({ id })) } } : {}),
    };
  });
}

/** Warlock patron expanded spell list: added to the Warlock list, not prepared automatically. */
function expandedList(sub: string, rows: SpellRow[], note = ''): FeatureDef {
  const list = rows.map(([level, spells]) => `${level}: ${spells.map((s) => s[1]).join(', ')}.`).join(' ');
  return {
    id: `${sub}-expanded-spells`,
    name: 'Expanded Spell List',
    level: 1,
    text: `These spells join the Warlock spell list for you (by spell level); you still have to learn them. ${list}${note ? ` ${note}` : ''}`,
    grants: { listSpells: rows.flatMap(([, spells]) => spells.map(([id]) => id)).filter((id) => id !== '') },
  };
}

const OATH_SPELLS_INTRO = "You always have these spells prepared from the Paladin level shown; they don't count against your prepared spells.";
const RANGER_SPELLS_INTRO = "You learn these spells at the Ranger level shown; they count as Ranger spells but not against your spells known.";
const SORCERER_SPELLS_INTRO = "You learn these spells at the Sorcerer level shown; they count as Sorcerer spells but not against your spells known.";
const ARTIFICER_SPELLS_INTRO = "From Artificer level 3 you always have these spells prepared at the level shown; they count as Artificer spells but not against your prepared spells.";


// ---------------------------------------------------------------------------------------------
// Paladin

const aPalTurnRules =
  "A turned creature spends its turns moving as far from you as it can, can't willingly come within 30 feet of you, and can only Dash or try to escape what holds it (Dodge if it has nowhere to go).";

const aPalHeroism: SubclassDef = {
  id: 'heroism-ua2014',
  classId: 'paladin',
  name: 'Oath of Heroism (UA 2014)',
  source: 'ua2014',
  summary: 'Playtest: a destined champion who lands legendary blows and rallies allies (UA: Bard and Paladin, 2019).',
  features: [
    ...subclassSpells('heroism', 'Oath Spells', OATH_SPELLS_INTRO, [
      [3, [['expeditious-retreat', 'Expeditious Retreat'], ['guiding-bolt', 'Guiding Bolt']]],
      [5, [['enhance-ability', 'Enhance Ability'], ['enthrall', 'Enthrall']]],
      [9, [['haste', 'Haste'], ['protection-from-energy', 'Protection from Energy']]],
      [13, [['compulsion', 'Compulsion'], ['freedom-of-movement', 'Freedom of Movement']]],
      [17, [['commune', 'Commune'], ['conjure-volley', 'Conjure Volley']]],
    ]),
    {
      id: 'legendary-strike',
      cost: { feature: 'channel-divinity' },
      name: 'Legendary Strike',
      level: 3,
      activation: 'bonus',
      text: 'Channel Divinity: as a Bonus Action, your weapon attacks score a critical hit on a 19 or 20 for 1 minute.',
    },
    {
      id: 'peerless-athlete',
      cost: { feature: 'channel-divinity' },
      name: 'Peerless Athlete',
      level: 3,
      activation: 'bonus',
      text: 'Channel Divinity: as a Bonus Action, gain Advantage on Athletics and Acrobatics checks for 10 minutes.',
    },
    {
      id: 'mighty-deed',
      name: 'Mighty Deed',
      level: 7,
      text: 'When you score a critical hit or drop a creature to 0 HP, pick up to your CHA modifier (min 1) creatures you can see within 30 feet. Either all gain 1d6 + CHA modifier (min 1) Temporary HP, or all make a WIS save against your spell DC or are Frightened of you until the start of your next turn. Once per turn (until the start of your next turn).',
    },
    {
      id: 'glorious-defense',
      name: 'Glorious Defense',
      level: 15,
      activation: 'reaction',
      text: 'Reaction: when a creature you can see hits you with an attack roll, add your CHA modifier (min +1) to your AC against it. If that makes it miss, you can make one weapon attack against the attacker as part of the Reaction.',
    },
    {
      id: 'living-myth',
      name: 'Living Myth',
      level: 20,
      activation: 'bonus',
      uses: { count: 1, recharge: 'long' },
      text: 'Bonus Action: for 10 minutes you have Advantage on CHA checks, once per turn you can turn a missed weapon attack into a hit, and when you fail a save you can use your Reaction to succeed instead. Once per Long Rest.',
    },
  ],
};

const aPalRedemption: SubclassDef = {
  id: 'redemption-ua2014',
  classId: 'paladin',
  name: 'Oath of Redemption (UA 2014)',
  source: 'ua2014',
  summary: 'Playtest: a peacemaker who fights unarmored and spares the defeated (UA: A Trio of Subclasses, 2017).',
  features: [
    ...subclassSpells('redemption', 'Oath Spells', OATH_SPELLS_INTRO, [
      [3, [['shield', 'Shield'], ['sleep', 'Sleep']]],
      [5, [['hold-person', 'Hold Person'], ['ray-of-enfeeblement', 'Ray of Enfeeblement']]],
      [9, [['counterspell', 'Counterspell'], ['hypnotic-pattern', 'Hypnotic Pattern']]],
      [13, [['resilient-sphere', "Otiluke's Resilient Sphere"], ['stoneskin', 'Stoneskin']]],
      [17, [['hold-monster', 'Hold Monster'], ['wall-of-force', 'Wall of Force']]],
    ]),
    {
      id: 'armor-of-peace',
      name: 'Armor of Peace',
      level: 3,
      text: 'While you wear no armor and hold no shield, your base AC is 16 + your DEX modifier.',
      grants: { unarmoredAc: { abilities: [], base: 16, noShield: true } },
    },
    {
      id: 'warrior-of-reconciliation',
      name: 'Warrior of Reconciliation',
      level: 3,
      text: "When you drop a creature to 0 HP with a bludgeoning simple weapon and choose to spare it, it is instead Charmed by you for 1 minute: docile, it won't move or act unless you command it, and you can't make it attack, force saves or cause harm. It ends early if you are Incapacitated or you or your allies attack, damage or force a save on it; it then falls Unconscious if still at 0 HP.",
    },
    {
      id: 'emissary-of-peace',
      cost: { feature: 'channel-divinity' },
      name: 'Emissary of Peace',
      level: 3,
      activation: 'bonus',
      text: 'Channel Divinity: as a Bonus Action, gain +5 on your next Persuasion check within 1 minute.',
    },
    {
      id: 'rebuke-the-violent',
      cost: { feature: 'channel-divinity' },
      name: 'Rebuke the Violent',
      level: 3,
      activation: 'reaction',
      text: 'Channel Divinity: as a Reaction when an enemy within 10 feet deals melee damage to a creature other than you, the attacker makes a WIS save, taking Radiant damage equal to the damage it dealt on a failure, or half on a success.',
    },
    {
      id: 'aura-of-the-guardian',
      name: 'Aura of the Guardian',
      level: 7,
      activation: 'reaction',
      text: 'Reaction: when an ally within 10 feet takes damage, you take that damage instead (no other effects transfer).',
    },
    {
      id: 'protective-spirit',
      roll: { dice: '1d6+{at:3=1,4=2,6=3,8=4,10=5,12=6,14=7,16=8,18=9,20=10}', kind: 'heal' },
      name: 'Protective Spirit',
      level: 15,
      text: "If you end your turn in combat below half your HP and aren't Incapacitated, you regain 1d6 + half your Paladin level HP.",
    },
    {
      id: 'emissary-of-redemption',
      name: 'Emissary of Redemption',
      level: 20,
      text: "You resist all damage dealt by other creatures, and a creature that damages you takes half that amount. Neither benefit applies against a creature you've attacked, damaged or forced to save, until you finish a Long Rest.",
    },
  ],
};

const aPalTreachery: SubclassDef = {
  id: 'treachery-ua2014',
  classId: 'paladin',
  name: 'Oath of Treachery (UA 2014)',
  source: 'ua2014',
  summary: 'Playtest: a blackguard loyal only to themselves, using illusions, poison and betrayal (UA: Paladin, 2016).',
  features: [
    ...subclassSpells('treachery', 'Oath Spells', OATH_SPELLS_INTRO, [
      [3, [['charm-person', 'Charm Person'], ['expeditious-retreat', 'Expeditious Retreat']]],
      [5, [['invisibility', 'Invisibility'], ['mirror-image', 'Mirror Image']]],
      [9, [['gaseous-form', 'Gaseous Form'], ['haste', 'Haste']]],
      [13, [['confusion', 'Confusion'], ['greater-invisibility', 'Greater Invisibility']]],
      [17, [['dominate-person', 'Dominate Person'], ['passwall', 'Passwall']]],
    ]),
    {
      id: 'conjure-duplicate',
      cost: { feature: 'channel-divinity' },
      name: 'Conjure Duplicate',
      level: 3,
      activation: 'action',
      text: 'Channel Divinity: as an action, create a silent, intangible illusion of yourself in a space you can see within 30 feet, lasting 1 minute (Concentration). Bonus Action: move it up to 30 feet (it must stay within 120 feet). You can cast spells as if from its space, using your own senses, and you have Advantage on attacks against a creature when both you and the illusion are within 5 feet of it and it can see the illusion.',
    },
    {
      id: 'poison-strike',
      cost: { feature: 'channel-divinity' }, roll: { dice: '2d10+{level}', kind: 'damage', label: 'Poison' },
      name: 'Poison Strike',
      level: 3,
      activation: 'bonus',
      text: 'Channel Divinity: as a Bonus Action, poison a weapon or piece of ammunition for 1 minute. The next hit with it deals extra Poison damage of 2d10 + your Paladin level, or 20 + your Paladin level if you had Advantage on the attack.',
    },
    {
      id: 'aura-of-treachery',
      name: 'Aura of Treachery',
      level: 7,
      activation: 'reaction',
      uses: { count: 3, recharge: 'short' },
      text: "You have Advantage on melee attacks against a creature that has an ally within 5 feet of it. Treacherous Strike (3 uses per Short Rest): as a Reaction when a creature within 5 feet misses you with a melee attack, it rerolls the attack against another creature of your choice within 5 feet of it (fails, using up the use, if it can't be Charmed).",
    },
    {
      id: 'blackguards-escape',
      name: "Blackguard's Escape",
      level: 15,
      activation: 'reaction',
      uses: { count: 1, recharge: 'short' },
      text: 'Reaction right after you are hit by an attack: turn Invisible and teleport up to 60 feet to a spot you can see. You stay Invisible until the end of your next turn or until you attack, deal damage or force a save. Once per Short Rest.',
    },
    {
      id: 'icon-of-deceit',
      name: 'Icon of Deceit',
      level: 20,
      activation: 'action',
      uses: { count: 1, recharge: 'long' },
      text: "Action: for 1 minute you are Invisible; a creature that damages you on its turn makes a WIS save against your spell DC or you control its next action (auto-success if it can't be Charmed; you must not be Incapacitated); and attacks you make with Advantage add your Paladin level to damage. Once per Long Rest.",
    },
  ],
};

const aPalWatchers: SubclassDef = {
  id: 'watchers-ua2014',
  classId: 'paladin',
  name: 'Oath of the Watchers (UA 2014)',
  source: 'ua2014',
  summary: 'Playtest: a vigilant guard against extraplanar threats (UA: Subclasses, Part 1, 2019).',
  features: [
    ...subclassSpells('watchers', 'Oath Spells', OATH_SPELLS_INTRO, [
      [3, [['alarm', 'Alarm'], ['chromatic-orb', 'Chromatic Orb']]],
      [5, [['augury', 'Augury'], ['moonbeam', 'Moonbeam']]],
      [9, [['counterspell', 'Counterspell'], ['nondetection', 'Nondetection']]],
      [13, [['aura-of-purity', 'Aura of Purity'], ['banishment', 'Banishment']]],
      [17, [['hallow', 'Hallow'], ['hold-monster', 'Hold Monster']]],
    ]),
    {
      id: 'abjure-the-extraplanar',
      cost: { feature: 'channel-divinity' },
      name: 'Abjure the Extraplanar',
      level: 3,
      activation: 'action',
      text: `Channel Divinity: as an action, each elemental, fey, fiend or aberration within 30 feet that can hear you makes a WIS save or is turned for 1 minute or until it takes damage. ${aPalTurnRules}`,
    },
    {
      id: 'watchers-will',
      cost: { feature: 'channel-divinity' },
      name: "Watcher's Will",
      level: 3,
      activation: 'action',
      text: 'Channel Divinity: as an action, up to your CHA modifier (min 1) creatures you can see within 30 feet gain Advantage on INT, WIS and CHA saves for 1 minute.',
    },
    {
      id: 'aura-of-the-sentinel',
      name: 'Aura of the Sentinel',
      level: 7,
      grants: { mods: [{ target: 'initiative', value: 'mod:cha', min: 1, when: 'notIncapacitated' }] },
      text: "While you aren't Incapacitated, you and creatures of your choice within 10 feet add your CHA modifier (min +1) to Initiative. The range becomes 30 feet at level 18.",
    },
    {
      id: 'vigilant-rebuke',
      roll: { dice: '2d8+{mod:cha}', kind: 'damage', label: 'Force' },
      name: 'Vigilant Rebuke',
      level: 15,
      activation: 'reaction',
      text: 'Reaction: when you or a creature you can see within 30 feet succeeds on a save against a spell, the caster takes 2d8 + your CHA modifier Force damage.',
    },
    {
      id: 'mortal-bulwark',
      name: 'Mortal Bulwark',
      level: 20,
      activation: 'bonus',
      uses: { count: 1, recharge: 'long' },
      text: "Bonus Action: for 1 minute you have Truesight 120 feet and Advantage on attacks against elementals, fey, fiends and aberrations; when you damage a creature with an attack it makes a CHA save against your spell save DC or is banished to its home plane (if not there already); on a success it can't be banished this way for 24 hours. Once per Long Rest.",
    },
  ],
};

// ---------------------------------------------------------------------------------------------
// Ranger

const aRanDeepStalker: SubclassDef = {
  id: 'deep-stalker-ua2014',
  classId: 'ranger',
  name: 'Deep Stalker (UA 2014)',
  source: 'ua2014',
  summary: 'Playtest: an Underdark ambusher who strikes first and vanishes into darkness (UA: Light, Dark, Underdark!, 2015).',
  features: [
    {
      id: 'underdark-scout',
      name: 'Underdark Scout',
      level: 3,
      text: 'On your first turn of combat your Speed rises by 10 feet, and if you take the Attack action you make one extra attack. On later turns, you can try to Hide as a Bonus Action at the end of your turn if you meet the usual requirements.',
    },
    {
      id: 'deep-stalker-darkvision',
      name: 'Deep Stalker Magic',
      level: 3,
      text: 'You gain Darkvision 90 feet.',
      grants: { darkvision: 90 },
    },
    ...subclassSpells('deep-stalker', 'Deep Stalker Spells', RANGER_SPELLS_INTRO, [
      [3, [['disguise-self', 'Disguise Self']]],
      [5, [['rope-trick', 'Rope Trick']]],
      [9, [['glyph-of-warding', 'Glyph of Warding']]],
      [13, [['greater-invisibility', 'Greater Invisibility']]],
      [17, [['seeming', 'Seeming']]],
    ]),
    {
      id: 'iron-mind',
      name: 'Iron Mind',
      level: 7,
      text: 'You gain proficiency in WIS saves.',
      grants: { saves: ['wis'] },
    },
    {
      id: 'stalkers-flurry',
      name: "Stalker's Flurry",
      level: 11,
      text: 'Once on your turn, when you miss with an attack, you can immediately make another attack.',
    },
    {
      id: 'stalkers-dodge',
      name: "Stalker's Dodge",
      level: 15,
      activation: 'reaction',
      text: "Reaction: when a creature attacks you without Advantage, impose Disadvantage on the roll (before you know the result).",
    },
  ],
};

const aRanDrakewarden: SubclassDef = {
  id: 'drakewarden-ua2014',
  classId: 'ranger',
  name: 'Drakewarden (UA 2014)',
  source: 'ua2014',
  summary: 'Playtest: a ranger bonded to a drake that grows into a mighty dragon ally (UA: Draconic Options, 2021).',
  features: [
    {
      id: 'draconic-gift',
      name: 'Draconic Gift',
      level: 3,
      text: 'You learn Draconic and the Thaumaturgy cantrip, which counts as a Ranger spell for you.',
      grants: { languages: ['Draconic'], spells: [{ id: 'thaumaturgy', ability: 'wis' }] },
    },
    {
      id: 'drake-companion',
      name: 'Drake Companion',
      level: 3,
      activation: 'action',
      uses: { count: 1, recharge: 'long' },
      text: "Action: summon your drake within 30 feet, choosing acid, cold, fire, lightning or poison as its essence. Small dragon: AC 14 + PB, HP 5 + 5 × Ranger level (d10 Hit Dice), Speed 40 ft; STR 16, DEX 12, CON 15, INT 8, WIS 14, CHA 8; saves DEX/WIS +PB; immune to its essence type; Darkvision 60 ft; speaks Draconic. Bite: +3 + PB, 1d6 Piercing + PB essence damage. Reaction (Infused Strikes): when a creature it can see within 30 feet hits with a weapon, add 1d6 essence damage. It acts after you and only Dodges unless you use a Bonus Action to command it (any action if you're Incapacitated). It lasts PB hours, until 0 HP, resummoned or you die. Once per Long Rest, or spend a level 1+ slot to summon it again.",
    },
    {
      id: 'bond-of-fang-and-scale',
      name: 'Bond of Fang and Scale',
      level: 7,
      text: "While the drake is summoned you resist its essence damage type, its Bite deals an extra 1d6 essence damage, and it gains either a 40-foot Swim Speed and water breathing or wings with a 40-foot Fly Speed (your choice).",
    },
    {
      id: 'drakes-breath',
      name: "Drake's Breath",
      level: 11,
      activation: 'action',
      uses: { count: 1, recharge: 'long' },
      roll: { dice: '{at:11=6d6,15=8d6}', kind: 'damage' },
      text: 'Action: you or your drake exhale a 30-foot cone of acid, cold, fire, lightning or poison. Each creature in it makes a DEX save against your spell DC: 6d6 damage on a failure (8d6 from level 15), half on a success. Once per Long Rest, or spend a level 3+ slot to use it again.',
    },
    {
      id: 'perfected-bond',
      name: 'Perfected Bond',
      level: 15,
      activation: 'reaction',
      text: "While the drake is summoned it becomes Large and its Bite deals another 1d6 essence damage (2d6 extra in total). When you or the drake takes damage while within 30 feet of each other, you can use your Reaction so that the one hurt (you or it) can gain Resistance to that damage.",
    },
  ],
};

const aRanFeyWanderer: SubclassDef = {
  id: 'fey-wanderer-ua2014',
  classId: 'ranger',
  name: 'Fey Wanderer (UA 2014)',
  source: 'ua2014',
  summary: 'Playtest: a warden of the Feywild border whose strikes scar the mind (UA: Subclasses, Part 3, 2020).',
  features: [
    {
      id: 'feywild-gifts',
      name: 'Feywild Gifts',
      level: 3,
      roll: { dice: '1d6', kind: 'other', label: 'Feywild Gift' },
      text: 'You carry a harmless fey blessing, such as illusory butterflies while you rest, flowers in your hair or a shadow that dances when unobserved.',
    },
    ...subclassSpells('fey-wanderer', 'Fey Wanderer Magic', RANGER_SPELLS_INTRO, [
      [3, [['charm-person', 'Charm Person']]],
      [5, [['misty-step', 'Misty Step']]],
      [9, [['dispel-magic', 'Dispel Magic']]],
      [13, [['banishment', 'Banishment']]],
      [17, [['mislead', 'Mislead']]],
    ]),
    {
      id: 'cunning-will',
      name: 'Cunning Will',
      level: 3,
      text: 'You have Advantage on saves against being Charmed or Frightened, and gain proficiency in Deception, Performance or Persuasion.',
      choices: [{ id: 'skill', kind: 'skill', count: 1, from: ['deception', 'performance', 'persuasion'] }],
    },
    {
      id: 'dreadful-strikes',
      roll: { dice: '1d6', kind: 'damage', label: 'Psychic', onHit: { name: 'Dreadful Strikes (once per creature per turn)' } },
      name: 'Dreadful Strikes',
      level: 3,
      activation: 'bonus',
      text: 'Bonus Action: the weapons you hold become magical until the end of the turn and deal an extra 1d6 Psychic damage on a hit (once per creature per turn). When fighting with two weapons, this can be part of the Bonus Action attack.',
    },
    {
      id: 'extra-attack',
      name: 'Extra Attack',
      level: 5,
      text: 'You attack twice when you take the Attack action (the 2024 Ranger already has this).',
    },
    {
      id: 'blessings-of-the-courts',
      name: 'Blessings of the Courts',
      // Paid with a spell slot of any level: always 3d6.
      roll: { dice: '3d6', kind: 'damage', label: 'Psychic', onHit: { oncePerTurn: true, name: 'Blessings of the Courts', slot: { from: 1, perLevel: '1d6', maxLevel: 1 } } },
      grants: { mods: [{ target: 'check', value: 'mod:wis', ability: 'cha', min: 1 }] },
      level: 7,
      text: 'Once per turn when you hit with a weapon, you can spend a spell slot to deal an extra 3d6 Psychic damage; the target makes a WIS save against your spell DC or is Frightened of you until the end of your next turn. You also add your WIS modifier to CHA checks.',
    },
    {
      id: 'beguiling-twist',
      name: 'Beguiling Twist',
      level: 11,
      activation: 'reaction',
      text: 'Reaction: when a creature you can see within 120 feet succeeds on a save against being Charmed or Frightened, another creature you can see within 120 feet makes a WIS save against your spell DC or either takes 3d10 Psychic damage or is Charmed or Frightened by you (your choice) for 1 minute, repeating the save at the end of each of its turns.',
      roll: { dice: '3d10', kind: 'damage', label: 'Psychic' },
    },
    {
      id: 'misty-presence',
      name: 'Misty Presence',
      level: 15,
      activation: 'bonus',
      uses: { count: 1, recharge: 'long' },
      text: "Bonus Action: a creature you can see within 30 feet makes a WIS save against your spell DC. On a failure it can't see or hear you for 24 hours, repeating the save at the end of any turn you attack, damage or force a save on it; using this again ends it. On a success it's immune for 7 days. Once per Long Rest, or spend a level 4+ slot to use it again.",
    },
  ],
};

const aRanMonsterSlayer: SubclassDef = {
  id: 'monster-slayer-ua2014',
  classId: 'ranger',
  name: 'Monster Slayer (UA 2014)',
  source: 'ua2014',
  summary: 'Playtest: a hunter of vampires, fiends and other magical horrors (UA: A Trio of Subclasses, 2017).',
  features: [
    ...subclassSpells('monster-slayer', "Slayer's Mysticism", RANGER_SPELLS_INTRO, [
      [3, [['protection-from-evil-and-good', 'Protection from Evil and Good']]],
      [5, [['zone-of-truth', 'Zone of Truth']]],
      [9, [['magic-circle', 'Magic Circle']]],
      [13, [['banishment', 'Banishment']]],
      [17, [['planar-binding', 'Planar Binding']]],
    ]),
    {
      id: 'slayers-eye',
      name: "Slayer's Eye",
      level: 3,
      activation: 'bonus',
      roll: { dice: '1d6', kind: 'damage', onHit: { oncePerTurn: true, name: "Slayer's Eye (studied target)" } },
      text: 'Bonus Action: study a creature you can see within 120 feet, learning its vulnerabilities, immunities, resistances and any effects triggered by taking damage. The first time each turn you hit it with a weapon, it takes an extra 1d6 damage. Lasts until you pick another target or finish a Short or Long Rest.',
    },
    {
      id: 'extra-attack',
      name: 'Extra Attack',
      level: 5,
      text: 'You attack twice when you take the Attack action (the 2024 Ranger already has this).',
    },
    {
      id: 'supernatural-defense',
      roll: { dice: '1d6', kind: 'other', label: 'Add to the save' },
      name: 'Supernatural Defense',
      level: 7,
      text: "Add 1d6 to any save your Slayer's Eye target forces you to make.",
    },
    {
      id: 'relentless-slayer',
      name: 'Relentless Slayer',
      level: 11,
      activation: 'reaction',
      text: "Reaction: when your Slayer's Eye target within 30 feet that you can see tries to teleport, change shape, shift planes or turn gaseous, make a WIS check contested by its WIS check; if you win, its attempt and the action it used are wasted.",
    },
    {
      id: 'slayers-counter',
      name: "Slayer's Counter",
      level: 15,
      activation: 'reaction',
      text: "Reaction: when your Slayer's Eye target forces you to save, make one weapon attack against it first; if it hits, you also automatically succeed on the save.",
    },
  ],
};

const aRanPrimevalGuardian: SubclassDef = {
  id: 'primeval-guardian-ua2014',
  classId: 'ranger',
  name: 'Primeval Guardian (UA 2014)',
  source: 'ua2014',
  summary: 'Playtest: a druidic warden who grows into a towering tree-like guardian (UA: Ranger and Rogue, 2017).',
  features: [
    ...subclassSpells('primeval-guardian', 'Guardian Magic', RANGER_SPELLS_INTRO, [
      [3, [['entangle', 'Entangle']]],
      [5, [['enhance-ability', 'Enhance Ability']]],
      [9, [['conjure-animals', 'Conjure Animals']]],
      [13, [['giant-insect', 'Giant Insect']]],
      [17, [['insect-plague', 'Insect Plague']]],
    ]),
    {
      id: 'guardian-soul',
      name: 'Guardian Soul',
      level: 3,
      activation: 'bonus',
      text: 'Bonus Action: take a bark-covered guardian form until you end it (Bonus Action) or are Incapacitated. You become Large (if smaller), all your speeds drop to 5 feet, your reach grows by 5 feet, and you gain Temporary HP equal to half your Ranger level at the start of each turn (lost when the form ends).',
    },
    {
      id: 'piercing-thorns',
      roll: { dice: '1d6', kind: 'damage', label: 'Piercing', onHit: { oncePerTurn: true } },
      name: 'Piercing Thorns',
      level: 3,
      text: 'Once on each of your turns, deal an extra 1d6 Piercing damage to one creature you hit with a weapon attack.',
    },
    {
      id: 'ancient-fortitude',
      name: 'Ancient Fortitude',
      level: 7,
      text: 'Entering guardian form raises your HP maximum and current HP by 2 per Ranger level until the form ends (current HP then only drops if above the normal maximum).',
    },
    {
      id: 'rooted-defense',
      name: 'Rooted Defense',
      level: 11,
      text: 'In guardian form, the ground within 30 feet of you is Difficult Terrain for your enemies.',
    },
    {
      id: 'guardian-aura',
      name: 'Guardian Aura',
      level: 15,
      text: 'In guardian form, an ally starting its turn within 30 feet of you below half its HP regains HP equal to half your Ranger level (not undead or constructs).',
    },
  ],
};

const aRanSwarmkeeper: SubclassDef = {
  id: 'swarmkeeper-ua2014',
  classId: 'ranger',
  name: 'Swarmkeeper (UA 2014)',
  source: 'ua2014',
  summary: 'Playtest: a ranger wrapped in a swarm of fey spirits that strike, carry and scout (UA: Fighter, Ranger and Rogue, 2019).',
  features: [
    ...subclassSpells('swarmkeeper', 'Swarmkeeper Magic', `${RANGER_SPELLS_INTRO} You also learn the Mage Hand cantrip.`, [
      [3, [['mage-hand', 'Mage Hand'], ['faerie-fire', 'Faerie Fire']]],
      [5, [['web', 'Web']]],
      [9, [['gaseous-form', 'Gaseous Form']]],
      [13, [['giant-insect', 'Giant Insect']]],
      [17, [['insect-plague', 'Insect Plague']]],
    ]),
    {
      id: 'gathered-swarm',
      name: 'Gathered Swarm',
      // Only while the swarm is agitated (the Gathered Swarm effect, 1 minute).
      roll: { dice: '{at:1=1d6,11=2d6}', kind: 'damage', label: 'Force', onHit: { oncePerTurn: true, whileEffect: 'gathered-swarm' } },
      level: 3,
      activation: 'bonus',
      uses: { count: 'mod:wis', recharge: 'long' },
      text: 'A swarm of Tiny fey spirits shares your space. Bonus Action: agitate it for 1 minute; once on each of your turns when you hit with a weapon, deal an extra 1d6 Force damage (2d6 from level 11) and move the target up to 5 feet toward or away from you. WIS modifier uses (min 1) per Long Rest.',
    },
    {
      id: 'writhing-tide',
      name: 'Writhing Tide',
      level: 7,
      text: 'When you agitate your swarm, also pick one: +10 feet Speed and Disengage as a Bonus Action; a Climb Speed equal to your Speed, climbing even across ceilings without checks; or a 10-foot Fly Speed with hover.',
    },
    {
      id: 'scuttling-eyes',
      name: 'Scuttling Eyes',
      level: 11,
      activation: 'action',
      uses: { count: 1, recharge: 'short' },
      text: "Action: turn one spirit into a Tiny beast for 1 hour with a 40-foot walk/climb/fly/swim Speed and AC 18. It shares your senses telepathically, you can speak through it and move it on your turn, and it Hides with your Stealth bonus. When it takes damage you make a WIS save (DC 10 or half the damage, whichever is higher) or it vanishes. As an action you can dismiss it and teleport to a space within 5 feet of it. Once per Short Rest.",
    },
    {
      id: 'storm-of-minions',
      name: 'Storm of Minions',
      level: 15,
      activation: 'action',
      uses: { count: 1, recharge: 'long' },
      roll: { dice: '2d8', kind: 'damage', label: 'Necrotic' },
      text: 'Action: fill a 10-foot-radius sphere centered within 120 feet with a raging swarm for 1 minute. It is Difficult Terrain for others; a creature you didn\'t exempt that starts its turn there makes a CON save against your spell DC: 2d8 Necrotic and Blinded until the start of its next turn, or half and not Blinded. At the start of your turn you regain 1d8 HP if any Small or larger creature took this damage. Bonus Action: move the sphere 30 feet. Once per Long Rest, or spend a level 4+ slot to use it again.',
    },
  ],
};

// ---------------------------------------------------------------------------------------------
// Rogue

const aRogPhantom: SubclassDef = {
  id: 'phantom-ua2014',
  classId: 'rogue',
  name: 'Phantom (UA 2014)',
  source: 'ua2014',
  summary: 'Playtest: a rogue tied to death who borrows the skills of ghosts and collects soul trinkets (UA: Subclasses Revisited, 2020).',
  features: [
    {
      id: 'whispers-of-the-dead',
      name: 'Whispers of the Dead',
      level: 3,
      text: 'Whenever you finish a Short or Long Rest, gain one skill or tool proficiency of your choice until you use this feature again.',
    },
    {
      id: 'wails-from-the-grave',
      roll: { dice: '{at:3=1d6,5=2d6,9=3d6,13=4d6,17=5d6}', kind: 'damage', label: 'Psychic' },
      name: 'Wails from the Grave',
      level: 3,
      uses: { count: 'pb', recharge: 'long' },
      text: 'Right after you deal Sneak Attack damage on your turn, a second creature you can see within 30 feet of the first takes Psychic damage equal to half your Sneak Attack dice (rounded up). PB uses per Long Rest.',
    },
    {
      id: 'tokens-of-the-departed',
      name: 'Tokens of the Departed',
      level: 9,
      activation: 'reaction',
      text: 'Reaction: when a creature you can see dies within 30 feet, a Tiny soul trinket appears in your free hand (up to PB trinkets). While you carry one you have Advantage on death saves and CON saves. Action: destroy one of your trinkets anywhere to ask its spirit one question, which it answers briefly but not necessarily truthfully.',
    },
    {
      id: 'ghost-walk',
      name: 'Ghost Walk',
      level: 13,
      activation: 'bonus',
      uses: { count: 1, recharge: 'long' },
      text: 'Bonus Action: take a spectral form for 10 minutes (end it as a Bonus Action): 10-foot Fly Speed with hover, attacks against you have Disadvantage, and you move through creatures and objects as Difficult Terrain (1d10 Force damage if you end a turn inside one). Once per Long Rest, or destroy a soul trinket to use it again.',
    },
    {
      id: 'death-knell',
      name: 'Death Knell',
      level: 17,
      text: 'Wails from the Grave can now deal its Psychic damage to the first creature as well as the second.',
    },
  ],
};

const aRogRevived: SubclassDef = {
  id: 'revived-ua2014',
  classId: 'rogue',
  name: 'The Revived (UA 2014)',
  source: 'ua2014',
  summary: 'Playtest: a rogue who came back from death and fights with bolts of necrotic energy (UA: Fighter, Ranger and Rogue, 2019).',
  features: [
    {
      id: 'tokens-of-past-lives',
      name: 'Tokens of Past Lives',
      level: 3,
      text: 'When you finish a Long Rest, gain one skill or tool proficiency of your choice, which you can swap after any later Long Rest.',
    },
    {
      id: 'revived-nature',
      name: 'Revived Nature',
      level: 3,
      text: "You resist Poison damage and have Advantage on saves against disease and being Poisoned. You don't need to eat, drink, breathe or sleep; a Long Rest means 4 hours of motionless, semiconscious inactivity during which you hear normally.",
      grants: { resistances: ['poison'], mods: [{ target: 'save', value: 0, advantage: true, vs: 'poisoned' }, { target: 'save', value: 0, advantage: true, vs: 'disease' }] },
    },
    {
      id: 'bolts-from-the-grave',
      name: 'Bolts from the Grave',
      level: 3,
      text: "Right after you use Cunning Action, if you haven't used Sneak Attack this turn, make a proficient ranged spell attack using DEX against a creature within 30 feet. On a hit it takes Necrotic damage equal to your Sneak Attack, which uses your Sneak Attack for the turn.",
    },
    {
      id: 'connect-with-the-dead',
      name: 'Connect with the Dead',
      level: 9,
      roll: { dice: '1d3', kind: 'other', label: '1 language, 2 skill or tool, 3 saving throw' },
      uses: { count: 1, recharge: 'short' },
      text: 'Cast Speak with Dead without a slot or material components (INT is the casting ability). When it ends, roll a d3 for a benefit until your next Short or Long Rest: 1, a language; 2, a skill or tool proficiency; 3, proficiency in one saving throw (your choice). Once per Short Rest.',
      grants: { spells: [{ id: 'speak-with-dead', ability: 'int' }] },
    },
    {
      id: 'audience-with-death',
      name: 'Audience with Death',
      level: 13,
      grants: { mods: [{ target: 'deathSave', value: 0, advantage: true }] },
      text: 'You have Advantage on death saves, and with each death save you may ask an entity of death one yes/no question, answered truthfully ("unknown" if it does not know). When you are healed or stabilized from 0 HP, you may change your personality trait, ideal, bond or flaw.',
    },
    {
      id: 'ethereal-jaunt',
      name: 'Ethereal Jaunt',
      level: 17,
      text: "Your Cunning Action can teleport you to an unoccupied space within 30 feet, even unseen; it fails (wasting the Bonus Action) through Medium or larger magical force like Wall of Force. If you arrive in an occupied space, you are shunted to the nearest free one and take 2 Force damage per foot shunted.",
    },
  ],
};

const aRogSoulknife: SubclassDef = {
  id: 'soulknife-ua2014',
  classId: 'rogue',
  name: 'Soulknife (UA 2014)',
  source: 'ua2014',
  summary: 'Playtest: an assassin who manifests blades of psychic power (UA: Fighter, Rogue and Wizard, 2019).',
  features: [
    {
      id: 'psychic-blade',
      name: 'Psychic Blade',
      level: 3,
      activation: 'bonus',
      text: "Bonus Action: manifest a psychic blade in one or both hands (that hand can't hold anything else; dismiss at will; gone if you're Incapacitated). It is a simple melee weapon with Finesse, Light and Thrown (30/60), dealing 1d6 Psychic damage; a thrown blade vanishes after the attack.",
    },
    {
      id: 'psionic-enhancement',
      name: 'Psionic Enhancement',
      level: 3,
      text: 'When you finish a Long Rest, pick one benefit until your next Long Rest: telepathy with creatures you can see within 30 feet (they can reply if they know a language); +5 feet walking Speed; or HP maximum and current HP increased by your INT modifier + Rogue level.',
    },
    {
      id: 'terrifying-blade',
      name: 'Terrifying Blade',
      level: 9,
      text: "When your Psychic Blade damages a creature, it makes a WIS save (DC 8 + PB + INT modifier) or is Frightened of you until the start of your next turn; on a success it is immune to this for 24 hours.",
    },
    {
      id: 'psychic-veil',
      name: 'Psychic Veil',
      level: 13,
      activation: 'action',
      uses: { count: 'mod:int', recharge: 'long' },
      text: 'Action: you and what you carry turn Invisible for 10 minutes, ending if you attack or force a save. INT modifier uses (min 1) per Long Rest.',
    },
    {
      id: 'rend-mind',
      name: 'Rend Mind',
      level: 17,
      activation: 'action',
      roll: { dice: '12d6', kind: 'damage', label: 'Psychic (half on a save)' },
      uses: { count: 'mod:int', recharge: 'long' },
      text: 'Action, with a blade manifested: a creature you can see within 30 feet makes an INT save (DC 10 + PB + INT modifier; Disadvantage if you are hidden from it): 12d6 Psychic and Stunned until the start of your next turn, or half and not Stunned. One blade vanishes. INT modifier uses (min 1) per Long Rest.',
    },
  ],
};

const aRogSoulknifeV2: SubclassDef = {
  id: 'soulknife-v2-ua2014',
  classId: 'rogue',
  name: 'Soulknife (Revisited) (UA 2014)',
  source: 'ua2014',
  summary: 'Playtest: the revised psionic rogue with a shifting Psionic Talent die and thrown soul blades (UA: Psionic Options Revisited, 2020).',
  features: [
    {
      id: 'psionic-talent',
      name: 'Psionic Talent',
      level: 3,
      uses: { count: [0, 0, 2, 2, 3, 3, 3, 3, 3, 3, 4, 4, 4, 4, 4, 4, 5, 5, 5, 5], recharge: 'long' },
      text: "You have a Psionic Talent die, starting at d6 (d8 at level 5, d10 at 11, d12 at 17). Rolling its highest number shrinks it one size (below d4 it's unusable until a Long Rest); rolling a 1 grows it one size up to its start; it resets on a Long Rest. Psi-Bolstered Knack: when you fail a check with a proficient skill or tool, add the die. Psychic Whispers (action): roll the die and pick that many creatures you can see; for 1 hour you and they can talk telepathically within 1 mile, without needing a shared language.",
    },
    {
      id: 'psi-replenishment',
      name: 'Psi Replenishment',
      level: 3,
      activation: 'bonus',
      uses: { count: 1, recharge: 'long' },
      text: 'Bonus Action: restore your Psionic Talent die to its starting size. Once per Long Rest.',
    },
    {
      id: 'psychic-blades',
      name: 'Psychic Blades',
      level: 3,
      text: 'When you make a weapon attack, you can make it with a psychic blade from a free hand: a simple melee weapon with Finesse and Thrown (60 feet, no long range) dealing 1d6 + the attack ability modifier Psychic damage; it vanishes after the attack. Afterward you can attack with a second blade from your other free hand as a Bonus Action, dealing 1d4 instead.',
    },
    {
      id: 'soul-blades',
      name: 'Soul Blades',
      level: 9,
      text: 'Homing Strikes: when you miss with a Psychic Blade, add your Psionic Talent die to the roll; if it then hits, the die shrinks one size regardless of the roll. Psychic Teleportation (Bonus Action, die available): throw a blade at a space you can see up to 5 × the die\'s highest number in feet away and teleport there; the die shrinks one size.',
    },
    {
      id: 'psionic-veil',
      name: 'Psionic Veil',
      level: 13,
      activation: 'action',
      uses: { count: 1, recharge: 'long' },
      text: 'Action: you and what you carry turn Invisible for 10 minutes or until dismissed; it ends if you damage a creature or force a save. Once per Long Rest, or shrink your Psionic Talent die one size to use it again.',
    },
    {
      id: 'rend-mind',
      name: 'Rend Mind',
      level: 17,
      uses: { count: 1, recharge: 'long' },
      text: 'When you deal Sneak Attack damage with your Psychic Blades, the target makes a WIS save (DC 8 + PB + DEX modifier) or is Stunned until the end of your next turn. Once per Long Rest, or shrink your Psionic Talent die one size to use it again.',
    },
  ],
};

// ---------------------------------------------------------------------------------------------
// Artificer

const aArtArchivist: SubclassDef = {
  id: 'archivist-ua2014',
  classId: 'artificer',
  name: 'Archivist (UA 2014)',
  source: 'ua2014',
  summary: 'Playtest: an artificer who awakens an artificial mind in an object to advise, scout and overload foes (UA: Artificer, 2019).',
  features: [
    {
      id: 'tools-of-the-trade',
      name: 'Tools of the Trade',
      level: 3,
      text: "You gain proficiency with (and a free set of) Calligrapher's Supplies and a Forgery Kit. Crafting a scroll magic item takes you a quarter of the time and half the gold.",
      grants: { tools: ["Calligrapher's Supplies", 'Forgery Kit'] },
    },
    ...subclassSpells('archivist', 'Archivist Spells', ARTIFICER_SPELLS_INTRO, [
      [3, [['comprehend-languages', 'Comprehend Languages'], ['dissonant-whispers', 'Dissonant Whispers']]],
      [5, [['detect-thoughts', 'Detect Thoughts'], ['locate-object', 'Locate Object']]],
      [9, [['hypnotic-pattern', 'Hypnotic Pattern'], ['tongues', 'Tongues']]],
      [13, [['locate-creature', 'Locate Creature'], ['phantasmal-killer', 'Phantasmal Killer']]],
      [17, [['legend-lore', 'Legend Lore'], ['modify-memory', 'Modify Memory']]],
    ]),
    {
      id: 'artificial-mind',
      name: 'Artificial Mind',
      level: 3,
      text: "After a Long Rest with your calligrapher's supplies, awaken a mind in a Tiny nonmagical object (only one at a time); it becomes a magic item and spellcasting focus. Telepathic Advisor: while you carry it, gain two skill proficiencies from its material (animal: Animal Handling, Insight, Medicine, Perception, Survival; mineral: Deception, Intimidation, Performance, Persuasion; plant: Arcana, History, Investigation, Nature, Religion). Manifest Mind (Bonus Action): a Tiny intangible, invulnerable spectral presence appears within 60 feet, shedding dim light 10 feet, with Darkvision 60 ft; move it 30 feet as a Bonus Action; it ends beyond 300 feet of the item. As an action you can use its senses (Concentration), and INT modifier (min 1) times per Long Rest you can cast an Artificer spell from its space. Information Overload (action): a creature within 5 feet of the mind makes an INT save against your spell DC or takes 1d8 Psychic (2d8 at 5, 3d8 at 11, 4d8 at 17) and the next attack against it before the end of your next turn has Advantage; spend a slot for +2d8, +1d8 per slot level above 1.",
      choices: [{ id: 'mind-skills', kind: 'skill', count: 2, label: 'Artificial Mind skills (by material)' }],
    },
    {
      id: 'information-overload',
      name: 'Information Overload',
      level: 3,
      activation: 'action',
      roll: { dice: '{at:3=1d8,5=2d8,11=3d8,17=4d8}', kind: 'damage', label: 'Psychic (INT save)' },
      text: 'Action: a creature within 5 feet of your spectral mind makes an INT save against your spell save DC or takes the Psychic damage, and the next attack against it before the end of your next turn has Advantage. Expending a spell slot adds 2d8, plus 1d8 per slot level above 1.',
    },
    {
      id: 'mind-casting',
      name: 'Manifest Mind: Cast Through It',
      level: 3,
      uses: { count: 'mod:int', recharge: 'long' },
      text: 'While your spectral mind is manifested, you can cast an Artificer spell as if you were in its space, a number of times per Long Rest equal to your INT modifier (minimum 1).',
    },
    {
      id: 'mind-network',
      name: 'Mind Network',
      level: 5,
      text: 'While carrying your Artificial Mind, you can talk telepathically, even across planes, with anyone carrying an item bearing your infusion. Your Artificer spells and Information Overload add your INT modifier (min +1) to Psychic damage rolls.',
      grants: { spellBonus: { damage: { ability: 'int', types: ['psychic'], classes: ['artificer'] } } },
    },
    {
      id: 'pure-information',
      name: 'Pure Information',
      level: 14,
      activation: 'action',
      uses: { count: 1, recharge: 'long' },
      text: 'When you spend a slot on Information Overload, the target also makes an INT save or is Stunned until the end of your next turn. Infoportation (action): teleport to the space nearest your spectral mind or an item bearing your infusion; once per Long Rest free, or by spending a level 2+ slot.',
    },
  ],
};

const aArtArmorer: SubclassDef = {
  id: 'armorer-ua2014',
  classId: 'artificer',
  name: 'Armorer (UA 2014)',
  source: 'ua2014',
  summary: 'Playtest: an artificer fused with heavy power armor in a Guardian or Infiltrator model (UA: Subclasses, Part 3, 2020).',
  features: [
    {
      id: 'tool-proficiency',
      name: 'Tool Proficiency',
      level: 3,
      text: "You gain Heavy armor training and proficiency with Smith's Tools (or another artisan's tool if you already have them).",
      grants: { armor: ['heavy'], tools: ["Smith's Tools"] },
    },
    ...subclassSpells('armorer', 'Armorer Spells', ARTIFICER_SPELLS_INTRO, [
      [3, [['magic-missile', 'Magic Missile'], ['shield', 'Shield']]],
      [5, [['mirror-image', 'Mirror Image'], ['shatter', 'Shatter']]],
      [9, [['hypnotic-pattern', 'Hypnotic Pattern'], ['lightning-bolt', 'Lightning Bolt']]],
      [13, [['fire-shield', 'Fire Shield'], ['greater-invisibility', 'Greater Invisibility']]],
      [17, [['passwall', 'Passwall'], ['wall-of-force', 'Wall of Force']]],
    ]),
    {
      id: 'power-armor',
      name: 'Power Armor',
      level: 3,
      activation: 'action',
      text: "Action, with smith's tools in hand: the heavy armor you wear becomes power armor until you doff it, don other armor or die. The armor works as a Spellcasting Focus for your Artificer spells. It has no Strength requirement for you, can't be removed against your will, covers your whole body and replaces missing limbs.",
    },
    {
      id: 'armor-model',
      name: 'Armor Model',
      level: 3,
      text: "Pick a model (change it after a Short or Long Rest with smith's tools in hand). Its special weapon can use INT for attack and damage rolls.",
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
              text: 'Thunder Gauntlets: each fist is a simple melee weapon dealing 1d8 Thunder; a creature hit has Disadvantage on attacks against anyone but you until the start of your next turn. Defensive Field: on each of your turns, as a Bonus Action, gain Temporary HP equal to your Artificer level (replacing any you have; lost if you doff the armor).',
              features: [
                {
                  id: 'defensive-field',
                  name: 'Defensive Field',
                  level: 3,
                  activation: 'bonus',
                  roll: { dice: '{level}', kind: 'temp' },
                  text: 'Bonus Action on each of your turns: gain Temporary HP equal to your Artificer level, replacing any you have; you lose them if you doff the armor.',
                },
              ],
            },
            {
              id: 'infiltrator',
              name: 'Infiltrator',
              text: 'Lightning Launcher: a simple ranged weapon (90/300 feet) dealing 1d6 Lightning, plus 1d6 Lightning once per turn on a hit. Powered Steps: +5 feet walking Speed. Second Skin: the armor weighs almost nothing, fits under clothing and imposes no Stealth Disadvantage.',
              grants: { speed: 5 },
            },
          ],
        },
      ],
    },
    {
      id: 'extra-attack',
      name: 'Extra Attack',
      level: 5,
      text: 'You attack twice when you take the Attack action.',
    },
    {
      id: 'armor-modifications',
      name: 'Armor Modifications',
      level: 9,
      text: 'Your power armor counts as four separate items for infusions (chest piece, boots, bracers and a weapon), and you can infuse 2 more items at once, as long as the extra ones are part of the armor.',
    },
    {
      id: 'perfected-armor',
      name: 'Perfected Armor',
      level: 15,
      uses: { count: 'mod:int', recharge: 'long' },
      text: 'Guardian: as a Reaction when a creature you can see ends its turn within 30 feet, it makes a STR save against your spell DC or is pulled up to 30 feet toward you; if it ends within 5 feet you can make a melee weapon attack as part of the Reaction (INT modifier uses, min 1, per Long Rest). Infiltrator: a creature damaged by your Lightning Launcher sheds dim light 5 feet until the start of your next turn, and the next attack against it by someone else has Advantage and deals an extra 1d6 Lightning on a hit.',
    },
  ],
};

const PART_A: SubclassDef[] = [
  aPalHeroism,
  aPalRedemption,
  aPalTreachery,
  aPalWatchers,
  aRanDeepStalker,
  aRanDrakewarden,
  aRanFeyWanderer,
  aRanMonsterSlayer,
  aRanPrimevalGuardian,
  aRanSwarmkeeper,
  aRogPhantom,
  aRogRevived,
  aRogSoulknife,
  aRogSoulknifeV2,
  aArtArchivist,
  aArtArmorer,
];


// ---------------------------------------------------------------------------------------------
// Sorcerer (UA)

const bSorLunarMagic: SubclassDef = {
  id: 'lunar-magic-ua2014',
  setting: 'dragonlance',
  classId: 'sorcerer',
  name: 'Lunar Magic (UA 2014)',
  source: 'ua2014',
  summary: 'Playtest: moon-touched magic that shifts between full, new and crescent phases (UA: Heroes of Krynn).',
  features: [
    {
      id: 'moon-fire',
      name: 'Moon Fire',
      level: 1,
      text: "You know Sacred Flame (it doesn't count against your cantrips). When you cast it you can aim it at one creature, or at two creatures in range that are within 5 feet of each other.",
      grants: { spells: [{ id: 'sacred-flame' }] },
    },
    ...subclassSpells('lunar-magic', 'Lunar Embodiment', `${SORCERER_SPELLS_INTRO} Each row lists the Full Moon, New Moon and Crescent Moon spell. After a Long Rest pick a phase; once per Long Rest you can cast one spell of that phase's column without a slot.`, [
      [1, [['faerie-fire', 'Faerie Fire'], ['dissonant-whispers', 'Dissonant Whispers'], ['sanctuary', 'Sanctuary']]],
      [3, [['moonbeam', 'Moonbeam'], ['darkness', 'Darkness'], ['blindness-deafness', 'Blindness/Deafness']]],
      [5, [['death-ward', 'Death Ward'], ['bestow-curse', 'Bestow Curse'], ['phantom-steed', 'Phantom Steed']]],
      [7, [['freedom-of-movement', 'Freedom of Movement'], ['black-tentacles', "Evard's Black Tentacles"], ['hallucinatory-terrain', 'Hallucinatory Terrain']]],
      [9, [['mass-cure-wounds', 'Mass Cure Wounds'], ['mislead', 'Mislead'], ['dream', 'Dream']]],
    ]),
    {
      id: 'lunar-boons',
      name: 'Lunar Boons',
      level: 6,
      uses: { count: 'pb', recharge: 'long' },
      text: 'When you use Metamagic on a Lunar spell or on a spell of your current phase\'s schools (Full: Abjuration, Conjuration; New: Evocation, Necromancy; Crescent: Divination, Transmutation), you can pay 1 sorcery point less (min 0).',
    },
    {
      id: 'waxing-and-waning',
      name: 'Waxing and Waning',
      level: 6,
      activation: 'bonus',
      text: 'Bonus Action: spend 1 sorcery point to switch to a different lunar phase.',
    },
    {
      id: 'lunar-empowerment',
      name: 'Lunar Empowerment',
      level: 14,
      text: 'Your phase also grants: Full Moon, you shed bright light 10 ft (dim 10 ft more) and you and chosen creatures in the bright light have Advantage on saves; New Moon, Advantage on Stealth and attacks against you have Disadvantage while you are in dim light or darkness; Crescent Moon, Resistance to Necrotic and Radiant damage.',
    },
    {
      id: 'lunar-phenomenon',
      name: 'Lunar Phenomenon',
      level: 18,
      activation: 'bonus',
      text: "Bonus Action (or as part of Waxing and Waning, using the new phase): Full Moon, chosen creatures within 30 ft make a CON save or are Blinded until the end of their next turn, and one creature there regains 3d8 HP; New Moon, chosen creatures within 30 ft make a DEX save or take 3d10 Necrotic and have Speed 0 until the end of their next turn, and you turn Invisible until the end of your next turn or until you attack or cast; Crescent Moon, teleport up to 60 ft to a space you can see and gain Resistance to all damage until your next turn starts. Each phase's power once per Long Rest, or spend 5 sorcery points to reuse it.",
    },
  ],
};

const bSorAberrantMind: SubclassDef = {
  id: 'aberrant-mind-ua2014',
  classId: 'sorcerer',
  name: 'Aberrant Mind (UA 2014)',
  source: 'ua2014',
  summary: 'Playtest: an alien-touched mind with psionic spells, a warped body and a reality-bending aura (UA: Aberrant Mind).',
  features: [
    ...subclassSpells('aberrant-mind', 'Psionic Spells', SORCERER_SPELLS_INTRO, [
      [1, [['arms-of-hadar', 'Arms of Hadar'], ['dissonant-whispers', 'Dissonant Whispers']]],
      [3, [['calm-emotions', 'Calm Emotions'], ['detect-thoughts', 'Detect Thoughts']]],
      [5, [['hunger-of-hadar', 'Hunger of Hadar'], ['sending', 'Sending']]],
      [7, [['compulsion', 'Compulsion'], ['black-tentacles', "Evard's Black Tentacles"]]],
      [9, [['modify-memory', 'Modify Memory'], ['telepathic-bond', "Rary's Telepathic Bond"]]],
    ]),
    {
      id: 'warped-being',
      name: 'Warped Being',
      level: 1,
      text: 'Slime, hide, scales or a psionic barrier protects you: without armor your AC is 13 + your DEX modifier.',
      grants: { unarmoredAc: { abilities: [], base: 13 } },
    },
    {
      id: 'psionic-sorcery',
      name: 'Psionic Sorcery',
      level: 6,
      text: 'You can cast your Psionic Spells by spending sorcery points equal to the spell level instead of a slot; cast that way they need no components.',
    },
    {
      id: 'psychic-defenses',
      name: 'Psychic Defenses',
      level: 6,
      text: 'Resistance to Psychic damage, and Advantage on saves against being Charmed or Frightened.',
      grants: { resistances: ['psychic'], mods: [{ target: 'save', value: 0, advantage: true, vs: 'charmed' }, { target: 'save', value: 0, advantage: true, vs: 'frightened' }] },
    },
    {
      id: 'revelation-in-flesh',
      name: 'Revelation in Flesh',
      level: 14,
      activation: 'bonus',
      text: 'Bonus Action: spend 1+ sorcery points to transform for 1 minute, one benefit per point: Swim Speed equal to your Speed and water breathing; Fly Speed equal to your Speed and hover; slip through 1-inch gaps and spend 5 ft of movement to escape nonmagical restraints or a grapple; or sense the location of hidden and Invisible creatures within 60 ft.',
    },
    {
      id: 'warp-reality',
      name: 'Warp Reality',
      level: 18,
      activation: 'action',
      uses: { count: 1, recharge: 'long' },
      text: 'Action: a 20-ft-radius aura surrounds you for 1 minute. It is Difficult Terrain for other creatures, and any that start their turn in it take 2d10 Psychic (you can exempt creatures you see). As a Bonus Action you can end it early to teleport yourself and chosen creatures in it to a spot you can see within 1 mile, each landing within 20 ft of you; unwilling ones avoid it with a CHA save against your spell DC.',
    },
  ],
};

const bSorClockworkSoul: SubclassDef = {
  id: 'clockwork-soul-ua2014',
  classId: 'sorcerer',
  name: 'Clockwork Soul (UA 2014)',
  source: 'ua2014',
  summary: 'Playtest: magic of Mechanus that cancels luck, wards allies and restores order (UA: Subclasses, Part 2).',
  features: [
    ...subclassSpells('clockwork-soul', 'Clockwork Magic', `${SORCERER_SPELLS_INTRO} They can't be swapped out.`, [
      [1, [['alarm', 'Alarm'], ['protection-from-evil-and-good', 'Protection from Evil and Good']]],
      [3, [['find-traps', 'Find Traps'], ['heat-metal', 'Heat Metal']]],
      [5, [['counterspell', 'Counterspell'], ['glyph-of-warding', 'Glyph of Warding']]],
      [7, [['arcane-eye', 'Arcane Eye'], ['resilient-sphere', "Otiluke's Resilient Sphere"]]],
      [9, [['animate-objects', 'Animate Objects'], ['wall-of-force', 'Wall of Force']]],
    ]),
    {
      id: 'restore-balance',
      name: 'Restore Balance',
      level: 1,
      activation: 'reaction',
      uses: { count: 'mod:cha', recharge: 'long' },
      text: 'Reaction: when a creature you can see within 60 ft is about to roll a d20 with Advantage or Disadvantage, the roll has neither.',
    },
    {
      id: 'bulwark-of-law',
      name: 'Bulwark of Law',
      level: 6,
      activation: 'action',
      text: 'Action: spend 1–5 sorcery points to ward yourself or a creature you see within 30 ft with that many d8s, until your next Long Rest or next use. When the warded creature takes damage it can use its Reaction to roll some of the dice and cut the damage by the total.',
    },
    {
      id: 'trance-of-order',
      name: 'Trance of Order',
      level: 14,
      activation: 'bonus',
      uses: { count: 1, recharge: 'long' },
      text: "Bonus Action: for 1 minute attacks against you can't have Advantage, and on your attack rolls, ability checks and saves a d20 roll of 9 or lower counts as 10. Once per Long Rest, or spend 5 sorcery points to reuse.",
    },
    {
      id: 'clockwork-cavalcade',
      name: 'Clockwork Cavalcade',
      level: 18,
      activation: 'action',
      uses: { count: 1, recharge: 'long' },
      text: 'Action: order spirits fill a 30-ft cube from you: they restore up to 100 HP split among chosen creatures in it, repair damaged objects wholly inside, and end spells of level 6 or lower on chosen creatures and objects there. Once per Long Rest, or spend 7 sorcery points to reuse.',
    },
  ],
};

const bSorFavoredSoul: SubclassDef = {
  id: 'favored-soul-ua2014',
  classId: 'sorcerer',
  name: 'Favored Soul (2015) (UA 2014)',
  source: 'ua2014',
  summary: 'Playtest: an armored chosen of the gods with a cleric domain\'s spells, Extra Attack and wings (UA: Modifying Classes, 2015).',
  features: [
    {
      id: 'chosen-of-the-gods',
      name: 'Chosen of the Gods',
      level: 1,
      text: "Pick a Cleric domain. You learn its domain spells for Cleric level 1 now, and those for levels 3, 5, 7 and 9 at the same Sorcerer levels; they are Sorcerer spells for you and don't count against your spells known. (Add them with the spell picker; the app doesn't track the domain.)",
    },
    {
      id: 'bonus-proficiencies',
      name: 'Bonus Proficiencies',
      level: 1,
      text: 'You gain training with Light and Medium armor, Shields and Simple weapons.',
      grants: { armor: ['light', 'medium', 'shields'], weapons: ['simple'] },
    },
    {
      id: 'extra-attack',
      name: 'Extra Attack',
      level: 6,
      text: 'You attack twice when you take the Attack action on your turn.',
    },
    {
      id: 'divine-wings',
      name: 'Divine Wings',
      level: 14,
      activation: 'bonus',
      text: "Bonus Action: sprout feathered or bat-like wings, gaining a Fly Speed equal to your Speed until you dismiss them (Bonus Action). Not usable in armor that isn't made for wings.",
    },
    {
      id: 'power-of-the-chosen',
      name: 'Power of the Chosen',
      level: 18,
      text: 'When you cast a spell from Chosen of the Gods, you regain HP equal to your CHA modifier (min 1) + the spell level.',
    },
  ],
};

const bSorFavoredSoulV2: SubclassDef = {
  id: 'favored-soul-v2-ua2014',
  classId: 'sorcerer',
  name: 'Favored Soul (2017) (UA 2014)',
  source: 'ua2014',
  summary: 'Playtest: a divine spark that opens the Cleric list and turns fate in your favor (UA: Sorcerer, 2017).',
  features: [
    {
      id: 'divine-magic',
      name: 'Divine Magic',
      level: 1,
      text: 'Whenever you learn a Sorcerer cantrip or spell, you may take it from the Cleric list instead; it becomes a Sorcerer spell for you.',
      grants: { spellLists: ['cleric'] },
    },
    {
      id: 'supernatural-resilience',
      name: 'Supernatural Resilience',
      level: 1,
      text: 'Your HP maximum rises by 1 per Sorcerer level.',
      grants: { hpPerLevel: 1 },
    },
    {
      id: 'favored-by-the-gods',
      name: 'Favored by the Gods',
      level: 1,
      uses: { count: 1, recharge: 'short' },
      text: 'When you fail a save or miss with an attack roll, add 2d4 to the total, which may change the result.',
    },
    {
      id: 'blessed-countenance',
      name: 'Blessed Countenance',
      level: 6,
      text: 'You take on an otherworldly beautiful, youthful, kind or imposing look. Your Proficiency Bonus is doubled on CHA checks it applies to.',
    },
    {
      id: 'divine-purity',
      name: 'Divine Purity',
      level: 14,
      text: 'Immunity to disease, Poison damage and the Poisoned condition.',
      grants: { immunities: ['poison'], conditionImmunities: ['poisoned'] },
    },
    {
      id: 'unearthly-recovery',
      name: 'Unearthly Recovery',
      level: 18,
      activation: 'bonus',
      uses: { count: 1, recharge: 'long' },
      text: 'Bonus Action while below half your HP: regain HP equal to half your HP maximum.',
    },
  ],
};

const bGiantTypes: [string, string, [string, string][], [string, string], string][] = [
  ['cloud', 'Cloud', [['fog-cloud', 'Fog Cloud'], ['minor-illusion', 'Minor Illusion']], ['invisibility', 'Invisibility'], 'right after casting one, teleport as a Bonus Action up to 10 + your CON modifier feet to a space you can see.'],
  ['fire', 'Fire', [['burning-hands', 'Burning Hands'], ['fire-bolt', 'Fire Bolt']], ['flaming-sphere', 'Flaming Sphere'], 'add your CON modifier (min +1) to their damage rolls.'],
  ['frost', 'Frost', [['armor-of-agathys', 'Armor of Agathys'], ['ray-of-frost', 'Ray of Frost']], ['hold-person', 'Hold Person'], 'right after casting one, gain Temporary HP equal to your CON modifier (min 1); with Armor of Agathys, add that much to its Temporary HP instead.'],
  ['hill', 'Hill', [['heroism', 'Heroism'], ['shillelagh', 'Shillelagh']], ['enlarge-reduce', 'Enlarge/Reduce'], 'right after casting one, up to two creatures you see within 5 ft make a STR save (they may choose to fail) or are pushed 5 + your CON modifier feet away.'],
  ['stone', 'Stone', [['entangle', 'Entangle'], ['resistance', 'Resistance']], ['spike-growth', 'Spike Growth'], 'right after casting one, gain a bonus to AC equal to your CON modifier (min +1) until the end of your next turn.'],
  ['storm', 'Storm', [['shocking-grasp', 'Shocking Grasp'], ['thunderwave', 'Thunderwave']], ['gust-of-wind', 'Gust of Wind'], 'right after casting one, up to three creatures you choose within 30 ft take Lightning damage equal to your CON modifier (min 1).'],
];

const bSorGiantSoul: SubclassDef = {
  id: 'giant-soul-ua2014',
  classId: 'sorcerer',
  name: 'Giant Soul (UA 2014)',
  source: 'ua2014',
  summary: "Playtest: a giant's gift that grants elemental spells and lets you swell to towering size (UA: Giant Soul).",
  features: [
    {
      id: 'jotun-resilience',
      name: 'Jotun Resilience',
      level: 1,
      text: 'Your HP maximum rises by 1 per Sorcerer level.',
      grants: { hpPerLevel: 1 },
    },
    {
      id: 'mark-of-the-ordning',
      name: 'Mark of the Ordning',
      level: 1,
      text: "Pick a giant type. You learn its two spells at level 1 and one more at level 3; they are Sorcerer spells for you and don't count against your spells known.",
      choices: [
        {
          id: 'giant',
          kind: 'option',
          count: 1,
          label: 'Giant type',
          options: bGiantTypes.map(([id, name, first, third]): OptionDef => ({
            id,
            name: `${name} Giant`,
            text: `${first.map((s) => s[1]).join(' and ')}; ${third[1]} at Sorcerer level 3.`,
            grants: { spells: first.map(([sid]) => ({ id: sid })) },
            features: [{ id: `${id}-ordning-3`, name: 'Mark of the Ordning', level: 3, hidden: true, text: `${third[1]} is always known.`, grants: { spells: [{ id: third[0] }] } }],
          })),
        },
      ],
    },
    {
      id: 'soul-of-lost-ostoria',
      name: 'Soul of Lost Ostoria',
      level: 6,
      text: `Your Mark of the Ordning spells gain a perk by giant type. ${bGiantTypes.map(([, name, , , perk]) => `${name}: ${perk}`).join(' ')}`,
    },
    {
      id: 'rage-of-fallen-ostoria',
      name: 'Rage of Fallen Ostoria',
      level: 14,
      uses: { count: 1, recharge: 'short' },
      text: 'When you start casting a Sorcerer spell with a slot on your turn, you can grow one size category for 1 minute (ends if you die or are Incapacitated): current and maximum HP +1 per Sorcerer level, +5 ft reach and +5 ft Speed, Advantage on STR checks and saves, and melee weapon damage + your CON modifier (min +1).',
    },
    {
      id: 'blessing-of-the-all-father',
      name: 'Blessing of the All Father',
      level: 18,
      text: 'Your CON rises by 2 (max 22). Rage of Fallen Ostoria works twice per rest (not twice on one turn); using it again while active stacks its size, HP, reach and Speed increases.',
      grants: { abilityBonus: [{ ability: 'con', amount: 2, max: 22 }] },
    },
  ],
};

const bSorPhoenix: SubclassDef = {
  id: 'phoenix-sorcery-ua2014',
  classId: 'sorcerer',
  name: 'Phoenix Sorcery (UA 2014)',
  source: 'ua2014',
  summary: "Playtest: a phoenix's flame that wreathes you in fire and drags you back from death (UA: Sorcerer, 2017).",
  features: [
    {
      id: 'ignite',
      name: 'Ignite',
      level: 1,
      activation: 'action',
      text: 'Action: set fire to a flammable object you touch, such as a torch, tinder or a curtain.',
    },
    {
      id: 'mantle-of-flame',
      name: 'Mantle of Flame',
      level: 1,
      activation: 'bonus',
      uses: { count: 1, recharge: 'long' },
      text: 'Bonus Action: wrap yourself in fire for 1 minute: bright light 30 ft (dim 30 ft more); a creature touching you or hitting you with a melee attack from within 5 ft takes Fire damage equal to your CHA modifier; fire damage you roll on your turn gets + your CHA modifier.',
    },
    {
      id: 'phoenix-spark',
      name: 'Phoenix Spark',
      level: 6,
      activation: 'reaction',
      uses: { count: 1, recharge: 'long' },
      text: 'Reaction when dropped to 0 HP: drop to 1 HP instead, and each creature within 10 ft takes Fire damage equal to half your Sorcerer level + your CHA modifier. During Mantle of Flame it deals your Sorcerer level + twice your CHA modifier instead, and the mantle ends.',
    },
    {
      id: 'nourishing-fire',
      name: 'Nourishing Fire',
      level: 14,
      text: 'When you spend a slot on a spell with a Fire damage roll, regain HP equal to the slot level + your CHA modifier.',
    },
    {
      id: 'form-of-the-phoenix',
      name: 'Form of the Phoenix',
      level: 18,
      text: 'During Mantle of Flame you also have a 40-ft Fly Speed and hover, Resistance to all damage, and Phoenix Spark deals 20 extra Fire damage to each creature.',
    },
  ],
};

const bSorPsionicSoul: SubclassDef = {
  id: 'psionic-soul-ua2014',
  classId: 'sorcerer',
  name: 'Psionic Soul (UA 2014)',
  source: 'ua2014',
  summary: 'Playtest: a mind ablaze with psionic power, fueled by a shrinking and growing talent die (UA: Psionic Options Revisited).',
  features: [
    {
      id: 'psionic-talent',
      name: 'Psionic Talent',
      level: 1,
      // Each use is one size the die has shrunk (d6 → d4 → gone at first; d12 has five steps).
      uses: { count: [2, 2, 2, 2, 3, 3, 3, 3, 3, 3, 4, 4, 4, 4, 4, 4, 5, 5, 5, 5], recharge: 'long' },
      text: 'You have a Psionic Talent die, a d6 (d8 at level 5, d10 at 11, d12 at 17). Rolling its maximum shrinks it one size (a d4 max makes it unusable until a Long Rest); rolling a 1 grows it one size up to its start; a Long Rest resets it. Uses: Psionic Discovery, meditate 10 minutes and roll to know a Divination or Enchantment Sorcerer spell of a level you have slots for, for that many hours; Psychic Sorcery, roll when casting so the spell needs no Verbal component, and none of Somatic or Material if you roll its level or higher; Telepathic Speech, Bonus Action, roll to link minds with a creature you see for that many hours while within that many miles (needs a shared language; a new link ends the old).',
    },
    {
      id: 'psi-replenishment',
      name: 'Psi Replenishment',
      level: 1,
      activation: 'bonus',
      uses: { count: 1, recharge: 'long' },
      text: 'Bonus Action: reset your Psionic Talent die to its starting size.',
    },
    {
      id: 'psychic-strike',
      name: 'Psychic Strike',
      level: 6,
      text: 'Once per turn, right after you damage a creature with a Sorcerer spell cast with a slot, roll your Psionic Talent die and deal that much extra Psychic damage to it.',
    },
    {
      id: 'mind-over-body',
      name: 'Mind Over Body',
      level: 14,
      activation: 'bonus',
      text: 'Bonus Action: roll your Psionic Talent die and spend 1+ sorcery points to transform for that many hours, one different benefit per point: see Invisible creatures within 60 ft not behind total cover; Fly Speed equal to your Speed and hover; Swim Speed of twice your Speed and water breathing; or slip through 1-inch gaps and spend 5 ft of movement to escape nonmagical restraints or a grapple.',
    },
    {
      id: 'psychic-aura',
      name: 'Psychic Aura',
      level: 18,
      activation: 'bonus',
      text: 'Bonus Action while your talent die is usable: a 30-ft aura for 1 minute (ends if you are Incapacitated or lose the die). When a creature starts its turn there or first enters on a turn, you can roll the die and deal that + your CHA modifier Psychic damage; if it takes any, its Speed is halved until its next turn starts.',
    },
  ],
};

const bSorSea: SubclassDef = {
  id: 'sea-sorcery-ua2014',
  classId: 'sorcerer',
  name: 'Sea Sorcery (UA 2014)',
  source: 'ua2014',
  summary: 'Playtest: elemental water in your soul, with a cursing touch and a flowing, liquid body (UA: Sorcerer, 2017).',
  features: [
    {
      id: 'soul-of-the-sea',
      name: 'Soul of the Sea',
      level: 1,
      text: 'You breathe water and have a Swim Speed equal to your Speed.',
      grants: { senses: ['Swim Speed = Speed', 'Water breathing'] },
    },
    {
      id: 'curse-of-the-sea',
      name: 'Curse of the Sea',
      level: 1,
      text: "When a cantrip's attack hits a creature or it fails a save against your cantrip, curse it until the end of your next turn (one target at a time). Once per turn, when your spell deals Cold or Lightning damage to the cursed target or moves it, trigger the curse: Cold, its Speed drops by 15 ft until the end of your next turn (or the spell's own reduction if bigger); Lightning, extra Lightning damage equal to your CHA modifier; moved, it goes 15 ft farther. The curse ends unless the spell was a cantrip.",
    },
    {
      id: 'watery-defense',
      name: 'Watery Defense',
      level: 6,
      activation: 'reaction',
      uses: { count: 1, recharge: 'short' },
      text: 'Resistance to Fire damage. Reaction when an attack hits you for Bludgeoning, Piercing or Slashing damage: reduce it by your Sorcerer level + your CHA score, then move up to 30 ft without provoking Opportunity Attacks.',
      grants: { resistances: ['fire'] },
    },
    {
      id: 'shifting-form',
      name: 'Shifting Form',
      level: 14,
      text: "While moving on your turn you take half damage from Opportunity Attacks, can pass through enemies' spaces (not ending there) and can pass through gaps 3 inches wide without squeezing. If forced to stop in a space too small, you flow back along your path to the nearest one that fits.",
    },
    {
      id: 'water-soul',
      name: 'Water Soul',
      level: 18,
      text: "You don't need to eat, drink or sleep, critical hits against you become normal hits, and you have Resistance to Bludgeoning, Piercing and Slashing damage.",
      grants: { resistances: ['bludgeoning', 'piercing', 'slashing'] },
    },
  ],
};

const bSorShadow: SubclassDef = {
  id: 'shadow-ua2014',
  classId: 'sorcerer',
  name: 'Shadow (UA 2014)',
  source: 'ua2014',
  summary: 'Playtest: Shadowfell-born magic with darkness, a grave-defying will and a hound of ill omen (UA: Light, Dark, Underdark!).',
  features: [
    {
      id: 'eyes-of-the-dark',
      name: 'Eyes of the Dark',
      level: 1,
      text: 'Darkvision 60 ft. You can cast Darkness by spending 1 sorcery point, and you see through darkness made this way.',
      grants: { darkvision: 60 },
    },
    {
      id: 'strength-of-the-grave',
      name: 'Strength of the Grave',
      level: 1,
      text: 'When damage drops you to 0 HP, make a CON save (DC 5 + the damage); on a success you drop to 1 HP instead. Not against Radiant damage or a critical hit.',
    },
    {
      id: 'hound-of-ill-omen',
      name: 'Hound of Ill Omen',
      level: 6,
      activation: 'bonus',
      text: "Bonus Action: spend 3 sorcery points to summon a Medium shadow hound (Dire Wolf stats) within 30 ft of a creature you can see. It rolls Initiative, always knows the target's location, can only move toward and attack that target (and make Opportunity Attacks against it), and moves through creatures and objects as Difficult Terrain (5 Force if it ends inside an object). The target has Disadvantage on saves against your spells while the hound is within 5 ft. It vanishes at 0 HP, when the target drops to 0 HP, or after 5 minutes.",
    },
    {
      id: 'shadow-walk',
      name: 'Shadow Walk',
      level: 14,
      activation: 'bonus',
      text: 'Bonus Action while in dim light or darkness: teleport up to 120 ft to a space you can see that is also in dim light or darkness.',
    },
    {
      id: 'shadow-form',
      name: 'Shadow Form',
      level: 18,
      activation: 'bonus',
      text: 'Bonus Action: spend 3 sorcery points to become shadow for 1 minute: Resistance to all damage except Force, and you move through creatures and objects as Difficult Terrain (5 Force if you end your turn inside an object).',
    },
  ],
};

const bSorStone: SubclassDef = {
  id: 'stone-sorcery-ua2014',
  classId: 'sorcerer',
  name: 'Stone Sorcery (UA 2014)',
  source: 'ua2014',
  summary: 'Playtest: elemental earth that makes you a stony front-line caster with smite spells (UA: Sorcerer, 2017).',
  features: [
    {
      id: 'bonus-proficiencies',
      name: 'Bonus Proficiencies',
      level: 1,
      text: 'You gain training with Shields and Simple and Martial weapons.',
      grants: { armor: ['shields'], weapons: ['simple', 'martial'] },
    },
    {
      id: 'metal-magic',
      name: 'Metal Magic',
      level: 1,
      text: 'When you learn a Sorcerer spell of level 1+, you can pick it from these too: Compelled Duel, Searing Smite, Thunderous Smite, Wrathful Smite (1); Branding Smite, Magic Weapon (2); Blinding Smite, Elemental Weapon (3); Staggering Smite (4).',
      grants: { listSpells: ['compelled-duel', 'searing-smite', 'thunderous-smite', 'wrathful-smite', 'branding-smite', 'magic-weapon', 'blinding-smite', 'elemental-weapon', 'staggering-smite'] },
    },
    {
      id: 'stones-durability',
      name: "Stone's Durability",
      level: 1,
      activation: 'action',
      text: 'Your HP maximum rises by 1 per Sorcerer level. Action: your skin turns to stone and, without armor (a Shield is fine), your base AC becomes 13 + your CON modifier, until you end it (Bonus Action), are Incapacitated or don armor.',
      grants: { hpPerLevel: 1, unarmoredAc: { abilities: ['con'], base: 13, noDex: true } },
    },
    {
      id: 'stone-aegis',
      name: 'Stone Aegis',
      level: 6,
      activation: 'bonus',
      text: 'Bonus Action: an ally you see within 60 ft gains an aegis for 1 minute (until you reuse it or are Incapacitated): Bludgeoning, Piercing and Slashing damage it takes is reduced by 2 + a quarter of your Sorcerer level. When a creature you see within 60 ft hits it with a melee attack, you can use your Reaction to teleport within 5 ft of the attacker (same surface) and make one melee weapon attack, dealing 1d10 extra Force on a hit (2d10 at level 11, 3d10 at 17).',
    },
    {
      id: 'stones-edge',
      name: "Stone's Edge",
      level: 14,
      text: 'When you cast a damaging spell, one creature it damaged that round takes extra Force damage equal to half your Sorcerer level (once per casting).',
    },
    {
      id: 'earth-masters-aegis',
      name: "Earth Master's Aegis",
      level: 18,
      text: 'Stone Aegis can protect up to three creatures at once.',
    },
  ],
};

// ---------------------------------------------------------------------------------------------
// Mages of Strixhaven (UA: Mages of Strixhaven). One copy per class.

type BMageClass = { id: string; name: string };
const B_SORCERER: BMageClass = { id: 'sorcerer', name: 'Sorcerer' };
const B_WARLOCK: BMageClass = { id: 'warlock', name: 'Warlock' };
const B_WIZARD: BMageClass = { id: 'wizard', name: 'Wizard' };

const B_MAGE_INTRO = 'After your first two Mage features, each time your class gives you a subclass feature you pick one of the later features you qualify for (by class level); each can be picked once.';

/** The later features of a college: picked one at a time at the class's subclass-feature levels. */
function bMagePicks(college: string, cls: BMageClass, options: OptionDef[]): FeatureDef[] {
  const levels = cls.id === 'sorcerer' ? [6, 14, 18] : [6, 10, 14];
  return levels.map((level, i) => ({
    id: `${college}-pick-${level}`,
    name: `${college[0].toUpperCase()}${college.slice(1)} Feature`,
    level,
    hidden: i > 0,
    text: `Choose one of the later Mage of ${college[0].toUpperCase()}${college.slice(1)} features you qualify for. You gain a pick each time your class gives a subclass feature (${cls.name} levels ${joinNames(levels.map(String))}).`,
    choices: [{ id: 'feature', kind: 'option', count: 1, group: `mage-${college}`, label: 'Mage feature', options }],
  }));
}

function bMageSpells(college: string, cls: BMageClass, first: [string, string][], rows: SpellRow[]): FeatureDef[] {
  const wizardNote = cls.id === 'wizard' ? ' As a Wizard you add them to your spellbook for free and prepare them as normal.' : '';
  return subclassSpells(`${college}`, `${college[0].toUpperCase()}${college.slice(1)} Spells`, `You learn these spells at the ${cls.name} level shown; they count as ${cls.name} spells and not against your spells known.${wizardNote}`, [[1, first], ...rows]);
}

function bMageOfLorehold(cls: BMageClass): SubclassDef {
  return {
    id: `mage-of-lorehold-${cls.id}-ua2014`,
    setting: 'strixhaven',
    classId: cls.id,
    name: `Mage of Lorehold (${cls.name}, UA 2014)`,
    source: 'ua2014',
    summary: 'Playtest: a historian-mage who binds an ancient spirit into a statue companion (UA: Mages of Strixhaven).',
    features: [
      ...bMageSpells('lorehold', cls, [['sacred-flame', 'Sacred Flame'], ['comprehend-languages', 'Comprehend Languages']], [
        [3, [['knock', 'Knock'], ['locate-object', 'Locate Object']]],
        [5, [['speak-with-dead', 'Speak with Dead'], ['spirit-guardians', 'Spirit Guardians']]],
        [7, [['arcane-eye', 'Arcane Eye'], ['stone-shape', 'Stone Shape']]],
        [9, [['destructive-wave', 'Destructive Wave'], ['legend-lore', 'Legend Lore']]],
      ]),
      {
        id: 'ancient-companion',
        name: 'Ancient Companion',
        level: 1,
        text: `After a Short or Long Rest you can bind a Healer, Sage or Warrior spirit into a Medium statue within 10 ft. It is a construct with AC 14 (+2 Warrior), HP 5 + 5 × your ${cls.name} level, Speed 30 ft, immune to Poison, Charmed and Exhaustion; it survives a drop to 0 HP on a CON save (DC 5 + damage, not on a crit). It acts after you and only Dodges unless you spend a Bonus Action to command it (any action if you are Incapacitated). Spirit Strike: melee attack with your spell attack bonus, 1d8 + 2 + PB Force. Healer: as an action gives a creature within 15 ft 1d8 + PB Temporary HP. Sage: you and allies within 15 ft get +2 on INT and WIS checks. Warrior: Reaction, a creature within 5 ft adds a d4 to a STR or DEX save. Action: touch it and spend a slot to restore 10 HP per slot level. It ends at 0 HP, when you bind a new one, or when you die. ${B_MAGE_INTRO}`,
      },
      ...bMagePicks('lorehold', cls, [
        { id: 'lessons-of-the-past', name: 'Lessons of the Past', prerequisite: { level: 6 }, text: `Your bound spirit grants: Healer, HP maximum + your ${cls.name} level and +1d8 HP when a spell heals you; Sage, Advantage on Arcana, History, Nature and Religion checks and once per turn +1d8 Force when a level 1+ spell damages a creature; Warrior, when you cast a cantrip as your action you can make one weapon attack as part of it, +1d8 Radiant on a hit.` },
        { id: 'war-echoes', name: 'War Echoes', prerequisite: { level: 10 }, activation: 'reaction', uses: { count: 'pb', recharge: 'long' }, text: 'Reaction, PB times per Long Rest, once per turn: when a creature you see is hit by an attack roll, it makes a WIS save against your spell DC or becomes Vulnerable to one of the attack\'s damage types (including that attack) until the end of its next turn.' },
        { id: 'historys-whims', name: "History's Whims", prerequisite: { level: 14 }, activation: 'bonus', uses: { count: 1, recharge: 'long' }, text: "Bonus Action, once per Long Rest (or spend a level 4+ slot): enter chronal chaos for 1 minute. On entering and at the start of each turn pick a benefit until your next turn, not the same twice in a row: Luck, add a d6 to saves against damaging effects; Resistance, to Bludgeoning, Piercing and Slashing; Swiftness, +15 ft Speed and you don't provoke Opportunity Attacks." },
      ]),
    ],
  };
}

function bMageOfPrismari(cls: BMageClass): SubclassDef {
  return {
    id: `mage-of-prismari-${cls.id}-ua2014`,
    setting: 'strixhaven',
    classId: cls.id,
    name: `Mage of Prismari (${cls.name}, UA 2014)`,
    source: 'ua2014',
    summary: 'Playtest: an elemental performance artist who dashes in ice, fire and lightning (UA: Mages of Strixhaven).',
    features: [
      {
        id: 'creative-skills',
        name: 'Creative Skills',
        level: 1,
        text: 'You gain proficiency in two of Acrobatics, Athletics, Nature or Performance.',
        choices: [{ id: 'skills', kind: 'skill', count: 2, from: ['acrobatics', 'athletics', 'nature', 'performance'] }],
      },
      {
        id: 'kinetic-artistry',
        name: 'Kinetic Artistry',
        level: 1,
        activation: 'bonus',
        uses: { count: 'pb', recharge: 'long' },
        text: `Dash as a Bonus Action and add one effect: Boreal Sweep, until your turn ends you walk on water, and a creature you leave a space next to makes a STR save against your spell DC or falls Prone (once per creature per turn); Scorching Whirl, once this turn each creature within 5 ft makes a DEX save or takes 1d4 + your spellcasting modifier Fire; Thunderlight Jaunt, until your turn ends you move through creatures and don't provoke Opportunity Attacks. ${B_MAGE_INTRO}`,
      },
      ...bMagePicks('prismari', cls, [
        { id: 'favored-medium', name: 'Favored Medium', prerequisite: { level: 6 }, text: 'Pick Cold, Fire or Lightning (change it after a Long Rest): you have Resistance to it. When you cast a slotted spell dealing that type, chosen creatures within 5 ft of you also have Resistance to it until the end of your next turn.', choices: [{ id: 'medium', kind: 'damageType', count: 1, from: ['cold', 'fire', 'lightning'] }] },
        { id: 'focused-expression', name: 'Focused Expression', prerequisite: { level: 10 }, text: 'Once per turn when you deal damage, one target takes 1d6 extra of your Favored Medium type plus: Cold, CON save or -10 ft Speed until its next turn ends; Fire, a creature you choose within 30 ft gains 1d6 Temporary HP; Lightning, DEX save or no Reactions until its next turn ends.' },
        { id: 'impeccable-physicality', name: 'Impeccable Physicality', prerequisite: { level: 14 }, text: 'You gain proficiency in DEX saves (if you lack it), and treat a d20 roll of 9 or lower on DEX saves as 10.', grants: { saves: ['dex'] } },
      ]),
    ],
  };
}

function bMageOfQuandrix(cls: BMageClass): SubclassDef {
  return {
    id: `mage-of-quandrix-${cls.id}-ua2014`,
    setting: 'strixhaven',
    classId: cls.id,
    name: `Mage of Quandrix (${cls.name}, UA 2014)`,
    source: 'ua2014',
    summary: 'Playtest: a mathematician-mage who bends probability, velocity and space (UA: Mages of Strixhaven).',
    features: [
      ...bMageSpells('quandrix', cls, [['guidance', 'Guidance'], ['guiding-bolt', 'Guiding Bolt']], [
        [3, [['enlarge-reduce', 'Enlarge/Reduce'], ['spike-growth', 'Spike Growth']]],
        [5, [['aura-of-vitality', 'Aura of Vitality'], ['haste', 'Haste']]],
        [7, [['control-water', 'Control Water'], ['freedom-of-movement', 'Freedom of Movement']]],
        [9, [['circle-of-power', 'Circle of Power'], ['passwall', 'Passwall']]],
      ]),
      {
        id: 'functions-of-probability',
        name: 'Functions of Probability',
        level: 1,
        text: `When you cast a slotted spell targeting a creature, pick it or another creature within 30 ft of it (you included): Diminishing Function, WIS save against your spell DC or it subtracts a d6 from its next attack roll before your next turn; Supplemental Function, once before your next turn it may add a d6 to an attack roll or save (after rolling, before effects). ${B_MAGE_INTRO}`,
      },
      ...bMagePicks('quandrix', cls, [
        { id: 'velocity-shift', name: 'Velocity Shift', prerequisite: { level: 6 }, activation: 'reaction', uses: { count: 'pb', recharge: 'long' }, text: 'Reaction, PB times per Long Rest: when a creature you see starts its turn or moves within 30 ft of you, it makes a CHA save (it can choose to fail) or you teleport it to a space you can see within 30 ft of you.' },
        { id: 'null-equation', name: 'Null Equation', prerequisite: { level: 10 }, uses: { count: 'pb', recharge: 'long' }, text: 'PB times per Long Rest, once per turn, right after you damage a creature: CON save or until your next turn starts it has Disadvantage on STR and DEX saves and its weapon attacks deal half damage.' },
        { id: 'quantum-tunneling', name: 'Quantum Tunneling', prerequisite: { level: 14 }, text: 'Resistance to Bludgeoning, Piercing and Slashing. You can move through creatures and objects as Difficult Terrain, taking 1d10 Force per 5 ft inside; ending your turn inside shunts you to the last unoccupied space you were in.', grants: { resistances: ['bludgeoning', 'piercing', 'slashing'] } },
      ]),
    ],
  };
}

function bMageOfSilverquill(cls: BMageClass): SubclassDef {
  return {
    id: `mage-of-silverquill-${cls.id}-ua2014`,
    setting: 'strixhaven',
    classId: cls.id,
    name: `Mage of Silverquill (${cls.name}, UA 2014)`,
    source: 'ua2014',
    summary: 'Playtest: a wordsmith-mage whose barbed words sap foes and bolster friends (UA: Mages of Strixhaven).',
    features: [
      {
        id: 'eloquent-apprentice',
        name: 'Eloquent Apprentice',
        level: 1,
        text: `You learn Sacred Flame or Vicious Mockery (it doesn't count against your cantrips and joins your ${cls.name} list), and gain proficiency in two of Deception, Intimidation, Performance, Persuasion or Insight.`,
        choices: [
          { id: 'cantrip', kind: 'cantrip', count: 1, from: ['sacred-flame', 'vicious-mockery'] },
          { id: 'skills', kind: 'skill', count: 2, from: ['deception', 'intimidation', 'performance', 'persuasion', 'insight'] },
        ],
      },
      {
        id: 'silvery-barbs',
        name: 'Silvery Barbs',
        level: 1,
        activation: 'reaction',
        uses: { count: 1, recharge: 'long' },
        text: `Reaction right after a creature you see within 60 ft succeeds on an attack roll, check or save: unless immune to Charmed, it rerolls and keeps the lower roll. If it now fails, another creature you see within 60 ft (or you) can reroll one attack, check or save within 1 minute and keep the higher (one such boon at a time). Once a reroll makes a creature fail, you can't use this again until a Long Rest unless you spend a slot. ${B_MAGE_INTRO}`,
      },
      ...bMagePicks('silverquill', cls, [
        { id: 'inky-shroud', name: 'Inky Shroud', prerequisite: { level: 6 }, text: `You learn Darkness (on your ${cls.name} list). Once per Long Rest you can cast it without a slot: you see through it, and a creature you see starting its turn inside can take 2d10 Psychic. Cast with slots, it is normal Darkness.`, roll: { dice: '2d10', kind: 'damage', label: 'Psychic' }, grants: { spells: [{ id: 'darkness', free: 1 }] } },
        { id: 'infusion-of-eloquence', name: 'Infusion of Eloquence', prerequisite: { level: 10 }, uses: { count: 'pb', recharge: 'long' }, roll: { dice: '{pb}', kind: 'damage', label: 'Extra damage per creature' }, text: 'PB times per Long Rest, when you cast a damaging spell, change its damage to Psychic or Radiant; each creature it damages takes extra damage equal to your PB and is Frightened (Psychic) or Charmed (Radiant) by you until your next turn starts.' },
        { id: 'word-of-power', name: 'Word of Power', prerequisite: { level: 14 }, activation: 'reaction', text: 'Deadly Despair: when Silvery Barbs makes a target fail, it gains Vulnerability to a damage type you choose until your next turn starts. Selfless Invocation: Reaction when a creature you see within 60 ft takes damage, give it Resistance to that damage and take Psychic damage equal to what it takes.' },
      ]),
    ],
  };
}

function bMageOfWitherbloom(cls: BMageClass): SubclassDef {
  return {
    id: `mage-of-witherbloom-${cls.id}-ua2014`,
    setting: 'strixhaven',
    classId: cls.id,
    name: `Mage of Witherbloom (${cls.name}, UA 2014)`,
    source: 'ua2014',
    summary: 'Playtest: a life-and-death witch who taps vital essence and brews potions (UA: Mages of Strixhaven).',
    features: [
      ...bMageSpells('witherbloom', cls, [['spare-the-dying', 'Spare the Dying'], ['cure-wounds', 'Cure Wounds'], ['inflict-wounds', 'Inflict Wounds']], [
        [3, [['lesser-restoration', 'Lesser Restoration'], ['ray-of-enfeeblement', 'Ray of Enfeeblement']]],
        [5, [['revivify', 'Revivify'], ['vampiric-touch', 'Vampiric Touch']]],
        [7, [['blight', 'Blight'], ['greater-restoration', 'Greater Restoration']]],
        [9, [['antilife-shell', 'Antilife Shell'], ['mass-cure-wounds', 'Mass Cure Wounds']]],
      ]),
      {
        id: 'essence-tap',
        name: 'Essence Tap',
        level: 1,
        activation: 'bonus',
        uses: { count: 'pb', recharge: 'long' },
        text: `Bonus Action: for 1 minute (or until reused) gain Overgrowth, now and as a Bonus Action on later turns spend and roll a Hit Die to regain that + your spellcasting modifier HP; or Withering Strike, you can make your damage Necrotic and ignore Necrotic Resistance. ${B_MAGE_INTRO}`,
      },
      ...bMagePicks('witherbloom', cls, [
        { id: 'witherbloom-brew', name: 'Witherbloom Brew', prerequisite: { level: 6 }, uses: { count: 'pb', recharge: 'long' }, text: 'Herbalism kit proficiency. After a Long Rest, with the kit and a pot, brew PB flasks (each lasts 24 hours): Fortifying, drink or give as an action for 1 hour of Resistance to Cold, Fire, Necrotic, Poison or Radiant (chosen when brewed); Quickening, drink or give as an action to regain 2d6 HP and end Charmed, Frightened, Paralyzed, Poisoned, Stunned or a disease; Toxifying, coat a weapon as an action so its next hit within 1 hour deals 2d6 Poison and forces a CON save against your spell DC or Poisoned for 1 minute.', grants: { tools: ['Herbalism Kit'] } },
        { id: 'witherbloom-adept', name: 'Witherbloom Adept', prerequisite: { level: 10 }, grants: { spellBonus: { label: 'Witherbloom Adept', heal: { pb: true }, damage: { pb: true, types: ['necrotic'], once: true } } }, text: 'Once per turn when a spell of yours deals Necrotic damage or heals, one target takes extra damage or regains extra HP equal to your PB.' },
        { id: 'withering-vortex', name: 'Withering Vortex', prerequisite: { level: 14 }, uses: { count: 'pb', recharge: 'long' }, text: "PB times per Long Rest, when a slotted spell deals Necrotic damage to creatures that aren't Undead or Constructs, pick one of them: another creature you see within 30 ft regains HP equal to half the damage that one took." },
      ]),
    ],
  };
}

const PART_B: SubclassDef[] = [
  bSorLunarMagic,
  bSorAberrantMind,
  bSorClockworkSoul,
  bSorFavoredSoul,
  bSorFavoredSoulV2,
  bSorGiantSoul,
  bSorPhoenix,
  bSorPsionicSoul,
  bSorSea,
  bSorShadow,
  bSorStone,
  bMageOfLorehold(B_WARLOCK),
  bMageOfLorehold(B_WIZARD),
  bMageOfPrismari(B_SORCERER),
  bMageOfPrismari(B_WIZARD),
  bMageOfQuandrix(B_SORCERER),
  bMageOfQuandrix(B_WIZARD),
  bMageOfSilverquill(B_WARLOCK),
  bMageOfSilverquill(B_WIZARD),
  bMageOfWitherbloom(B_WARLOCK),
];


// ---------------------------------------------------------------------------------------------
// Warlock (UA 2014)

const cWarCelestial: SubclassDef = {
  id: 'celestial-ua2014',
  classId: 'warlock',
  name: 'The Celestial (UA 2014)',
  source: 'ua2014',
  summary: 'Playtest: a pact with a being of the Upper Planes that heals and burns with radiance (UA: Revised Class Options, 2017).',
  features: [
    expandedList('celestial-ua', [
      [1, [['burning-hands', 'Burning Hands'], ['cure-wounds', 'Cure Wounds']]],
      [2, [['flaming-sphere', 'Flaming Sphere'], ['lesser-restoration', 'Lesser Restoration']]],
      [3, [['daylight', 'Daylight'], ['revivify', 'Revivify']]],
      [4, [['guardian-of-faith', 'Guardian of Faith'], ['wall-of-fire', 'Wall of Fire']]],
      [5, [['flame-strike', 'Flame Strike'], ['greater-restoration', 'Greater Restoration']]],
    ]),
    {
      id: 'bonus-cantrips',
      name: 'Bonus Cantrips',
      level: 1,
      text: "You know Light and Sacred Flame; they are Warlock cantrips for you and don't count against your cantrips known.",
      grants: { spells: [{ id: 'light' }, { id: 'sacred-flame' }] },
    },
    {
      id: 'healing-light',
      name: 'Healing Light',
      level: 1,
      activation: 'bonus',
      uses: { count: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21], recharge: 'long', pool: 'dice' },
      roll: { dice: '1d6', kind: 'heal' },
      text: 'You have a pool of d6s equal to 1 + your Warlock level. Bonus Action: touch a creature and spend up to your CHA modifier (min 1) of the dice; it regains HP equal to their total. The pool refills on a Long Rest.',
    },
    {
      id: 'radiant-soul',
      name: 'Radiant Soul',
      level: 6,
      text: 'You have Resistance to Radiant damage. When a spell you cast deals Radiant or Fire damage, add your CHA modifier to the damage against one target.',
      grants: { resistances: ['radiant'], spellBonus: { damage: { ability: 'cha', types: ['radiant', 'fire'], once: true } } },
    },
    {
      id: 'celestial-resistance',
      name: 'Celestial Resistance',
      level: 10,
      text: 'When you finish a Short or Long Rest you gain Temporary HP equal to your Warlock level + CHA modifier, and up to five creatures you can see gain Temporary HP equal to half your Warlock level + your CHA modifier.',
    },
    {
      id: 'searing-vengeance',
      name: 'Searing Vengeance',
      level: 14,
      uses: { count: 1, recharge: 'long' },
      roll: { dice: '2d8+{mod:cha}', kind: 'damage', label: 'Radiant; Blinded until the end of the turn' },
      text: 'When you would make a Death Saving Throw at the start of your turn, you instead regain HP equal to half your HP maximum and may stand up. Creatures of your choice within 30 feet take 2d8 + your CHA modifier Radiant damage and are Blinded until the end of the turn. Once per Long Rest.',
    },
  ],
};

const C_GENIE_KINDS: [string, string, string, [string, string][]][] = [
  ['dao', 'Dao', 'bludgeoning', [['sanctuary', 'Sanctuary'], ['spike-growth', 'Spike Growth'], ['meld-into-stone', 'Meld into Stone'], ['stone-shape', 'Stone Shape'], ['wall-of-stone', 'Wall of Stone']]],
  ['djinni', 'Djinni', 'thunder', [['thunderwave', 'Thunderwave'], ['gust-of-wind', 'Gust of Wind'], ['wind-wall', 'Wind Wall'], ['greater-invisibility', 'Greater Invisibility'], ['seeming', 'Seeming']]],
  ['efreeti', 'Efreeti', 'fire', [['burning-hands', 'Burning Hands'], ['scorching-ray', 'Scorching Ray'], ['fireball', 'Fireball'], ['fire-shield', 'Fire Shield'], ['flame-strike', 'Flame Strike']]],
  ['marid', 'Marid', 'cold', [['fog-cloud', 'Fog Cloud'], ['blur', 'Blur'], ['sleet-storm', 'Sleet Storm'], ['control-water', 'Control Water'], ['cone-of-cold', 'Cone of Cold']]],
];

const cWarGenie: SubclassDef = {
  id: 'genie-ua2014',
  classId: 'warlock',
  name: 'The Genie (UA 2014)',
  source: 'ua2014',
  summary: 'Playtest: a noble genie patron that gives you a vessel to hide in and elemental might (UA: Subclasses Revisited, 2020).',
  features: [
    {
      ...expandedList('genie-ua', [
        [1, [['detect-evil-and-good', 'Detect Evil and Good']]],
        [2, [['phantasmal-force', 'Phantasmal Force']]],
        [3, [['create-food-and-water', 'Create Food and Water']]],
        [4, [['phantasmal-killer', 'Phantasmal Killer']]],
        [5, [['creation', 'Creation']]],
        [9, [['wish', 'Wish']]],
      ], "Your genie's kind adds one more spell at each of levels 1–5."),
      choices: [
        {
          id: 'genie-kind',
          kind: 'option',
          count: 1,
          label: 'Genie kind',
          options: C_GENIE_KINDS.map(([id, name, dmg, spells]): OptionDef => ({
            id,
            name: `${name} (${dmg[0].toUpperCase()}${dmg.slice(1)})`,
            text: `Adds ${joinNames(spells.map((s) => s[1]))} to your expanded list. Your genie damage and resistance type is ${dmg}.`,
            grants: { listSpells: spells.map(([sid]) => sid) },
            features: [
              {
                id: `genies-wrath-${id}`,
                name: "Genie's Wrath",
                level: 1,
                text: `Once per turn when you hit with an attack roll, deal extra ${dmg[0].toUpperCase()}${dmg.slice(1)} damage equal to your Proficiency Bonus.`,
                roll: { dice: '{pb}', kind: 'damage', label: `${dmg[0].toUpperCase()}${dmg.slice(1)}`, onHit: { oncePerTurn: true } },
              },
              {
                id: `elemental-gift-${id}`,
                name: 'Elemental Gift Resistance',
                level: 6,
                hidden: true,
                text: `Resistance to ${dmg[0].toUpperCase()}${dmg.slice(1)} damage.`,
                grants: { resistances: [dmg as 'bludgeoning' | 'thunder' | 'fire' | 'cold'] },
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
      text: "You get a Tiny vessel (lamp, urn, ring, bottle…) that is your spellcasting focus; AC = your spell DC, HP = Warlock level + PB, immune to Poison and Psychic. A 1-hour ceremony during a rest replaces it. While touching it: Bottled Respite (Action, once per Long Rest) lets you vanish inside a comfortable 20-foot-radius, 20-foot-high cylinder for up to twice your PB in hours, hearing outside; a Bonus Action lets you out. Genie's Wrath: once per turn when you hit with an attack roll, deal extra damage equal to your PB of your genie's type.",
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
      text: "You gain Resistance to your genie's damage type. Bonus Action: gain a 30-foot Fly Speed (with hover) for 10 minutes.",
    },
    {
      id: 'sanctuary-vessel',
      name: 'Sanctuary Vessel',
      level: 10,
      text: 'Bottled Respite can bring up to five willing creatures within 30 feet in with you; a Bonus Action ejects any of them. Anyone inside for 10 minutes gains a Short Rest, and adds your PB to HP regained from Hit Dice spent there.',
    },
    {
      id: 'limited-wish',
      name: 'Limited Wish',
      level: 14,
      activation: 'action',
      uses: { count: 1, recharge: 'long' },
      roll: { dice: '1d4', kind: 'other', label: 'Long Rests before it returns' },
      text: "Action: ask your vessel for the effect of any spell of level 6 or lower with a 1-action casting time, from any class list, ignoring its requirements and costly components. Then you can't use this again until you finish 1d4 Long Rests.",
    },
  ],
};

const cWarGhostMachine: SubclassDef = {
  id: 'ghost-in-the-machine-ua2014',
  classId: 'warlock',
  name: 'The Ghost in the Machine (UA 2014)',
  source: 'ua2014',
  summary: 'Playtest: a modern-day pact with a digital entity that hacks devices and minds (UA: Modern Magic, 2015).',
  features: [
    expandedList('ghost-in-the-machine-ua', [
      [1, [['', 'Infallible Relay'], ['', 'Remote Access']]],
      [2, [['', 'Arcane Hacking'], ['', 'Digital Phantom']]],
      [3, [['', 'Haywire'], ['', 'Invisibility to Cameras']]],
      [4, [['', 'Conjure Knowbot'], ['', 'System Backdoor']]],
      [5, [['', 'Shutdown'], ['', 'Synchronicity']]],
    ], 'You also learn the On/Off cantrip. These Modern Magic spells are not in the app; note them by hand.'),
    {
      id: 'information-surge',
      name: 'Information Surge',
      level: 1,
      activation: 'action',
      uses: { count: 1, recharge: 'short' },
      text: 'Action: target a computerized device within 30 feet. If a creature holds or uses it, that creature makes an INT save against your spell DC; on a failure the device stops working until the end of your next turn. An unattended device saves at +0 with Disadvantage (shielding may remove it).',
    },
    {
      id: 'wire-walk',
      name: 'Wire Walk',
      level: 6,
      activation: 'bonus',
      uses: { count: 1, recharge: 'short' },
      text: 'Bonus Action: touch a device or socket on a wired network and teleport through the network to another one you can see.',
    },
    {
      id: 'personal-encryption',
      name: 'Personal Encryption',
      level: 10,
      text: 'You have Advantage on saves against scrying, thought reading and other magic that locates you or reads your mind; such effects that use an ability check instead have Disadvantage on it.',
    },
    {
      id: 'technovirus',
      name: 'Technovirus',
      level: 14,
      activation: 'action',
      uses: { count: 1, recharge: 'long' },
      roll: { dice: '8d10', kind: 'damage', label: 'Psychic (CON save for half)' },
      text: 'Action: make a melee spell attack against a Humanoid; on a hit it makes a CON save, taking 8d10 Psychic damage on a failure or half on a success. On a failure it stays infected, and you can use an action to give it one Command (as the spell) that it saves against with Disadvantage. The infection ends on your Long Rest or with Lesser Restoration.',
    },
  ],
};

const cWarHexblade: SubclassDef = {
  id: 'hexblade-ua2014',
  classId: 'warlock',
  name: 'The Hexblade (UA 2014)',
  source: 'ua2014',
  summary: 'Playtest: a pact with a sentient Shadowfell weapon, an early draft of the Hexblade (UA: Warlock and Wizard, 2017).',
  features: [
    expandedList('hexblade-ua', [
      [1, [['shield', 'Shield'], ['wrathful-smite', 'Wrathful Smite']]],
      [2, [['branding-smite', 'Branding Smite'], ['magic-weapon', 'Magic Weapon']]],
      [3, [['blink', 'Blink'], ['elemental-weapon', 'Elemental Weapon']]],
      [4, [['phantasmal-killer', 'Phantasmal Killer'], ['staggering-smite', 'Staggering Smite']]],
      [5, [['cone-of-cold', 'Cone of Cold'], ['destructive-wave', 'Destructive Wave']]],
    ]),
    {
      id: 'hex-warrior',
      name: 'Hex Warrior',
      level: 1,
      text: 'You gain training with Medium armor, Shields and Martial weapons. With a melee weapon you are proficient with that lacks the Two-Handed property, you can use CHA instead of STR or DEX for attack and damage rolls.',
      grants: { armor: ['medium', 'shields'], weapons: ['martial'] },
    },
    {
      id: 'hexblades-curse',
      name: "Hexblade's Curse",
      level: 1,
      activation: 'bonus',
      uses: { count: 1, recharge: 'short' },
      roll: { dice: '{level}+{mod:cha}', kind: 'heal', label: 'When the cursed target dies' },
      text: 'Bonus Action: curse a creature you can see within 30 feet for 1 minute (ends if it or you die, or you are Incapacitated). You add your PB to damage against it, score a Critical Hit on a 19 or 20 against it, and regain Warlock level + CHA modifier HP if it dies.',
    },
    {
      id: 'shadow-hound',
      name: 'Shadow Hound',
      level: 6,
      activation: 'bonus',
      text: "Bonus Action: send your shadow, as an unseen hound, into the shadow of a creature you can see within 60 feet. While there, the target gets no benefit from Half or Three-Quarters Cover against your attacks and you know its distance and direction even if it is hidden. Only you and Truesight see the hound. A Bonus Action recalls it; it also returns if you're Incapacitated, on another plane, or Dispel Magic, Remove Curse or similar magic targets the creature.",
    },
    {
      id: 'armor-of-hexes',
      name: 'Armor of Hexes',
      level: 10,
      activation: 'reaction',
      roll: { dice: '1d6', kind: 'other', label: '4 or higher: the attack misses' },
      text: 'When the target of your curse hits you with an attack roll, roll a d6: on a 4+ the attack misses instead.',
    },
    {
      id: 'master-of-hexes',
      name: 'Master of Hexes',
      level: 14,
      text: "You can use Hexblade's Curse without resting, but cursing a new target ends the curse on the previous one.",
    },
  ],
};

const cWarLurker: SubclassDef = {
  id: 'lurker-in-the-deep-ua2014',
  classId: 'warlock',
  name: 'The Lurker in the Deep (UA 2014)',
  source: 'ua2014',
  summary: 'Playtest: a pact with a thing from the ocean depths that lends you spectral tentacles, an early Fathomless (UA: Sorcerer and Warlock, 2019).',
  features: [
    expandedList('lurker-in-the-deep-ua', [
      [1, [['create-or-destroy-water', 'Create or Destroy Water'], ['thunderwave', 'Thunderwave']]],
      [2, [['gust-of-wind', 'Gust of Wind'], ['shatter', 'Shatter']]],
      [3, [['lightning-bolt', 'Lightning Bolt'], ['sleet-storm', 'Sleet Storm']]],
      [4, [['control-water', 'Control Water'], ['black-tentacles', "Evard's Black Tentacles"]]],
      [5, [['commune-with-nature', 'Commune with Nature'], ['cone-of-cold', 'Cone of Cold']]],
    ]),
    {
      id: 'grasp-of-the-deep',
      roll: { dice: '{at:1=1d8,10=2d8}', kind: 'damage', label: 'Cold or Lightning' },
      name: 'Grasp of the Deep',
      level: 1,
      activation: 'bonus',
      uses: { count: 'mod:cha', recharge: 'long' },
      text: 'Bonus Action: create a 10-foot spectral tentacle at a point you can see within 60 feet for 1 minute (or until you make another) and make a melee spell attack against a creature within 10 feet of it: 1d8 Cold or Lightning damage (2d8 from Warlock level 10) and its Speed drops by 10 feet until the start of your next turn. On later turns, a Bonus Action moves it up to 30 feet and repeats the attack.',
    },
    {
      id: 'scion-of-the-deep',
      name: 'Scion of the Deep',
      level: 1,
      text: 'You can speak telepathically with any Aberration, Beast, Elemental or Monstrosity that has a natural Swim Speed within 120 feet, and it can answer the same way.',
    },
    {
      id: 'fathomless-soul',
      name: 'Fathomless Soul',
      level: 6,
      text: 'You can breathe air and water, gain a Swim Speed equal to your Speed, and have Resistance to Cold damage.',
      grants: { resistances: ['cold'], senses: ['Swim Speed = Speed', 'Water breathing'] },
    },
    {
      id: 'guardian-grasp',
      name: 'Guardian Grasp',
      level: 6,
      activation: 'reaction',
      text: 'Reaction: when you or a creature you can see takes damage within 10 feet of your tentacle, halve that damage to one of them; the tentacle then disappears.',
    },
    {
      id: 'devouring-maw',
      name: 'Devouring Maw',
      level: 10,
      activation: 'action',
      uses: { count: 1, recharge: 'short' },
      roll: { dice: '3d6', kind: 'damage', label: 'Cold or Lightning (start of its turn in the maw)' },
      text: 'Action: a maw fills a 10-foot radius around a point you can see within 60 feet for 1 minute. Creatures there when it appears make a STR save or are Restrained (an action repeats the save). A creature starting its turn there takes 3d6 Cold or Lightning damage. At the start of your turn, if anyone is in the maw, you gain Temporary HP equal to your Warlock level.',
    },
    {
      id: 'unleash-the-depths',
      name: 'Unleash the Depths',
      level: 14,
      activation: 'action',
      uses: { count: 1, recharge: 'long' },
      roll: { dice: '6d10', kind: 'damage', label: 'Cold or Lightning (Fury; DEX save for half)' },
      text: 'Action: open a rift at a point within 30 feet and pick one effect. Transport: you and up to five willing creatures within 30 feet of it teleport to a place within 100 miles you visited in the last 24 hours. Fury: up to five creatures you can see within 30 feet of it make a DEX save, taking 6d10 Cold or Lightning damage and falling Prone on a failure, or half damage on a success.',
    },
  ],
};

const cWarNobleGenie: SubclassDef = {
  id: 'noble-genie-ua2014',
  classId: 'warlock',
  name: 'The Noble Genie (UA 2014)',
  source: 'ua2014',
  summary: 'Playtest: the first genie patron draft, a collector who tethers allies to you (UA: Subclasses, Part 1, 2020).',
  features: [
    expandedList('noble-genie-ua', [
      [1, [['fog-cloud', 'Fog Cloud'], ['sleep', 'Sleep']]],
      [2, [['enlarge-reduce', 'Enlarge/Reduce'], ['phantasmal-force', 'Phantasmal Force']]],
      [3, [['create-food-and-water', 'Create Food and Water'], ['protection-from-energy', 'Protection from Energy']]],
      [4, [['polymorph', 'Polymorph'], ['phantasmal-killer', 'Phantasmal Killer']]],
      [5, [['arcane-hand', "Bigby's Hand"], ['creation', 'Creation']]],
    ]),
    {
      id: 'collectors-vessel',
      name: "Collector's Vessel",
      level: 1,
      activation: 'action',
      uses: { count: 'mod:cha', recharge: 'long' },
      text: "You get a Tiny vessel that is your spellcasting focus (a 1-hour ceremony during a rest replaces it). Action, holding it: tether a willing creature you can see within 100 feet for 1 hour (ends if you tether another, it drops to 0 HP, or it ends a turn more than 100 feet away). While tethered you add your CHA modifier (min +1) to Perception checks and can cast spells from its space or yours.",
    },
    {
      id: 'elemental-resistance',
      name: 'Elemental Resistance',
      level: 6,
      text: 'Each Long Rest, pick Acid, Cold, Fire or Lightning: you have Resistance to it until your next Long Rest, and so does your tethered creature.',
    },
    {
      id: 'protective-wish',
      name: 'Protective Wish',
      level: 10,
      activation: 'reaction',
      text: 'Reaction: when you or your tethered creature is hit by an attack, you two swap places by teleport and the other one becomes the target hit.',
    },
    {
      id: 'genies-entertainment',
      name: "Genie's Entertainment",
      level: 10,
      activation: 'action',
      uses: { count: 1, recharge: 'long' },
      text: "Action: a creature you can see within 90 feet makes a CHA save or is pulled into your vessel and sent, Stunned, to your patron's court. It repeats the save at the end of each of its turns, returning on a success; after 1 minute it returns anyway and you regain this use.",
    },
    {
      id: 'collectors-call',
      name: "Collector's Call",
      level: 14,
      activation: 'action',
      uses: { count: 1, recharge: 'long' },
      roll: { dice: '8d6', kind: 'heal', label: 'Healing option', touch: true },
      text: 'Action: make a CHA (Persuasion) check against your spell DC. On a success pick one: a creature within 60 feet regains 8d6 HP and ends Blinded, Charmed, Deafened, Frightened, Paralyzed, Poisoned or a disease; a creature within 60 feet has Disadvantage on attacks and saves until the start of your next turn; or you cast Legend Lore without materials. Once per Long Rest, or regain it by sending 500+ gp of mundane treasure (within 10 feet for 1 minute, then an action with the vessel in hand) to your patron.',
    },
  ],
};

const cWarRavenQueen: SubclassDef = {
  id: 'raven-queen-ua2014',
  classId: 'warlock',
  name: 'The Raven Queen (UA 2014)',
  source: 'ua2014',
  summary: 'Playtest: a pact with the ruler of the Shadowfell, with a spirit raven at your side (UA: Warlock and Wizard, 2017).',
  features: [
    expandedList('raven-queen-ua', [
      [1, [['false-life', 'False Life'], ['sanctuary', 'Sanctuary']]],
      [2, [['silence', 'Silence'], ['spiritual-weapon', 'Spiritual Weapon']]],
      [3, [['feign-death', 'Feign Death'], ['speak-with-dead', 'Speak with Dead']]],
      [4, [['ice-storm', 'Ice Storm'], ['locate-creature', 'Locate Creature']]],
      [5, [['commune', 'Commune'], ['cone-of-cold', 'Cone of Cold']]],
    ]),
    {
      id: 'sentinel-raven',
      name: 'Sentinel Raven',
      level: 1,
      text: "A spirit serves you with a raven's statistics, obeying telepathic commands within 100 feet; you can use its senses in that range and it acts on its own initiative. Perched on your shoulder it gives you 30-foot Darkvision and adds your CHA modifier to Perception checks and passive Perception, but it is Incapacitated and can't be harmed. If a creature kills it, you have Advantage on attacks against that creature for 24 hours. It needs no sleep and can wake you (Bonus Action). It vanishes if it dies, you die or you are 5+ miles apart; finish a Short or Long Rest to call it back.",
    },
    {
      id: 'soul-of-the-raven',
      name: 'Soul of the Raven',
      level: 6,
      activation: 'bonus',
      text: "Bonus Action while the raven is perched: merge with it. You become Tiny, use its speed, keep the perched benefits, and can only take the Dash, Disengage, Dodge, Help, Hide or Search action. An action ends the merge.",
    },
    {
      id: 'ravens-shield',
      name: "Raven's Shield",
      level: 10,
      text: 'You have Advantage on Death Saving Throws, Immunity to the Frightened condition and Resistance to Necrotic damage.',
      grants: { resistances: ['necrotic'], conditionImmunities: ['frightened'], mods: [{ target: 'deathSave', value: 0, advantage: true }] },
    },
    {
      id: 'queens-right-hand',
      name: "Queen's Right Hand",
      level: 14,
      uses: { count: 1, recharge: 'long' },
      text: 'You can cast Finger of Death through this feature once per Long Rest.',
      grants: { spells: [{ id: 'finger-of-death', free: 'feature', noSlots: true }] },
    },
  ],
};

const cWarSeeker: SubclassDef = {
  id: 'seeker-ua2014',
  classId: 'warlock',
  name: 'The Seeker (UA 2014)',
  source: 'ua2014',
  summary: 'Playtest: a pact with a knowledge-seeking power of the Astral Plane (UA: The Faithful, 2016).',
  features: [
    expandedList('seeker-ua', [
      [1, [['feather-fall', 'Feather Fall'], ['jump', 'Jump']]],
      [2, [['levitate', 'Levitate'], ['locate-object', 'Locate Object']]],
      [3, [['clairvoyance', 'Clairvoyance'], ['sending', 'Sending']]],
      [4, [['arcane-eye', 'Arcane Eye'], ['locate-creature', 'Locate Creature']]],
      [5, [['legend-lore', 'Legend Lore'], ['passwall', 'Passwall']]],
    ]),
    {
      id: 'shielding-aurora',
      roll: { dice: '{level}+{mod:cha}', kind: 'damage', label: 'Radiant' },
      name: 'Shielding Aurora',
      level: 1,
      activation: 'bonus',
      uses: { count: 1, recharge: 'short' },
      text: 'Bonus Action: until the end of your next turn you have Resistance to all damage, and any hostile creature that ends its turn within 10 feet of you takes Radiant damage equal to your Warlock level + CHA modifier.',
    },
    {
      id: 'pact-of-the-star-chain',
      name: 'Pact of the Star Chain',
      level: 3,
      uses: { count: 1, recharge: 'short' },
      grants: { spells: [{ id: 'augury', atWill: true }] },
      text: "A Seeker warlock may take this in place of a Pact Boon (in the 2024 class, treat it as a replacement for a pact invocation). While you carry the starlight chain you know Augury and can cast it as a ritual (not counted against your spells), and once per Short or Long Rest you can gain Advantage on an INT check. A 1-hour ceremony during a rest replaces a lost chain.",
    },
    {
      id: 'astral-refuge',
      name: 'Astral Refuge',
      level: 6,
      activation: 'action',
      text: 'Action: slip into the Astral Plane for an instant and take two actions there, each to cast a spell that targets only you; then you return to your space and your turn ends.',
    },
    {
      id: 'far-wanderer',
      name: 'Far Wanderer',
      level: 10,
      text: "You don't need to breathe, and you have Resistance to Fire and Cold damage.",
      grants: { resistances: ['fire', 'cold'] },
    },
    {
      id: 'astral-sequestration',
      name: 'Astral Sequestration',
      level: 14,
      uses: { count: 1, recharge: 'long' },
      text: 'With a 5-minute ritual, you and up to ten willing creatures you can see go to the Astral Plane, take a Short Rest there (using only rest options that affect yourselves), and return to your spaces with no time passed. Once per Long Rest.',
    },
  ],
};

const cWarUndead: SubclassDef = {
  id: 'undead-ua2014',
  classId: 'warlock',
  name: 'The Undead (UA 2014)',
  source: 'ua2014',
  summary: 'Playtest: a pact with an ancient undead lord that gives you a dreadful form (UA: Subclasses, Part 4, 2020).',
  features: [
    expandedList('undead-ua', [
      [1, [['bane', 'Bane'], ['false-life', 'False Life']]],
      [2, [['blindness-deafness', 'Blindness/Deafness'], ['phantasmal-force', 'Phantasmal Force']]],
      [3, [['speak-with-dead', 'Speak with Dead'], ['phantom-steed', 'Phantom Steed']]],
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
      text: 'Bonus Action: transform for 1 minute. You gain 1d10 + Warlock level Temporary HP, are immune to Frightened, and once per turn when you hit a creature with an attack it makes a WIS save or is Frightened of you until the end of your next turn.',
    },
    {
      id: 'grave-touched',
      name: 'Grave Touched',
      level: 6,
      text: "You don't need to eat, drink or breathe. When you hit with an attack you can make its damage Necrotic; in Form of Dread, roll one extra damage die for it.",
    },
    {
      id: 'mortal-husk',
      roll: { dice: '2d10+{level}', kind: 'damage', label: 'Necrotic' },
      name: 'Mortal Husk',
      level: 10,
      uses: { count: 1, recharge: 'long' },
      text: 'You have Resistance to Necrotic damage (Immunity in Form of Dread). When you drop to 0 HP you can explode: creatures within 30 feet take 2d10 + Warlock level Necrotic damage, and you revive in place with 1 HP and 1 Exhaustion level. Then not again until you finish 1d4 Long Rests.',
      grants: { resistances: ['necrotic'] },
    },
    {
      id: 'spirit-projection',
      name: 'Spirit Projection',
      level: 14,
      activation: 'action',
      uses: { count: 1, recharge: 'long' },
      text: 'Action: leave your body (Unconscious, suspended) as a spirit for up to 1 hour (Concentration); at the end return to it or bring it to you. Spirit and body resist Bludgeoning, Piercing and Slashing; your Conjuration and Necromancy spells need no V, S or costless M components; you fly at your Speed, hover, and pass through creatures and objects as Difficult Terrain (1d10 Force if you end a turn inside one). In Form of Dread, once per turn you heal half the Necrotic damage you deal.',
    },
  ],
};

const cWarUndyingLight: SubclassDef = {
  id: 'undying-light-ua2014',
  classId: 'warlock',
  name: 'The Undying Light (UA 2014)',
  source: 'ua2014',
  summary: 'Playtest: a pact with the energy of the Positive Plane, an early Celestial (UA: Light, Dark, Underdark!, 2015).',
  features: [
    expandedList('undying-light-ua', [
      [1, [['burning-hands', 'Burning Hands']]],
      [2, [['flaming-sphere', 'Flaming Sphere']]],
      [3, [['daylight', 'Daylight']]],
      [4, [['fire-shield', 'Fire Shield']]],
      [5, [['flame-strike', 'Flame Strike']]],
    ]),
    {
      id: 'radiant-soul',
      name: 'Radiant Soul',
      level: 1,
      text: "You have Resistance to Radiant damage and add your CHA modifier to the damage of spells you cast that deal Radiant or Fire damage. You know Light and Sacred Flame; they don't count against your cantrips known.",
      grants: { resistances: ['radiant'], spells: [{ id: 'light' }, { id: 'sacred-flame' }], spellBonus: { damage: { ability: 'cha', types: ['radiant', 'fire'], once: true } } },
    },
    {
      id: 'searing-vengeance',
      name: 'Searing Vengeance',
      level: 6,
      uses: { count: 1, recharge: 'long' },
      roll: { dice: '10+{mod:cha}', kind: 'damage', label: 'Radiant; Blinded until the end of your turn' },
      text: 'When you would make a Death Saving Throw, you can instead stand up (if you like) with HP equal to half your maximum; hostile creatures within 30 feet take 10 + your CHA modifier Radiant damage and are Blinded until the end of your turn. Once per Long Rest.',
    },
    {
      id: 'radiant-resistance',
      name: 'Radiant Resistance',
      level: 10,
      text: 'When you finish a Short or Long Rest you gain Temporary HP equal to your Warlock level + CHA modifier, and up to five creatures you can see gain half your Warlock level + your CHA modifier.',
    },
    {
      id: 'healing-light',
      name: 'Healing Light',
      level: 14,
      activation: 'bonus',
      uses: { count: 15, recharge: 'long', pool: 'dice' },
      roll: { dice: '1d6', kind: 'heal' },
      text: 'You have a pool of 15d6. Bonus Action: touch a creature and spend 1–5 dice from the pool; it regains that many d6 HP. The pool refills on a Long Rest.',
    },
  ],
};

// ---------------------------------------------------------------------------------------------
// Wizard (UA 2014)

const cWizArtificer: SubclassDef = {
  id: 'artificer-wizard-ua2014',
  classId: 'wizard',
  name: 'Artificer Tradition (UA 2014)',
  source: 'ua2014',
  summary: 'Playtest: an Eberron wizard who pours spell slots into potions, scrolls and magic arms (UA: Eberron, 2015).',
  features: [
    {
      id: 'infuse-potions',
      name: 'Infuse Potions',
      level: 2,
      text: "Spend 10 minutes and a spell slot to turn a vial of water into a potion; the slot stays spent until it is drunk or 1 week passes (then it goes inert). Up to three at a time (a fourth makes the oldest fail). Level 1 slot: Climbing, Growth or Healing; level 2: Mind Reading or Greater Healing; level 3: Invisibility, Superior Healing or Water Breathing; level 4: Resistance.",
    },
    {
      id: 'infuse-scrolls',
      name: 'Infuse Scrolls',
      level: 2,
      text: "After a Short Rest, instead of recovering slots with Arcane Recovery, spend 10 minutes with parchment and ink to make a scroll of a spell you know; its level comes off your Arcane Recovery total until the scroll is used and you finish a Long Rest.",
    },
    {
      id: 'infuse-weapons-and-armor',
      name: 'Infuse Weapons and Armor',
      level: 6,
      text: 'Spend 10 minutes and a spell slot to enchant a weapon, armor, shield or 20 pieces of ammunition for 8 hours (ammo: until used); one at a time, and the slot stays spent while it lasts. Level 2 slot: +1 ammunition; 3: +1 weapon or shield; 4: +1 armor; 5: +2 weapon or ammunition; 6: +2 armor.',
    },
    {
      id: 'superior-artificer',
      name: 'Superior Artificer',
      level: 10,
      text: 'You can keep a second infused weapon, armor, shield or ammunition bundle (a third ends the oldest), and one more potion or scroll at a time.',
    },
    {
      id: 'master-artificer',
      name: 'Master Artificer',
      level: 14,
      text: "Over 1 week you can craft one magic item from the DMG's Magic Item Tables A or B; then you must wait 1 month before doing it again.",
    },
  ],
};

const cWizInvention: SubclassDef = {
  id: 'invention-ua2014',
  classId: 'wizard',
  name: 'School of Invention (UA 2014)',
  source: 'ua2014',
  summary: 'Playtest: a reckless tinkerer in arcane armor who casts random spells on purpose (UA: Three Subclasses, 2018).',
  features: [
    {
      id: 'tools-of-the-inventor',
      name: 'Tools of the Inventor',
      level: 2,
      text: 'You gain proficiency with two tools of your choice.',
      choices: [{ id: 'tools', kind: 'tool', count: 2 }],
    },
    {
      id: 'arcanomechanical-armor',
      name: 'Arcanomechanical Armor',
      level: 2,
      text: 'You gain Light armor training and a suit of light magic armor only you can attune to: AC 12 + DEX, 8 lb., and Resistance to Force damage while you wear it attuned. At the end of a Long Rest you can turn a nonmagical studded leather armor into a new suit (the old one turns mundane).',
      grants: { armor: ['light'] },
    },
    {
      id: 'reckless-casting',
      name: 'Reckless Casting',
      level: 2,
      activation: 'action',
      text: "Action: cast a random spell instead of a prepared one; it counts as a Wizard spell. Either roll a d10 on the cantrip table (Acid Splash, Chill Touch, Fire Bolt, Light, Poison Spray, Ray of Frost, Shocking Grasp, Sacred Flame, Thorn Whip; 10 = cast two, or nothing if either is a 10), or spend a slot and roll twice on that level's table (level 5 table for slots 6+) and pick one result. Tables: L1 Burning Hands, Chromatic Orb, Color Spray, Faerie Fire, False Life, Fog Cloud, Jump, Magic Missile, Thunderwave. L2 Blur, Darkness, Enlarge/Reduce, Gust of Wind, Invisibility, Levitate, Melf's Acid Arrow, Scorching Ray, Shatter. L3 Blink, Fear, Feign Death, Fireball, Fly, Gaseous Form, Lightning Bolt, Sleet Storm, Stinking Cloud. L4 Blight, Confusion, Evard's Black Tentacles, Fire Shield, Greater Invisibility, Ice Storm, Phantasmal Killer, Stoneskin, Wall of Fire. L5 Cloudkill, Cone of Cold, Destructive Wave, Flame Strike, Hold Monster, Insect Plague, Mass Cure Wounds, Wall of Force, Wall of Stone. A 10 on any table means cast two (nothing if either roll is 10).",
    },
    {
      id: 'alchemical-casting',
      name: 'Alchemical Casting',
      level: 6,
      text: 'While wearing your attuned armor, when you cast a spell you can spend an extra slot: a level 1 slot swaps its Acid, Cold, Fire, Lightning or Thunder damage for another of those types; a level 2 slot adds 2d10 Force damage to one target if the spell rolls damage.',
    },
    {
      id: 'prodigious-inspiration',
      name: 'Prodigious Inspiration',
      level: 10,
      activation: 'bonus',
      uses: { count: 1, recharge: 'short' },
      text: 'Bonus Action: swap one prepared spell for another from your spellbook.',
    },
    {
      id: 'controlled-chaos',
      name: 'Controlled Chaos',
      level: 14,
      text: 'When you roll on a Reckless Casting table for a leveled spell, you can use the table one level higher than the slot you spent.',
    },
  ],
};

const cWizLoreMastery: SubclassDef = {
  id: 'lore-mastery-ua2014',
  classId: 'wizard',
  name: 'Lore Mastery (UA 2014)',
  source: 'ua2014',
  summary: 'Playtest: a scholar-savant who rewrites damage types, saves and spell power on the fly (UA: Warlock and Wizard, 2017).',
  features: [
    {
      id: 'lore-mastery',
      name: 'Lore Mastery',
      level: 2,
      text: 'Your Proficiency Bonus is doubled on Arcana, History, Nature and Religion checks you are proficient in. You can roll Initiative as an INT check instead of DEX.',
    },
    {
      id: 'spell-secrets',
      name: 'Spell Secrets',
      level: 2,
      uses: { count: 1, recharge: 'short' },
      text: 'When you cast a spell with a slot, you can change one of its damage types among Acid, Cold, Fire, Force, Lightning, Necrotic, Radiant and Thunder. Once per Short or Long Rest you can also change which ability its saving throw uses.',
    },
    {
      id: 'alchemical-casting',
      name: 'Alchemical Casting',
      level: 6,
      text: "When you cast a spell with a slot you can spend an extra slot: level 1 adds 2d10 Force damage to each target on the casting turn (if it rolls damage); level 2 turns a range of 30+ feet into 1 mile; level 3 raises its save DC by 2.",
    },
    {
      id: 'prodigious-memory',
      name: 'Prodigious Memory',
      level: 10,
      activation: 'bonus',
      uses: { count: 1, recharge: 'short' },
      text: 'Bonus Action: swap one prepared spell for another from your spellbook.',
    },
    {
      id: 'master-of-magic',
      name: 'Master of Magic',
      level: 14,
      activation: 'bonus',
      uses: { count: 1, recharge: 'long' },
      text: "Bonus Action: pick any spell from any class list of a level you have slots for (and not prepared). Until the end of the turn you can cast it normally with a slot, as a Wizard spell.",
    },
  ],
};

const C_RESONANTS: OptionDef[] = [
  { id: 'absorption', name: 'Absorption', text: 'If the spell damages the named target, you gain 3d6 Temporary HP (4d6 at Wizard level 10, 5d6 at 14).' },
  { id: 'devastation', name: 'Devastation', text: 'The named creature has Disadvantage on its first save against the spell.' },
  { id: 'dissolution', name: 'Dissolution', text: 'The first time the spell damages the named creature, it takes an extra 2d8 Force damage (3d8 at Wizard level 10, 4d8 at 14).' },
  { id: 'nullification', name: 'Nullification', text: 'You learn which other spells affect the named target and can try to end one with an INT check (DC 10 + its level).' },
  { id: 'puppetry', name: 'Puppetry', text: 'The first time the spell damages the named creature, you can knock it Prone or move it 10 feet straight toward or away from you.' },
  { id: 'sympathy', name: 'Sympathy', text: "You can target the named creature if it's in range even when you can't see it or it has Total Cover." },
];

const cWizOnomancy: SubclassDef = {
  id: 'onomancy-ua2014',
  classId: 'wizard',
  name: 'Onomancy (UA 2014)',
  source: 'ua2014',
  summary: 'Playtest: a wizard who wrests out true names and speaks them to empower spells (UA: Cleric, Druid and Wizard, 2019).',
  features: [
    {
      id: 'bonus-proficiencies',
      name: 'Bonus Proficiencies',
      level: 2,
      text: "You learn one language and gain proficiency with Calligrapher's Supplies.",
      grants: { tools: ["Calligrapher's Supplies"] },
      choices: [{ id: 'language', kind: 'language', count: 1 }],
    },
    {
      id: 'extract-name',
      name: 'Extract Name',
      level: 2,
      activation: 'bonus',
      uses: { count: 'mod:int', recharge: 'long' },
      text: "Bonus Action: a creature you can see within 60 feet makes a WIS save. On a failure it is Charmed by you until the end of your next turn and you learn its true name (or that it has none); on a success you know it failed and can't try this on it again.",
    },
    {
      id: 'fateful-naming',
      name: 'Fateful Naming',
      level: 2,
      uses: { count: 'mod:int', recharge: 'long' },
      text: "Bane and Bless are Wizard spells in your spellbook, always prepared. You can cast either without a slot by speaking the true name of one of its targets.",
      grants: { spells: [{ id: 'bane' }, { id: 'bless' }] },
    },
    {
      id: 'resonant-utterance',
      name: 'Resonant Utterance',
      level: 6,
      uses: { count: [1, 1, 1, 1, 1, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10], recharge: 'long' },
      text: 'You learn two Resonants (swap one when you gain a Wizard level). When you cast a Wizard spell with a slot and speak the true name of one of its targets, you can apply one Resonant. Uses: half your Wizard level per Long Rest.',
      choices: [{ id: 'resonants', kind: 'option', count: 2, group: 'resonants', label: 'Resonants', options: C_RESONANTS }],
    },
    {
      id: 'inexorable-pronouncement',
      name: 'Inexorable Pronouncement',
      level: 10,
      text: 'You learn two more Resonants.',
      choices: [{ id: 'resonants-10', kind: 'option', count: 2, group: 'resonants', label: 'Resonants', options: C_RESONANTS }],
    },
    {
      id: 'relentless-naming',
      name: 'Relentless Naming',
      level: 14,
      text: "When a spell you cast damages a creature whose true name you speak while casting, you can change that damage to Force or Psychic.",
    },
  ],
};

const cWizScribes: SubclassDef = {
  id: 'order-of-scribes-ua2014',
  classId: 'wizard',
  name: 'Order of Scribes (UA 2014)',
  source: 'ua2014',
  summary: 'Playtest: a draft of the bookish wizard whose spellbook awakens as a companion (UA: Subclasses Revisited, 2020).',
  features: [
    {
      id: 'wizardly-quill',
      name: 'Wizardly Quill',
      level: 2,
      activation: 'bonus',
      text: 'Bonus Action: conjure a Tiny quill that writes in any color without ink, halves the gold and time to copy spells into your spellbook, and can erase its writing within 5 feet (Bonus Action). It vanishes if you make another or die.',
    },
    {
      id: 'awakened-spellbook',
      name: 'Awakened Spellbook',
      level: 2,
      text: "While you hold your spellbook it is your spellcasting focus, and when you cast a Wizard spell with a slot you can swap its damage type for that of another spell in the book. Once per Long Rest you can cast a Wizard ritual at its normal casting time. With the quill during a Short Rest you can move the book's mind into a blank or attuned spellbook.",
    },
    {
      id: 'master-scrivener',
      name: 'Master Scrivener',
      level: 6,
      text: "After a Long Rest, use the quill to copy a level 1 or 2 spell with a 1-action casting time from your book (within 5 feet) onto a scroll; it counts as one level higher, only you can read it (Action), and it fades after use or your next Long Rest. Making spell scrolls with the quill costs half the gold and time.",
    },
    {
      id: 'manifest-mind',
      name: 'Manifest Mind',
      level: 10,
      activation: 'bonus',
      uses: { count: 'pb', recharge: 'long' },
      text: "Bonus Action: manifest the book's mind as a Tiny intangible spectral construct within 60 feet (dim light 10 feet, HP = Wizard level + INT modifier, your AC and saves, 60-foot Darkvision). Bonus Action: move it 30 feet. Action: use its senses (Concentration). PB times per Long Rest you can cast a Wizard spell from its space. It ends beyond 300 feet, at 0 HP, if you die or dismiss it.",
    },
    {
      id: 'one-with-the-word',
      name: 'One with the Word',
      level: 14,
      activation: 'action',
      uses: { count: 'pb', recharge: 'long' },
      text: "Action, holding the book with its mind manifest: swap places with the mind. If you die while the book holds any spell, you revive 1 minute later within 5 feet of it with 1 HP; roll 3d6 and erase spells of your choice whose levels total at least that much. You can't cast those spells again unless a Wish restores them (one per casting).",
    },
  ],
};

const cWizPsionics: SubclassDef = {
  id: 'psionics-ua2014',
  classId: 'wizard',
  name: 'Psionics (UA 2014)',
  source: 'ua2014',
  summary: 'Playtest: a mentalist wizard who casts through a psionic focus and becomes pure thought (UA: Fighter, Rogue and Wizard, 2020).',
  features: [
    {
      id: 'psionic-focus',
      name: 'Psionic Focus',
      level: 2,
      text: 'You gain a personal handheld focus (not a weapon or magic item). While carrying it, it is your spellcasting focus and you can reroll 1s on Psychic or Force damage dice of your Wizard spells (keeping the new roll). Meditate 1 hour during a rest to recreate a lost one.',
    },
    {
      id: 'psionic-devotion',
      name: 'Psionic Devotion',
      level: 2,
      activation: 'bonus',
      text: "Learn Friends, Mage Hand or Message (not counted against your cantrips). With your focus you can cast it as a Bonus Action with no components, enhanced: Friends doesn't make the target hostile afterward; Mage Hand can be invisible and controlled with a Bonus Action; Message needs no pointing or whispering.",
      choices: [
        {
          id: 'devotion-cantrip',
          kind: 'option',
          count: 1,
          label: 'Psionic Devotion cantrip',
          options: [
            { id: 'friends', name: 'Friends', text: "The target doesn't turn hostile when the spell ends.", grants: { spells: [{ id: 'friends' }] } },
            { id: 'mage-hand', name: 'Mage Hand', text: 'The hand can be invisible; controlling it is a Bonus Action.', grants: { spells: [{ id: 'mage-hand' }] } },
            { id: 'message', name: 'Message', text: 'No need to point or whisper aloud.', grants: { spells: [{ id: 'message' }] } },
          ],
        },
      ],
    },
    {
      id: 'thought-form',
      name: 'Thought Form',
      level: 6,
      activation: 'bonus',
      uses: { count: 'mod:int', recharge: 'long' },
      text: 'Bonus Action, carrying your focus: become a glowing figure of psychic energy (dim light 5 feet) for 10 minutes, until you end it (Bonus Action), are Incapacitated or die. You can cast spells with no V, S or costless M components, and have Resistance to Psychic damage and to nonmagical Bludgeoning, Piercing and Slashing.',
    },
    {
      id: 'empowered-psionics',
      name: 'Empowered Psionics',
      level: 10,
      text: 'When a Wizard spell you cast deals Psychic or Force damage, add your INT modifier to the damage against one target.',
    },
    {
      id: 'mental-discipline',
      name: 'Mental Discipline',
      level: 10,
      uses: { count: 1, recharge: 'long' },
      text: 'Pick Dominate Person, Scrying or Telekinesis: add it to your spellbook and cast it without components; once per Long Rest you can cast it without a slot.',
      choices: [
        {
          id: 'discipline-spell',
          kind: 'option',
          count: 1,
          label: 'Mental Discipline spell',
          options: [
            { id: 'dominate-person', name: 'Dominate Person', text: 'Cast without components; once per Long Rest without a slot.', grants: { spells: [{ id: 'dominate-person' }] } },
            { id: 'scrying', name: 'Scrying', text: 'Cast without components; once per Long Rest without a slot.', grants: { spells: [{ id: 'scrying' }] } },
            { id: 'telekinesis', name: 'Telekinesis', text: 'Cast without components; once per Long Rest without a slot.', grants: { spells: [{ id: 'telekinesis' }] } },
          ],
        },
      ],
    },
    {
      id: 'thought-travel',
      name: 'Thought Travel',
      level: 14,
      text: 'In Thought Form you fly at your Speed, can hover, and move through creatures and objects as Difficult Terrain. Ending a turn inside an object deals 1d10 Force; leaving Thought Form inside one shunts you out, taking 1d10 Force per 5 feet moved.',
    },
  ],
};

const cWizRunecrafter: SubclassDef = {
  id: 'runecrafter-ua2014',
  classId: 'wizard',
  name: 'Runecrafter (UA 2014)',
  source: 'ua2014',
  summary: 'Playtest: a wizard who boosts spells with giant runes of life, war and wind (UA: Giant Options, 2022).',
  features: [
    {
      id: 'runes-of-understanding',
      name: 'Runes of Understanding',
      level: 2,
      text: "You always have Comprehend Languages prepared (not counted against your prepared spells) and can cast it without a slot.",
      grants: { spells: [{ id: 'comprehend-languages' }] },
    },
    {
      id: 'runic-empowerment',
      name: 'Runic Empowerment',
      level: 2,
      uses: { count: 'pb', recharge: 'long' },
      text: 'When you cast a spell with a slot, you can invoke one rune. Life: a creature you can see within 30 feet (you included) gains 5 × slot level Temporary HP. War: until the end of your next turn, attacks against a creature you can see within 30 feet gain + half the slot level (round up, min +1). Wind: until your next turn your Speed rises by 5 × slot level feet and your movement provokes no Opportunity Attacks.',
    },
    {
      id: 'sigils-of-warding',
      name: 'Sigils of Warding',
      level: 6,
      activation: 'reaction',
      text: 'Reaction: when you fail a STR, DEX or CON save, spend a Runic Empowerment use to succeed instead.',
    },
    {
      id: 'rune-maven',
      name: 'Rune Maven',
      level: 10,
      text: 'When you use Arcane Recovery you also regain Runic Empowerment uses, up to half your INT modifier (round up, min 1).',
    },
    {
      id: 'engraved-enmity',
      name: 'Engraved Enmity',
      level: 14,
      activation: 'bonus',
      uses: { count: 1, recharge: 'long' },
      text: "Bonus Action: a creature you can see within 60 feet makes a WIS save or is marked for 1 minute (Concentration). It has Disadvantage on saves against your spells and can't be or become Invisible. When you mark it, and as a Bonus Action later, you curse it until your next turn: the next ally hit against it deals an extra 1d8 Force. Once per Long Rest, or spend a level 3+ slot to use it again.",
    },
  ],
};

const cWizTechnomancy: SubclassDef = {
  id: 'technomancy-ua2014',
  classId: 'wizard',
  name: 'Technomancy (UA 2014)',
  source: 'ua2014',
  summary: 'Playtest: a modern-day wizard who stores and casts spells through electronics (UA: Modern Magic, 2015).',
  features: [
    {
      id: 'bonus-proficiencies',
      name: 'Bonus Proficiencies',
      level: 2,
      text: 'You gain proficiency with sidearms (modern pistols) and hacking tools.',
      grants: { tools: ['Hacking tools'], otherWeapons: ['Sidearms'] },
    },
    {
      id: 'technological-savant',
      name: 'Technological Savant',
      level: 2,
      text: 'Your spellbook is an attuned storage device at least as capable as a tablet (one at a time). Copying spells into it costs half as much.',
    },
    {
      id: 'program-spell',
      name: 'Program Spell',
      level: 6,
      uses: { count: 1, recharge: 'long' },
      text: "Cast a spell into an electronic device (phone-level or better) with all its choices fixed; for 48 hours you alone can release it with an action by pressing a key. One device and one spell at a time; it's lost if the device is destroyed. A stored Concentration spell can't be released while you concentrate on another.",
    },
    {
      id: 'online-casting',
      name: 'Online Casting',
      level: 10,
      uses: { count: 'mod:int', recharge: 'long' },
      text: "You can cast single-target spells (not area spells) through networked devices such as cameras, phones and computers, measuring range from you to your device and from the target to its device. You must know where the target is; it must see or hear a live feed of you if the spell needs that. Uses: INT modifier per day.",
    },
    {
      id: 'chained-device',
      name: 'Chained Device',
      level: 14,
      uses: { count: 1, recharge: 'long' },
      text: 'When you cast a Concentration spell, a tablet-class device you hold or wear can keep concentrating on it for you; it ends if the device is destroyed, taken, dropped or turned off.',
    },
  ],
};

const cWizTheurgy: SubclassDef = {
  id: 'theurgy-ua2014',
  classId: 'wizard',
  name: 'Theurgy (UA 2014)',
  source: 'ua2014',
  summary: 'Playtest: a devout wizard of a magic god who learns a cleric domain alongside arcane spells (UA: Wizard Revisited, 2017).',
  features: [
    {
      id: 'divine-inspiration',
      name: 'Divine Inspiration',
      level: 2,
      text: "Pick a Cleric domain your deity offers (Knowledge and Light suit best). This app doesn't add the domain's features automatically: apply its level 1, 6 and 17 benefits at your Wizard levels 6, 10 and 14 (see Arcane Acolyte, Priest and High Priest).",
      choices: [
        {
          id: 'theurgy-domain',
          kind: 'option',
          count: 1,
          label: 'Cleric domain',
          options: ['Knowledge', 'Light', 'Life', 'Nature', 'Tempest', 'Trickery', 'War', 'Other'].map((d): OptionDef => ({ id: d.toLowerCase(), name: d, text: `Your Theurgy domain is ${d}${d === 'Other' ? ' (note it on your sheet)' : ''}.` })),
        },
      ],
    },
    {
      id: 'arcane-initiate',
      name: 'Arcane Initiate',
      level: 2,
      text: "Whenever you gain a Wizard level, one of the spells you add to your spellbook can be a domain spell of your domain (of a level you have slots for); once you have them all, any Cleric spell instead. They count as Wizard spells for you, but other wizards can't copy them from your book.",
    },
    {
      id: 'channel-arcana',
      name: 'Channel Arcana',
      level: 2,
      uses: { count: [1, 1, 1, 1, 1, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 3, 3, 3], recharge: 'short' },
      text: "You can channel arcane energy: once per Short or Long Rest (twice from level 6, three times from 18), using your Wizard spell DC. Effects: Divine Arcana (Bonus Action: your next spell gets +2 to its attack roll or save DC) and your domain's level 2 Channel Divinity option, plus any later Channel Divinity options the domain grants you.",
    },
    {
      id: 'arcane-acolyte',
      name: 'Arcane Acolyte',
      level: 6,
      text: "You gain your domain's level 1 benefits, but not its armor or weapon training.",
    },
    {
      id: 'arcane-priest',
      name: 'Arcane Priest',
      level: 10,
      text: "You gain your domain's level 6 benefits.",
    },
    {
      id: 'arcane-high-priest',
      name: 'Arcane High Priest',
      level: 14,
      text: "You gain your domain's level 17 benefits.",
    },
  ],
};

const PART_C: SubclassDef[] = [
  cWarCelestial,
  cWarGenie,
  cWarGhostMachine,
  cWarHexblade,
  cWarLurker,
  cWarNobleGenie,
  cWarRavenQueen,
  cWarSeeker,
  cWarUndead,
  cWarUndyingLight,
  cWizArtificer,
  cWizInvention,
  cWizLoreMastery,
  cWizOnomancy,
  cWizScribes,
  cWizPsionics,
  cWizRunecrafter,
  cWizTechnomancy,
  cWizTheurgy,
];

/** 2014 subclass levels: shared Strixhaven features written at level 1 start at the class's own subclass level (Wizard 2). */
const SUB_LEVEL_2014: Record<string, number> = { wizard: 2, druid: 2 };
const atSubLevel = (sub: SubclassDef): SubclassDef => {
  const min = SUB_LEVEL_2014[sub.classId];
  return min ? { ...sub, features: sub.features.map((f) => (f.level < min ? { ...f, level: min } : f)) } : sub;
};

export const UA_SUBCLASSES_2014_2: SubclassDef[] = [...PART_A, ...PART_B, ...PART_C].map(atSubLevel);
