import { useState } from 'react';
import { View } from 'react-native';

import type { TableRow } from '@/content/extra/itemTables';
import type { ItemDef } from '@/content/types';
import { upsertItem } from '@/rules/inventory';
import { applyWonderCard } from '@/rules/deckOfWonder';
import { useLibrary } from '@/builder/useLibrary';
import {
  addDraws,
  beansLeft,
  cardsLeft,
  countBeans,
  declareDraws,
  drawCard,
  drawIllusion,
  drawsLeft,
  manyThingsSize,
  plantBean,
  pullTrick,
  resetDeck,
  rollItemTable,
  rollPatches,
  tableKind,
  tipOutBeans,
  TRICK_COLOURS,
  trickColour,
  type Rolled,
} from '@/rules/itemTables';
import type { Character, Item } from '@/rules/types';
import { confirmThen } from '@/ui/alert';
import { Button, Chip, Row, Stepper, T } from '@/ui/kit';
import { Space, useColors } from '@/ui/theme';

import type { SheetContext } from './context';

/**
 * Buttons for magic items that roll on a table (Bag of Beans, Bag of Tricks, the decks, Wand of
 * Wonder, Robe of Useful Items, Hat of Many Spells, Iron Flask). `spent` saves and reports, running
 * the last-charge roll of a wand.
 */
export function ItemTableCard({ ctx, item, def, spent }: { ctx: SheetContext; item: Item; def: ItemDef | undefined; spent: (next: Character, lines: string[]) => void }) {
  const { t, ch, language } = ctx;
  const c = useColors();
  const [declare, setDeclare] = useState(1);
  const [offer, setOffer] = useState<number | undefined>(undefined);
  const lib = useLibrary();
  const kind = tableKind(item.itemId);
  if (!kind) return null;
  const tr = language === 'tr';
  const rowText = (r: Rolled | TableRow, roll?: number) => {
    const row = 'row' in r ? r.row : r;
    const n = 'row' in r ? r.roll : roll;
    return `${n !== undefined ? `[${n}] ` : ''}${tr ? row.nameTr : row.name}: ${tr ? row.tr : row.en}`;
  };
  const put = (next: Item, lines: string[]) => spent(upsertItem(ch, next), lines);

  const box = (children: React.ReactNode) => <View style={{ gap: Space.xs, borderLeftWidth: 3, borderLeftColor: c.hlRoll, paddingLeft: Space.sm }}>{children}</View>;

  if (kind === 'beans') {
    const left = beansLeft(item);
    return box(
      <>
        <T kind="label">{t('tables.title')}</T>
        {left === undefined ? (
          <Button label={`🎲 ${t('tables.beans.count')}`} onPress={() => {
            const next = countBeans(item);
            put(next, [t('tables.beans.counted', { count: beansLeft(next) ?? 0 })]);
          }} />
        ) : (
          <>
            <T>{t('tables.beans.left', { count: left })}</T>
            <Row>
              <Button label={`🌱 ${t('tables.beans.plant')}`} disabled={!left} onPress={() => {
                const res = plantBean(item);
                if (res) put(res.item, [t('tables.beans.planted'), rowText(res.result)]);
              }} />
              <Button kind="danger" label={t('tables.beans.tip')} disabled={!left} onPress={() =>
                confirmThen(t('tables.beans.tip'), t('tables.beans.tipConfirm'), t('tables.beans.tip'), t('common.cancel'), () => {
                  const res = tipOutBeans(item);
                  if (res) put(res.item, [t('tables.beans.tipped', { count: res.beans, damage: res.damage })]);
                })
              } />
            </Row>
          </>
        )}
      </>,
    );
  }

  if (kind === 'tricks') {
    const colour = trickColour(item);
    return box(
      <>
        <T kind="label">{t('tables.title')}</T>
        <Row>
          {TRICK_COLOURS.map((k) => (
            <Chip key={k} label={t(`tables.tricks.${k}`)} selected={colour === k} onPress={() => ctx.save(upsertItem(ch, { ...item, choice: k }))} />
          ))}
        </Row>
        <Button label={`🎲 ${t('tables.tricks.pull')}`} disabled={!!def?.charges && (item.chargesUsed ?? 0) >= def.charges.max} onPress={() => {
          const res = pullTrick(item, def);
          if (res) put(res.item, [t('tables.tricks.pulled'), rowText(res.result)]);
        }} />
      </>,
    );
  }

  if (kind === 'manyThings') {
    const toDraw = drawsLeft(item);
    const left = cardsLeft(item);
    return box(
      <>
        <T kind="label">{t('tables.title')}</T>
        <Row>
          {([13, 22] as const).map((n) => (
            <Chip key={n} label={t('tables.deck.size', { count: n })} selected={manyThingsSize(item) === n} onPress={() => ctx.save(upsertItem(ch, { ...item, choice: String(n) }))} />
          ))}
        </Row>
        <T kind="muted">{t('tables.deck.cardsLeft', { count: left.length })}</T>
        {toDraw > 0 ? (
          <>
            <T>{t('tables.deck.toDraw', { count: toDraw })}</T>
            <Button label={`🃏 ${t('tables.deck.draw')}`} disabled={!left.length} onPress={() => {
              const res = drawCard(item);
              if (!res) return;
              setOffer(res.optionalDraws);
              const lines = [rowText(res.result)];
              if (res.result.row.leaves) lines.push(t('tables.deck.leaves'));
              if (res.result.row.stops) lines.push(t('tables.deck.stops'));
              if (item.itemId !== 'deck-of-wonder') return put(res.item, lines);
              // Deck of Wonder: the card's effect, damage or spell goes on the sheet.
              const applied = applyWonderCard(upsertItem(ch, res.item), lib.spells, res.result.row.name);
              for (const e of applied.events) {
                if (e.type === 'effect') lines.push(t('tables.wonder.effect', { name: e.name }));
                else if (e.type === 'damage') lines.push(t('tables.wonder.damage', { amount: e.amount }));
                else if (e.type === 'spell') lines.push(e.times ? t('tables.wonder.spellTimes', { name: e.name, count: e.times }) : t('tables.wonder.spell', { name: e.name }));
                else lines.push(t('tables.wonder.known', { name: e.name }));
              }
              spent(applied.character, lines);
            }} />
          </>
        ) : (
          <>
            <T kind="muted">{t('tables.deck.declareHint')}</T>
            <Stepper label={t('tables.deck.declare')} value={declare} min={1} max={Math.max(1, left.length)} onChange={setDeclare} />
            <Button label={t('tables.deck.declare')} disabled={!left.length} onPress={() => put(declareDraws(item, declare), [t('tables.deck.declared', { count: declare })])} />
          </>
        )}
        {offer ? (
          <Button kind="secondary" label={t('tables.deck.takeExtra', { count: offer })} onPress={() => {
            setOffer(undefined);
            put(addDraws(item, offer), [t('tables.deck.declared', { count: drawsLeft(item) + offer })]);
          }} />
        ) : null}
        <ResetDeck ctx={ctx} item={item} />
      </>,
    );
  }

  if (kind === 'illusions') {
    const left = cardsLeft(item);
    return box(
      <>
        <T kind="label">{t('tables.title')}</T>
        <T kind="muted">{t('tables.deck.cardsLeft', { count: left.length })}</T>
        <Button label={`🃏 ${t('tables.deck.draw')}`} disabled={!left.length} onPress={() => {
          const res = drawIllusion(item);
          if (res) put(res.item, [rowText(res.result)]);
        }} />
        <ResetDeck ctx={ctx} item={item} />
      </>,
    );
  }

  if (kind === 'patches') {
    return box(
      <>
        <T kind="label">{t('tables.title')}</T>
        <T kind="muted">{t('tables.robe.hint')}</T>
        <Button label={`🎲 ${t('tables.robe.roll')}`} onPress={() => {
          const rolled = rollPatches();
          const lines = rolled.map((r) => rowText(r));
          // Keep the list on the robe, so the patches are still there after the report is closed.
          const notes = [item.notes, `${t('tables.robe.patches')}:`, ...lines.map((l) => `• ${l}`)].filter(Boolean).join('\n');
          put({ ...item, notes }, [t('tables.robe.rolled', { count: rolled.length }), ...lines]);
        }} />
      </>,
    );
  }

  // One d100 roll: the Wand of Wonder spends a charge; the Hat's mishap and a found Iron Flask just roll.
  const wand = item.itemId === 'wand-of-wonder';
  const charges = def?.charges ? def.charges.max - (item.chargesUsed ?? 0) : undefined;
  return box(
    <>
      <T kind="label">{t('tables.title')}</T>
      <Button
        label={`🎲 ${t(wand ? 'tables.wand' : item.itemId === 'iron-flask' ? 'tables.flask' : 'tables.hat')}`}
        disabled={wand && charges !== undefined && charges <= 0}
        onPress={() => {
          const r = rollItemTable(item.itemId!);
          if (!r) return;
          const next = wand ? upsertItem(ch, { ...item, chargesUsed: (item.chargesUsed ?? 0) + 1 }) : ch;
          spent(next, [rowText(r)]);
        }}
      />
    </>,
  );
}

function ResetDeck({ ctx, item }: { ctx: SheetContext; item: Item }) {
  const { t, ch } = ctx;
  return <Button kind="secondary" label={t('tables.deck.reset')} onPress={() => confirmThen(t('tables.deck.reset'), t('tables.deck.resetConfirm'), t('tables.deck.reset'), t('common.cancel'), () => ctx.save(upsertItem(ch, resetDeck(item))))} />;
}
