import type { Activation, Feature, Origin } from './types';

/** How the Features tab can narrow its list: by how a feature is used, or only those with uses to spend. */
export const FEATURE_USES = ['action', 'bonus', 'reaction', 'always', 'limited'] as const;
export type FeatureUse = (typeof FEATURE_USES)[number];

/** How the Features tab can order its list. 'gained' keeps the sheet's own order. */
export const FEATURE_SORTS = ['gained', 'name', 'level'] as const;
export type FeatureSort = (typeof FEATURE_SORTS)[number];

export interface FeatureFilter {
  origin?: Origin;
  use?: FeatureUse;
  /** Matches the name, source or description, case ignored. */
  text?: string;
  sort?: FeatureSort;
}

const fold = (s: string, locale?: string) => s.toLocaleLowerCase(locale).normalize('NFD').replace(/[\u0300-\u036f]/g, '');

export function featureMatches(f: Feature, filter: FeatureFilter, locale?: string): boolean {
  if (filter.origin && f.origin !== filter.origin) return false;
  if (filter.use === 'limited') {
    if (!f.uses?.max) return false;
  } else if (filter.use && f.activation !== (filter.use as Activation)) return false;
  const q = filter.text?.trim();
  if (q) {
    const needle = fold(q, locale);
    if (![f.name, f.source, f.description].some((s) => s && fold(s, locale).includes(needle))) return false;
  }
  return true;
}

/** The features that pass the filter, in the chosen order (stable: ties keep the sheet's order). */
export function filterFeatures(features: Feature[], filter: FeatureFilter, locale?: string): Feature[] {
  const shown = features.filter((f) => featureMatches(f, filter, locale));
  const byName = (a: Feature, b: Feature) => a.name.localeCompare(b.name, locale);
  if (filter.sort === 'name') return [...shown].sort(byName);
  if (filter.sort === 'level') return [...shown].sort((a, b) => (a.level ?? 99) - (b.level ?? 99) || byName(a, b));
  return shown;
}
