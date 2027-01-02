import { useState } from 'react';
import { View } from 'react-native';

import { clericButtons, clericLines, druidButtons, druidLines, paladinButtons, paladinLines, roll, takeDamage, type DivineButton, type DivineLine, type Feature } from '@/rules';
import { Button, Row, Stepper, T } from '@/ui/kit';
import { Space } from '@/ui/theme';

import type { SheetContext } from './context';

/**
 * Paladin, Cleric and Druid features a plain Use can't show: worked-out numbers (aura radius, Circle
 * Forms, Destroy Undead), a Use button for reactions that only report what happens, dice to roll
 * (Order's Wrath, the 2014 Divine Intervention d100) and taking damage in another creature's place.
 * Renders nothing for other features.
 */
export function DivineControls({ ctx, feature }: { ctx: SheetContext; feature: Feature }) {
  const { ch, t, report, apply } = ctx;
  const [damage, setDamage] = useState(1);
  const lines: DivineLine[] = [...paladinLines(ch, feature), ...clericLines(ch, feature), ...druidLines(ch, feature)];
  const buttons: DivineButton[] = [...paladinButtons(ch, feature), ...clericButtons(ch, feature), ...druidButtons(ch, feature)];
  if (!lines.length && !buttons.length) return null;
  const take = buttons.some((b) => b.kind === 'takeInstead');
  return (
    <View style={{ gap: Space.xs }}>
      {lines.map((l) => (
        <T key={l.key} kind="muted">
          {t(`divine.lines.${l.key}` as 'divine.lines.attacks', l.params)}
        </T>
      ))}
      {take ? <Stepper label={t('divine.takeLabel')} value={damage} min={1} max={500} onChange={setDamage} /> : null}
      {buttons.length ? (
        <Row style={{ justifyContent: 'flex-end', flexWrap: 'wrap' }}>
          {buttons.map((b, i) => {
            if (b.kind === 'announce') {
              return <Button key={`a${i}`} label={t('turn.use')} onPress={() => report([t('featureUse.usedFree', { name: feature.name }), ...(b.line ? [t(`divine.used.${b.line.key}` as 'divine.used.push', b.line.params)] : [])])} />;
            }
            if (b.kind === 'roll') {
              const label = t(`divine.dice.${b.label}` as 'divine.dice.intervention');
              return <Button key={`r${i}`} kind="secondary" label={`${b.dice}`} onPress={() => report([t('divine.rolled', { label, total: roll(b.dice).total, dice: b.dice })])} />;
            }
            return <Button key={`t${i}`} label={t('divine.takeButton', { amount: damage })} onPress={() => apply(takeDamage(ch, damage), [t('divine.takeDone', { amount: damage })])} />;
          })}
        </Row>
      ) : null}
    </View>
  );
}
