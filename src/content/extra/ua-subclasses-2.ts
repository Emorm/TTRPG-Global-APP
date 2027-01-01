/**
 * Unearthed Arcana playtest subclasses (latest version of each): Oathbreaker and Oath of the Spellguard
 * (Paladin), House Agent and Magic Stealer (Rogue), Ancestral, Defiled, Demonic and Faerzress Sorcery
 * (Sorcerer), Hexblade, Sorcerer-King and Primordial Patrons (Warlock) and the Imaskarcanist (Wizard).
 * Text is our own summary.
 */
import type { FeatureDef, OptionDef, SubclassDef } from '../types';

/** Hidden subclass-spell feature granting a later batch of always-prepared spells. */
const laterSpells = (sub: string, name: string, level: number, names: string, ids: string[]): FeatureDef => ({
  id: `${sub}-spells-${level}`,
  name,
  level,
  hidden: true,
  text: `${names} ${ids.length === 1 ? 'is' : 'are'} always prepared.`,
  grants: { spells: ids.map((id) => ({ id })) },
});

const spellIds = (ids: string[]) => ids.map((id) => ({ id }));

export const oathbreaker: SubclassDef = {
  id: 'oathbreaker',
  classId: 'paladin',
  name: 'Oathbreaker',
  source: 'ua',
  summary: 'A fallen paladin who trades their oath for dark power: undead servants, terror and necrotic fury. (UA: Subclasses Update)',
  features: [
    {
      id: 'oathbreaker-spells-3',
      name: 'Oathbreaker Spells',
      level: 3,
      text: 'You always have these spells prepared. Paladin 3: Hellish Rebuke, Witch Bolt. 5: Crown of Madness, Darkness. 9: Fear, Summon Undead. 13: Blight, Phantasmal Killer. 17: Contagion, Steel Wind Strike.',
      grants: { spells: spellIds(['hellish-rebuke', 'witch-bolt']) },
    },
    laterSpells('oathbreaker', 'Oathbreaker Spells', 5, 'Crown of Madness and Darkness', ['crown-of-madness', 'darkness']),
    laterSpells('oathbreaker', 'Oathbreaker Spells', 9, 'Fear and Summon Undead', ['fear', 'summon-undead']),
    laterSpells('oathbreaker', 'Oathbreaker Spells', 13, 'Blight and Phantasmal Killer', ['blight', 'phantasmal-killer']),
    laterSpells('oathbreaker', 'Oathbreaker Spells', 17, 'Contagion and Steel Wind Strike', ['contagion', 'steel-wind-strike']),
    {
      id: 'conjure-undead',
      name: 'Conjure Undead',
      level: 3,
      activation: 'bonus',
      text: 'Spend a Channel Divinity use to raise Skeletons or Zombies (your pick for each) equal to half your CHA modifier, rounded up (min 1), in unoccupied spaces within 30 feet. They are your allies for 1 minute, act right after you on your Initiative and follow your spoken commands (no action); without orders they Dodge and avoid danger. Then they crumble to ash.',
    },
    {
      id: 'dreadful-aspect',
      name: 'Dreadful Aspect',
      level: 3,
      text: 'Right after you cast Divine Smite, you can spend a Channel Divinity use: creatures of your choice in a 30-foot Emanation make a WIS save or are Frightened for 1 minute, repeating the save at the end of each of their turns.',
    },
    {
      id: 'aura-of-hate',
      name: 'Aura of Hate',
      level: 7,
      grants: { mods: [{ target: 'damage', value: 'mod:cha', weapon: 'melee', min: 0, damageType: 'necrotic' }] },
      text: 'When you, or an allied Fiend or Undead inside your Aura of Protection, hit with a melee attack, it deals extra Necrotic damage equal to your CHA modifier.',
    },
    {
      id: 'supernatural-resistance',
      name: 'Supernatural Resistance',
      level: 15,
      text: 'You have Resistance to Bludgeoning, Piercing and Slashing damage.',
      grants: { resistances: ['bludgeoning', 'piercing', 'slashing'] },
    },
    {
      id: 'dread-lord',
      name: 'Dread Lord',
      level: 20,
      activation: 'bonus',
      uses: { count: 1, recharge: 'long' },
      roll: { dice: '3d10+{mod:cha}', kind: 'damage', label: 'Necrotic (melee spell attack)' },
      text: 'For 10 minutes your Aura of Protection fills with magical Darkness that you and your allies can see through. A Frightened creature starting its turn in it takes 4d10 Psychic damage, and as a Bonus Action you can make a melee spell attack against a creature in it for 3d10 + CHA modifier Necrotic damage. Expend a level 5 spell slot (no action) to regain the use.',
    },
  ],
};

export const oathOfTheSpellguard: SubclassDef = {
  id: 'spellguard',
  classId: 'paladin',
  name: 'Oath of the Spellguard',
  source: 'ua',
  summary: 'A sworn bodyguard against magic: protect a bonded ally, strike at casters and break their spells. (UA: Mystic Subclasses)',
  features: [
    {
      id: 'spellguard-spells-3',
      name: 'Oath of the Spellguard Spells',
      level: 3,
      text: 'You always have these spells prepared. Paladin 3: Detect Magic, Shield. 5: See Invisibility, Silence. 9: Counterspell, Dispel Magic. 13: Freedom of Movement, Resilient Sphere. 17: Circle of Power, Hallow.',
      grants: { spells: spellIds(['detect-magic', 'shield']) },
    },
    laterSpells('spellguard', 'Oath of the Spellguard Spells', 5, 'See Invisibility and Silence', ['see-invisibility', 'silence']),
    laterSpells('spellguard', 'Oath of the Spellguard Spells', 9, 'Counterspell and Dispel Magic', ['counterspell', 'dispel-magic']),
    laterSpells('spellguard', 'Oath of the Spellguard Spells', 13, 'Freedom of Movement and Resilient Sphere', ['freedom-of-movement', 'resilient-sphere']),
    laterSpells('spellguard', 'Oath of the Spellguard Spells', 17, 'Circle of Power and Hallow', ['circle-of-power', 'hallow']),
    {
      id: 'guardian-bond',
      name: 'Guardian Bond',
      level: 3,
      activation: 'action',
      text: 'Magic action, spend a Channel Divinity use: bond with a willing creature within 5 feet for 1 hour (ends early if you fall Unconscious, make a new bond or end it). When the bonded creature is hit by an attack roll while within your reach, you can take a Reaction to add your CHA modifier (min +1) to its AC, possibly turning the hit into a miss.',
    },
    {
      id: 'spellguard-strike',
      name: 'Spellguard Strike',
      level: 3,
      activation: 'reaction',
      text: 'When a creature within your reach casts a spell with a Verbal, Somatic or Material component, you can make a melee attack against it with a weapon or Unarmed Strike.',
    },
    {
      id: 'aura-of-concentration',
      name: 'Aura of Concentration',
      level: 7,
      grants: { mods: [{ target: 'concentration', value: 0, advantage: true, when: 'notIncapacitated' }] },
      text: 'You and your allies in your Aura of Protection have Advantage on CON saves to keep Concentration.',
    },
    {
      id: 'spell-breaking-blade',
      name: 'Spell-Breaking Blade',
      level: 15,
      text: 'When your Spellguard Strike hits, you can cast Counterspell as part of the same Reaction. If a Counterspell you cast with a slot fails to stop the spell, the slot is not spent.',
    },
    {
      id: 'eternal-spellguard',
      name: 'Eternal Spellguard',
      level: 20,
      activation: 'bonus',
      uses: { count: 1, recharge: 'long' },
      text: 'Empower your Aura of Protection for 1 minute: your bonded creature in it has Resistance to all damage, you and allies in it have Advantage on saves against spells, and spell attack rolls against you and them have Disadvantage. Expend a level 5 spell slot (no action) to regain the use.',
    },
  ],
};

export const houseAgent: SubclassDef = {
  id: 'house-agent',
  classId: 'rogue',
  name: 'House Agent',
  source: 'ua',
  summary: 'A spy for a noble house or faction: an insignia with charm magic, a spider familiar and treacherous strikes. (UA: Underdark Options)',
  features: [
    {
      id: 'house-insignia',
      name: 'House Insignia',
      level: 3,
      text: "Your sponsor's brooch or coin is your focus for these spells, cast with CHA. You know Friends and can cast Find Familiar only as a Ritual (first casting's component is free; the familiar must be a Spider). You learn Charm Person (Rogue 3), Suggestion (5) and Hypnotic Pattern (9); each can be cast once per Long Rest this way. A lost insignia is replaced when you finish a Long Rest.",
      grants: { spells: [{ id: 'friends', ability: 'cha' }, { id: 'find-familiar', ability: 'cha' }, { id: 'charm-person', ability: 'cha' }] },
    },
    {
      id: 'house-insignia-5',
      name: 'House Insignia',
      level: 5,
      hidden: true,
      text: 'You learn Suggestion as an insignia spell.',
      grants: { spells: [{ id: 'suggestion', ability: 'cha' }] },
    },
    {
      id: 'house-insignia-9',
      name: 'House Insignia',
      level: 9,
      hidden: true,
      text: 'You learn Hypnotic Pattern as an insignia spell.',
      grants: { spells: [{ id: 'hypnotic-pattern', ability: 'cha' }] },
    },
    {
      id: 'charming-presence',
      name: 'Charming Presence',
      level: 3,
      text: 'You can take the Influence action as a Bonus Action, and you gain proficiency in one of Deception, Intimidation, Performance or Persuasion.',
      choices: [{ id: 'skill', kind: 'skill', count: 1, from: ['deception', 'intimidation', 'performance', 'persuasion'] }],
    },
    {
      id: 'backstab',
      name: 'Backstab',
      level: 9,
      text: 'You have Advantage on attacks against creatures within 5 feet that are Friendly to you or Charmed. New Cunning Strike, Stunning Betrayal (4d6): a target that was Friendly or Charmed when hit is Stunned until the start of your next turn.',
    },
    {
      id: 'infiltration-partner',
      name: 'Infiltration Partner',
      level: 13,
      text: 'Your familiar gains Darkvision 120 ft. and Truesight 30 ft. When you cast Find Familiar, or finish a Short or Long Rest with a familiar, you can give it Temporary HP equal to your Rogue level.',
    },
    {
      id: 'silver-tongue',
      name: 'Silver Tongue',
      level: 13,
      text: "A Hostile creature's attitude doesn't give you Disadvantage on CHA checks to influence it.",
    },
    {
      id: 'subtle-manipulator',
      name: 'Subtle Manipulator',
      level: 17,
      text: 'New Cunning Strike, Confound (5d6): the target makes a WIS save against your spell save DC or is Charmed for 1 minute, repeating the save whenever it takes damage. You can cast Friends as a Bonus Action, and non-Humanoids or creatures you are fighting no longer succeed automatically. When your charm spells end, targets do not realize they were charmed.',
    },
  ],
};

export const magicStealer: SubclassDef = {
  id: 'magic-stealer',
  classId: 'rogue',
  name: 'Magic Stealer',
  source: 'ua',
  summary: 'A thief of spells who soaks up magic to power Sneak Attacks and sabotages enemy casters. (UA: Mystic Subclasses)',
  features: [
    {
      id: 'empower-sneak-attack',
      name: 'Empower Sneak Attack',
      level: 3,
      activation: 'reaction',
      uses: { count: 'mod:int', recharge: 'long' },
      text: 'Right after a creature you can see within 30 feet casts a level 1+ spell, absorb its energy: your next Sneak Attack hit before the end of your next turn deals extra Force damage of 1d6 per level of that spell.',
    },
    {
      id: 'drain-magic',
      name: 'Drain Magic',
      level: 3,
      activation: 'action',
      uses: { count: 1, recharge: 'short' },
      text: 'Magic action: touch a willing creature and end one level 1 or 2 spell on it; it regains one spent spell slot of level 2 or lower (its choice).',
    },
    {
      id: 'magical-sabotage',
      name: 'Magical Sabotage',
      level: 9,
      text: 'New Cunning Strike options. Spell Susceptibility (2d6): Disadvantage on its next save against a spell before the start of your next turn. Disrupt Spell (3d6): until the start of your next turn, each spell it casts fizzles on a failed INT save (action wasted, slot kept). Steal Resistance (2d6): pick a damage type it resists; it loses that Resistance and you gain it until the start of your next turn.',
    },
    {
      id: 'occult-shroud',
      name: 'Occult Shroud',
      level: 13,
      text: 'When you finish a Long Rest, you can cast Nondetection on yourself only, using INT, lasting 24 hours.',
    },
    {
      id: 'improved-drain-magic',
      name: 'Improved Drain Magic',
      level: 13,
      text: 'Drain Magic can be a Bonus Action, and it can also end one level 1-3 spell on the target, which then regains one spent slot of level 3 or lower.',
    },
    {
      id: 'eldritch-implosion',
      name: 'Eldritch Implosion',
      level: 17,
      text: 'When you use Empower Sneak Attack, the caster makes a CON save (DC 8 + DEX modifier + Proficiency Bonus). On a failure, its spell fizzles and it is Stunned until the start of its next turn.',
    },
  ],
};

export const ancestralSorcery: SubclassDef = {
  id: 'ancestral-sorcery',
  classId: 'sorcerer',
  name: 'Ancestral Sorcery',
  source: 'ua',
  summary: 'Magic inherited from a mighty ancestor: lore, a spectral visage, spell disruption and warding. (UA: Arcane Subclasses)',
  features: [
    {
      id: 'ancestral-sorcery-spells-3',
      name: 'Ancestral Spells',
      level: 3,
      text: "You always have these spells prepared. Sorcerer 3: Command, Guidance, Locate Object, Protection from Evil and Good, Resistance, Spiritual Weapon. 5: Magic Circle, Spirit Guardians. 7: Divination, Locate Creature. 9: Legend Lore, Yolande's Regal Presence.",
      grants: { spells: spellIds(['command', 'guidance', 'locate-object', 'protection-from-evil-and-good', 'resistance', 'spiritual-weapon']) },
    },
    laterSpells('ancestral-sorcery', 'Ancestral Spells', 5, 'Magic Circle and Spirit Guardians', ['magic-circle', 'spirit-guardians']),
    laterSpells('ancestral-sorcery', 'Ancestral Spells', 7, 'Divination and Locate Creature', ['divination', 'locate-creature']),
    laterSpells('ancestral-sorcery', 'Ancestral Spells', 9, "Legend Lore and Yolande's Regal Presence", ['legend-lore', 'yolandes-regal-presence']),
    {
      id: 'ancestors-lore',
      name: "Ancestor's Lore",
      level: 3,
      text: 'Add your CHA modifier (min +1) to INT checks, and gain proficiency in Arcana, History, Investigation, Nature or Religion.',
      choices: [{ id: 'skill', kind: 'skill', count: 1, from: ['arcana', 'history', 'investigation', 'nature', 'religion'] }],
    },
    {
      id: 'visage-of-the-ancestor',
      name: 'Visage of the Ancestor',
      level: 3,
      text: "While Innate Sorcery is active, your ancestor's form (as in life or a symbolic creature) hangs around you as a spectral haze. You have Advantage on ability checks made for the Influence action.",
    },
    {
      id: 'superior-spell-disruption',
      name: 'Superior Spell Disruption',
      level: 6,
      text: 'Counterspell and Dispel Magic are always prepared. While Innate Sorcery is active, you can cast each once per Long Rest without a slot: such a Counterspell gives the target Disadvantage on its CON save, and such a Dispel Magic gives you Advantage on checks to end spells.',
      grants: { spells: spellIds(['counterspell', 'dispel-magic']) },
    },
    {
      id: 'ancestral-majesty',
      name: 'Ancestral Majesty',
      level: 14,
      text: 'While Innate Sorcery is active, you have a 5-foot Emanation. When a creature you can see enters it or ends its turn there, you can force a CHA save (once per turn per creature); on a failure it is Prone or Frightened (your pick) until the end of your next turn.',
    },
    {
      id: 'steady-spellcaster',
      name: 'Steady Spellcaster',
      level: 14,
      text: "Taking damage can't break your Concentration on Sorcerer spells.",
    },
    {
      id: 'ancestors-ward',
      name: "Ancestor's Ward",
      level: 18,
      text: 'While Innate Sorcery is active, you have Advantage on saves against spells, and once per use of Innate Sorcery you can turn a failed save against a spell into a success.',
    },
  ],
};

export const defiledSorcery: SubclassDef = {
  id: 'defiled',
  classId: 'sorcerer',
  name: 'Defiled Sorcery',
  source: 'ua',
  summary: 'Sorcery fed by draining life from yourself, others and the land around you. (UA: Apocalyptic Subclasses)',
  features: [
    {
      id: 'defiled-spells-3',
      name: 'Defiler Spells',
      level: 3,
      text: 'You always have these spells prepared. Sorcerer 3: Blindness/Deafness, Inflict Wounds, Ray of Enfeeblement, Ray of Sickness. 5: Bestow Curse, Vampiric Touch. 7: Blight, Hallucinatory Terrain. 9: Antilife Shell, Contagion.',
      grants: { spells: spellIds(['blindness-deafness', 'inflict-wounds', 'ray-of-enfeeblement', 'ray-of-sickness']) },
    },
    laterSpells('defiled', 'Defiler Spells', 5, 'Bestow Curse and Vampiric Touch', ['bestow-curse', 'vampiric-touch']),
    laterSpells('defiled', 'Defiler Spells', 7, 'Blight and Hallucinatory Terrain', ['blight', 'hallucinatory-terrain']),
    laterSpells('defiled', 'Defiler Spells', 9, 'Antilife Shell and Contagion', ['antilife-shell', 'contagion']),
    {
      id: 'defile-and-empower',
      name: 'Defile and Empower',
      level: 3,
      text: "Once per turn, when you roll damage for a spell cast with a slot, spend Hit Point Dice up to half the slot's level (round up, min 1) and add the roll to one damage roll. Life Steal: instead, a creature you can see within 30 feet makes a CON save (Exhaustion-immune creatures succeed); on a failure you roll and spend its Hit Dice (up to half the slot level, round down, min 1). After a failed save, Life Steal returns on a Long Rest or for 3 Sorcery Points.",
    },
    {
      id: 'corrupted-caster',
      name: 'Corrupted Caster',
      level: 6,
      text: "When you turn Sorcery Points into a spell slot with a Bonus Action, gain Temporary HP equal to a roll of d6s equal to the slot's level; while they last, a creature hitting you with a melee attack takes your CHA modifier in Necrotic or Poison damage. Damage from your Sorcerer spells and features ignores Resistance to Necrotic and Poison.",
    },
    {
      id: 'withering-aura',
      name: 'Withering Aura',
      level: 14,
      text: 'While Innate Sorcery is active, a 15-foot Emanation surrounds you. When an enemy in it hits you with an attack roll, reduce the damage by your CHA modifier. When an enemy dies in it, regain 1d4 Sorcery Points (once per use of Innate Sorcery).',
    },
    {
      id: 'superior-defiler',
      name: 'Superior Defiler',
      level: 18,
      text: "You are immune to the Poisoned condition and to Exhaustion. Your Withering Aura grows to 30 feet, and enemies inside it can't regain Hit Points.",
      grants: { conditionImmunities: ['poisoned'] },
    },
  ],
};

export const demonicSorcery: SubclassDef = {
  id: 'demonic',
  classId: 'sorcerer',
  name: 'Demonic Sorcery',
  source: 'ua',
  summary: 'Abyssal power that tears open a rift to lash, terrify and confound your foes. (UA: Villainous Options Revisited)',
  features: [
    {
      id: 'demonic-spells-3',
      name: 'Demonic Spells',
      level: 3,
      text: 'You always have these spells prepared. Sorcerer 3: Bane, Dissonant Whispers, Spike Growth, Web. 5: Bestow Curse, Dispel Magic. 7: Giant Insect, Hallucinatory Terrain. 9: Contact Other Plane, Modify Memory.',
      grants: { spells: spellIds(['bane', 'dissonant-whispers', 'spike-growth', 'web']) },
    },
    laterSpells('demonic', 'Demonic Spells', 5, 'Bestow Curse and Dispel Magic', ['bestow-curse', 'dispel-magic']),
    laterSpells('demonic', 'Demonic Spells', 7, 'Giant Insect and Hallucinatory Terrain', ['giant-insect', 'hallucinatory-terrain']),
    laterSpells('demonic', 'Demonic Spells', 9, 'Contact Other Plane and Modify Memory', ['contact-other-plane', 'modify-memory']),
    {
      id: 'abyssal-rupture',
      name: 'Abyssal Rupture',
      level: 3,
      activation: 'bonus',
      roll: { dice: '1d8', kind: 'damage', label: 'Slashing (Demonic Lash)' },
      text: 'Using Innate Sorcery opens a 10-foot-radius Sphere on a point within 30 feet; you can shift it up to 30 feet at the start of each turn. When you activate Innate Sorcery, and as a Bonus Action while it lasts, pick one: Demonic Lash (melee spell attack on a target within 5 feet of the rupture for 1d8 Slashing, pulling a Large or smaller target 10 feet toward the center) or Terrifying Screams (creatures in it make a WIS save or take 1d4 Psychic damage).',
    },
    {
      id: 'abyssal-realm',
      name: 'Abyssal Realm',
      level: 6,
      text: "When you spend 1+ Sorcery Point as part of a Magic action or Bonus Action, fill a 10-foot Emanation or your rupture with one effect (spell save DC). Gaping Maw's Frenzy: failed CHA save forces a creature to move as far as it can in a direction you choose at the start of its next turn. Maze of Azzatar: failed INT save means you count as Invisible to it until the start of your next turn. Slime Pits' Haze: failed CON save leaves it Charmed or Poisoned until the start of your next turn.",
    },
    {
      id: 'abyssal-conduit',
      name: 'Abyssal Conduit',
      level: 14,
      text: 'Your rupture becomes a 30-foot-radius Sphere that is Difficult Terrain for enemies. Summon Fiend is always prepared; you can cast it without Concentration (1 minute, Demon only), and the fiend has Advantage on attacks inside your rupture.',
      grants: { spells: spellIds(['summon-fiend']) },
    },
    {
      id: 'abyssal-explosion',
      name: 'Abyssal Explosion',
      level: 18,
      activation: 'action',
      uses: { count: 1, recharge: 'long' },
      roll: { dice: '8d6', kind: 'damage', label: 'Force' },
      text: 'Magic action: creatures in a 30-foot-radius Sphere make a CON save; on a failure non-Fiends take 8d6 Force damage and each is Incapacitated until the start of your next turn. Spend 7 Sorcery Points (no action) to regain the use.',
    },
  ],
};

export const faerzressSorcery: SubclassDef = {
  id: 'faerzress',
  classId: 'sorcerer',
  name: 'Faerzress Sorcery',
  source: 'ua',
  setting: 'forgottenRealms',
  summary: 'Your body hums with the Underdark radiation that blocks divination and warps teleportation. (UA: Underdark Options 2)',
  features: [
    {
      id: 'faerzress-spells-3',
      name: 'Faerzress Spells',
      level: 3,
      text: 'You always have these spells prepared. Sorcerer 3: Faerie Fire, Magic Weapon, Misty Step, Witch Bolt. 5: Nondetection, Sending. 7: Arcane Eye, Stone Shape. 9: Passwall, Scrying.',
      grants: { spells: spellIds(['faerie-fire', 'magic-weapon', 'misty-step', 'witch-bolt']) },
    },
    laterSpells('faerzress', 'Faerzress Spells', 5, 'Nondetection and Sending', ['nondetection', 'sending']),
    laterSpells('faerzress', 'Faerzress Spells', 7, 'Arcane Eye and Stone Shape', ['arcane-eye', 'stone-shape']),
    laterSpells('faerzress', 'Faerzress Spells', 9, 'Passwall and Scrying', ['passwall', 'scrying']),
    {
      id: 'faerzress-zone',
      name: 'Faerzress Zone',
      level: 3,
      activation: 'action',
      text: 'Magic action, 3 Sorcery Points: fill up to a 40-foot Cube within 120 feet with faerzress for 24 hours (permanent if renewed daily for a year). Inside, creatures auto-succeed on saves against Divination, scrying sensors cannot enter, teleports of 1 mile or more cannot go in or out, and the area is Dim Light in which Darkvision sees color and gives Advantage on sight-based WIS (Perception) checks.',
    },
    {
      id: 'immunity-to-faerzress',
      name: 'Immunity to Faerzress',
      level: 3,
      text: "Faerzress doesn't hinder you: creatures in it don't auto-succeed against your Divination spells, your spell sensors can enter it, and you and creatures you teleport can teleport in or out at any distance.",
    },
    {
      id: 'faerzress-affinity',
      name: 'Faerzress Affinity',
      level: 6,
      text: 'You gain Resistance to Lightning damage and Darkvision 60 ft. (or +30 ft. if you already have it), which sees color, and Advantage on WIS (Perception) checks to see in Dim Light or Darkness. Allies within 30 feet share your Immunity to Faerzress.',
      grants: { resistances: ['lightning'], darkvision: 60 },
    },
    {
      id: 'faerzress-spell',
      name: 'Faerzress Spell',
      level: 14,
      text: "When creatures fail a save against your spell, spend 1 Sorcery Point to lace one of them with faerzress for 1 minute: it can't teleport or cast Divination spells and has Disadvantage on saves against Divination.",
    },
    {
      id: 'faerzress-step',
      name: 'Faerzress Step',
      level: 14,
      uses: { count: 1, recharge: 'long' },
      text: 'Teleport is always prepared, and you can cast it once without a slot. When you roll for its outcome, you can pick any result allowed by your familiarity with the destination.',
      grants: { spells: spellIds(['teleport']) },
    },
    {
      id: 'faerzress-form',
      name: 'Faerzress Form',
      level: 18,
      uses: { count: 1, recharge: 'long' },
      text: 'When you use Innate Sorcery, become living faerzress for 1 minute: immune to Grappled, Paralyzed, Petrified, Poisoned, Prone and Restrained; Resistance to all damage but Force and Psychic; Fly Speed equal to your Speed (hover); move through creatures and objects as Difficult Terrain (1d10 Force if you end a turn inside an object). Spend 7 Sorcery Points (no action) to regain the use.',
    },
  ],
};

export const hexbladePatron: SubclassDef = {
  id: 'hexblade',
  classId: 'warlock',
  name: 'Hexblade Patron',
  source: 'ua',
  summary: 'A pact with a sentient weapon of the Shadowfell: a potent curse, unbreakable focus and armored hexes. (UA: Arcane Subclasses)',
  features: [
    {
      id: 'hexblade-spells-3',
      name: 'Hexblade Spells',
      level: 3,
      text: 'You always have these spells prepared. Warlock 3: Arcane Vigor, Hex, Shield, Wrathful Smite. 5: Bestow Curse, Conjure Barrage. 7: Freedom of Movement, Staggering Smite. 9: Animate Objects, Steel Wind Strike.',
      grants: { spells: spellIds(['arcane-vigor', 'hex', 'shield', 'wrathful-smite']) },
    },
    laterSpells('hexblade', 'Hexblade Spells', 5, 'Bestow Curse and Conjure Barrage', ['bestow-curse', 'conjure-barrage']),
    laterSpells('hexblade', 'Hexblade Spells', 7, 'Freedom of Movement and Staggering Smite', ['freedom-of-movement', 'staggering-smite']),
    laterSpells('hexblade', 'Hexblade Spells', 9, 'Animate Objects and Steel Wind Strike', ['animate-objects', 'steel-wind-strike']),
    {
      id: 'hexblades-curse',
      name: "Hexblade's Curse",
      level: 3,
      activation: 'bonus',
      uses: { count: 'mod:cha', recharge: 'long', shortRest: 1, shortRestFrom: 14 },
      roll: { dice: '1d8+{mod:cha}', kind: 'heal', label: 'When the cursed target drops to 0 HP' },
      text: 'Curse a creature you can see within 30 feet for 1 minute (or as part of casting a slot spell that curses, lasting the longer duration). When it drops to 0 HP you regain 1d8 + CHA modifier HP. While unarmored and without a Shield, you have +2 AC within 10 feet of it.',
    },
    {
      id: 'unyielding-will',
      name: 'Unyielding Will',
      level: 3,
      roll: { dice: '2d6', kind: 'damage', label: 'Necrotic, 10-foot Emanation' },
      text: 'When you succeed on a Concentration save, creatures of your choice in a 10-foot Emanation take 2d6 Necrotic damage (once per round, until the start of your next turn). Once per Long Rest, you can turn a failed Concentration save into a success and gain 1d10 + Warlock level Temporary HP (see Unyielding Will: Failed Save).',
    },
    {
      id: 'unyielding-will-save',
      name: 'Unyielding Will: Failed Save',
      level: 3,
      uses: { count: 1, recharge: 'long' },
      roll: { dice: '1d10+{level}', kind: 'temp' },
      text: 'Once per Long Rest, turn a failed Concentration save into a success and gain 1d10 + Warlock level Temporary HP.',
    },
    {
      id: 'malign-brutality',
      name: 'Malign Brutality',
      level: 6,
      text: 'After casting a level 1+ spell with a casting time of an action, you can make one weapon attack as a Bonus Action. Hitting the cursed target gives it Disadvantage on its next save before the start of your next turn. When the cursed target ends its turn 30+ feet away, you can move up to your Speed straight toward it.',
    },
    {
      id: 'armor-of-hexes',
      name: 'Armor of Hexes',
      level: 10,
      activation: 'reaction',
      roll: { dice: '{level}', kind: 'other', label: 'Damage reduced' },
      text: 'When the cursed target damages you, reduce the damage by your Warlock level.',
    },
    {
      id: 'masterful-hex',
      name: 'Masterful Hex',
      level: 14,
      uses: { count: 1, recharge: 'long' },
      roll: { dice: '3d6', kind: 'damage', label: 'Necrotic, Psychic or Radiant' },
      text: 'Attacks against the cursed target crit on 19-20. Once per Long Rest, when you damage it the curse explodes: it and creatures of your choice within 30 feet take 3d6 Necrotic, Psychic or Radiant damage and lose 10 feet of Speed until the start of your next turn. Expend a Pact Magic slot (no action) to regain the use. You regain one use of the curse on a Short Rest or when you use Magical Cunning.',
    },
  ],
};

export const sorcererKingPatron: SubclassDef = {
  id: 'sorcerer-king',
  classId: 'warlock',
  name: 'Sorcerer-King Patron',
  source: 'ua',
  summary: 'A pact with a tyrant of a ruined world: psionic commands, rallying edicts and vengeful rebukes. (UA: Apocalyptic Subclasses)',
  features: [
    {
      id: 'sorcerer-king-spells-3',
      name: 'Sorcerer-King Spells',
      level: 3,
      text: 'You always have these spells prepared and can cast them without Verbal or Material components (except consumed or priced materials). Warlock 3: Command, Compelled Duel, Hold Person, Mind Spike, Wrathful Smite. 5: Fear, Sending. 7: Compulsion, Staggering Smite. 9: Dominate Person, Synaptic Static.',
      grants: { spells: spellIds(['command', 'compelled-duel', 'hold-person', 'mind-spike', 'wrathful-smite']) },
    },
    laterSpells('sorcerer-king', 'Sorcerer-King Spells', 5, 'Fear and Sending', ['fear', 'sending']),
    laterSpells('sorcerer-king', 'Sorcerer-King Spells', 7, 'Compulsion and Staggering Smite', ['compulsion', 'staggering-smite']),
    laterSpells('sorcerer-king', 'Sorcerer-King Spells', 9, 'Dominate Person and Synaptic Static', ['dominate-person', 'synaptic-static']),
    {
      id: 'tyrants-herald',
      name: "Tyrant's Herald",
      level: 3,
      uses: { count: 'mod:cha', recharge: 'long' },
      activation: 'bonus',
      text: 'You gain proficiency and Expertise in Intimidation. You can cast Command as a Bonus Action without a spell slot.',
      grants: { skills: ['intimidation'], expertise: ['intimidation'], spells: [{ id: 'command', free: 'feature' }] },
    },
    {
      id: 'decisive-edict',
      name: 'Decisive Edict',
      level: 6,
      uses: { count: 1, recharge: 'short' },
      text: 'When you cast a spell with a Pact Magic slot, pick an effect for each creature you can see in a 30-foot Emanation: Marshal (Advantage on attacks until the end of its next turn) or Oppress (WIS save or Frightened until the end of its next turn). Magical Cunning also restores the use.',
    },
    {
      id: 'vindictive-rebuke',
      name: 'Vindictive Rebuke',
      level: 10,
      activation: 'reaction',
      uses: { count: 'mod:cha', recharge: 'long' },
      roll: { dice: '{level}', kind: 'damage', label: 'Psychic, if the reroll misses' },
      text: 'When an enemy hits you with an attack roll, it must reroll the d20 and use the new roll; if that makes it miss, it takes Psychic damage equal to your Warlock level.',
    },
    {
      id: 'absolute-tyranny',
      name: 'Absolute Tyranny',
      level: 14,
      text: 'Your Command can target one extra creature in range, and creatures Frightened of you automatically fail their saves against it.',
    },
  ],
};

const primordialElement = (
  id: string,
  name: string,
  damage: 'Thunder' | 'Acid' | 'Fire' | 'Cold',
  spells: [string, string[]][],
): OptionDef => ({
  id,
  name,
  text: `Your node and Primeval Protection use ${damage} damage. Extra spells always prepared: ${spells.map(([lvl, ids]) => `Warlock ${lvl}: ${ids.join(', ')}`).join('; ')}.`,
  grants: { spells: spellIds(spells[0][1]) },
  features: [
    ...spells.slice(1).map(([lvl, ids]) => ({
      id: `primordial-${id}-spells-${lvl}`,
      name: 'Elemental Spells',
      level: Number(lvl),
      hidden: true,
      text: 'More element spells are always prepared.',
      grants: { spells: spellIds(ids) },
    })),
    // Primeval Protection (level 10): Resistance to the element's damage type.
    { id: `primordial-${id}-protection`, name: 'Primeval Protection', level: 10, hidden: true, text: `Resistance to ${damage} damage.`, grants: { resistances: [damage.toLowerCase() as 'thunder' | 'acid' | 'fire' | 'cold'] } },
  ],
});

export const primordialPatron: SubclassDef = {
  id: 'primordial',
  classId: 'warlock',
  name: 'Primordial Patron',
  source: 'ua',
  summary: 'A pact with an elemental prince or primordial: a damaging elemental node you can fight and teleport inside. (UA: Villainous Options 2)',
  features: [
    {
      id: 'primordial-spells-3',
      name: 'Elemental Spells',
      level: 3,
      text: 'You always have these spells prepared, plus those of your element. Warlock 3: Chromatic Orb, Darkvision. 5: Elemental Weapon. 7: Summon Elemental (of your element). 9: Commune with Nature. Choose an element (you can change element and patron whenever you gain a level).',
      grants: { spells: spellIds(['chromatic-orb', 'darkvision']) },
      choices: [
        {
          id: 'element',
          kind: 'option',
          count: 1,
          options: [
            primordialElement('air', 'Air', 'Thunder', [['3', ['feather-fall', 'shatter']], ['5', ['fly']], ['7', ['freedom-of-movement']], ['9', ['steel-wind-strike']]]),
            primordialElement('earth', 'Earth', 'Acid', [['3', ['entangle', 'knock']], ['5', ['plant-growth']], ['7', ['vitriolic-sphere']], ['9', ['wall-of-stone']]]),
            primordialElement('fire', 'Fire', 'Fire', [['3', ['burning-hands', 'heat-metal']], ['5', ['fireball']], ['7', ['wall-of-fire']], ['9', ['flame-strike']]]),
            primordialElement('water', 'Water', 'Cold', [['3', ['alter-self', 'ice-knife']], ['5', ['water-walk']], ['7', ['control-water']], ['9', ['cone-of-cold']]]),
          ],
        },
      ],
    },
    laterSpells('primordial', 'Elemental Spells', 5, 'Elemental Weapon', ['elemental-weapon']),
    laterSpells('primordial', 'Elemental Spells', 7, 'Summon Elemental', ['summon-elemental']),
    laterSpells('primordial', 'Elemental Spells', 9, 'Commune with Nature', ['commune-with-nature']),
    {
      id: 'elemental-node',
      name: 'Elemental Node',
      level: 3,
      activation: 'action',
      uses: { count: 1, recharge: 'short' },
      roll: { dice: '{at:3=1d6,6=2d6,14=3d6}', kind: 'damage', label: 'Your element' },
      text: 'Magic action: create a 5-foot-radius Sphere within 60 feet for 1 minute; move it 30 feet as a Bonus Action on later turns. Other creatures make a DEX save (once per turn) when it appears, moves onto them, or they enter or end their turn in it: 1d6 damage of your element, half on a success (2d6 at Warlock 6, 3d6 at 14). Expend a Pact Magic slot (no action) to regain the use.',
    },
    {
      id: 'elemental-haven',
      name: 'Elemental Haven',
      level: 6,
      uses: { count: 'mod:cha', recharge: 'long' },
      activation: 'bonus',
      text: 'While inside your node, add your CHA modifier (min +1) to your AC. As a Bonus Action, teleport into your node or the nearest free space within 5 feet of it.',
    },
    {
      id: 'elemental-haven-node',
      name: 'Elemental Haven: In Your Node',
      level: 6,
      text: 'Switch this on while you stand inside your Elemental Node: your AC goes up by your CHA modifier (min +1). Switch it off when you leave.',
    },
    {
      id: 'primeval-protection',
      name: 'Primeval Protection',
      level: 10,
      text: "You have Resistance to your element's damage type, and Immunity to it while inside your node. The node becomes a 10-foot-radius Sphere.",
    },
    {
      id: 'elemental-harbinger',
      name: 'Elemental Harbinger',
      level: 14,
      uses: { count: 1, recharge: 'long' },
      roll: { dice: '2d4', kind: 'other', label: 'Long Rests before you can call again' },
      text: "When you spend a Pact Magic slot while in your node, one creature within 30 feet of it makes a STR save or is pulled up to 15 feet toward its center. The node lasts up to 1 hour. Inside the node you can call on your patron as the Planar Ally spell does, without a slot; you then can't use this again until you finish 2d4 Long Rests (roll to lock it).",
    },
  ],
};

export const imaskarcanist: SubclassDef = {
  id: 'imaskarcanist',
  classId: 'wizard',
  name: 'Imaskarcanist',
  source: 'ua',
  setting: 'forgottenRealms',
  summary: 'A student of lost Imaskari Irradiance who turns spells radiant, empowers allies and curses foes with light. (UA: Underdark Options 3)',
  features: [
    {
      id: 'irradiance-adept',
      name: 'Irradiance Adept',
      level: 3,
      text: 'You can change Acid, Cold, Fire, Lightning, Poison or Thunder damage from your spells to Radiant. Dim Light your spells create is Bright Light instead.',
    },
    {
      id: 'irradiance-invigoration',
      name: 'Irradiance Invigoration',
      level: 3,
      activation: 'bonus',
      uses: { count: 'pb', recharge: 'long' },
      roll: { dice: '3d6+{mod:int}', kind: 'temp' },
      text: 'A willing creature you can see within 30 feet gains 3d6 + INT modifier Temporary HP. While they last, it sheds Bright Light in a 10-foot radius and, once per turn, its STR-based hits deal extra Radiant damage equal to your INT modifier.',
    },
    {
      id: 'explosive-irradiance',
      name: 'Explosive Irradiance',
      level: 6,
      activation: 'reaction',
      uses: { count: 1, recharge: 'short' },
      roll: { dice: '{at:6=3d6,8=4d6,10=5d6,12=6d6,14=7d6,16=8d6,18=9d6,20=10d6}', kind: 'damage', label: 'Radiant' },
      text: 'When a creature you can see within 60 feet drops to 0 HP, it bursts: creatures in a 10-foot Emanation from it make a CON save or take Radiant damage equal to a roll of d6s numbering half your Wizard level.',
    },
    {
      id: 'secrets-of-deep-imaskar',
      name: 'Secrets of Deep Imaskar',
      level: 10,
      text: 'Glyph of Warding is always prepared; once per Long Rest cast it without a slot or Material components at your highest slot level (this ends your previous such glyph). Once per Long Rest, attune to a magic item as a Magic action. Your spells ignore Radiant Resistance, and you have Resistance to Radiant damage.',
      grants: { spells: spellIds(['glyph-of-warding']), resistances: ['radiant'] },
    },
    {
      id: 'doom-of-irradiance',
      name: 'Doom of Irradiance',
      level: 14,
      activation: 'reaction',
      uses: { count: 1, recharge: 'long' },
      text: "When your spell deals Radiant damage to a creature, it makes a CON save (a success doesn't spend the use). On a failure it is cursed: Poisoned, attacks against it have Advantage, it glows in a 20-foot radius and can't be Invisible, and it takes Radiant damage equal to your Wizard level at the start of each turn. It repeats the save at the end of each turn. Expend a level 6+ slot (no action) to regain the use.",
    },
  ],
};

export const UA_SUBCLASSES_2: SubclassDef[] = [
  oathbreaker,
  oathOfTheSpellguard,
  houseAgent,
  magicStealer,
  ancestralSorcery,
  defiledSorcery,
  demonicSorcery,
  faerzressSorcery,
  hexbladePatron,
  sorcererKingPatron,
  primordialPatron,
  imaskarcanist,
];
