/** Names offered when a character has none yet: the table's own (Ocean Abyss and friends). */
export const CHARACTER_NAMES = ['Hertta', 'Sienna', 'Rick', 'Luna', 'John Naga', 'Daeran', 'Mut', "Nesh'er", "Gül'qeyf", 'Erojsover'];

/** A random name, different from `not` when possible. */
export function randomName(not?: string, rng: () => number = Math.random): string {
  const pool = CHARACTER_NAMES.filter((n) => n !== not);
  return pool[Math.floor(rng() * pool.length)] ?? CHARACTER_NAMES[0];
}
