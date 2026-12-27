/**
 * SRD 5.2.1 weapons and armor as catalogue items, made from the tables in ./equipment so the two never
 * disagree. Other gear lives in ./items-gear.
 */
import type { ItemDef } from '../types';
import { ARMOR, WEAPONS } from './equipment';

export const itemSlug = (name: string) =>
  name
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

/** Cost in gp, by weapon name. */
const WEAPON_COST: Record<string, number> = {
  Club: 0.1, Dagger: 2, Greatclub: 0.2, Handaxe: 5, Javelin: 0.5, 'Light Hammer': 2, Mace: 5, Quarterstaff: 0.2, Sickle: 1, Spear: 1,
  Dart: 0.05, 'Light Crossbow': 25, Shortbow: 25, Sling: 0.1,
  Battleaxe: 10, Flail: 10, Glaive: 20, Greataxe: 30, Greatsword: 50, Halberd: 20, Lance: 10, Longsword: 15, Maul: 10, Morningstar: 15,
  Pike: 5, Rapier: 25, Scimitar: 25, Shortsword: 10, Trident: 5, Warhammer: 15, 'War Pick': 5, Whip: 2,
  Blowgun: 10, 'Hand Crossbow': 75, 'Heavy Crossbow': 50, Longbow: 50, Musket: 500, Pistol: 250,
};

/** Cost, Strength requirement and Stealth Disadvantage, by armor name. */
const ARMOR_EXTRA: Record<string, { cost: number; strength?: number; stealth?: boolean }> = {
  'Padded Armor': { cost: 5, stealth: true },
  'Leather Armor': { cost: 10 },
  'Studded Leather Armor': { cost: 45 },
  'Hide Armor': { cost: 10 },
  'Chain Shirt': { cost: 50 },
  'Scale Mail': { cost: 50, stealth: true },
  Breastplate: { cost: 400 },
  'Half Plate Armor': { cost: 750, stealth: true },
  'Ring Mail': { cost: 30, stealth: true },
  'Chain Mail': { cost: 75, strength: 13, stealth: true },
  'Splint Armor': { cost: 200, strength: 15, stealth: true },
  'Plate Armor': { cost: 1500, strength: 15, stealth: true },
  Shield: { cost: 10 },
};

export const SRD_WEAPON_ITEMS: ItemDef[] = WEAPONS.map((w) => ({
  id: itemSlug(w.name),
  name: w.name,
  source: 'srd',
  category: 'weapon',
  cost: WEAPON_COST[w.name],
  weight: w.weight,
  weapon: { category: w.category, ranged: w.ranged, damage: w.damage, properties: w.properties, mastery: w.mastery },
  text: `${w.category === 'simple' ? 'Simple' : 'Martial'} ${w.ranged ? 'ranged' : 'melee'} weapon: ${w.damage}${w.properties.length ? `; ${w.properties.join(', ')}` : ''}. Mastery: ${w.mastery[0].toUpperCase()}${w.mastery.slice(1)}.`,
}));

export const SRD_ARMOR_ITEMS: ItemDef[] = ARMOR.map((a) => {
  const extra = ARMOR_EXTRA[a.name] ?? { cost: 0 };
  const shield = a.category === 'shields';
  const dex = a.dexCap === undefined ? ' + DEX modifier' : a.dexCap > 0 ? ` + DEX modifier (max ${a.dexCap})` : '';
  return {
    id: itemSlug(a.name),
    name: a.name,
    source: 'srd',
    category: shield ? 'shield' : 'armor',
    cost: extra.cost,
    weight: a.weight,
    armor: { category: shield ? 'shield' : (a.category as 'light' | 'medium' | 'heavy'), ac: a.ac, dexCap: a.dexCap, strength: extra.strength, stealthDisadvantage: extra.stealth },
    text: shield
      ? 'A Shield adds 2 to your AC while you hold it. You need Shield training to benefit, and you take it up or put it down with the Utilize action.'
      : `${a.category[0].toUpperCase()}${a.category.slice(1)} armor: AC ${a.ac}${dex}.${extra.strength ? ` Needs Strength ${extra.strength}, or your Speed drops by 10 feet.` : ''}${extra.stealth ? ' Disadvantage on Dexterity (Stealth) checks.' : ''}`,
  } satisfies ItemDef;
});
