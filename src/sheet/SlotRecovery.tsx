/** Getting slots back or trading them (2024): Arcane / Natural Recovery, Font of Magic, Sorcerous Restoration and Mystic Focus. */
import { useState } from 'react';
import { View } from 'react-native';

import {
  castOptions,
  focusSlotsToRecover,
  focusToSlot,
  fontOfMagic,
  mysticFocus,
  MYSTIC_SLOT_COST,
  slotToFocus,
  pointsToSlot,
  recoverSlots,
  restorationPoints,
  slotRecoveries,
  slotsToMake,
  slotToPoints,
  sorcerousRestoration,
  SLOT_POINT_COST,
  usesLeft,
  type CastOption,
} from '@/rules';
import { Button, Card, Chip, Row, T } from '@/ui/kit';
import { Space } from '@/ui/theme';

import type { SheetContext } from './context';
import { corruptedCasterAfterSlot } from './SorcererControls';

export function SlotRecoveryCard({ ctx }: { ctx: SheetContext }) {
  const { ch, t, save, report } = ctx;
  const [picked, setPicked] = useState<Record<string, number[]>>({});
  const recoveries = slotRecoveries(ch);
  const font = fontOfMagic(ch);
  const restore = restorationPoints(ch);
  const mystic = mysticFocus(ch);
  if (!recoveries.length && !font && !mystic) return null;

  // Slots you could turn into points: the lowest way to pay for each level you have.
  const spendable: CastOption[] = [];
  for (let l = 1; l <= 9; l++) {
    const o = castOptions(ch, l).find((x) => x.level === l);
    if (o) spendable.push(o);
  }
  const make = slotsToMake(ch);
  const recoverable = focusSlotsToRecover(ch);

  return (
    <Card title={t('slotRecovery.title')}>
      {recoveries.map((r) => {
        const left = usesLeft(r.feature) > 0 && (!r.also || usesLeft(r.also) > 0);
        const pick = picked[r.feature.id] ?? [];
        const sum = pick.reduce((a, b) => a + b, 0);
        const spentAt = (l: number) => (ch.slotsUsed[l - 1] ?? 0) - pick.filter((x) => x === l).length;
        return (
          <View key={r.feature.id} style={{ gap: Space.xs }}>
            <T style={{ fontWeight: '700' }}>{r.feature.name}</T>
            <T kind="muted">{left ? (r.also ? t('slotRecovery.harness', { level: r.maxLevel, pool: r.also.name }) : t('slotRecovery.budget', { sum, budget: r.budget })) : r.also && usesLeft(r.feature) > 0 ? t('slotRecovery.needsPool', { pool: r.also.name }) : t('slotRecovery.usedUp')}</T>
            {left ? (
              <>
                <Row>
                  {Array.from({ length: r.maxLevel }, (_, i) => i + 1)
                    .filter((l) => (ch.slotsUsed[l - 1] ?? 0) > 0)
                    .map((l) => (
                      <Chip
                        key={l}
                        label={`${t('spells.levelN', { level: l })} ×${pick.filter((x) => x === l).length}`}
                        selected={pick.includes(l)}
                        onPress={() => {
                          // Add one more of this level while it fits; otherwise take one back off (not all of them).
                          const last = pick.lastIndexOf(l);
                          const next = r.maxSlots === 1 ? (pick[0] === l ? [] : [l]) : spentAt(l) > 0 && sum + l <= r.budget ? [...pick, l] : last >= 0 ? [...pick.slice(0, last), ...pick.slice(last + 1)] : pick;
                          setPicked({ ...picked, [r.feature.id]: next });
                        }}
                      />
                    ))}
                </Row>
                <Button
                  label={t('slotRecovery.recover')}
                  disabled={!pick.length}
                  onPress={() => {
                    const next = recoverSlots(ch, r.feature.id, pick);
                    if (!next) return;
                    save(next);
                    setPicked({ ...picked, [r.feature.id]: [] });
                    report([t('slotRecovery.recovered', { name: r.feature.name, levels: [...pick].sort((a, b) => b - a).join(', ') })]);
                  }}
                />
              </>
            ) : null}
          </View>
        );
      })}
      {font ? (
        <View style={{ gap: Space.xs }}>
          <T style={{ fontWeight: '700' }}>{t('slotRecovery.font', { name: font.name, left: usesLeft(font), max: font.uses?.max ?? 0 })}</T>
          <T kind="muted">{t('slotRecovery.toPoints')}</T>
          <Row>
            {spendable.map((o) => (
              <Button
                key={`${o.kind}${o.level}`}
                kind="secondary"
                label={o.kind === 'pact' ? t('slotRecovery.pactLevel', { level: o.level }) : t('spells.levelN', { level: o.level })}
                disabled={!font.uses?.used}
                onPress={() => {
                  const next = slotToPoints(ch, o);
                  if (next) {
                    save(next);
                    report([t('slotRecovery.gotPoints', { points: Math.min(o.level, font.uses?.used ?? 0) })]);
                  }
                }}
              />
            ))}
          </Row>
          <T kind="muted">{t('slotRecovery.toSlot')}</T>
          <Row>
            {SLOT_POINT_COST.map((cost, i) => (
              <Button
                key={i}
                kind="secondary"
                label={t('slotRecovery.makeSlot', { level: i + 1, cost })}
                disabled={!make.includes(i + 1)}
                onPress={() => {
                  const next = pointsToSlot(ch, i + 1);
                  if (next) {
                    // Corrupted Caster (UA Defiled): Temporary HP of slot-level d6s.
                    const corrupted = corruptedCasterAfterSlot(t, next, i + 1);
                    save(corrupted.character);
                    report([t('slotRecovery.madeSlot', { level: i + 1, cost }), ...(corrupted.line ? [corrupted.line] : [])]);
                  }
                }}
              />
            ))}
          </Row>
          {restore > 0 ? (
            <Button
              label={t('slotRecovery.restore', { points: restore })}
              onPress={() => {
                const res = sorcerousRestoration(ch);
                if (res) {
                  save(res.character);
                  report([t('slotRecovery.restored', { points: res.regained })]);
                }
              }}
            />
          ) : null}
        </View>
      ) : null}
      {mystic ? (
        <View style={{ gap: Space.xs }}>
          <T style={{ fontWeight: '700' }}>{t('slotRecovery.mystic', { name: mystic.feature.name, left: usesLeft(mystic.pool), max: mystic.pool.uses?.max ?? 0, owner: mystic.pool.name })}</T>
          <T kind="muted">{t('slotRecovery.mysticToPoints')}</T>
          <Row>
            {spendable.map((o) => (
              <Button
                key={`${o.kind}${o.level}`}
                kind="secondary"
                label={o.kind === 'pact' ? t('slotRecovery.pactLevel', { level: o.level }) : t('spells.levelN', { level: o.level })}
                disabled={!mystic.pool.uses?.used}
                onPress={() => {
                  const next = slotToFocus(ch, o);
                  if (next) {
                    save(next);
                    report([t('slotRecovery.mysticGot', { points: Math.min(o.level, mystic.pool.uses?.used ?? 0), owner: mystic.pool.name })]);
                  }
                }}
              />
            ))}
          </Row>
          <T kind="muted">{t('slotRecovery.mysticToSlot')}</T>
          <Row>
            {MYSTIC_SLOT_COST.map((cost, i) => (
              <Button
                key={i}
                kind="secondary"
                label={t('slotRecovery.makeSlot', { level: i + 1, cost })}
                disabled={!recoverable.includes(i + 1)}
                onPress={() => {
                  const next = focusToSlot(ch, i + 1);
                  if (next) {
                    save(next);
                    report([t('slotRecovery.mysticMade', { level: i + 1, cost, owner: mystic.pool.name })]);
                  }
                }}
              />
            ))}
          </Row>
        </View>
      ) : null}
    </Card>
  );
}
