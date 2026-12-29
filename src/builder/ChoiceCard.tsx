/** One builder choice: its picks as chips, and a picker (inline chips, or a searchable panel for long lists). */
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { useI18n } from '@/i18n';
import { togglePick, type ChoiceNote, type Library, type ResolvedChoice } from '@/rules/builder';
import { Button, Chip, Field, Panel, Row, T } from '@/ui/kit';
import { Radius, Space, useColors } from '@/ui/theme';

import { choiceTitle, valueDetail, valueLabel } from './labels';

/** Name of a content source (pack id), for messages. */
export function sourceName(lib: Library, id: string): string {
  return lib.packs.find((p) => p.id === id)?.name ?? id;
}

/** The text of a heads-up about one value of a choice. */
export function noteText(note: ChoiceNote, lib: Library, t: ReturnType<typeof useI18n>['t']): string {
  if (note.kind === 'alreadyHave') return t('builder.notes.alreadyHave', { from: note.from });
  if (note.kind === 'notTrained') return t('builder.notes.notTrained');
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

  const q = query.trim().toLocaleLowerCase(language);
  const shown = q ? available.filter((v) => label(v).toLocaleLowerCase(language).includes(q)) : available;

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
              {detail ? (
                <T kind="muted" style={{ fontSize: 13 }}>
                  {detail}
                </T>
              ) : null}
              {notes[v] ? <T style={{ fontSize: 13, color: c.danger }}>⚠ {noteText(notes[v], lib, t)}</T> : null}
            </Pressable>
          );
        })}
      </Panel>
    </View>
  );
}
