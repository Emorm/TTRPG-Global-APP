import type { BeastDef } from '../types';

/**
 * Every Beast in the SRD 5.2.1 (2024), plus the Find Familiar / Pact of the Chain forms the SRD 5.2.1
 * has (Imp, Pseudodragon, Quasit, Skeleton, Sphinx of Wonder, Sprite, Venomous Snake). Numbers follow
 * the SRD stat blocks; all text is in our own words. SRD 5.2.1 is CC-BY-4.0.
 */
export const SRD_BEASTS: BeastDef[] = [
  {
    id: "allosaurus", name: "Allosaurus", source: 'srd', size: 'large', type: "Beast", cr: 2,
    ac: 13, hp: 51, hitDice: "6d10 + 18", speed: { walk: 60 },
    abilities: { str: 19, dex: 13, con: 17, int: 2, wis: 12, cha: 5 },
    skills: "Perception +5", senses: "Passive Perception 15", habitats: ["forest", "grassland"],
    actions: [
      { name: "Bite", toHit: 6, damage: "2d10 + 4 Piercing", text: "Melee, reach 5 ft." },
      { name: "Claws", toHit: 6, damage: "1d8 + 4 Slashing", text: "Melee, reach 5 ft. If it moved 30+ feet straight at a Large or smaller target just before hitting, the target falls Prone and the allosaurus can make one Bite attack against it." },
    ],
  },
  {
    id: "ankylosaurus", name: "Ankylosaurus", source: 'srd', size: 'huge', type: "Beast", cr: 3,
    ac: 15, hp: 68, hitDice: "8d12 + 16", speed: { walk: 30 },
    abilities: { str: 19, dex: 11, con: 15, int: 2, wis: 12, cha: 5 },
    saves: "STR +6", senses: "Passive Perception 11", habitats: ["forest", "grassland"],
    actions: [
      { name: "Multiattack", text: "Two Tail attacks." },
      { name: "Tail", toHit: 6, damage: "1d10 + 4 Bludgeoning", text: "Melee, reach 10 ft. A Huge or smaller target falls Prone." },
    ],
  },
  {
    id: "ape", name: "Ape", source: 'srd', size: 'medium', type: "Beast", cr: 0.5,
    ac: 12, hp: 19, hitDice: "3d8 + 6", speed: { walk: 30, climb: 30 },
    abilities: { str: 16, dex: 14, con: 14, int: 6, wis: 12, cha: 7 },
    skills: "Athletics +5, Perception +3", senses: "Passive Perception 13", habitats: ["forest"],
    actions: [
      { name: "Multiattack", text: "Two Fist attacks." },
      { name: "Fist", toHit: 5, damage: "1d4 + 3 Bludgeoning", text: "Melee, reach 5 ft." },
      { name: "Rock", toHit: 5, damage: "2d6 + 3 Bludgeoning", text: "Recharge 6. Ranged, 25/50 ft." },
    ],
  },
  {
    id: "archelon", name: "Archelon", source: 'srd', size: 'huge', type: "Beast", cr: 4,
    ac: 17, hp: 90, hitDice: "12d12 + 12", speed: { walk: 20, swim: 80 },
    abilities: { str: 18, dex: 16, con: 13, int: 4, wis: 14, cha: 6 },
    skills: "Stealth +5", senses: "Passive Perception 12", habitats: ["coastal", "underwater"],
    traits: [
      { name: "Amphibious", text: "The archelon breathes both air and water." },
    ],
    actions: [
      { name: "Multiattack", text: "Two Bite attacks." },
      { name: "Bite", toHit: 6, damage: "3d6 + 4 Piercing", text: "Melee, reach 5 ft." },
    ],
  },
  {
    id: "baboon", name: "Baboon", source: 'srd', size: 'small', type: "Beast", cr: 0,
    ac: 12, hp: 3, hitDice: "1d6", speed: { walk: 30, climb: 30 },
    abilities: { str: 8, dex: 14, con: 11, int: 4, wis: 12, cha: 6 },
    senses: "Passive Perception 11", habitats: ["forest", "grassland", "hill"],
    traits: [
      { name: "Pack Tactics", text: "Advantage on attack rolls against a creature if an ally of the baboon is within 5 feet of it and not Incapacitated." },
    ],
    actions: [
      { name: "Bite", toHit: 1, damage: "1d4 - 1 Piercing", text: "Melee, reach 5 ft." },
    ],
  },
  {
    id: "badger", name: "Badger", source: 'srd', size: 'tiny', type: "Beast", cr: 0,
    ac: 11, hp: 5, hitDice: "1d4 + 3", speed: { walk: 20, burrow: 5 },
    abilities: { str: 10, dex: 11, con: 16, int: 2, wis: 12, cha: 5 },
    skills: "Perception +3", senses: "Darkvision 30 ft., Passive Perception 13", habitats: ["forest", "grassland"],
    traits: [
      { name: "Damage Resistance", text: "Poison." },
    ],
    actions: [
      { name: "Bite", toHit: 2, damage: "1 Piercing", text: "Melee, reach 5 ft." },
    ],
  },
  {
    id: "bat", name: "Bat", source: 'srd', size: 'tiny', type: "Beast", cr: 0,
    ac: 12, hp: 1, hitDice: "1d4 - 1", speed: { walk: 5, fly: 30 },
    abilities: { str: 2, dex: 15, con: 8, int: 2, wis: 12, cha: 4 },
    senses: "Blindsight 60 ft., Passive Perception 11", habitats: ["forest", "underdark"],
    actions: [
      { name: "Bite", toHit: 4, damage: "1 Piercing", text: "Melee, reach 5 ft." },
    ],
  },
  {
    id: "black-bear", name: "Black Bear", source: 'srd', size: 'medium', type: "Beast", cr: 0.5,
    ac: 11, hp: 19, hitDice: "3d8 + 6", speed: { walk: 30, climb: 30, swim: 30 },
    abilities: { str: 15, dex: 12, con: 14, int: 2, wis: 12, cha: 7 },
    skills: "Perception +5", senses: "Darkvision 60 ft., Passive Perception 15", habitats: ["forest", "mountain"],
    actions: [
      { name: "Multiattack", text: "Two Rend attacks." },
      { name: "Rend", toHit: 4, damage: "1d6 + 2 Slashing", text: "Melee, reach 5 ft." },
    ],
  },
  {
    id: "blood-hawk", name: "Blood Hawk", source: 'srd', size: 'small', type: "Beast", cr: 0.125,
    ac: 12, hp: 7, hitDice: "2d6", speed: { walk: 10, fly: 60 },
    abilities: { str: 6, dex: 14, con: 10, int: 3, wis: 14, cha: 5 },
    skills: "Perception +6", senses: "Passive Perception 16", habitats: ["grassland", "hill", "mountain"],
    traits: [
      { name: "Pack Tactics", text: "Advantage on attack rolls against a creature if an ally of the hawk is within 5 feet of it and not Incapacitated." },
    ],
    actions: [
      { name: "Beak", toHit: 4, damage: "1d4 + 2 Piercing", text: "Melee, reach 5 ft. Deals 1d8 + 2 Piercing instead if the target is Bloodied." },
    ],
  },
  {
    id: "boar", name: "Boar", source: 'srd', size: 'medium', type: "Beast", cr: 0.25,
    ac: 11, hp: 13, hitDice: "2d8 + 4", speed: { walk: 40 },
    abilities: { str: 13, dex: 11, con: 14, int: 2, wis: 9, cha: 5 },
    senses: "Passive Perception 9", habitats: ["forest", "grassland"],
    traits: [
      { name: "Bloodied Fury", text: "Advantage on attack rolls while Bloodied." },
    ],
    actions: [
      { name: "Gore", toHit: 3, damage: "1d6 + 1 Piercing", text: "Melee, reach 5 ft. If it moved 20+ feet straight at a Medium or smaller target just before hitting, the target takes an extra 1d6 Piercing and falls Prone." },
    ],
  },
  {
    id: "brown-bear", name: "Brown Bear", source: 'srd', size: 'large', type: "Beast", cr: 1,
    ac: 11, hp: 22, hitDice: "3d10 + 6", speed: { walk: 40, climb: 30 },
    abilities: { str: 17, dex: 12, con: 15, int: 2, wis: 13, cha: 7 },
    skills: "Perception +3", senses: "Darkvision 60 ft., Passive Perception 13", habitats: ["forest", "hill", "mountain"],
    actions: [
      { name: "Multiattack", text: "One Bite and one Claw attack." },
      { name: "Bite", toHit: 5, damage: "1d8 + 3 Piercing", text: "Melee, reach 5 ft." },
      { name: "Claw", toHit: 5, damage: "1d4 + 3 Slashing", text: "Melee, reach 5 ft. A Large or smaller target falls Prone." },
    ],
  },
  {
    id: "camel", name: "Camel", source: 'srd', size: 'large', type: "Beast", cr: 0.125,
    ac: 10, hp: 17, hitDice: "2d10 + 6", speed: { walk: 50 },
    abilities: { str: 15, dex: 8, con: 17, int: 2, wis: 11, cha: 5 },
    saves: "CON +5", senses: "Darkvision 60 ft., Passive Perception 10", habitats: ["desert"],
    actions: [
      { name: "Bite", toHit: 4, damage: "1d4 + 2 Bludgeoning", text: "Melee, reach 5 ft." },
    ],
  },
  {
    id: "cat", name: "Cat", source: 'srd', size: 'tiny', type: "Beast", cr: 0,
    ac: 12, hp: 2, hitDice: "1d4", speed: { walk: 40, climb: 40 },
    abilities: { str: 3, dex: 15, con: 10, int: 3, wis: 12, cha: 7 },
    saves: "DEX +4", skills: "Perception +3, Stealth +4", senses: "Darkvision 60 ft., Passive Perception 13", habitats: ["urban", "forest"],
    traits: [
      { name: "Jumper", text: "Uses Dexterity instead of Strength to work out its jump distance." },
    ],
    actions: [
      { name: "Scratch", toHit: 4, damage: "1 Slashing", text: "Melee, reach 5 ft." },
    ],
  },
  {
    id: "constrictor-snake", name: "Constrictor Snake", source: 'srd', size: 'large', type: "Beast", cr: 0.25,
    ac: 13, hp: 13, hitDice: "2d10 + 2", speed: { walk: 30, swim: 30 },
    abilities: { str: 15, dex: 14, con: 12, int: 1, wis: 10, cha: 3 },
    skills: "Perception +2, Stealth +4", senses: "Blindsight 10 ft., Passive Perception 12", habitats: ["forest", "swamp"],
    actions: [
      { name: "Bite", toHit: 4, damage: "1d8 + 2 Piercing", text: "Melee, reach 5 ft." },
      { name: "Constrict", text: "DC 12 Strength save, one Medium or smaller creature it can see within 5 feet. On a failure: 3d4 Bludgeoning damage and Grappled (escape DC 12)." },
    ],
  },
  {
    id: "crab", name: "Crab", source: 'srd', size: 'tiny', type: "Beast", cr: 0,
    ac: 11, hp: 3, hitDice: "1d4 + 1", speed: { walk: 20, swim: 20 },
    abilities: { str: 6, dex: 11, con: 12, int: 1, wis: 8, cha: 2 },
    skills: "Stealth +2", senses: "Blindsight 30 ft., Passive Perception 9", habitats: ["coastal"],
    traits: [
      { name: "Amphibious", text: "The crab breathes both air and water." },
    ],
    actions: [
      { name: "Claw", toHit: 2, damage: "1 Bludgeoning", text: "Melee, reach 5 ft." },
    ],
  },
  {
    id: "crocodile", name: "Crocodile", source: 'srd', size: 'large', type: "Beast", cr: 0.5,
    ac: 12, hp: 13, hitDice: "2d10 + 2", speed: { walk: 20, swim: 30 },
    abilities: { str: 15, dex: 10, con: 13, int: 2, wis: 10, cha: 5 },
    saves: "CON +3", skills: "Stealth +2", senses: "Passive Perception 10", habitats: ["swamp"],
    traits: [
      { name: "Hold Breath", text: "Can hold its breath for 1 hour." },
    ],
    actions: [
      { name: "Bite", toHit: 4, damage: "1d8 + 2 Piercing", text: "Melee, reach 5 ft. A Medium or smaller target is Grappled (escape DC 12) and Restrained while grappled this way." },
    ],
  },
  {
    id: "deer", name: "Deer", source: 'srd', size: 'medium', type: "Beast", cr: 0,
    ac: 13, hp: 4, hitDice: "1d8", speed: { walk: 50 },
    abilities: { str: 11, dex: 16, con: 11, int: 2, wis: 14, cha: 5 },
    skills: "Perception +4", senses: "Darkvision 60 ft., Passive Perception 14", habitats: ["forest", "grassland"],
    traits: [
      { name: "Agile", text: "Moving out of an enemy's reach never provokes an Opportunity Attack against the deer." },
    ],
    actions: [
      { name: "Ram", toHit: 2, damage: "1d4 Bludgeoning", text: "Melee, reach 5 ft." },
    ],
  },
  {
    id: "dire-wolf", name: "Dire Wolf", source: 'srd', size: 'large', type: "Beast", cr: 1,
    ac: 14, hp: 22, hitDice: "3d10 + 6", speed: { walk: 50 },
    abilities: { str: 17, dex: 15, con: 15, int: 3, wis: 12, cha: 7 },
    skills: "Perception +5, Stealth +4", senses: "Darkvision 60 ft., Passive Perception 15", habitats: ["forest", "hill", "arctic"],
    traits: [
      { name: "Pack Tactics", text: "Advantage on attack rolls against a creature if an ally of the wolf is within 5 feet of it and not Incapacitated." },
    ],
    actions: [
      { name: "Bite", toHit: 5, damage: "1d10 + 3 Piercing", text: "Melee, reach 5 ft. A Large or smaller target falls Prone." },
    ],
  },
  {
    id: "draft-horse", name: "Draft Horse", source: 'srd', size: 'large', type: "Beast", cr: 0.25,
    ac: 10, hp: 15, hitDice: "2d10 + 4", speed: { walk: 40 },
    abilities: { str: 18, dex: 10, con: 15, int: 2, wis: 11, cha: 7 },
    senses: "Passive Perception 10", habitats: ["grassland", "urban"],
    actions: [
      { name: "Hooves", toHit: 6, damage: "1d4 + 4 Bludgeoning", text: "Melee, reach 5 ft." },
    ],
  },
  {
    id: "eagle", name: "Eagle", source: 'srd', size: 'small', type: "Beast", cr: 0,
    ac: 12, hp: 4, hitDice: "1d6 + 1", speed: { walk: 10, fly: 60 },
    abilities: { str: 6, dex: 15, con: 12, int: 2, wis: 14, cha: 7 },
    skills: "Perception +6", senses: "Passive Perception 16", habitats: ["grassland", "hill", "mountain"],
    actions: [
      { name: "Talons", toHit: 4, damage: "1d4 + 2 Slashing", text: "Melee, reach 5 ft." },
    ],
  },
  {
    id: "elephant", name: "Elephant", source: 'srd', size: 'huge', type: "Beast", cr: 4,
    ac: 12, hp: 76, hitDice: "8d12 + 24", speed: { walk: 40 },
    abilities: { str: 22, dex: 9, con: 17, int: 3, wis: 11, cha: 6 },
    senses: "Passive Perception 10", habitats: ["grassland"],
    actions: [
      { name: "Multiattack", text: "Two Gore attacks." },
      { name: "Gore", toHit: 8, damage: "2d8 + 6 Piercing", text: "Melee, reach 5 ft. If it moved 20+ feet straight at a Huge or smaller target just before hitting, the target falls Prone." },
    ],
    bonusActions: [
      { name: "Trample", text: "DC 16 Dexterity save, one Prone creature within 5 feet. Failure: 2d10 + 6 Bludgeoning damage. Success: half." },
    ],
  },
  {
    id: "elk", name: "Elk", source: 'srd', size: 'large', type: "Beast", cr: 0.25,
    ac: 10, hp: 11, hitDice: "2d10", speed: { walk: 50 },
    abilities: { str: 16, dex: 10, con: 11, int: 2, wis: 10, cha: 6 },
    skills: "Perception +2", senses: "Darkvision 60 ft., Passive Perception 12", habitats: ["arctic", "forest", "grassland", "hill"],
    actions: [
      { name: "Ram", toHit: 5, damage: "1d6 + 3 Bludgeoning", text: "Melee, reach 5 ft. If it moved 20+ feet straight at a Large or smaller target just before hitting, the target takes an extra 1d6 Bludgeoning and falls Prone." },
    ],
  },
  {
    id: "frog", name: "Frog", source: 'srd', size: 'tiny', type: "Beast", cr: 0,
    ac: 11, hp: 1, hitDice: "1d4 - 1", speed: { walk: 20, swim: 20 },
    abilities: { str: 1, dex: 13, con: 8, int: 1, wis: 8, cha: 3 },
    skills: "Perception +1, Stealth +3", senses: "Darkvision 30 ft., Passive Perception 11", habitats: ["swamp", "forest"],
    traits: [
      { name: "Amphibious", text: "The frog breathes both air and water." },
      { name: "Standing Leap", text: "Long Jump up to 10 feet and High Jump up to 5 feet, running start or not." },
    ],
    actions: [
      { name: "Bite", toHit: 3, damage: "1 Piercing", text: "Melee, reach 5 ft." },
    ],
  },
  {
    id: "giant-ape", name: "Giant Ape", source: 'srd', size: 'huge', type: "Beast", cr: 7,
    ac: 12, hp: 168, hitDice: "16d12 + 64", speed: { walk: 40, climb: 40 },
    abilities: { str: 23, dex: 14, con: 18, int: 5, wis: 12, cha: 7 },
    skills: "Athletics +9, Perception +4, Survival +4", senses: "Passive Perception 14", habitats: ["forest"],
    actions: [
      { name: "Multiattack", text: "Two Fist attacks." },
      { name: "Fist", toHit: 9, damage: "3d10 + 6 Bludgeoning", text: "Melee, reach 10 ft." },
      { name: "Boulder Toss", text: "Recharge 6. Throws a boulder at a point it can see within 90 feet: DC 17 Dexterity save for each creature in a 5-foot-radius Sphere there. Failure: 7d6 Bludgeoning damage, and Large or smaller targets fall Prone. Success: half damage only." },
    ],
    bonusActions: [
      { name: "Leap", text: "Jumps up to 30 feet for 10 feet of movement." },
    ],
  },
  {
    id: "giant-badger", name: "Giant Badger", source: 'srd', size: 'medium', type: "Beast", cr: 0.25,
    ac: 13, hp: 15, hitDice: "2d8 + 6", speed: { walk: 30, burrow: 10 },
    abilities: { str: 13, dex: 10, con: 17, int: 2, wis: 12, cha: 5 },
    skills: "Perception +3", senses: "Darkvision 60 ft., Passive Perception 13", habitats: ["forest", "grassland"],
    traits: [
      { name: "Damage Resistance", text: "Poison." },
    ],
    actions: [
      { name: "Bite", toHit: 3, damage: "2d4 + 1 Piercing", text: "Melee, reach 5 ft." },
    ],
  },
  {
    id: "giant-bat", name: "Giant Bat", source: 'srd', size: 'large', type: "Beast", cr: 0.25,
    ac: 13, hp: 22, hitDice: "4d10", speed: { walk: 10, fly: 60 },
    abilities: { str: 15, dex: 16, con: 11, int: 2, wis: 12, cha: 6 },
    senses: "Blindsight 120 ft., Passive Perception 11", habitats: ["forest", "underdark"],
    actions: [
      { name: "Bite", toHit: 5, damage: "1d6 + 3 Piercing", text: "Melee, reach 5 ft." },
    ],
  },
  {
    id: "giant-boar", name: "Giant Boar", source: 'srd', size: 'large', type: "Beast", cr: 2,
    ac: 13, hp: 42, hitDice: "5d10 + 15", speed: { walk: 40 },
    abilities: { str: 17, dex: 10, con: 16, int: 2, wis: 7, cha: 5 },
    saves: "STR +5", senses: "Passive Perception 8", habitats: ["forest", "grassland"],
    traits: [
      { name: "Bloodied Fury", text: "Advantage on melee attack rolls while Bloodied." },
    ],
    actions: [
      { name: "Gore", toHit: 5, damage: "2d6 + 3 Piercing", text: "Melee, reach 5 ft. If it moved 20+ feet straight at a Large or smaller target just before hitting, the target takes an extra 2d6 Piercing and falls Prone." },
    ],
  },
  {
    id: "giant-centipede", name: "Giant Centipede", source: 'srd', size: 'small', type: "Beast", cr: 0.25,
    ac: 14, hp: 9, hitDice: "2d6 + 2", speed: { walk: 30, climb: 30 },
    abilities: { str: 5, dex: 14, con: 12, int: 1, wis: 7, cha: 3 },
    senses: "Blindsight 30 ft., Passive Perception 8", habitats: ["underdark", "forest"],
    actions: [
      { name: "Bite", toHit: 4, damage: "1d4 + 2 Piercing", text: "Melee, reach 5 ft. The target is also Poisoned until the start of the centipede's next turn." },
    ],
  },
  {
    id: "giant-constrictor-snake", name: "Giant Constrictor Snake", source: 'srd', size: 'huge', type: "Beast", cr: 2,
    ac: 12, hp: 60, hitDice: "8d12 + 8", speed: { walk: 30, swim: 30 },
    abilities: { str: 19, dex: 14, con: 12, int: 1, wis: 10, cha: 3 },
    skills: "Perception +2", senses: "Blindsight 10 ft., Passive Perception 12", habitats: ["forest", "swamp"],
    actions: [
      { name: "Multiattack", text: "One Bite attack, then Constrict." },
      { name: "Bite", toHit: 6, damage: "2d6 + 4 Piercing", text: "Melee, reach 10 ft." },
      { name: "Constrict", text: "DC 14 Strength save, one Large or smaller creature it can see within 10 feet. On a failure: 2d8 + 4 Bludgeoning damage and Grappled (escape DC 14)." },
    ],
  },
  {
    id: "giant-crab", name: "Giant Crab", source: 'srd', size: 'medium', type: "Beast", cr: 0.125,
    ac: 15, hp: 13, hitDice: "3d8", speed: { walk: 30, swim: 30 },
    abilities: { str: 13, dex: 13, con: 11, int: 1, wis: 9, cha: 3 },
    skills: "Stealth +3", senses: "Blindsight 30 ft., Passive Perception 9", habitats: ["coastal"],
    traits: [
      { name: "Amphibious", text: "The crab breathes both air and water." },
    ],
    actions: [
      { name: "Claw", toHit: 3, damage: "1d6 + 1 Bludgeoning", text: "Melee, reach 5 ft. A Medium or smaller target is Grappled (escape DC 11); it has two claws to grapple with." },
    ],
  },
  {
    id: "giant-crocodile", name: "Giant Crocodile", source: 'srd', size: 'huge', type: "Beast", cr: 5,
    ac: 14, hp: 85, hitDice: "9d12 + 27", speed: { walk: 30, swim: 50 },
    abilities: { str: 21, dex: 9, con: 17, int: 2, wis: 10, cha: 7 },
    skills: "Stealth +5", senses: "Passive Perception 10", habitats: ["swamp"],
    traits: [
      { name: "Hold Breath", text: "Can hold its breath for 1 hour." },
    ],
    actions: [
      { name: "Multiattack", text: "One Bite and one Tail attack." },
      { name: "Bite", toHit: 8, damage: "3d10 + 5 Piercing", text: "Melee, reach 5 ft. A Large or smaller target is Grappled (escape DC 15), Restrained while grappled, and can't be hit by the Tail." },
      { name: "Tail", toHit: 8, damage: "3d8 + 5 Bludgeoning", text: "Melee, reach 10 ft. A Large or smaller target falls Prone." },
    ],
  },
  {
    id: "giant-fire-beetle", name: "Giant Fire Beetle", source: 'srd', size: 'small', type: "Beast", cr: 0,
    ac: 13, hp: 4, hitDice: "1d6 + 1", speed: { walk: 30, climb: 30 },
    abilities: { str: 8, dex: 10, con: 12, int: 1, wis: 7, cha: 3 },
    senses: "Blindsight 30 ft., Passive Perception 8", habitats: ["underdark"],
    traits: [
      { name: "Damage Resistance", text: "Fire." },
      { name: "Illumination", text: "Gives off Bright Light in a 10-foot radius and Dim Light 10 feet beyond that." },
    ],
    actions: [
      { name: "Bite", toHit: 1, damage: "1 Fire", text: "Melee, reach 5 ft." },
    ],
  },
  {
    id: "giant-fly", name: "Giant Fly", source: 'srd', size: 'large', type: "Beast", cr: 0,
    ac: 11, hp: 19, hitDice: "3d10 + 3", speed: { walk: 30, fly: 60 },
    abilities: { str: 14, dex: 13, con: 13, int: 2, wis: 10, cha: 3 },
    senses: "Darkvision 60 ft., Passive Perception 10", habitats: ["any"],
    actions: [],
  },
  {
    id: "giant-frog", name: "Giant Frog", source: 'srd', size: 'medium', type: "Beast", cr: 0.25,
    ac: 11, hp: 18, hitDice: "4d8", speed: { walk: 30, swim: 30 },
    abilities: { str: 12, dex: 13, con: 11, int: 2, wis: 10, cha: 3 },
    skills: "Perception +2, Stealth +4", senses: "Darkvision 30 ft., Passive Perception 12", habitats: ["swamp", "forest"],
    traits: [
      { name: "Amphibious", text: "The frog breathes both air and water." },
      { name: "Standing Leap", text: "Long Jump up to 20 feet and High Jump up to 10 feet, running start or not." },
    ],
    actions: [
      { name: "Bite", toHit: 3, damage: "1d6 + 2 Piercing", text: "Melee, reach 5 ft. A Medium or smaller target is Grappled (escape DC 11)." },
      { name: "Swallow", text: "Swallows a Small or smaller creature it is grappling. Inside, the target is no longer Grappled but is Blinded and Restrained, with Total Cover from outside. The frog can't Bite while it holds someone. At the end of the frog's next turn the target takes 2d4 Acid damage; if it survives, it is spat out Prone. If the frog dies, the target is freed and can crawl out using 5 feet of movement, ending Prone." },
    ],
  },
  {
    id: "giant-goat", name: "Giant Goat", source: 'srd', size: 'large', type: "Beast", cr: 0.5,
    ac: 11, hp: 19, hitDice: "3d10 + 3", speed: { walk: 40, climb: 30 },
    abilities: { str: 17, dex: 13, con: 12, int: 3, wis: 12, cha: 6 },
    saves: "STR +5", skills: "Perception +3", senses: "Darkvision 60 ft., Passive Perception 13", habitats: ["hill", "mountain"],
    actions: [
      { name: "Ram", toHit: 5, damage: "1d6 + 3 Bludgeoning", text: "Melee, reach 5 ft. If it moved 20+ feet straight at a Large or smaller target just before hitting, the target takes an extra 2d4 Bludgeoning and falls Prone." },
    ],
  },
  {
    id: "giant-hyena", name: "Giant Hyena", source: 'srd', size: 'large', type: "Beast", cr: 1,
    ac: 12, hp: 45, hitDice: "6d10 + 12", speed: { walk: 50 },
    abilities: { str: 16, dex: 14, con: 14, int: 2, wis: 12, cha: 7 },
    skills: "Perception +3", senses: "Darkvision 60 ft., Passive Perception 13", habitats: ["desert", "grassland"],
    actions: [
      { name: "Bite", toHit: 5, damage: "2d6 + 3 Piercing", text: "Melee, reach 5 ft." },
    ],
    bonusActions: [
      { name: "Rampage", text: "1/Day. Right after it damages a creature that was already Bloodied, it moves up to half its Speed and makes one Bite attack." },
    ],
  },
  {
    id: "giant-lizard", name: "Giant Lizard", source: 'srd', size: 'large', type: "Beast", cr: 0.25,
    ac: 12, hp: 19, hitDice: "3d10 + 3", speed: { walk: 40, climb: 40 },
    abilities: { str: 15, dex: 12, con: 13, int: 2, wis: 10, cha: 5 },
    saves: "DEX +3", senses: "Darkvision 60 ft., Passive Perception 10", habitats: ["desert", "forest", "underdark"],
    traits: [
      { name: "Spider Climb", text: "The lizard climbs difficult surfaces, even upside down on ceilings, with no ability check." },
    ],
    actions: [
      { name: "Bite", toHit: 4, damage: "1d8 + 2 Piercing", text: "Melee, reach 5 ft." },
    ],
  },
  {
    id: "giant-octopus", name: "Giant Octopus", source: 'srd', size: 'large', type: "Beast", cr: 1,
    ac: 11, hp: 45, hitDice: "7d10 + 7", speed: { walk: 10, swim: 60 },
    abilities: { str: 17, dex: 13, con: 13, int: 5, wis: 10, cha: 4 },
    skills: "Perception +4, Stealth +5", senses: "Darkvision 60 ft., Passive Perception 14", habitats: ["underwater"],
    traits: [
      { name: "Water Breathing", text: "Breathes only underwater; out of water it can hold its breath for 1 hour." },
    ],
    actions: [
      { name: "Tentacles", toHit: 5, damage: "2d6 + 3 Bludgeoning", text: "Melee, reach 10 ft. A Medium or smaller target is Grappled (escape DC 13) by all eight tentacles and Restrained while grappled." },
    ],
    reactions: [
      { name: "Ink Cloud", text: "1/Day. When it takes damage underwater, it squirts ink filling a 10-foot Cube around itself, then moves up to its Swim Speed. The Cube is Heavily Obscured for 1 minute or until a strong current clears it." },
    ],
  },
  {
    id: "giant-rat", name: "Giant Rat", source: 'srd', size: 'small', type: "Beast", cr: 0.125,
    ac: 13, hp: 7, hitDice: "2d6", speed: { walk: 30, climb: 30 },
    abilities: { str: 7, dex: 16, con: 11, int: 2, wis: 10, cha: 4 },
    saves: "DEX +5", skills: "Perception +2", senses: "Darkvision 60 ft., Passive Perception 12", habitats: ["urban", "underdark"],
    traits: [
      { name: "Pack Tactics", text: "Advantage on attack rolls against a creature if an ally of the rat is within 5 feet of it and not Incapacitated." },
    ],
    actions: [
      { name: "Bite", toHit: 5, damage: "1d4 + 3 Piercing", text: "Melee, reach 5 ft." },
    ],
  },
  {
    id: "giant-scorpion", name: "Giant Scorpion", source: 'srd', size: 'large', type: "Beast", cr: 3,
    ac: 15, hp: 52, hitDice: "7d10 + 14", speed: { walk: 40 },
    abilities: { str: 16, dex: 13, con: 15, int: 1, wis: 9, cha: 3 },
    senses: "Blindsight 60 ft., Passive Perception 9", habitats: ["desert"],
    actions: [
      { name: "Multiattack", text: "Two Claw attacks and one Sting attack." },
      { name: "Claw", toHit: 5, damage: "1d6 + 3 Bludgeoning", text: "Melee, reach 5 ft. A Large or smaller target is Grappled (escape DC 13); it has two claws to grapple with." },
      { name: "Sting", toHit: 5, damage: "1d8 + 3 Piercing + 2d10 Poison", text: "Melee, reach 5 ft." },
    ],
  },
  {
    id: "giant-seahorse", name: "Giant Seahorse", source: 'srd', size: 'large', type: "Beast", cr: 0.5,
    ac: 14, hp: 16, hitDice: "3d10", speed: { walk: 5, swim: 40 },
    abilities: { str: 15, dex: 12, con: 11, int: 2, wis: 12, cha: 5 },
    senses: "Passive Perception 11", habitats: ["underwater"],
    traits: [
      { name: "Water Breathing", text: "The seahorse breathes only underwater." },
    ],
    actions: [
      { name: "Ram", toHit: 4, damage: "2d6 + 2 Bludgeoning", text: "Melee, reach 5 ft. Deals 2d8 + 2 Bludgeoning instead if it moved 20+ feet straight at the target just before hitting." },
    ],
    bonusActions: [
      { name: "Bubble Dash", text: "Underwater only: moves up to half its Swim Speed without provoking Opportunity Attacks." },
    ],
  },
  {
    id: "giant-shark", name: "Giant Shark", source: 'srd', size: 'huge', type: "Beast", cr: 5,
    ac: 13, hp: 92, hitDice: "8d12 + 40", speed: { walk: 5, swim: 60 },
    abilities: { str: 23, dex: 11, con: 21, int: 1, wis: 10, cha: 5 },
    skills: "Perception +3", senses: "Blindsight 60 ft., Passive Perception 13", habitats: ["underwater"],
    traits: [
      { name: "Water Breathing", text: "The shark breathes only underwater." },
    ],
    actions: [
      { name: "Multiattack", text: "Two Bite attacks." },
      { name: "Bite", toHit: 9, damage: "3d10 + 6 Piercing", text: "Has Advantage if the target is missing any Hit Points. Melee, reach 5 ft." },
    ],
  },
  {
    id: "giant-spider", name: "Giant Spider", source: 'srd', size: 'large', type: "Beast", cr: 1,
    ac: 14, hp: 26, hitDice: "4d10 + 4", speed: { walk: 30, climb: 30 },
    abilities: { str: 14, dex: 16, con: 12, int: 2, wis: 11, cha: 4 },
    skills: "Perception +4, Stealth +7", senses: "Darkvision 60 ft., Passive Perception 14", habitats: ["forest", "underdark"],
    traits: [
      { name: "Spider Climb", text: "The spider climbs difficult surfaces, even upside down on ceilings, with no ability check." },
      { name: "Web Walker", text: "Webs never hinder its movement, and it senses where any creature touching the same web is." },
    ],
    actions: [
      { name: "Bite", toHit: 5, damage: "1d8 + 3 Piercing + 2d6 Poison", text: "Melee, reach 5 ft." },
      { name: "Web", text: "Recharge 5-6. DC 13 Dexterity save, one creature it can see within 60 feet. Failure: Restrained until the web is destroyed (AC 10, 5 HP, Vulnerability to Fire, Immunity to Poison and Psychic)." },
    ],
  },
  {
    id: "giant-toad", name: "Giant Toad", source: 'srd', size: 'large', type: "Beast", cr: 1,
    ac: 11, hp: 39, hitDice: "6d10 + 6", speed: { walk: 30, swim: 30 },
    abilities: { str: 15, dex: 13, con: 13, int: 2, wis: 10, cha: 3 },
    senses: "Darkvision 60 ft., Passive Perception 10", habitats: ["swamp", "forest"],
    traits: [
      { name: "Amphibious", text: "The toad breathes both air and water." },
      { name: "Standing Leap", text: "Long Jump up to 20 feet and High Jump up to 10 feet, running start or not." },
    ],
    actions: [
      { name: "Bite", toHit: 4, damage: "1d6 + 2 Piercing + 2d4 Poison", text: "Melee, reach 5 ft. A Medium or smaller target is Grappled (escape DC 12)." },
      { name: "Swallow", text: "Swallows a Medium or smaller creature it is grappling (one at a time). Inside, the target is no longer Grappled but is Blinded and Restrained, has Total Cover from outside, and takes 3d6 Acid damage at the end of each of the toad's turns. No Bite while it holds someone. If the toad dies, the target is freed and can crawl out using 5 feet of movement, ending Prone." },
    ],
  },
  {
    id: "giant-venomous-snake", name: "Giant Venomous Snake", source: 'srd', size: 'medium', type: "Beast", cr: 0.25,
    ac: 14, hp: 11, hitDice: "2d8 + 2", speed: { walk: 40, swim: 40 },
    abilities: { str: 10, dex: 18, con: 13, int: 2, wis: 10, cha: 3 },
    skills: "Perception +2", senses: "Blindsight 10 ft., Passive Perception 12", habitats: ["desert", "forest", "swamp"],
    actions: [
      { name: "Bite", toHit: 6, damage: "1d4 + 4 Piercing + 1d8 Poison", text: "Melee, reach 10 ft." },
    ],
  },
  {
    id: "giant-wasp", name: "Giant Wasp", source: 'srd', size: 'medium', type: "Beast", cr: 0.5,
    ac: 13, hp: 22, hitDice: "5d8", speed: { walk: 10, fly: 50 },
    abilities: { str: 10, dex: 14, con: 10, int: 1, wis: 10, cha: 3 },
    senses: "Passive Perception 10", habitats: ["forest", "grassland"],
    traits: [
      { name: "Flyby", text: "Flying out of an enemy's reach never provokes an Opportunity Attack against the wasp." },
    ],
    actions: [
      { name: "Sting", toHit: 4, damage: "1d6 + 2 Piercing + 2d4 Poison", text: "Melee, reach 5 ft." },
    ],
  },
  {
    id: "giant-weasel", name: "Giant Weasel", source: 'srd', size: 'medium', type: "Beast", cr: 0.125,
    ac: 13, hp: 9, hitDice: "2d8", speed: { walk: 40, climb: 30 },
    abilities: { str: 11, dex: 17, con: 10, int: 4, wis: 12, cha: 5 },
    skills: "Acrobatics +5, Perception +3, Stealth +5", senses: "Darkvision 60 ft., Passive Perception 13", habitats: ["forest", "grassland", "hill"],
    actions: [
      { name: "Bite", toHit: 5, damage: "1d4 + 3 Piercing", text: "Melee, reach 5 ft." },
    ],
  },
  {
    id: "giant-wolf-spider", name: "Giant Wolf Spider", source: 'srd', size: 'medium', type: "Beast", cr: 0.25,
    ac: 13, hp: 11, hitDice: "2d8 + 2", speed: { walk: 40, climb: 40 },
    abilities: { str: 12, dex: 16, con: 13, int: 3, wis: 12, cha: 4 },
    skills: "Perception +3, Stealth +7", senses: "Blindsight 10 ft., Darkvision 60 ft., Passive Perception 13", habitats: ["desert", "forest", "grassland"],
    traits: [
      { name: "Spider Climb", text: "The spider climbs difficult surfaces, even upside down on ceilings, with no ability check." },
    ],
    actions: [
      { name: "Bite", toHit: 5, damage: "1d4 + 3 Piercing + 2d4 Poison", text: "Melee, reach 5 ft." },
    ],
  },
  {
    id: "goat", name: "Goat", source: 'srd', size: 'medium', type: "Beast", cr: 0,
    ac: 10, hp: 4, hitDice: "1d8", speed: { walk: 40, climb: 30 },
    abilities: { str: 11, dex: 10, con: 11, int: 2, wis: 10, cha: 5 },
    saves: "STR +2", skills: "Perception +2", senses: "Darkvision 60 ft., Passive Perception 12", habitats: ["grassland", "hill", "mountain"],
    actions: [
      { name: "Ram", toHit: 2, damage: "1 Bludgeoning", text: "Melee, reach 5 ft. Deals 1d4 Bludgeoning instead if it moved 20+ feet straight at the target just before hitting." },
    ],
  },
  {
    id: "hawk", name: "Hawk", source: 'srd', size: 'tiny', type: "Beast", cr: 0,
    ac: 13, hp: 1, hitDice: "1d4 - 1", speed: { walk: 10, fly: 60 },
    abilities: { str: 5, dex: 16, con: 8, int: 2, wis: 14, cha: 6 },
    skills: "Perception +6", senses: "Passive Perception 16", habitats: ["forest", "grassland", "mountain"],
    actions: [
      { name: "Talons", toHit: 5, damage: "1 Slashing", text: "Melee, reach 5 ft." },
    ],
  },
  {
    id: "hippopotamus", name: "Hippopotamus", source: 'srd', size: 'large', type: "Beast", cr: 4,
    ac: 14, hp: 82, hitDice: "11d10 + 22", speed: { walk: 30, swim: 30 },
    abilities: { str: 21, dex: 7, con: 15, int: 2, wis: 12, cha: 4 },
    saves: "STR +7", skills: "Perception +3", senses: "Passive Perception 13", habitats: ["swamp", "grassland"],
    traits: [
      { name: "Hold Breath", text: "Can hold its breath for 10 minutes." },
    ],
    actions: [
      { name: "Multiattack", text: "Two Bite attacks." },
      { name: "Bite", toHit: 7, damage: "2d10 + 5 Piercing", text: "Melee, reach 5 ft." },
    ],
  },
  {
    id: "hunter-shark", name: "Hunter Shark", source: 'srd', size: 'large', type: "Beast", cr: 2,
    ac: 12, hp: 45, hitDice: "6d10 + 12", speed: { walk: 5, swim: 40 },
    abilities: { str: 18, dex: 14, con: 15, int: 1, wis: 10, cha: 4 },
    skills: "Perception +2", senses: "Blindsight 60 ft., Passive Perception 12", habitats: ["underwater"],
    traits: [
      { name: "Water Breathing", text: "The shark breathes only underwater." },
    ],
    actions: [
      { name: "Bite", toHit: 6, damage: "3d6 + 4 Piercing", text: "Has Advantage if the target is missing any Hit Points. Melee, reach 5 ft." },
    ],
  },
  {
    id: "hyena", name: "Hyena", source: 'srd', size: 'medium', type: "Beast", cr: 0,
    ac: 11, hp: 5, hitDice: "1d8 + 1", speed: { walk: 50 },
    abilities: { str: 11, dex: 13, con: 12, int: 2, wis: 12, cha: 5 },
    skills: "Perception +3", senses: "Darkvision 60 ft., Passive Perception 13", habitats: ["desert", "grassland"],
    traits: [
      { name: "Pack Tactics", text: "Advantage on attack rolls against a creature if an ally of the hyena is within 5 feet of it and not Incapacitated." },
    ],
    actions: [
      { name: "Bite", toHit: 2, damage: "1d6 Piercing", text: "Melee, reach 5 ft." },
    ],
  },
  {
    id: "jackal", name: "Jackal", source: 'srd', size: 'small', type: "Beast", cr: 0,
    ac: 12, hp: 3, hitDice: "1d6", speed: { walk: 40 },
    abilities: { str: 8, dex: 15, con: 11, int: 3, wis: 12, cha: 6 },
    skills: "Perception +5, Stealth +4", senses: "Darkvision 90 ft., Passive Perception 15", habitats: ["desert", "grassland"],
    actions: [
      { name: "Bite", toHit: 1, damage: "1d4 - 1 Piercing", text: "Melee, reach 5 ft." },
    ],
  },
  {
    id: "killer-whale", name: "Killer Whale", source: 'srd', size: 'huge', type: "Beast", cr: 3,
    ac: 12, hp: 90, hitDice: "12d12 + 12", speed: { walk: 5, swim: 60 },
    abilities: { str: 19, dex: 14, con: 13, int: 3, wis: 12, cha: 7 },
    skills: "Perception +3, Stealth +4", senses: "Blindsight 120 ft., Passive Perception 13", habitats: ["underwater", "arctic"],
    traits: [
      { name: "Hold Breath", text: "Can hold its breath for 30 minutes." },
    ],
    actions: [
      { name: "Bite", toHit: 6, damage: "5d6 + 4 Piercing", text: "Melee, reach 5 ft." },
    ],
  },
  {
    id: "lion", name: "Lion", source: 'srd', size: 'large', type: "Beast", cr: 1,
    ac: 12, hp: 22, hitDice: "4d10", speed: { walk: 50 },
    abilities: { str: 17, dex: 15, con: 11, int: 3, wis: 12, cha: 8 },
    skills: "Perception +3, Stealth +4", senses: "Darkvision 60 ft., Passive Perception 13", habitats: ["grassland", "desert"],
    traits: [
      { name: "Pack Tactics", text: "Advantage on attack rolls against a creature if an ally of the lion is within 5 feet of it and not Incapacitated." },
      { name: "Running Leap", text: "After a 10-foot running start, its Long Jump reaches 25 feet." },
    ],
    actions: [
      { name: "Multiattack", text: "Two Rend attacks; one can be swapped for Roar." },
      { name: "Rend", toHit: 5, damage: "1d8 + 3 Slashing", text: "Melee, reach 5 ft." },
      { name: "Roar", text: "DC 11 Wisdom save, one creature within 15 feet. Failure: Frightened until the start of the lion's next turn." },
    ],
  },
  {
    id: "lizard", name: "Lizard", source: 'srd', size: 'tiny', type: "Beast", cr: 0,
    ac: 10, hp: 2, hitDice: "1d4", speed: { walk: 20, climb: 20 },
    abilities: { str: 2, dex: 11, con: 10, int: 1, wis: 8, cha: 3 },
    senses: "Darkvision 30 ft., Passive Perception 9", habitats: ["desert", "forest"],
    traits: [
      { name: "Spider Climb", text: "The lizard climbs difficult surfaces, even upside down on ceilings, with no ability check." },
    ],
    actions: [
      { name: "Bite", toHit: 2, damage: "1 Piercing", text: "Melee, reach 5 ft." },
    ],
  },
  {
    id: "mammoth", name: "Mammoth", source: 'srd', size: 'huge', type: "Beast", cr: 6,
    ac: 13, hp: 126, hitDice: "11d12 + 55", speed: { walk: 50 },
    abilities: { str: 24, dex: 9, con: 21, int: 3, wis: 11, cha: 6 },
    saves: "STR +10, CON +8", senses: "Passive Perception 10", habitats: ["arctic"],
    actions: [
      { name: "Multiattack", text: "Two Gore attacks." },
      { name: "Gore", toHit: 10, damage: "2d10 + 7 Piercing", text: "Melee, reach 10 ft. If it moved 20+ feet straight at a Huge or smaller target just before hitting, the target falls Prone." },
    ],
    bonusActions: [
      { name: "Trample", text: "DC 18 Dexterity save, one Prone creature within 5 feet. Failure: 4d10 + 7 Bludgeoning damage. Success: half." },
    ],
  },
  {
    id: "mastiff", name: "Mastiff", source: 'srd', size: 'medium', type: "Beast", cr: 0.125,
    ac: 12, hp: 5, hitDice: "1d8 + 1", speed: { walk: 40 },
    abilities: { str: 13, dex: 14, con: 12, int: 3, wis: 12, cha: 7 },
    skills: "Perception +5", senses: "Darkvision 60 ft., Passive Perception 15", habitats: ["urban"],
    actions: [
      { name: "Bite", toHit: 3, damage: "1d6 + 1 Piercing", text: "Melee, reach 5 ft. A Medium or smaller target falls Prone." },
    ],
  },
  {
    id: "mule", name: "Mule", source: 'srd', size: 'medium', type: "Beast", cr: 0.125,
    ac: 10, hp: 11, hitDice: "2d8 + 2", speed: { walk: 40 },
    abilities: { str: 14, dex: 10, con: 13, int: 2, wis: 10, cha: 5 },
    saves: "STR +4", senses: "Passive Perception 10", habitats: ["urban", "hill"],
    traits: [
      { name: "Beast of Burden", text: "Counts as one size larger when working out its carrying capacity." },
    ],
    actions: [
      { name: "Hooves", toHit: 4, damage: "1d4 + 2 Bludgeoning", text: "Melee, reach 5 ft." },
    ],
  },
  {
    id: "octopus", name: "Octopus", source: 'srd', size: 'small', type: "Beast", cr: 0,
    ac: 12, hp: 3, hitDice: "1d6", speed: { walk: 5, swim: 30 },
    abilities: { str: 4, dex: 15, con: 10, int: 3, wis: 10, cha: 4 },
    skills: "Perception +2, Stealth +6", senses: "Darkvision 30 ft., Passive Perception 12", habitats: ["underwater"],
    traits: [
      { name: "Compression", text: "Can squeeze through a gap 1 inch wide at no extra movement cost." },
      { name: "Water Breathing", text: "The octopus breathes only underwater." },
    ],
    actions: [
      { name: "Tentacles", toHit: 4, damage: "1 Bludgeoning", text: "Melee, reach 5 ft." },
    ],
    reactions: [
      { name: "Ink Cloud", text: "1/Day. When a creature ends its turn within 5 feet of it underwater, it squirts ink filling a 5-foot Cube around itself, then moves up to its Swim Speed. The Cube is Heavily Obscured for 1 minute or until a strong current clears it." },
    ],
  },
  {
    id: "owl", name: "Owl", source: 'srd', size: 'tiny', type: "Beast", cr: 0,
    ac: 11, hp: 1, hitDice: "1d4 - 1", speed: { walk: 5, fly: 60 },
    abilities: { str: 3, dex: 13, con: 8, int: 2, wis: 12, cha: 7 },
    skills: "Perception +5, Stealth +5", senses: "Darkvision 120 ft., Passive Perception 15", habitats: ["forest", "arctic"],
    traits: [
      { name: "Flyby", text: "Flying out of an enemy's reach never provokes an Opportunity Attack against the owl." },
    ],
    actions: [
      { name: "Talons", toHit: 3, damage: "1 Slashing", text: "Melee, reach 5 ft." },
    ],
  },
  {
    id: "panther", name: "Panther", source: 'srd', size: 'medium', type: "Beast", cr: 0.25,
    ac: 13, hp: 13, hitDice: "3d8", speed: { walk: 50, climb: 40 },
    abilities: { str: 14, dex: 16, con: 10, int: 3, wis: 14, cha: 7 },
    skills: "Perception +4, Stealth +6", senses: "Darkvision 60 ft., Passive Perception 14", habitats: ["forest", "grassland"],
    actions: [
      { name: "Rend", toHit: 5, damage: "1d6 + 3 Slashing", text: "Melee, reach 5 ft." },
    ],
    bonusActions: [
      { name: "Nimble Escape", text: "The panther takes the Disengage or Hide action." },
    ],
  },
  {
    id: "piranha", name: "Piranha", source: 'srd', size: 'tiny', type: "Beast", cr: 0,
    ac: 13, hp: 1, hitDice: "1d4 - 1", speed: { walk: 5, swim: 40 },
    abilities: { str: 2, dex: 16, con: 9, int: 1, wis: 7, cha: 2 },
    senses: "Darkvision 60 ft., Passive Perception 8", habitats: ["underwater"],
    traits: [
      { name: "Water Breathing", text: "The piranha breathes only underwater." },
    ],
    actions: [
      { name: "Bite", toHit: 5, damage: "1 Piercing", text: "Has Advantage if the target is missing any Hit Points. Melee, reach 5 ft." },
    ],
  },
  {
    id: "plesiosaurus", name: "Plesiosaurus", source: 'srd', size: 'large', type: "Beast", cr: 2,
    ac: 13, hp: 68, hitDice: "8d10 + 24", speed: { walk: 20, swim: 40 },
    abilities: { str: 18, dex: 15, con: 16, int: 2, wis: 12, cha: 5 },
    skills: "Perception +3, Stealth +4", senses: "Passive Perception 13", habitats: ["underwater", "coastal"],
    traits: [
      { name: "Hold Breath", text: "Can hold its breath for 1 hour." },
    ],
    actions: [
      { name: "Bite", toHit: 6, damage: "2d6 + 4 Piercing", text: "Melee, reach 10 ft." },
    ],
  },
  {
    id: "polar-bear", name: "Polar Bear", source: 'srd', size: 'large', type: "Beast", cr: 2,
    ac: 12, hp: 42, hitDice: "5d10 + 15", speed: { walk: 40, swim: 40 },
    abilities: { str: 20, dex: 14, con: 16, int: 2, wis: 13, cha: 7 },
    skills: "Perception +5, Stealth +4", senses: "Darkvision 60 ft., Passive Perception 15", habitats: ["arctic"],
    traits: [
      { name: "Damage Resistance", text: "Cold." },
    ],
    actions: [
      { name: "Multiattack", text: "Two Rend attacks." },
      { name: "Rend", toHit: 7, damage: "1d8 + 5 Slashing", text: "Melee, reach 5 ft." },
    ],
  },
  {
    id: "pony", name: "Pony", source: 'srd', size: 'medium', type: "Beast", cr: 0.125,
    ac: 10, hp: 11, hitDice: "2d8 + 2", speed: { walk: 40 },
    abilities: { str: 15, dex: 10, con: 13, int: 2, wis: 11, cha: 7 },
    saves: "STR +4", senses: "Passive Perception 10", habitats: ["grassland", "urban"],
    actions: [
      { name: "Hooves", toHit: 4, damage: "1d4 + 2 Bludgeoning", text: "Melee, reach 5 ft." },
    ],
  },
  {
    id: "pteranodon", name: "Pteranodon", source: 'srd', size: 'medium', type: "Beast", cr: 0.25,
    ac: 13, hp: 13, hitDice: "3d8", speed: { walk: 10, fly: 60 },
    abilities: { str: 12, dex: 15, con: 10, int: 2, wis: 9, cha: 5 },
    skills: "Perception +1", senses: "Passive Perception 11", habitats: ["coastal", "mountain"],
    traits: [
      { name: "Flyby", text: "Flying out of an enemy's reach never provokes an Opportunity Attack against the pteranodon." },
    ],
    actions: [
      { name: "Bite", toHit: 4, damage: "1d8 + 2 Piercing", text: "Melee, reach 5 ft." },
    ],
  },
  {
    id: "rat", name: "Rat", source: 'srd', size: 'tiny', type: "Beast", cr: 0,
    ac: 10, hp: 1, hitDice: "1d4 - 1", speed: { walk: 20, climb: 20 },
    abilities: { str: 2, dex: 11, con: 9, int: 2, wis: 10, cha: 4 },
    skills: "Perception +2", senses: "Darkvision 30 ft., Passive Perception 12", habitats: ["urban"],
    traits: [
      { name: "Agile", text: "Moving out of an enemy's reach never provokes an Opportunity Attack against the rat." },
    ],
    actions: [
      { name: "Bite", toHit: 2, damage: "1 Piercing", text: "Melee, reach 5 ft." },
    ],
  },
  {
    id: "raven", name: "Raven", source: 'srd', size: 'tiny', type: "Beast", cr: 0,
    ac: 12, hp: 2, hitDice: "1d4", speed: { walk: 10, fly: 50 },
    abilities: { str: 2, dex: 14, con: 10, int: 5, wis: 13, cha: 6 },
    skills: "Perception +3", senses: "Passive Perception 13", habitats: ["forest", "hill", "urban"],
    traits: [
      { name: "Mimicry", text: "Imitates simple sounds it has heard, like a whisper or chitter. A DC 10 Wisdom (Insight) check reveals the fake." },
    ],
    actions: [
      { name: "Beak", toHit: 4, damage: "1 Piercing", text: "Melee, reach 5 ft." },
    ],
  },
  {
    id: "reef-shark", name: "Reef Shark", source: 'srd', size: 'medium', type: "Beast", cr: 0.5,
    ac: 12, hp: 22, hitDice: "4d8 + 4", speed: { walk: 5, swim: 30 },
    abilities: { str: 14, dex: 15, con: 13, int: 1, wis: 10, cha: 4 },
    skills: "Perception +2", senses: "Blindsight 30 ft., Passive Perception 12", habitats: ["underwater"],
    traits: [
      { name: "Pack Tactics", text: "Advantage on attack rolls against a creature if an ally of the shark is within 5 feet of it and not Incapacitated." },
      { name: "Water Breathing", text: "The shark breathes only underwater." },
    ],
    actions: [
      { name: "Bite", toHit: 4, damage: "2d4 + 2 Piercing", text: "Melee, reach 5 ft." },
    ],
  },
  {
    id: "rhinoceros", name: "Rhinoceros", source: 'srd', size: 'large', type: "Beast", cr: 2,
    ac: 13, hp: 45, hitDice: "6d10 + 12", speed: { walk: 40 },
    abilities: { str: 21, dex: 8, con: 15, int: 2, wis: 12, cha: 6 },
    senses: "Passive Perception 11", habitats: ["grassland"],
    actions: [
      { name: "Gore", toHit: 7, damage: "2d8 + 5 Piercing", text: "Melee, reach 5 ft. If it moved 20+ feet straight at a Large or smaller target just before hitting, the target takes an extra 2d8 Piercing and falls Prone." },
    ],
  },
  {
    id: "riding-horse", name: "Riding Horse", source: 'srd', size: 'large', type: "Beast", cr: 0.25,
    ac: 11, hp: 13, hitDice: "2d10 + 2", speed: { walk: 60 },
    abilities: { str: 16, dex: 13, con: 12, int: 2, wis: 11, cha: 7 },
    senses: "Passive Perception 10", habitats: ["grassland", "urban"],
    actions: [
      { name: "Hooves", toHit: 5, damage: "1d8 + 3 Bludgeoning", text: "Melee, reach 5 ft." },
    ],
  },
  {
    id: "saber-toothed-tiger", name: "Saber-Toothed Tiger", source: 'srd', size: 'large', type: "Beast", cr: 2,
    ac: 13, hp: 52, hitDice: "7d10 + 14", speed: { walk: 40 },
    abilities: { str: 18, dex: 17, con: 15, int: 3, wis: 12, cha: 8 },
    saves: "STR +6, DEX +5", skills: "Perception +5, Stealth +7", senses: "Darkvision 60 ft., Passive Perception 15", habitats: ["arctic", "mountain"],
    traits: [
      { name: "Running Leap", text: "After a 10-foot running start, its Long Jump reaches 25 feet." },
    ],
    actions: [
      { name: "Multiattack", text: "Two Rend attacks." },
      { name: "Rend", toHit: 6, damage: "2d6 + 4 Slashing", text: "Melee, reach 5 ft." },
    ],
    bonusActions: [
      { name: "Nimble Escape", text: "The tiger takes the Disengage or Hide action." },
    ],
  },
  {
    id: "scorpion", name: "Scorpion", source: 'srd', size: 'tiny', type: "Beast", cr: 0,
    ac: 11, hp: 1, hitDice: "1d4 - 1", speed: { walk: 10 },
    abilities: { str: 2, dex: 11, con: 8, int: 1, wis: 8, cha: 2 },
    senses: "Blindsight 10 ft., Passive Perception 9", habitats: ["desert"],
    actions: [
      { name: "Sting", toHit: 2, damage: "1 Piercing + 1d6 Poison", text: "Melee, reach 5 ft." },
    ],
  },
  {
    id: "seahorse", name: "Seahorse", source: 'srd', size: 'tiny', type: "Beast", cr: 0,
    ac: 12, hp: 1, hitDice: "1d4 - 1", speed: { walk: 5, swim: 20 },
    abilities: { str: 1, dex: 12, con: 8, int: 1, wis: 10, cha: 2 },
    skills: "Perception +2, Stealth +5", senses: "Passive Perception 12", habitats: ["underwater"],
    traits: [
      { name: "Water Breathing", text: "The seahorse breathes only underwater." },
    ],
    actions: [
      { name: "Bubble Dash", text: "Underwater only: moves up to its Swim Speed without provoking Opportunity Attacks." },
    ],
  },
  {
    id: "spider", name: "Spider", source: 'srd', size: 'tiny', type: "Beast", cr: 0,
    ac: 12, hp: 1, hitDice: "1d4 - 1", speed: { walk: 20, climb: 20 },
    abilities: { str: 2, dex: 14, con: 8, int: 1, wis: 10, cha: 2 },
    skills: "Stealth +4", senses: "Darkvision 30 ft., Passive Perception 10", habitats: ["forest", "urban"],
    traits: [
      { name: "Spider Climb", text: "The spider climbs difficult surfaces, even upside down on ceilings, with no ability check." },
      { name: "Web Walker", text: "Webs never hinder its movement, and it senses where any creature touching the same web is." },
    ],
    actions: [
      { name: "Bite", toHit: 4, damage: "1 Piercing + 1d4 Poison", text: "Melee, reach 5 ft." },
    ],
  },
  {
    id: "swarm-of-bats", name: "Swarm of Bats", source: 'srd', size: 'large', type: "Beast", cr: 0.25,
    ac: 12, hp: 11, hitDice: "2d10", speed: { walk: 5, fly: 30 },
    abilities: { str: 5, dex: 15, con: 10, int: 2, wis: 12, cha: 4 },
    senses: "Blindsight 60 ft., Passive Perception 11", habitats: ["forest", "underdark"],
    traits: [
      { name: "Swarm", text: "Can share a space with another creature, and squeeze through any gap a Tiny bat fits through. Can't regain Hit Points or gain Temporary Hit Points." },
    ],
    actions: [
      { name: "Bites", toHit: 4, damage: "2d4 Piercing", text: "Melee, reach 5 ft. Only 1d4 Piercing while the swarm is Bloodied." },
    ],
  },
  {
    id: "swarm-of-insects", name: "Swarm of Insects", source: 'srd', size: 'medium', type: "Beast", cr: 0.5,
    ac: 11, hp: 19, hitDice: "3d8 + 6", speed: { walk: 20, fly: 20 },
    abilities: { str: 3, dex: 13, con: 14, int: 1, wis: 7, cha: 1 },
    senses: "Blindsight 30 ft., Passive Perception 8", habitats: ["forest", "swamp", "grassland"],
    traits: [
      { name: "Spider Climb", text: "If the swarm has a Climb Speed, it climbs difficult surfaces, even ceilings, with no ability check." },
      { name: "Swarm", text: "Can share a space with another creature, and squeeze through any gap a Tiny insect fits through. Can't regain Hit Points or gain Temporary Hit Points." },
    ],
    actions: [
      { name: "Bites", toHit: 3, damage: "2d4 + 1 Poison", text: "Melee, reach 5 ft. Only 1d4 + 1 Poison while the swarm is Bloodied." },
    ],
  },
  {
    id: "swarm-of-piranhas", name: "Swarm of Piranhas", source: 'srd', size: 'medium', type: "Beast", cr: 1,
    ac: 13, hp: 28, hitDice: "8d8 - 8", speed: { walk: 5, swim: 40 },
    abilities: { str: 13, dex: 16, con: 9, int: 1, wis: 7, cha: 2 },
    senses: "Darkvision 60 ft., Passive Perception 8", habitats: ["underwater"],
    traits: [
      { name: "Swarm", text: "Can share a space with another creature, and squeeze through any gap a Tiny piranha fits through. Can't regain Hit Points or gain Temporary Hit Points." },
      { name: "Water Breathing", text: "The swarm breathes only underwater." },
    ],
    actions: [
      { name: "Bites", toHit: 5, damage: "2d4 + 3 Piercing", text: "Has Advantage if the target is missing any Hit Points. Melee, reach 5 ft. Only 1d4 + 3 Piercing while the swarm is Bloodied." },
    ],
  },
  {
    id: "swarm-of-rats", name: "Swarm of Rats", source: 'srd', size: 'medium', type: "Beast", cr: 0.25,
    ac: 10, hp: 14, hitDice: "4d8 - 4", speed: { walk: 30, climb: 30 },
    abilities: { str: 9, dex: 11, con: 9, int: 2, wis: 10, cha: 3 },
    senses: "Darkvision 30 ft., Passive Perception 10", habitats: ["urban"],
    traits: [
      { name: "Swarm", text: "Can share a space with another creature, and squeeze through any gap a Tiny rat fits through. Can't regain Hit Points or gain Temporary Hit Points." },
    ],
    actions: [
      { name: "Bites", toHit: 2, damage: "2d4 Piercing", text: "Melee, reach 5 ft. Only 1d4 Piercing while the swarm is Bloodied." },
    ],
  },
  {
    id: "swarm-of-ravens", name: "Swarm of Ravens", source: 'srd', size: 'medium', type: "Beast", cr: 0.25,
    ac: 12, hp: 11, hitDice: "2d8 + 2", speed: { walk: 10, fly: 50 },
    abilities: { str: 6, dex: 14, con: 12, int: 5, wis: 12, cha: 6 },
    skills: "Perception +5", senses: "Passive Perception 15", habitats: ["forest", "hill", "urban"],
    traits: [
      { name: "Swarm", text: "Can share a space with another creature, and squeeze through any gap a Tiny raven fits through. Can't regain Hit Points or gain Temporary Hit Points." },
    ],
    actions: [
      { name: "Beaks", toHit: 4, damage: "1d6 + 2 Piercing", text: "Melee, reach 5 ft. Only 1d4 Piercing while the swarm is Bloodied." },
      { name: "Cacophony", text: "Recharge 6. DC 10 Wisdom save, one creature in the swarm's space. Failure: Deafened until the start of the swarm's next turn, and while Deafened it has Disadvantage on ability checks and attack rolls." },
    ],
  },
  {
    id: "swarm-of-venomous-snakes", name: "Swarm of Venomous Snakes", source: 'srd', size: 'medium', type: "Beast", cr: 2,
    ac: 14, hp: 36, hitDice: "8d8", speed: { walk: 30, swim: 30 },
    abilities: { str: 8, dex: 18, con: 11, int: 1, wis: 10, cha: 3 },
    senses: "Blindsight 10 ft., Passive Perception 10", habitats: ["desert", "forest", "swamp"],
    traits: [
      { name: "Swarm", text: "Can share a space with another creature, and squeeze through any gap a Tiny snake fits through. Can't regain Hit Points or gain Temporary Hit Points." },
    ],
    actions: [
      { name: "Bites", toHit: 6, damage: "1d8 + 4 Piercing + 3d6 Poison", text: "Melee, reach 5 ft. The Piercing part drops to 1d4 + 4 while the swarm is Bloodied; the Poison stays." },
    ],
  },
  {
    id: "tiger", name: "Tiger", source: 'srd', size: 'large', type: "Beast", cr: 1,
    ac: 13, hp: 30, hitDice: "4d10 + 8", speed: { walk: 40 },
    abilities: { str: 17, dex: 16, con: 14, int: 3, wis: 12, cha: 8 },
    skills: "Perception +3, Stealth +7", senses: "Darkvision 60 ft., Passive Perception 13", habitats: ["forest", "grassland"],
    actions: [
      { name: "Rend", toHit: 5, damage: "2d6 + 3 Slashing", text: "Melee, reach 5 ft. A Large or smaller target falls Prone." },
    ],
    bonusActions: [
      { name: "Nimble Escape", text: "The tiger takes the Disengage or Hide action." },
    ],
  },
  {
    id: "triceratops", name: "Triceratops", source: 'srd', size: 'huge', type: "Beast", cr: 5,
    ac: 14, hp: 114, hitDice: "12d12 + 36", speed: { walk: 50 },
    abilities: { str: 22, dex: 9, con: 17, int: 2, wis: 11, cha: 5 },
    senses: "Passive Perception 10", habitats: ["forest", "grassland"],
    actions: [
      { name: "Multiattack", text: "Two Gore attacks." },
      { name: "Gore", toHit: 9, damage: "2d12 + 6 Piercing", text: "Melee, reach 5 ft. If it moved 20+ feet straight at a Huge or smaller target just before hitting, the target takes an extra 2d8 Piercing and falls Prone." },
    ],
  },
  {
    id: "tyrannosaurus-rex", name: "Tyrannosaurus Rex", source: 'srd', size: 'huge', type: "Beast", cr: 8,
    ac: 13, hp: 136, hitDice: "13d12 + 52", speed: { walk: 50 },
    abilities: { str: 25, dex: 10, con: 19, int: 2, wis: 12, cha: 9 },
    saves: "STR +10, WIS +4", skills: "Perception +4", senses: "Passive Perception 14", habitats: ["forest", "grassland"],
    actions: [
      { name: "Multiattack", text: "One Bite and one Tail attack." },
      { name: "Bite", toHit: 10, damage: "4d12 + 7 Piercing", text: "Melee, reach 10 ft. A Large or smaller target is Grappled (escape DC 17), Restrained while grappled, and can't be hit by the Tail." },
      { name: "Tail", toHit: 10, damage: "4d8 + 7 Bludgeoning", text: "Melee, reach 15 ft. A Huge or smaller target falls Prone." },
    ],
  },
  {
    id: "venomous-snake", name: "Venomous Snake", source: 'srd', size: 'tiny', type: "Beast", cr: 0.125,
    ac: 12, hp: 5, hitDice: "2d4", speed: { walk: 30, swim: 30 },
    abilities: { str: 2, dex: 15, con: 11, int: 1, wis: 10, cha: 3 },
    senses: "Blindsight 10 ft., Passive Perception 10", habitats: ["desert", "forest", "swamp"],
    actions: [
      { name: "Bite", toHit: 4, damage: "1d4 + 2 Piercing + 1d6 Poison", text: "Melee, reach 5 ft." },
    ],
  },
  {
    id: "vulture", name: "Vulture", source: 'srd', size: 'medium', type: "Beast", cr: 0,
    ac: 10, hp: 5, hitDice: "1d8 + 1", speed: { walk: 10, fly: 50 },
    abilities: { str: 7, dex: 10, con: 13, int: 2, wis: 12, cha: 4 },
    skills: "Perception +3", senses: "Passive Perception 13", habitats: ["desert", "grassland"],
    traits: [
      { name: "Pack Tactics", text: "Advantage on attack rolls against a creature if an ally of the vulture is within 5 feet of it and not Incapacitated." },
    ],
    actions: [
      { name: "Beak", toHit: 2, damage: "1d4 Piercing", text: "Melee, reach 5 ft." },
    ],
  },
  {
    id: "warhorse", name: "Warhorse", source: 'srd', size: 'large', type: "Beast", cr: 0.5,
    ac: 11, hp: 19, hitDice: "3d10 + 3", speed: { walk: 60 },
    abilities: { str: 18, dex: 12, con: 13, int: 2, wis: 12, cha: 7 },
    saves: "WIS +3", senses: "Passive Perception 11", habitats: ["grassland", "urban"],
    actions: [
      { name: "Hooves", toHit: 6, damage: "2d4 + 4 Bludgeoning", text: "Melee, reach 5 ft. If it moved 20+ feet straight at a Large or smaller target just before hitting, the target takes an extra 2d4 Bludgeoning and falls Prone." },
    ],
  },
  {
    id: "weasel", name: "Weasel", source: 'srd', size: 'tiny', type: "Beast", cr: 0,
    ac: 13, hp: 1, hitDice: "1d4 - 1", speed: { walk: 30, climb: 30 },
    abilities: { str: 3, dex: 16, con: 8, int: 2, wis: 12, cha: 3 },
    skills: "Acrobatics +5, Perception +3, Stealth +5", senses: "Darkvision 60 ft., Passive Perception 13", habitats: ["forest", "grassland"],
    actions: [
      { name: "Bite", toHit: 5, damage: "1 Piercing", text: "Melee, reach 5 ft." },
    ],
  },
  {
    id: "wolf", name: "Wolf", source: 'srd', size: 'medium', type: "Beast", cr: 0.25,
    ac: 12, hp: 11, hitDice: "2d8 + 2", speed: { walk: 40 },
    abilities: { str: 14, dex: 15, con: 12, int: 3, wis: 12, cha: 6 },
    skills: "Perception +5, Stealth +4", senses: "Darkvision 60 ft., Passive Perception 15", habitats: ["forest", "grassland", "hill"],
    traits: [
      { name: "Pack Tactics", text: "Advantage on attack rolls against a creature if an ally of the wolf is within 5 feet of it and not Incapacitated." },
    ],
    actions: [
      { name: "Bite", toHit: 4, damage: "1d6 + 2 Piercing", text: "Melee, reach 5 ft. A Medium or smaller target falls Prone." },
    ],
  },
  {
    id: "imp", name: "Imp", source: 'srd', size: 'tiny', type: "Fiend", cr: 1,
    ac: 13, hp: 21, hitDice: "6d4 + 6", speed: { walk: 20, fly: 40 },
    abilities: { str: 6, dex: 17, con: 13, int: 11, wis: 12, cha: 14 },
    skills: "Deception +4, Insight +3, Stealth +5", senses: "Darkvision 120 ft., Passive Perception 11", languages: "Common, Infernal", habitats: ["planar", "urban"],
    traits: [
      { name: "Damage Immunities", text: "Fire, Poison." },
      { name: "Damage Resistance", text: "Cold." },
      { name: "Condition Immunities", text: "Poisoned." },
      { name: "Magic Resistance", text: "Advantage on saving throws against spells and other magical effects." },
    ],
    actions: [
      { name: "Sting", toHit: 5, damage: "1d6 + 3 Piercing + 2d6 Poison", text: "Melee, reach 5 ft." },
      { name: "Shape-Shift", text: "Turns into a rat (Speed 20 ft.), a raven (20 ft., Fly 60 ft.) or a spider (20 ft., Climb 20 ft.), or back to its true form. Only its Speed changes; its gear doesn't transform." },
      { name: "Invisibility", text: "Casts Invisibility on itself; no spell components, Charisma is its spellcasting ability." },
    ],
  },
  {
    id: "pseudodragon", name: "Pseudodragon", source: 'srd', size: 'tiny', type: "Dragon", cr: 0.25,
    ac: 14, hp: 10, hitDice: "3d4 + 3", speed: { walk: 15, fly: 60 },
    abilities: { str: 6, dex: 15, con: 13, int: 10, wis: 12, cha: 10 },
    skills: "Perception +5, Stealth +4", senses: "Blindsight 10 ft., Darkvision 60 ft., Passive Perception 15", languages: "Understands Common and Draconic but can't speak", habitats: ["forest", "hill"],
    traits: [
      { name: "Magic Resistance", text: "Advantage on saving throws against spells and other magical effects." },
    ],
    actions: [
      { name: "Multiattack", text: "Two Bite attacks." },
      { name: "Bite", toHit: 4, damage: "1d4 + 2 Piercing", text: "Melee, reach 5 ft." },
      { name: "Sting", text: "DC 12 Constitution save, one creature it can see within 5 feet. Failure: 2d4 Poison damage and Poisoned for 1 hour. Failing by 5 or more also leaves the target Unconscious while Poisoned, until it takes damage or someone within 5 feet uses an action to wake it." },
    ],
  },
  {
    id: "quasit", name: "Quasit", source: 'srd', size: 'tiny', type: "Fiend", cr: 1,
    ac: 13, hp: 25, hitDice: "10d4", speed: { walk: 40 },
    abilities: { str: 5, dex: 17, con: 10, int: 7, wis: 10, cha: 10 },
    skills: "Stealth +5", senses: "Darkvision 120 ft., Passive Perception 10", languages: "Abyssal, Common", habitats: ["planar"],
    traits: [
      { name: "Damage Immunities", text: "Poison." },
      { name: "Damage Resistance", text: "Cold, Fire, Lightning." },
      { name: "Condition Immunities", text: "Poisoned." },
      { name: "Magic Resistance", text: "Advantage on saving throws against spells and other magical effects." },
    ],
    actions: [
      { name: "Rend", toHit: 5, damage: "1d4 + 3 Slashing", text: "Melee, reach 5 ft. The target is also Poisoned until the start of the quasit's next turn." },
      { name: "Scare", text: "1/Day. DC 10 Wisdom save, one creature within 20 feet. Failure: Frightened; it repeats the save at the end of each of its turns, ending the effect on a success, and succeeds automatically after 1 minute." },
      { name: "Shape-Shift", text: "Turns into a bat (Speed 10 ft., Fly 40 ft.), a centipede (40 ft., Climb 40 ft.) or a toad (40 ft., Swim 40 ft.), or back to its true form. Only its Speed changes; its gear doesn't transform." },
      { name: "Invisibility", text: "Casts Invisibility on itself; no spell components, Charisma is its spellcasting ability." },
    ],
  },
  {
    id: "skeleton", name: "Skeleton", source: 'srd', size: 'medium', type: "Undead", cr: 0.25,
    ac: 14, hp: 13, hitDice: "2d8 + 4", speed: { walk: 30 },
    abilities: { str: 10, dex: 16, con: 15, int: 6, wis: 8, cha: 5 },
    senses: "Darkvision 60 ft., Passive Perception 9", languages: "Understands Common plus one other language but can't speak", habitats: ["any"],
    traits: [
      { name: "Damage Immunities", text: "Poison." },
      { name: "Condition Immunities", text: "Exhaustion, Poisoned." },
    ],
    actions: [
      { name: "Shortsword", toHit: 5, damage: "1d6 + 3 Piercing", text: "Melee, reach 5 ft." },
      { name: "Shortbow", toHit: 5, damage: "1d6 + 3 Piercing", text: "Ranged, 80/320 ft." },
    ],
  },
  {
    id: "sphinx-of-wonder", name: "Sphinx of Wonder", source: 'srd', size: 'tiny', type: "Celestial", cr: 1,
    ac: 13, hp: 24, hitDice: "7d4 + 7", speed: { walk: 20, fly: 40 },
    abilities: { str: 6, dex: 17, con: 13, int: 15, wis: 12, cha: 11 },
    skills: "Arcana +4, Religion +4, Stealth +5", senses: "Darkvision 60 ft., Passive Perception 11", languages: "Celestial, Common", habitats: ["planar"],
    traits: [
      { name: "Damage Resistance", text: "Necrotic, Psychic, Radiant." },
      { name: "Magic Resistance", text: "Advantage on saving throws against spells and other magical effects." },
    ],
    actions: [
      { name: "Rend", toHit: 5, damage: "1d4 + 3 Slashing + 2d6 Radiant", text: "Melee, reach 5 ft." },
    ],
    reactions: [
      { name: "Burst of Ingenuity", text: "2/Day. When it or another creature within 30 feet makes an ability check or saving throw, it adds 2 to the roll." },
    ],
  },
  {
    id: "sprite", name: "Sprite", source: 'srd', size: 'tiny', type: "Fey", cr: 0.25,
    ac: 15, hp: 10, hitDice: "4d4", speed: { walk: 10, fly: 40 },
    abilities: { str: 3, dex: 18, con: 10, int: 14, wis: 13, cha: 11 },
    skills: "Perception +3, Stealth +8", senses: "Passive Perception 13", languages: "Common, Elvish, Sylvan", habitats: ["forest"],
    actions: [
      { name: "Needle Sword", toHit: 6, damage: "1d4 + 4 Piercing", text: "Melee, reach 5 ft." },
      { name: "Enchanting Bow", toHit: 6, damage: "1 Piercing", text: "Ranged, 40/160 ft. The target is also Charmed until the start of the sprite's next turn." },
      { name: "Heart Sight", text: "DC 10 Charisma save, one creature it can see within 5 feet (Celestials, Fiends and Undead fail automatically). Failure: the sprite learns the target's emotions and alignment." },
      { name: "Invisibility", text: "Casts Invisibility on itself; no spell components, Charisma is its spellcasting ability." },
    ],
  },
];
