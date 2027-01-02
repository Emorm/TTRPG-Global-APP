/**
 * Warlock patrons beyond the 2024 Player's Handbook: the 2014 patrons (Archfey, Celestial, Fathomless,
 * Fiend, Genie, Great Old One, Hexblade, Undead, Undying) and the playtest ones (Hexblade, Sorcerer-King
 * and Primordial for 2024; Celestial, Genie, Ghost in the Machine, Hexblade, Lurker in the Deep, Noble
 * Genie, Raven Queen, Seeker, Undead and Undying Light from 2014 Unearthed Arcana). What their features
 * switch on, by effect key (the feature's name made into a key). Pure data and functions.
 *
 * In brief:
 * - Hexblade's Curse: 2014 and its playtest add your Proficiency Bonus to damage against the target and
 *   crit on 19–20; the 2024 playtest gives +2 AC near the target while unarmored (and 19–20 crits once
 *   Masterful Hex is gained). Hex Warrior: CHA for one weapon's attack and damage rolls.
 * - Form of Dread (Undead, every version): immune to Frightened, frightening hits; with Superior Dread
 *   (2024) Resistance to Bludgeoning, Piercing and Slashing and a hovering Fly Speed.
 * - Spirit Projection (Undead 2014 and playtest): Resistance to Bludgeoning, Piercing and Slashing,
 *   hovering flight at your Speed.
 * - Elemental Gift (Genie): a 30-foot hovering Fly Speed for 10 minutes.
 * - Misty Escape (2014 Archfey): Invisible until you attack or cast a spell.
 * - Shielding Aurora (Seeker): Resistance to all damage until the end of your next turn.
 * - Elemental Resistance (Noble Genie): Resistance to Acid, Cold, Fire or Lightning until a Long Rest.
 * - Sentinel Raven (Raven Queen): CHA modifier to Perception while perched; Soul of the Raven: Tiny while merged.
 */
import type { EffectBody } from './effects';
import type { Character, DamageType } from './types';

const has = (c: Pick<Character, 'features'>, name: string) => c.features.some((f) => f.name === name);

/** Every damage type: "Resistance to all damage". */
const EVERY_TYPE: DamageType[] = ['acid', 'bludgeoning', 'cold', 'fire', 'force', 'lightning', 'necrotic', 'piercing', 'poison', 'psychic', 'radiant', 'slashing', 'thunder'];
const PHYSICAL: DamageType[] = ['bludgeoning', 'piercing', 'slashing'];

/** The 2024 playtest Hexblade's Curse (its text gives +2 AC near the target), not the 2014 one. */
const playtestCurse = (c: Pick<Character, 'features'>) => c.features.some((f) => f.name === "Hexblade's Curse" && /\+2 AC/.test(f.description ?? ''));

/** Effects of the patrons' features, by effect key. */
export const WARLOCK_PATRON_EFFECTS: Record<string, (x: { legacy: boolean; c: Character }) => EffectBody | undefined> = {
  // 2014 and its playtest: +PB damage against the target, crits on 19–20. 2024 playtest: +2 AC within 10 ft while unarmored.
  'hexblades-curse': ({ c }) =>
    playtestCurse(c)
      ? { mods: [{ target: 'ac', value: 2, when: 'unarmored' }], notes: has(c, 'Masterful Hex') ? ['hexCurseAc', 'crit19'] : ['hexCurseAc'] }
      : { mods: [{ target: 'damage', value: 'pb' }], notes: ['cursedTarget', 'crit19'] },
  // 2014: chosen at each Long Rest. Playtest: always, with a one-handed melee weapon.
  'hex-warrior': ({ legacy }) => ({ attackAbility: 'cha', notes: ['hexWarrior'], lasts: legacy ? 'long' : 'untilEnded' }),
  'form-of-dread': ({ c }) => (has(c, 'Superior Dread') ? { resistances: PHYSICAL, notes: ['formOfDread', 'hoverFlySpeed'] } : { notes: ['formOfDread'] }),
  'spirit-projection': () => ({ resistances: PHYSICAL, notes: ['hoverFlySpeed'] }),
  'elemental-gift': () => ({ notes: ['hoverFly30'] }),
  // The 2024 Misty Escape is a Misty Step cast as a Reaction, with no effect of its own.
  'misty-escape': ({ legacy }) => (legacy ? { mods: [{ target: 'attack', value: 0, advantage: true }], notes: ['invisibleEnds'] } : undefined),
  'shielding-aurora': () => ({ resistances: EVERY_TYPE, notes: ['shieldingAurora'] }),
  'elemental-resistance': () => ({ pickResistance: ['acid', 'cold', 'fire', 'lightning'], lasts: 'long' }),
  // Raven Queen (playtest): the raven perched on your shoulder adds your CHA modifier to Perception checks (and passive Perception).
  'sentinel-raven': () => ({ mods: [{ target: 'check', value: 'mod:cha', skill: 'perception' }], lasts: 'untilEnded' }),
  // Merged with the raven: you are Tiny.
  'soul-of-the-raven': () => ({ size: 'Tiny', lasts: 'untilEnded' }),
};
