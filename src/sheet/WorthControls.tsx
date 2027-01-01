/**
 * Goods measured by value (diamond dust, incense, rare ink) in an inventory row: hold them as an amount
 * worth so many GP, and split a part off. The rules are in src/rules/measured.ts.
 */
import { useState } from 'react';
import { View } from 'react-native';

import type { ItemDef } from '@/content/types';
import { measurable, setWorth, splitWorth, totalWorth } from '@/rules/measured';
import type { Item } from '@/rules/types';
import { Button, DecimalField, Row, T } from '@/ui/kit';
import { Space } from '@/ui/theme';
import type { SheetContext } from './context';

/** "2,300". */
export function gpText(n: number, language: string): string {
  return n.toLocaleString(language === 'tr' ? 'tr-TR' : 'en-US', { maximumFractionDigits: 2 });
}

export function WorthControls({ ctx, item, def }: { ctx: SheetContext; item: Item; def: ItemDef | undefined }) {
  const { ch, t, save, report, language } = ctx;
  const [amount, setAmount] = useState<number | undefined>();
  const [part, setPart] = useState<number | undefined>();
  if (!measurable(item, def)) return null;
  const total = totalWorth(item, def);
  return (
    <View style={{ gap: Space.xs }}>
      <T style={{ fontWeight: '700' }}>{t('worth.total', { gp: gpText(total, language) })}</T>
      <T kind="muted">{t('worth.hint')}</T>
      <Row style={{ flexWrap: 'nowrap', alignItems: 'flex-end' }}>
        <View style={{ flex: 1 }}>
          <DecimalField label={t('worth.setLabel')} value={amount} onChange={setAmount} placeholder={String(total)} />
        </View>
        <Button
          kind="secondary"
          label={t('worth.set')}
          disabled={!amount}
          onPress={() => {
            const next = setWorth(ch, item.id, amount!, def);
            if (!next) return;
            save(next);
            setAmount(undefined);
          }}
        />
      </Row>
      <Row style={{ flexWrap: 'nowrap', alignItems: 'flex-end' }}>
        <View style={{ flex: 1 }}>
          <DecimalField label={t('worth.splitLabel')} value={part} onChange={setPart} />
        </View>
        <Button
          kind="secondary"
          label={t('worth.split')}
          disabled={!part || part >= total}
          onPress={() => {
            const r = splitWorth(ch, item.id, part!, def);
            if (!r) return;
            save(r.character);
            report([t('worth.splitDone', { gp: gpText(part!, language), rest: gpText(total - part!, language), name: item.name.replace(/\s*\([\d,.]+\s*GP\)\s*$/i, '') })]);
            setPart(undefined);
          }}
        />
      </Row>
    </View>
  );
}
