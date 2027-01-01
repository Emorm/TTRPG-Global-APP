/**
 * Wild Shape and Polymorph picker: only the Beasts the character can actually use, searchable and
 * filterable (known forms, swimmers, fliers, climbers), each with its stat block and one tap to change
 * shape. A 2024 Druid marks the forms they know here.
 */
import { Stack, useLocalSearchParams } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useLibrary } from '@/builder/useLibrary';
import type { BeastDef } from '@/content/types';
import { useCharacter } from '@/data/hooks';
import { useI18n } from '@/i18n';
import { offSources } from '@/rules/builder';
import {
  beastSpeeds,
  formatCr,
  polymorphProblems,
  revertShape,
  setFormHp,
  forgetNeedsRest,
  toggleKnownForm,
  transform,
  wildShapeLimits,
  wildShapeProblems,
  wildShapeUsesLeft,
  WILD_SHAPE_TEMP_ENDS,
  type FormProblem,
} from '@/rules';
import { BeastStats } from '@/sheet/BeastCard';
import { showAlert } from '@/ui/alert';
import { Button, Card, Chip, Field, Row, SegmentedTabs, Stepper, SwitchRow, T, Toast } from '@/ui/kit';
import { Radius, Space, useColors } from '@/ui/theme';

type Mode = 'wildShape' | 'polymorph' | 'truePolymorph';
const PROBLEM_KEY = { cr: 'wildShape.problemCr', fly: 'wildShape.problemFly', swim: 'wildShape.problemSwim', notBeast: 'wildShape.problemNotBeast' } as const;

export default function WildShapeScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useI18n();
  const c = useColors();
  const lib = useLibrary();
  const { character: ch, update, rules, campaign } = useCharacter(id);
  const limits = ch ? wildShapeLimits(ch) : undefined;
  const [mode, setMode] = useState<Mode | undefined>(undefined);
  const activeMode: Mode = mode ?? (limits ? 'wildShape' : 'polymorph');
  const [target, setTarget] = useState<number | undefined>(undefined);
  const [query, setQuery] = useState('');
  const [filters, setFilters] = useState({ known: false, swim: false, fly: false, climb: false, all: false });
  const [open, setOpen] = useState<string | undefined>(undefined);
  const [messages, setMessages] = useState<string[]>([]);
  const hide = useCallback(() => setMessages([]), []);

  const targetLevel = target ?? ch?.level ?? 1;
  const known = useMemo(() => new Set(ch?.wildShape?.known ?? []), [ch?.wildShape?.known]);
  // Books switched off in the builder hide their beasts, except forms already learned.
  const beasts = useMemo(() => {
    const off = new Set(offSources(ch?.build, lib));
    return Object.values(lib.beasts).filter((b) => !off.has(b.source) || known.has(b.id));
  }, [lib, ch?.build, known]);

  const rows = useMemo(() => {
    if (!ch) return [];
    const q = query.trim().toLowerCase();
    const problemsOf = (b: BeastDef): FormProblem[] =>
      activeMode === 'wildShape' ? (limits ? wildShapeProblems(b, limits) : ['cr']) : polymorphProblems(b, targetLevel, activeMode === 'truePolymorph');
    return beasts
      .filter((b) => activeMode === 'truePolymorph' || b.type.toLowerCase() === 'beast')
      .map((b) => ({ beast: b, problems: problemsOf(b), known: known.has(b.id) }))
      .filter((r) => filters.all || r.problems.length === 0)
      .filter((r) => !q || r.beast.name.toLowerCase().includes(q))
      .filter((r) => !filters.known || r.known)
      .filter((r) => (!filters.swim || r.beast.speed.swim) && (!filters.fly || r.beast.speed.fly) && (!filters.climb || r.beast.speed.climb))
      .sort((a, b) => Number(b.known) - Number(a.known) || b.beast.cr - a.beast.cr || a.beast.name.localeCompare(b.beast.name));
  }, [beasts, ch, query, filters, activeMode, limits, targetLevel, known]);

  if (!ch) return null;
  const active = ch.wildShape?.active;
  const activeBeast = active ? lib.beasts[active.beastId] : undefined;
  const uses = wildShapeUsesLeft(ch);
  const toggle = (k: keyof typeof filters) => setFilters({ ...filters, [k]: !filters[k] });

  const change = (b: BeastDef) => {
    if (activeMode === 'wildShape' && uses && uses.left === 0) {
      setMessages([t('wildShape.noUses')]);
      return;
    }
    void update(activeMode === 'truePolymorph' ? transform(ch, b, 'polymorph', limits, 'true-polymorph') : transform(ch, b, activeMode, limits));
    const hp = activeMode === 'wildShape' && limits?.tempHp ? limits.tempHp : 0;
    setMessages([hp ? t('wildShape.transformedTemp', { name: b.name, hp }) : t('wildShape.transformed', { name: b.name })]);
  };

  const header = (
    <View style={{ gap: Space.md, paddingBottom: Space.md }}>
      {active ? (
        <Card title={t('wildShape.active', { name: active.name })}>
          {activeBeast ? (
            <T kind="muted">{`${t('wildShape.ac')} ${active.stats?.ac ?? activeBeast.ac} · ${t('wildShape.hp')} ${activeBeast.hp} · ${beastSpeeds(activeBeast)}`}</T>
          ) : null}
          {active.formHp ? (
            <Row style={{ justifyContent: 'space-between' }}>
              <T>{`${t('wildShape.formHp')} ${active.formHp.current}/${active.formHp.max}`}</T>
              <Stepper label={t('wildShape.formHp')} value={active.formHp.current} min={0} max={active.formHp.max} onChange={(v) => void update(setFormHp(ch, v))} />
            </Row>
          ) : (
            <T kind="muted">{t('wildShape.keep')}</T>
          )}
          {active.stats ? <T kind="muted">{t(active.how === 'polymorph' ? 'wildShape.sheetUsesAll' : 'wildShape.sheetUses')}</T> : null}
          {activeBeast ? <BeastStats beast={activeBeast} /> : null}
          <Button
            kind="secondary"
            label={t('wildShape.revert')}
            onPress={() => {
              const lose = rules.wildShapeTempHpEnds && !!active.tempHp;
              void update(revertShape(ch, rules.wildShapeTempHpEnds));
              setMessages([t('wildShape.reverted'), lose ? t('wildShape.tempLost') : '' ].filter(Boolean));
            }}
          />
        </Card>
      ) : null}

      <SegmentedTabs
        tabs={[
          { key: 'wildShape', label: t('wildShape.wildShape') },
          { key: 'polymorph', label: t('wildShape.polymorph') },
          { key: 'truePolymorph', label: t('wildShape.truePolymorph') },
        ]}
        value={activeMode}
        onChange={setMode}
      />

      {activeMode === 'wildShape' ? (
        limits ? (
          <View style={[styles.limits, { borderColor: c.accent, backgroundColor: c.surface }]}>
            <Text style={{ color: c.text, fontWeight: '800' }}>
              {[t('wildShape.limits', { level: limits.druidLevel, cr: formatCr(limits.maxCr) }), !limits.fly ? t('wildShape.noFly') : '', !limits.swim ? t('wildShape.noSwim') : '']
                .filter(Boolean)
                .join(', ')}
            </Text>
            <Text style={{ color: c.muted }}>
              {[
                limits.knownForms !== undefined ? t('wildShape.knownCount', { count: known.size, max: limits.knownForms }) : '',
                uses ? t('wildShape.usesLeft', uses) : limits.unlimited ? t('wildShape.unlimited') : '',
                limits.tempHp ? t('wildShape.tempHp', { hp: limits.tempHp }) : '',
                limits.acFloor ? t('wildShape.acFloor', { ac: limits.acFloor }) : '',
                t('wildShape.lasts', { hours: limits.hours }),
              ]
                .filter(Boolean)
                .join(' · ')}
            </Text>
            {limits.knownForms !== undefined ? <Text style={{ color: c.muted }}>{t('wildShape.swapRule')}</Text> : null}
            {limits.replacesHp ? <Text style={{ color: c.muted }}>{t('wildShape.replacesHp')}</Text> : null}
            {limits.tempHp ? (
              campaign?.modules.includes(WILD_SHAPE_TEMP_ENDS.id) ? (
                <Text style={{ color: c.muted }}>{t('wildShape.campaignRule')}</Text>
              ) : (
                <SwitchRow
                  label={t(WILD_SHAPE_TEMP_ENDS.nameKey)}
                  value={!!ch.ruleOptions?.includes(WILD_SHAPE_TEMP_ENDS.id)}
                  onChange={(on) => void update({ ...ch, ruleOptions: on ? [...(ch.ruleOptions ?? []), WILD_SHAPE_TEMP_ENDS.id] : (ch.ruleOptions ?? []).filter((x) => x !== WILD_SHAPE_TEMP_ENDS.id) })}
                />
              )
            ) : null}
          </View>
        ) : (
          <T kind="muted">{t('wildShape.notDruid')}</T>
        )
      ) : (
        <Row style={{ justifyContent: 'space-between' }}>
          <T>{t('wildShape.targetLevel')}</T>
          <Stepper label={t('wildShape.targetLevel')} value={targetLevel} min={0} max={30} onChange={setTarget} />
        </Row>
      )}

      <Field label={t('wildShape.search')} value={query} onChangeText={setQuery} autoCorrect={false} />
      <Row>
        {activeMode === 'wildShape' && limits?.knownForms !== undefined ? <Chip label={t('wildShape.known')} selected={filters.known} onPress={() => toggle('known')} /> : null}
        <Chip label={t('wildShape.swim')} selected={filters.swim} onPress={() => toggle('swim')} />
        <Chip label={t('wildShape.fly')} selected={filters.fly} onPress={() => toggle('fly')} />
        <Chip label={t('wildShape.climb')} selected={filters.climb} onPress={() => toggle('climb')} />
        <Chip label={t('wildShape.showAll')} selected={filters.all} onPress={() => toggle('all')} />
      </Row>
      {rows.length === 0 ? <T kind="muted">{t('wildShape.none')}</T> : null}
    </View>
  );

  return (
    <SafeAreaView edges={['left', 'right', 'bottom']} style={{ flex: 1, backgroundColor: c.background }}>
      <Stack.Screen options={{ title: t('wildShape.title') }} />
      <FlatList
        data={rows}
        keyExtractor={(r) => r.beast.id}
        ListHeaderComponent={header}
        keyboardShouldPersistTaps="handled"
        initialNumToRender={14}
        windowSize={7}
        contentContainerStyle={{ padding: Space.lg, paddingBottom: Space.xxl }}
        ItemSeparatorComponent={() => <View style={{ height: Space.xs }} />}
        renderItem={({ item }) => {
          const b = item.beast;
          const expanded = open === b.id;
          const blocked = item.problems.length > 0;
          const canLearn = activeMode === 'wildShape' && limits?.knownForms !== undefined;
          const mustKnow = canLearn && !item.known;
          return (
            <View style={[styles.row, { borderColor: item.known ? c.accent : c.border, backgroundColor: expanded ? c.surfaceAlt : c.surface, opacity: blocked ? 0.6 : 1 }]}>
              <Pressable accessibilityRole="button" accessibilityState={{ expanded }} onPress={() => setOpen(expanded ? undefined : b.id)} style={styles.rowHead}>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text numberOfLines={1} style={{ color: c.text, fontWeight: '700', fontSize: 16 }}>
                    {item.known ? '★ ' : ''}
                    {b.name}
                  </Text>
                  <Text numberOfLines={1} style={{ color: blocked ? c.danger : c.muted, fontSize: 12 }}>
                    {blocked ? item.problems.map((p) => t(PROBLEM_KEY[p])).join(' · ') : `${t(`wildShape.sizes.${b.size}`)} · ${beastSpeeds(b)}`}
                  </Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={{ color: c.accent, fontWeight: '800' }}>{t('wildShape.cr', { cr: formatCr(b.cr) })}</Text>
                  <Text style={{ color: c.muted, fontSize: 12, fontVariant: ['tabular-nums'] }}>{`${t('wildShape.ac')} ${b.ac} · ${t('wildShape.hp')} ${b.hp}`}</Text>
                </View>
              </Pressable>
              {expanded ? (
                <View style={{ padding: Space.sm, gap: Space.sm }}>
                  <BeastStats beast={b} />
                  <Row>
                    {canLearn ? (
                      <Button
                        kind="secondary"
                        label={item.known ? t('wildShape.forget') : t('wildShape.learn')}
                        onPress={() => {
                          if (!item.known && known.size >= (limits?.knownForms ?? Infinity)) {
                            setMessages([t('wildShape.knownFull')]);
                            return;
                          }
                          if (item.known && forgetNeedsRest(ch, b.id, limits!)) {
                            showAlert(t('wildShape.swapTitle'), t('wildShape.swapAsk', { name: b.name }), [
                              { text: t('common.cancel'), style: 'cancel' },
                              { text: t('wildShape.swapAnyway'), style: 'destructive', onPress: () => void update(toggleKnownForm(ch, b.id, limits!)) },
                            ]);
                            return;
                          }
                          void update(toggleKnownForm(ch, b.id, limits!));
                        }}
                      />
                    ) : null}
                    <Button label={t('wildShape.transform')} disabled={blocked || mustKnow} onPress={() => change(b)} />
                  </Row>
                </View>
              ) : null}
            </View>
          );
        }}
      />
      <Toast messages={messages} onHide={hide} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  limits: { borderWidth: 1.5, borderRadius: Radius.md, padding: Space.md, gap: Space.xs },
  row: { borderWidth: 1, borderRadius: Radius.md, overflow: 'hidden' },
  rowHead: { flexDirection: 'row', alignItems: 'center', gap: Space.sm, minHeight: 56, paddingHorizontal: Space.md, paddingVertical: Space.sm },
});

export { ErrorBoundary } from '@/ui/ErrorScreen';
