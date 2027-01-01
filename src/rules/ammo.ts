import { findItemDef, WEAPON_ATTACK_PREFIX } from './items';
import { formatModifier } from './abilities';
import { parseDice, rollDie, type Rng } from './dice';
import { newId } from './factory';
import type { Attack, Character, Item } from './types';
import type { Library } from './builder/library';
import type { ItemDef } from '../content/types';

type ItemLib = Pick<Library, 'items'>;

/** Which ammunition a weapon fires, by its name: arrows for bows, bolts for crossbows, and so on. */
const AMMO_FOR: { weapon: RegExp; ammo: RegExp; ids: string[] }[] = [
  { weapon: /crossbow/i, ammo: /\bbolts?\b/i, ids: ['bolts'] },
  { weapon: /\bbow\b|longbow|shortbow/i, ammo: /\barrows?\b/i, ids: ['arrows'] },
  { weapon: /\bsling\b/i, ammo: /sling|\bbullets?\b|stones?/i, ids: ['sling-bullets'] },
  { weapon: /musket|pistol|rifle|revolver|shotgun/i, ammo: /\bbullets?\b|cartridges?/i, ids: ['firearm-bullets'] },
  { weapon: /blowgun/i, ammo: /needles?/i, ids: ['needles'] },
];

/** The weapon behind an attack row, if it fires ammunition (`conjures`: it makes its own, like the Energy Bow). */
function ammoWeapon(c: Character, lib: ItemLib, attackId: string): { item: Item; kind: (typeof AMMO_FOR)[number]; conjures: boolean } | undefined {
  if (!attackId.startsWith(WEAPON_ATTACK_PREFIX)) return undefined;
  const itemId = attackId.slice(WEAPON_ATTACK_PREFIX.length).split(':')[0];
  const item = c.inventory.find((i) => i.id === itemId);
  if (!item) return undefined;
  const def = findItemDef(lib, item);
  const base = item.baseItemId ? lib.items[item.baseItemId] : undefined;
  const weapon = def?.weapon ?? base?.weapon;
  if (!weapon?.properties.some((p) => p.startsWith('Ammunition'))) return undefined;
  const name = `${base?.name ?? ''} ${def?.name ?? ''} ${item.name}`;
  const kind = AMMO_FOR.find((a) => a.weapon.test(name));
  return kind ? { item, kind, conjures: !!def?.effects?.noAmmo } : undefined;
}

/** 'conjured' = the weapon's own ammunition (nothing is spent). */
export const CONJURED = 'conjured';

export interface AmmoChoices {
  /** The weapon fires ammunition. */
  needs: boolean;
  /** The weapon makes its own (Energy Bow). */
  conjures: boolean;
  /** Fitting ammunition in the inventory. */
  ammo: Item[];
  /** What the next shot uses: an ammunition item's id or CONJURED; undefined when nothing is left. */
  selected?: string;
  /** The weapon item (its `ammoChoice` keeps the pick). */
  weaponItemId?: string;
}

/** What a weapon can fire and what its next shot uses: the player's pick, else conjured, else magic ammo first. */
export function ammoChoices(c: Character, lib: ItemLib, attackId: string): AmmoChoices {
  const w = ammoWeapon(c, lib, attackId);
  if (!w) return { needs: false, conjures: false, ammo: [] };
  const { ammo } = ammoFor(c, lib, attackId);
  const pick = w.item.ammoChoice;
  const valid = pick === CONJURED ? w.conjures : ammo.some((i) => i.id === pick);
  const selected = valid ? pick : w.conjures ? CONJURED : ammo[0]?.id;
  return { needs: true, conjures: w.conjures, ammo, selected, weaponItemId: w.item.id };
}

/** Keep the weapon's ammunition pick. */
export function chooseAmmo(c: Character, weaponItemId: string, choice: string): Character {
  return { ...c, inventory: c.inventory.map((i) => (i.id === weaponItemId ? { ...i, ammoChoice: choice } : i)), updatedAt: Date.now() };
}

/**
 * Ammunition in the inventory that fits: matching catalogue id first, then by name. Magic ammo first,
 * ammunition that is used up (elemental arrows) last, so it is only fired when picked.
 */
export function ammoFor(c: Character, lib: ItemLib, attackId: string): { needs: boolean; ammo: Item[] } {
  const w = ammoWeapon(c, lib, attackId);
  if (!w) return { needs: false, ammo: [] };
  const isAmmo = (i: Item) => {
    const def = findItemDef(lib, i);
    if (def?.category && def.category !== 'ammunition') return false;
    const base = i.baseItemId ?? '';
    return w.kind.ids.includes(i.itemId ?? '') || w.kind.ids.includes(base) || w.kind.ammo.test(i.name);
  };
  const usedUp = (i: Item) => Number(!!findItemDef(lib, i)?.effects?.usedUp);
  const ammo = c.inventory.filter((i) => i !== w.item && isAmmo(i) && i.quantity > 0).sort((a, b) => usedUp(a) - usedUp(b) || Number(!!b.baseItemId) - Number(!!a.baseItemId));
  return { needs: true, ammo };
}

/** The next shot's magic: +N ammunition (Ammunition, +1) adds N to the attack and damage rolls. */
export function nextAmmoBonus(c: Character, lib: ItemLib, attackId: string): { bonus: number; item: Item } | undefined {
  const next = selectedAmmo(c, lib, attackId);
  if (!next) return undefined;
  const bonus = findItemDef(lib, next)?.effects?.bonus ?? 0;
  return bonus ? { bonus, item: next } : undefined;
}

/** The ammunition item the next shot uses (none for conjured ammunition). */
export function selectedAmmo(c: Character, lib: ItemLib, attackId: string): Item | undefined {
  const a = ammoChoices(c, lib, attackId);
  return a.selected && a.selected !== CONJURED ? a.ammo.find((i) => i.id === a.selected) : undefined;
}

/**
 * The attack as fired with its chosen ammunition: +N adds to attack and damage, and magic ammunition
 * can change the damage type or add damage of its own ("Extra 1d6 Fire on a hit" in its notes).
 */
export function withAmmo(a: Attack, ammoDef: ItemDef | undefined, extrasFromNotes: (notes?: string[]) => { dice: string; type: string }[]): Attack {
  if (!ammoDef?.effects) return a;
  const e = ammoDef.effects;
  let out = withFlatBonus(a, e.bonus ?? 0);
  if (e.damageType) out = { ...out, damage: out.damage.replace(/\b(Piercing|Bludgeoning|Slashing)\b/i, e.damageType[0].toUpperCase() + e.damageType.slice(1)) };
  // A rider without a type deals the attack's own type.
  const ownType = /([A-Z][a-z]+)\s*$/.exec(out.damage)?.[1] ?? '';
  const extra = extrasFromNotes(e.notes).map((x) => ({ dice: x.dice, type: x.type || ownType }));
  if (extra.length) out = { ...out, extra: [...(out.extra ?? []), ...extra] };
  return out;
}

/** An attack row with a flat bonus added to its attack roll and its damage ("+5", "1d8+2 Piercing" → "+6", "1d8+3 Piercing"). */
export function withFlatBonus(a: Attack, n: number): Attack {
  if (!n) return a;
  const bonus = a.bonus.replace(/^\s*([+-]?\d+)/, (_, v: string) => formatModifier(Number(v) + n));
  const damage = a.damage.replace(/^(\s*\d*d\d+)(?:\s*([+-])\s*(\d+))?/i, (_, dice: string, sign?: string, v?: string) => {
    const total = (sign === '-' ? -Number(v) : Number(v ?? 0)) + n;
    return total ? `${dice}${total > 0 ? '+' : '-'}${Math.abs(total)}` : dice;
  });
  // A flat weapon (Blowgun "3 Piercing") just adds to the number.
  const flat = /\d*d\d+/i.test(damage) ? damage : damage.replace(/^\s*(\d+)/, (_, v: string) => String(Number(v) + n));
  return { ...a, bonus, damage: damage === a.damage ? flat : damage };
}

/**
 * Firing a weapon with the Ammunition property uses one piece. Returns undefined when the attack
 * needs none; `missing` when none is left. `spent` counts pieces to recover after the fight.
 */
export function spendAmmo(c: Character, lib: ItemLib, attackId: string, ammoItemId?: string): { character: Character; item?: Item; missing?: boolean; conjured?: boolean } | undefined {
  const choice = ammoChoices(c, lib, attackId);
  if (!choice.needs) return undefined;
  const wanted = ammoItemId ?? choice.selected;
  if (wanted === CONJURED) return { character: c, conjured: true };
  const pick = choice.ammo.find((i) => i.id === wanted) ?? choice.ammo[0];
  if (!pick) return { character: c, missing: true };
  // Ammunition used up hit or miss (elemental arrows) leaves nothing to recover.
  const usedUp = !!findItemDef(lib, pick)?.effects?.usedUp;
  const used: Item = { ...pick, quantity: pick.quantity - 1, ammoSpent: usedUp ? pick.ammoSpent : (pick.ammoSpent ?? 0) + 1 };
  return { character: { ...c, inventory: c.inventory.map((i) => (i.id === pick.id ? used : i)), updatedAt: Date.now() }, item: used };
}

/** After a fight, a minute of searching gets back half the ammunition used (round down). */
export function recoverAmmo(c: Character, itemId: string): { character: Character; recovered: number } | undefined {
  const item = c.inventory.find((i) => i.id === itemId);
  if (!item?.ammoSpent) return undefined;
  const recovered = Math.floor(item.ammoSpent / 2);
  const next: Item = { ...item, quantity: item.quantity + recovered, ammoSpent: undefined };
  return { character: { ...c, inventory: c.inventory.map((i) => (i.id === itemId ? next : i)), updatedAt: Date.now() }, recovered };
}

/**
 * Items that make ammunition (a quiver that grows arrows each dawn): at the moment that recharges
 * them (a Short Rest, a Long Rest, or dawn), add the new pieces. With `vanish`, last batch's unused pieces are gone first.
 */
export function makeAmmo(lib: ItemLib, inventory: Item[], on: 'short' | 'long' | 'dawn', rng: Rng = Math.random): { inventory: Item[]; made: { name: string; amount: number }[] } {
  const made: { name: string; amount: number }[] = [];
  let next = inventory;
  for (const maker of inventory) {
    const spec = findItemDef(lib, maker)?.effects?.makesAmmo;
    // Only a carried maker that works (attuned, when it needs attunement).
    if (!spec || maker.lostMagic || maker.quantity <= 0 || (maker.requiresAttunement && !maker.attuned)) continue;
    const when = spec.recharge ?? 'dawn';
    if (on === 'short' ? when !== 'shortRest' : on === 'long' ? when !== 'longRest' : when !== 'dawn') continue;
    let amount = 0;
    if (typeof spec.count === 'number') amount = spec.count;
    else for (const term of parseDice(spec.count.replace(/\s+/g, ''))) amount += term.kind === 'const' ? term.sign * term.value : term.sign * Array.from({ length: term.count }, () => rollDie(term.sides, rng)).reduce((x, y) => x + y, 0);
    amount = Math.max(0, amount);
    const ammoDef = spec.ammoId ? lib.items[spec.ammoId] : undefined;
    const have = next.find((i) => i.madeBy === maker.id);
    if (have) {
      next = next.map((i) => (i === have ? { ...i, quantity: (spec.vanish ? 0 : i.quantity) + amount, ammoSpent: spec.vanish ? undefined : i.ammoSpent } : i));
    } else if (amount) {
      next = [...next, { id: newId(), itemId: ammoDef?.id, name: ammoDef?.name ?? spec.name, kind: 'consumable', quantity: amount, weight: 0, equipped: false, requiresAttunement: false, attuned: false, notes: '', madeBy: maker.id }];
    }
    if (amount) made.push({ name: ammoDef?.name ?? spec.name, amount });
  }
  return { inventory: next, made };
}
