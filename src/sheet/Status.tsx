/** Conditions and Exhaustion; Hit Dice, Supplies and rests (with the Short Rest dialog). */
import { TermText } from '@/ui/Terms';
import { useState } from 'react';
import { Modal, Pressable, View } from 'react-native';

import {
  abilityModifier,
  canLongRest,
  changeExhaustion,
  changeSupplies,
  CONDITIONS,
  exhaustionD20Penalty,
  exhaustionSpeedPenalty,
  formatModifier,
  hitDicePools,
  isDead,
  longRest,
  longRestPlaces,
  MAX_EXHAUSTION,
  rollDie,
  shortRest,
  regainItemCharges,
  makeAmmo,
  spendHitDie,
  type VitalsResult,
  toggleCondition,
  type Condition,
  type LongRestPlace,
} from '@/rules';
import type { HitDie } from '@/rules/types';
import { dawnTick, restAfterDawnButton, type DawnResult } from '@/rules/dawn';
import { useLibrary } from '@/builder/useLibrary';
import { showAlert } from '@/ui/alert';
import { Button, Card, Chip, Pips, Row, Stepper, T } from '@/ui/kit';
import { Radius, Space, useColors } from '@/ui/theme';

import type { SheetContext } from './context';
import { dawnLines } from './CustomItems';

export function Conditions({ ctx }: { ctx: SheetContext }) {
  const { ch, t, save, apply, report } = ctx;
  const c = useColors();
  const [picking, setPicking] = useState(false);
  const dead = isDead(ch);

  const toggle = (x: Condition) => {
    const next = toggleCondition(ch, x);
    save(next);
    if (ch.concentration && !next.concentration) report([t('spells.concentrationEndedOn', { name: ch.concentration.name })]);
  };

  return (
    <Card title={t('sheet.conditions')}>
      <Row>
        {ch.conditions.length === 0 && !picking ? <T kind="muted">{t('sheet.noConditions')}</T> : null}
        {(picking ? CONDITIONS : ch.conditions).map((x) => (
          <Chip
            key={x}
            label={t(`conditions.${x}.name`)}
            selected={ch.conditions.includes(x)}
            onPress={() => (picking ? toggle(x) : report([`${t(`conditions.${x}.name`)}: ${t(`conditions.${x}.summary`)}`]))}
          />
        ))}
      </Row>
      {picking ? <T kind="muted">{t('sheet.conditionsHint')}</T> : null}
      <Button kind="secondary" label={picking ? t('common.done') : ch.conditions.length ? t('sheet.changeConditions') : t('sheet.addCondition')} onPress={() => setPicking(!picking)} />

      <View style={{ height: 1, backgroundColor: c.border }} />
      <TermText kind="label" text={t('sheet.exhaustion')} />
      <Row style={{ justifyContent: 'space-between' }}>
        <Pips filled={ch.exhaustion} total={MAX_EXHAUSTION} color={c.danger} />
        <Row>
          <Button kind="secondary" label="−" accessibilityLabel={`${t('sheet.exhaustion')}: −1`} style={{ minWidth: 44 }} disabled={ch.exhaustion === 0} onPress={() => apply(changeExhaustion(ch, -1))} />
          <Button kind="secondary" label="+" accessibilityLabel={`${t('sheet.exhaustion')}: +1`} style={{ minWidth: 44 }} disabled={dead} onPress={() => apply(changeExhaustion(ch, 1))} />
        </Row>
      </Row>
      {ch.exhaustion > 0 && !dead ? (
        <T kind="muted">
          {t('sheet.exhaustionEffect', { d20: exhaustionD20Penalty(ch.exhaustion), speed: exhaustionSpeedPenalty(ch.exhaustion) })}
        </T>
      ) : null}

    </Card>
  );
}

/** After a rest: magic items that refill on their own get their charges back. */
function withItemCharges(lib: ReturnType<typeof useLibrary>, r: VitalsResult, on: 'short' | 'long', t: SheetContext['t']): [VitalsResult, string[]] {
  const g = regainItemCharges(lib, r.character.inventory, on);
  // Quivers and the like that make ammunition when they recharge.
  const a = makeAmmo(lib, g.inventory, on);
  return [
    { ...r, character: { ...r.character, inventory: a.inventory } },
    [...g.regained.map((x) => t('items.chargesRegained', { name: x.name, amount: x.amount })), ...a.made.map((x) => t('items.ammoMade', { name: x.name, amount: x.amount }))],
  ];
}

/** What a dawn did, as report lines: charges back, ammunition made, then the custom items. */
function dawnReport(t: SheetContext['t'], d: DawnResult): string[] {
  const items = [...d.regained.map((x) => t('items.chargesRegained', { name: x.name, amount: x.amount })), ...d.made.map((x) => t('items.ammoMade', { name: x.name, amount: x.amount }))];
  const custom = dawnLines(t, d.lines);
  // dawnLines starts with the title and says "Nothing happens" when the custom items did nothing.
  return items.length && custom.length === 2 ? [custom[0], ...items] : [custom[0], ...items, ...custom.slice(1)];
}

export function Rests({ ctx }: { ctx: SheetContext }) {
  const { ch, rules, t, apply, save, report } = ctx;
  const lib = useLibrary();
  const [shortOpen, setShortOpen] = useState(false);
  const dead = isDead(ch);

  function doLongRest(place: LongRestPlace, campCheckSucceeded?: boolean) {
    const r = longRest(ch, rules, { place, campCheckSucceeded });
    if (!r.ok) return report([t(`refusals.${r.reason}`)]);
    const [rested, lines] = withItemCharges(lib, r.result, 'long', t);
    // A Long Rest brings dawn, unless the Dawn button already brought this one.
    const finish = (withDawn: boolean) => {
      if (!withDawn) return apply({ ...rested, character: { ...rested.character, lastDawn: 'rest' } }, [...lines, t('dawn.skipped')]);
      const d = dawnTick(rested.character, lib, 'rest');
      apply({ ...rested, character: d.character }, [...lines, ...dawnReport(t, d)]);
    };
    if (!restAfterDawnButton(ch)) return finish(true);
    showAlert(t('dawn.askTitle'), t('dawn.askAfterButton'), [
      { text: t('sheet.no'), onPress: () => finish(false) },
      { text: t('sheet.yes'), onPress: () => finish(true) },
    ]);
  }

  function doDawn() {
    const run = () => {
      const d = dawnTick(ch, lib, 'button');
      save(d.character);
      report(dawnReport(t, d));
    };
    if (!ch.lastDawn) return run();
    showAlert(t('dawn.confirmTitle'), t(ch.lastDawn === 'rest' ? 'dawn.confirmByRest' : 'dawn.confirmByButton'), [
      { text: t('common.cancel'), style: 'cancel' },
      { text: t('dawn.apply'), onPress: run },
    ]);
  }

  function askCampCheck() {
    const refusal = canLongRest(ch, rules, { place: 'camp' });
    if (refusal) {
      report([t(`refusals.${refusal}`)]);
      return;
    }
    showAlert(t('sheet.camp'), t('sheet.campCheck'), [
      { text: t('common.cancel'), style: 'cancel' },
      { text: t('sheet.no'), onPress: () => doLongRest('camp', false) },
      { text: t('sheet.yes'), onPress: () => doLongRest('camp', true) },
    ]);
  }

  const placeLabel: Record<LongRestPlace, string> = {
    standard: t('sheet.longRest'),
    haven: `${t('sheet.longRest')}: ${t('sheet.haven')}`,
    camp: `${t('sheet.longRest')}: ${t('sheet.camp')}`,
  };

  return (
    <Card title={t('sheet.rests')}>
      <Row style={{ justifyContent: 'space-between' }}>
        <TermText text={t('sheet.hitDice')} />
        <T kind="big">
          {hitDicePools(ch)
            .map((p) => `${p.count - p.spent} / ${p.count} d${p.die}`)
            .join(' · ')}
        </T>
      </Row>
      {rules.supplies ? <Stepper label={t('sheet.supplies')} value={ch.supplies} onChange={(v) => apply(changeSupplies(ch, v - ch.supplies))} /> : null}
      <Button kind="secondary" label={t('sheet.shortRest')} disabled={dead} onPress={() => setShortOpen(true)} />
      {longRestPlaces(rules).map((place) => (
        <Button key={place} label={placeLabel[place]} disabled={dead} onPress={() => (place === 'camp' ? askCampCheck() : doLongRest(place))} />
      ))}
      <Button kind="secondary" label={`🌅 ${t('dawn.button')}`} disabled={dead} onPress={doDawn} />
      <T kind="muted">{t('dawn.hint')}</T>
      <ShortRestModal ctx={ctx} visible={shortOpen} onClose={() => setShortOpen(false)} />
    </Card>
  );
}

function ShortRestModal({ ctx, visible, onClose }: { ctx: SheetContext; visible: boolean; onClose: () => void }) {
  const { ch, rules, t, apply } = ctx;
  const c = useColors();
  const lib = useLibrary();
  const [log, setLog] = useState<string[]>([]);

  function close() {
    setLog([]);
    onClose();
  }
  const finish = () => {
    apply(...withItemCharges(lib, shortRest(ch), 'short', t));
    close();
  };
  // Hit Dice already spent: leaving without finishing would skip the rest's other recoveries (Pact slots, uses).
  const leave = () =>
    log.length
      ? showAlert(t('shortRestModal.leaveTitle'), t('shortRestModal.leaveAsk'), [
          { text: t('shortRestModal.keepResting'), style: 'cancel' },
          { text: t('shortRestModal.leaveWithout'), style: 'destructive', onPress: close },
          { text: t('shortRestModal.finish'), onPress: finish },
        ])
      : close();

  function spend(die: HitDie) {
    const roll = rollDie(die);
    const r = spendHitDie(ch, roll, rules, die);
    if (!r) return;
    const line = `${t('events.hitDieRolled', { roll, mod: formatModifier(abilityModifier(ch.abilities.con)) })}${ch.itemEffects?.hitDiceDouble ? ` (×2, ${t('events.hitDieDoubled')})` : ''}`;
    setLog((l) => [...l, `${line} → ${r.character.hp.current} / ${r.character.hp.max}`]);
    apply(r);
  }

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={leave}>
      <Pressable accessibilityRole="button" accessibilityLabel={t('common.cancel')} onPress={leave} style={{ flex: 1, backgroundColor: '#0008', justifyContent: 'center', padding: Space.lg }}>
        <Pressable onPress={() => {}} style={{ backgroundColor: c.surface, borderRadius: Radius.lg, padding: Space.lg, gap: Space.md }}>
          <T kind="big">{t('shortRestModal.title')}</T>
          <T kind="muted">{t('shortRestModal.hint')}</T>
          <Row style={{ justifyContent: 'space-between' }}>
            <T>
              {t('sheet.hitPoints')}: {ch.hp.current} / {ch.hp.max}
            </T>
            <T>
              {hitDicePools(ch)
                .map((p) => `${p.count - p.spent} × d${p.die}`)
                .join(' · ')}
            </T>
          </Row>
          {log.map((line, i) => (
            <T key={i} kind="muted">
              {line}
            </T>
          ))}
          <Row>
            {hitDicePools(ch).map((p) => (
              <Button
                key={p.die}
                kind="secondary"
                label={`${t('sheet.spendHitDie')} (d${p.die})`}
                disabled={p.spent >= p.count || ch.hp.current >= ch.hp.max}
                onPress={() => spend(p.die)}
              />
            ))}
          </Row>
          <Row>
            <Button
              label={t('shortRestModal.finish')}
              onPress={finish}
            />
            <Button kind="secondary" label={t('shortRestModal.cancel')} onPress={leave} />
          </Row>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
