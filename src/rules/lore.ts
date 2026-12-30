/** Lore entries that point at a longer writing elsewhere (a Google Doc, a wiki page). */
import type { LoreDef } from '../content/types';

/** The link to open for a lore entry: the Turkish translation when reading in Turkish and one exists, else the original. Only http(s) links count. */
export function loreLink(def: Pick<LoreDef, 'url' | 'tr'>, language: string): string | undefined {
  const url = (language === 'tr' && def.tr?.url) || def.url;
  return url && /^https?:\/\//i.test(url.trim()) ? url.trim() : undefined;
}

/** True when the entry opens in its translation rather than the original. */
export const loreLinkTranslated = (def: Pick<LoreDef, 'url' | 'tr'>, language: string) => language === 'tr' && !!def.tr?.url;

/**
 * The full writing to read in the app: the Turkish text when reading in Turkish and there is one,
 * else the original (`english` says so, for a note).
 */
export function loreFullText(def: Pick<LoreDef, 'fullText' | 'tr'>, language: string): { paragraphs: string[]; english: boolean } | undefined {
  const tr = language === 'tr' ? def.tr?.fullText : undefined;
  const text = tr ?? def.fullText;
  if (!text?.trim()) return undefined;
  return { paragraphs: text.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean), english: language === 'tr' && !tr };
}
