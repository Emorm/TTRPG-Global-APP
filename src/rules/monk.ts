/**
 * Monk numbers the feature text can't hold on its own: how many Unarmed Strikes Flurry of Blows makes
 * at this level (two; three once Heightened Focus, Monk level 10, is on the sheet).
 */
import type { Character, Feature } from './types';

/** Unarmed Strikes one Flurry of Blows makes, or undefined when the feature isn't Flurry of Blows. */
export function flurryStrikes(c: Pick<Character, 'features'>, feature: Pick<Feature, 'name'>): number | undefined {
  if (!/^flurry of blows\b/i.test(feature.name)) return undefined;
  // Heightened Focus (2024 Monk 10): three strikes. The 2014 Flurry always makes two.
  return c.features.some((f) => /^heightened focus\b/i.test(f.name)) ? 3 : 2;
}
