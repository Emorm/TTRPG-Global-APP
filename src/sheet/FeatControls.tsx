import type { ReactNode } from 'react';
import { View } from 'react-native';

import {
  endCondition,
  featButtons,
  featHitDiceDamage,
  featHitDieHeal,
  featLines,
  gainExhaustion,
  gainHeroicInspiration,
  roll,
  setTempHp,
  type FeatButton,
  type Feature,
} from '@/rules';
import type { TKey } from '@/i18n/translate';
import { Button, Row, T } from '@/ui/kit';
import { Space } from '@/ui/theme';

import type { SheetContext } from './context';

const small = { minHeight: 36, paddingHorizontal: Space.sm };

/**
 * Feat controls: numbers worked out for the character and the buttons a plain Use can't do (rolls,
 * Temporary Hit Points, a Hit Point Die, Exhaustion, Heroic Inspiration, ending a condition), and a
 * Use button for Reactions, Bonus Actions and once-per-turn riders. Renders nothing for other features.
 */
export function FeatControls({ ctx, feature }: { ctx: SheetContext; feature: Feature }) {
  const { ch, t, save, report, apply, rules } = ctx;
  const lines = featLines(ch, feature);
  const buttons: FeatButton[] = featButtons(ch, feature);
  if (!lines.length && !buttons.length) return null;
  const name = feature.name;

  const out: ReactNode[] = [];
  buttons.forEach((b, i) => {
    const key = `${b.kind}-${i}`;
    switch (b.kind) {
      case 'announce':
        out.push(<Button key={key} style={small} label={t('turn.use')} onPress={() => report([t('featureUse.usedFree', { name })])} />);
        break;
      case 'roll':
        out.push(
          <Button
            key={key}
            kind="secondary"
            style={small}
            label={t(`feats.dice.${b.label}` as TKey, { dice: b.dice })}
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
      case 'tempHp':
        out.push(<Button key={key} kind="secondary" style={small} label={t('feats.tempHp', { amount: b.amount })} onPress={() => apply(setTempHp(ch, b.amount), [t('feats.tempHpGained', { name, amount: b.amount })])} />);
        break;
      case 'hitDie':
        out.push(
          <Button
            key={key}
            kind="secondary"
            style={small}
            label={t('feats.hitDie')}
            onPress={() => {
              const r = featHitDieHeal(ch, rules, b.addCon);
              if (!r) return report([t('feats.noHitDice')]);
              apply(r.result, [t('feats.hitDieHealed', { name, die: `1d${r.die}`, roll: r.roll, amount: r.amount })]);
            }}
          />,
        );
        break;
      case 'hitDiceDamage':
        out.push(
          <Button
            key={key}
            kind="secondary"
            style={small}
            label={t('feats.hitDiceDamage', { count: b.count })}
            onPress={() => {
              const r = featHitDiceDamage(ch, b.count);
              if (!r) return report([t('feats.noHitDice')]);
              save(r.character);
              report([t('classLines.rolled', { name, dice: r.dice, total: r.total })]);
            }}
          />,
        );
        break;
      case 'exhaustion':
        out.push(<Button key={key} style={small} label={t('classLines.exhaustion')} onPress={() => apply(gainExhaustion(ch), [t('classLines.exhaustionGained', { name })])} />);
        break;
      case 'heroic':
        out.push(
          <Button
            key={key}
            kind="secondary"
            style={small}
            label={t('feats.heroic')}
            disabled={ch.heroicInspiration}
            onPress={() => {
              save(gainHeroicInspiration(ch));
              report([t('feats.heroicGained', { name })]);
            }}
          />,
        );
        break;
      case 'endCondition':
        for (const x of b.conditions) {
          const cond = t(`conditions.${x}.name`);
          out.push(
            <Button
              key={`${key}-${x}`}
              kind="secondary"
              style={small}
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
    }
  });

  return (
    <View style={{ gap: Space.xs }}>
      {lines.map((l, i) => (
        <T key={`l-${l.key}-${i}`} kind="muted">
          {t(`feats.lines.${l.key}` as TKey, l.params)}
        </T>
      ))}
      {out.length ? <Row style={{ justifyContent: 'flex-end', flexWrap: 'wrap' }}>{out}</Row> : null}
    </View>
  );
}
