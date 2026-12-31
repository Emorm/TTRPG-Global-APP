/** All content the builder can use, merged from content packs (SRD, Ocean Abyss, the user's own). */
import type { BackgroundDef, BeastDef, ClassDef, ContentPack, FeatDef, ItemDef, LoreDef, OptionalFeatureDef, SourceId, SpeciesDef, SpellDef, SubclassDef } from '../../content/types';
import { componentItems } from '../components';

export interface Library {
  packs: ContentPack[];
  classes: Record<string, ClassDef>;
  subclasses: Record<string, SubclassDef>;
  species: Record<string, SpeciesDef>;
  backgrounds: Record<string, BackgroundDef>;
  feats: Record<string, FeatDef>;
  spells: Record<string, SpellDef>;
  optionalFeatures: Record<string, OptionalFeatureDef>;
  items: Record<string, ItemDef>;
  beasts: Record<string, BeastDef>;
  lore: Record<string, LoreDef>;
  /** Books switched off for the whole app (Settings): hidden everywhere, like a character's own switched-off books. */
  off?: string[];
}

/** Merge packs in order; a later pack replaces an earlier entry with the same id (so users can patch content). */
export function buildLibrary(packs: ContentPack[]): Library {
  const lib: Library = { packs, classes: {}, subclasses: {}, species: {}, backgrounds: {}, feats: {}, spells: {}, optionalFeatures: {}, items: {}, beasts: {}, lore: {} };
  for (const p of packs) {
    for (const x of p.classes) lib.classes[x.id] = x;
    for (const x of p.subclasses) lib.subclasses[x.id] = x;
    for (const x of p.species) lib.species[x.id] = x;
    for (const x of p.backgrounds) lib.backgrounds[x.id] = x;
    for (const x of p.feats) lib.feats[x.id] = x;
    for (const x of p.spells) lib.spells[x.id] = x;
    for (const x of p.optionalFeatures ?? []) lib.optionalFeatures[x.id] = x;
    for (const x of p.items ?? []) lib.items[x.id] = x;
    for (const x of p.beasts ?? []) lib.beasts[x.id] = x;
    for (const x of p.lore ?? []) lib.lore[x.id] = x;
  }
  // Every spell's material component as an item to buy and carry (Bat guano and sulfur, Diamond (300 GP)).
  for (const x of componentItems(Object.values(lib.spells), Object.values(lib.items))) lib.items[x.id] ??= x;
  return lib;
}

/** Keep only content from these sources (the builder's source filter). */
export function filterSources<T extends { source: SourceId }>(items: Record<string, T>, sources?: SourceId[]): T[] {
  const all = Object.values(items);
  return sources ? all.filter((x) => sources.includes(x.source)) : all;
}

export function subclassesOf(lib: Library, classId: string): SubclassDef[] {
  const cls = lib.classes[classId];
  return Object.values(lib.subclasses).filter((s) => (cls ? subclassFits(cls, s) : s.classId === classId));
}

/** A subclass works with its own class and with other versions of it (Fighter (2014) uses Fighter subclasses). */
export function subclassFits(cls: Pick<ClassDef, 'id' | 'subclassesFrom'>, sub: Pick<SubclassDef, 'classId'>): boolean {
  return sub.classId === cls.id || (!!cls.subclassesFrom && sub.classId === cls.subclassesFrom);
}

/** The class a version belongs to: 'fighter' for both Fighter and Fighter (2014). */
export function baseClassId(lib: Library, classId: string): string {
  return lib.classes[classId]?.subclassesFrom ?? classId;
}

/** Optional features for a class (and its subclass, if given), in level order. */
export function optionalFeaturesOf(lib: Library, classId: string, subclassId?: string): OptionalFeatureDef[] {
  return Object.values(lib.optionalFeatures)
    .filter((f) => f.classId === classId && (!f.subclassId || f.subclassId === subclassId))
    .sort((a, b) => a.level - b.level || a.name.localeCompare(b.name));
}

/** Spells on a class list (or any list when `list` is undefined), between two levels. */
export function spellsOnList(lib: Library, list: string | undefined, minLevel: number, maxLevel: number): SpellDef[] {
  return Object.values(lib.spells)
    .filter((s) => s.level >= minLevel && s.level <= maxLevel && (!list || s.classes.includes(list)))
    .sort((a, b) => a.level - b.level || a.name.localeCompare(b.name));
}
