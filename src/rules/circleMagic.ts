import type { SpellDef } from '../content/types';
import { castOptions, spendSlot, type CastOption } from './spellcasting';
import type { Character } from './types';

/**
 * Circle Magic (Heroes of Faerûn): some spells can be cast with helpers. The caster casts as usual;
 * each helper spends a spell slot of at least the spell's helper level, and the spell gets the
 * stronger Circle effect written in its text.
 */

/** Whether `helpers` is enough (and not too many) for this spell's Circle version. */
export function circleReady(def: Pick<SpellDef, 'circle'>, helpers: number): boolean {
  const c = def.circle;
  return !!c && helpers >= c.minHelpers && (c.maxHelpers === undefined || helpers <= c.maxHelpers);
}

/** The slots you could spend to help someone else's Circle spell (one per level, lowest way first). */
export function circleHelpOptions(c: Character, minLevel = 1): CastOption[] {
  const seen = new Set<number>();
  return castOptions(c, minLevel).filter((o) => !seen.has(o.level) && !!seen.add(o.level));
}

/** Help another caster's Circle spell: spend this slot. */
export function helpCircle(c: Character, option: CastOption): Character | undefined {
  return spendSlot(c, option);
}
