/**
 * Before ending attunement to, taking off or getting rid of a cursed item: say what the curse stops and
 * what ends it, and let the player record that one of those happened (Remove Curse, Greater Restoration,
 * Wish...) or go ahead because the GM allows it. A panel, not an alert: Android alerts hold only three
 * buttons.
 */
import { useState, type ReactNode } from 'react';
import { breakCurse, curseBlocks, itemCurse, type Character, type CurseAction, type CurseEnd, type Item } from '@/rules';
import type { TKey } from '@/i18n/translate';
import { Button, Panel, T } from '@/ui/kit';
import type { SheetContext } from './context';

const END_KEY: Record<CurseEnd, TKey> = {
  'remove-curse': 'curses.by.removeCurse',
  'greater-restoration': 'curses.by.greaterRestoration',
  wish: 'curses.by.wish',
  banishment: 'curses.by.banishment',
};

/** What the curse stops and what ends it, one line each. */
export function curseLines(t: SheetContext['t'], item: Item, action: CurseAction | 'lift'): string[] {
  const curse = itemCurse(item);
  if (!curse) return [];
  const lines: string[] = [];
  if (action !== 'lift') {
    const block = curseBlocks(item, action);
    if (!block) return [];
    if (block.harmOnly) return [t('curses.donDoff', { name: item.name })];
    lines.push(...block.binds.map((b) => t(`curses.binds.${b}`)));
  }
  if (curse.deadly) lines.push(t('curses.deadly'));
  const ends = curse.endedBy.map((e) => t(END_KEY[e]));
  if (ends.length) lines.push(t('curses.endedBy', { list: ends.join(', ') }));
  if (curse.other) lines.push(t(`curses.other.${curse.other}`));
  if (!ends.length && !curse.other) lines.push(t('curses.endedByNone'));
  return lines;
}

interface Ask {
  ch: Character;
  item: Item;
  action: CurseAction | 'lift';
  go?: (next: Character) => void;
}

/**
 * `guard(ch, item, action, go)` runs `go` at once unless the item's curse stops the action; then it asks
 * first, and `go` gets the character to work on (the same one, or one where the curse's hold was just
 * broken). `lift(item)` only records that the curse's hold ended. Render `panel` once.
 */
export function useCurseGuard(ctx: SheetContext): {
  guard: (ch: Character, item: Item, action: CurseAction, go: (next: Character) => void) => void;
  lift: (item: Item) => void;
  panel: ReactNode;
} {
  const { t } = ctx;
  const [ask, setAsk] = useState<Ask | undefined>();
  const close = () => setAsk(undefined);

  const guard = (ch: Character, item: Item, action: CurseAction, go: (next: Character) => void) => {
    if (!curseBlocks(item, action)) return go(ch);
    setAsk({ ch, item, action, go });
  };
  const lift = (item: Item) => setAsk({ ch: ctx.ch, item, action: 'lift' });

  const ended = (by: CurseEnd) => {
    if (!ask) return;
    const { ch, item, action, go } = ask;
    close();
    const next = breakCurse(ch, item.id, by);
    ctx.report([t(by === 'banishment' ? 'curses.gone' : 'curses.broken', { name: item.name })]);
    // Breaking the hold ends the attunement: when that was the point, nothing is left to do.
    if (!go || action === 'unattune') return ctx.save(next);
    go(next);
  };

  let panel: ReactNode = null;
  if (ask) {
    const curse = itemCurse(ask.item);
    const harmOnly = ask.action !== 'lift' && !!curseBlocks(ask.item, ask.action)?.harmOnly;
    panel = (
      <Panel visible title={t('curses.title', { name: ask.item.name })} onClose={close}>
        {curseLines(t, ask.item, ask.action).map((line) => (
          <T key={line}>{line}</T>
        ))}
        {harmOnly ? (
          <Button
            label={t('curses.goAhead')}
            onPress={() => {
              close();
              ask.go?.(ask.ch);
            }}
          />
        ) : (
          <>
            {curse?.endedBy.map((by) => <Button key={by} label={t('curses.wasCast', { spell: t(END_KEY[by]) })} onPress={() => ended(by)} />)}
            {curse?.other || ask.action === 'lift' ? <Button kind="secondary" label={t('curses.endedOtherwise')} onPress={() => ended('remove-curse')} /> : null}
            {ask.go ? (
              <Button
                kind="secondary"
                label={t('curses.dmAllows')}
                onPress={() => {
                  close();
                  ask.go?.(ask.ch);
                }}
              />
            ) : null}
          </>
        )}
        <Button kind="secondary" label={t('common.cancel')} onPress={close} />
      </Panel>
    );
  }
  return { guard, lift, panel };
}
