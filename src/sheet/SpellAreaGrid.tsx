/**
 * A small battle map under a spell: the 5-foot squares its area covers (Burning Hands' Cone, Holy Nova's
 * Emanation…), who stands in them, and the table rules worth knowing before rolling damage. Squares are
 * plain views, so it works the same on phones and on the web.
 */
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View, type GestureResponderEvent } from 'react-native';

import { areaGrid, areaSquares, DIRECTIONS, type AreaPlacement, type ConeStart, type SpellArea } from '@/rules';
import { Chip, Row, T } from '@/ui/kit';
import { Radius, Space, useColors } from '@/ui/theme';

import type { SheetContext } from './context';

const N = 13;
const FOES = ['5,3', '7,4', '8,2', '10,3', '11,1', '3,6', '9,6', '6,10'];
const PALS = ['4,7', '8,5'];
/** The aim pad, laid out like the arrows on a keyboard: [direction index, arrow]. */
const PAD: ([number, string] | null)[] = [[4, '↖'], [1, '↑'], [5, '↗'], [0, '←'], null, [3, '→'], [6, '↙'], [2, '↓'], [7, '↘']];

const lim = (v: number, max: number) => Math.max(0, Math.min(max, v));

export function SpellAreaGrid({ ctx, area }: { ctx: SheetContext; area: SpellArea }) {
  const { t } = ctx;
  const c = useColors();
  const round = area.shape === 'sphere' || area.shape === 'cylinder';
  const [width, setWidth] = useState(0);
  const [p, setP] = useState<AreaPlacement>(() => ({
    shape: area.shape,
    size: area.size,
    width: area.width,
    dir: 1,
    lean: 1,
    cone: 'even',
    you: [6, 6],
    // A small Sphere sits off to one side among the enemies; a big one in the middle of the map.
    centre: area.size <= 20 ? [9, 4] : [7, 7],
  }));
  const grid = useMemo(() => areaGrid(p, N), [p]);
  const cell = width ? Math.floor(width / N) : 0;
  const squares = p.size / 5;
  const diagonal = p.dir > 3;

  const who = (x: number, y: number) => {
    const k = `${x},${y}`;
    return x === p.you[0] && y === p.you[1] ? 'you' : FOES.includes(k) ? 'enemy' : PALS.includes(k) ? 'ally' : '';
  };
  let hit = 0;
  let enemies = 0;
  let allies = 0;
  let me = false;
  grid.forEach((row, y) =>
    row.forEach((on, x) => {
      if (!on) return;
      hit++;
      const w = who(x, y);
      if (w === 'enemy') enemies++;
      if (w === 'ally') allies++;
      if (w === 'you') me = true;
    }),
  );

  const free = (q: [number, number]) => !FOES.includes(q.join()) && !PALS.includes(q.join());
  const step = (i: number) => {
    const [a, b] = DIRECTIONS[i];
    if (round) setP({ ...p, centre: [lim(p.centre[0] + a, N), lim(p.centre[1] + b, N)] });
    else if (p.shape === 'emanation') {
      const q: [number, number] = [lim(p.you[0] + a, N - 1), lim(p.you[1] + b, N - 1)];
      if (free(q)) setP({ ...p, you: q });
    } else setP({ ...p, dir: i });
  };
  const tap = (x: number, y: number, e: GestureResponderEvent) => {
    if (round) {
      // The nearest corner of the tapped square.
      const fx = cell ? e.nativeEvent.locationX / cell : 0.5;
      const fy = cell ? e.nativeEvent.locationY / cell : 0.5;
      setP({ ...p, centre: [lim(x + Math.round(fx), N), lim(y + Math.round(fy), N)] });
    } else if (p.shape === 'emanation') {
      if (free([x, y])) setP({ ...p, you: [x, y] });
    } else {
      const dx = x - p.you[0];
      const dy = y - p.you[1];
      if (!dx && !dy) return;
      const k = [3, 7, 2, 6, 0, 4, 1, 5][(Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) + 8) % 8];
      setP({ ...p, dir: k });
    }
  };

  const showSwap = !diagonal && ((p.shape === 'cone' && p.cone !== 'even' && (squares > 1 || p.cone === 'half')) || (p.shape === 'cube' && squares % 2 === 0) || (p.shape === 'line' && Math.round((p.width ?? 5) / 5) % 2 === 0));
  const moveLabel = round ? t('area.moveCentre') : p.shape === 'emanation' ? t('area.moveYou') : t('area.aim');
  const rule = t(`area.rules.${p.shape}`) + (p.shape !== 'cone' ? '' : ` ${t(`area.coneRules.${p.cone === 'quick' ? 'quick' : diagonal ? 'diagonal' : p.cone}`)}`);
  const across = areaSquares(area);

  return (
    <View style={{ gap: Space.sm }}>
      <T style={{ fontWeight: '800' }}>{t('area.title')}</T>
      <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={{ width: '100%', maxWidth: 420 }}>
        {cell ? (
          <View style={{ width: cell * N, borderWidth: 1, borderColor: c.border }}>
            {grid.map((row, y) => (
              <View key={y} style={{ flexDirection: 'row' }}>
                {row.map((on, x) => {
                  const w = who(x, y);
                  const label = [t('area.cell', { x: x + 1, y: y + 1 }), on ? t('area.cellHit') : '', w ? t(`area.cell${w === 'you' ? 'You' : w === 'ally' ? 'Ally' : 'Enemy'}`) : ''].filter(Boolean).join(', ');
                  return (
                    <Pressable
                      key={x}
                      accessibilityRole="button"
                      accessibilityLabel={label}
                      onPress={(e) => tap(x, y, e)}
                      style={[styles.cell, { width: cell, height: cell, backgroundColor: on ? c.hlDamage : c.surfaceAlt, borderColor: c.border }]}
                    >
                      {w ? (
                        <View
                          style={[
                            styles.token,
                            {
                              width: cell - 6,
                              height: cell - 6,
                              borderRadius: w === 'enemy' ? 3 : Radius.pill,
                              transform: w === 'enemy' ? [{ rotate: '45deg' }, { scale: 0.75 }] : undefined,
                              backgroundColor: w === 'enemy' ? c.danger : w === 'ally' ? c.accent : c.text,
                              borderColor: on ? '#FFFFFF' : c.surface,
                              borderWidth: on ? 3 : 1,
                              opacity: on || w === 'you' ? 1 : 0.6,
                            },
                          ]}
                        >
                          <Text style={{ color: w === 'you' ? c.surface : '#FFFFFF', fontWeight: '800', fontSize: Math.max(9, cell * 0.42), transform: w === 'enemy' ? [{ rotate: '-45deg' }, { scale: 1.33 }] : undefined }}>
                            {t(`area.${w}`)}
                          </Text>
                        </View>
                      ) : null}
                    </Pressable>
                  );
                })}
              </View>
            ))}
          </View>
        ) : null}
      </View>
      <T kind="muted" style={{ fontSize: 13 }}>{t('area.key')}</T>
      <T style={{ fontWeight: '700' }}>
        {t(`area.shapes.${area.shape}`)} · {t('area.size', { label: t(`area.sizeLabels.${area.shape}`), feet: area.size, squares })}
        {area.shape === 'line' && area.width ? ` · ${t('area.width', { feet: area.width })}` : ''}
        {area.height ? ` · ${t('area.height', { feet: area.height })}` : ''}
      </T>
      {across > N ? <T kind="muted" style={{ fontSize: 13 }}>{t('area.tooBig', { squares: across })}</T> : null}

      <T kind="muted">{moveLabel}</T>
      <Row style={{ alignItems: 'flex-start', gap: Space.md, flexWrap: 'wrap' }}>
        <View style={styles.pad}>
          {PAD.map((d, i) =>
            d ? (
              <Pressable
                key={i}
                accessibilityRole="button"
                accessibilityLabel={t(`area.dirs.d${d[0] as 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7}`)}
                accessibilityState={{ selected: !round && p.shape !== 'emanation' && p.dir === d[0] }}
                onPress={() => step(d[0])}
                style={[styles.arrow, { borderColor: c.border, backgroundColor: !round && p.shape !== 'emanation' && p.dir === d[0] ? c.hlDamage : 'transparent' }]}
              >
                <Text style={{ color: !round && p.shape !== 'emanation' && p.dir === d[0] ? '#FFFFFF' : c.text, fontSize: 18, fontWeight: '700' }}>{d[1]}</Text>
              </Pressable>
            ) : (
              <View key={i} style={styles.arrowGap} />
            ),
          )}
        </View>
        {showSwap ? <Chip label={t('area.swap')} onPress={() => setP({ ...p, lean: p.lean > 0 ? -1 : 1 })} /> : null}
      </Row>

      {p.shape === 'cone' ? (
        <>
          <T kind="muted">{t('area.coneStart')}</T>
          <Row style={{ flexWrap: 'wrap', gap: Space.sm }}>
            {(['even', 'half', 'quick'] as ConeStart[]).map((w) => (
              <Chip key={w} label={t(`area.cone${w === 'even' ? 'Even' : w === 'half' ? 'Half' : 'Quick'}`)} selected={p.cone === w} onPress={() => setP({ ...p, cone: w })} />
            ))}
          </Row>
        </>
      ) : null}

      <Text accessibilityLiveRegion="polite" style={{ color: c.text, fontWeight: '800', fontSize: 16 }}>
        {t('area.result', { squares: hit, enemies, allies })}
        {me ? ` ${t('area.resultYou')}` : ''}
      </Text>
      <T kind="muted">{rule}</T>

      <T style={{ fontWeight: '800', marginTop: Space.sm }}>{t('area.tipsTitle')}</T>
      {(['range', 'radius', 'friends', 'cover', 'half', 'once'] as const).map((k) => (
        <T key={k} kind="muted" style={{ fontSize: 13 }}>
          • {t(`area.tips.${k}`)}
        </T>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  cell: { borderWidth: StyleSheet.hairlineWidth, alignItems: 'center', justifyContent: 'center' },
  token: { alignItems: 'center', justifyContent: 'center' },
  pad: { width: 3 * 44 + 2 * 6, flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  arrow: { width: 44, height: 44, borderWidth: 2, borderRadius: Radius.sm, alignItems: 'center', justifyContent: 'center' },
  arrowGap: { width: 44, height: 44 },
});
