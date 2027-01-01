/** Search the feat compendium and pick a feat to add on the sheet (a GM's reward, an Epic Boon…). */
import { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';

import { bookName } from '@/content/sources';
import { FEAT_CATEGORIES, type FeatCategory, type FeatDef } from '@/content/types';
import { loc, locText } from '@/builder/labels';
import { useI18n } from '@/i18n';
import { offSources } from '@/rules/builder';
import { newerVersion, otherVersionOf } from '@/rules/versions';
import type { Character } from '@/rules';
import type { Library } from '@/rules/builder';
import { Button, Card, Chip, Field, Row, T, useRevealOnMount } from '@/ui/kit';
import { Radius, Space, useColors } from '@/ui/theme';

const PAGE = 40;

export function FeatPicker({ ch, lib, onDone }: { ch: Character; lib: Library; onDone: (feat?: FeatDef) => void }) {
  const { t, language } = useI18n();
  const c = useColors();
  const top = useRevealOnMount();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<FeatCategory | 'all'>('all');
  const [limit, setLimit] = useState(PAGE);
  const [open, setOpen] = useState<string>();
  const off = useMemo(() => offSources(ch.build, lib), [ch.build, lib]);

  const all = useMemo(() => Object.values(lib.feats).filter((f) => !off.includes(f.source)).sort((a, b) => a.name.localeCompare(b.name)), [lib, off]);
  const categories = FEAT_CATEGORIES.filter((k) => all.some((f) => f.category === k));
  const q = query.trim().toLocaleLowerCase(language);
  const matches = all.filter((f) => (category === 'all' || f.category === category) && (!q || f.name.toLocaleLowerCase(language).includes(q) || (f.tr?.name ?? '').toLocaleLowerCase(language).includes(q)));
  const source = (id: string) => bookName(lib.packs, id, 'feat');

  return (
    <View ref={top} collapsable={false}>
      <Card title={t('features.fromList')}>
        <Field
          label={t('builder.search')}
          value={query}
          onChangeText={(v) => {
            setQuery(v);
            setLimit(PAGE);
          }}
          autoFocus
        />
        <Row>
          <Chip label={t('layout.all')} selected={category === 'all'} onPress={() => (setCategory('all'), setLimit(PAGE))} />
          {categories.map((k) => (
            <Chip key={k} label={t(`content.fields.categories.${k}`)} selected={category === k} onPress={() => (setCategory(k), setLimit(PAGE))} />
          ))}
        </Row>
        <T kind="muted">{t('features.found', { count: matches.length })}</T>
        {matches.slice(0, limit).map((f) => {
          const expanded = open === f.id;
          const other = otherVersionOf(f, ch.features.map((x) => ({ name: x.name, from: x.source })));
          const newer = other ? undefined : newerVersion(f, lib.feats);
          const warning = other ? t('versions.have', { name: other.name }) : newer ? t('versions.older', { name: newer.name }) : undefined;
          return (
            <View key={f.id} style={{ borderRadius: Radius.md, backgroundColor: expanded ? c.surfaceAlt : 'transparent' }}>
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ expanded }}
                onPress={() => setOpen(expanded ? undefined : f.id)}
                style={({ pressed }) => ({ minHeight: 44, justifyContent: 'center', paddingHorizontal: Space.sm, paddingVertical: Space.xs, borderRadius: Radius.md, backgroundColor: pressed ? c.surfaceAlt : 'transparent' })}>
                <T style={{ fontWeight: '600' }}>
                  {warning ? '⚠ ' : ''}
                  {loc(f, language)}
                </T>
                <T kind="muted">{`${t(`content.fields.categories.${f.category}`)} · ${source(f.source)}`}</T>
              </Pressable>
              {expanded ? (
                <View style={{ gap: Space.sm, padding: Space.sm }}>
                  <T>{locText(f, language)}</T>
                  {warning ? <T style={{ color: c.danger }}>⚠ {warning}</T> : null}
                  <Button label={t('common.add')} onPress={() => onDone(f)} />
                </View>
              ) : null}
            </View>
          );
        })}
        <View style={{ gap: Space.sm }}>
          {matches.length > limit ? <Button kind="secondary" label={t('items.more')} onPress={() => setLimit(limit + PAGE)} /> : null}
          <Button kind="secondary" label={t('common.cancel')} onPress={() => onDone()} />
        </View>
      </Card>
    </View>
  );
}
