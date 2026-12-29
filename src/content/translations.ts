/**
 * Turkish rules text for built-in packs, kept apart from the English content: one map per pack from a
 * stable key (the path of list names and ids down to the entry, plus the field) to the Turkish text.
 * At startup the maps are merged into each entry's `tr` field, where the screens already look for it.
 */
import type { ContentPack } from './types';

/** Fields of an entry that carry rules text. */
export const TEXT_FIELDS = ['text', 'summary', 'upcast'] as const;
export type TextField = (typeof TEXT_FIELDS)[number];

type Entry = Record<string, unknown> & { tr?: Record<string, unknown> };

/**
 * Every rules text in a pack: [key, entry, field]. The key is built from list names and ids (or names
 * when an entry has no id), e.g. "classes/ranger/features/favored-enemy#text".
 */
export function textEntries(pack: ContentPack): [string, Entry, TextField][] {
  const out: [string, Entry, TextField][] = [];
  const seen = new Set<string>();
  const walk = (value: unknown, path: string) => {
    if (Array.isArray(value)) {
      for (const v of value) {
        if (!v || typeof v !== 'object' || Array.isArray(v)) continue;
        const e = v as Entry;
        const label = typeof e.id === 'string' ? e.id : typeof e.name === 'string' ? e.name : undefined;
        if (label === undefined) continue;
        const here = `${path}/${label}`;
        for (const f of TEXT_FIELDS) {
          const key = `${here}#${f}`;
          if (typeof e[f] === 'string' && (e[f] as string).trim() && !seen.has(key)) {
            seen.add(key);
            out.push([key, e, f]);
          }
        }
        for (const [k, child] of Object.entries(e)) if (k !== 'tr' && child && typeof child === 'object') walk(child, `${here}/${k}`);
      }
      return;
    }
    if (value && typeof value === 'object') for (const [k, child] of Object.entries(value)) if (k !== 'tr' && child && typeof child === 'object') walk(child, path ? `${path}/${k}` : k);
  };
  walk(pack, '');
  return out;
}

/**
 * Put the Turkish texts of `map` into the pack's entries, in place (built-in packs are set up once at
 * startup). Entries that already carry their own Turkish keep it.
 */
export function applyTranslations(pack: ContentPack, map: Record<string, string> | undefined): ContentPack {
  if (!map) return pack;
  for (const [key, entry, field] of textEntries(pack)) {
    const tr = map[key];
    if (!tr || entry.tr?.[field]) continue;
    entry.tr = { ...entry.tr, [field]: tr };
  }
  return pack;
}

/**
 * English rules text → Turkish, for text a character copied from the content when it was built
 * (feature descriptions, spell notes): looked up by the English itself, so text the player edited
 * stays as they wrote it.
 */
export function buildTextIndex(packs: ContentPack[]): Map<string, string> {
  const index = new Map<string, string>();
  for (const p of packs)
    for (const [, entry, field] of textEntries(p)) {
      const tr = entry.tr?.[field];
      if (typeof tr === 'string' && tr) index.set((entry[field] as string).trim(), tr);
    }
  return index;
}
