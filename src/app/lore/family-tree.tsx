/**
 * The family of the gods of Ocean Abyss as an interactive tree (the owner's own tree, rebuilt to work
 * offline): tap a god to light up their parents, spouses and children and read who they are.
 */
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { compendiumHref } from '@/builder/compendiumLink';
import { useLibrary } from '@/builder/useLibrary';
import { useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, Text, useColorScheme, useWindowDimensions, View, type ScrollViewInstance } from 'react-native';

import { OCEAN_ABYSS_TREE } from '@/content/oceanAbyssGods';
import { useI18n, type TKey } from '@/i18n';
import { BOX_H, BOX_W, boxX, boxY, dashes, relatives, segmentLit, treeSegments, treeSize, type Segment } from '@/rules';
import { Button, Card, Chip, Field, Row, Screen, T } from '@/ui/kit';
import { Radius, Space, useColors } from '@/ui/theme';

export { ErrorBoundary } from '@/ui/ErrorScreen';

const { gods, unions } = OCEAN_ABYSS_TREE;
const byId = Object.fromEntries(gods.map((g) => [g.id, g]));
const SYMBOL = { m: '♂', f: '♀', b: '⚥' } as const;
/** The owner's colours: fill and border for each house, light and dark. */
const HOUSE = {
  light: { qurtz: ['#d9f1ee', '#2f8a8a'], hist: ['#e3f0d6', '#5b8a3a'], outside: ['#ececec', '#8a8a8a'] },
  dark: { qurtz: ['#0f4650', '#6fd0c4'], hist: ['#1f4628', '#9fd17a'], outside: ['#2a3a3d', '#a0b0b2'] },
} as const;
const ACCENT = '#ff7a59';
const GENERATIONS = 6;
const ZOOMS = [0.55, 0.75, 1];

export default function FamilyTreeScreen() {
  const { t } = useI18n();
  const c = useColors();
  const scheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  const { width: screenW } = useWindowDimensions();
  const params = useLocalSearchParams<{ god?: string }>();
  const [picked, setPicked] = useState<string | undefined>(params.god && byId[params.god] ? params.god : undefined);
  const [zoom, setZoom] = useState(screenW < 700 ? 0 : 1);
  const [query, setQuery] = useState('');
  const scroller = useRef<ScrollViewInstance>(null);
  const S = ZOOMS[zoom];

  const segments = useMemo(() => treeSegments(gods, unions), []);
  const size = useMemo(() => treeSize(gods), []);
  const fam = picked ? relatives(unions, picked) : undefined;
  const family = new Set(picked && fam ? [picked, ...fam.parents, ...fam.spouses, ...fam.children] : []);

  const centre = (id: string, animated: boolean) => {
    const g = byId[id];
    if (g) scroller.current?.scrollTo({ x: Math.max(0, (boxX(g.col) + BOX_W / 2) * S - screenW / 2), animated });
  };
  const pick = (id: string) => {
    setPicked(id);
    setQuery('');
    centre(id, true);
  };
  // Opened on one god (from their compendium entry): bring them into view once the tree is laid out.
  const shown = useRef(false);

  const names = (ids: string[]) =>
    ids.length ? (
      <Row style={{ gap: Space.xs }}>
        {ids.map((id) => (
          <Chip key={id} label={byId[id].name} onPress={() => pick(id)} />
        ))}
      </Row>
    ) : (
      <T kind="muted">{t('familyTree.none')}</T>
    );

  const god = picked ? byId[picked] : undefined;
  const lib = useLibrary();
  const q = query.trim().toLowerCase();
  const matches = q ? gods.filter((g) => g.name.toLowerCase().includes(q) || g.domains.toLowerCase().includes(q)).slice(0, 8) : [];

  const line = (s: Segment, key: string, lit: boolean, dim: boolean) => {
    const w = lit ? 3 : 2;
    const horizontal = s.y1 === s.y2;
    return (
      <View
        key={key}
        pointerEvents="none"
        style={{
          position: 'absolute',
          left: Math.min(s.x1, s.x2) * S - (horizontal ? 0 : w / 2),
          top: Math.min(s.y1, s.y2) * S - (horizontal ? w / 2 : 0),
          width: horizontal ? Math.abs(s.x2 - s.x1) * S : w,
          height: horizontal ? w : Math.abs(s.y2 - s.y1) * S,
          backgroundColor: lit ? ACCENT : c.muted,
          opacity: dim ? 0.18 : 1,
        }}
      />
    );
  };

  const histLeft = boxX(5) - 18;
  const histRight = boxX(10) + BOX_W + 18;

  return (
    <Screen>
      <Stack.Screen options={{ title: t('familyTree.title') }} />
      <T kind="muted">{t('familyTree.intro')}</T>
      <Row style={{ gap: Space.sm }}>
        {(['qurtz', 'hist', 'outside'] as const).map((h) => (
          <View key={h} style={{ flexDirection: 'row', alignItems: 'center', gap: Space.xs }}>
            <View style={{ width: 22, height: 14, borderRadius: 4, borderWidth: 2, backgroundColor: HOUSE[scheme][h][0], borderColor: HOUSE[scheme][h][1] }} />
            <T>{t(`familyTree.house.${h}`)}</T>
          </View>
        ))}
      </Row>
      <T kind="muted">{t('familyTree.signs')}</T>

      <Card>
        {god && fam ? (
          <View style={{ gap: Space.sm }}>
            <T kind="big">
              {god.name} {god.sex ? SYMBOL[god.sex] : ''}
            </T>
            <T kind="muted">{god.domains}</T>
            <T>{god.note}</T>
            <T kind="label">{t('familyTree.gender')}</T>
            <T>{god.gender}</T>
            <T kind="label">{t('familyTree.parents')}</T>
            {fam.parents.length ? (
              <>
                {names(fam.parents)}
                {fam.forged ? <T kind="muted">{t('familyTree.forged')}</T> : fam.parents.length === 1 ? <T kind="muted">{t('familyTree.alone')}</T> : null}
              </>
            ) : (
              <T kind="muted">{t('familyTree.first')}</T>
            )}
            <T kind="label">{t('familyTree.marriedTo')}</T>
            {names(fam.spouses)}
            <T kind="label">{t('familyTree.children')}</T>
            {names(fam.children)}
            {lib.lore[`oa-god-${god.id}`] ? <Button label={t('familyTree.readLore', { name: god.name })} onPress={() => router.push(compendiumHref('lore', `oa-god-${god.id}`))} /> : null}
            <Button kind="secondary" label={t('familyTree.everyone')} onPress={() => setPicked(undefined)} />
          </View>
        ) : (
          <View style={{ gap: Space.xs }}>
            <T kind="big">{t('familyTree.pick')}</T>
            <T kind="muted">{t('familyTree.pickHint')}</T>
          </View>
        )}
      </Card>

      <Field label={t('familyTree.search')} value={query} onChangeText={setQuery} placeholder={t('familyTree.searchPlaceholder')} />
      {matches.length ? (
        <Row style={{ gap: Space.xs }}>
          {matches.map((g) => (
            <Chip key={g.id} label={g.name} onPress={() => pick(g.id)} />
          ))}
        </Row>
      ) : null}

      <Row style={{ gap: Space.xs, alignItems: 'center' }}>
        <Button kind="secondary" label={t('familyTree.zoomOut')} disabled={zoom === 0} onPress={() => setZoom(zoom - 1)} />
        <Button kind="secondary" label={t('familyTree.zoomIn')} disabled={zoom === ZOOMS.length - 1} onPress={() => setZoom(zoom + 1)} />
        <T kind="muted">{t('familyTree.scrollHint')}</T>
      </Row>

      <ScrollView
        ref={scroller}
        horizontal
        onLayout={() => {
          if (shown.current || !picked) return;
          shown.current = true;
          setTimeout(() => centre(picked, false), 50);
        }}
        style={{ borderRadius: Radius.md, borderWidth: 1, borderColor: c.border, backgroundColor: c.background }}>
        <View style={{ width: size.width * S, height: size.height * S }}>
          {Array.from({ length: GENERATIONS }, (_, r) => (
            <Text key={`g${r}`} style={{ position: 'absolute', left: 12 * S, top: (boxY(r) - 30) * S, color: c.muted, fontWeight: '700', fontSize: 13 * S + 2 }}>
              {t(`familyTree.generation.g${r}` as TKey)}
            </Text>
          ))}
          <View
            pointerEvents="none"
            style={{
              position: 'absolute',
              left: histLeft * S,
              top: (boxY(4) - 40) * S,
              width: (histRight - histLeft) * S,
              height: (boxY(5) + BOX_H + 20 - (boxY(4) - 40)) * S,
              borderWidth: 1.5,
              borderStyle: 'dashed',
              borderColor: HOUSE[scheme].hist[1],
              borderRadius: 14,
            }}
          />
          <Text style={{ position: 'absolute', left: (histLeft + 14) * S, top: (boxY(4) - 34) * S, color: HOUSE[scheme].hist[1], fontWeight: '700', fontSize: 14 * S + 2 }}>{t('familyTree.histFrame')}</Text>
          {segments.flatMap((s, i) => {
            const lit = !!picked && segmentLit(s, picked, family);
            const dim = !!picked && !lit;
            return (s.forged ? dashes(s) : [s]).map((d, j) => line(d, `s${i}-${j}`, lit, dim));
          })}
          {gods.map((g) => {
            const [fill, border] = HOUSE[scheme][g.group];
            const on = !picked || family.has(g.id);
            const sel = picked === g.id;
            return (
              <Pressable
                key={g.id}
                accessibilityRole="button"
                accessibilityLabel={g.name}
                accessibilityState={{ selected: sel }}
                onPress={() => pick(g.id)}
                style={{
                  position: 'absolute',
                  left: boxX(g.col) * S,
                  top: boxY(g.row) * S,
                  width: BOX_W * S,
                  height: BOX_H * S,
                  borderRadius: 10,
                  borderWidth: sel ? 4 : 2,
                  borderColor: sel ? ACCENT : border,
                  backgroundColor: fill,
                  opacity: on ? 1 : 0.3,
                  alignItems: 'center',
                  justifyContent: 'center',
                  paddingHorizontal: 4,
                }}>
                <Text numberOfLines={1} style={{ color: c.text, fontWeight: '700', fontSize: 15 * S + 1 }}>
                  {g.name}
                  {g.sex ? <Text style={{ color: c.muted, fontSize: 14 * S }}> {SYMBOL[g.sex]}</Text> : null}
                </Text>
                <Text numberOfLines={1} style={{ color: c.muted, fontSize: 12 * S + 1 }}>
                  {g.domains}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </ScrollView>
      <T kind="muted">{t('familyTree.englishNote')}</T>
    </Screen>
  );
}
