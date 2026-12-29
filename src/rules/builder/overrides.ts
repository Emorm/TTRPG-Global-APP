/**
 * A builder character's own edits. The builder works out scores, HP, features and spells from the
 * build; the player may change any of them (Expert editing). Edits are kept apart from the build, so
 * rebuilding or levelling up keeps them, every edit can be reset on its own, and Repair drops them all.
 */
import { ABILITIES, SKILL_LIST, type Ability, type Character, type Feature, type FeatureEdit, type Overrides, type Skill, type Spell, type SpellEdit, type StatEdits } from '../types';
import { stripItems } from '../items';
import { applyBuild, BUILD_PREFIX } from './apply';
import type { Library } from './library';

/** A feature or spell the builder made (it comes back when the build is applied). */
export const isBuilt = (id: string) => id.startsWith(BUILD_PREFIX);

const isEmpty = (o: object | undefined) => !o || Object.keys(o).length === 0;

/** Drop empty parts, so a character with nothing edited has no `overrides` at all. */
export function cleanOverrides(ov: Overrides | undefined): Overrides | undefined {
  if (!ov) return undefined;
  const stats = isEmpty(ov.stats) ? undefined : ov.stats;
  const features = Object.fromEntries(Object.entries(ov.features ?? {}).filter(([, e]) => !isEmpty(e)));
  const spells = Object.fromEntries(Object.entries(ov.spells ?? {}).filter(([, e]) => !isEmpty(e)));
  const out: Overrides = {
    ...(stats ? { stats } : {}),
    ...(isEmpty(features) ? {} : { features }),
    ...(isEmpty(spells) ? {} : { spells }),
  };
  return isEmpty(out) ? undefined : out;
}

/** The character exactly as the builder makes it, without any of the player's edits. */
export function builtDefaults(ch: Character, lib: Library): Character {
  if (!ch.build) return ch;
  return applyBuild({ ...ch, overrides: undefined }, ch.build, lib);
}

/** Rebuild with these edits. */
function withOverrides(ch: Character, ov: Overrides | undefined, lib: Library): Character {
  const next = { ...ch, overrides: cleanOverrides(ov) };
  return next.build ? applyBuild(next, next.build, lib) : next;
}

// ---- Features and spells ----

const FEATURE_FIELDS = ['name', 'description', 'activation'] as const;
const SPELL_FIELDS = ['name', 'notes', 'castingTime', 'range', 'duration', 'attackOrSave', 'effect', 'upcast'] as const;

/** What changed from the builder's feature to the edited one. */
export function featureDiff(built: Feature, edited: Feature): FeatureEdit {
  const e: FeatureEdit = {};
  for (const k of FEATURE_FIELDS) if ((edited[k] ?? undefined) !== (built[k] ?? undefined)) (e as Record<string, unknown>)[k] = edited[k];
  const a = built.uses;
  const b = edited.uses;
  if (!b && a) e.uses = 'none';
  else if (b && (!a || a.max !== b.max || a.recharge !== b.recharge)) e.uses = { max: b.max, recharge: b.recharge };
  return e;
}

export function spellDiff(built: Spell, edited: Spell): SpellEdit {
  const e: SpellEdit = {};
  for (const k of SPELL_FIELDS) if ((edited[k] ?? '') !== (built[k] ?? '')) e[k] = edited[k] ?? '';
  return e;
}

/** Save an edited builder feature as an edit (nothing kept when it matches the builder's again). */
export function editBuiltFeature(ch: Character, edited: Feature, lib: Library): Character {
  const built = builtDefaults(ch, lib).features.find((f) => f.id === edited.id);
  if (!built) return { ...ch, features: ch.features.map((f) => (f.id === edited.id ? edited : f)) };
  const features = { ...ch.overrides?.features, [edited.id]: featureDiff(built, edited) };
  return withOverrides(ch, { ...ch.overrides, features }, lib);
}

export function editBuiltSpell(ch: Character, edited: Spell, lib: Library): Character {
  const built = builtDefaults(ch, lib).spells.find((s) => s.id === edited.id);
  if (!built) return { ...ch, spells: ch.spells.map((s) => (s.id === edited.id ? edited : s)) };
  const spells = { ...ch.overrides?.spells, [edited.id]: spellDiff(built, edited) };
  return withOverrides(ch, { ...ch.overrides, spells }, lib);
}

/** Remove a feature or spell. A builder one is only hidden, so it can be restored. */
export function removeFeature(ch: Character, id: string, lib: Library): Character {
  if (!isBuilt(id) || !ch.build) return { ...ch, features: ch.features.filter((f) => f.id !== id) };
  return withOverrides(ch, { ...ch.overrides, features: { ...ch.overrides?.features, [id]: { hidden: true } } }, lib);
}

export function removeSpell(ch: Character, id: string, lib: Library): Character {
  if (!isBuilt(id) || !ch.build) return { ...ch, spells: ch.spells.filter((s) => s.id !== id) };
  return withOverrides(ch, { ...ch.overrides, spells: { ...ch.overrides?.spells, [id]: { hidden: true } } }, lib);
}

/** Builder features and spells the player removed: what Restore offers. */
export function removedItems(ch: Character, lib: Library): { features: Feature[]; spells: Spell[] } {
  const ov = ch.overrides;
  if (!ch.build || (!ov?.features && !ov?.spells)) return { features: [], spells: [] };
  const d = builtDefaults(ch, lib);
  return {
    features: d.features.filter((f) => ov.features?.[f.id]?.hidden),
    spells: d.spells.filter((s) => ov.spells?.[s.id]?.hidden),
  };
}

// ---- Stats (Edit character) ----

type StatKey = keyof StatEdits;

/** The value of one stat on a character with items taken off (what Edit character shows). */
function statOf(c: Character, key: StatKey): unknown {
  switch (key) {
    case 'abilities':
      return c.abilities;
    case 'maxHp':
      return c.hp.max;
    case 'saves':
      return [...c.savingThrows].sort();
    case 'armor':
    case 'weapons':
      return [...c.training[key]].sort();
    case 'otherWeapons':
    case 'tools':
    case 'languages':
      return c.training[key];
    default:
      return c[key];
  }
}

const same = (a: unknown, b: unknown) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);

/**
 * Turn Edit character's changes into stat edits. Only what the player changed in this edit counts:
 * a changed value becomes an edit, or drops its edit when it is back to the builder's value.
 * `before` and `after` are without items (stripItems); `defaults` is builtDefaults (with items).
 */
export function statEdits(before: Character, after: Character, defaults: Character, current: StatEdits = {}): StatEdits {
  const base = stripItems(defaults);
  const out: StatEdits = { ...current };
  const put = <K extends StatKey>(key: K, value: StatEdits[K] | undefined) => {
    if (value === undefined) delete out[key];
    else out[key] = value;
  };
  for (const key of ['maxHp', 'speed', 'size', 'senses', 'casterType', 'spellcastingAbility', 'otherWeapons', 'tools', 'languages'] as const) {
    const a = statOf(after, key);
    if (same(statOf(before, key), a)) continue;
    put(key, same(a, statOf(base, key)) ? undefined : (a as never));
  }
  // Armor Class is compared as shown (with items): an edit fixes the final number.
  if (before.armorClass !== after.armorClass) put('armorClass', after.armorClass === defaults.armorClass ? undefined : after.armorClass);
  for (const key of ['saves', 'armor', 'weapons'] as const) {
    const a = statOf(after, key);
    if (same(statOf(before, key), a)) continue;
    put(key, same(a, statOf(base, key)) ? undefined : (a as never));
  }
  const abilities: Partial<Record<Ability, number>> = { ...current.abilities };
  for (const a of ABILITIES) {
    if (before.abilities[a] === after.abilities[a]) continue;
    if (after.abilities[a] === base.abilities[a]) delete abilities[a];
    else abilities[a] = after.abilities[a];
  }
  put('abilities', isEmpty(abilities) ? undefined : abilities);
  const skills: Partial<Record<Skill, 0 | 1 | 2>> = { ...current.skills };
  for (const s of SKILL_LIST) {
    const b = before.skills[s] ?? 0;
    const v = after.skills[s] ?? 0;
    if (b === v) continue;
    if (v === (base.skills[s] ?? 0)) delete skills[s];
    else skills[s] = v;
  }
  put('skills', isEmpty(skills) ? undefined : skills);
  return out;
}

/** Save Edit character's changes to a builder character as edits, then rebuild. */
export function saveStatEdits(before: Character, after: Character, lib: Library): Character {
  if (!after.build) return after;
  const defaults = builtDefaults(after, lib);
  const stats = statEdits(before, after, defaults, after.overrides?.stats);
  return withOverrides(after, { ...after.overrides, stats }, lib);
}

// ---- Listing and resetting ----

export type Change =
  | { kind: 'stat'; key: StatKey; sub?: string; value: string; was: string }
  | { kind: 'feature'; id: string; name: string; removed: boolean }
  | { kind: 'spell'; id: string; name: string; removed: boolean };

const show = (v: unknown): string => (Array.isArray(v) ? v.join(', ') : v === undefined || v === null || v === '' ? '—' : String(v));

/** Every edit the player made to a builder character, for the History & Repair screen. */
export function listChanges(ch: Character, lib: Library): Change[] {
  const ov = ch.overrides;
  if (!ch.build || !ov) return [];
  const d = builtDefaults(ch, lib);
  const base = stripItems(d);
  const out: Change[] = [];
  for (const [key, value] of Object.entries(ov.stats ?? {}) as [StatKey, unknown][]) {
    if (key === 'abilities' || key === 'skills') {
      for (const [sub, v] of Object.entries(value as Record<string, unknown>)) {
        const was = key === 'abilities' ? base.abilities[sub as Ability] : (base.skills[sub as Skill] ?? 0);
        out.push({ kind: 'stat', key, sub, value: show(v), was: show(was) });
      }
    } else out.push({ kind: 'stat', key, value: show(value), was: show(key === 'armorClass' ? d.armorClass : statOf(base, key)) });
  }
  for (const [id, e] of Object.entries(ov.features ?? {})) {
    const f = d.features.find((x) => x.id === id);
    if (f) out.push({ kind: 'feature', id, name: f.name, removed: !!e.hidden });
  }
  for (const [id, e] of Object.entries(ov.spells ?? {})) {
    const s = d.spells.find((x) => x.id === id);
    if (s) out.push({ kind: 'spell', id, name: s.name, removed: !!e.hidden });
  }
  return out;
}

/** Undo one edit (back to the builder's value), or restore one removed feature or spell. */
export function resetChange(ch: Character, change: Change, lib: Library): Character {
  const ov: Overrides = { ...ch.overrides };
  if (change.kind === 'stat') {
    const stats: StatEdits = { ...ov.stats };
    if ((change.key === 'abilities' || change.key === 'skills') && change.sub) {
      const inner = { ...(stats[change.key] as Record<string, unknown>) };
      delete inner[change.sub];
      (stats as Record<string, unknown>)[change.key] = isEmpty(inner) ? undefined : inner;
      if (isEmpty(inner)) delete stats[change.key];
    } else delete stats[change.key];
    ov.stats = stats;
  } else if (change.kind === 'feature') {
    const features = { ...ov.features };
    delete features[change.id];
    ov.features = features;
  } else {
    const spells = { ...ov.spells };
    delete spells[change.id];
    ov.spells = spells;
  }
  return withOverrides(ch, ov, lib);
}

/**
 * Repair: drop every edit and rebuild, so the sheet is exactly what the builder makes: removed
 * features come back, typed-over numbers are worked out again. Play state (HP taken, spent uses and
 * slots, items, notes, conditions) stays.
 */
export function repairCharacter(ch: Character, lib: Library): Character {
  return withOverrides(ch, undefined, lib);
}

/** Whether this builder feature or spell has an edit (shown with ✎ on the sheet). */
export function editedFeature(ch: Character, id: string): boolean {
  const e = ch.overrides?.features?.[id];
  return !!e && !e.hidden;
}

export function editedSpell(ch: Character, id: string): boolean {
  const e = ch.overrides?.spells?.[id];
  return !!e && !e.hidden;
}

/** Reset one builder feature or spell to the builder's version. */
export function resetFeature(ch: Character, id: string, lib: Library): Character {
  return resetChange(ch, { kind: 'feature', id, name: '', removed: false }, lib);
}

export function resetSpell(ch: Character, id: string, lib: Library): Character {
  return resetChange(ch, { kind: 'spell', id, name: '', removed: false }, lib);
}
