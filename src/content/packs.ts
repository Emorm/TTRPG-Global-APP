/**
 * User content packs: the content editor's data rules. A pack holds the user's own species,
 * backgrounds, feats and subclasses (and anything else a file brings in); it is stored as JSON and
 * shared as a `.json` file. Items with the same id as built-in content replace it in the builder,
 * which is how a draft (e.g. the Ocean Abyss naga) is copied and fixed.
 *
 * Pure data: no React, no storage.
 */
import { ABILITIES, ACTIVATIONS, ARMOR_TRAINING, CONDITIONS, DAMAGE_TYPES, SKILL_LIST, WEAPON_TRAINING } from '../rules/types';
import type { BackgroundDef, ChoiceDef, ChoiceKind, ContentPack, FeatDef, FeatureDef, Grants, ItemDef, LoreDef, OptionDef, SpeciesDef, StartingItem, SubclassDef, UsesCount } from './types';
import { FEAT_CATEGORIES, ITEM_CATEGORIES, RARITIES } from './types';

/** The kinds of content the editor makes forms for. */
export const EDITABLE_KINDS = ['species', 'backgrounds', 'feats', 'subclasses', 'items', 'lore'] as const;
export type EditableKind = (typeof EDITABLE_KINDS)[number];
export type EditableItem = SpeciesDef | BackgroundDef | FeatDef | SubclassDef | ItemDef | LoreDef;

/** Every list a pack has. */
export const PACK_LISTS = ['classes', 'subclasses', 'species', 'backgrounds', 'feats', 'spells', 'items', 'lore'] as const;
export type PackList = (typeof PACK_LISTS)[number];

/** Built-in pack ids: user packs can't use them. */
export const BUILT_IN_IDS = ['srd', 'oceanAbyss', 'saxRanger', 'phb2024', 'wow', 'arcanaUnleashed', 'eberron', 'faerun', 'dndbDrops', 'ravenloft', 'lorwyn', 'lamordia', 'ua', 'xge2014', 'astarion', 'phb2014', 'dmg2014', 'tce2014', 'scag2014', 'mpmm2014', 'egw2014', 'mot2014', 'ftd2014', 'ggr2014', 'vrgr2014', 'bgg2014', 'dsdq2014', 'erlw2014', 'scc2014', 'sais2014', 'psk2014', 'wbtw2014', 'aiAcq2014', 'adv2014', 'al2014', 'planeShift2014', 'ua2014', 'bomt2014', 'mm2024', 'mm2014'];

/** Marks a file as one of our content packs. */
export const PACK_FORMAT = 'ttrpg-global-content-pack';
export const PACK_FORMAT_VERSION = 1;

export const CHOICE_KINDS: ChoiceKind[] = ['skill', 'expertise', 'tool', 'skillOrTool', 'language', 'cantrip', 'spell', 'feat', 'option', 'ability', 'weaponMastery', 'weapon', 'damageType'];

/** "Circle of the Sea!" → "circle-of-the-sea". Turkish letters become plain ones. */
export function slugify(text: string): string {
  const map: Record<string, string> = { ç: 'c', ğ: 'g', ı: 'i', İ: 'i', ö: 'o', ş: 's', ü: 'u', '’': '', "'": '' };
  return text
    .trim()
    .replace(/[çğıİöşü’']/gi, (ch) => map[ch] ?? map[ch.toLowerCase()] ?? ch)
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/** A slug of `name` that is not in `taken` (adds -2, -3…). */
export function uniqueId(name: string, taken: Iterable<string>, fallback = 'item'): string {
  const used = new Set(taken);
  const base = slugify(name) || fallback;
  if (!used.has(base)) return base;
  for (let n = 2; ; n++) if (!used.has(`${base}-${n}`)) return `${base}-${n}`;
}

export function emptyPack(name: string, takenIds: Iterable<string>): ContentPack {
  const id = uniqueId(`pack-${name}`, [...takenIds, ...BUILT_IN_IDS], 'pack');
  return { id, name: name.trim() || 'My content', version: 1, classes: [], subclasses: [], species: [], backgrounds: [], feats: [], spells: [], items: [], lore: [] };
}

/** Items of one kind in a pack. */
export function itemsOf(pack: ContentPack, kind: PackList): { id: string; name: string }[] {
  return pack[kind] ?? [];
}

export function packCounts(pack: ContentPack): Record<PackList, number> {
  return Object.fromEntries(PACK_LISTS.map((k) => [k, (pack[k] ?? []).length])) as Record<PackList, number>;
}

/** A blank item to start from. `taken` = ids already used for that kind (pack + library). */
export function newItem(kind: EditableKind, name: string, packId: string, taken: Iterable<string>, classId = 'fighter'): EditableItem {
  const id = uniqueId(name, taken);
  const base = { id, name: name.trim() || id, source: packId };
  switch (kind) {
    case 'species':
      return { ...base, summary: '', creatureType: 'Humanoid', sizes: ['medium'], speed: 30, features: [] } satisfies SpeciesDef;
    case 'backgrounds':
      return {
        ...base,
        summary: '',
        abilities: ['str', 'dex', 'con'],
        feat: 'alert',
        skills: ['athletics', 'perception'],
        tool: "Thieves' Tools",
        equipment: { items: [], gold: 50, goldInstead: 50 },
      } satisfies BackgroundDef;
    case 'feats':
      return { ...base, category: 'general', text: '' } satisfies FeatDef;
    case 'subclasses':
      return { ...base, classId, summary: '', features: [] } satisfies SubclassDef;
    case 'items':
      return { ...base, category: 'gear', text: '' } satisfies ItemDef;
    case 'lore':
      return { ...base, category: '', text: '' } satisfies LoreDef;
  }
}

/** A blank feature at a level, with an id unique among `siblings`. */
export function newFeature(name: string, level: number, siblings: { id: string }[]): FeatureDef {
  return { id: uniqueId(name, siblings.map((s) => s.id), 'feature'), name, level, text: '' };
}

export function newChoice(kind: ChoiceKind, siblings: { id: string }[]): ChoiceDef {
  return { id: uniqueId(kind, siblings.map((s) => s.id), 'choice'), kind, count: 1, ...(kind === 'option' ? { options: [] } : {}) };
}

export function newOption(name: string, siblings: { id: string }[]): OptionDef {
  return { id: uniqueId(name, siblings.map((s) => s.id), 'option'), name, text: '' };
}

/** A copy of an item for a pack: same id (so it replaces the original in the builder), new source. */
export function copyItem<T extends { source: string }>(item: T, packId: string): T {
  return { ...structuredCloneJson(item), source: packId };
}

function structuredCloneJson<T>(x: T): T {
  return JSON.parse(JSON.stringify(x)) as T;
}

/** Add or replace an item (matched by `previousId`, or its own id). */
export function upsertItem<K extends PackList>(pack: ContentPack, kind: K, item: NonNullable<ContentPack[K]>[number], previousId = item.id): ContentPack {
  const list = (pack[kind] ?? []) as { id: string }[];
  const at = list.findIndex((x) => x.id === previousId);
  const next = at >= 0 ? list.map((x, i) => (i === at ? item : x)) : [...list, item];
  return { ...pack, [kind]: next.filter((x, i) => x === item || x.id !== item.id || i === at) };
}

export function removeItem(pack: ContentPack, kind: PackList, id: string): ContentPack {
  return { ...pack, [kind]: ((pack[kind] ?? []) as { id: string }[]).filter((x) => x.id !== id) };
}

/**
 * Remove empty optional fields the forms leave behind, so saved JSON stays small. The item's own
 * top-level lists (a background's skills, a species' features) always stay.
 */
export function tidy<T>(x: T, depth = 0): T {
  if (Array.isArray(x)) return x.map((v) => tidy(v, depth + 1)) as T;
  if (x && typeof x === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(x)) {
      const t = tidy(v, depth + 1);
      if (t === undefined || t === '') continue;
      if (Array.isArray(t) && t.length === 0 && depth > 0 && OPTIONAL_LISTS.has(k)) continue;
      if (t && typeof t === 'object' && !Array.isArray(t) && Object.keys(t).length === 0 && k !== 'components') continue;
      out[k] = t;
    }
    return out as T;
  }
  return x;
}

/** Lists that may be dropped when empty (required ones like `features` stay). */
const OPTIONAL_LISTS = new Set([
  'choices', 'skills', 'expertise', 'saves', 'armor', 'weapons', 'otherWeapons', 'tools', 'languages', 'spells', 'resistances',
  'immunities', 'vulnerabilities', 'atLevel', 'conditionImmunities', 'abilityBonus', 'senses', 'spellLists', 'from', 'extraLists', 'featCategories', 'options',
]);

// ---- Form text helpers ----

/** "Torch, Rope; Rations" → ['Torch', 'Rope', 'Rations']. */
export function splitList(text: string): string[] {
  return text
    .split(/[,;\n]/)
    .map((x) => x.trim())
    .filter(Boolean);
}

/** One item per line; "2x Torch" or "Torch x2" sets the quantity. */
export function parseItemLines(text: string): StartingItem[] {
  return text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const front = /^(\d+)\s*[x×]\s+(.+)$/i.exec(line);
      const back = /^(.+?)\s+[x×]\s*(\d+)$/i.exec(line);
      if (front) return { name: front[2].trim(), quantity: Number(front[1]) };
      if (back) return { name: back[1].trim(), quantity: Number(back[2]) };
      return { name: line };
    });
}

export function formatItemLines(items: StartingItem[]): string {
  return items.map((i) => (i.quantity && i.quantity > 1 ? `${i.quantity}x ${i.name}` : i.name)).join('\n');
}

/** "3" → 3, "pb", "mod:wis", "col:rages", "4,4,5,…" (by class level); anything else → undefined. */
export function parseUses(text: string): UsesCount | undefined {
  const v = text.trim().toLowerCase();
  if (/^\d+(\s*,\s*\d+)+$/.test(v)) return v.split(',').map((n) => Math.max(1, Number(n.trim())));
  if (/^\d+$/.test(v)) return Math.max(1, Number(v));
  if (v === 'pb') return 'pb';
  const mod = /^mod:(str|dex|con|int|wis|cha)$/.exec(v);
  if (mod) return `mod:${mod[1] as 'str'}`;
  if (/^col:[a-z0-9-]+$/.test(v)) return v as `col:${string}`;
  return undefined;
}

// ---- Files ----

/** The text of a pack file. */
export function exportPack(pack: ContentPack): string {
  return JSON.stringify({ format: PACK_FORMAT, formatVersion: PACK_FORMAT_VERSION, pack }, null, 2);
}

export function packFileName(pack: ContentPack): string {
  return `${slugify(pack.name) || pack.id}.json`;
}

/** Something wrong with a pack. `path` points at it, e.g. "species[0].features[2].level". */
export interface PackIssue {
  path: string;
  code: 'required' | 'type' | 'value' | 'duplicateId' | 'unknownFeat' | 'unknownClass' | 'unknownSpell' | 'builtInId';
  /** The offending value or the field's name, for the message. */
  detail?: string;
}

export type ImportResult = { ok: true; pack: ContentPack; issues: PackIssue[] } | { ok: false; error: 'json' | 'notPack'; detail?: string };

/**
 * Read a pack file. Accepts our wrapped format or a bare pack. A pack using a built-in id gets a new
 * one. Every item's `source` is set to the pack id. Problems are listed but don't stop the import
 * unless the file isn't a pack at all.
 */
export function importPack(text: string, takenIds: Iterable<string> = []): ImportResult {
  let data: unknown;
  try {
    data = JSON.parse(text.replace(/^\uFEFF/, ''));
  } catch (e) {
    return { ok: false, error: 'json', detail: e instanceof Error ? e.message : String(e) };
  }
  const raw = isObject(data) && data.format === PACK_FORMAT && isObject(data.pack) ? data.pack : data;
  if (!isObject(raw) || !PACK_LISTS.some((k) => Array.isArray(raw[k]))) return { ok: false, error: 'notPack' };
  const name = typeof raw.name === 'string' && raw.name.trim() ? raw.name.trim() : 'Imported content';
  let id = typeof raw.id === 'string' && raw.id.trim() ? slugify(raw.id) || 'pack' : uniqueId(`pack-${name}`, takenIds, 'pack');
  if (BUILT_IN_IDS.includes(id) || BUILT_IN_IDS.includes(String(raw.id))) id = uniqueId(`pack-${name}`, [...takenIds, ...BUILT_IN_IDS], 'pack');
  const pack: ContentPack = {
    id,
    name,
    version: typeof raw.version === 'number' ? raw.version : 1,
    credit: typeof raw.credit === 'string' ? raw.credit : undefined,
    classes: [],
    subclasses: [],
    species: [],
    backgrounds: [],
    feats: [],
    spells: [],
    items: [],
  };
  for (const k of PACK_LISTS) {
    if (k === 'lore' && !Array.isArray(raw[k])) continue; // optional list
    const list = Array.isArray(raw[k]) ? (raw[k] as unknown[]) : [];
    (pack[k] as unknown[]) = list.filter(isObject).map((x) => ({ ...x, source: id }));
  }
  if (Array.isArray(raw.optionalFeatures)) pack.optionalFeatures = (raw.optionalFeatures as unknown[]).filter(isObject).map((x) => ({ ...x, source: id })) as unknown as ContentPack['optionalFeatures'];
  return { ok: true, pack, issues: validatePack(pack) };
}

function isObject(x: unknown): x is Record<string, unknown> {
  return !!x && typeof x === 'object' && !Array.isArray(x);
}

/** What the builder needs to know about to check references. */
export interface KnownIds {
  feats: Iterable<string>;
  classes: Iterable<string>;
  spells: Iterable<string>;
}

/** Check a whole pack. With `known` (the library's ids), also checks references to feats, classes and spells. */
export function validatePack(pack: ContentPack, known?: KnownIds): PackIssue[] {
  const issues: PackIssue[] = [];
  const ids = known && {
    feats: new Set([...known.feats, ...pack.feats.map((f) => f.id)]),
    classes: new Set([...known.classes, ...pack.classes.map((c) => c.id)]),
    spells: new Set([...known.spells, ...pack.spells.map((s) => s.id)]),
  };
  for (const k of PACK_LISTS) {
    const seen = new Set<string>();
    ((pack[k] ?? []) as unknown as Record<string, unknown>[]).forEach((item, i) => {
      const at = `${k}[${i}]`;
      if (typeof item.id !== 'string' || !item.id) issues.push({ path: `${at}.id`, code: 'required', detail: 'id' });
      else if (seen.has(item.id)) issues.push({ path: `${at}.id`, code: 'duplicateId', detail: item.id });
      else seen.add(item.id);
      if (typeof item.name !== 'string' || !item.name) issues.push({ path: `${at}.name`, code: 'required', detail: 'name' });
      if (isEditable(k)) issues.push(...validateItem(k, item as unknown as EditableItem, ids, at));
    });
  }
  return issues;
}

/** Issues that would break the builder (missing or wrongly shaped fields), not just odd values. */
export function isBreaking(issue: PackIssue): boolean {
  return issue.code === 'required' || issue.code === 'type';
}

/**
 * The pack without items the builder can't safely use (missing required fields). Shown as
 * problems in the editor; the rest of the pack still works.
 */
export function usablePack(pack: ContentPack): ContentPack {
  const out = { ...pack };
  for (const k of PACK_LISTS) {
    const list = (pack[k] ?? []) as unknown as Record<string, unknown>[];
    (out[k] as unknown[]) = list.filter((item) => {
      if (typeof item.id !== 'string' || typeof item.name !== 'string') return false;
      if (!isEditable(k)) return true;
      return !validateItem(k, item as unknown as EditableItem).some(isBreaking);
    });
  }
  return out;
}

function isEditable(k: string): k is EditableKind {
  return (EDITABLE_KINDS as readonly string[]).includes(k);
}

/** Check one species, background, feat or subclass. */
export function validateItem(kind: EditableKind, item: EditableItem, known?: { feats: Set<string>; classes: Set<string>; spells: Set<string> }, at = ''): PackIssue[] {
  const issues: PackIssue[] = [];
  const p = (s: string) => (at ? `${at}.${s}` : s);
  const x = item as unknown as Record<string, unknown>;
  const needString = (f: string) => {
    if (typeof x[f] !== 'string') issues.push({ path: p(f), code: 'required', detail: f });
  };
  const needList = (f: string) => {
    if (!Array.isArray(x[f])) issues.push({ path: p(f), code: 'type', detail: f });
  };
  switch (kind) {
    case 'species': {
      needString('summary');
      needList('features');
      needList('sizes');
      if (Array.isArray(x.sizes) && (x.sizes.length === 0 || x.sizes.some((s) => !['tiny', 'small', 'medium', 'large'].includes(String(s))))) issues.push({ path: p('sizes'), code: 'value', detail: String(x.sizes) });
      if (typeof x.speed !== 'number' || x.speed < 0) issues.push({ path: p('speed'), code: 'value', detail: String(x.speed) });
      break;
    }
    case 'backgrounds': {
      needString('summary');
      const abilities = x.abilities;
      if (!Array.isArray(abilities) || abilities.length !== 3 || new Set(abilities).size !== 3 || abilities.some((a) => !(ABILITIES as readonly string[]).includes(String(a))))
        issues.push({ path: p('abilities'), code: 'value', detail: String(abilities) });
      const skills = x.skills;
      if (!Array.isArray(skills) || skills.length !== 2 || new Set(skills).size !== 2 || skills.some((s) => !(SKILL_LIST as string[]).includes(String(s))))
        issues.push({ path: p('skills'), code: 'value', detail: String(skills) });
      if (typeof x.feat !== 'string') issues.push({ path: p('feat'), code: 'required', detail: 'feat' });
      else if (known && !known.feats.has(x.feat)) issues.push({ path: p('feat'), code: 'unknownFeat', detail: x.feat });
      if (typeof x.tool !== 'string' && !isObject(x.tool)) issues.push({ path: p('tool'), code: 'required', detail: 'tool' });
      if (isObject(x.tool)) issues.push(...validateChoice(x.tool as unknown as ChoiceDef, p('tool'), known));
      const eq = x.equipment;
      if (!isObject(eq) || !Array.isArray(eq.items) || typeof eq.gold !== 'number' || typeof eq.goldInstead !== 'number') issues.push({ path: p('equipment'), code: 'type', detail: 'equipment' });
      break;
    }
    case 'feats': {
      needString('text');
      if (!(FEAT_CATEGORIES as readonly string[]).includes(String(x.category))) issues.push({ path: p('category'), code: 'value', detail: String(x.category) });
      issues.push(...validateGrants(x.grants as Grants | undefined, p('grants'), known));
      ((x.choices as ChoiceDef[] | undefined) ?? []).forEach((c, i) => issues.push(...validateChoice(c, p(`choices[${i}]`), known)));
      break;
    }
    case 'items': {
      needString('text');
      if (!(ITEM_CATEGORIES as readonly string[]).includes(String(x.category))) issues.push({ path: p('category'), code: 'value', detail: String(x.category) });
      if (x.rarity !== undefined && !(RARITIES as readonly string[]).includes(String(x.rarity))) issues.push({ path: p('rarity'), code: 'value', detail: String(x.rarity) });
      const eff = (isObject(x.effects) ? x.effects : {}) as Record<string, unknown>;
      for (const f of ['resistances', 'immunities', 'vulnerabilities', 'chooseResistance'])
        ((eff[f] as string[] | undefined) ?? []).forEach((v) => !(DAMAGE_TYPES as readonly string[]).includes(v) && issues.push({ path: p(`effects.${f}`), code: 'value', detail: v }));
      if (known) ((x.spells as { id: string }[] | undefined) ?? []).forEach((s) => !known.spells.has(s.id) && issues.push({ path: p('spells'), code: 'unknownSpell', detail: s.id }));
      break;
    }
    case 'lore':
      needString('text');
      break;
    case 'subclasses': {
      needString('summary');
      needList('features');
      if (typeof x.classId !== 'string') issues.push({ path: p('classId'), code: 'required', detail: 'classId' });
      else if (known && !known.classes.has(x.classId)) issues.push({ path: p('classId'), code: 'unknownClass', detail: x.classId });
      break;
    }
  }
  if (Array.isArray(x.features)) (x.features as FeatureDef[]).forEach((f, i) => issues.push(...validateFeature(f, p(`features[${i}]`), known)));
  return issues;
}

function validateFeature(f: FeatureDef, at: string, known?: { feats: Set<string>; classes: Set<string>; spells: Set<string> }): PackIssue[] {
  const issues: PackIssue[] = [];
  if (!isObject(f)) return [{ path: at, code: 'type', detail: 'feature' }];
  if (typeof f.id !== 'string' || !f.id) issues.push({ path: `${at}.id`, code: 'required', detail: 'id' });
  if (typeof f.name !== 'string' || !f.name) issues.push({ path: `${at}.name`, code: 'required', detail: 'name' });
  if (typeof f.level !== 'number' || f.level < 1 || f.level > 20) issues.push({ path: `${at}.level`, code: 'value', detail: String(f.level) });
  if (typeof f.text !== 'string') issues.push({ path: `${at}.text`, code: 'required', detail: 'text' });
  if (f.activation && !(ACTIVATIONS as readonly string[]).includes(f.activation)) issues.push({ path: `${at}.activation`, code: 'value', detail: f.activation });
  issues.push(...validateGrants(f.grants, `${at}.grants`, known));
  (f.choices ?? []).forEach((c, i) => issues.push(...validateChoice(c, `${at}.choices[${i}]`, known)));
  return issues;
}

function validateChoice(c: ChoiceDef, at: string, known?: { feats: Set<string>; classes: Set<string>; spells: Set<string> }): PackIssue[] {
  const issues: PackIssue[] = [];
  if (!isObject(c)) return [{ path: at, code: 'type', detail: 'choice' }];
  if (typeof c.id !== 'string' || !c.id) issues.push({ path: `${at}.id`, code: 'required', detail: 'id' });
  if (!CHOICE_KINDS.includes(c.kind)) issues.push({ path: `${at}.kind`, code: 'value', detail: String(c.kind) });
  if (typeof c.count !== 'number' || c.count < 1) issues.push({ path: `${at}.count`, code: 'value', detail: String(c.count) });
  if (c.kind === 'option') {
    if (!c.options?.length) issues.push({ path: `${at}.options`, code: 'required', detail: 'options' });
    c.options?.forEach((o, i) => {
      const oat = `${at}.options[${i}]`;
      if (typeof o.id !== 'string' || !o.id) issues.push({ path: `${oat}.id`, code: 'required', detail: 'id' });
      if (typeof o.name !== 'string' || !o.name) issues.push({ path: `${oat}.name`, code: 'required', detail: 'name' });
      issues.push(...validateGrants(o.grants, `${oat}.grants`, known));
      o.choices?.forEach((n, j) => issues.push(...validateChoice(n, `${oat}.choices[${j}]`, known)));
      o.features?.forEach((f, j) => issues.push(...validateFeature(f, `${oat}.features[${j}]`, known)));
    });
  }
  if (known && (c.kind === 'cantrip' || c.kind === 'spell')) c.from?.forEach((s) => !known.spells.has(s) && issues.push({ path: `${at}.from`, code: 'unknownSpell', detail: s }));
  if (known && c.kind === 'feat') c.from?.forEach((s) => !known.feats.has(s) && issues.push({ path: `${at}.from`, code: 'unknownFeat', detail: s }));
  return issues;
}

function validateGrants(g: Grants | undefined, at: string, known?: { feats: Set<string>; classes: Set<string>; spells: Set<string> }): PackIssue[] {
  if (g === undefined) return [];
  if (!isObject(g)) return [{ path: at, code: 'type', detail: 'grants' }];
  const spells = (g as Grants).spells;
  const issues: PackIssue[] = [];
  const check = (field: keyof Grants, allowed: readonly string[]) =>
    (g[field] as string[] | undefined)?.forEach((v) => !allowed.includes(v) && issues.push({ path: `${at}.${field}`, code: 'value', detail: v }));
  check('skills', SKILL_LIST);
  check('expertise', SKILL_LIST);
  check('saves', ABILITIES);
  check('armor', ARMOR_TRAINING);
  check('weapons', WEAPON_TRAINING);
  check('resistances', DAMAGE_TYPES);
  check('immunities', DAMAGE_TYPES);
  check('vulnerabilities', DAMAGE_TYPES);
  check('conditionImmunities', CONDITIONS);
  if (known) spells?.forEach((s) => !known.spells.has(s.id) && issues.push({ path: `${at}.spells`, code: 'unknownSpell', detail: s.id }));
  (g as Grants).atLevel?.forEach((step, i) => issues.push(...validateGrants(step.grants, `${at}.atLevel[${i}].grants`, known)));
  return issues;
}
