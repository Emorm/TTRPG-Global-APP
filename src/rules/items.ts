/**
 * Items on the sheet: finds each inventory item's catalogue entry, works out what equipped and
 * attuned items do (AC, attacks, scores, saves, speeds, defenses, senses) and what is wrong with them
 * (armor without training, too little Strength, a fourth attunement, two cloaks…).
 *
 * Stored numbers stay simple: applyItems adds the item effects to the character and remembers what it
 * added in `itemEffects`, so stripItems can take them off again before anything is recomputed.
 */
import { pactWeaponNote } from './warlock';
import { ignoresItemRequirements, rogueAttackSpecs } from './rogue';
import type { ArmorStats, AttunementRule, ItemDef, ItemEffects, ItemSlot, WeaponStats } from '../content/types';
import { abilityModifier, formatModifier, pbOf, spellcastingAbility } from './abilities';
import { customItem, startCounters } from './customItemDefs';
import { amalgamate, customItemName, mergeEffects } from './amalgam';
import type { Library } from './builder/library';
import { newId } from './factory';
import { gorgingInfo } from './gorging';
import { maxAttuned } from './inventory';
import { diceText, sumMods, type ModContext, type ModSum } from './modifiers';
import { ABILITIES, DAMAGE_TYPES, type Ability, type AbilityScores, type Attack, type AcPart, type Character, type Condition, type DamageRollRules, type DamageType, type Item, type ItemEffectsApplied, type SourcedModifier } from './types';
import { noteMods, textMods } from './textMods';

/** Prefix of attack rows made from weapons; they are rebuilt on every applyItems. */
export const WEAPON_ATTACK_PREFIX = 'b:weapon:';
/** Attack rows made from a Wild Shape or Polymorph form (rebuilt like weapon rows). */
export const FORM_ATTACK_PREFIX = 'b:form:';

export const SLOT_LIMITS: Record<ItemSlot, number> = { head: 1, eyes: 1, neck: 1, cloak: 1, body: 1, bracers: 1, gloves: 1, ring: 2, belt: 1, boots: 1 };

export type ItemLib = Pick<Library, 'items'>;

const nameIndexCache = new WeakMap<object, Map<string, ItemDef>>();
function nameIndex(lib: ItemLib): Map<string, ItemDef> {
  let idx = nameIndexCache.get(lib.items);
  if (!idx) {
    idx = new Map();
    for (const def of Object.values(lib.items)) {
      const n = def.name.toLowerCase();
      if (!idx.has(n)) idx.set(n, def);
      if (n.endsWith(' armor') && !idx.has(n.slice(0, -6))) idx.set(n.slice(0, -6), def);
    }
    nameIndexCache.set(lib.items, idx);
  }
  return idx;
}

const customCache = new WeakMap<object, Map<string, ItemDef>>();

/** The working entry of a custom item combined on the sheet: its parts fused (cached per catalogue). */
function customDef(lib: ItemLib, item: Pick<Item, 'parts' | 'name'>): ItemDef | undefined {
  const parts = (item.parts ?? []).map((id) => lib.items[id]).filter((d): d is ItemDef => !!d);
  if (!parts.length) return undefined;
  let cache = customCache.get(lib.items);
  if (!cache) customCache.set(lib.items, (cache = new Map()));
  const key = `${item.parts!.join('+')}|${item.name}`;
  let def = cache.get(key);
  if (!def) cache.set(key, (def = amalgamate(parts, `custom:${item.parts!.join('+')}`, item.name, 'custom')));
  return def;
}

/** The catalogue entry of an inventory item: by its id, or else by its name (older and hand-typed items). */
export function findItemDef(lib: ItemLib, item: Pick<Item, 'itemId' | 'name'> & { parts?: string[] }): ItemDef | undefined {
  if (item.parts?.length) return customDef(lib, item);
  if (item.itemId && lib.items[item.itemId]) return lib.items[item.itemId];
  return nameIndex(lib).get(item.name.trim().toLowerCase());
}

/**
 * A custom item from a mundane base and magic items whose properties it takes on (a "+1 Frost Brand
 * Maul": Maul + Weapon, +1 + Frost Brand). It works like all of them at once.
 */
/**
 * Magic parts made for another kind of base (Frost Brand is a sword, not a maul): the names of those
 * parts. A GM may allow it anyway, so this only warns.
 */
export function combineMismatches(lib: ItemLib, baseId: string, magicIds: string[]): string[] {
  const base = lib.items[baseId];
  if (!base) return [];
  return magicIds
    .map((id) => lib.items[id])
    .filter((m): m is ItemDef => !!m?.baseItem && !baseItemOptions(lib, m).some((x) => x.id === base.id))
    .map((m) => m.name);
}

export function combineItems(lib: ItemLib, baseId: string, magicIds: string[], name?: string): Item | undefined {
  const base = lib.items[baseId];
  const magic = magicIds.map((id) => lib.items[id]).filter((d): d is ItemDef => !!d);
  if (!base || !magic.length) return undefined;
  const parts = [base.id, ...magic.map((m) => m.id)];
  const finalName = name?.trim() || customItemName(base, magic);
  const def = customDef(lib, { parts, name: finalName })!;
  return {
    id: newId(),
    name: finalName,
    parts,
    baseItemId: base.weapon || base.armor ? base.id : undefined,
    kind: 'gear',
    quantity: 1,
    weight: def.weight ?? 0,
    equipped: false,
    requiresAttunement: !!def.attunement,
    attuned: false,
    notes: '',
  };
}

/** Mundane items a magic item with `baseItem` can be made from. */
export function baseItemOptions(lib: ItemLib, def: ItemDef): ItemDef[] {
  const b = def.baseItem;
  if (!b) return [];
  const pool = Object.values(lib.items).filter((x) => !x.rarity && (b.kind === 'weapon' ? !!x.weapon : b.kind === 'armor' ? !!x.armor && x.armor.category !== 'shield' : x.category === 'ammunition'));
  const opts = b.options ?? [];
  if (!opts.length) return pool;
  return pool.filter((x) =>
    opts.some((o) => {
      if (o === x.id) return true;
      const [kind, filter] = o.split(':');
      if (!filter) return kind === b.kind;
      if (x.weapon) {
        const w = x.weapon;
        return filter === w.category || (filter === 'melee' && !w.ranged) || (filter === 'ranged' && w.ranged) || w.damage.endsWith(filter) || w.properties.some((p) => p.startsWith(filter));
      }
      return x.armor?.category === filter;
    }),
  );
}

/** "Weapon, +1" made from a Longsword is a "+1 Longsword" (and "Armor, +2" a "+2 Plate Armor"). */
function plusName(def: ItemDef, base?: ItemDef): string | undefined {
  const m = /^(?:Weapon|Armor|Shield|Ammunition), \+(\d)( \(2014\))?$/.exec(def.name);
  return m && base ? `+${m[1]} ${base.name}${m[2] ?? ''}` : undefined;
}

/** A new inventory item for a catalogue entry (and, for a magic weapon or armor, the mundane item it is). */
export function itemFromDef(def: ItemDef, base?: ItemDef): Item {
  const consumable = def.consumable || def.category === 'potion' || def.category === 'scroll' || def.category === 'ammunition';
  // A bundle of ammunition ("Arrows (20)") goes in as 20 single pieces, so firing can count them down.
  const bundle = def.category === 'ammunition' && !base ? /^(.*?)\s*\((\d+)\)$/.exec(def.name) : null;
  if (bundle) {
    const count = Number(bundle[2]);
    return { id: newId(), itemId: def.id, name: bundle[1], kind: 'consumable', quantity: count, weight: Math.round(((def.weight ?? 0) / count) * 1000) / 1000, equipped: false, requiresAttunement: false, attuned: false, notes: '' };
  }
  // An Ocean Abyss custom item starts its counters where the item says (the Rosary's 4 beads).
  const counters = startCounters(customItem(def.id));
  return {
    ...(counters ? { counters } : {}),
    id: newId(),
    itemId: def.id,
    baseItemId: base?.id,
    name: plusName(def, base) ?? (base && !def.name.toLowerCase().includes(base.name.toLowerCase()) ? `${def.name} (${base.name})` : def.name),
    kind: consumable ? 'consumable' : 'gear',
    quantity: 1,
    weight: def.weight ?? base?.weight ?? 0,
    equipped: false,
    requiresAttunement: !!def.attunement,
    attuned: false,
    notes: '',
  };
}

/** An inventory item with what the catalogue knows about it. */
export interface ResolvedItem {
  item: Item;
  def?: ItemDef;
  base?: ItemDef;
  weapon?: WeaponStats;
  armor?: ArmorStats;
  /** Its effects count: equipped, and attuned if it needs attunement. */
  active: boolean;
  effects?: ItemEffects;
}

/**
 * Why an item can't be equipped now: you wear one suit of armor and carry one Shield at a time, so the
 * other must come off first. Returns that item, or undefined when it can be equipped.
 */
export function equipConflict(c: Pick<Character, 'inventory'>, lib: ItemLib, itemId: string): { kind: 'armor' | 'shield'; other: Item } | undefined {
  const all = resolveItems(c, lib);
  const me = all.find((r) => r.item.id === itemId);
  const cat = me?.armor?.category;
  if (!me || !cat) return undefined;
  const kind = cat === 'shield' ? 'shield' : 'armor';
  const other = all.find((r) => r !== me && r.item.equipped && r.armor && (r.armor.category === 'shield') === (kind === 'shield'));
  return other ? { kind, other: other.item } : undefined;
}

/** The character has one of these classes (any version: 'monk' counts 'monk-2014'). */
export function hasClass(c: Pick<Character, 'classes' | 'className'>, classes: string[]): boolean {
  const raw = [...(c.classes ?? []).map((x) => x.classId), c.className.trim().toLowerCase()];
  return raw.some((id) => classes.includes(id) || classes.includes(unversioned(id)));
}

/** The character is one of these species (any version). */
function isSpecies(c: Partial<Pick<Character, 'species' | 'build'>>, species: string[]): boolean {
  const raw = [c.build?.speciesId, c.species?.trim().toLowerCase()].filter(Boolean) as string[];
  return raw.some((id) => species.includes(id) || species.includes(unversioned(id)) || species.some((s) => id.startsWith(`${s}-`)));
}

/**
 * An item's effects as they work now: plus its switchable effects while switched on, and its species
 * effects for the right species. A switched-on "+N" adds to the item's own (Bloodrage Greataxe: +2).
 */
export function liveEffects(e: ItemEffects | undefined, on: boolean | undefined, who: Partial<Pick<Character, 'species' | 'build'>> = {}): ItemEffects | undefined {
  if (!e) return e;
  const extra = [on && e.toggle ? e.toggle.effects : undefined, e.speciesEffects && isSpecies(who, e.speciesEffects.species) ? e.speciesEffects.effects : undefined].filter((x): x is ItemEffects => !!x);
  if (!extra.length) return e;
  const out = mergeEffects([e, ...extra])!;
  const bonus = [e, ...extra].reduce((n, x) => n + (x.bonus ?? 0), 0);
  if (bonus) out.bonus = bonus;
  return out;
}

export function resolveItems(c: Pick<Character, 'inventory'> & Partial<Pick<Character, 'species' | 'build'>>, lib: ItemLib): ResolvedItem[] {
  return c.inventory.map((item) => {
    const def = findItemDef(lib, item);
    const base = item.baseItemId ? lib.items[item.baseItemId] : undefined;
    const needsAttunement = def ? !!def.attunement : item.requiresAttunement;
    // Items that need attunement work while attuned; worn ones (gloves, belts, cloaks, armor, weapons)
    // also only while worn or held. A Luckstone in your pocket needs no slot. The rest work while equipped.
    const worn = !!(def?.slot || def?.armor || def?.weapon || def?.baseItem || base);
    const active = needsAttunement ? item.attuned && (item.equipped || !worn) : item.equipped;
    return { item, def, base, weapon: def?.weapon ?? base?.weapon, armor: def?.armor ?? base?.armor, active, effects: liveEffects(def?.effects, item.switchedOn, c) };
  });
}

/**
 * Magic items the character has on or attuned (anything with a rarity, effects, spells or charges):
 * the Features tab lists them so what they do sits next to class and species features.
 */
export function magicItemsInUse(c: Pick<Character, 'inventory'>, lib: ItemLib): ResolvedItem[] {
  return resolveItems(c, lib).filter(
    (r) => (r.item.equipped || r.item.attuned) && !!r.def && !!(r.def.rarity || r.def.effects || r.def.spells?.length || r.def.charges),
  );
}

export type ItemWarning =
  | { type: 'armorUntrained'; item: string; category: string }
  | { type: 'shieldUntrained'; item: string }
  | { type: 'strength'; item: string; need: number }
  | { type: 'stealth'; item: string }
  | { type: 'twoArmors'; items: string[] }
  | { type: 'twoShields'; items: string[] }
  | { type: 'slot'; slot: ItemSlot; items: string[]; max: number }
  | { type: 'attunedMax'; count: number }
  | { type: 'attuneRule'; item: string; rule: string }
  | { type: 'notAttuned'; item: string }
  | { type: 'duplicate'; item: string }
  | { type: 'weaponUntrained'; item: string }
  /** A two-handed weapon and a Shield both equipped: you can't attack with the weapon while holding the Shield. */
  | { type: 'twoHandedShield'; item: string }
  | { type: 'choiceMissing'; item: string };

/** Everything equipped and attuned items do to a character. */
export interface ItemSummary {
  items: ResolvedItem[];
  /** Ability scores with item effects. */
  abilities: AbilityScores;
  /** Full AC from armor (characters with acRules) or undefined when AC is typed in. */
  ac?: number;
  /** AC from item bonuses alone (Ring of Protection, +1 armor…), for typed-in AC. */
  acBonus: number;
  /** How the computed AC was worked out (empty when AC is typed in). */
  acParts: AcPart[];
  shield: boolean;
  /** Speed change in feet (heavy armor without the Strength: −10). */
  speed: number;
  saves: number;
  spellAttack: number;
  spellDc: number;
  healDice: { dice: string; label: string }[];
  initiative: number;
  resistances: DamageType[];
  immunities: DamageType[];
  vulnerabilities: DamageType[];
  conditionImmunities: Condition[];
  /** Senses and speeds from items, e.g. "Darkvision 60 ft (Goggles of Night)". */
  senses: string[];
  /** "Item: note" lines for the sheet. */
  notes: string[];
  stealthDisadvantage: boolean;
  /** Names of worn armor without training / with a Stealth penalty. */
  untrainedArmor?: string;
  stealthArmor?: string;
  exhaustionImmune: boolean;
  attacks: Attack[];
  warnings: ItemWarning[];
  /** Item bonuses that work now, and what is worn (for modifiers with conditions). */
  mods: SourcedModifier[];
  armor?: 'light' | 'medium' | 'heavy';
  /** Added to the Proficiency Bonus. */
  pb: number;
  /** HP maximum added per character level (Berserker Axe). */
  hpPerLevel: number;
  /** Walking Speed is at least this (Boots of Striding and Springing). */
  minSpeed?: number;
  deathSaveMin?: number;
  hitDiceDouble: boolean;
  featureDc: NonNullable<ItemEffectsApplied['featureDc']>;
  spellDamage: NonNullable<ItemEffectsApplied['spellDamage']>;
  spellMinDie?: ItemEffectsApplied['spellMinDie'];
  healUpcast?: ItemEffectsApplied['healUpcast'];
}

/** A class or species id without its version: 'cleric-2014' and 'ranger-revised-ua2014' count as 'cleric' and 'ranger'. */
export function unversioned(id: string): string {
  return id.replace(/(?:-revised)?-(?:ua)?2014$/, '').replace(/ \((?:revised, )?(?:ua )?2014\)$/, '');
}

function attunementProblem(c: Character, rule: AttunementRule | undefined): string | undefined {
  if (!rule || rule === true) return undefined;
  // Use Magic Device (2014 Thief): class, species and level requirements don't apply.
  if (ignoresItemRequirements(c)) return undefined;
  const raw = [...(c.classes ?? []).map((x) => x.classId), c.className.trim().toLowerCase()];
  const classIds = new Set([...raw, ...raw.map(unversioned)]);
  const rawSpecies = [c.build?.speciesId, c.species.trim().toLowerCase()].filter(Boolean) as string[];
  const species = [...rawSpecies, ...rawSpecies.map(unversioned)];
  const caster = (c.classes ?? []).some((x) => x.caster !== 'none') || (!!c.casterType && c.casterType !== 'none') || !!c.spellcastingAbility;
  const fails: string[] = [];
  if (rule.classes?.length && !rule.classes.some((x) => classIds.has(x))) fails.push(rule.classes.join('/'));
  if (rule.species?.length && !rule.species.some((x) => species.includes(x))) fails.push(rule.species.join('/'));
  if (rule.spellcaster && !caster) fails.push('spellcaster');
  return fails.length ? (rule.text ?? fails.join(', ')) : undefined;
}

/** What items do to the character, from its base numbers (call on a stripped character). */
export function summarizeItems(c: Character, lib: ItemLib): ItemSummary {
  const items = resolveItems(c, lib);
  const warnings: ItemWarning[] = [];
  const notes: string[] = [];
  const senses: string[] = [];

  // One copy of the same magic item counts (effects with the same name don't stack).
  const seen = new Set<string>();
  const active = items.filter((r) => {
    if (!r.active || !r.effects) return r.active;
    const key = r.def?.id ?? r.item.name;
    if (seen.has(key)) {
      warnings.push({ type: 'duplicate', item: r.item.name });
      return false;
    }
    seen.add(key);
    return true;
  });
  const eff = (r: ResolvedItem) => (active.includes(r) ? r.effects : undefined);

  // ---- Ability scores ----
  const abilities = { ...c.abilities };
  const casting = spellcastingAbility(c);
  for (const a of ABILITIES) {
    let v = c.abilities[a] + (c.scoreBoosts?.[a] ?? 0);
    for (const r of active) {
      const bonus = r.effects?.scoreBonus?.[a];
      if (bonus) v = Math.min(v + bonus, Math.max(v, r.effects?.scoreMax ?? 20));
      const cs = r.effects?.castingScore;
      if (cs && a === casting) v = Math.min(v + cs.bonus, Math.max(v, cs.max ?? 20));
    }
    for (const r of active) {
      const set = r.effects?.setScore?.[a];
      if (set && set > v) v = set;
    }
    // A bonus while worn with other items (Hammer of Thunderbolts with a Belt of Giant Strength).
    for (const r of active) {
      const p = r.effects?.paired;
      if (p?.ability !== a || !p.bonus) continue;
      const has = (id: string) => active.some((x) => x !== r && !!x.def && (x.def.id === id || x.def.id.startsWith(`${id}-`)));
      if (p.all ? p.items.every(has) : p.items.some(has)) v = Math.min(v + p.bonus, Math.max(v, p.max));
    }
    // Effects switched on (a Potion of Giant Strength, Naga Gorging) change the score after items.
    for (const e of c.effects ?? []) {
      const set = e.setScores?.[a];
      if (set && set > v) v = set;
    }
    for (const e of c.effects ?? []) v += e.scores?.[a] ?? 0;
    abilities[a] = v;
  }
  const dex = abilityModifier(abilities.dex);

  // ---- Armor and shield ----
  const training = new Set(c.training.armor);
  const worn = items.filter((r) => r.item.equipped && r.armor && r.armor.category !== 'shield');
  const shields = items.filter((r) => r.item.equipped && r.armor?.category === 'shield');
  if (worn.length > 1) warnings.push({ type: 'twoArmors', items: worn.map((r) => r.item.name) });
  if (shields.length > 1) warnings.push({ type: 'twoShields', items: shields.map((r) => r.item.name) });
  if (shields.length) {
    for (const r of items) if (r.item.equipped && r.weapon?.properties.some((p) => /^two-handed/i.test(p))) warnings.push({ type: 'twoHandedShield', item: r.item.name });
  }
  const armorAc = (r: ResolvedItem) => r.armor!.ac + (eff(r)?.bonus ?? 0);
  const body = [...worn].sort((a, b) => armorAc(b) - armorAc(a))[0];
  const shield = shields.sort((a, b) => armorAc(b) - armorAc(a))[0];
  let speed = 0;
  let stealthDisadvantage = false;
  let untrainedArmor: string | undefined;
  if (body) {
    const a = body.armor!;
    if (!training.has(a.category as 'light' | 'medium' | 'heavy')) {
      warnings.push({ type: 'armorUntrained', item: body.item.name, category: a.category });
      untrainedArmor = body.item.name;
    }
    if (a.strength && abilities.str < a.strength && !body.def?.effects?.noStrength && !active.some((r) => r.effects?.minSpeed)) {
      warnings.push({ type: 'strength', item: body.item.name, need: a.strength });
      speed -= 10;
    }
    if (a.stealthDisadvantage && !body.def?.effects?.noStealthPenalty) {
      stealthDisadvantage = true;
      warnings.push({ type: 'stealth', item: body.item.name });
    }
  }
  const shieldCounts = !!shield && training.has('shields');
  // Bonuses from items, features and active effects that need to know what is worn (AC, Speed, weapons).
  const itemMods: SourcedModifier[] = active.flatMap((r) => [...(r.effects?.mods ?? []), ...[...noteMods(r.effects?.notes), ...textMods(r.def?.text)].filter((m, i, all) => !r.effects?.mods?.some((x) => x.target === m.target && x.vs === m.vs) && all.findIndex((x) => x.target === m.target && x.vs === m.vs && x.skill === m.skill && String(x.ability) === String(m.ability) && x.advantage === m.advantage) === i)].map((m) => ({ ...m, label: m.label ?? r.item.name })));
  const armorKind = body ? (body.armor!.category as 'light' | 'medium' | 'heavy') : undefined;
  const pb = active.reduce((n, r) => n + (r.effects?.pb ?? 0), 0);
  const unarmedItems = active.flatMap((r) => (r.effects?.unarmed ? [{ ...r.effects.unarmed, label: r.item.name }] : []));
  const withMods: Character = { ...c, abilities, itemEffects: { ...EMPTY, mods: itemMods, armor: armorKind, shield: !!shield, untrainedArmor, pb: pb || undefined } };
  const effects = c.effects ?? [];
  if (shield && !shieldCounts) warnings.push({ type: 'shieldUntrained', item: shield.item.name });

  // Flat AC bonuses (Ring of Protection; Bracers of Defense without armor or shield).
  let flatAc = 0;
  for (const r of active) {
    const e = r.effects;
    if (!e?.ac) continue;
    if ((e.acWhen === 'noArmor' || e.acWhen === 'noArmorNoShield') && body) continue;
    if ((e.acWhen === 'noShield' || e.acWhen === 'noArmorNoShield') && shield) continue;
    flatAc += e.ac;
  }
  const modAc = sumMods(withMods, 'ac').flat;
  const magicArmorBonus = (body ? (eff(body)?.bonus ?? 0) : 0) + (shield && shieldCounts ? (eff(shield)?.bonus ?? 0) : 0);

  let ac: number | undefined;
  const acParts: AcPart[] = [];
  if (c.acRules) {
    const total = (parts: AcPart[]) => parts.reduce((n, p) => n + p.value, 0);
    if (body) {
      const a = body.armor!;
      // Medium Armor Master lets more DEX count in medium armor.
      const cap = a.dexCap !== undefined && a.category === 'medium' && c.acRules.mediumDexCap ? Math.max(a.dexCap, c.acRules.mediumDexCap) : a.dexCap;
      acParts.push({ kind: 'armor', value: armorAc(body), name: body.item.name });
      if (cap !== 0) acParts.push({ kind: 'dex', value: cap === undefined ? dex : Math.min(dex, cap), cap });
      if (c.acRules.defense) acParts.push({ kind: 'defense', value: 1 });
    } else {
      // Without armor: the best of 10 + DEX and every other way to work AC out (Mage Armor, Unarmored Defense…).
      const options: AcPart[][] = [[{ kind: 'base', value: 10 }, { kind: 'dex', value: dex }]];
      for (const r of active) if (r.effects?.baseAc) options.push([{ kind: 'itemBase', value: r.effects.baseAc, name: r.item.name }, { kind: 'dex', value: dex }]);
      for (const e of effects) if (e.baseAc) options.push([{ kind: 'effectBase', value: e.baseAc, name: e.name }, { kind: 'dex', value: dex }]);
      const unarmored = (name: string, a: Ability): AcPart[] => [{ kind: 'unarmored', value: 10, name }, { kind: 'dex', value: dex }, { kind: 'ability', value: abilityModifier(abilities[a]), ability: a }];
      if (c.acRules.unarmored?.includes('barbarian')) options.push(unarmored('Barbarian', 'con'));
      if (c.acRules.unarmored?.includes('monk') && !shield) options.push(unarmored('Monk', 'wis'));
      for (const f of c.acRules.formulas ?? []) {
        if (f.noShield && shield) continue;
        options.push([
          { kind: 'unarmored', value: f.base ?? 10 },
          ...(f.noDex ? [] : [{ kind: 'dex' as const, value: dex }]),
          ...f.abilities.map((a): AcPart => ({ kind: 'ability', value: abilityModifier(abilities[a]), ability: a })),
          ...(f.pb ? [{ kind: 'pb' as const, value: pbOf(c) }] : []),
        ]);
      }
      acParts.push(...options.reduce((best, o) => (total(o) > total(best) ? o : best)));
    }
    if (shield && shieldCounts) acParts.push({ kind: 'shield', value: armorAc(shield), name: shield.item.name });
    for (const r of active) {
      const e = r.effects;
      if (!e?.ac) continue;
      if ((e.acWhen === 'noArmor' || e.acWhen === 'noArmorNoShield') && body) continue;
      if ((e.acWhen === 'noShield' || e.acWhen === 'noArmorNoShield') && shield) continue;
      acParts.push({ kind: 'item', value: e.ac, name: r.item.name });
    }
    for (const p of sumMods(withMods, 'ac').parts) if (typeof p.value === 'number' && p.value) acParts.push({ kind: 'mod', value: p.value, name: p.label });
    if (c.acRules.bonus) acParts.push({ kind: 'features', value: c.acRules.bonus });
    ac = total(acParts);
    for (const e of effects) {
      if (e.acMin && e.acMin > ac) {
        acParts.push({ kind: 'minimum', value: e.acMin - ac, name: e.name });
        ac = e.acMin;
      }
    }
  }

  // ---- Slots and attunement ----
  const bySlot = new Map<ItemSlot, string[]>();
  for (const r of items) {
    if (!r.def?.slot || !(r.item.equipped || r.item.attuned)) continue;
    bySlot.set(r.def.slot, [...(bySlot.get(r.def.slot) ?? []), r.item.name]);
  }
  for (const [slot, names] of bySlot) if (names.length > SLOT_LIMITS[slot]) warnings.push({ type: 'slot', slot, items: names, max: SLOT_LIMITS[slot] });
  const attuned = items.filter((r) => r.item.attuned);
  if (attuned.length > maxAttuned(c)) warnings.push({ type: 'attunedMax', count: attuned.length });
  for (const r of items) {
    if (r.item.attuned) {
      const rule = attunementProblem(c, r.def?.attunement);
      if (rule) warnings.push({ type: 'attuneRule', item: r.item.name, rule });
    } else if (r.item.equipped && r.def?.attunement && r.effects) {
      warnings.push({ type: 'notAttuned', item: r.item.name });
    }
  }

  // ---- Other effects ----
  const sum = (k: 'saves' | 'spellAttack' | 'spellDc' | 'initiative' | 'speed' | 'hpPerLevel' | 'healUpcast') =>
    active.reduce((n, r) => {
      const e = r.effects;
      // Spell bonuses for some classes' spells only (Rod of the Pact Keeper: Warlock spells).
      if ((k === 'spellAttack' || k === 'spellDc') && e?.spellClasses?.length && !hasClass(c, e.spellClasses)) return n;
      return n + (e?.[k] ?? 0);
    }, 0);
  const best = (k: 'minSpeed' | 'deathSaveMin') => Math.max(0, ...active.map((r) => r.effects?.[k] ?? 0)) || undefined;
  const collect = <T extends string>(k: 'resistances' | 'immunities' | 'vulnerabilities' | 'conditionImmunities') => [...new Set(active.flatMap((r) => (r.effects?.[k] ?? []) as T[]))];
  const chosen: DamageType[] = [];
  for (const r of active) {
    const e = r.effects;
    if (!e) continue;
    const name = r.item.name;
    if (e.chooseResistance) {
      const pick = r.item.choice as DamageType | undefined;
      if (pick && (!e.chooseResistance.length || e.chooseResistance.includes(pick))) chosen.push(pick);
      else warnings.push({ type: 'choiceMissing', item: name });
    }
    if (e.spellDamage?.chooseType && !e.spellDamage.chooseType.includes(r.item.choice as DamageType)) warnings.push({ type: 'choiceMissing', item: name });
    // Goggles of Night: Darkvision 60 ft, or 60 ft farther when you already have it (from yourself or another item).
    if (e.darkvisionPlus) {
      const have = Math.max(0, ...[c.senses, ...senses].flatMap((s) => [...s.matchAll(/Darkvision (\d+)/gi)].map((m) => Number(m[1]))));
      senses.push(`Darkvision ${have ? have + e.darkvisionPlus : (e.darkvision ?? e.darkvisionPlus)} ft (${name})`);
    } else if (e.darkvision) senses.push(`Darkvision ${e.darkvision} ft (${name})`);
    for (const k of ['fly', 'swim', 'climb'] as const) {
      const v = e[k];
      if (v) senses.push(`${k[0].toUpperCase()}${k.slice(1)} Speed ${v === 'walk' ? 'equal to Speed' : `${v} ft`} (${name})`);
    }
    for (const n of e.notes ?? []) {
      // Senses with a range go with the other senses ("Truesight 120 ft (Gem of Seeing)").
      if (/^(Truesight|Blindsight|Tremorsense) \d+ ft\.?$/.test(n)) senses.push(`${n.replace(/\.$/, '')} (${name})`);
      else notes.push(`${name}: ${n}`);
    }
  }

  return {
    items,
    abilities,
    ac,
    acBonus: flatAc + modAc + magicArmorBonus,
    acParts,
    shield: !!shield && shieldCounts,
    speed: speed + sum('speed') + sumMods(withMods, 'speed').flat,
    saves: sum('saves'),
    spellAttack: sum('spellAttack'),
    spellDc: sum('spellDc'),
    healDice: active.flatMap((r) => (r.effects?.healDice ? [{ dice: r.effects.healDice, label: r.item.name }] : [])),
    initiative: sum('initiative'),
    // Petrified: Resistance to all damage.
    resistances: [...new Set([...collect<DamageType>('resistances'), ...chosen, ...effects.flatMap((e) => [...(e.resistances ?? []), ...(e.picked && e.pickResistance?.includes(e.picked) ? [e.picked] : [])]), ...(c.conditions?.includes('petrified') ? DAMAGE_TYPES : [])])],
    // Active effects too (Invulnerability: every type).
    immunities: [...new Set([...collect<DamageType>('immunities'), ...effects.flatMap((e) => e.immunities ?? [])])],
    vulnerabilities: collect('vulnerabilities'),
    // Active effects too (Mindless Rage: Charmed and Frightened).
    conditionImmunities: [...new Set([...collect<Condition>('conditionImmunities'), ...effects.flatMap((e) => e.conditionImmunities ?? [])])],
    senses,
    notes,
    stealthDisadvantage,
    untrainedArmor,
    stealthArmor: stealthDisadvantage ? body?.item.name : undefined,
    exhaustionImmune: active.some((r) => r.effects?.exhaustionImmunity),
    attacks: weaponAttacksFor(withMods, items, abilities, warnings, unarmedItems),
    warnings,
    mods: itemMods,
    armor: armorKind,
    pb,
    hpPerLevel: sum('hpPerLevel'),
    minSpeed: best('minSpeed'),
    deathSaveMin: best('deathSaveMin'),
    hitDiceDouble: active.some((r) => r.effects?.hitDiceDouble),
    featureDc: active.flatMap((r) => (r.effects?.featureDc ? [{ ...r.effects.featureDc, label: r.item.name }] : [])),
    // Imbued Wood Focus: the owner picks the wood, and with it the damage type.
    spellDamage: active.flatMap((r) => {
      const d = r.effects?.spellDamage;
      if (!d) return [];
      const { chooseType, ...rest } = d;
      if (!chooseType) return [{ ...rest, label: r.item.name }];
      const pick = r.item.choice as DamageType | undefined;
      return pick && chooseType.includes(pick) ? [{ ...rest, types: [pick], label: r.item.name }] : [];
    }),
    spellMinDie: (() => {
      const all = active.flatMap((x) => (x.effects?.spellMinDie ? [{ ...x.effects.spellMinDie, label: x.item.name }] : []));
      if (!all.length) return undefined;
      const top = (k: 'damage' | 'heal') => Math.max(0, ...all.map((x) => x[k] ?? 0)) || undefined;
      return { damage: top('damage'), heal: top('heal'), label: all.map((x) => x.label).join(', ') };
    })(),
    healUpcast: sum('healUpcast') ? { levels: sum('healUpcast'), label: active.filter((r) => r.effects?.healUpcast).map((r) => r.item.name).join(', ') } : undefined,
  };
}

/** Attack rows for equipped weapons: proficiency, finesse, magic bonus and Mastery included. */
function weaponAttacksFor(c: Character, items: ResolvedItem[], abilities: AbilityScores, warnings: ItemWarning[], unarmedItems: { die: string; type?: DamageType; label: string }[] = []): Attack[] {
  const pb = pbOf(c);
  const str = abilityModifier(abilities.str);
  const dex = abilityModifier(abilities.dex);
  const other = c.training.otherWeapons.toLowerCase();
  const masteries = new Set((c.training.masteries ?? []).map((m) => m.toLowerCase()));
  const out: Attack[] = [];
  // Martial Arts works without armor and without a Shield.
  const martialArtsOk = !items.some((r) => r.item.equipped && r.armor);
  const ABBR: Record<string, Ability> = { intelligence: 'int', int: 'int', wisdom: 'wis', wis: 'wis', charisma: 'cha', cha: 'cha' };
  const magicWeaponAbilities = c.features.flatMap((f) => {
    const m = /use (?:your )?(Intelligence|INT|Wisdom|WIS|Charisma|CHA)(?: modifier)? instead of (?:Strength|STR) or (?:Dexterity|DEX) for (?:the )?attack and damage rolls with magic weapons/i.exec(f.description ?? '');
    return m ? [ABBR[m[1].toLowerCase()]] : [];
  });
  for (const r of items) {
    const w = r.weapon;
    if (!w || !r.item.equipped) continue;
    const baseName = (r.base ?? r.def)?.name ?? r.item.name;
    const finesse = w.properties.includes('Finesse');
    const thrown = w.properties.some((p) => p.startsWith('Thrown'));
    // Martial Arts: Monk weapons (Simple melee, Light Martial melee) may use DEX while unarmored and without a Shield.
    const monkWeapon = !!c.unarmed?.monkWeapons && martialArtsOk && !w.ranged && (w.category === 'simple' || w.properties.includes('Light'));
    let ability: Ability = w.ranged && !thrown ? 'dex' : (finesse || monkWeapon) && dex > str ? 'dex' : 'str';
    // Pact of the Blade: the pact weapon may use CHA.
    if (r.item.pact && abilityModifier(abilities.cha) > abilityModifier(abilities[ability])) ability = 'cha';
    // Pact of the Blade and the like: another ability if it is better.
    for (const e of c.effects ?? []) if (e.attackAbility && abilityModifier(abilities[e.attackAbility]) > abilityModifier(abilities[ability])) ability = e.attackAbility;
    // Battle Ready (Battle Smith): INT instead of STR or DEX with magic weapons.
    if (r.def?.rarity) for (const a of magicWeaponAbilities) if (abilityModifier(abilities[a]) > abilityModifier(abilities[ability])) ability = a;
    const mod = abilityModifier(abilities[ability]);
    // Disadvantage: a Heavy weapon needs STR 13 (melee) or DEX 13 (ranged); armor without training hurts STR and DEX attacks.
    const heavyShort = w.properties.includes('Heavy') && (w.ranged ? abilities.dex : abilities.str) < 13;
    const held = items.filter((x) => x.weapon && x.item.equipped);
    const twoHanded = w.properties.includes('Two-Handed');
    const ctx: ModContext = { weapon: { ranged: w.ranged, thrown, name: baseName, oneHanded: !twoHanded && held.length === 1, properties: w.properties } };
    const atk = sumMods(c, 'attack', { ctx, ability });
    const dmgMods = sumMods(c, 'damage', { ctx, ability });
    // …and features and effects that give attack rolls Disadvantage (Sunlight Sensitivity).
    const disadvantage = [heavyShort ? `Heavy (${w.ranged ? 'DEX' : 'STR'} 13)` : '', c.itemEffects?.untrainedArmor ?? '', ...(atk.disadvantage ? (atk.disadvantageFrom ?? []) : [])].filter(Boolean);
    const rowDisadvantage = disadvantage.length ? [...new Set(disadvantage)] : undefined;
    const proficient = !!r.item.pact || c.training.weapons.includes(w.category) || other.includes(baseName.toLowerCase());
    if (!proficient) warnings.push({ type: 'weaponUntrained', item: r.item.name });
    // Improved Pact Weapon (2014, XGE): a pact weapon without a bonus of its own gets +1 to attack and damage.
    const improvedPact = r.item.pact?.conjured && !(r.active && r.effects?.bonus) && c.features.some((f) => /(?:^|: )improved pact weapon$/i.test(f.name)) ? 1 : 0;
    const magic = r.active ? (r.effects?.bonus ?? 0) || improvedPact : improvedPact;
    const range = w.properties.find((p) => p.startsWith('Ammunition') || p.startsWith('Thrown'))?.replace(/^\D+/, '').replace(')', '') ?? (w.properties.includes('Reach') ? '10 ft' : '5 ft');
    const mastered = masteries.has(baseName.toLowerCase());
    // Loading (crossbows, firearms): one shot per action, Bonus Action or Reaction, so Extra Attack adds no shots.
    // Crossbow Expert ignores it for crossbows.
    const crossbowExpert = c.features.some((f) => /^Crossbow Expert\b/i.test(f.name));
    // A one-handed Ammunition weapon needs a free hand to load; both hands full of weapons leaves none.
    const twoHandedAmmo = w.properties.includes('Two-Handed');
    const needsFreeHand = w.properties.some((p) => p.startsWith('Ammunition')) && held.length >= 2 && !(crossbowExpert && /crossbow/i.test(baseName));
    const loadingLimits =
      w.properties.includes('Loading') &&
      c.features.some((f) => /\bExtra Attacks?\b/i.test(f.name)) &&
      !(/crossbow/i.test(baseName) && crossbowExpert);
    const notes = [
      ...w.properties,
      mastered ? `Mastery: ${w.mastery[0].toUpperCase()}${w.mastery.slice(1)}` : '',
      loadingLimits ? 'Loading: one shot per action, Bonus Action or Reaction, even with Extra Attack' : '',
      // Thirsting Blade / Devouring Blade: Extra Attack with the pact weapon only.
      r.item.pact ? pactWeaponNote(c) : '',
      needsFreeHand && !twoHandedAmmo ? 'Loading it needs a free hand (Crossbow Expert ignores this for crossbows)' : '',
    ]
      .filter(Boolean)
      .join(', ');
    // Weapon Mastery (2024): saves use DC 8 + the attack's ability modifier + PB; Graze deals the
    // ability modifier on a miss (never more, never below 0).
    const mastery: Attack['mastery'] = mastered ? { kind: w.mastery, dc: 8 + mod + pb, graze: Math.max(0, mod) } : undefined;
    const [weaponDie, ...baseType] = w.damage.split(' ');
    const dt = r.item.pact?.damageType ?? (r.active ? r.effects?.damageType : undefined);
    const type = dt ? [dt[0].toUpperCase() + dt.slice(1)] : baseType;
    // A magic weapon's extra damage ("Extra 1d6 Cold on a hit"; without a type it is the weapon's own),
    // rolled with this weapon only. Riders "on ranged hits" go on a thrown row of their own.
    const riders = r.active ? weaponExtras(r.effects?.notes).map((x) => ({ ...x, type: x.type || type.join(' ') })) : [];
    const typed = riders.filter((x) => !x.ranged || (w.ranged && !thrown)).map(({ dice: d, type: ty }) => ({ dice: d, type: ty }));
    // A melee weapon with a rider on ranged hits can be thrown (Dwarven Thrower gains Thrown 20/60 ft).
    const thrownOnly = !w.ranged ? riders.filter((x) => x.ranged).map(({ dice: d, type: ty }) => ({ dice: d, type: ty })) : [];
    // Feature damage of its own type (Radiant Strikes: 1d8 Radiant) is rolled beside the weapon's.
    const typedAll = [...typed, ...(dmgMods.typed ?? [])];
    const extraTyped = typedAll.length ? typedAll : undefined;
    const dice = monkWeapon && dieAvg(c.unarmed?.die) > dieAvg(weaponDie) ? c.unarmed!.die! : weaponDie;
    // Bloodshed Blade: an ability modifier (at least +1) added to this weapon's damage.
    const abilityDamage = r.active && r.effects?.damageAbility ? Math.max(1, abilityModifier(abilities[r.effects.damageAbility])) : 0;
    const dmg = mod + magic + dmgMods.flat + abilityDamage;
    const extra = (s: ModSum) => diceText(s.dice);
    // Great Weapon Fighting: a melee weapon held in two hands (Two-Handed, or Versatile with nothing else held).
    const rules = c.attackRules;
    // Versatile: a second row for both hands, when nothing else is held and no Shield is worn.
    const versatileDie = /^Versatile \(([^)]+)\)/.exec(w.properties.find((p) => p.startsWith('Versatile')) ?? '')?.[1];
    const freeHand = held.length === 1 && !items.some((x) => x.item.equipped && x.armor?.category === 'shield');
    // Ashen Bands: melee or ranged weapon dice that roll lower count as this.
    const itemMinDie = Math.max(0, ...items.filter((x) => x.active).map((x) => (w.ranged ? x.effects?.weaponMinDie?.ranged : x.effects?.weaponMinDie?.melee) ?? 0));
    const rollsFor = (twoHands: boolean): DamageRollRules | undefined => {
      const rolls: DamageRollRules = {
        ...(rules?.greatWeapon && twoHands && !w.ranged ? (rules.greatWeapon === 'reroll' ? { rerollLow: true } : { minDie: 3 }) : {}),
        ...(rules?.savage ? { twice: true } : {}),
      };
      if (itemMinDie > (rolls.minDie ?? 0)) rolls.minDie = itemMinDie;
      return Object.keys(rolls).length ? rolls : undefined;
    };
    const rowRolls = rollsFor(twoHanded);
    // The extra attack with a second Light weapon (a Bonus Action): no ability modifier unless it is negative
    // or you have Two-Weapon Fighting.
    // 2024 Light works for ranged Light weapons too (a Hand Crossbow).
    const lightHeld = held.filter((x) => x.weapon!.properties.includes('Light'));
    // Nick: with a mastered Nick weapon the extra attack is part of the Attack action (once per turn).
    const nick = lightHeld.slice(0, 2).some((x) => x.weapon!.mastery === 'nick' && masteries.has(((x.base ?? x.def)?.name ?? x.item.name).toLowerCase()));
    if (w.properties.includes('Light') && lightHeld.length >= 2 && lightHeld[1] === r) {
      const offFlat = (rules?.twoWeapon || mod < 0 ? mod : 0) + magic + dmgMods.flat;
      out.push({
        id: `${WEAPON_ATTACK_PREFIX}${r.item.id}:light`,
        name: `${r.item.name} (Light)`,
        bonus: `${formatModifier(mod + magic + (proficient ? pb : 0) + atk.flat)}${extra(atk)}`,
        damage: `${damageText(dice, offFlat)}${extra(dmgMods)} ${type.join(' ')}`.trim(),
        range,
        notes: `${nick ? 'Light: extra attack (Nick: part of the Attack action, once per turn)' : 'Light: extra attack (Bonus Action)'}${rules?.twoWeapon ? ', Two-Weapon Fighting' : ''}${needsFreeHand ? ', loading it needs a free hand (Crossbow Expert ignores this)' : ''}`,
        advantage: atk.advantage || undefined,
        disadvantage: rowDisadvantage,
        rolls: rowRolls,
        mastery,
        extra: extraTyped,
      });
    }
    out.push({
      id: `${WEAPON_ATTACK_PREFIX}${r.item.id}`,
      name: r.item.name,
      bonus: `${formatModifier(mod + magic + (proficient ? pb : 0) + atk.flat)}${extra(atk)}`,
      damage: `${damageText(dice, dmg)}${extra(dmgMods)} ${type.join(' ')}`.trim(),
      range,
      notes,
      advantage: atk.advantage || undefined,
      disadvantage: rowDisadvantage,
      rolls: rowRolls,
      mastery,
      extra: extraTyped,
    });
    if (thrownOnly.length) {
      const thrownRange = w.properties.find((p) => p.startsWith('Thrown'))?.replace(/^\D+/, '').replace(')', '') ?? '20/60 ft';
      out.push({
        id: `${WEAPON_ATTACK_PREFIX}${r.item.id}:thrown`,
        name: `${r.item.name} (thrown)`,
        bonus: `${formatModifier(mod + magic + (proficient ? pb : 0) + atk.flat)}${extra(atk)}`,
        damage: `${damageText(dice, dmg)}${extra(dmgMods)} ${type.join(' ')}`.trim(),
        range: thrownRange,
        notes: `Thrown${notes ? `; ${notes}` : ''}`,
        advantage: atk.advantage || undefined,
        disadvantage: rowDisadvantage,
        rolls: rowRolls,
        mastery,
        extra: [...typedAll, ...thrownOnly],
      });
    }
    if (versatileDie && freeHand) {
      const vDice = monkWeapon && dieAvg(c.unarmed?.die) > dieAvg(versatileDie) ? c.unarmed!.die! : versatileDie;
      out.push({
        id: `${WEAPON_ATTACK_PREFIX}${r.item.id}:two`,
        name: `${r.item.name} (two-handed)`,
        bonus: `${formatModifier(mod + magic + (proficient ? pb : 0) + atk.flat)}${extra(atk)}`,
        damage: `${damageText(vDice, dmg)}${extra(dmgMods)} ${type.join(' ')}`.trim(),
        range,
        notes: `Versatile, both hands${notes ? `; ${notes}` : ''}`,
        advantage: atk.advantage || undefined,
        disadvantage: rowDisadvantage,
        rolls: rollsFor(true),
        mastery,
        extra: extraTyped,
      });
    }
  }

  // Unarmed Strike: always there. 1 + STR, or a die from Martial Arts, Tavern Brawler, Unarmed Fighting.
  {
    const ua = c.unarmed;
    const ability: Ability = ua?.dex && martialArtsOk && dex > str ? 'dex' : 'str';
    const mod = ability === 'dex' ? dex : str;
    const always = ua?.die && (!ua.dex || martialArtsOk || !ua.monkWeapons) ? ua.die : undefined;
    const unarmored = martialArtsOk ? ua?.unarmoredDie : undefined;
    let die = dieAvg(unarmored) > dieAvg(always) ? unarmored : always;
    // Unarmed Fighting: 1d8 while you hold no weapon and no Shield.
    const emptyHands = !items.some((x) => x.item.equipped && (x.weapon || x.armor?.category === 'shield'));
    if (emptyHands && dieAvg(ua?.emptyHandsDie) > dieAvg(die)) die = ua!.emptyHandsDie;
    // Items that give Unarmed Strikes a die (Demon Armor: 1d8 Slashing) count when that die is better.
    let unarmedType = 'Bludgeoning';
    for (const u of unarmedItems) {
      if (dieAvg(u.die) > dieAvg(die)) {
        die = u.die;
        if (u.type) unarmedType = u.type[0].toUpperCase() + u.type.slice(1);
      }
    }
    const ctx: ModContext = { weapon: { ranged: false, thrown: false, name: 'Unarmed Strike', oneHanded: false, properties: [] } };
    const atk = sumMods(c, 'attack', { ctx, ability });
    const dmgMods = sumMods(c, 'damage', { ctx, ability });
    const extra = (s: ModSum) => diceText(s.dice);
    const flat = mod + dmgMods.flat;
    out.push({
      id: `${WEAPON_ATTACK_PREFIX}unarmed`,
      name: 'Unarmed Strike',
      bonus: `${formatModifier(mod + pb + atk.flat)}${extra(atk)}`,
      damage: `${die ? `${die}${flat ? formatModifier(flat) : ''}` : String(Math.max(1, 1 + flat))}${extra(dmgMods)} ${unarmedType}`,
      range: '5 ft',
      notes: '',
      advantage: atk.advantage || undefined,
      disadvantage: atk.disadvantage ? atk.disadvantageFrom : undefined,
      extra: dmgMods.typed,
    });
  }

  // Naga Jaws while Gorging: a STR bite whose die grows with the stage (reach 10 ft at Huge).
  const g = gorgingInfo(c);
  if (g) {
    const ctx: ModContext = { weapon: { ranged: false, thrown: false, name: 'Jaws', oneHanded: false, properties: [] } };
    const atk = sumMods(c, 'attack', { ctx, ability: 'str' });
    const dmgMods = sumMods(c, 'damage', { ctx, ability: 'str' });
    const extra = (s: ModSum) => diceText(s.dice);
    const flat = str + dmgMods.flat;
    out.push({
      id: `${WEAPON_ATTACK_PREFIX}jaws`,
      name: 'Jaws',
      bonus: `${formatModifier(str + pb + atk.flat)}${extra(atk)}`,
      damage: `${g.bite}${flat ? formatModifier(flat) : ''}${extra(dmgMods)} Piercing`,
      range: `${g.reach} ft`,
      notes: 'Action (Attack) or Bonus Action',
      advantage: atk.advantage || undefined,
      disadvantage: atk.disadvantage ? atk.disadvantageFrom : undefined,
    });
  }
  // Natural weapons an active effect gives (Form of the Beast's Bite, Claws or Tail): STR, proficient.
  for (const e of c.effects ?? []) {
    for (const w of e.attacks ?? []) {
      const ctx: ModContext = { weapon: { ranged: false, thrown: false, name: w.name, oneHanded: false, properties: [] } };
      // Alter Self's natural weapons use the spellcasting ability instead of STR.
      const ab = w.ability ?? 'str';
      const am = w.ability ? abilityModifier(abilities[w.ability]) : str;
      const atk = sumMods(c, 'attack', { ctx, ability: ab });
      const dmgMods = sumMods(c, 'damage', { ctx, ability: ab });
      const extra = (s: ModSum) => diceText(s.dice);
      const flat = am + dmgMods.flat;
      out.push({
        id: `${WEAPON_ATTACK_PREFIX}effect:${w.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
        name: w.name,
        bonus: `${formatModifier(am + pb + atk.flat)}${extra(atk)}`,
        damage: `${w.dice}${flat ? formatModifier(flat) : ''}${extra(dmgMods)} ${w.type}`,
        range: `${w.reach ?? 5} ft`,
        notes: [e.name, w.notes].filter(Boolean).join(', '),
        advantage: atk.advantage || undefined,
        disadvantage: atk.disadvantage ? atk.disadvantageFrom : undefined,
        extra: dmgMods.typed,
      });
    }
  }
  // Rogue: Psychic Blades (Soulknife) and Bolts from the Grave (The Revived); see rogue.ts.
  for (const r of rogueAttackSpecs(c)) {
    const mod = r.ability === 'dex' ? dex : Math.max(str, dex);
    const ctx: ModContext = { weapon: { ranged: false, thrown: true, name: r.name, oneHanded: true, properties: r.spell ? [] : r.notes.split(', ') } };
    const atk = r.spell ? undefined : sumMods(c, 'attack', { ctx, ability: mod === dex ? 'dex' : 'str' });
    const dmgMods = r.spell ? undefined : sumMods(c, 'damage', { ctx, ability: mod === dex ? 'dex' : 'str' });
    const extra = (s: ModSum | undefined) => diceText(s?.dice ?? []);
    const flat = (r.noMod ? Math.min(0, mod) : mod) + (dmgMods?.flat ?? 0);
    out.push({
      id: `${WEAPON_ATTACK_PREFIX}rogue:${r.key}`,
      name: r.name,
      bonus: `${formatModifier(mod + pb + (atk?.flat ?? 0))}${extra(atk)}`,
      damage: `${r.dice}${flat ? formatModifier(flat) : ''}${extra(dmgMods)} ${r.type}`,
      range: r.range,
      notes: r.notes,
      advantage: atk?.advantage || undefined,
      disadvantage: atk?.disadvantage ? atk?.disadvantageFrom : undefined,
      extra: dmgMods?.typed,
      ...(r.mastery ? { mastery: { kind: r.mastery, dc: 8 + mod + pb, graze: Math.max(0, mod) } } : {}),
    });
  }
  // Armorer (2024): the Arcane Armor's model weapon, while wearing armor. It can use INT; +1 from level 9.
  // Armorer (2014 / UA 2014): Thunder Gauntlets 1d8 or Lightning Launcher 1d6 at every level, no +1.
  const modelFeature = c.features.find((f) => /^Armor Model: (Dreadnaught|Guardian|Infiltrator)$/.test(f.name));
  const model = modelFeature?.name.slice(13);
  const legacyModel = !!modelFeature && /\/sub:[^/]*-(?:ua)?2014\//.test(modelFeature.id);
  if (model && items.some((r) => r.item.equipped && r.armor && r.armor.category !== 'shield')) {
    const lvl = c.classes?.find((x) => /^artificer/.test(x.classId))?.level ?? c.level;
    const int = abilityModifier(abilities.int);
    const ranged = model === 'Infiltrator';
    const base = ranged ? dex : str;
    const ability: Ability = int > base ? 'int' : ranged ? 'dex' : 'str';
    const m = Math.max(int, base) + (lvl >= 9 && !legacyModel ? 1 : 0);
    const name = model === 'Dreadnaught' ? 'Force Demolisher' : model === 'Guardian' ? (legacyModel ? 'Thunder Gauntlets' : 'Thunder Pulse') : 'Lightning Launcher';
    const top = lvl >= 15 && !legacyModel;
    const die = model === 'Dreadnaught' ? (top ? '2d6' : '1d10') : model === 'Guardian' ? (top ? '1d10' : '1d8') : top ? '2d6' : '1d6';
    const type = model === 'Dreadnaught' ? 'Force' : model === 'Guardian' ? 'Thunder' : 'Lightning';
    const ctx: ModContext = { weapon: { ranged, thrown: false, name, oneHanded: false, properties: [] } };
    const atk = sumMods(c, 'attack', { ctx, ability });
    const dmgMods = sumMods(c, 'damage', { ctx, ability });
    const extra = (s: ModSum) => diceText(s.dice);
    const note =
      model === 'Dreadnaught'
        ? 'Arcane Armor, Reach: push or pull a smaller target up to 10 ft on a hit'
        : model === 'Guardian'
          ? 'Arcane Armor: the target has Disadvantage on attacks against anyone but you until the start of your next turn'
          : legacyModel
            ? `Arcane Armor: +1d6 Lightning once per turn on a hit${lvl >= 15 ? '; the target glimmers: the next attack against it has Advantage and deals +1d6 Lightning' : ''}`
            : `Arcane Armor: +${lvl >= 15 ? '2d6' : '1d6'} Lightning once per turn on a hit`;
    out.push({
      id: `${WEAPON_ATTACK_PREFIX}armor-model`,
      name,
      bonus: `${formatModifier(m + pb + atk.flat)}${extra(atk)}`,
      damage: `${die}${formatModifier(m + dmgMods.flat)}${extra(dmgMods)} ${type}`,
      range: ranged ? '90/300 ft' : model === 'Dreadnaught' ? '10 ft' : '5 ft',
      notes: note,
      advantage: atk.advantage || undefined,
      disadvantage: atk.disadvantage ? atk.disadvantageFrom : undefined,
    });
  }
  // Rows made from magic weapons (Arcane Jolt and the like need one).
  const magicRows = items.filter((r) => r.weapon && r.def?.rarity).map((r) => `${WEAPON_ATTACK_PREFIX}${r.item.id}`);
  for (const a of out) if (magicRows.some((id) => a.id === id || a.id.startsWith(`${id}:`))) a.magic = true;
  return out;
}

/** A weapon's damage before its type: dice plus the flat bonus ("1d8+3"), or one number for a flat weapon (Blowgun: 1 + 2 = "3"). */
export function damageText(dice: string, flat: number): string {
  if (/^\d+$/.test(dice)) return String(Math.max(1, Number(dice) + flat));
  return `${dice}${flat ? formatModifier(flat) : ''}`;
}

/**
 * "Extra 1d6 Cold on a hit" / "Extra 2d8 Cold on melee hits with the hand" / "Extra 2d6 on a hit" (the
 * weapon's own type: type '') / "Extra 1d8 Force on ranged hits" (ranged: true) → dice and type.
 */
export function weaponExtras(notes?: string[]): { dice: string; type: string; ranged?: boolean }[] {
  return (notes ?? []).flatMap((n) => {
    const m = /^Extra (\d+d\d+) (?:([A-Z][a-z]+) )?on (a|melee|ranged) hits?\b/.exec(n);
    return m ? [{ dice: m[1], type: m[2] ?? '', ...(m[3] === 'ranged' ? { ranged: true } : {}) }] : [];
  });
}

const dieAvg = (d?: string) => {
  const m = d ? /^(\d*)d(\d+)$/.exec(d) : null;
  return m ? (Number(m[1] || 1) * (Number(m[2]) + 1)) / 2 : 0;
};

const EMPTY: ItemEffectsApplied = { abilities: {}, ac: 0, speed: 0, saves: 0, spellAttack: 0, spellDc: 0, initiative: 0, resistances: [], immunities: [], vulnerabilities: [], conditionImmunities: [], senses: '' };

/** Take what items added off the stored numbers (before editing or recomputing). */
export function stripItems(c: Character): Character {
  const e = c.itemEffects;
  if (!e) return c;
  const abilities = { ...c.abilities };
  for (const a of ABILITIES) abilities[a] -= e.abilities[a] ?? 0;
  const without = <T extends string>(list: T[], added: string[]) => list.filter((x) => !added.includes(x));
  const senses = e.senses && c.senses.endsWith(e.senses) ? c.senses.slice(0, -e.senses.length) : c.senses;
  return {
    ...c,
    abilities,
    armorClass: c.armorClass - e.ac,
    hp: e.hp ? { ...c.hp, max: c.hp.max - e.hp, current: c.hp.current - e.hp } : c.hp,
    speed: c.speed - e.speed,
    senses,
    defenses: {
      resistances: without(c.defenses.resistances, e.resistances),
      immunities: without(c.defenses.immunities, e.immunities),
      vulnerabilities: without(c.defenses.vulnerabilities, e.vulnerabilities),
      conditionImmunities: without(c.defenses.conditionImmunities, e.conditionImmunities),
      exhaustionImmune: e.exhaustionImmune ? undefined : c.defenses.exhaustionImmune,
    },
    itemEffects: undefined,
  };
}

/**
 * Put item effects onto the stored numbers (and remember them). Safe to call again and again: it
 * strips the old effects first. Weapon attack rows are rebuilt.
 */
export function applyItems(ch: Character, lib: ItemLib): Character {
  const c = stripItems(ch);
  const s = summarizeItems(c, lib);
  // A Wild Shape or Polymorph form: its AC, Speed and physical scores (all six for Polymorph) and its attacks.
  const active = c.wildShape?.active;
  const form = active?.stats;
  const finalAbilities = { ...s.abilities };
  if (form) for (const a of active!.how === 'polymorph' ? ABILITIES : (['str', 'dex', 'con'] as const)) finalAbilities[a] = form.abilities[a];
  const abilities: Partial<Record<Ability, number>> = {};
  for (const a of ABILITIES) if (finalAbilities[a] !== c.abilities[a]) abilities[a] = finalAbilities[a] - c.abilities[a];
  // A typed-over Armor Class (Expert editing) is the final number: armor and items don't change it.
  const fixedAc = c.overrides?.stats?.armorClass;
  const baseAc = fixedAc ?? (s.ac !== undefined ? s.ac : c.armorClass);
  const itemAc = fixedAc !== undefined || s.ac !== undefined ? 0 : s.acBonus;
  const acDelta = form ? form.ac - baseAc : itemAc;
  // Boots of Striding and Springing: Walking Speed at least 30 ft.
  const speedDelta = form ? form.speed - c.speed : s.minSpeed && c.speed + s.speed < s.minSpeed ? s.minSpeed - c.speed : s.speed;
  // A higher CON from an item or effect (Amulet of Health, a potion) raises the HP maximum by the
  // modifier's change at every level, and current HP with it. A typed-over HP maximum stays as typed;
  // a Beast form keeps the character's own HP (2024).
  // Berserker Axe: +1 HP maximum per level.
  const hpDelta = c.overrides?.stats?.maxHp !== undefined ? 0 : (abilityModifier(s.abilities.con) - abilityModifier(c.abilities.con) + s.hpPerLevel) * Math.max(1, c.level);
  const added = <T extends string>(have: T[], extra: T[]) => extra.filter((x) => !have.includes(x));
  const applied: ItemEffectsApplied = {
    ...EMPTY,
    abilities,
    ac: acDelta,
    hp: hpDelta || undefined,
    speed: speedDelta,
    saves: s.saves,
    spellAttack: s.spellAttack,
    spellDc: s.spellDc,
    healDice: s.healDice.length ? s.healDice : undefined,
    initiative: s.initiative,
    resistances: added(c.defenses.resistances, s.resistances),
    immunities: added(c.defenses.immunities, s.immunities),
    vulnerabilities: added(c.defenses.vulnerabilities, s.vulnerabilities),
    conditionImmunities: added(c.defenses.conditionImmunities, s.conditionImmunities),
    senses: s.senses.length ? `${c.senses.trim() ? '; ' : ''}${s.senses.join('; ')}` : '',
    exhaustionImmune: s.exhaustionImmune && !c.defenses.exhaustionImmune ? true : undefined,
    mods: s.mods.length ? s.mods : undefined,
    armor: s.armor,
    shield: s.shield || undefined,
    untrainedArmor: s.untrainedArmor,
    stealthArmor: s.stealthArmor,
    pb: s.pb || undefined,
    deathSaveMin: s.deathSaveMin,
    hitDiceDouble: s.hitDiceDouble || undefined,
    featureDc: s.featureDc.length ? s.featureDc : undefined,
    spellDamage: s.spellDamage.length ? s.spellDamage : undefined,
    spellMinDie: s.spellMinDie,
    healUpcast: s.healUpcast,
    acParts: form ? [{ kind: 'form', value: form.ac, name: active!.name }] : fixedAc !== undefined ? [{ kind: 'fixed', value: fixedAc }] : s.acParts.length ? s.acParts : undefined,
  };
  const formAttacks: Attack[] = (form?.attacks ?? []).map((a, i) => ({
    id: `${FORM_ATTACK_PREFIX}${i}`,
    name: a.name,
    bonus: formatModifier(a.toHit),
    damage: a.damage,
    range: /range\s+([\d/]+\s*ft)/i.exec(a.text)?.[1] ?? /reach\s+(\d+\s*ft)/i.exec(a.text)?.[1] ?? '',
    notes: active!.name,
  }));
  return {
    ...c,
    abilities: finalAbilities,
    armorClass: baseAc + acDelta,
    // Putting the item on at 0 HP does not bring a dying character up.
    hp: hpDelta ? { ...c.hp, max: c.hp.max + hpDelta, current: c.hp.current <= 0 && !ch.itemEffects?.hp ? Math.max(0, c.hp.current) : Math.max(0, Math.min(c.hp.max + hpDelta, c.hp.current + hpDelta)) } : c.hp,
    shield: c.acRules ? s.shield : c.shield,
    speed: c.speed + speedDelta,
    senses: c.senses + applied.senses,
    defenses: {
      resistances: [...c.defenses.resistances, ...applied.resistances],
      immunities: [...c.defenses.immunities, ...applied.immunities],
      vulnerabilities: [...c.defenses.vulnerabilities, ...applied.vulnerabilities],
      conditionImmunities: [...c.defenses.conditionImmunities, ...applied.conditionImmunities],
      exhaustionImmune: c.defenses.exhaustionImmune || applied.exhaustionImmune || undefined,
    },
    // In a Beast form the weapon rows give way to the form's own attacks.
    attacks: [...c.attacks.filter((a) => !a.id.startsWith(WEAPON_ATTACK_PREFIX) && !a.id.startsWith(FORM_ATTACK_PREFIX)), ...(form ? formAttacks : s.attacks)],
    itemEffects: applied,
  };
}

/** Charges left on an item (undefined if it has none). */
export function chargesLeft(lib: ItemLib, item: Item): number | undefined {
  const max = findItemDef(lib, item)?.charges?.max;
  if (max !== undefined && item.lostMagic) return 0;
  return max === undefined ? undefined : Math.max(0, max - (item.chargesUsed ?? 0));
}
