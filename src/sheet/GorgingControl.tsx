import { useMemo, useState } from 'react';
import { View } from 'react-native';

import { locSummary } from '@/builder/labels';
import { useLibrary } from '@/builder/useLibrary';
import { MONSTER_NAMES, type MonsterName } from '@/content/extra/monsterNames';
import type { TKey } from '@/i18n';
import { addGorgingMeal, GORGING_MAX, GORGING_STAGES, gorgingStage, removeGorgingMeal, setGorgingStage, type Feature } from '@/rules';
import { confirmThen } from '@/ui/alert';
import { Button, Chip, Field, Panel, Pips, Row, T } from '@/ui/kit';
import { Space } from '@/ui/theme';

import { BeastStats } from './BeastCard';
import type { SheetContext } from './context';

/** Naga Gorging: the current stage, the kinds of creatures eaten, and Grow / Shrink buttons that ask first. */
export function GorgingControl({ ctx, feature }: { ctx: SheetContext; feature: Feature }) {
  const { ch, t, save, report, language } = ctx;
  const lib = useLibrary();
  const stage = gorgingStage(ch);
  const meals = ch.gorgingMeals ?? [];
  const [typed, setTyped] = useState('');
  const [open, setOpen] = useState<string | null>(null);
  // Species, creatures with stat blocks and every Monster Manual monster, to pick from while typing and to show as trophies.
  const known = useMemo(() => {
    const out = new Map<string, { species?: (typeof lib.species)[string]; beast?: (typeof lib.beasts)[string]; monster?: MonsterName }>();
    for (const sp of Object.values(lib.species)) out.set(sp.name.toLowerCase(), { species: sp });
    for (const b of Object.values(lib.beasts)) if (!out.has(b.name.toLowerCase())) out.set(b.name.toLowerCase(), { beast: b });
    for (const m of MONSTER_NAMES) if (!out.has(m.name.toLowerCase())) out.set(m.name.toLowerCase(), { monster: m });
    return out;
  }, [lib]);
  const q = typed.trim().toLowerCase();
  const suggestions = q.length >= 2 ? [...known.keys()].filter((k) => k.includes(q) && !meals.some((m) => m.toLowerCase() === k)).slice(0, 8) : [];
  const nameOf = (k: string) => known.get(k)?.species?.name ?? known.get(k)?.beast?.name ?? known.get(k)?.monster?.name ?? k;
  const add = (kind: string) => {
    if (!kind.trim()) return;
    save(addGorgingMeal(ch, kind));
    setTyped('');
  };
  const trophy = open ? known.get(open.toLowerCase()) : undefined;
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
            <Chip key={m} label={`🦴 ${m}`} selected={false} onPress={() => setOpen(m)} />
          ))}
        </Row>
      ) : null}
      <Field label={t('gorging.mealAdd')} value={typed} onChangeText={setTyped} onSubmitEditing={() => add(typed)} returnKeyType="done" />
      {suggestions.length ? (
        <Row>
          {suggestions.map((k) => (
            <Chip key={k} label={`+ ${nameOf(k)}`} onPress={() => add(nameOf(k))} />
          ))}
        </Row>
      ) : null}
      {q ? <Button kind="secondary" label={t('gorging.mealAddTyped', { name: typed.trim() })} onPress={() => add(typed)} /> : null}
      <Panel visible={!!open} title={open ?? ''} onClose={() => setOpen(null)}>
        {trophy?.species ? <T>{locSummary(trophy.species, language)}</T> : null}
        {trophy?.beast ? <BeastStats beast={trophy.beast} /> : null}
        {trophy?.monster ? (
          <T>
            {t('gorging.monsterTrophy', { size: t(`wildShape.sizes.${trophy.monster.size}` as TKey), type: t(`gorging.types.${trophy.monster.type}` as TKey), cr: trophy.monster.cr })}
          </T>
        ) : null}
        {!trophy ? <T kind="muted">{t('gorging.trophyUnknown')}</T> : null}
        <Button
          kind="secondary"
          label={t('history.remove')}
          onPress={() =>
            confirmThen(t('explain.removeTitle'), t('gorging.mealRemove', { name: open ?? '' }), t('history.remove'), t('common.cancel'), () => {
              save(removeGorgingMeal(ch, open ?? ''));
              setOpen(null);
            })
          }
        />
      </Panel>
      <T kind="muted">{t('gorging.mealHint')}</T>
    </View>
  );
}
