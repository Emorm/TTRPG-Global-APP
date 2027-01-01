/** Spell filters (casting time, Concentration, Ritual, costly materials, Verbal, book, school), folded behind one button. */
import { useState } from 'react';
import { View } from 'react-native';

import { schoolName } from '@/builder/labels';
import { bookName, spellBook } from '@/content/sources';
import type { SpellSchool } from '@/content/types';
import { useI18n } from '@/i18n';
import { filterCount, SPELL_SORTS, type CastTime, type SpellFilter } from '@/rules/spellInfo';
import { Button, Chip, Row, T } from '@/ui/kit';
import { Space } from '@/ui/theme';

const TIMES: CastTime[] = ['action', 'bonus', 'reaction', 'longer'];
const SCHOOLS: SpellSchool[] = ['abjuration', 'conjuration', 'divination', 'enchantment', 'evocation', 'illusion', 'necromancy', 'transmutation'];

export function SpellFilterBar({
  filter,
  onChange,
  books,
  packs,
}: {
  filter: SpellFilter;
  onChange: (f: SpellFilter) => void;
  /** Source ids of the spells being filtered, in the order to show them. */
  books: string[];
  packs: readonly { id: string; name: string }[];
}) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [sorting, setSorting] = useState(false);
  const count = filterCount(filter);
  const sort = filter.sort ?? 'level';
  const set = (patch: Partial<SpellFilter>) => onChange({ ...filter, ...patch });

  return (
    <View style={{ gap: Space.sm }}>
      <Row>
        <Chip label={count ? t('spells.filters.count', { count }) : t('spells.filters.title')} selected={open || count > 0} onPress={() => setOpen(!open)} />
        <Chip label={t('spells.sort.title', { by: t(`spells.sort.${sort}`) })} selected={sorting || sort !== 'level'} onPress={() => setSorting(!sorting)} />
        {count ? <Chip label={`${t('spells.filters.clear')} ✕`} selected={false} onPress={() => onChange({ sort: filter.sort })} /> : null}
      </Row>
      {sorting ? (
        <Row>
          {SPELL_SORTS.map((x) => (
            <Chip key={x} label={t(`spells.sort.${x}`)} selected={sort === x} onPress={() => (set({ sort: x === 'level' ? undefined : x }), setSorting(false))} />
          ))}
        </Row>
      ) : null}
      {open ? (
        <View style={{ gap: Space.sm }}>
          <T kind="label">{t('spells.filters.time')}</T>
          <Row>
            <Chip label={t('spells.filters.any')} selected={!filter.time} onPress={() => set({ time: undefined })} />
            {TIMES.map((x) => (
              <Chip key={x} label={x === 'longer' ? t('spells.filters.longer') : t(`activations.${x}`)} selected={filter.time === x} onPress={() => set({ time: filter.time === x ? undefined : x })} />
            ))}
          </Row>
          <Row>
            <Chip label={t('spells.filters.conc')} selected={filter.concentration === true} onPress={() => set({ concentration: filter.concentration === true ? undefined : true })} />
            <Chip label={t('spells.filters.concNo')} selected={filter.concentration === false} onPress={() => set({ concentration: filter.concentration === false ? undefined : false })} />
            <Chip label={t('spells.filters.ritual')} selected={!!filter.ritual} onPress={() => set({ ritual: filter.ritual ? undefined : true })} />
            <Chip label={t('spells.filters.noCost')} selected={!!filter.noCost} onPress={() => set({ noCost: filter.noCost ? undefined : true })} />
            <Chip label={t('spells.filters.noVerbal')} selected={!!filter.noVerbal} onPress={() => set({ noVerbal: filter.noVerbal ? undefined : true })} />
          </Row>
          <T kind="label">{t('spells.filters.school')}</T>
          <Row>
            <Chip label={t('spells.filters.any')} selected={!filter.school} onPress={() => set({ school: undefined })} />
            {SCHOOLS.map((x) => (
              <Chip key={x} label={schoolName(x, t)} selected={filter.school === x} onPress={() => set({ school: filter.school === x ? undefined : x })} />
            ))}
          </Row>
          {books.length > 1 ? (
            <>
              <T kind="label">{t('spells.filters.book')}</T>
              <Row>
                <Chip label={t('spells.filters.any')} selected={!filter.book} onPress={() => set({ book: undefined })} />
                {books.map((b) => (
                  <Chip key={b} label={bookName(packs, b, 'spell')} selected={filter.book === b} onPress={() => set({ book: filter.book === b ? undefined : b })} />
                ))}
              </Row>
            </>
          ) : null}
          <Button kind="secondary" label={t('builder.groupHide')} onPress={() => setOpen(false)} />
        </View>
      ) : null}
    </View>
  );
}

/** Books of these spells, in the library's order. */
export function booksOf(spells: { source: string }[], packs: readonly { id: string }[]): string[] {
  const order = packs.map((p) => p.id);
  return [...new Set(spells.map((s) => spellBook(s.source)))].sort((a, b) => (order.indexOf(a) + 1 || 999) - (order.indexOf(b) + 1 || 999));
}
