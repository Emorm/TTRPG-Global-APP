import { View } from 'react-native';

import type { TKey } from '@/i18n';
import { itemLineView, setLineCounter, applyItemLine, type ItemLineResult } from '@/rules/itemLines';
import type { Library } from '@/rules/builder';
import type { Character, Item } from '@/rules/types';
import { Button, Stepper, T } from '@/ui/kit';
import { Space, useColors } from '@/ui/theme';

import type { SheetContext } from './context';

/**
 * What an item does that is neither a bonus nor a spell (itemLines.ts): the save DC with your own
 * numbers, the damage or healing it rolls, doses left, a number it keeps, a switch, and one button
 * that spends and rolls. `spent` saves and reports (and runs a wand's last-charge roll).
 */
export function ItemLinesCard({ ctx, item, lib, spent }: { ctx: SheetContext; item: Item; lib: Library; spent: (next: Character, lines: string[]) => void }) {
  const { t, ch, rules, save } = ctx;
  const c = useColors();
  const v = itemLineView(ch, lib, item);
  if (!v) return null;
  const type = (d?: string) => (d ? t(`damageTypes.${d}` as TKey) : '');
  const lines: string[] = [];
  if (v.dc !== undefined && v.ability) lines.push(t('itemLines.save', { dc: v.dc, ability: t(`abilityNames.${v.ability}`) }));
  if (v.damage) lines.push(t(v.self ? 'itemLines.selfDamage' : v.half ? 'itemLines.damageHalf' : 'itemLines.damage', { dice: v.damage, type: type(v.damageType) }).trim());
  if (v.heal) lines.push(t('itemLines.heal', { dice: v.heal }));
  if (v.roll && !v.spec.chance) lines.push(t('itemLines.roll', { dice: v.roll }));
  if (v.doseDice) lines.push(v.doses === undefined ? t('itemLines.dosesUncounted', { dice: v.doseDice }) : t('itemLines.doses', { left: v.doses }));
  const rollsSomething = !!(v.damage || v.heal || v.roll || v.spec.temp);
  const label = v.switchOnly ? t(v.effectOn ? 'itemLines.switchOff' : 'itemLines.switchOn') : v.spec.spend || v.spec.effect ? t('itemLines.use') : rollsSomething ? t('itemLines.rollButton') : t('itemLines.use');

  const report = (res: ItemLineResult) => {
    const out: string[] = [];
    if (!v.switchOnly) out.push(t('itemLines.used', { name: item.name }));
    for (const r of res.rolls) {
      const key = r.kind === 'damage' ? 'itemLines.rolledDamage' : r.kind === 'selfDamage' ? 'itemLines.rolledSelfDamage' : r.kind === 'heal' ? 'itemLines.rolledHeal' : r.kind === 'reduce' ? 'itemLines.rolledReduce' : r.kind === 'count' ? 'itemLines.rolledCount' : 'itemLines.rolled';
      if (v.spec.chance && r.dice === '1d100') out.push(t(res.success ? 'itemLines.chanceWorks' : 'itemLines.chanceFails', { total: r.total }));
      else out.push(t(key, { dice: r.dice, total: r.total }));
    }
    if (res.temp) out.push(t('itemLines.rolledTemp', { amount: res.temp }));
    if (res.effect) out.push(t('itemLines.effectOn', { name: res.effect }));
    if (res.effectEnded) out.push(t('itemLines.effectOff', { name: res.effectEnded }));
    spent(res.character, out);
  };

  return (
    <View style={{ gap: Space.xs, borderLeftWidth: 3, borderLeftColor: c.hlRoll, paddingLeft: Space.sm }}>
      <T kind="label">{t('itemLines.title')}</T>
      {v.spec.note ? <T>{t(`itemLines.notes.${v.spec.note}` as TKey, v.vars)}</T> : null}
      {lines.map((l) => (
        <T key={l} kind="muted">
          {l}
        </T>
      ))}
      {v.counter ? (
        <Stepper
          label={t('itemLines.counter', { value: v.counter.value, max: v.counter.max })}
          value={v.counter.value}
          min={0}
          max={v.counter.max}
          onChange={(n) => {
            const next = setLineCounter(ch, lib, item.id, n);
            if (next) save(next);
          }}
        />
      ) : null}
      {v.problem ? <T kind="muted">{t(`itemLines.problem.${v.problem}`)}</T> : null}
      {v.usable ? (
        <Button
          label={label}
          disabled={!!v.problem}
          onPress={() => {
            const res = applyItemLine(ch, lib, item.id, rules);
            if (res) report(res);
          }}
        />
      ) : null}
    </View>
  );
}
