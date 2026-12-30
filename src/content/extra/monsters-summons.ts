import type { BeastDef } from '../types';

/**
 * Creatures that spells call from a list: Summon Greater/Lesser Demons, Infernal Calling,
 * Conjure Elemental / Minor Elementals / Celestial / Fey / Woodland Beings (2014), Animate Dead,
 * Create Undead, Danse Macabre, Finger of Death and Find Greater Steed. Numbers follow the 2024
 * Monster Manual (many are also in SRD 5.2.1); every text is a short summary in our own words.
 * Creatures already in the Beast files (Imp, Quasit, Skeleton, Sprite, Dire Wolf, Rhinoceros,
 * Saber-Toothed Tiger…) are not repeated here.
 */
export const SUMMON_MONSTERS: BeastDef[] = [
  // ───────────────────────────── Demons ─────────────────────────────
  {
    id: 'manes', name: 'Manes', source: 'mm2024', size: 'small', type: 'Fiend', cr: 0.125, tags: ['demon'],
    ac: 9, hp: 9, hitDice: '2d6 + 2', speed: { walk: 20 },
    abilities: { str: 10, dex: 9, con: 13, int: 3, wis: 8, cha: 4 },
    senses: 'Darkvision 60 ft., Passive Perception 9', languages: "Understands Abyssal but can't speak", habitats: ['planar'],
    traits: [
      { name: 'Defenses', text: 'Resists Cold, Fire and Lightning; immune to Poison damage and to Charmed, Frightened and Poisoned.' },
    ],
    actions: [{ name: 'Claw', toHit: 2, damage: '2d4 Slashing', text: 'Melee, reach 5 ft.' }],
  },
  {
    id: 'dretch', name: 'Dretch', source: 'mm2024', size: 'small', type: 'Fiend', cr: 0.25, tags: ['demon'],
    ac: 11, hp: 18, hitDice: '4d6 + 4', speed: { walk: 20 },
    abilities: { str: 12, dex: 11, con: 12, int: 5, wis: 8, cha: 3 },
    senses: 'Darkvision 60 ft., Passive Perception 9', languages: 'Abyssal; telepathy 60 ft. (Abyssal speakers only)', habitats: ['planar'],
    traits: [{ name: 'Defenses', text: 'Resists Cold, Fire and Lightning; immune to Poison damage and Poisoned.' }],
    actions: [
      { name: 'Rend', toHit: 3, damage: '1d6 + 1 Slashing', text: 'Melee, reach 5 ft.' },
      {
        name: 'Fetid Cloud (1/Day)',
        text: 'Everyone in a 10-foot Emanation makes a DC 11 CON save. On a failure a target is Poisoned until the end of its next turn and, while Poisoned, can take an action or a Bonus Action but not both, and no Reactions.',
      },
    ],
  },
  {
    id: 'shadow-demon', name: 'Shadow Demon', source: 'mm2024', size: 'medium', type: 'Fiend', cr: 4, tags: ['demon'],
    ac: 14, hp: 66, hitDice: '12d8 + 12', speed: { walk: 30, fly: 30, hover: true },
    abilities: { str: 1, dex: 17, con: 12, int: 14, wis: 13, cha: 14 },
    saves: 'DEX +5, CHA +4', skills: 'Stealth +7',
    senses: 'Darkvision 120 ft., Passive Perception 11', languages: 'Abyssal; telepathy 120 ft.', habitats: ['planar'],
    traits: [
      {
        name: 'Defenses',
        text: 'Resists Acid, Bludgeoning, Cold, Fire, Lightning, Piercing, Slashing and Thunder; immune to Necrotic and Poison; Vulnerable to Radiant. Immune to Exhaustion, Grappled, Paralyzed, Petrified, Poisoned, Prone and Restrained.',
      },
      { name: 'Demonic Restoration', text: 'Killed outside the Abyss, it dissolves and re-forms at full Hit Points in the Abyss.' },
      { name: 'Incorporeal Movement', text: 'Moves through creatures and objects as Difficult Terrain; takes 1d10 Force damage if it ends its turn inside an object.' },
      { name: 'Light Sensitivity', text: 'Disadvantage on ability checks and attack rolls while in Bright Light.' },
    ],
    actions: [{ name: 'Umbral Claw', toHit: 5, damage: '3d8 + 3 Psychic', text: 'Melee, reach 5 ft.' }],
    bonusActions: [{ name: 'Shadow Stealth', text: 'Takes the Hide action while in Dim Light or Darkness.' }],
  },
  {
    id: 'barlgura', name: 'Barlgura', source: 'mm2024', size: 'large', type: 'Fiend', cr: 5, tags: ['demon'],
    ac: 15, hp: 85, hitDice: '10d10 + 30', speed: { walk: 40, climb: 40 },
    abilities: { str: 18, dex: 15, con: 16, int: 7, wis: 14, cha: 9 },
    saves: 'DEX +5, CON +6', skills: 'Perception +5, Stealth +5',
    senses: 'Blindsight 30 ft., Darkvision 120 ft., Passive Perception 15', languages: 'Abyssal; telepathy 120 ft.', habitats: ['planar'],
    traits: [
      { name: 'Defenses', text: 'Resists Cold, Fire and Lightning; immune to Poison damage and Poisoned.' },
      { name: 'Demonic Restoration', text: 'Killed outside the Abyss, it dissolves and re-forms at full Hit Points in the Abyss.' },
    ],
    actions: [
      { name: 'Multiattack', text: 'One Tormenting Bite and two Thrash attacks.' },
      { name: 'Tormenting Bite', toHit: 7, damage: '2d6 + 4 Piercing plus 2d12 Psychic', text: 'Melee, reach 5 ft.' },
      { name: 'Thrash', toHit: 7, damage: '1d10 + 4 Bludgeoning', text: 'Melee, reach 5 ft. A Large or smaller target falls Prone.' },
      {
        name: 'Spellcasting',
        text: 'WIS, save DC 13, no Material components. 2/day each: Disguise Self, Invisibility (self only). 1/day each: Entangle, Phantasmal Killer (as a level 6 spell).',
      },
    ],
    bonusActions: [{ name: 'Leap', text: 'Jumps up to 40 feet for 10 feet of movement.' }],
  },
  {
    id: 'chasme', name: 'Chasme', source: 'mm2024', size: 'large', type: 'Fiend', cr: 6, tags: ['demon'],
    ac: 15, hp: 78, hitDice: '12d10 + 12', speed: { walk: 20, fly: 60 },
    abilities: { str: 15, dex: 15, con: 12, int: 11, wis: 14, cha: 10 },
    saves: 'DEX +5, WIS +5', skills: 'Perception +5',
    senses: 'Blindsight 10 ft., Darkvision 120 ft., Passive Perception 15', languages: 'Abyssal; telepathy 120 ft.', habitats: ['planar'],
    traits: [
      { name: 'Defenses', text: 'Resists Cold, Fire and Lightning; immune to Poison damage and Poisoned.' },
      { name: 'Demonic Restoration', text: 'Killed outside the Abyss, it dissolves and re-forms at full Hit Points in the Abyss.' },
      { name: 'Magic Resistance', text: 'Advantage on saving throws against spells and other magical effects.' },
      { name: 'Spider Climb', text: 'Climbs difficult surfaces, even upside down on ceilings, without a check.' },
    ],
    actions: [
      {
        name: 'Proboscis', toHit: 5, damage: '4d6 + 2 Piercing plus 6d6 Necrotic',
        text: 'Melee, reach 5 ft. A creature\'s Hit Point maximum drops by the Necrotic damage taken.',
      },
    ],
    bonusActions: [
      {
        name: 'Drone',
        text: 'Everyone in a 30-foot Emanation (demons excepted) makes a DC 12 CON save or falls Unconscious, repeating the save each turn. It wakes after 10 minutes, on taking damage, or if doused with Holy Water. A creature that succeeds is immune to this Drone for 24 hours.',
      },
    ],
  },
  {
    id: 'vrock', name: 'Vrock', source: 'mm2024', size: 'large', type: 'Fiend', cr: 6, tags: ['demon'],
    ac: 15, hp: 152, hitDice: '16d10 + 64', speed: { walk: 40, fly: 60 },
    abilities: { str: 17, dex: 15, con: 18, int: 8, wis: 13, cha: 8 },
    saves: 'DEX +5, WIS +4, CHA +2',
    senses: 'Darkvision 120 ft., Passive Perception 11', languages: 'Abyssal; telepathy 120 ft.', habitats: ['planar'],
    traits: [
      { name: 'Defenses', text: 'Resists Cold, Fire and Lightning; immune to Poison damage and Poisoned.' },
      { name: 'Demonic Restoration', text: 'Killed outside the Abyss, it dissolves and re-forms at full Hit Points in the Abyss.' },
      { name: 'Magic Resistance', text: 'Advantage on saving throws against spells and other magical effects.' },
    ],
    actions: [
      { name: 'Multiattack', text: 'Two Shred attacks.' },
      { name: 'Shred', toHit: 6, damage: '2d6 + 3 Piercing plus 3d6 Poison', text: 'Melee, reach 5 ft.' },
      {
        name: 'Spores (Recharge 6)',
        text: 'Everyone in a 20-foot Emanation makes a DC 15 CON save or is Poisoned, taking 1d10 Poison damage at the start of each of its turns; it repeats the save each turn. Holy Water ends it.',
      },
      {
        name: 'Stunning Screech (1/Day)',
        text: 'Everyone in a 20-foot Emanation (demons excepted) makes a DC 15 CON save or takes 3d6 Thunder damage and is Stunned until the end of the vrock\'s next turn.',
      },
    ],
  },
  {
    id: 'hezrou', name: 'Hezrou', source: 'mm2024', size: 'large', type: 'Fiend', cr: 8, tags: ['demon'],
    ac: 18, hp: 157, hitDice: '15d10 + 75', speed: { walk: 30 },
    abilities: { str: 19, dex: 17, con: 20, int: 5, wis: 12, cha: 13 },
    saves: 'STR +7, CON +8, WIS +4',
    senses: 'Darkvision 120 ft., Passive Perception 11', languages: 'Abyssal; telepathy 120 ft.', habitats: ['planar'],
    traits: [
      { name: 'Defenses', text: 'Resists Cold, Fire and Lightning; immune to Poison damage and Poisoned.' },
      { name: 'Demonic Restoration', text: 'Killed outside the Abyss, it dissolves and re-forms at full Hit Points in the Abyss.' },
      { name: 'Magic Resistance', text: 'Advantage on saving throws against spells and other magical effects.' },
      { name: 'Stench', text: 'A creature starting its turn within 10 feet makes a DC 16 CON save or is Poisoned until the start of its next turn.' },
    ],
    actions: [
      { name: 'Multiattack', text: 'Three Rend attacks.' },
      { name: 'Rend', toHit: 7, damage: '1d4 + 4 Slashing plus 2d8 Poison', text: 'Melee, reach 5 ft.' },
    ],
    bonusActions: [{ name: 'Leap', text: 'Jumps up to 30 feet for 10 feet of movement.' }],
  },
  {
    id: 'glabrezu', name: 'Glabrezu', source: 'mm2024', size: 'large', type: 'Fiend', cr: 9, tags: ['demon'],
    ac: 17, hp: 189, hitDice: '18d10 + 90', speed: { walk: 40 },
    abilities: { str: 20, dex: 15, con: 21, int: 19, wis: 17, cha: 16 },
    saves: 'STR +9, CON +9, WIS +7, CHA +7', skills: 'Deception +7, Perception +7',
    senses: 'Truesight 120 ft., Passive Perception 17', languages: 'Abyssal; telepathy 120 ft.', habitats: ['planar'],
    traits: [
      { name: 'Defenses', text: 'Resists Cold, Fire and Lightning; immune to Poison damage and Poisoned.' },
      { name: 'Demonic Restoration', text: 'Killed outside the Abyss, it dissolves and re-forms at full Hit Points in the Abyss.' },
      { name: 'Magic Resistance', text: 'Advantage on saving throws against spells and other magical effects.' },
    ],
    actions: [
      { name: 'Multiattack', text: 'Two Pincer attacks, then Pummel or Spellcasting.' },
      {
        name: 'Pincer', toHit: 9, damage: '2d10 + 5 Slashing',
        text: 'Melee, reach 10 ft. A Medium or smaller target is Grappled (escape DC 15) by one of its two pincers.',
      },
      { name: 'Pummel', damage: '3d6 + 5 Bludgeoning', text: 'A creature it is grappling makes a DC 17 DEX save: full damage on a failure, half on a success.' },
      {
        name: 'Spellcasting',
        text: 'INT, save DC 16, no Material components. At will: Darkness, Detect Magic, Dispel Magic. 1/day each: Confusion, Fly, Power Word Stun.',
      },
    ],
  },
  {
    id: 'yochlol', name: 'Yochlol', source: 'mm2024', size: 'medium', type: 'Fiend', cr: 10, tags: ['demon'],
    ac: 15, hp: 153, hitDice: '18d8 + 72', speed: { walk: 30, climb: 30 },
    abilities: { str: 15, dex: 19, con: 18, int: 13, wis: 15, cha: 17 },
    saves: 'DEX +8, INT +5, WIS +6, CHA +7', skills: 'Deception +11, Insight +6',
    senses: 'Darkvision 120 ft., Passive Perception 12', languages: 'Abyssal, Elvish, Undercommon', habitats: ['planar', 'underdark'],
    traits: [
      { name: 'Defenses', text: 'Resists Cold, Fire and Lightning; immune to Poison damage and Poisoned.' },
      { name: 'Demonic Restoration', text: 'Killed outside the Abyss, it dissolves and re-forms at full Hit Points in the Abyss.' },
      { name: 'Magic Resistance', text: 'Advantage on saving throws against spells and other magical effects.' },
      { name: 'Spider Climb', text: 'Climbs difficult surfaces, even upside down on ceilings, without a check.' },
      { name: 'Web Walker', text: 'Webs do not slow or hold it.' },
    ],
    actions: [
      { name: 'Multiattack', text: 'Two Caustic Lash attacks; it can also cast Web or Dominate Person.' },
      { name: 'Caustic Lash', toHit: 8, damage: '6d6 + 4 Acid', text: 'Melee reach 10 ft. or ranged 120 ft.' },
      {
        name: 'Spellcasting',
        text: 'CHA, save DC 15, no Material components. At will: Detect Thoughts, Gaseous Form (self only), Web. 1/day: Dominate Person.',
      },
    ],
    bonusActions: [
      { name: 'Shape-Shift', text: 'Turns into a Medium Humanoid or a Medium spider, or back. Its statistics stay the same; gear does not change.' },
    ],
    reactions: [
      {
        name: 'Toxic Escape',
        text: 'When hit by an attack, it takes half the damage and teleports up to 30 feet to a space it can see. Each creature within 5 feet of where it arrives makes a DC 15 CON save or is Poisoned (and Incapacitated) until the end of its next turn.',
      },
    ],
  },
  // ───────────────────────────── Devils ─────────────────────────────
  {
    id: 'lemure', name: 'Lemure', source: 'mm2024', size: 'medium', type: 'Fiend', cr: 0, tags: ['devil'],
    ac: 9, hp: 9, hitDice: '2d8', speed: { walk: 20 },
    abilities: { str: 10, dex: 5, con: 11, int: 1, wis: 11, cha: 3 },
    senses: 'Darkvision 120 ft. (sees through magical Darkness), Passive Perception 10', languages: "Understands Infernal but can't speak", habitats: ['planar'],
    traits: [
      { name: 'Defenses', text: 'Resists Cold; immune to Fire and Poison damage and to Charmed, Frightened and Poisoned.' },
      {
        name: 'Hellish Restoration',
        text: 'Killed in the Nine Hells, it comes back at full Hit Points in 1d10 days, unless its killer was under Bless or its remains get Holy Water.',
      },
    ],
    actions: [{ name: 'Vile Slime', toHit: 2, damage: '1d4 Poison', text: 'Melee, reach 5 ft.' }],
  },
  {
    id: 'spined-devil', name: 'Spined Devil', source: 'mm2024', size: 'small', type: 'Fiend', cr: 2, tags: ['devil'],
    ac: 13, hp: 45, hitDice: '10d6 + 10', speed: { walk: 20, fly: 40 },
    abilities: { str: 10, dex: 15, con: 12, int: 11, wis: 14, cha: 8 },
    senses: 'Darkvision 120 ft. (sees through magical Darkness), Passive Perception 12', languages: 'Infernal; telepathy 120 ft.', habitats: ['planar'],
    traits: [
      { name: 'Defenses', text: 'Resists Cold; immune to Fire and Poison damage and Poisoned.' },
      { name: 'Flyby', text: 'Flying out of an enemy\'s reach does not provoke Opportunity Attacks.' },
      { name: 'Magic Resistance', text: 'Advantage on saving throws against spells and other magical effects.' },
    ],
    actions: [
      { name: 'Multiattack', text: 'Two attacks, any mix of Infernal Fork and Tail Spine.' },
      { name: 'Infernal Fork', toHit: 4, damage: '1d6 + 2 Piercing plus 1d6 Fire', text: 'Melee, reach 5 ft.' },
      { name: 'Tail Spine', toHit: 4, damage: '1d4 + 2 Piercing plus 1d6 Fire', text: 'Ranged, 20/80 ft.' },
    ],
  },
  {
    id: 'bearded-devil', name: 'Bearded Devil', source: 'mm2024', size: 'medium', type: 'Fiend', cr: 3, tags: ['devil'],
    ac: 13, hp: 58, hitDice: '9d8 + 18', speed: { walk: 30 },
    abilities: { str: 16, dex: 15, con: 15, int: 9, wis: 11, cha: 14 },
    saves: 'STR +5, CON +4, CHA +4',
    senses: 'Darkvision 120 ft. (sees through magical Darkness), Passive Perception 10', languages: 'Infernal; telepathy 120 ft.', habitats: ['planar'],
    traits: [
      { name: 'Defenses', text: 'Resists Cold; immune to Fire and Poison damage and to Frightened and Poisoned.' },
      { name: 'Magic Resistance', text: 'Advantage on saving throws against spells and other magical effects.' },
    ],
    actions: [
      { name: 'Multiattack', text: 'One Beard and one Infernal Glaive attack.' },
      {
        name: 'Beard', toHit: 5, damage: '1d8 + 3 Piercing',
        text: 'Melee, reach 5 ft. The target is Poisoned until the start of the devil\'s next turn and cannot regain Hit Points while it lasts.',
      },
      {
        name: 'Infernal Glaive', toHit: 5, damage: '1d10 + 3 Slashing',
        text: 'Melee, reach 10 ft. A creature without a wound already makes a DC 12 CON save or gets an infernal wound: it loses 1d10 HP at the start of each of its turns. The wound closes after 1 minute, when a spell heals it, or with an action and a DC 12 WIS (Medicine) check.',
      },
    ],
  },
  {
    id: 'barbed-devil', name: 'Barbed Devil', source: 'mm2024', size: 'medium', type: 'Fiend', cr: 5, tags: ['devil'],
    ac: 15, hp: 110, hitDice: '13d8 + 52', speed: { walk: 30, climb: 30 },
    abilities: { str: 16, dex: 17, con: 18, int: 12, wis: 14, cha: 14 },
    saves: 'STR +6, CON +7, WIS +5, CHA +5', skills: 'Deception +5, Insight +5, Perception +8',
    senses: 'Darkvision 120 ft. (sees through magical Darkness), Passive Perception 18', languages: 'Infernal; telepathy 120 ft.', habitats: ['planar'],
    traits: [
      { name: 'Defenses', text: 'Resists Cold; immune to Fire and Poison damage and Poisoned.' },
      { name: 'Barbed Hide', text: 'At the start of each of its turns, deals 1d10 Piercing damage to anyone it grapples or who grapples it.' },
      { name: 'Diabolical Restoration', text: 'Killed outside the Nine Hells, it vanishes and re-forms at full Hit Points in the Hells.' },
      { name: 'Magic Resistance', text: 'Advantage on saving throws against spells and other magical effects.' },
    ],
    actions: [
      { name: 'Multiattack', text: 'One Claws and one Tail attack, or two Hurl Flame attacks.' },
      { name: 'Claws', toHit: 6, damage: '2d6 + 3 Piercing', text: 'Melee, reach 5 ft. A Large or smaller target is Grappled (escape DC 13).' },
      { name: 'Tail', toHit: 6, damage: '2d10 + 3 Slashing', text: 'Melee, reach 10 ft.' },
      { name: 'Hurl Flame', toHit: 5, damage: '5d6 Fire', text: 'Ranged, 150 ft. Sets loose flammable objects alight.' },
    ],
  },
  {
    id: 'chain-devil', name: 'Chain Devil', source: 'mm2024', size: 'medium', type: 'Fiend', cr: 8, tags: ['devil'],
    ac: 15, hp: 85, hitDice: '10d8 + 40', speed: { walk: 30 },
    abilities: { str: 18, dex: 15, con: 18, int: 11, wis: 12, cha: 14 },
    saves: 'CON +7, WIS +4',
    senses: 'Darkvision 120 ft. (sees through magical Darkness), Passive Perception 11', languages: 'Infernal; telepathy 120 ft.', habitats: ['planar'],
    traits: [
      { name: 'Defenses', text: 'Resists Bludgeoning, Cold, Piercing and Slashing; immune to Fire and Poison damage and Poisoned.' },
      { name: 'Diabolical Restoration', text: 'Killed outside the Nine Hells, it vanishes and re-forms at full Hit Points in the Hells.' },
      { name: 'Magic Resistance', text: 'Advantage on saving throws against spells and other magical effects.' },
    ],
    actions: [
      { name: 'Multiattack', text: 'Two Chain attacks, and it uses Conjure Infernal Chain.' },
      {
        name: 'Chain', toHit: 7, damage: '2d6 + 4 Slashing',
        text: 'Melee, reach 10 ft. A Large or smaller target is Grappled (escape DC 14) and Restrained while grappled; it has two chains.',
      },
      {
        name: 'Conjure Infernal Chain', damage: '2d4 + 4 Fire',
        text: 'One creature it sees within 60 feet makes a DC 15 DEX save. On a failure it takes the damage and is Restrained until the end of the devil\'s next turn; a Large or smaller target is pulled up to 30 feet toward the devil.',
      },
    ],
    reactions: [
      {
        name: 'Unnerving Gaze',
        text: 'When a creature that can see it starts its turn within 30 feet, that creature makes a DC 15 WIS save or is Frightened until the end of its turn. On a success it is immune to this gaze for 24 hours.',
      },
    ],
  },
  {
    id: 'bone-devil', name: 'Bone Devil', source: 'mm2024', size: 'large', type: 'Fiend', cr: 9, tags: ['devil'],
    ac: 16, hp: 161, hitDice: '17d10 + 68', speed: { walk: 40, fly: 40 },
    abilities: { str: 18, dex: 16, con: 18, int: 13, wis: 14, cha: 16 },
    saves: 'STR +8, INT +5, WIS +6, CHA +7', skills: 'Deception +7, Insight +6',
    senses: 'Darkvision 120 ft. (sees through magical Darkness), Passive Perception 12', languages: 'Infernal; telepathy 120 ft.', habitats: ['planar'],
    traits: [
      { name: 'Defenses', text: 'Resists Cold; immune to Fire and Poison damage and Poisoned.' },
      { name: 'Diabolical Restoration', text: 'Killed outside the Nine Hells, it vanishes and re-forms at full Hit Points in the Hells.' },
      { name: 'Magic Resistance', text: 'Advantage on saving throws against spells and other magical effects.' },
    ],
    actions: [
      { name: 'Multiattack', text: 'Two Claw attacks and one Infernal Sting.' },
      { name: 'Claw', toHit: 8, damage: '2d8 + 4 Slashing', text: 'Melee, reach 10 ft.' },
      {
        name: 'Infernal Sting', toHit: 8, damage: '2d10 + 4 Piercing plus 4d8 Poison',
        text: 'Melee, reach 10 ft. The target is Poisoned until the start of the devil\'s next turn and cannot regain Hit Points while it lasts.',
      },
    ],
  },
  // ───────────────────────────── Elementals ─────────────────────────────
  {
    id: 'air-elemental', name: 'Air Elemental', source: 'mm2024', size: 'large', type: 'Elemental', cr: 5, tags: ['elemental', 'air'],
    ac: 15, hp: 90, hitDice: '12d10 + 24', speed: { walk: 10, fly: 90, hover: true },
    abilities: { str: 14, dex: 20, con: 14, int: 6, wis: 10, cha: 6 },
    senses: 'Darkvision 60 ft., Passive Perception 10', languages: 'Primordial (Auran)', habitats: ['planar'],
    traits: [
      {
        name: 'Defenses',
        text: 'Resists Bludgeoning, Lightning, Piercing and Slashing; immune to Poison and Thunder. Immune to Exhaustion, Grappled, Paralyzed, Petrified, Poisoned, Prone, Restrained and Unconscious.',
      },
      { name: 'Air Form', text: 'Can enter and stay in a creature\'s space and squeeze through a 1-inch gap at no extra cost.' },
    ],
    actions: [
      { name: 'Multiattack', text: 'Two Thunderous Slam attacks.' },
      { name: 'Thunderous Slam', toHit: 8, damage: '2d8 + 5 Thunder', text: 'Melee, reach 10 ft.' },
      {
        name: 'Whirlwind (Recharge 4–6)', damage: '4d10 + 2 Thunder',
        text: 'A Medium or smaller creature in its space makes a DC 13 STR save. Failure: full damage, pushed up to 20 feet away and knocked Prone. Success: half damage only.',
      },
    ],
  },
  {
    id: 'earth-elemental', name: 'Earth Elemental', source: 'mm2024', size: 'large', type: 'Elemental', cr: 5, tags: ['elemental', 'earth'],
    ac: 17, hp: 147, hitDice: '14d10 + 70', speed: { walk: 30, burrow: 30 },
    abilities: { str: 20, dex: 8, con: 20, int: 5, wis: 10, cha: 5 },
    senses: 'Darkvision 60 ft., Tremorsense 60 ft., Passive Perception 10', languages: 'Primordial (Terran)', habitats: ['planar', 'underdark'],
    traits: [
      { name: 'Defenses', text: 'Immune to Poison; Vulnerable to Thunder. Immune to Exhaustion, Paralyzed, Petrified, Poisoned and Unconscious.' },
      { name: 'Earth Glide', text: 'Burrows through natural earth and stone without disturbing it.' },
      { name: 'Siege Monster', text: 'Deals double damage to objects and structures.' },
    ],
    actions: [
      { name: 'Multiattack', text: 'Two attacks, any mix of Slam and Rock Launch.' },
      { name: 'Slam', toHit: 8, damage: '2d8 + 5 Bludgeoning', text: 'Melee, reach 10 ft.' },
      { name: 'Rock Launch', toHit: 8, damage: '1d6 + 5 Bludgeoning', text: 'Ranged, 60 ft. A Large or smaller target falls Prone.' },
    ],
  },
  {
    id: 'fire-elemental', name: 'Fire Elemental', source: 'mm2024', size: 'large', type: 'Elemental', cr: 5, tags: ['elemental', 'fire'],
    ac: 13, hp: 93, hitDice: '11d10 + 33', speed: { walk: 50 },
    abilities: { str: 10, dex: 17, con: 16, int: 6, wis: 10, cha: 7 },
    senses: 'Darkvision 60 ft., Passive Perception 10', languages: 'Primordial (Ignan)', habitats: ['planar'],
    traits: [
      {
        name: 'Defenses',
        text: 'Resists Bludgeoning, Piercing and Slashing; immune to Fire and Poison. Immune to Exhaustion, Grappled, Paralyzed, Petrified, Poisoned, Prone, Restrained and Unconscious.',
      },
      { name: 'Fire Aura', text: 'At the end of each of its turns, everything within 10 feet takes 1d10 Fire damage and catches fire.' },
      { name: 'Fire Form', text: 'Squeezes through 1-inch gaps and can enter a creature\'s space; the first time each turn it does, that creature takes 1d10 Fire damage.' },
      { name: 'Illumination', text: 'Bright Light in 30 feet, Dim Light 30 feet more.' },
      { name: 'Water Susceptibility', text: 'Takes 1d6 Cold damage per 5 feet moved in water or per gallon splashed on it.' },
    ],
    actions: [
      { name: 'Multiattack', text: 'Two Burn attacks.' },
      { name: 'Burn', toHit: 6, damage: '2d6 + 3 Fire', text: 'Melee, reach 5 ft. The target catches fire (Burning).' },
    ],
  },
  {
    id: 'water-elemental', name: 'Water Elemental', source: 'mm2024', size: 'large', type: 'Elemental', cr: 5, tags: ['elemental', 'water'],
    ac: 14, hp: 114, hitDice: '12d10 + 48', speed: { walk: 30, swim: 90 },
    abilities: { str: 18, dex: 14, con: 18, int: 5, wis: 10, cha: 8 },
    senses: 'Darkvision 60 ft., Passive Perception 10', languages: 'Primordial (Aquan)', habitats: ['planar', 'underwater'],
    traits: [
      {
        name: 'Defenses',
        text: 'Resists Acid and Fire; immune to Poison. Immune to Exhaustion, Grappled, Paralyzed, Petrified, Poisoned, Prone, Restrained and Unconscious.',
      },
      { name: 'Freeze', text: 'Taking Cold damage cuts its Speed by 20 feet until the end of its next turn.' },
      { name: 'Water Form', text: 'Can enter and stay in an enemy\'s space and squeeze through a 1-inch gap at no extra cost.' },
    ],
    actions: [
      { name: 'Multiattack', text: 'Two Slam attacks.' },
      { name: 'Slam', toHit: 7, damage: '2d8 + 4 Bludgeoning', text: 'Melee, reach 5 ft. A Medium or smaller target falls Prone.' },
      {
        name: 'Whelm (Recharge 4–6)', damage: '4d8 + 4 Bludgeoning',
        text: 'Each creature in its space makes a DC 15 STR save (half damage on a success). On a failure a Large or smaller target is Grappled (escape DC 14) and Restrained, cannot breathe unless it breathes water, and takes 2d8 Bludgeoning at the start of each of the elemental\'s turns. Holds one Large or two Medium or smaller creatures; an ally can pull one free with an action and a DC 14 STR (Athletics) check.',
      },
    ],
  },
  {
    id: 'invisible-stalker', name: 'Invisible Stalker', source: 'mm2024', size: 'large', type: 'Elemental', cr: 6, tags: ['elemental', 'air'],
    ac: 14, hp: 97, hitDice: '13d10 + 26', speed: { walk: 50, fly: 50, hover: true },
    abilities: { str: 16, dex: 19, con: 14, int: 10, wis: 15, cha: 11 },
    skills: 'Perception +8, Stealth +10',
    senses: 'Darkvision 60 ft., Passive Perception 18', languages: 'Common, Primordial (Auran)', habitats: ['planar'],
    traits: [
      {
        name: 'Defenses',
        text: 'Resists Bludgeoning, Piercing and Slashing; immune to Poison. Immune to Exhaustion, Grappled, Paralyzed, Petrified, Poisoned, Prone, Restrained and Unconscious.',
      },
      { name: 'Air Form', text: 'Can enter and stay in an enemy\'s space and squeeze through a 1-inch gap at no extra cost.' },
      { name: 'Invisibility', text: 'It is always Invisible.' },
    ],
    actions: [
      { name: 'Multiattack', text: 'Three Wind Swipe attacks; one can be swapped for Vortex.' },
      { name: 'Wind Swipe', toHit: 7, damage: '2d6 + 4 Force', text: 'Melee, reach 5 ft.' },
      {
        name: 'Vortex', damage: '1d8 + 3 Thunder',
        text: 'A Large or smaller creature in its space makes a DC 14 CON save. On a failure it takes the damage and is Grappled (escape DC 13); while held it cannot cast spells with Verbal components and takes 2d6 Thunder damage at the start of each of the stalker\'s turns.',
      },
    ],
  },
  {
    id: 'xorn', name: 'Xorn', source: 'mm2024', size: 'medium', type: 'Elemental', cr: 5, tags: ['elemental', 'earth'],
    ac: 19, hp: 84, hitDice: '8d8 + 48', speed: { walk: 20, burrow: 20 },
    abilities: { str: 17, dex: 10, con: 22, int: 11, wis: 10, cha: 11 },
    skills: 'Perception +6, Stealth +6',
    senses: 'Darkvision 60 ft., Tremorsense 60 ft., Passive Perception 16', languages: 'Primordial (Terran)', habitats: ['planar', 'underdark'],
    traits: [
      { name: 'Defenses', text: 'Immune to Poison damage and to Paralyzed, Petrified and Poisoned.' },
      { name: 'Earth Glide', text: 'Burrows through natural earth and stone without disturbing it.' },
      { name: 'Treasure Sense', text: 'Knows where precious metals and gems are within 60 feet.' },
    ],
    actions: [
      { name: 'Multiattack', text: 'One Bite and three Claw attacks.' },
      { name: 'Bite', toHit: 6, damage: '4d6 + 3 Piercing', text: 'Melee, reach 5 ft.' },
      { name: 'Claw', toHit: 6, damage: '1d10 + 3 Slashing', text: 'Melee, reach 5 ft.' },
    ],
    bonusActions: [{ name: 'Charge', text: 'Moves up to its Speed or Burrow Speed straight at an enemy it can sense.' }],
  },
  {
    id: 'salamander', name: 'Salamander', source: 'mm2024', size: 'large', type: 'Elemental', cr: 5, tags: ['elemental', 'fire'],
    ac: 15, hp: 90, hitDice: '12d10 + 24', speed: { walk: 30, climb: 30 },
    abilities: { str: 18, dex: 14, con: 15, int: 11, wis: 10, cha: 12 },
    senses: 'Darkvision 60 ft., Passive Perception 10', languages: 'Primordial (Ignan)', habitats: ['planar'],
    traits: [
      { name: 'Defenses', text: 'Immune to Fire; Vulnerable to Cold.' },
      { name: 'Fire Aura', text: 'At the end of each of its turns, creatures it chooses within 5 feet take 2d6 Fire damage.' },
    ],
    actions: [
      { name: 'Multiattack', text: 'Two Flame Spear attacks; one can be swapped for Constrict.' },
      {
        name: 'Flame Spear', toHit: 7, damage: '2d8 + 4 Piercing plus 2d6 Fire',
        text: 'Melee reach 5 ft. or ranged 20/60 ft. A thrown spear flies back to its hand.',
      },
      {
        name: 'Constrict', damage: '2d6 + 4 Bludgeoning plus 2d6 Fire',
        text: 'A Large or smaller creature it sees within 10 feet makes a DC 15 STR save. On a failure it takes the damage and is Grappled (escape DC 14) and Restrained while held.',
      },
    ],
  },
  {
    id: 'galeb-duhr', name: 'Galeb Duhr', source: 'mm2024', size: 'medium', type: 'Elemental', cr: 6, tags: ['elemental', 'earth'],
    ac: 16, hp: 123, hitDice: '13d8 + 65', speed: { walk: 15 },
    abilities: { str: 20, dex: 14, con: 20, int: 11, wis: 12, cha: 11 },
    senses: 'Darkvision 60 ft., Tremorsense 60 ft., Passive Perception 11', languages: 'Primordial (Terran)', habitats: ['mountain', 'hill'],
    traits: [
      { name: 'Defenses', text: 'Immune to Poison damage and to Charmed, Exhaustion, Frightened, Paralyzed, Petrified and Poisoned.' },
      { name: 'Rolling', text: 'Speed 30 feet when rolling, 60 feet rolling downhill.' },
    ],
    actions: [
      {
        name: 'Avalanche Slam', toHit: 8, damage: '2d6 + 5 Bludgeoning',
        text: 'Melee, reach 5 ft. If it moved 20+ feet straight at a Large or smaller target first, add 2d6 Bludgeoning and knock it Prone.',
      },
      {
        name: 'Animate Boulders (1/Day)',
        text: 'Brings one or two boulders within 60 feet to life for 1 minute. Each uses this stat block (INT and CHA 1, no Animate Boulders), acts right after the galeb duhr and obeys it.',
      },
    ],
  },
  {
    id: 'water-weird', name: 'Water Weird', source: 'mm2024', size: 'large', type: 'Elemental', cr: 3, tags: ['elemental', 'water'],
    ac: 13, hp: 65, hitDice: '10d10 + 10', speed: { walk: 5, swim: 60 },
    abilities: { str: 17, dex: 16, con: 13, int: 11, wis: 10, cha: 10 },
    senses: 'Blindsight 30 ft., Passive Perception 10', languages: "Understands Primordial but can't speak", habitats: ['underwater', 'planar'],
    traits: [
      {
        name: 'Defenses',
        text: 'Resists Fire; immune to Poison. Immune to Exhaustion, Grappled, Paralyzed, Petrified, Poisoned, Prone, Restrained and Unconscious.',
      },
      { name: 'Invisible in Water', text: 'Invisible while fully underwater.' },
      { name: 'Water Bound', text: 'Dies if it leaves its bound body of water or that water is destroyed.' },
    ],
    actions: [
      {
        name: 'Surge', toHit: 5, damage: '3d6 + 3 Cold',
        text: 'Melee, reach 10 ft. A Medium or smaller target is Grappled (escape DC 13) and Restrained while held.',
      },
    ],
  },
  {
    id: 'gargoyle', name: 'Gargoyle', source: 'mm2024', size: 'medium', type: 'Elemental', cr: 2, tags: ['elemental', 'earth'],
    ac: 15, hp: 67, hitDice: '9d8 + 27', speed: { walk: 30, fly: 60 },
    abilities: { str: 15, dex: 11, con: 16, int: 6, wis: 11, cha: 7 },
    skills: 'Stealth +4',
    senses: 'Darkvision 60 ft., Passive Perception 10', languages: 'Primordial (Terran)', habitats: ['urban', 'mountain', 'underdark'],
    traits: [
      { name: 'Defenses', text: 'Immune to Poison damage and to Exhaustion, Petrified and Poisoned.' },
      { name: 'Flyby', text: 'Flying out of an enemy\'s reach does not provoke Opportunity Attacks.' },
    ],
    actions: [
      { name: 'Multiattack', text: 'Two Claw attacks.' },
      { name: 'Claw', toHit: 4, damage: '2d4 + 2 Slashing', text: 'Melee, reach 5 ft.' },
    ],
  },
  {
    id: 'azer-sentinel', name: 'Azer Sentinel', source: 'mm2024', size: 'medium', type: 'Elemental', cr: 2, tags: ['elemental', 'fire'],
    ac: 17, hp: 39, hitDice: '6d8 + 12', speed: { walk: 30 },
    abilities: { str: 17, dex: 12, con: 15, int: 12, wis: 13, cha: 10 },
    saves: 'CON +4',
    senses: 'Passive Perception 11', languages: 'Primordial (Ignan)', habitats: ['planar'],
    traits: [
      { name: 'Defenses', text: 'Immune to Fire and Poison damage and to Poisoned.' },
      { name: 'Fire Aura', text: 'At the end of each of its turns, creatures it chooses within 5 feet take 1d10 Fire damage (not while it is Incapacitated).' },
      { name: 'Illumination', text: 'Bright Light in 10 feet, Dim Light 10 feet more.' },
    ],
    actions: [{ name: 'Burning Hammer', toHit: 5, damage: '1d10 + 3 Bludgeoning plus 1d6 Fire', text: 'Melee, reach 5 ft.' }],
  },
  {
    id: 'salamander-fire-snake', name: 'Salamander Fire Snake', source: 'mm2024', size: 'medium', type: 'Elemental', cr: 1, tags: ['elemental', 'fire'],
    ac: 14, hp: 27, hitDice: '6d8', speed: { walk: 30, climb: 30 },
    abilities: { str: 12, dex: 14, con: 11, int: 7, wis: 10, cha: 8 },
    senses: 'Darkvision 60 ft., Passive Perception 10', languages: "Understands Primordial but can't speak", habitats: ['planar'],
    traits: [
      { name: 'Defenses', text: 'Immune to Fire; Vulnerable to Cold.' },
      { name: 'Fire Aura', text: 'At the end of each of its turns, creatures it chooses within 5 feet take 1d6 Fire damage.' },
    ],
    actions: [{ name: 'Bite', toHit: 4, damage: '1d8 + 2 Piercing plus 1d6 Fire', text: 'Melee, reach 5 ft.' }],
  },
  {
    id: 'magmin', name: 'Magmin', source: 'mm2024', size: 'small', type: 'Elemental', cr: 0.5, tags: ['elemental', 'fire'],
    ac: 14, hp: 13, hitDice: '3d6 + 3', speed: { walk: 30 },
    abilities: { str: 7, dex: 15, con: 12, int: 8, wis: 11, cha: 10 },
    senses: 'Darkvision 60 ft., Passive Perception 10', languages: 'Primordial (Ignan)', habitats: ['planar', 'underdark'],
    traits: [
      { name: 'Defenses', text: 'Immune to Fire.' },
      { name: 'Death Burst', text: 'When it dies, everyone within 10 feet makes a DC 11 DEX save: 2d6 Fire damage, half on a success.' },
    ],
    actions: [{ name: 'Touch', toHit: 4, damage: '2d4 + 2 Fire', text: 'Melee, reach 5 ft. The target (or a loose flammable object) catches fire.' }],
    bonusActions: [{ name: 'Ignited Illumination', text: 'Lights or puts out its flames; lit, it sheds Bright Light 10 feet and Dim Light 10 feet more.' }],
  },
  {
    id: 'dust-mephit', name: 'Dust Mephit', source: 'mm2024', size: 'small', type: 'Elemental', cr: 0.5, tags: ['elemental', 'mephit'],
    ac: 12, hp: 17, hitDice: '5d6', speed: { walk: 30, fly: 30 },
    abilities: { str: 5, dex: 14, con: 10, int: 9, wis: 11, cha: 10 },
    skills: 'Perception +2, Stealth +4',
    senses: 'Darkvision 60 ft., Passive Perception 12', languages: 'Primordial (Auran, Terran)', habitats: ['desert', 'planar'],
    traits: [
      { name: 'Defenses', text: 'Immune to Poison damage, Exhaustion and Poisoned; Vulnerable to Fire.' },
      { name: 'Death Burst', text: 'When it dies, everyone within 5 feet makes a DC 10 DEX save: 2d4 Bludgeoning damage, half on a success.' },
    ],
    actions: [
      { name: 'Claw', toHit: 4, damage: '1d4 + 2 Slashing', text: 'Melee, reach 5 ft.' },
      { name: 'Blinding Breath (Recharge 6)', text: 'Everyone in a 15-foot Cone makes a DC 10 DEX save or is Blinded until the end of the mephit\'s next turn.' },
      { name: 'Sleep (1/Day)', text: 'Casts Sleep (CHA, save DC 10) without components.' },
    ],
  },
  {
    id: 'ice-mephit', name: 'Ice Mephit', source: 'mm2024', size: 'small', type: 'Elemental', cr: 0.5, tags: ['elemental', 'mephit'],
    ac: 11, hp: 21, hitDice: '6d6', speed: { walk: 30, fly: 30 },
    abilities: { str: 7, dex: 13, con: 10, int: 9, wis: 11, cha: 12 },
    skills: 'Perception +2, Stealth +3',
    senses: 'Darkvision 60 ft., Passive Perception 12', languages: 'Primordial (Aquan, Auran)', habitats: ['arctic', 'planar'],
    traits: [
      { name: 'Defenses', text: 'Immune to Cold and Poison damage, Exhaustion and Poisoned; Vulnerable to Fire.' },
      { name: 'Death Burst', text: 'When it dies, everyone within 5 feet makes a DC 10 CON save: 2d4 Cold damage, half on a success.' },
    ],
    actions: [
      { name: 'Claw', toHit: 3, damage: '1d4 + 1 Slashing plus 1d4 Cold', text: 'Melee, reach 5 ft.' },
      { name: 'Frost Breath (Recharge 6)', damage: '3d4 Cold', text: 'Everyone in a 15-foot Cone makes a DC 10 CON save, half damage on a success.' },
      { name: 'Fog Cloud (1/Day)', text: 'Casts Fog Cloud without components.' },
    ],
  },
  {
    id: 'magma-mephit', name: 'Magma Mephit', source: 'mm2024', size: 'small', type: 'Elemental', cr: 0.5, tags: ['elemental', 'mephit'],
    ac: 11, hp: 18, hitDice: '4d6 + 4', speed: { walk: 30, fly: 30 },
    abilities: { str: 8, dex: 12, con: 12, int: 7, wis: 10, cha: 10 },
    skills: 'Stealth +3',
    senses: 'Darkvision 60 ft., Passive Perception 10', languages: 'Primordial (Ignan, Terran)', habitats: ['planar', 'mountain'],
    traits: [
      { name: 'Defenses', text: 'Immune to Fire and Poison damage, Exhaustion and Poisoned; Vulnerable to Cold.' },
      { name: 'Death Burst', text: 'When it dies, everyone within 5 feet makes a DC 11 DEX save: 2d6 Fire damage, half on a success.' },
    ],
    actions: [
      { name: 'Claw', toHit: 3, damage: '1d4 + 1 Slashing plus 1d6 Fire', text: 'Melee, reach 5 ft.' },
      { name: 'Fire Breath (Recharge 6)', damage: '2d6 Fire', text: 'Everyone in a 15-foot Cone makes a DC 11 DEX save, half damage on a success.' },
    ],
  },
  {
    id: 'mud-mephit', name: 'Mud Mephit', source: 'mm2024', size: 'small', type: 'Elemental', cr: 0.25, tags: ['elemental', 'mephit'],
    ac: 11, hp: 13, hitDice: '3d6 + 3', speed: { walk: 20, fly: 20, swim: 20 },
    abilities: { str: 8, dex: 12, con: 12, int: 9, wis: 11, cha: 7 },
    skills: 'Stealth +3',
    senses: 'Darkvision 60 ft., Passive Perception 10', languages: 'Primordial (Aquan, Terran)', habitats: ['swamp', 'planar'],
    traits: [
      { name: 'Defenses', text: 'Immune to Poison damage, Exhaustion and Poisoned.' },
      { name: 'Death Burst', text: 'When it dies, everyone within 5 feet makes a DC 11 DEX save or is Restrained until the end of its next turn.' },
    ],
    actions: [
      { name: 'Slam', toHit: 3, damage: '1d6 + 1 Bludgeoning', text: 'Melee, reach 5 ft.' },
      { name: 'Mud Breath (Recharge 6)', text: 'One creature it sees within 15 feet makes a DC 11 DEX save or is Restrained until the end of the mephit\'s next turn.' },
    ],
  },
  {
    id: 'smoke-mephit', name: 'Smoke Mephit', source: 'mm2024', size: 'small', type: 'Elemental', cr: 0.25, tags: ['elemental', 'mephit'],
    ac: 12, hp: 13, hitDice: '3d6 + 3', speed: { walk: 30, fly: 30 },
    abilities: { str: 6, dex: 14, con: 12, int: 10, wis: 10, cha: 11 },
    skills: 'Perception +2, Stealth +4',
    senses: 'Darkvision 60 ft., Passive Perception 12', languages: 'Primordial (Auran, Ignan)', habitats: ['planar', 'urban'],
    traits: [
      { name: 'Defenses', text: 'Immune to Fire and Poison damage, Exhaustion and Poisoned.' },
      { name: 'Death Burst', text: 'When it dies, everyone within 5 feet makes a DC 11 CON save or is Poisoned until the end of its next turn.' },
    ],
    actions: [
      { name: 'Claw', toHit: 4, damage: '1d4 + 2 Slashing', text: 'Melee, reach 5 ft.' },
      { name: 'Cinder Breath (Recharge 6)', text: 'One creature it sees within 15 feet makes a DC 11 DEX save or is Blinded until the end of the mephit\'s next turn.' },
    ],
  },
  {
    id: 'steam-mephit', name: 'Steam Mephit', source: 'mm2024', size: 'small', type: 'Elemental', cr: 0.25, tags: ['elemental', 'mephit'],
    ac: 10, hp: 17, hitDice: '5d6', speed: { walk: 30, fly: 30 },
    abilities: { str: 5, dex: 11, con: 10, int: 11, wis: 10, cha: 12 },
    skills: 'Stealth +2',
    senses: 'Darkvision 60 ft., Passive Perception 10', languages: 'Primordial (Aquan, Ignan)', habitats: ['planar', 'swamp'],
    traits: [
      { name: 'Defenses', text: 'Immune to Fire and Poison damage, Exhaustion and Poisoned.' },
      { name: 'Blurred Form', text: 'Attacks against it have Disadvantage unless it is Incapacitated.' },
      { name: 'Death Burst', text: 'When it dies, everyone within 5 feet makes a DC 10 DEX save: 2d4 Fire damage, half on a success.' },
    ],
    actions: [
      { name: 'Claw', toHit: 2, damage: '1d4 Slashing plus 1d4 Fire', text: 'Melee, reach 5 ft.' },
      {
        name: 'Steam Breath (Recharge 6)', damage: '2d4 Fire',
        text: 'Everyone in a 15-foot Cone makes a DC 10 CON save. Failure: damage and Speed −10 feet until the end of the mephit\'s next turn. Success: half damage only. Being underwater gives no Resistance to it.',
      },
    ],
  },
  // ───────────────────────────── Celestials ─────────────────────────────
  {
    id: 'couatl', name: 'Couatl', source: 'mm2024', size: 'medium', type: 'Celestial', cr: 4, tags: ['celestial'],
    ac: 19, hp: 60, hitDice: '8d8 + 24', speed: { walk: 30, fly: 90 },
    abilities: { str: 16, dex: 20, con: 17, int: 18, wis: 20, cha: 18 },
    saves: 'CON +5, WIS +7',
    senses: 'Truesight 120 ft., Passive Perception 15', languages: 'All; telepathy 120 ft.', habitats: ['forest', 'desert', 'planar'],
    traits: [
      { name: 'Defenses', text: 'Resists Bludgeoning, Piercing and Slashing; immune to Psychic and Radiant.' },
      { name: 'Shielded Mind', text: 'Its thoughts cannot be read, and telepathy reaches it only if it allows it.' },
    ],
    actions: [
      { name: 'Bite', toHit: 7, damage: '1d12 + 5 Piercing', text: 'Melee, reach 5 ft. The target is Poisoned until the end of the couatl\'s next turn.' },
      {
        name: 'Constrict', damage: '1d6 + 5 Bludgeoning',
        text: 'A Medium or smaller creature it sees within 5 feet makes a DC 15 STR save. On a failure it takes the damage and is Grappled (escape DC 13) and Restrained while held.',
      },
      {
        name: 'Spellcasting',
        text: 'WIS, save DC 15, no components. At will: Detect Evil and Good, Detect Magic, Detect Thoughts, Shapechange (Beast or Humanoid only, no Temporary HP, no Concentration). 1/day each: Create Food and Water, Dream, Greater Restoration, Scrying, Sleep.',
      },
    ],
    bonusActions: [{ name: 'Divine Aid (2/Day)', text: 'Casts Bless, Lesser Restoration or Sanctuary without components.' }],
  },
  {
    id: 'pegasus', name: 'Pegasus', source: 'mm2024', size: 'large', type: 'Celestial', cr: 2, tags: ['celestial'],
    ac: 12, hp: 59, hitDice: '7d10 + 21', speed: { walk: 60, fly: 90 },
    abilities: { str: 18, dex: 15, con: 16, int: 10, wis: 15, cha: 13 },
    saves: 'DEX +4, CON +5, WIS +4, CHA +3', skills: 'Perception +6',
    senses: 'Passive Perception 16', languages: "Understands Celestial, Common, Elvish and Sylvan but can't speak", habitats: ['forest', 'grassland', 'planar'],
    actions: [{ name: 'Hooves', toHit: 6, damage: '1d6 + 4 Bludgeoning plus 2d4 Radiant', text: 'Melee, reach 5 ft.' }],
  },
  {
    id: 'unicorn', name: 'Unicorn', source: 'mm2024', size: 'large', type: 'Celestial', cr: 5, tags: ['celestial'],
    ac: 12, hp: 97, hitDice: '13d10 + 26', speed: { walk: 50 },
    abilities: { str: 18, dex: 14, con: 15, int: 11, wis: 17, cha: 16 },
    senses: 'Darkvision 60 ft., Passive Perception 13', languages: 'Celestial, Elvish, Sylvan; telepathy 120 ft.', habitats: ['forest'],
    traits: [
      { name: 'Defenses', text: 'Immune to Poison damage and to Charmed, Paralyzed and Poisoned.' },
      { name: 'Legendary Resistance (3/Day)', text: 'Can turn a failed save into a success.' },
      { name: 'Magic Resistance', text: 'Advantage on saving throws against spells and other magical effects.' },
      {
        name: 'Legendary Actions (3)',
        text: 'Right after another creature\'s turn: Charging Horn (move up to half Speed without provoking, then one Radiant Horn attack) or Shimmering Shield (it or a creature within 60 feet gains 3d6 Temporary HP and +2 AC until the end of the unicorn\'s next turn; once per round).',
      },
    ],
    actions: [
      { name: 'Multiattack', text: 'One Hooves and one Radiant Horn attack.' },
      { name: 'Hooves', toHit: 7, damage: '2d6 + 4 Bludgeoning', text: 'Melee, reach 5 ft.' },
      { name: 'Radiant Horn', toHit: 7, damage: '1d10 + 4 Radiant', text: 'Melee, reach 5 ft.' },
      {
        name: 'Spellcasting',
        text: 'CHA, save DC 14, no components. At will: Detect Evil and Good, Druidcraft. 1/day each: Calm Emotions, Dispel Evil and Good, Entangle, Pass without Trace, Word of Recall.',
      },
    ],
    bonusActions: [{ name: 'Unicorn\'s Blessing (3/Day)', text: 'Touches another creature with its horn and casts Cure Wounds or Lesser Restoration on it.' }],
  },
  // ───────────────────────────── Fey ─────────────────────────────
  {
    id: 'pixie', name: 'Pixie', source: 'mm2024', size: 'tiny', type: 'Fey', cr: 0.25, tags: ['fey'],
    ac: 15, hp: 9, hitDice: '6d4 - 6', speed: { walk: 10, fly: 30 },
    abilities: { str: 2, dex: 20, con: 8, int: 10, wis: 14, cha: 15 },
    skills: 'Perception +4, Stealth +7',
    senses: 'Passive Perception 14', languages: 'Sylvan', habitats: ['forest'],
    traits: [{ name: 'Magic Resistance', text: 'Advantage on saving throws against spells and other magical effects.' }],
    actions: [
      {
        name: 'Faerie Dust', toHit: 4, damage: '1 Radiant',
        text: 'Melee reach 5 ft. or ranged 60 ft. The target is Charmed or Poisoned (pixie\'s pick) until the start of the pixie\'s next turn.',
      },
      {
        name: 'Spellcasting',
        text: 'CHA, save DC 12, no Material components. At will: Dancing Lights, Druidcraft, Invisibility (self only). 1/day each: Detect Thoughts, Fly, Sleep.',
      },
    ],
  },
  {
    id: 'dryad', name: 'Dryad', source: 'mm2024', size: 'medium', type: 'Fey', cr: 1, tags: ['fey'],
    ac: 16, hp: 22, hitDice: '5d8', speed: { walk: 30 },
    abilities: { str: 10, dex: 12, con: 11, int: 14, wis: 15, cha: 18 },
    skills: 'Perception +4, Stealth +5',
    senses: 'Darkvision 60 ft., Passive Perception 14', languages: 'Elvish, Sylvan', habitats: ['forest'],
    traits: [
      { name: 'Magic Resistance', text: 'Advantage on saving throws against spells and other magical effects.' },
      { name: 'Speak with Beasts and Plants', text: 'Talks with Beasts and Plants as if they shared a language.' },
    ],
    actions: [
      { name: 'Multiattack', text: 'One Vine Lash or Thorn Burst, and it can also cast Charm Monster.' },
      { name: 'Vine Lash', toHit: 6, damage: '1d8 + 4 Slashing', text: 'Melee, reach 10 ft.' },
      { name: 'Thorn Burst', toHit: 6, damage: '1d6 + 4 Piercing', text: 'Ranged, 60 ft.' },
      {
        name: 'Spellcasting',
        text: 'CHA, save DC 14, no Material components. At will: Animal Friendship, Charm Monster (lasts 24 hours, one at a time), Druidcraft. 1/day each: Entangle, Pass without Trace.',
      },
    ],
    bonusActions: [{ name: 'Tree Stride', text: 'From within 5 feet of a Large or bigger tree, teleports next to another such tree within 60 feet.' }],
  },
  {
    id: 'satyr', name: 'Satyr', source: 'mm2024', size: 'medium', type: 'Fey', cr: 0.5, tags: ['fey'],
    ac: 13, hp: 31, hitDice: '7d8', speed: { walk: 40 },
    abilities: { str: 12, dex: 16, con: 11, int: 12, wis: 10, cha: 14 },
    skills: 'Perception +2, Performance +6, Stealth +5',
    senses: 'Passive Perception 12', languages: 'Common, Elvish, Sylvan', habitats: ['forest'],
    traits: [{ name: 'Magic Resistance', text: 'Advantage on saving throws against spells and other magical effects.' }],
    actions: [
      { name: 'Hooves', toHit: 5, damage: '1d4 + 3 Bludgeoning', text: 'Melee, reach 5 ft. Pushes a Medium or smaller target up to 10 feet away.' },
      { name: 'Mockery', damage: '1d6 + 2 Psychic', text: 'One creature it sees within 90 feet makes a DC 12 WIS save or takes the damage.' },
    ],
  },
  {
    id: 'blink-dog', name: 'Blink Dog', source: 'mm2024', size: 'medium', type: 'Fey', cr: 0.25, tags: ['fey'],
    ac: 13, hp: 22, hitDice: '4d8 + 4', speed: { walk: 40 },
    abilities: { str: 12, dex: 17, con: 12, int: 10, wis: 13, cha: 11 },
    skills: 'Perception +5, Stealth +5',
    senses: 'Darkvision 60 ft., Passive Perception 15', languages: "Blink Dog; understands Elvish and Sylvan but can't speak them", habitats: ['forest'],
    actions: [{ name: 'Bite', toHit: 5, damage: '1d4 + 3 Piercing', text: 'Melee, reach 5 ft.' }],
    bonusActions: [{ name: 'Teleport (Recharge 4–6)', text: 'Teleports up to 40 feet to a free space it can see.' }],
  },
  {
    id: 'centaur-trooper', name: 'Centaur Trooper', source: 'mm2024', size: 'large', type: 'Fey', cr: 2, tags: ['fey'],
    ac: 16, hp: 45, hitDice: '6d10 + 12', speed: { walk: 50 },
    abilities: { str: 18, dex: 14, con: 14, int: 9, wis: 13, cha: 11 },
    skills: 'Athletics +6, Perception +3',
    senses: 'Passive Perception 13', languages: 'Elvish, Sylvan', habitats: ['forest', 'grassland'],
    actions: [
      { name: 'Multiattack', text: 'Two attacks, any mix of Pike and Longbow.' },
      { name: 'Pike', toHit: 6, damage: '1d10 + 4 Piercing', text: 'Melee, reach 10 ft.' },
      { name: 'Longbow', toHit: 4, damage: '1d8 + 2 Piercing', text: 'Ranged, 150/600 ft.' },
    ],
    bonusActions: [
      {
        name: 'Trampling Charge (Recharge 5–6)', damage: '1d6 + 4 Bludgeoning',
        text: 'Moves up to its Speed without provoking, through Medium or smaller creatures. Each one whose space it enters makes a DC 14 STR save or takes the damage and falls Prone.',
      },
    ],
  },
  {
    id: 'sea-hag', name: 'Sea Hag', source: 'mm2024', size: 'medium', type: 'Fey', cr: 2, tags: ['fey', 'hag'],
    ac: 14, hp: 52, hitDice: '7d8 + 21', speed: { walk: 30, swim: 40 },
    abilities: { str: 16, dex: 13, con: 16, int: 12, wis: 12, cha: 13 },
    senses: 'Darkvision 60 ft., Passive Perception 11', languages: 'Common, Giant, Primordial (Aquan)', habitats: ['coastal', 'underwater'],
    traits: [
      { name: 'Amphibious', text: 'Breathes air and water.' },
      {
        name: 'Vile Appearance',
        text: 'A Beast or Humanoid that starts its turn within 30 feet and can see its true form makes a DC 11 WIS save or is Frightened until the start of its next turn; a success makes it immune for 24 hours.',
      },
      { name: 'Coven Magic', text: 'With two hag allies within 30 feet, it can cast Augury, Find Familiar, Identify, Locate Object, Scrying or Unseen Servant (INT, DC 11), each once per Long Rest.' },
    ],
    actions: [
      { name: 'Claw', toHit: 5, damage: '2d6 + 3 Slashing', text: 'Melee, reach 5 ft.' },
      {
        name: 'Death Glare (Recharge 5–6)', damage: '3d8 Psychic',
        text: 'One Frightened creature it sees within 30 feet makes a DC 11 WIS save. On a failure a target with 20 HP or fewer drops to 0 HP; otherwise it takes the damage.',
      },
      { name: 'Illusory Appearance', text: 'Casts Disguise Self (CON, DC 13) lasting 24 hours.' },
    ],
  },
  {
    id: 'green-hag', name: 'Green Hag', source: 'mm2024', size: 'medium', type: 'Fey', cr: 3, tags: ['fey', 'hag'],
    ac: 17, hp: 82, hitDice: '11d8 + 33', speed: { walk: 30, swim: 30 },
    abilities: { str: 18, dex: 12, con: 16, int: 13, wis: 14, cha: 14 },
    skills: 'Arcana +5, Deception +4, Perception +4, Stealth +3',
    senses: 'Darkvision 60 ft., Passive Perception 14', languages: 'Common, Elvish, Sylvan', habitats: ['forest', 'swamp'],
    traits: [
      { name: 'Amphibious', text: 'Breathes air and water.' },
      { name: 'Mimicry', text: 'Imitates animal sounds and voices; a DC 14 WIS (Insight) check sees through it.' },
      { name: 'Coven Magic', text: 'With two hag allies within 30 feet, it can cast Augury, Find Familiar, Identify, Locate Object, Scrying or Unseen Servant (INT, DC 11), each once per Long Rest.' },
    ],
    actions: [
      { name: 'Multiattack', text: 'Two Claw attacks.' },
      { name: 'Claw', toHit: 6, damage: '1d8 + 4 Slashing plus 1d6 Poison', text: 'Melee, reach 5 ft.' },
      {
        name: 'Spellcasting',
        text: 'WIS, save DC 12, +4 to hit, no Material components. At will: Dancing Lights, Disguise Self (24 hours), Invisibility (self only, leaves no tracks), Minor Illusion, Ray of Sickness (as level 3).',
      },
    ],
  },
  // ───────────────────────────── Undead ─────────────────────────────
  {
    id: 'zombie', name: 'Zombie', source: 'mm2024', size: 'medium', type: 'Undead', cr: 0.25, tags: ['undead'],
    ac: 8, hp: 15, hitDice: '2d8 + 6', speed: { walk: 20 },
    abilities: { str: 13, dex: 6, con: 16, int: 3, wis: 6, cha: 5 },
    saves: 'WIS +0',
    senses: 'Darkvision 60 ft., Passive Perception 8', languages: "Understands Common and one other language but can't speak", habitats: ['any'],
    traits: [
      { name: 'Defenses', text: 'Immune to Poison damage, Exhaustion and Poisoned.' },
      {
        name: 'Undead Fortitude',
        text: 'Dropped to 0 HP by damage that is not Radiant or a Critical Hit, it makes a CON save (DC 5 + the damage); on a success it stays at 1 HP.',
      },
    ],
    actions: [{ name: 'Slam', toHit: 3, damage: '1d8 + 1 Bludgeoning', text: 'Melee, reach 5 ft.' }],
  },
  {
    id: 'ghoul', name: 'Ghoul', source: 'mm2024', size: 'medium', type: 'Undead', cr: 1, tags: ['undead'],
    ac: 12, hp: 22, hitDice: '5d8', speed: { walk: 30 },
    abilities: { str: 13, dex: 15, con: 10, int: 7, wis: 10, cha: 6 },
    senses: 'Darkvision 60 ft., Passive Perception 10', languages: 'Common', habitats: ['underdark', 'urban'],
    traits: [{ name: 'Defenses', text: 'Immune to Poison damage and to Charmed, Exhaustion and Poisoned.' }],
    actions: [
      { name: 'Multiattack', text: 'Two Bite attacks.' },
      { name: 'Bite', toHit: 4, damage: '1d6 + 2 Piercing plus 1d6 Necrotic', text: 'Melee, reach 5 ft.' },
      {
        name: 'Claw', toHit: 4, damage: '1d4 + 2 Slashing',
        text: 'Melee, reach 5 ft. A creature that is not Undead or an elf makes a DC 10 CON save or is Paralyzed until the end of its next turn.',
      },
    ],
  },
  {
    id: 'ghast', name: 'Ghast', source: 'mm2024', size: 'medium', type: 'Undead', cr: 2, tags: ['undead'],
    ac: 13, hp: 36, hitDice: '8d8', speed: { walk: 30 },
    abilities: { str: 16, dex: 17, con: 10, int: 11, wis: 10, cha: 8 },
    saves: 'WIS +2',
    senses: 'Darkvision 60 ft., Passive Perception 10', languages: 'Common', habitats: ['underdark', 'urban'],
    traits: [
      { name: 'Defenses', text: 'Resists Necrotic; immune to Poison damage and to Charmed, Exhaustion and Poisoned.' },
      { name: 'Stench', text: 'A creature starting its turn within 5 feet makes a DC 10 CON save or is Poisoned until the start of its next turn; a success makes it immune for 24 hours.' },
    ],
    actions: [
      { name: 'Bite', toHit: 5, damage: '1d8 + 3 Piercing plus 2d8 Necrotic', text: 'Melee, reach 5 ft.' },
      {
        name: 'Claw', toHit: 5, damage: '2d6 + 3 Slashing',
        text: 'Melee, reach 5 ft. A non-Undead creature makes a DC 10 CON save or is Paralyzed until the end of its next turn.',
      },
    ],
  },
  {
    id: 'wight', name: 'Wight', source: 'mm2024', size: 'medium', type: 'Undead', cr: 3, tags: ['undead'],
    ac: 14, hp: 82, hitDice: '11d8 + 33', speed: { walk: 30 },
    abilities: { str: 15, dex: 14, con: 16, int: 10, wis: 13, cha: 15 },
    skills: 'Perception +3, Stealth +4',
    senses: 'Darkvision 60 ft., Passive Perception 13', languages: 'Common and one other language', habitats: ['any'],
    traits: [
      { name: 'Defenses', text: 'Resists Necrotic; immune to Poison damage, Exhaustion and Poisoned.' },
      { name: 'Sunlight Sensitivity', text: 'Disadvantage on ability checks and attack rolls in sunlight.' },
    ],
    actions: [
      { name: 'Multiattack', text: 'Two attacks, any mix of Necrotic Sword and Necrotic Bow; one can be swapped for Life Drain.' },
      { name: 'Necrotic Sword', toHit: 4, damage: '1d8 + 2 Slashing plus 1d8 Necrotic', text: 'Melee, reach 5 ft.' },
      { name: 'Necrotic Bow', toHit: 4, damage: '1d8 + 2 Piercing plus 1d8 Necrotic', text: 'Ranged, 150/600 ft.' },
      {
        name: 'Life Drain', damage: '1d8 + 2 Necrotic',
        text: 'A creature within 5 feet makes a DC 13 CON save. On a failure it takes the damage and its Hit Point maximum drops by the same amount. A Humanoid killed this way rises as the wight\'s Zombie 24 hours later (twelve at most).',
      },
    ],
  },
  {
    id: 'mummy', name: 'Mummy', source: 'mm2024', size: 'medium', type: 'Undead', cr: 3, tags: ['undead'],
    ac: 11, hp: 58, hitDice: '9d8 + 18', speed: { walk: 20 },
    abilities: { str: 16, dex: 8, con: 15, int: 6, wis: 12, cha: 12 },
    saves: 'WIS +3',
    senses: 'Darkvision 60 ft., Passive Perception 11', languages: 'Common and two other languages', habitats: ['desert'],
    traits: [
      {
        name: 'Defenses',
        text: 'Immune to Necrotic and Poison; Vulnerable to Fire. Immune to Charmed, Exhaustion, Frightened, Paralyzed and Poisoned. Can be Small or Medium.',
      },
    ],
    actions: [
      { name: 'Multiattack', text: 'Two Rotting Fist attacks, then Dreadful Glare.' },
      {
        name: 'Rotting Fist', toHit: 5, damage: '1d10 + 3 Bludgeoning plus 3d6 Necrotic',
        text: 'Melee, reach 5 ft. The target is cursed: it cannot regain HP, a Long Rest does not restore its HP maximum, and the maximum drops by 3d6 every 24 hours. Dropping to 0 HP from this attack turns it to dust.',
      },
      {
        name: 'Dreadful Glare',
        text: 'One creature it sees within 60 feet makes a DC 11 WIS save or is Frightened until the end of the mummy\'s next turn; a success makes it immune for 24 hours.',
      },
    ],
  },
  // ───────────────────────────── Steeds (Find Greater Steed) ─────────────────────────────
  {
    id: 'griffon', name: 'Griffon', source: 'mm2024', size: 'large', type: 'Monstrosity', cr: 2, tags: ['steed'],
    ac: 12, hp: 59, hitDice: '7d10 + 21', speed: { walk: 30, fly: 80 },
    abilities: { str: 18, dex: 15, con: 16, int: 2, wis: 13, cha: 8 },
    skills: 'Perception +5',
    senses: 'Darkvision 60 ft., Passive Perception 15', habitats: ['mountain', 'hill', 'grassland'],
    actions: [
      { name: 'Multiattack', text: 'Two Rend attacks.' },
      { name: 'Rend', toHit: 6, damage: '1d8 + 4 Piercing', text: 'Melee, reach 5 ft. A Medium or smaller target is Grappled (escape DC 14).' },
    ],
  },
  {
    id: 'peryton', name: 'Peryton', source: 'mm2024', size: 'medium', type: 'Monstrosity', cr: 2, tags: ['steed'],
    ac: 13, hp: 33, hitDice: '6d8 + 6', speed: { walk: 20, fly: 60 },
    abilities: { str: 16, dex: 12, con: 13, int: 9, wis: 12, cha: 10 },
    skills: 'Perception +5, Stealth +3',
    senses: 'Passive Perception 15', languages: "Understands Common and Elvish but can't speak", habitats: ['mountain', 'hill'],
    traits: [{ name: 'Flyby', text: 'Flying out of an enemy\'s reach does not provoke Opportunity Attacks.' }],
    actions: [
      { name: 'Multiattack', text: 'One Gore and one Talons attack.' },
      { name: 'Gore', toHit: 5, damage: '1d8 + 3 Piercing', text: 'Melee, reach 5 ft. +2d8 Piercing if it moved 30+ feet straight at the target first.' },
      { name: 'Talons', toHit: 5, damage: '2d4 + 3 Piercing', text: 'Melee, reach 5 ft. A Humanoid dropped to 0 HP by it is killed outright.' },
    ],
  },
  {
    // Sticks to Snakes turns sticks into these.
    id: 'venomous-snake', name: 'Venomous Snake', source: 'mm2024', size: 'tiny', type: 'Beast', cr: 0.125,
    ac: 12, hp: 5, hitDice: '2d4', speed: { walk: 30, swim: 30 },
    abilities: { str: 2, dex: 15, con: 11, int: 1, wis: 10, cha: 3 },
    senses: 'Blindsight 10 ft., Passive Perception 10', languages: 'None', habitats: ['desert', 'grassland', 'swamp', 'forest'],
    actions: [{ name: 'Bite', toHit: 4, damage: '1d4 + 2 Piercing', text: 'Melee, reach 5 ft. Plus 1d6 Poison damage.' }],
  },
];
