import { useState, type ReactNode } from 'react';
import { View } from 'react-native';

import {
  artificerButtons,
  artificerLines,
  endCondition,
  gainExhaustion,
  heal,
  monkButtons,
  monkLines,
  projectWard,
  roll,
  selfNecrotic,
  wizardButtons,
  wizardLines,
  type ClassButton,
  type Feature,
} from '@/rules';
import { Button, Row, Stepper, T } from '@/ui/kit';
import { Space } from '@/ui/theme';

import type { SheetContext } from './context';

/**
 * Wizard, Artificer and Monk feature controls: worked-out lines and the buttons a plain Use can't do
 * (rolls, healing, ending a condition, Exhaustion, Overchannel's Necrotic damage, Projected Ward).
 * Renders nothing for other features.
 */
export function ClassLineControls({ ctx, feature }: { ctx: SheetContext; feature: Feature }) {
  const { ch, t, save, report, apply, rules } = ctx;
  const [level, setLevel] = useState(1);
  const [damage, setDamage] = useState(10);
  const lines = [...wizardLines(ch, feature), ...artificerLines(ch, feature), ...monkLines(ch, feature)];
  const buttons: ClassButton[] = [...wizardButtons(ch, feature), ...artificerButtons(ch, feature), ...monkButtons(ch, feature)];
  if (!lines.length && !buttons.length) return null;
  const name = feature.name;
  const needsLevel = buttons.some((b) => (b.kind === 'heal' && b.perLevel) || b.kind === 'selfDamage');
  const needsDamage = buttons.some((b) => b.kind === 'ward');

  const out: ReactNode[] = [];
  buttons.forEach((b, i) => {
    const key = `${b.kind}-${i}`;
    switch (b.kind) {
      case 'announce':
        out.push(<Button key={key} label={t('turn.use')} onPress={() => report([t('featureUse.usedFree', { name })])} />);
        break;
      case 'roll':
        out.push(
          <Button
            key={key}
            kind="secondary"
            label={t(`classLines.dice.${b.label as 'years'}`, { dice: b.dice })}
            onPress={() => {
              try {
                report([t('classLines.rolled', { name, dice: b.dice, total: roll(b.dice).total })]);
              } catch {
                report([t('features.rollBad', { dice: b.dice })]);
              }
            }}
          />,
        );
        break;
      case 'heal': {
        const amount = b.perLevel ? b.perLevel * level : b.amount;
        out.push(<Button key={key} kind="secondary" label={t('classLines.heal', { amount })} onPress={() => apply(heal(ch, amount, rules), [t('classLines.healed', { name, amount })])} />);
        break;
      }
      case 'endCondition':
        for (const x of b.conditions) {
          const cond = t(`conditions.${x}.name`);
          out.push(
            <Button
              key={`${key}-${x}`}
              kind="secondary"
              label={t('classLines.endCondition', { condition: cond })}
              disabled={!ch.conditions.includes(x)}
              onPress={() => {
                const next = endCondition(ch, x);
                if (!next) return;
                save(next);
                report([t('classLines.conditionEnded', { name, condition: cond })]);
              }}
            />,
          );
        }
        break;
      case 'exhaustion':
        out.push(<Button key={key} label={t('classLines.exhaustion')} onPress={() => apply(gainExhaustion(ch), [t('classLines.exhaustionGained', { name })])} />);
        break;
      case 'selfDamage':
        out.push(
          <Button
            key={key}
            kind="secondary"
            label={t('classLines.selfDamage', { dice: `${b.perLevel * level}d12` })}
            onPress={() => {
              const r = selfNecrotic(ch, b.perLevel, level);
              apply(r.result, [t('classLines.selfDamaged', { name, dice: r.dice, total: r.total })]);
            }}
          />,
        );
        break;
      case 'ward':
        out.push(
          <Button
            key={key}
            kind="secondary"
            label={t('classLines.ward', { damage })}
            onPress={() => {
              const r = projectWard(ch, damage);
              if (!r) return report([t('classLines.wardDown')]);
              save(r.character);
              report([t('classLines.wardSoaked', { absorbed: r.absorbed, rest: r.rest })]);
            }}
          />,
        );
        break;
    }
  });

  return (
    <View style={{ gap: Space.xs }}>
      {lines.map((l, i) => (
        <T key={`l-${l.key}-${i}`} kind="muted">
          {t(`classLines.${l.key as 'memorize'}`, l.params)}
        </T>
      ))}
      {needsLevel ? <Stepper label={t('classLines.spellLevel')} value={level} min={1} max={9} onChange={setLevel} /> : null}
      {needsDamage ? <Stepper label={t('classLines.damage')} value={damage} min={0} max={500} onChange={setDamage} /> : null}
      {out.length ? <Row style={{ justifyContent: 'flex-end', flexWrap: 'wrap' }}>{out}</Row> : null}
    </View>
  );
}
