/**
 * The Ocean Abyss custom items (items/ocean-abyss-custom-items.json, player copy in
 * src/content/oceanAbyssItems.ts) inside the app's own item system: each one becomes a catalogue
 * ItemDef, a character carries it as an ordinary inventory Item, and this module adds what the
 * catalogue can't express: counters kept per character (pearls, beads), the elemental arrows the
 * Quiver of Elements makes, the shot picker (the elements of those arrows, and the Energy Bow's own
 * shots from its catalogue entry), what happens at dawn, and the sheet fragment each item adds to
 * the printed character.
 */
import type { ItemCounter, OceanAbyssItem, Save, ShotOption } from '../../items/item';
import type { ItemShot } from '../content/types';
import { ammoChoices, CONJURED } from './ammo';
import { ammoCounters, ammoItem, CUSTOM_BY_ID as BY_ID, CUSTOM_ITEMS, customItem } from './customItemDefs';
import { roll, rollDie, type Rng } from './dice';
import { newId } from './factory';
import { findItemDef, itemFromDef, type ItemLib } from './items';
import { saveBonus } from './proficiency';
import type { Ability, Attack, Character, Item } from './types';

export { CUSTOM_ITEMS, customItem, customItemDefs, customItemText, startCounters, toItemDef } from './customItemDefs';

// ---------------------------------------------------------------------------------------------
// Giving and removing
// ---------------------------------------------------------------------------------------------

/** Whether the item was made for this character: its owner is their name, or their species and class. */
export function madeFor(it: OceanAbyssItem, c: Pick<Character, 'name' | 'species' | 'className'>): boolean {
  const owner = it.owner?.trim().toLowerCase();
  if (!owner) return false;
  const name = c.name.trim().toLowerCase();
  if (name && (name === owner || name.split(/\s+/)[0] === owner)) return true;
  const words = owner.split(/\s+/);
  const about = `${c.species ?? ''} ${c.className ?? ''}`.toLowerCase();
  return words.length > 1 && words.every((w) => about.includes(w));
}

/**
 * Give a custom item to a character, as an inventory item of the catalogue entry. Giving it again
 * changes nothing: one character holds one of each.
 */
export function giveCustomItem(c: Character, lib: ItemLib, id: string): Character {
  const it = BY_ID.get(id);
  const def = lib.items[id];
  if (!it || !def || c.inventory.some((i) => i.itemId === id)) return c;
  const baseId = def.baseItem?.options?.[0];
  const item = itemFromDef(def, baseId ? lib.items[baseId] : undefined);
  return { ...c, inventory: [...c.inventory, item], updatedAt: Date.now() };
}

/** Take a custom item away again, with everything it kept (its counters live on the item). */
export function removeCustomItem(c: Character, id: string): Character {
  if (!c.inventory.some((i) => i.itemId === id)) return c;
  return { ...c, inventory: c.inventory.filter((i) => i.itemId !== id), updatedAt: Date.now() };
}

// ---------------------------------------------------------------------------------------------
// Counters
// ---------------------------------------------------------------------------------------------

export interface CounterState {
  item: Item;
  def: OceanAbyssItem;
  counter: ItemCounter;
  /** Undefined until someone types the first number (counters without `start`). */
  value?: number;
}

/** Every counter of the custom items a character carries (not the arrows: those are real ammunition). */
export function characterCounters(c: Pick<Character, 'inventory'>): CounterState[] {
  return c.inventory.flatMap((item) => {
    const def = customItem(item);
    const ammo = new Set(ammoCounters(def).map((k) => k.id));
    return def ? (def.counters ?? []).filter((k) => !ammo.has(k.id)).map((counter) => ({ item, def, counter, value: item.counters?.[counter.id] })) : [];
  });
}

export function clampCounter(counter: ItemCounter, n: number): number {
  let v = Math.round(n);
  if (counter.min !== undefined) v = Math.max(counter.min, v);
  if (counter.max !== undefined) v = Math.min(counter.max, v);
  return v;
}

/** Who may change the counter: everyone, or only the GM (`editBy: "gm"`). */
export function canEditCounter(counter: ItemCounter, gm: boolean): boolean {
  return counter.editBy !== 'gm' || gm;
}

/**
 * Set a counter (kept inside min and max). Undefined when this person may not change it, or the
 * item or counter doesn't exist.
 */
export function setCounter(c: Character, itemId: string, counterId: string, value: number, gm = false): Character | undefined {
  const item = c.inventory.find((i) => i.id === itemId);
  const counter = customItem(item)?.counters?.find((x) => x.id === counterId);
  if (!item || !counter || !canEditCounter(counter, gm) || !Number.isFinite(value)) return undefined;
  const next: Item = { ...item, counters: { ...item.counters, [counterId]: clampCounter(counter, value) } };
  return { ...c, inventory: c.inventory.map((i) => (i.id === itemId ? next : i)), updatedAt: Date.now() };
}

/** One step up or down (by `step`, default 1). A counter nobody has set yet starts from its minimum. */
export function stepCounter(c: Character, itemId: string, counterId: string, dir: 1 | -1, gm = false): Character | undefined {
  const item = c.inventory.find((i) => i.id === itemId);
  const counter = customItem(item)?.counters?.find((x) => x.id === counterId);
  if (!item || !counter) return undefined;
  const now = item.counters?.[counterId] ?? counter.min ?? 0;
  return setCounter(c, itemId, counterId, now + dir * (counter.step ?? 1), gm);
}

/** A counter with `eventEvery` (every 3 dead debtors): how many events going from `before` to `after` brings. */
export function counterEvents(counter: ItemCounter, before: number | undefined, after: number): number {
  const every = counter.eventEvery;
  if (!every || every < 1) return 0;
  return Math.max(0, Math.floor(after / every) - Math.floor((before ?? 0) / every));
}

/** The value of a counter on the character's copy of an item. */
export function counterOn(c: Pick<Character, 'inventory'>, itemId: string, counterId: string): number | undefined {
  return c.inventory.find((i) => i.itemId === itemId)?.counters?.[counterId];
}

// ---------------------------------------------------------------------------------------------
// Save DCs that count something ("10 + pearls", at most 20)
// ---------------------------------------------------------------------------------------------

/** Work out a DC such as "15" or "10 + pearls" from the item's counters, capped at `dcMax`. */
export function saveDc(save: Save, counters: Record<string, number> = {}): number {
  let total = 0;
  for (const raw of save.dc.split('+')) {
    const term = raw.trim();
    total += /^\d+$/.test(term) ? Number(term) : (counters[term] ?? 0);
  }
  return save.dcMax !== undefined ? Math.min(save.dcMax, total) : total;
}

/** Crown of the Drowned Choir: with ten or more pearls the haunting table is rolled twice. */
export function hauntingRolls(pearls: number): number {
  return pearls >= 10 ? 2 : 1;
}

const ABILITY: Record<Save['ability'], Ability> = { STR: 'str', DEX: 'dex', CON: 'con', INT: 'int', WIS: 'wis', CHA: 'cha' };

// ---------------------------------------------------------------------------------------------
// Shots: the Energy Bow's own arrows, and elemental arrows fired from the Quiver of Elements
// ---------------------------------------------------------------------------------------------

export interface ShotChoices {
  /** What the next shot can be; empty when there is nothing to pick. */
  shots: ItemShot[];
  /** The one it will be: the weapon's pick when it is still on offer, else the first. */
  selected?: ItemShot;
  /** The weapon item (its `shot` keeps the pick). */
  weaponItemId?: string;
}

/**
 * The elements an arrow can take: those of the item that makes it (an elemental arrow takes the Quiver
 * of Elements' five). It keeps them wherever it is kept, in the quiver or not.
 */
export function ammoShots(ammo: Pick<Item, 'itemId'>): ShotOption[] {
  if (!ammo.itemId) return [];
  const maker = CUSTOM_ITEMS.find((it) => ammoCounters(it).some((k) => k.id === ammo.itemId));
  return (maker?.shotOptions ?? []).filter((o) => !!o.cost && o.cost.counter === ammo.itemId && (o.cost.item ?? maker!.id) === maker!.id);
}

/**
 * The shot picker of an attack: the weapon's own shots when it fires its own ammunition (Energy Bow),
 * or the elements of the arrow it fires (any bow, with an elemental arrow).
 */
export function shotChoices(c: Character, lib: ItemLib, attackId: string): ShotChoices {
  const a = ammoChoices(c, lib, attackId);
  const weapon = a.weaponItemId ? c.inventory.find((i) => i.id === a.weaponItemId) : undefined;
  if (!weapon || !a.selected) return { shots: [] };
  const ammo = a.selected === CONJURED ? undefined : a.ammo.find((i) => i.id === a.selected);
  const shots: ItemShot[] = a.selected === CONJURED ? (findItemDef(lib, weapon)?.effects?.shots ?? []) : ammo ? ammoShots(ammo) : [];
  if (!shots.length) return { shots, weaponItemId: weapon.id };
  return { shots, selected: shots.find((s) => s.id === weapon.shot) ?? shots[0], weaponItemId: weapon.id };
}

/** Keep the weapon's pick for the next shots. */
export function chooseShot(c: Character, weaponItemId: string, optionId: string): Character {
  return { ...c, inventory: c.inventory.map((i) => (i.id === weaponItemId ? { ...i, shot: optionId } : i)), updatedAt: Date.now() };
}

export interface ShotResult {
  /** Damage added to the weapon's own (none on a miss). */
  extraDamage?: { dice?: string; type: string };
  /** The weapon deals no damage of its own (Arrow of Restraint). */
  noWeaponDamage: boolean;
  /** What happens to the target (none on a miss). */
  effect?: string;
  save?: { ability: Save['ability']; dc: number };
  ongoing?: { dice: string; type: string; at: string };
  condition?: string;
}

/** What a shot does: on a miss nothing at all (the arrow is still used up); on a hit its damage and effect. */
export function shotResult(option: ItemShot, hit: boolean): ShotResult {
  const noWeaponDamage = !!option.replacesDamage;
  if (!hit) return { noWeaponDamage };
  const e = option.effect;
  return {
    noWeaponDamage,
    extraDamage: option.damage,
    effect: e?.text,
    save: e?.save ? { ability: e.save.ability, dc: saveDc(e.save) } : undefined,
    ongoing: e?.ongoing,
    condition: e?.condition,
  };
}

/** The attack row with the shot in it: its damage added as extra damage, or no damage at all. */
export function withShot(a: Attack, option: ItemShot | undefined): Attack {
  if (!option) return a;
  if (option.replacesDamage) return { ...a, damage: '', extra: [] };
  const d = option.damage;
  return d?.dice ? { ...a, extra: [...(a.extra ?? []), { dice: d.dice, type: d.type }] } : a;
}

// ---------------------------------------------------------------------------------------------
// Dawn
// ---------------------------------------------------------------------------------------------

export type DawnLine =
  | { kind: 'restore'; item: string; counter: string; gained: number; value: number; max?: number; ammo?: boolean }
  | { kind: 'save'; item: string; property: string; ability: Save['ability']; dc: number; roll: number; total: number; success: boolean; table: { roll: number; text: string }[] }
  | { kind: 'reminder'; item: string; property: string; text: string };

/** The owner's coins counted in gold pieces. */
export function coinsGp(c: Pick<Character, 'currency'>): number {
  const m = c.currency;
  return (m.cp ?? 0) / 100 + (m.sp ?? 0) / 10 + (m.ep ?? 0) / 2 + (m.gp ?? 0) + (m.pp ?? 0) * 10;
}

/** Conditions the app can check ("coinsGP < 1000", "coinsGP >= 1000"); undefined for the rest. */
export function conditionHolds(condition: string, c: Pick<Character, 'currency'>): boolean | undefined {
  const m = /^\s*coinsGP\s*(<|<=|>|>=)\s*(\d+)\s*$/.exec(condition);
  if (!m) return undefined;
  const gp = coinsGp(c);
  const n = Number(m[2]);
  return m[1] === '<' ? gp < n : m[1] === '<=' ? gp <= n : m[1] === '>' ? gp > n : gp >= n;
}

function rollTotal(dice: string, rng: Rng): number {
  return roll(dice.replace(/\s+/g, ''), rng).total;
}

/** The item's effects count: attuned when it needs attunement, otherwise simply carried. */
function working(item: Item): boolean {
  return item.quantity > 0 && (!item.requiresAttunement || item.attuned);
}

/**
 * Dawn: counters that refill at dawn get their dice (never past their maximum), dawn saves are rolled
 * (the Crown's haunted sleep, with its table on a failure) and dawn conditions are checked.
 */
export function dawn(c: Character, rng: Rng = Math.random): { character: Character; lines: DawnLine[] } {
  const lines: DawnLine[] = [];
  let inventory = c.inventory;
  for (const item of c.inventory) {
    const def = customItem(item);
    if (!def || !working(item)) continue;
    const counters = { ...item.counters };
    const props = [...def.properties, ...(def.curse ?? [])].filter((p) => p.status !== 'proposal');
    // Refills: a counter's own `restore` at dawn, or a dawn property that restores it.
    const refills = new Map<string, { dice: string; max?: number }>();
    for (const k of def.counters ?? []) if (k.restore && /dawn/i.test(k.restore.at)) refills.set(k.id, { dice: k.restore.dice, max: k.max });
    for (const p of props) if (p.restore && (p.trigger === 'dawn' || p.recharge === 'dawn')) refills.set(p.restore.counter, { dice: p.restore.dice, max: p.restore.max });
    const ammo = ammoCounters(def);
    for (const [id, r] of refills) {
      const k = def.counters?.find((x) => x.id === id);
      if (!k) continue;
      const max = r.max !== undefined && k.max !== undefined ? Math.min(r.max, k.max) : (r.max ?? k.max);
      if (ammo.includes(k)) {
        // Arrows: new ones appear inside the item, never more than it can hold of them.
        const mine = inventory.filter((i) => i.itemId === k.id && i.containerId === item.id);
        const have = mine.reduce((n, i) => n + i.quantity, 0);
        const gained = Math.max(0, Math.min(rollTotal(r.dice, rng), max === undefined ? Infinity : max - have));
        if (gained) inventory = mine.length ? inventory.map((i) => (i === mine[0] ? { ...i, quantity: i.quantity + gained } : i)) : [...inventory, ammoItem(k, item.id, gained, newId())];
        lines.push({ kind: 'restore', item: def.name, counter: k.label, gained, value: have + gained, max, ammo: true });
        continue;
      }
      const before = counters[id] ?? k.min ?? 0;
      const value = clampCounter({ ...k, max }, before + rollTotal(r.dice, rng));
      counters[id] = value;
      lines.push({ kind: 'restore', item: def.name, counter: k.label, gained: value - before, value, max });
    }
    for (const p of props) {
      if (p.trigger !== 'dawn') continue;
      if (p.save) {
        const dc = saveDc(p.save, counters);
        const r = rollDie(20, rng);
        const total = r + saveBonus(c, ABILITY[p.save.ability]);
        const success = total >= dc;
        const table: { roll: number; text: string }[] = [];
        if (!success && p.table?.length) {
          const sides = Math.max(...p.table.map((x) => x.roll));
          let times = def.id === 'crown-of-the-drowned-choir' ? hauntingRolls(counters.pearls ?? 0) : 1;
          // A row that says "roll two more times" adds two rolls; that row coming up again has no effect.
          const again = p.table.find((x) => /roll two more times/i.test(x.text));
          let rolledAgain = false;
          for (let i = 0; i < times && i < 10; i++) {
            const n = rollDie(sides, rng);
            const row = p.table.find((x) => x.roll === n);
            if (!row) continue;
            if (row === again) {
              if (rolledAgain) continue;
              rolledAgain = true;
              times += 2;
            }
            table.push(row);
          }
        }
        lines.push({ kind: 'save', item: def.name, property: p.name, ability: p.save.ability, dc, roll: r, total, success, table });
      } else if (!p.restore && (!p.condition || conditionHolds(p.condition, c) !== false)) {
        lines.push({ kind: 'reminder', item: def.name, property: p.name, text: p.text });
      }
    }
    if (JSON.stringify(counters) !== JSON.stringify(item.counters ?? {})) inventory = inventory.map((i) => (i.id === item.id ? { ...i, counters } : i));
  }
  return { character: inventory === c.inventory ? c : { ...c, inventory, updatedAt: Date.now() }, lines };
}

// ---------------------------------------------------------------------------------------------
// Sheet fragments (the printed character)
// ---------------------------------------------------------------------------------------------

type Obj = Record<string, unknown>;
const keyOf = (x: unknown) => (x && typeof x === 'object' && typeof (x as Obj).name === 'string' ? `name:${((x as Obj).name as string).toLowerCase()}` : `json:${JSON.stringify(x)}`);

/**
 * Add a sheet fragment to a printed character: its arrays are appended, never replacing what is
 * there, and an entry already present (same name) is not added twice. Other values only fill gaps.
 */
export function mergeSheet<T extends object>(target: T, fragment: object | undefined): T {
  if (!fragment) return target;
  const out: Obj = { ...(target as Obj) };
  for (const [key, value] of Object.entries(fragment)) {
    const have = out[key];
    if (Array.isArray(value)) {
      const list = Array.isArray(have) ? [...have] : [];
      const seen = new Set(list.map(keyOf));
      for (const entry of value) if (!seen.has(keyOf(entry))) {
        list.push(entry);
        seen.add(keyOf(entry));
      }
      out[key] = list;
    } else if (value && typeof value === 'object') {
      out[key] = mergeSheet(have && typeof have === 'object' ? (have as Obj) : {}, value);
    } else if (have === undefined) {
      out[key] = value;
    }
  }
  return out as T;
}

/** Take a fragment out again: the entries its arrays added (by name) are removed. */
export function unmergeSheet<T extends object>(target: T, fragment: object | undefined): T {
  if (!fragment) return target;
  const out: Obj = { ...(target as Obj) };
  for (const [key, value] of Object.entries(fragment)) {
    const have = out[key];
    if (Array.isArray(value) && Array.isArray(have)) {
      const gone = new Set(value.map(keyOf));
      out[key] = have.filter((x) => !gone.has(keyOf(x)));
    } else if (value && typeof value === 'object' && have && typeof have === 'object' && !Array.isArray(value)) {
      out[key] = unmergeSheet(have as Obj, value);
    }
  }
  return out as T;
}

/**
 * The sheet fragment of a carried custom item as it is now: attunement as the character really has
 * it, and counted consumables with their count ("Elemental arrows (max 10): 7").
 */
export function sheetFragment(item: Item): Obj | undefined {
  const def = customItem(item);
  if (!def?.sheet) return undefined;
  const sheet = def.sheet as Obj;
  const out: Obj = { ...sheet };
  if (Array.isArray(sheet.magicItems)) out.magicItems = (sheet.magicItems as Obj[]).map((m) => ({ ...m, attuned: item.attuned || undefined }));
  if (Array.isArray(sheet.consumables)) {
    // Arrows the item makes are printed as the ammunition they are, not as a line of the item.
    const ammo = ammoCounters(def);
    const counter = def.counters?.find((k) => !ammo.includes(k));
    const value = counter ? item.counters?.[counter.id] : undefined;
    const list = (sheet.consumables as Obj[])
      .filter((m) => !ammo.some((k) => String(m.name).toLowerCase().startsWith(k.label.toLowerCase())))
      .map((m) => (value === undefined ? m : { ...m, name: `${String(m.name)}: ${value}` }));
    if (list.length) out.consumables = list;
    else delete out.consumables;
  }
  return out;
}

// ---------------------------------------------------------------------------------------------
// On-hit damage and item actions
// ---------------------------------------------------------------------------------------------

/** Damage a carried custom item adds to a hit: The Choir Roars, Infernal Interest, Hoard Strength. */
export interface ItemHitExtra {
  /** `item:<inventory id>:<property name>`. */
  id: string;
  name: string;
  /** '1d6', or a flat number ('3') worked out now (Hoard Strength: 1 per 1,000 GP in coins). */
  dice: string;
  type: string;
  /** When it applies, as the item says ("2+ hostile creatures within reach"): the player decides. */
  condition?: string;
  /** Doesn't add up with these (the Choir with Hunter's Mark). */
  notWith?: string[];
}

/** A damage amount such as "floor(coinsGP / 1000)", capped at `max`. */
function flatDamage(expr: string, c: Pick<Character, 'currency'>, max?: number): number | undefined {
  const m = /^\s*floor\(\s*coinsGP\s*\/\s*(\d+)\s*\)\s*$/.exec(expr);
  const n = m ? Math.floor(coinsGp(c) / Number(m[1])) : /^\s*\d+\s*$/.test(expr) ? Number(expr) : undefined;
  return n === undefined ? undefined : max !== undefined ? Math.min(max, n) : n;
}

/**
 * The extra damage the character's custom items add on a hit: passive properties with damage (not the
 * ones that cost a counter, like the quiver's elements, which the shot picker handles; not proposals).
 */
export function itemHitExtras(c: Pick<Character, 'inventory' | 'currency'>): ItemHitExtra[] {
  const out: ItemHitExtra[] = [];
  for (const item of c.inventory) {
    const def = customItem(item);
    if (!def || !working(item)) continue;
    for (const p of def.properties) {
      if (!p.damage || p.cost || p.status === 'proposal' || p.activation !== 'passive') continue;
      const d = p.damage;
      const dice = d.dice ?? (d.flat !== undefined ? String(flatDamage(d.flat, c, d.max) ?? '') : '');
      if (!dice || dice === '0') continue;
      out.push({ id: `item:${item.id}:${p.name}`, name: p.name, dice, type: d.type, condition: p.condition, notWith: p.notWith });
    }
  }
  return out;
}

/** Something a custom item does when used, paid from its counter: the Rosary's Baptism (1 bead, heals). */
export interface ItemAction {
  itemId: string;
  item: string;
  property: string;
  /** '1d8 + WIS modifier'. */
  healing: string;
  cost: { counter: string; label: string; amount: number; left: number };
  range?: string;
  activation?: string;
}

export function itemActions(c: Pick<Character, 'inventory'>): ItemAction[] {
  return c.inventory.flatMap((item) => {
    const def = customItem(item);
    if (!def || !working(item)) return [];
    return def.properties
      .filter((p) => p.healing?.dice && p.cost && p.status !== 'proposal')
      .map((p) => {
        const k = def.counters?.find((x) => x.id === p.cost!.counter);
        return {
          itemId: item.id,
          item: def.name,
          property: p.name,
          healing: [p.healing!.dice, p.healing!.plus].filter(Boolean).join(' + '),
          cost: { counter: p.cost!.counter, label: k?.label ?? p.cost!.counter, amount: p.cost!.amount, left: item.counters?.[p.cost!.counter] ?? 0 },
          range: p.range,
          activation: p.activation,
        };
      });
  });
}

const ABILITY_WORD: Record<string, Ability> = { STR: 'str', DEX: 'dex', CON: 'con', INT: 'int', WIS: 'wis', CHA: 'cha' };

/** Use an item action: pay its cost and roll its healing. Undefined when the counter can't pay. */
export function spendItemAction(c: Character, itemId: string, property: string, rng: Rng = Math.random): { character: Character; total: number; roll: number; bonus: number; left: number } | undefined {
  const a = itemActions(c).find((x) => x.itemId === itemId && x.property === property);
  if (!a || a.cost.left < a.cost.amount) return undefined;
  const p = customItem(c.inventory.find((i) => i.id === itemId))!.properties.find((x) => x.name === property)!;
  const roll = rollTotal(p.healing!.dice!, rng);
  const ab = /\b(STR|DEX|CON|INT|WIS|CHA)\b/.exec(p.healing!.plus ?? '')?.[1];
  const bonus = ab ? Math.floor((c.abilities[ABILITY_WORD[ab]] - 10) / 2) : 0;
  const next = setCounter(c, itemId, a.cost.counter, a.cost.left - a.cost.amount, true)!;
  return { character: next, total: Math.max(0, roll + bonus), roll, bonus, left: a.cost.left - a.cost.amount };
}

// ---------------------------------------------------------------------------------------------
// Powers used once per Long Rest (Ask the Devil, Still Waters, Echo of the Past, One pearl speaks)
// ---------------------------------------------------------------------------------------------

export interface ItemPower {
  itemId: string;
  item: string;
  property: string;
  text: string;
  used: boolean;
}

/** The key a power's use is kept under: item spellsUsed, which a Long Rest clears. */
const powerKey = (property: string) => `power:${property}`;

/**
 * Powers of carried custom items that work once and come back after a Long Rest. Not the ones that
 * cast a spell (those are item spells with their own Cast button) and not proposals.
 */
export function itemPowers(c: Pick<Character, 'inventory'>): ItemPower[] {
  return c.inventory.flatMap((item) => {
    const def = customItem(item);
    if (!def || !working(item)) return [];
    return [...def.properties, ...(def.curse ?? [])]
      .filter((p) => p.recharge === 'longRest' && !p.spell && !p.cost && p.status !== 'proposal')
      .map((p) => ({ itemId: item.id, item: def.name, property: p.name, text: p.text, used: (item.spellsUsed?.[powerKey(p.name)] ?? 0) > 0 }));
  });
}

/** Use a power: marked used until the next Long Rest. Undefined when it is already used or not there. */
export function spendItemPower(c: Character, itemId: string, property: string): Character | undefined {
  const power = itemPowers(c).find((x) => x.itemId === itemId && x.property === property);
  if (!power || power.used) return undefined;
  return { ...c, inventory: c.inventory.map((i) => (i.id === itemId ? { ...i, spellsUsed: { ...i.spellsUsed, [powerKey(property)]: 1 } } : i)), updatedAt: Date.now() };
}
