/**
 * The worked-out lines of a spell at the slot it will be cast with (spellLines.ts): the save DC or
 * attack bonus, targets and duration at that slot, and the spell's own reminder with your numbers.
 */
import type { TKey } from '@/i18n';
import { spellLines, type LineParam, type SpellLine } from '@/rules/spellLines';
import type { Character, Spell } from '@/rules';
import { T } from '@/ui/kit';
import type { SheetContext } from './context';

type Tr = SheetContext['t'];

function param(t: Tr, p: LineParam): string | number {
  if (typeof p !== 'object') return p;
  const inner = Object.fromEntries(Object.entries(p.p ?? {}).map(([k, v]) => [k, v]));
  return t(p.tk as TKey, inner);
}

/** One line as text. */
export function spellLineText(t: Tr, line: SpellLine): string {
  const params = Object.fromEntries(Object.entries(line.params ?? {}).map(([k, v]) => [k, param(t, v)]));
  return t(`spellLines.${line.key}` as TKey, params);
}

/** Every line of the spell at this slot, as text (for the cast report). */
export function spellLineTexts(t: Tr, ch: Character, spell: Spell, level: number): string[] {
  return spellLines(ch, spell, level).map((l) => spellLineText(t, l));
}

export function SpellLinesView({ ctx, spell, level }: { ctx: SheetContext; spell: Spell; level: number }) {
  const lines = spellLineTexts(ctx.t, ctx.ch, spell, level);
  if (!lines.length) return null;
  return (
    <>
      {lines.map((l, i) => (
        <T key={i} kind="muted">
          {`▸ ${l}`}
        </T>
      ))}
    </>
  );
}
