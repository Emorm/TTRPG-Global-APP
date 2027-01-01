/**
 * The Ocean Abyss custom items on the sheet: their counters (pearls, beads), the items made for this
 * character, their healing actions and once-per-Long-Rest powers. Dawn is on the Rests card (Status.tsx).
 * The rules are in src/rules/customItems.ts.
 */
import { View } from 'react-native';

import type { Library } from '@/rules/builder';
import {
  canEditCounter,
  characterCounters,
  counterEvents,
  CUSTOM_ITEMS,
  giveCustomItem,
  hauntingRolls,
  itemActions,
  itemPowers,
  madeFor,
  saveDc,
  setCounter,
  stepCounter,
  spendItemAction,
  spendItemPower,
  type CounterState,
  type DawnLine,
} from '@/rules/customItems';
import { usePrefs } from '@/data/prefs';
import { Button, Card, CommitNumberField, Row, T } from '@/ui/kit';
import { Space } from '@/ui/theme';
import type { SheetContext } from './context';

const ABILITY_KEY = { STR: 'str', DEX: 'dex', CON: 'con', INT: 'int', WIS: 'wis', CHA: 'cha' } as const;

/** One counter: its number, minus and plus, a box to type it, or a lock when only the GM may change it. */
export function CounterControl({ ctx, state }: { ctx: SheetContext; state: CounterState }) {
  const { ch, t, save, report } = ctx;
  const { gm } = usePrefs();
  const { item, def, counter, value } = state;
  const may = canEditCounter(counter, gm);
  const change = (next: ReturnType<typeof setCounter>) => {
    if (!next) return;
    const after = next.inventory.find((i) => i.id === item.id)?.counters?.[counter.id];
    const events = after === undefined ? 0 : counterEvents(counter, value, after);
    if (events) report([t('oaItems.event', { label: counter.label, every: counter.eventEvery ?? 0, item: def.name })]);
    save(next);
  };
  // Save DCs that count this counter ("10 + pearls"): shown next to it.
  const dcs = [...def.properties, ...(def.curse ?? [])].filter((p) => p.save && p.save.dc.includes(counter.id));
  const label = counter.max !== undefined ? t('oaItems.valueOfMax', { value: value ?? '–', max: counter.max }) : String(value ?? '–');
  return (
    <View style={{ gap: Space.xs }}>
      <Row style={{ justifyContent: 'space-between' }}>
        <T style={{ flex: 1 }}>{`${counter.label} · ${def.name}`}</T>
        {may && counter.adjustable ? (
          <Button kind="secondary" label="−" accessibilityLabel={t('oaItems.minus', { label: counter.label })} disabled={value === undefined || (counter.min !== undefined && value <= counter.min)} onPress={() => change(stepCounter(ch, item.id, counter.id, -1, gm))} />
        ) : null}
        <T kind="big" style={{ minWidth: 48, textAlign: 'center' }}>
          {label}
        </T>
        {may && counter.adjustable ? (
          <Button kind="secondary" label="+" accessibilityLabel={t('oaItems.plus', { label: counter.label })} disabled={counter.max !== undefined && value !== undefined && value >= counter.max} onPress={() => change(stepCounter(ch, item.id, counter.id, 1, gm))} />
        ) : null}
      </Row>
      {may && (counter.editable || value === undefined) ? (
        <CommitNumberField
          label={value === undefined ? t('oaItems.askStart', { label: counter.label }) : t('oaItems.type', { label: counter.label })}
          value={value}
          onCommit={(n) => change(setCounter(ch, item.id, counter.id, n, gm))}
        />
      ) : null}
      {!may ? <T kind="muted">{value === undefined ? t('oaItems.gmOnlyUnset') : t('oaItems.gmOnly')}</T> : null}
      {dcs.map((p) => (
        <T key={p.name} kind="muted">
          {t('oaItems.dc', { name: p.name, dc: saveDc(p.save!, item.counters), ability: t(`abilities.${ABILITY_KEY[p.save!.ability]}`) })}
          {def.id === 'crown-of-the-drowned-choir' && hauntingRolls(value ?? 0) > 1 ? ` ${t('oaItems.rollTwice')}` : ''}
        </T>
      ))}
      {counter.restore ? <T kind="muted">{t('oaItems.restores', { dice: counter.restore.dice, at: restoreAt(t, counter.restore.at) })}</T> : null}
    </View>
  );
}

/** When a counter comes back, in the reader's language ("dawn", "a Long Rest"). */
function restoreAt(t: SheetContext['t'], at: string): string {
  if (/dawn/i.test(at)) return t('oaItems.dawn');
  if (/long/i.test(at)) return t('sheet.longRest');
  if (/short/i.test(at)) return t('sheet.shortRest');
  return at;
}

/** The counters of one inventory item (shown when the item is opened). */
export function ItemCounters({ ctx, itemId }: { ctx: SheetContext; itemId: string }) {
  const states = characterCounters(ctx.ch).filter((s) => s.item.id === itemId);
  if (!states.length) return null;
  return (
    <View style={{ gap: Space.sm }}>
      {states.map((s) => (
        <CounterControl key={s.counter.id} ctx={ctx} state={s} />
      ))}
    </View>
  );
}

export function dawnLines(t: SheetContext['t'], lines: DawnLine[]): string[] {
  const out: string[] = [t('oaItems.dawnTitle')];
  for (const l of lines) {
    if (l.kind === 'restore') out.push(t('oaItems.dawnRestore', { item: l.item, counter: l.counter, gained: l.gained, value: l.value }));
    else if (l.kind === 'save') {
      out.push(t(l.success ? 'oaItems.dawnSaveMade' : 'oaItems.dawnSaveFailed', { item: l.item, property: l.property, ability: t(`abilities.${ABILITY_KEY[l.ability]}`), roll: l.roll, total: l.total, dc: l.dc }));
      for (const row of l.table) out.push(t('oaItems.dawnTable', { roll: row.roll, text: row.text }));
    } else out.push(t('oaItems.dawnReminder', { item: l.item, property: l.property, text: l.text }));
  }
  if (out.length === 1) out.push(t('oaItems.dawnNothing'));
  return out;
}

/** The custom items card on the Inventory tab: made for you, counters, Dawn. */
export function CustomItemsCard({ ctx, lib }: { ctx: SheetContext; lib: Library }) {
  const { ch, t, save, report } = ctx;
  const counters = characterCounters(ch);
  const carried = new Set(ch.inventory.map((i) => i.itemId));
  const forYou = CUSTOM_ITEMS.filter((it) => !carried.has(it.id) && lib.items[it.id] && madeFor(it, ch));
  const actions = itemActions(ch);
  const powers = itemPowers(ch);
  if (!counters.length && !forYou.length && !actions.length && !powers.length) return null;
  return (
    <Card title={t('oaItems.title')}>
      {forYou.map((it) => (
        <Row key={it.id} style={{ justifyContent: 'space-between' }}>
          <T style={{ flex: 1 }}>{t('oaItems.madeFor', { item: it.name, owner: it.owner ?? '' })}</T>
          <Button kind="secondary" label={t('oaItems.give')} onPress={() => save(giveCustomItem(ch, lib, it.id))} />
        </Row>
      ))}
      {counters.map((s) => (
        <CounterControl key={`${s.item.id}:${s.counter.id}`} ctx={ctx} state={s} />
      ))}
      {actions.map((a) => (
        <Button
          key={`${a.itemId}:${a.property}`}
          kind="secondary"
          label={t('oaItems.useAction', { property: a.property, healing: a.healing, amount: a.cost.amount, label: a.cost.label })}
          disabled={a.cost.left < a.cost.amount}
          onPress={() => {
            const r = spendItemAction(ch, a.itemId, a.property);
            if (!r) return;
            save(r.character);
            report([t('oaItems.actionResult', { property: a.property, total: r.total, roll: r.roll, bonus: r.bonus, label: a.cost.label, left: r.left })]);
          }}
        />
      ))}
      {powers.map((p) => (
        <Button
          key={`${p.itemId}:${p.property}`}
          kind="secondary"
          label={t(p.used ? 'oaItems.powerUsed' : 'oaItems.usePower', { property: p.property, item: p.item })}
          disabled={p.used}
          onPress={() => {
            const next = spendItemPower(ch, p.itemId, p.property);
            if (!next) return;
            save(next);
            report([t('oaItems.powerDone', { property: p.property }), p.text]);
          }}
        />
      ))}
    </Card>
  );
}
