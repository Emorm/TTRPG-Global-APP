import { useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';

import {
  attunedCount,
  canAttune,
  carriedWeight,
  carryingCapacity,
  COINS,
  ITEM_KINDS,
  MAX_ATTUNED,
  newId,
  removeItem,
  toggleAttunement,
  upsertItem,
  wealthInGp,
  type Coin,
  type Item,
  type ItemKind,
} from '@/rules';
import { Button, Card, Chip, Field, NumberField, Row, SwitchRow, T } from '@/ui/kit';
import { Radius, Space, useColors } from '@/ui/theme';

import type { SheetContext } from './context';

export function InventoryTab({ ctx }: { ctx: SheetContext }) {
  const { ch, rules, t } = ctx;
  const c = useColors();
  const [adding, setAdding] = useState(false);
  const weight = carriedWeight(ch, rules.supplies);
  const capacity = carryingCapacity(ch);

  return (
    <>
      <Card>
        <Row style={{ justifyContent: 'space-between' }}>
          <T style={{ color: weight > capacity ? c.danger : c.text, fontWeight: '700' }}>{t('inventory.carried', { weight, capacity })}</T>
          <T kind="muted">{t('inventory.attunedCount', { count: attunedCount(ch) })}</T>
        </Row>
      </Card>

      <Coins ctx={ctx} />

      {adding ? (
        <ItemForm
          ctx={ctx}
          onDone={(item) => {
            if (item) ctx.save(upsertItem(ch, item));
            setAdding(false);
          }}
        />
      ) : (
        <Button label={`+ ${t('inventory.add')}`} onPress={() => setAdding(true)} />
      )}

      <Card>
        {ch.inventory.length === 0 ? <T kind="muted">{t('inventory.empty')}</T> : null}
        {ch.inventory.map((item) => (
          <ItemRow key={item.id} ctx={ctx} item={item} />
        ))}
      </Card>
    </>
  );
}

function Coins({ ctx }: { ctx: SheetContext }) {
  const { ch, t, save } = ctx;
  const c = useColors();
  const setCoin = (coin: Coin, value: number) => save({ ...ch, currency: { ...ch.currency, [coin]: Math.max(0, value) } });

  return (
    <Card title={t('inventory.currency')}>
      <Row style={{ justifyContent: 'space-between', flexWrap: 'nowrap', gap: Space.xs }}>
        {COINS.map((coin) => (
          <View key={coin} style={{ flex: 1, alignItems: 'center', gap: 2 }}>
            <T kind="label">{t(`coins.${coin}`)}</T>
            <TextInput
              accessibilityLabel={t(`coins.${coin}`)}
              keyboardType="number-pad"
              selectTextOnFocus
              defaultValue={String(ch.currency[coin])}
              key={`${coin}-${ch.currency[coin]}`}
              onEndEditing={(e) => setCoin(coin, Number(e.nativeEvent.text.replace(/[^0-9]/g, '')) || 0)}
              style={{
                width: '100%',
                minHeight: 44,
                textAlign: 'center',
                fontSize: 16,
                fontWeight: '700',
                color: c.text,
                backgroundColor: c.surfaceAlt,
                borderRadius: Radius.sm,
              }}
            />
          </View>
        ))}
      </Row>
      <T kind="muted">{t('inventory.wealth', { gp: wealthInGp(ch) })}</T>
    </Card>
  );
}

function ItemRow({ ctx, item }: { ctx: SheetContext; item: Item }) {
  const { ch, t, save, report } = ctx;
  const c = useColors();
  const [open, setOpen] = useState(false);
  const badges = [item.equipped ? t('inventory.equipped') : '', item.attuned ? t('inventory.attuned') : ''].filter(Boolean).join(' · ');

  return (
    <View style={{ borderRadius: Radius.md, backgroundColor: open ? c.surfaceAlt : 'transparent' }}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen(!open)}
        style={{ flexDirection: 'row', alignItems: 'center', gap: Space.sm, minHeight: 44, paddingHorizontal: Space.sm }}>
        <View style={{ flex: 1 }}>
          <T style={{ fontWeight: '600' }}>
            {item.name}
            {item.quantity !== 1 ? ` ×${item.quantity}` : ''}
          </T>
          {badges ? <T kind="muted">{badges}</T> : null}
        </View>
        <T kind="muted">{item.weight * item.quantity} lb</T>
      </Pressable>
      {open ? (
        <View style={{ padding: Space.sm, gap: Space.sm }}>
          {item.notes ? <T kind="muted">{item.notes}</T> : null}
          <Row>
            <Button kind="secondary" label="−" style={{ minWidth: 44 }} disabled={item.quantity <= 1} onPress={() => save(upsertItem(ch, { ...item, quantity: item.quantity - 1 }))} />
            <T kind="big" style={{ minWidth: 40, textAlign: 'center' }}>
              {item.quantity}
            </T>
            <Button kind="secondary" label="+" style={{ minWidth: 44 }} onPress={() => save(upsertItem(ch, { ...item, quantity: item.quantity + 1 }))} />
          </Row>
          <SwitchRow label={t('inventory.equipped')} value={item.equipped} onChange={(equipped) => save(upsertItem(ch, { ...item, equipped }))} />
          {item.requiresAttunement ? (
            <SwitchRow
              label={`${t('inventory.attuned')} (${attunedCount(ch)}/${MAX_ATTUNED})`}
              value={item.attuned}
              onChange={() => {
                if (!item.attuned && !canAttune(ch, item)) {
                  report([t('inventory.cannotAttune')]);
                  return;
                }
                const next = toggleAttunement(ch, item.id);
                if (next) save(next);
              }}
            />
          ) : null}
          <Button kind="secondary" label={t('common.delete')} onPress={() => save(removeItem(ch, item.id))} />
        </View>
      ) : null}
    </View>
  );
}

const KIND_LABEL = { gear: 'inventory.kindGear', consumable: 'inventory.kindConsumable', treasure: 'inventory.kindTreasure' } as const satisfies Record<ItemKind, string>;

function ItemForm({ ctx, onDone }: { ctx: SheetContext; onDone: (item?: Item) => void }) {
  const { t } = ctx;
  const [name, setName] = useState('');
  const [quantity, setQuantity] = useState<number | undefined>(1);
  const [weight, setWeight] = useState('');
  const [requiresAttunement, setRequiresAttunement] = useState(false);
  const [notes, setNotes] = useState('');
  const [kind, setKind] = useState<ItemKind>('gear');

  return (
    <Card title={t('inventory.add')}>
      <Field label={t('inventory.name')} value={name} onChangeText={setName} autoFocus />
      <Row style={{ flexWrap: 'nowrap' }}>
        <View style={{ flex: 1 }}>
          <NumberField label={t('inventory.quantity')} value={quantity} onChange={setQuantity} />
        </View>
        <View style={{ flex: 1 }}>
          <Field label={t('inventory.weight')} keyboardType="decimal-pad" value={weight} onChangeText={setWeight} placeholder="0" />
        </View>
      </Row>
      <SwitchRow label={t('inventory.requiresAttunement')} value={requiresAttunement} onChange={setRequiresAttunement} />
      <T kind="label">{t('inventory.kind')}</T>
      <Row>
        {ITEM_KINDS.map((k) => (
          <Chip key={k} label={t(KIND_LABEL[k])} selected={kind === k} onPress={() => setKind(k)} />
        ))}
      </Row>
      <Field label={t('spells.notes')} value={notes} onChangeText={setNotes} multiline style={{ minHeight: 80, textAlignVertical: 'top', paddingTop: Space.sm }} />
      <Row>
        <Button
          label={t('common.add')}
          disabled={!name.trim()}
          onPress={() =>
            onDone({
              id: newId(),
              name: name.trim(),
              quantity: Math.max(1, quantity ?? 1),
              weight: Math.max(0, parseFloat(weight.replace(',', '.')) || 0),
              equipped: false,
              requiresAttunement,
              attuned: false,
              notes: notes.trim(),
              kind,
            })
          }
        />
        <Button kind="secondary" label={t('common.cancel')} onPress={() => onDone()} />
      </Row>
    </Card>
  );
}
