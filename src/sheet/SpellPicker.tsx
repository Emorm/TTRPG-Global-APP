/** Search the spell compendium and add a spell to the sheet (a scroll, a gift from the GM, a feat's spell…). */
import { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';

import { loc, spellFacts } from '@/builder/labels';
import { useI18n } from '@/i18n';
import { newId, type Character, type Spell } from '@/rules';
import { offSources, spellFields, type Library } from '@/rules/builder';
import { matchesSpellFilter, sortSpells, type SpellFilter } from '@/rules/spellInfo';
import { spellbookClass } from '@/rules/spellbook';
import { newerVersion, otherVersionOf } from '@/rules/versions';
import { Button, Card, Chip, Field, Row, T, useRevealOnMount } from '@/ui/kit';
import { Radius, Space, useColors } from '@/ui/theme';

import { booksOf, SpellFilterBar } from './SpellFilterBar';

const PAGE = 40;
const LEVELS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

export function SpellPicker({ ch, lib, onDone }: { ch: Character; lib: Library; onDone: (spell?: Spell) => void }) {
  const { t, language } = useI18n();
  const c = useColors();
  const top = useRevealOnMount();
  const [query, setQuery] = useState('');
  // A builder Wizard learns spells through the spellbook, not by adding them here.
  const bookClass = spellbookClass(ch, lib);
  const [level, setLevel] = useState<number | 'all'>('all');
  // The character's class spell lists (class ids); "all" shows every spell.
  const lists = useMemo(
    () => [...new Set((ch.classes ?? []).map((cl) => (cl.classId ? lib.classes[cl.classId]?.spellcasting?.list : undefined)).filter((x): x is string => !!x))],
    [ch.classes, lib],
  );
  const [scope, setScope] = useState<'class' | 'all'>(lists.length ? 'class' : 'all');
  const [limit, setLimit] = useState(PAGE);
  const [open, setOpen] = useState<string>();
  const [filter, setFilter] = useState<SpellFilter>({});
  const off = useMemo(() => offSources(ch.build, lib), [ch.build, lib]);
  const onSheet = new Set(ch.spells.map((s) => s.spellId).filter(Boolean));
  const owned = ch.spells.map((s) => ({ id: s.spellId, name: s.name, from: s.from }));

  const all = useMemo(
    () => Object.values(lib.spells).filter((s) => !off.includes(s.source)).sort((a, b) => a.level - b.level || a.name.localeCompare(b.name)),
    [lib, off],
  );
  const q = query.trim().toLocaleLowerCase(language);
  const matches = sortSpells(all.filter((s) => {
    if (level !== 'all' && s.level !== level) return false;
    if (scope === 'class' && !s.classes.some((x) => lists.includes(x))) return false;
    if (!matchesSpellFilter(s, filter)) return false;
    return !q || s.name.toLocaleLowerCase(language).includes(q) || (s.tr?.name ?? '').toLocaleLowerCase(language).includes(q);
  }), (s) => ({ name: language === 'tr' && s.tr?.name ? s.tr.name : s.name, level: s.level, school: s.school, ritual: s.ritual, concentration: s.concentration }), filter.sort, language);
  const reset = () => setLimit(PAGE);

  return (
    <View ref={top} collapsable={false}>
      <Card title={t('spells.fromList')}>
        <Field
          label={t('builder.search')}
          value={query}
          onChangeText={(v) => {
            setQuery(v);
            reset();
          }}
          autoFocus
        />
        {lists.length ? (
          <Row>
            <Chip label={t('spells.scopeClass')} selected={scope === 'class'} onPress={() => (setScope('class'), reset())} />
            <Chip label={t('spells.scopeAll')} selected={scope === 'all'} onPress={() => (setScope('all'), reset())} />
          </Row>
        ) : null}
        <Row>
          <Chip label={t('layout.all')} selected={level === 'all'} onPress={() => (setLevel('all'), reset())} />
          {LEVELS.map((l) => (
            <Chip key={l} label={l === 0 ? t('spells.cantrips') : String(l)} selected={level === l} onPress={() => (setLevel(l), reset())} />
          ))}
        </Row>
        <SpellFilterBar filter={filter} onChange={(f) => (setFilter(f), reset())} books={booksOf(all, lib.packs)} packs={lib.packs} />
        <T kind="muted">{t('spells.found', { count: matches.length })}</T>
        {matches.slice(0, limit).map((s) => {
          const expanded = open === s.id;
          const have = onSheet.has(s.id);
          const other = have ? undefined : otherVersionOf(s, owned);
          const newer = other ? undefined : newerVersion(s, lib.spells);
          const warning = other
            ? other.from
              ? t('versions.haveFrom', { name: other.name, from: other.from })
              : t('versions.have', { name: other.name })
            : newer
              ? t('versions.older', { name: newer.name })
              : bookClass && s.level > 0 && s.classes.includes(bookClass)
                ? t('spellbook.useBook')
                : undefined;
          return (
            <View key={s.id} style={{ borderRadius: Radius.md, backgroundColor: expanded ? c.surfaceAlt : 'transparent' }}>
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ expanded }}
                onPress={() => setOpen(expanded ? undefined : s.id)}
                style={({ pressed }) => ({ minHeight: 44, justifyContent: 'center', paddingHorizontal: Space.sm, paddingVertical: Space.xs, borderRadius: Radius.md, backgroundColor: pressed ? c.surfaceAlt : 'transparent' })}>
                <T style={{ fontWeight: '600' }}>
                  {have ? '✓ ' : warning ? '⚠ ' : ''}
                  {loc(s, language)}
                </T>
                <T kind="muted" style={{ fontSize: 13 }}>{spellFacts(s, t, lib)}</T>
              </Pressable>
              {expanded ? (
                <View style={{ gap: Space.sm, padding: Space.sm }}>
                  <T>{language === 'tr' && s.tr?.text ? s.tr.text : s.text}</T>
                  {have ? <T kind="muted">{t('spells.alreadyOnSheet')}</T> : null}
                  {warning ? <T style={{ color: c.danger }}>⚠ {warning}</T> : null}
                  <Button
                    label={t('common.add')}
                    onPress={() => {
                      const onList = s.classes.find((x) => lists.includes(x));
                      const classId = onList ? (ch.classes ?? []).find((cl) => cl.classId && lib.classes[cl.classId]?.spellcasting?.list === onList)?.classId : undefined;
                      onDone({ ...spellFields(s), id: newId(), prepared: true, origin: classId ? 'class' : undefined, classId });
                    }}
                  />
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
