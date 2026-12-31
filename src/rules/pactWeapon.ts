/**
 * Pact of the Blade (2024): as a Bonus Action, conjure a Simple or Martial melee weapon or bond with
 * a magic weapon you touch. You are proficient with it, may use CHA for its attacks and damage, and
 * may make it deal Necrotic, Psychic or Radiant damage. Using it again ends the previous bond.
 */
import type { ItemDef } from '../content/types';
import { itemFromDef } from './items';
import type { Character, DamageType, Item } from './types';

/**
 * The feature that holds the pact: "Pact of the Blade" itself, the 2024 invocation as the builder names
 * it ("Eldritch Invocations: Pact of the Blade") or the 2014 boon ("Pact Boon: Pact of the Blade").
 * Invocations that only need the pact ("Thirsting Blade") don't count.
 */
export const isPactOfTheBlade = (name: string): boolean => /(^|:\s*)pact of the blade(\s*\(\d{4}\))?\s*$/i.test(name.trim());

export const PACT_DAMAGE_TYPES: DamageType[] = ['necrotic', 'psychic', 'radiant'];

/** Weapons the pact can conjure: every Simple or Martial melee weapon in the catalogue (mundane ones). */
export function pactWeaponChoices(items: Record<string, ItemDef>): ItemDef[] {
  return Object.values(items)
    .filter((d) => d.category === 'weapon' && d.weapon && !d.weapon.ranged && !d.rarity && (d.weapon.category === 'simple' || d.weapon.category === 'martial'))
    .sort((a, b) => a.name.localeCompare(b.name));
}

/** The current pact weapon, if any. */
export const pactWeapon = (c: Pick<Character, 'inventory'>): Item | undefined => c.inventory.find((i) => i.pact);

/** Ends the pact: a conjured weapon disappears, a bonded one is an ordinary weapon again. */
export function endPact(c: Character): Character {
  const inventory = c.inventory.filter((i) => !i.pact?.conjured).map((i) => (i.pact ? { ...i, pact: undefined } : i));
  return { ...c, inventory, updatedAt: Date.now() };
}

/** Conjure a weapon in your hand (equipped), ending any earlier bond. */
export function conjurePactWeapon(c: Character, def: ItemDef, damageType?: DamageType): Character {
  const base = endPact(c);
  const item: Item = { ...itemFromDef(def), name: `${def.name} (pact weapon)`, equipped: true, inHand: true, weight: 0, pact: { conjured: true, damageType } };
  // The pact weapon is a Spellcasting Focus for Warlock spells: it becomes the focus in hand.
  return { ...base, inventory: [...base.inventory, item], focusItemId: item.id };
}

/** Bond with a weapon you carry (it becomes your pact weapon and is equipped). */
export function bondPactWeapon(c: Character, itemId: string, damageType?: DamageType): Character {
  const base = endPact(c);
  if (!base.inventory.some((i) => i.id === itemId)) return c;
  return { ...base, inventory: base.inventory.map((i) => (i.id === itemId ? { ...i, equipped: true, inHand: true, pact: { damageType } } : i)), focusItemId: itemId };
}

/** Change the pact weapon's damage type (undefined = its own). */
export function setPactDamage(c: Character, damageType?: DamageType): Character {
  return { ...c, inventory: c.inventory.map((i) => (i.pact ? { ...i, pact: { ...i.pact, damageType } } : i)), updatedAt: Date.now() };
}
