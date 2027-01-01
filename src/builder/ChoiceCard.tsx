/** One builder choice: its picks as chips, and a picker (inline chips, or a searchable panel for long lists). */
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { useI18n } from '@/i18n';
import { togglePick, type ChoiceNote, type Library, type ResolvedChoice } from '@/rules/builder';
import { matchesSpellFilter, sortSpells, type SpellFilter } from '@/rules/spellInfo';
import { booksOf, SpellFilterBar } from '@/sheet/SpellFilterBar';
import { Button, Chip, Field, Panel, Row, T } from '@/ui/kit';
import { Radius, Space, useColors } from '@/ui/theme';

import { choiceTitle, valueDetail, valueLabel } from './labels';
import { TagLine } from './TagLine';

/** Name of a content source (pack id), for messages. */
export function sourceName(lib: Library, id: string): string {
  return lib.packs.find((p) => p.id === id)?.name ?? id;
}

/** The text of a heads-up about one value of a choice. */
export function noteText(note: ChoiceNote, lib: Library, t: ReturnType<typeof useI18n>['t']): string {
  if (note.kind === 'alreadyHave') return t('builder.notes.alreadyHave', { from: note.from });
  if (note.kind === 'notTrained') return t('builder.notes.notTrained');
  if (note.kind === 'otherVersion') return note.from ? t('versions.haveFrom', { name: note.name, from: note.from }) : t('versions.have', { name: note.name });
  if (note.kind === 'olderVersion') return t('versions.older', { name: note.name });
  return t('builder.notes.sourceOff', { source: sourceName(lib, note.source) });
}

/** Kinds that read better as a list with descriptions than as chips. */
const LIST_KINDS = new Set(['cantrip', 'spell', 'feat', 'option']);

export function ChoiceCard({ choice, lib, onChange }: { choice: ResolvedChoice; lib: Library; onChange: (key: string, picks: string[]) => void }) {
  const { t, language } = useI18n();
  const c = useColors();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const { def, picks, available, remaining, notes } = choice;
  const label = (v: string) => valueLabel(def, v, lib, t, language);
  const asList = LIST_KINDS.has(def.kind) || available.length > 14;
  const repeat = def.kind === 'ability' && def.allowRepeat;
  const done = remaining === 0;

  const [filter, setFilter] = useState<SpellFilter>({});
  const [level, setLevel] = useState<number>();
  const [more, setMore] = useState<string>();
  const spellKind = def.kind === 'cantrip' || def.kind === 'spell';
  const spellDefs = spellKind ? available.map((v) => lib.spells[v]).filter((s) => !!s) : [];
  const levels = [...new Set(spellDefs.map((s) => s.level))].sort((a, b) => a - b);

  const q = query.trim().toLocaleLowerCase(language);
  const matching = available.filter((v) => {
    if (q && !label(v).toLocaleLowerCase(language).includes(q)) return false;
    const s = spellKind ? lib.spells[v] : undefined;
    if (s && level !== undefined && s.level !== level) return false;
    if (s && !matchesSpellFilter(s, filter)) return false;
    return true;
  });
  // Spells in the chosen order (level, then A–Z by default); other choices keep their own order.
  const shown = spellKind
    ? sortSpells(matching, (v) => { const s = lib.spells[v]; return s && { name: label(v), level: s.level, school: s.school, ritual: s.ritual, concentration: s.concentration }; }, filter.sort, language)
    : matching;

  return (
    <View style={{ gap: Space.sm, padding: Space.md, borderRadius: Radius.md, borderWidth: 1, borderColor: done ? c.border : c.accent, backgroundColor: c.background }}>
      <Row style={{ justifyContent: 'space-between', flexWrap: 'nowrap' }}>
        <T style={{ fontWeight: '700', flexShrink: 1 }}>{choiceTitle(def, t, language, choice.owner)}</T>
        <T kind="label" style={{ color: done ? c.success : c.accent }}>
          {done ? `✓ ${t('builder.complete')}` : t('builder.left', { count: remaining })}
        </T>
      </Row>

      {[...new Set(picks)]
        .filter((p) => notes[p])
        .map((p) => (
          <T key={`note-${p}`} style={{ color: c.danger }}>
            ⚠ {label(p)}: {noteText(notes[p], lib, t)}
          </T>
        ))}

      {asList ? (
        <>
          {picks.length ? (
            <Row>
              {picks.map((p, i) => (
                <Chip key={`${p}-${i}`} label={`${label(p)} ✕`} selected onPress={() => onChange(choice.key, picks.filter((_, j) => j !== i))} />
              ))}
            </Row>
          ) : null}
          <Button kind={done ? 'secondary' : 'primary'} label={done ? t('builder.change') : t('builder.choose')} onPress={() => setOpen(true)} />
        </>
      ) : (
        <>
          <Row>
            {available.map((v) => (
              <Chip key={v} label={notes[v] ? `⚠ ${label(v)}` : label(v)} selected={!repeat && picks.includes(v)} onPress={() => onChange(choice.key, togglePick(choice, v))} />
            ))}
          </Row>
          {repeat && picks.length ? (
            <Row>
              {picks.map((p, i) => (
                <Chip key={`${p}-${i}`} label={`+${def.amount ?? 1} ${label(p)} ✕`} selected onPress={() => onChange(choice.key, picks.filter((_, j) => j !== i))} />
              ))}
            </Row>
          ) : null}
          {available.length === 0 ? <T kind="muted">{t('builder.nothingAvailable')}</T> : null}
        </>
      )}

      <Panel visible={open} title={`${choiceTitle(def, t, language, choice.owner)} · ${done ? t('builder.complete') : t('builder.left', { count: remaining })}`} onClose={() => setOpen(false)}>
        {available.length > 10 ? <Field label={t('builder.search')} value={query} onChangeText={setQuery} /> : null}
        {spellKind && levels.length > 1 ? (
          <Row>
            <Chip label={t('layout.all')} selected={level === undefined} onPress={() => setLevel(undefined)} />
            {levels.map((l) => (
              <Chip key={l} label={l === 0 ? t('spells.cantrips') : String(l)} selected={level === l} onPress={() => setLevel(level === l ? undefined : l)} />
            ))}
          </Row>
        ) : null}
        {spellKind && available.length > 6 ? <SpellFilterBar filter={filter} onChange={setFilter} books={booksOf(spellDefs, lib.packs)} packs={lib.packs} /> : null}
        {spellKind && shown.length !== available.length ? <T kind="muted">{t('spells.found', { count: shown.length })}</T> : null}
        {shown.length === 0 ? <T kind="muted">{t('builder.nothingAvailable')}</T> : null}
        {shown.map((v) => {
          const selected = picks.includes(v);
          const detail = valueDetail(def, v, lib, t, language);
          return (
            <Pressable
              key={v}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: selected }}
              onPress={() => {
                const next = togglePick(choice, v);
                onChange(choice.key, next);
                if (def.count === 1 && next.length === 1) setOpen(false);
              }}
              style={({ pressed }) => ({
                gap: Space.xs,
                padding: Space.md,
                borderRadius: Radius.md,
                borderWidth: 1,
                borderColor: selected ? c.accent : c.border,
                backgroundColor: pressed ? c.surfaceAlt : c.surface,
              })}>
              <T style={{ fontWeight: '700', color: selected ? c.accent : c.text }}>
                {selected ? '✓ ' : ''}
                {label(v)}
              </T>
              <TagLine entry={def.kind === 'feat' ? lib.feats[v] : spellKind ? lib.spells[v] : undefined} lib={lib} />
              {detail?.facts ? (
                <T kind="muted" style={{ fontSize: 13 }}>
                  {detail.facts}
                </T>
              ) : null}
              {detail?.body ? (
                <>
                  <T style={{ fontSize: 13 }} numberOfLines={more === v ? undefined : 3}>
                    {detail.body}
                  </T>
                  {detail.body.length > 160 ? (
                    <Pressable accessibilityRole="button" hitSlop={8} onPress={() => setMore(more === v ? undefined : v)}>
                      <T style={{ fontSize: 13, color: c.accent, fontWeight: '600' }}>{more === v ? t('common.less') : t('common.more')}</T>
                    </Pressable>
                  ) : null}
                </>
              ) : null}
              {notes[v] ? <T style={{ fontSize: 13, color: c.danger }}>⚠ {noteText(notes[v], lib, t)}</T> : null}
            </Pressable>
          );
        })}
      </Panel>
    </View>
  );
}
