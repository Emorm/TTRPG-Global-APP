/**
 * Several versions of one spell or feat: the 2024 one, a 2014 one ("Bless (2014)"), a playtest one.
 * These help warn when a character picks a second version of something it has, or an old version
 * when a 2024 one exists. The 2024 rules are preferred.
 */

/** The name without its version tag: "Bless (2014)" and "Bless (UA 2014)" are both "bless". */
export function versionBase(name: string): string {
  return name
    .replace(/\s*\((?:UA\s*)?(?:2014|UA)\)\s*$/i, '')
    .trim()
    .toLowerCase();
}

/** 2014 books and playtest material: older or unofficial versions. */
export function isOlderSource(source: string): boolean {
  return /2014$/.test(source) || source === 'ua';
}

/** '2014' for 2014-era books, 'UA' for playtest material, nothing for 2024 rules and homebrew. */
export function versionTag(source: string): '2014' | 'UA' | undefined {
  if (source === 'ua') return 'UA';
  return /2014$/.test(source) ? '2014' : undefined;
}

/** "Oath of Conquest" from a 2014 book → "Oath of Conquest (2014)"; names already tagged stay as they are. */
export function withVersionTag(name: string, source: string | undefined): string {
  const tag = source ? versionTag(source) : undefined;
  return tag && !/\((?:[^)]*\b)?(?:2014|UA)\b[^)]*\)\s*$/i.test(name) ? `${name} (${tag})` : name;
}

interface Versioned {
  id: string;
  name: string;
  source: string;
}

const indexes = new WeakMap<object, Map<string, Versioned[]>>();

function indexOf<T extends Versioned>(all: Record<string, T>): Map<string, T[]> {
  let idx = indexes.get(all) as Map<string, T[]> | undefined;
  if (!idx) {
    idx = new Map();
    for (const x of Object.values(all)) {
      const key = versionBase(x.name);
      idx.set(key, [...(idx.get(key) ?? []), x]);
    }
    indexes.set(all, idx);
  }
  return idx;
}

/** The current (2024 or later) version of an older entry, if there is one. */
export function newerVersion<T extends Versioned>(def: T, all: Record<string, T>): T | undefined {
  if (!isOlderSource(def.source)) return undefined;
  return indexOf(all).get(versionBase(def.name))?.find((x) => x.id !== def.id && !isOlderSource(x.source));
}

/** Something the character already has that is another version of `def` (not `def` itself). */
export function otherVersionOf<O extends { id?: string; name: string }>(def: Versioned, owned: readonly O[]): O | undefined {
  const key = versionBase(def.name);
  return owned.find((o) => (o.id === undefined ? o.name !== def.name : o.id !== def.id) && versionBase(o.name) === key);
}
