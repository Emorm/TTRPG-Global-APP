/** Form pieces for the content editor. Text fields keep their own text so typing never lags. */
import { useMemo, useState, type ReactNode } from 'react';
import { Pressable, View } from 'react-native';

import type { Library } from '@/rules/builder';
import { useI18n } from '@/i18n';
import { Chip, Field, MenuRow, Panel, Row, T } from '@/ui/kit';
import { Radius, Space, useColors } from '@/ui/theme';
import { loc } from '@/builder/labels';

/**
 * A text field that reports every change. Uncontrolled, so re-renders never fight fast typing;
 * remount it with a new `key` to show a different value.
 */
export function TextBox({
  label,
  value,
  onChange,
  multiline,
  placeholder,
  hint,
}: {
  label: string;
  value: string | undefined;
  onChange: (text: string) => void;
  multiline?: boolean;
  placeholder?: string;
  hint?: string;
}) {
  return (
    <View style={{ gap: Space.xs }}>
      <Field
        label={label}
        defaultValue={value ?? ''}
        placeholder={placeholder}
        multiline={multiline}
        onChangeText={onChange}
        style={multiline ? { minHeight: 88, textAlignVertical: 'top', paddingTop: Space.sm } : undefined}
      />
      {hint ? <T kind="muted">{hint}</T> : null}
    </View>
  );
}

/** Whole-number field (empty = undefined); uncontrolled like TextBox. */
export function NumberBox({ label, value, onChange, hint }: { label: string; value: number | undefined; onChange: (v: number | undefined) => void; hint?: string }) {
  return (
    <View style={{ gap: Space.xs }}>
      <Field
        label={label}
        keyboardType="number-pad"
        defaultValue={value === undefined ? '' : String(value)}
        onChangeText={(v) => {
          const digits = v.replace(/[^0-9]/g, '');
          onChange(digits === '' ? undefined : Number(digits));
        }}
      />
      {hint ? <T kind="muted">{hint}</T> : null}
    </View>
  );
}

/** Chips for picking any number of values (or exactly one with `single`). */
export function ChipPicker<V extends string>({
  label,
  values,
  selected,
  onChange,
  labelOf,
  single,
  hint,
}: {
  label?: string;
  values: readonly V[];
  selected: readonly V[];
  onChange: (next: V[]) => void;
  labelOf: (v: V) => string;
  single?: boolean;
  hint?: string;
}) {
  return (
    <View style={{ gap: Space.xs }}>
      {label ? <T kind="label">{label}</T> : null}
      <Row>
        {values.map((v) => {
          const on = selected.includes(v);
          return (
            <Chip
              key={v}
              label={labelOf(v)}
              selected={on}
              onPress={() => onChange(single ? [v] : on ? selected.filter((x) => x !== v) : [...selected, v])}
            />
          );
        })}
      </Row>
      {hint ? <T kind="muted">{hint}</T> : null}
    </View>
  );
}

/** A bordered block with a title row that opens and closes. */
export function Fold({ title, detail, children, initiallyOpen = false, right }: { title: string; detail?: string; children: ReactNode; initiallyOpen?: boolean; right?: ReactNode }) {
  const c = useColors();
  const [open, setOpen] = useState(initiallyOpen);
  return (
    <View style={{ borderWidth: 1, borderColor: c.border, borderRadius: Radius.md, backgroundColor: c.background }}>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} onPress={() => setOpen(!open)} style={{ padding: Space.md, flexDirection: 'row', alignItems: 'center', gap: Space.sm }}>
        <View style={{ flex: 1 }}>
          <T style={{ fontWeight: '700' }}>{title}</T>
          {detail ? <T kind="muted">{detail}</T> : null}
        </View>
        {right}
        <T kind="muted">{open ? '▾' : '▸'}</T>
      </Pressable>
      {open ? <View style={{ padding: Space.md, paddingTop: 0, gap: Space.md }}>{children}</View> : null}
    </View>
  );
}

/** Searchable list of spells; picking one calls `onPick` and closes. */
export function SpellPicker({ visible, onClose, onPick, lib, exclude }: { visible: boolean; onClose: () => void; onPick: (id: string) => void; lib: Library; exclude: string[] }) {
  const { t, language } = useI18n();
  const [query, setQuery] = useState('');
  const results = useMemo(() => {
    const q = query.trim().toLocaleLowerCase(language);
    return Object.values(lib.spells)
      .filter((s) => !exclude.includes(s.id) && (!q || loc(s, language).toLocaleLowerCase(language).includes(q) || s.name.toLowerCase().includes(q)))
      .sort((a, b) => a.level - b.level || a.name.localeCompare(b.name))
      .slice(0, 60);
  }, [lib, query, exclude, language]);
  return (
    <Panel visible={visible} title={t('content.grants.addSpell')} onClose={onClose}>
      <Field label={t('builder.search')} value={query} onChangeText={setQuery} autoCorrect={false} />
      {results.map((s) => (
        <MenuRow
          key={s.id}
          label={loc(s, language)}
          detail={s.level === 0 ? t('builder.cantrip') : t('builder.spellLevel', { level: s.level })}
          onPress={() => {
            onPick(s.id);
            onClose();
          }}
        />
      ))}
    </Panel>
  );
}
