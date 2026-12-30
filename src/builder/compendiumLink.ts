/** Links into the Compendium at one entry: where a feature, feat, spell, item or species comes from. */
import type { Href } from 'expo-router';

export type CompendiumKind = 'lore' | 'classes' | 'subclasses' | 'species' | 'backgrounds' | 'feats' | 'spells' | 'items' | 'beasts' | 'rules';

export function compendiumHref(kind: CompendiumKind, id?: string): Href {
  return `/compendium?kind=${kind}${id ? `&open=${encodeURIComponent(id)}` : ''}` as Href;
}

interface OriginLib {
  classes: Record<string, { id: string; name: string }>;
  subclasses: Record<string, { id: string; name: string }>;
  feats: Record<string, { id: string; name: string }>;
  species: Record<string, { id: string; name: string }>;
  backgrounds: Record<string, { id: string; name: string }>;
}

/**
 * The Compendium entry a sheet feature comes from: its class or subclass ("Warlock 5", "Fiend Patron 3"),
 * its feat ("Alert", "Ability Score Improvement"), the character's species or background.
 */
export function featureOrigin(
  f: { name: string; source: string; origin?: string },
  build: { speciesId?: string; backgroundId?: string } | undefined,
  lib: OriginLib,
): { kind: CompendiumKind; id: string } | undefined {
  const bare = f.source.replace(/\s+\d+$/, '').trim().toLowerCase();
  const byName = <X extends { id: string; name: string }>(all: Record<string, X>, name: string) => Object.values(all).find((x) => x.name.toLowerCase() === name);
  if (f.origin === 'species' && build?.speciesId && lib.species[build.speciesId]) return { kind: 'species', id: build.speciesId };
  if (f.origin === 'background' && build?.backgroundId && lib.backgrounds[build.backgroundId]) return { kind: 'backgrounds', id: build.backgroundId };
  if (f.origin === 'feat' || !f.origin) {
    const feat = byName(lib.feats, f.name.split(':')[0].trim().toLowerCase()) ?? byName(lib.feats, bare);
    if (feat) return { kind: 'feats', id: feat.id };
  }
  const sub = byName(lib.subclasses, bare);
  if (sub && f.origin !== 'class') return { kind: 'subclasses', id: sub.id };
  const cls = byName(lib.classes, bare);
  if (cls) return { kind: 'classes', id: cls.id };
  if (sub) return { kind: 'subclasses', id: sub.id };
  const species = byName(lib.species, bare);
  if (species) return { kind: 'species', id: species.id };
  return undefined;
}
