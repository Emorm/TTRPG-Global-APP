/**
 * Dawn: one moment for everything that comes back "at dawn". Catalogue items regain their dawn
 * charges, once-a-day item spells and uses come back, items that make ammunition make it, and the
 * Ocean Abyss custom items refill their counters, roll their dawn saves and show their reminders.
 *
 * A Long Rest brings dawn with it. The Dawn button covers a day when dawn comes without a Long Rest.
 * `lastDawn` remembers what brought the last one, so the sheet can ask before applying a second.
 */
import { makeAmmo } from './ammo';
import { regainItemCharges, restItemSpells } from './attacks';
import type { Library } from './builder/library';
import { dawn as customDawn, type DawnLine } from './customItems';
import type { Rng } from './dice';
import type { Character } from './types';

export interface DawnResult {
  character: Character;
  /** Catalogue items that got charges back. */
  regained: { name: string; amount: number }[];
  /** Ammunition made. */
  made: { name: string; amount: number }[];
  /** What the custom items did (refills, dawn saves, reminders). */
  lines: DawnLine[];
}

/** Apply one dawn. `by`: what brought it (a Long Rest or the Dawn button). */
export function dawnTick(c: Character, lib: Pick<Library, 'items' | 'spells'>, by: 'rest' | 'button', rng: Rng = Math.random): DawnResult {
  const charges = regainItemCharges(lib, restItemSpells(c.inventory), 'dawn', rng);
  const ammo = makeAmmo(lib, charges.inventory, 'dawn', rng);
  const custom = customDawn({ ...c, inventory: ammo.inventory }, rng);
  return { character: { ...custom.character, lastDawn: by, updatedAt: Date.now() }, regained: charges.regained, made: ammo.made, lines: custom.lines };
}

/** Whether a Long Rest should ask if another dawn came: the Dawn button was the last thing that brought one. */
export function restAfterDawnButton(c: Pick<Character, 'lastDawn'>): boolean {
  return c.lastDawn === 'button';
}
