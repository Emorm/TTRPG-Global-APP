import { addGorgingMeal, GORGING_MAX, GORGING_STAGES, gorgingStage, removeGorgingMeal, setGorgingStage, type Feature } from '@/rules';
import { confirmThen } from '@/ui/alert';
import { View } from 'react-native';

import { Button, Chip, CommitField, Pips, Row, T } from '@/ui/kit';
import { Space } from '@/ui/theme';

import type { SheetContext } from './context';

/** Naga Gorging: the current stage, the kinds of creatures eaten, and Grow / Shrink buttons that ask first. */
export function GorgingControl({ ctx, feature }: { ctx: SheetContext; feature: Feature }) {
  const { ch, t, save, report } = ctx;
  const stage = gorgingStage(ch);
  const meals = ch.gorgingMeals ?? [];
  const name = (s: number) => (s === 0 ? t('gorging.medium') : t(`gorging.names.${GORGING_STAGES[s - 1].key}`));
  const go = (to: number, up: boolean) =>
    confirmThen(t(up ? 'gorging.growTitle' : 'gorging.shrinkTitle'), t(up ? 'gorging.growAsk' : 'gorging.shrinkAsk', { stage: name(to) }), t(up ? 'gorging.grow' : 'gorging.shrink'), t('common.cancel'), () => {
      save(setGorgingStage(ch, feature, to));
      report([t('gorging.grew', { stage: name(to) })]);
    }, false);
  return (
    <View style={{ gap: Space.xs, paddingHorizontal: Space.xs }}>
      <Row style={{ justifyContent: 'space-between' }}>
        <T style={{ fontWeight: '700' }}>{stage ? t('gorging.stage', { stage: name(stage), n: stage, max: GORGING_MAX }) : t('gorging.none')}</T>
        <Pips filled={stage} total={GORGING_MAX} />
      </Row>
      {stage ? <T kind="muted">{t(`effects.notes.gorged_${GORGING_STAGES[stage - 1].key}`)}</T> : null}
      <Row>
        <Button label={t('gorging.grow')} disabled={stage >= GORGING_MAX} onPress={() => go(stage + 1, true)} />
        <Button kind="secondary" label={t('gorging.shrink')} disabled={stage <= 0} onPress={() => go(stage - 1, false)} />
      </Row>
      <T kind="label">{t('gorging.meals', { count: meals.length })}</T>
      {meals.length ? (
        <Row>
          {meals.map((m) => (
            <Chip
              key={m}
              label={`${m} ✕`}
              selected={false}
              onPress={() => confirmThen(t('explain.removeTitle'), t('gorging.mealRemove', { name: m }), t('history.remove'), t('common.cancel'), () => save(removeGorgingMeal(ch, m)))}
            />
          ))}
        </Row>
      ) : null}
      {/* A new key after each add empties the field. */}
      <CommitField key={meals.length} label={t('gorging.mealAdd')} value="" onCommit={(kind) => kind && save(addGorgingMeal(ch, kind))} />
      <T kind="muted">{t('gorging.mealHint')}</T>
    </View>
  );
}
