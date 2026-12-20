/** Weapons (with their Mastery property), languages and tools from the SRD 5.2.1. */
import type { ArmorTraining, WeaponTraining } from '../../rules/types';

export type Mastery = 'cleave' | 'graze' | 'nick' | 'push' | 'sap' | 'slow' | 'topple' | 'vex';

export interface WeaponDef {
  name: string;
  category: WeaponTraining;
  ranged: boolean;
  damage: string;
  /** Finesse, Light, Heavy, Two-Handed, Versatile (1d10), Thrown (20/60), Reach, Ammunition (80/320), Loading. */
  properties: string[];
  mastery: Mastery;
  weight: number;
}

const w = (name: string, category: WeaponTraining, ranged: boolean, damage: string, mastery: Mastery, weight: number, properties: string[] = []): WeaponDef => ({
  name,
  category,
  ranged,
  damage,
  properties,
  mastery,
  weight,
});

export const WEAPONS: WeaponDef[] = [
  w('Club', 'simple', false, '1d4 Bludgeoning', 'slow', 2, ['Light']),
  w('Dagger', 'simple', false, '1d4 Piercing', 'nick', 1, ['Finesse', 'Light', 'Thrown (20/60)']),
  w('Greatclub', 'simple', false, '1d8 Bludgeoning', 'push', 10, ['Two-Handed']),
  w('Handaxe', 'simple', false, '1d6 Slashing', 'vex', 2, ['Light', 'Thrown (20/60)']),
  w('Javelin', 'simple', false, '1d6 Piercing', 'slow', 2, ['Thrown (30/120)']),
  w('Light Hammer', 'simple', false, '1d4 Bludgeoning', 'nick', 2, ['Light', 'Thrown (20/60)']),
  w('Mace', 'simple', false, '1d6 Bludgeoning', 'sap', 4),
  w('Quarterstaff', 'simple', false, '1d6 Bludgeoning', 'topple', 4, ['Versatile (1d8)']),
  w('Sickle', 'simple', false, '1d4 Slashing', 'nick', 2, ['Light']),
  w('Spear', 'simple', false, '1d6 Piercing', 'sap', 3, ['Thrown (20/60)', 'Versatile (1d8)']),
  w('Dart', 'simple', true, '1d4 Piercing', 'vex', 0.25, ['Finesse', 'Thrown (20/60)']),
  w('Light Crossbow', 'simple', true, '1d8 Piercing', 'slow', 5, ['Ammunition (80/320)', 'Loading', 'Two-Handed']),
  w('Shortbow', 'simple', true, '1d6 Piercing', 'vex', 2, ['Ammunition (80/320)', 'Two-Handed']),
  w('Sling', 'simple', true, '1d4 Bludgeoning', 'slow', 0, ['Ammunition (30/120)']),
  w('Battleaxe', 'martial', false, '1d8 Slashing', 'topple', 4, ['Versatile (1d10)']),
  w('Flail', 'martial', false, '1d8 Bludgeoning', 'sap', 2),
  w('Glaive', 'martial', false, '1d10 Slashing', 'graze', 6, ['Heavy', 'Reach', 'Two-Handed']),
  w('Greataxe', 'martial', false, '1d12 Slashing', 'cleave', 7, ['Heavy', 'Two-Handed']),
  w('Greatsword', 'martial', false, '2d6 Slashing', 'graze', 6, ['Heavy', 'Two-Handed']),
  w('Halberd', 'martial', false, '1d10 Slashing', 'cleave', 6, ['Heavy', 'Reach', 'Two-Handed']),
  w('Lance', 'martial', false, '1d10 Piercing', 'topple', 6, ['Heavy', 'Reach', 'Two-Handed (unless mounted)']),
  w('Longsword', 'martial', false, '1d8 Slashing', 'sap', 3, ['Versatile (1d10)']),
  w('Maul', 'martial', false, '2d6 Bludgeoning', 'topple', 10, ['Heavy', 'Two-Handed']),
  w('Morningstar', 'martial', false, '1d8 Piercing', 'sap', 4),
  w('Pike', 'martial', false, '1d10 Piercing', 'push', 18, ['Heavy', 'Reach', 'Two-Handed']),
  w('Rapier', 'martial', false, '1d8 Piercing', 'vex', 2, ['Finesse']),
  w('Scimitar', 'martial', false, '1d6 Slashing', 'nick', 3, ['Finesse', 'Light']),
  w('Shortsword', 'martial', false, '1d6 Piercing', 'vex', 2, ['Finesse', 'Light']),
  w('Trident', 'martial', false, '1d8 Piercing', 'topple', 4, ['Thrown (20/60)', 'Versatile (1d10)']),
  w('Warhammer', 'martial', false, '1d8 Bludgeoning', 'push', 5, ['Versatile (1d10)']),
  w('War Pick', 'martial', false, '1d8 Piercing', 'sap', 2, ['Versatile (1d10)']),
  w('Whip', 'martial', false, '1d4 Slashing', 'slow', 3, ['Finesse', 'Reach']),
  w('Blowgun', 'martial', true, '1 Piercing', 'vex', 1, ['Ammunition (25/100)', 'Loading']),
  w('Hand Crossbow', 'martial', true, '1d6 Piercing', 'vex', 3, ['Ammunition (30/120)', 'Light', 'Loading']),
  w('Heavy Crossbow', 'martial', true, '1d10 Piercing', 'push', 18, ['Ammunition (100/400)', 'Heavy', 'Loading', 'Two-Handed']),
  w('Longbow', 'martial', true, '1d8 Piercing', 'slow', 2, ['Ammunition (150/600)', 'Heavy', 'Two-Handed']),
  w('Musket', 'martial', true, '1d12 Piercing', 'slow', 10, ['Ammunition (40/120)', 'Loading', 'Two-Handed']),
  w('Pistol', 'martial', true, '1d10 Piercing', 'vex', 3, ['Ammunition (30/90)', 'Loading']),
];

/** Every character knows Common plus two standard languages (2024 origin rules). */
export const STANDARD_LANGUAGES = ['Common Sign Language', 'Draconic', 'Dwarvish', 'Elvish', 'Giant', 'Gnomish', 'Goblin', 'Halfling', 'Orc'];
export const RARE_LANGUAGES = ['Abyssal', 'Celestial', 'Deep Speech', 'Druidic', 'Infernal', 'Primordial', 'Sylvan', "Thieves' Cant", 'Undercommon'];
export const LANGUAGES = ['Common', ...STANDARD_LANGUAGES, ...RARE_LANGUAGES];

export const ARTISANS_TOOLS = [
  "Alchemist's Supplies",
  "Brewer's Supplies",
  "Calligrapher's Supplies",
  "Carpenter's Tools",
  "Cartographer's Tools",
  "Cobbler's Tools",
  "Cook's Utensils",
  "Glassblower's Tools",
  "Jeweler's Tools",
  "Leatherworker's Tools",
  "Mason's Tools",
  "Painter's Supplies",
  "Potter's Tools",
  "Smith's Tools",
  "Tinker's Tools",
  "Weaver's Tools",
  "Woodcarver's Tools",
];
export const GAMING_SETS = ['Dice Set', 'Dragonchess Set', 'Playing Cards', 'Three-Dragon Ante Set'];
export const MUSICAL_INSTRUMENTS = ['Bagpipes', 'Drum', 'Dulcimer', 'Flute', 'Horn', 'Lute', 'Lyre', 'Pan Flute', 'Shawm', 'Viol'];
export const OTHER_TOOLS = ['Disguise Kit', 'Forgery Kit', 'Herbalism Kit', "Navigator's Tools", "Poisoner's Kit", "Thieves' Tools"];
export const TOOLS = [...ARTISANS_TOOLS, ...OTHER_TOOLS, ...GAMING_SETS, ...MUSICAL_INSTRUMENTS];

export interface ArmorDef {
  name: string;
  category: ArmorTraining;
  /** Base AC (for a Shield: the bonus). */
  ac: number;
  /** Highest Dexterity modifier that counts: undefined = all of it (light), 2 = medium, 0 = heavy. */
  dexCap?: number;
  weight: number;
}

/** SRD 5.2.1 armor. */
export const ARMOR: ArmorDef[] = [
  { name: 'Padded Armor', category: 'light', ac: 11, weight: 8 },
  { name: 'Leather Armor', category: 'light', ac: 11, weight: 10 },
  { name: 'Studded Leather Armor', category: 'light', ac: 12, weight: 13 },
  { name: 'Hide Armor', category: 'medium', ac: 12, dexCap: 2, weight: 12 },
  { name: 'Chain Shirt', category: 'medium', ac: 13, dexCap: 2, weight: 20 },
  { name: 'Scale Mail', category: 'medium', ac: 14, dexCap: 2, weight: 45 },
  { name: 'Breastplate', category: 'medium', ac: 14, dexCap: 2, weight: 20 },
  { name: 'Half Plate Armor', category: 'medium', ac: 15, dexCap: 2, weight: 40 },
  { name: 'Ring Mail', category: 'heavy', ac: 14, dexCap: 0, weight: 40 },
  { name: 'Chain Mail', category: 'heavy', ac: 16, dexCap: 0, weight: 55 },
  { name: 'Splint Armor', category: 'heavy', ac: 17, dexCap: 0, weight: 60 },
  { name: 'Plate Armor', category: 'heavy', ac: 18, dexCap: 0, weight: 65 },
  { name: 'Shield', category: 'shields', ac: 2, weight: 6 },
];

/** Find armor or a weapon by an item name, ignoring case and a trailing "Armor". */
export function findArmor(name: string): ArmorDef | undefined {
  const n = name.trim().toLowerCase();
  return ARMOR.find((a) => a.name.toLowerCase() === n || a.name.toLowerCase().replace(/ armor$/, '') === n);
}

export function findWeapon(name: string): WeaponDef | undefined {
  const n = name.trim().toLowerCase();
  return WEAPONS.find((w) => w.name.toLowerCase() === n);
}
