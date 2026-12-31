/**
 * Reading the Ocean Abyss custom items file (items/ocean-abyss-custom-items.json): check it against
 * items/item.schema.json and make the player copy that ships in the app, with every `gmOnly` secret
 * taken out. scripts/import-items.ts runs this; nothing here may import at run time, so Node can run
 * that script straight from the TypeScript source.
 */
import type { OceanAbyssItem, OceanAbyssItemsFile } from '../../items/item';

type Json = null | boolean | number | string | Json[] | { [key: string]: Json };

/** The parts of JSON Schema that item.schema.json uses. */
export interface SchemaNode {
  type?: string | string[];
  const?: Json;
  enum?: Json[];
  required?: string[];
  properties?: Record<string, SchemaNode>;
  additionalProperties?: boolean;
  items?: SchemaNode;
  pattern?: string;
  minimum?: number;
  maximum?: number;
  $ref?: string;
  $defs?: Record<string, SchemaNode>;
}

function typeOf(v: unknown): string {
  if (v === null) return 'null';
  if (Array.isArray(v)) return 'array';
  if (typeof v === 'number') return Number.isInteger(v) ? 'integer' : 'number';
  return typeof v;
}

function typeMatches(want: string, got: string): boolean {
  return want === got || (want === 'number' && got === 'integer');
}

/**
 * Check a value against a JSON Schema (the subset item.schema.json uses: type, const, enum, required,
 * properties, additionalProperties: false, items, pattern, minimum, maximum and local $refs). Returns
 * one line per problem, each starting with the path ("items[2].counters[0].min: ...").
 */
export function validateAgainstSchema(value: unknown, schema: SchemaNode, root: SchemaNode = schema, path = '$'): string[] {
  if (schema.$ref) {
    const m = /^#\/\$defs\/(.+)$/.exec(schema.$ref);
    const target = m ? root.$defs?.[m[1]] : undefined;
    return target ? validateAgainstSchema(value, target, root, path) : [`${path}: unknown $ref ${schema.$ref}`];
  }
  const errors: string[] = [];
  const got = typeOf(value);
  if (schema.type) {
    const wanted = Array.isArray(schema.type) ? schema.type : [schema.type];
    if (!wanted.some((w) => typeMatches(w, got))) return [`${path}: expected ${wanted.join(' or ')}, got ${got}`];
  }
  if (schema.const !== undefined && value !== schema.const) errors.push(`${path}: must be ${JSON.stringify(schema.const)}`);
  if (schema.enum && !schema.enum.includes(value as Json)) errors.push(`${path}: must be one of ${schema.enum.map((e) => JSON.stringify(e)).join(', ')}`);
  if (typeof value === 'string' && schema.pattern && !new RegExp(schema.pattern).test(value)) errors.push(`${path}: does not match ${schema.pattern}`);
  if (typeof value === 'number') {
    if (schema.minimum !== undefined && value < schema.minimum) errors.push(`${path}: below ${schema.minimum}`);
    if (schema.maximum !== undefined && value > schema.maximum) errors.push(`${path}: above ${schema.maximum}`);
  }
  if (got === 'object') {
    const obj = value as Record<string, unknown>;
    for (const key of schema.required ?? []) if (!(key in obj)) errors.push(`${path}: missing ${key}`);
    for (const [key, v] of Object.entries(obj)) {
      const sub = schema.properties?.[key];
      if (sub) errors.push(...validateAgainstSchema(v, sub, root, `${path}.${key}`));
      else if (schema.additionalProperties === false) errors.push(`${path}: unknown property ${key}`);
    }
  }
  if (got === 'array' && schema.items) (value as unknown[]).forEach((v, i) => errors.push(...validateAgainstSchema(v, schema.items!, root, `${path}[${i}]`)));
  return errors;
}

/**
 * Checks the schema can't see: ids are unique, counters and costs point at counters that exist, and
 * shotOptionsFrom names items in the file.
 */
export function checkItemLinks(file: OceanAbyssItemsFile): string[] {
  const errors: string[] = [];
  const ids = new Set<string>();
  for (const it of file.items) {
    if (ids.has(it.id)) errors.push(`${it.id}: id used twice`);
    ids.add(it.id);
  }
  const byId = new Map(file.items.map((it) => [it.id, it]));
  const hasCounter = (itemId: string, counter: string) => !!byId.get(itemId)?.counters?.some((c) => c.id === counter);
  for (const it of file.items) {
    for (const c of it.counters ?? []) {
      if (c.min !== undefined && c.max !== undefined && c.min > c.max) errors.push(`${it.id}.${c.id}: min above max`);
      if (c.start !== undefined && ((c.min !== undefined && c.start < c.min) || (c.max !== undefined && c.start > c.max))) errors.push(`${it.id}.${c.id}: start outside min and max`);
    }
    for (const s of it.shotOptions ?? []) if (s.cost && !hasCounter(s.cost.item ?? it.id, s.cost.counter)) errors.push(`${it.id}.${s.id}: cost names a missing counter ${s.cost.counter}`);
    for (const p of [...it.properties, ...(it.curse ?? [])]) {
      if (p.cost && !hasCounter(it.id, p.cost.counter)) errors.push(`${it.id}.${p.name}: cost names a missing counter ${p.cost.counter}`);
      if (p.restore && !hasCounter(it.id, p.restore.counter)) errors.push(`${it.id}.${p.name}: restore names a missing counter ${p.restore.counter}`);
    }
    for (const from of it.shotOptionsFrom ?? []) if (!byId.has(from)) errors.push(`${it.id}: shotOptionsFrom names a missing item ${from}`);
  }
  return errors;
}

/** Schema and link problems together; empty when the file can be imported. */
export function validateItemsFile(json: unknown, schema: SchemaNode): string[] {
  const errors = validateAgainstSchema(json, schema);
  return errors.length ? errors : checkItemLinks(json as OceanAbyssItemsFile);
}

/** The copy a player may see: the item without its `gmOnly` secrets. */
export function playerItem(item: OceanAbyssItem): OceanAbyssItem {
  const { gmOnly: _secret, ...rest } = item;
  return rest;
}

/** The whole file as a player may see it. Run before anything leaves the GM's hands (the app bundle, an export). */
export function playerCopy(file: OceanAbyssItemsFile): OceanAbyssItemsFile {
  return { ...file, items: file.items.map(playerItem) };
}
