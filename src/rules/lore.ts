/** Lore entries that point at a longer writing elsewhere (a Google Doc, a wiki page). */
import type { LoreDef } from '../content/types';

/** The link to open for a lore entry: the Turkish translation when reading in Turkish and one exists, else the original. Only http(s) links count. */
export function loreLink(def: Pick<LoreDef, 'url' | 'tr'>, language: string): string | undefined {
  const url = (language === 'tr' && def.tr?.url) || def.url;
  return url && /^https?:\/\//i.test(url.trim()) ? url.trim() : undefined;
}

/** True when the entry opens in its translation rather than the original. */
export const loreLinkTranslated = (def: Pick<LoreDef, 'url' | 'tr'>, language: string) => language === 'tr' && !!def.tr?.url;
