import { View } from 'react-native';

import type { TKey } from '@/i18n';
import { isWildSurge, martialLines, roll, rollDie, wildSurgeLine, wildSurgeRolls, type Feature } from '@/rules';
import { Button, Row, T } from '@/ui/kit';
import { Space } from '@/ui/theme';

import type { SheetContext } from './context';

/**
 * Fighter, Warlock, Barbarian and Ranger features with no switch or uses of their own: the numbers
 * they give you, a Use button that reports the rule with them, a Roll button for their dice, and a
 * Wild Surge reroll (Unstable Backlash, Chaotic Fury). Renders nothing for other features.
 */
export function MartialControls({ ctx, feature }: { ctx: SheetContext; feature: Feature }) {
  const { ch, t, report } = ctx;
  const lines = martialLines(ch, feature);
  if (!lines.length) return null;
  const name = feature.name;
  const text = (key: string, params?: Record<string, string | number>) => t(`martial.${key}` as TKey, params);
  const surgeTable = ch.features.find((f) => isWildSurge(f));
  const small = { minHeight: 36, paddingHorizontal: Space.sm };
  return (
    <View style={{ gap: Space.xs }}>
      {lines.map((l, i) => (
        <View key={`${l.key}-${i}`} style={{ gap: Space.xs }}>
          <T kind="muted">{text(l.key, l.params)}</T>
          {l.use || l.dice || l.surge ? (
            <Row style={{ justifyContent: 'flex-end', flexWrap: 'wrap' }}>
              {l.use ? <Button kind="secondary" label={t('turn.use')} style={small} onPress={() => report([`${name}: ${text(l.key, l.params)}`])} /> : null}
              {l.dice ? (
                <Button
                  kind="secondary"
                  label={t('martial.roll', { dice: l.dice })}
                  style={small}
                  onPress={() => {
                    try {
                      report([t('martial.rolled', { name, dice: l.dice ?? '', total: roll(l.dice ?? '').total })]);
                    } catch {
                      report([t('features.rollBad', { dice: l.dice ?? '' })]);
                    }
                  }}
                />
              ) : null}
              {l.surge ? (
                <Button
                  kind="secondary"
                  label={t('barbarian.surgeRoll')}
                  style={small}
                  onPress={() => {
                    const rolls = Array.from({ length: surgeTable ? wildSurgeRolls(ch) : 1 }, () => rollDie(8));
                    const out = rolls.map((n) => t('barbarian.surge', { roll: n, text: (surgeTable && wildSurgeLine(surgeTable, n)) ?? '' }));
                    report(rolls.length > 1 ? [...out, t('barbarian.surgePick')] : out);
                  }}
                />
              ) : null}
            </Row>
          ) : null}
        </View>
      ))}
    </View>
  );
}
