/** Names offered when a character has none yet: the table's own (Ocean Abyss and friends). */
export const TABLE_NAMES = ['Hertta', 'Sienna', 'Rick', 'Luna', 'John Naga', 'Daeran', 'Mut', "Nesh'er", "Gül'qeyf", 'Erojsover'];

/** People of the campaign (the GM's "Ocean Abyss NPCs and Encounters" doc), without their titles. */
export const NPC_NAMES = [
  'Marcus Carolus', 'Anthony Gullimann', 'Abelard', 'Gerolt Carolus', 'Teodor Gullimann', 'Emeric of Yorwood', 'Hedwig Brandt',
  'Ludovic Hein', 'Ottavio Bruni', 'Mirela Dvořáková', 'Ulfa Sverdsdóttir', 'Ilvaren', 'Ithrassa', 'Tobbe',
  'Brok Coin-Biter', 'Drig Two-Sticks', 'Grakka', 'Gristle', 'Krizz Hookhand', 'Mudjaw', 'Nara Ratcatcher', 'Vashka',
  'Skub Six-Teeth', 'Snik Soot', 'Yika Lantern', 'Zett Last-Out', 'Zikka', 'Jinx', 'Hekta',
];

export const CHARACTER_NAMES = [...TABLE_NAMES, ...NPC_NAMES];

/** A random name, different from `not` when possible. */
export function randomName(not?: string, rng: () => number = Math.random): string {
  const pool = CHARACTER_NAMES.filter((n) => n !== not);
  return pool[Math.floor(rng() * pool.length)] ?? CHARACTER_NAMES[0];
}
