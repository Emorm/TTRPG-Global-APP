import { findItemDef, WEAPON_ATTACK_PREFIX } from './items';
import { formatModifier } from './abilities';
import type { Attack, Character, Item } from './types';
import type { Library } from './builder/library';

type ItemLib = Pick<Library, 'items'>;

/** Which ammunition a weapon fires, by its name: arrows for bows, bolts for crossbows, and so on. */
const AMMO_FOR: { weapon: RegExp; ammo: RegExp; ids: string[] }[] = [
  { weapon: /crossbow/i, ammo: /\bbolts?\b/i, ids: ['bolts'] },
  { weapon: /\bbow\b|longbow|shortbow/i, ammo: /\barrows?\b/i, ids: ['arrows'] },
  { weapon: /\bsling\b/i, ammo: /sling|\bbullets?\b|stones?/i, ids: ['sling-bullets'] },
  { weapon: /musket|pistol|rifle|revolver|shotgun/i, ammo: /\bbullets?\b|cartridges?/i, ids: ['firearm-bullets'] },
  { weapon: /blowgun/i, ammo: /needles?/i, ids: ['needles'] },
];

/** The weapon behind an attack row, if it fires ammunition. */
function ammoWeapon(c: Character, lib: ItemLib, attackId: string): { item: Item; kind: (typeof AMMO_FOR)[number] } | undefined {
  if (!attackId.startsWith(WEAPON_ATTACK_PREFIX)) return undefined;
  const itemId = attackId.slice(WEAPON_ATTACK_PREFIX.length).split(':')[0];
  const item = c.inventory.find((i) => i.id === itemId);
  if (!item) return undefined;
  const def = findItemDef(lib, item);
  const base = item.baseItemId ? lib.items[item.baseItemId] : undefined;
  const weapon = def?.weapon ?? base?.weapon;
  if (!weapon?.properties.some((p) => p.startsWith('Ammunition'))) return undefined;
  if (def?.effects?.noAmmo) return undefined;
  const name = `${base?.name ?? ''} ${def?.name ?? ''} ${item.name}`;
  const kind = AMMO_FOR.find((a) => a.weapon.test(name));
  return kind ? { item, kind } : undefined;
}

/** Ammunition in the inventory that fits: matching catalogue id first, then by name. Magic ammo first. */
export function ammoFor(c: Character, lib: ItemLib, attackId: string): { needs: boolean; ammo: Item[] } {
  const w = ammoWeapon(c, lib, attackId);
  if (!w) return { needs: false, ammo: [] };
  const isAmmo = (i: Item) => {
    const def = findItemDef(lib, i);
    if (def?.category && def.category !== 'ammunition') return false;
    const base = i.baseItemId ?? '';
    return w.kind.ids.includes(i.itemId ?? '') || w.kind.ids.includes(base) || w.kind.ammo.test(i.name);
  };
  const ammo = c.inventory.filter((i) => i !== w.item && isAmmo(i) && i.quantity > 0).sort((a, b) => Number(!!b.baseItemId) - Number(!!a.baseItemId));
  return { needs: true, ammo };
}

/** The next shot's magic: +N ammunition (Ammunition, +1) adds N to the attack and damage rolls. */
export function nextAmmoBonus(c: Character, lib: ItemLib, attackId: string): { bonus: number; item: Item } | undefined {
  const { needs, ammo } = ammoFor(c, lib, attackId);
  const next = needs ? ammo[0] : undefined;
  if (!next) return undefined;
  const bonus = findItemDef(lib, next)?.effects?.bonus ?? 0;
  return bonus ? { bonus, item: next } : undefined;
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
export function spendAmmo(c: Character, lib: ItemLib, attackId: string, ammoItemId?: string): { character: Character; item?: Item; missing?: boolean } | undefined {
  const { needs, ammo } = ammoFor(c, lib, attackId);
  if (!needs) return undefined;
  const pick = ammo.find((i) => i.id === ammoItemId) ?? ammo[0];
  if (!pick) return { character: c, missing: true };
  const used: Item = { ...pick, quantity: pick.quantity - 1, ammoSpent: (pick.ammoSpent ?? 0) + 1 };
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
