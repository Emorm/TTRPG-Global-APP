import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { ACTIVATIONS, newId, suggestedCompanions, wildShapeLimits, type Attack, type TurnNotes } from '@/rules';
import { Button, Card, CommitField, Field, Row, T } from '@/ui/kit';
import { Radius, Space, useColors } from '@/ui/theme';

import type { SheetContext } from './context';
import { EffectToggle } from './EffectToggle';

const TURN_KEYS: (keyof TurnNotes)[] = ['action', 'bonus', 'reaction', 'move'];

/** Like the Actions tab of an online sheet: attacks first, then features grouped by how they are used. */
export function ActionsTab({ ctx }: { ctx: SheetContext }) {
  const { ch, t, save } = ctx;
  const [adding, setAdding] = useState(false);
  const grouped = ACTIVATIONS.filter((a) => a !== 'always')
    .map((a) => ({ a, features: ch.features.filter((f) => f.activation === a) }))
    .filter((g) => g.features.length > 0);

  const shapes = !!wildShapeLimits(ch) || ch.spells.some((s) => /polymorph/.test(s.spellId ?? s.id));
  const companions = ch.companions ?? [];
  const showCompanions = companions.length > 0 || suggestedCompanions(ch).length > 0;

  return (
    <>
      {shapes ? <Button label={`🐾 ${t('wildShape.open')}`} onPress={() => router.push(`/character/${ch.id}/wildshape`)} /> : null}
      {showCompanions ? (
        <Button
          kind="secondary"
          label={`🦉 ${t('companions.open')}${companions.length ? ` · ${companions.map((x) => `${x.name} ${x.hp.current}/${x.hp.max}`).join(', ')}` : ''}`}
          onPress={() => router.push(`/character/${ch.id}/companions`)}
        />
      ) : null}
      <Card title={t('attacks.title')}>
        {ch.attacks.length === 0 && !adding ? <T kind="muted">{t('attacks.none')}</T> : null}
        {ch.attacks.map((a) => (
          <AttackRow key={a.id} ctx={ctx} attack={a} />
        ))}
        {adding ? (
          <AttackForm
            ctx={ctx}
            onDone={(attack) => {
              if (attack) save({ ...ch, attacks: [...ch.attacks, attack] });
              setAdding(false);
            }}
          />
        ) : (
          <>
            <T kind="muted">{t('attacks.fromWeapons')}</T>
            <Button kind="secondary" label={`+ ${t('attacks.add')}`} onPress={() => setAdding(true)} />
          </>
        )}
      </Card>

      <Card title={t('sheet.actionsByType')}>
        {grouped.length === 0 ? <T kind="muted">{t('sheet.noActionFeatures')}</T> : null}
        {grouped.map(({ a, features }) => (
          <View key={a} style={{ gap: Space.xs }}>
            <T kind="label">{t(`activations.${a}`)}</T>
            {features.map((f) => (
              <Row key={f.id} style={{ flexWrap: 'nowrap', justifyContent: 'space-between' }}>
                <T style={{ flex: 1 }}>
                  {f.name}
                  {f.uses ? ` (${f.uses.max - f.uses.used}/${f.uses.max})` : ''}
                </T>
                <EffectToggle ctx={ctx} feature={f} compact />
              </Row>
            ))}
          </View>
        ))}
      </Card>

      <Card title={t('turn.title')}>
        {TURN_KEYS.map((k) => (
          <CommitField key={k} label={`${t(`turn.${k}`)} · ${t(`turn.${k}Hint`)}`} value={ch.turnNotes[k]} multiline onCommit={(text) => save({ ...ch, turnNotes: { ...ch.turnNotes, [k]: text } })} />
        ))}
      </Card>
    </>
  );
}

function AttackRow({ ctx, attack }: { ctx: SheetContext; attack: Attack }) {
  const { ch, t, save } = ctx;
  const c = useColors();
  const [editing, setEditing] = useState(false);

  if (editing) {
    return (
      <AttackForm
        ctx={ctx}
        initial={attack}
        onDone={(next) => {
          if (next) save({ ...ch, attacks: ch.attacks.map((a) => (a.id === attack.id ? next : a)) });
          setEditing(false);
        }}
      />
    );
  }
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint={t('common.edit')}
      onPress={() => setEditing(true)}
      style={{ flexDirection: 'row', alignItems: 'center', gap: Space.sm, minHeight: 48, paddingHorizontal: Space.sm, borderRadius: Radius.md, backgroundColor: c.surfaceAlt }}>
      <View style={{ flex: 1 }}>
        <T style={{ fontWeight: '700' }}>{attack.name}</T>
        {attack.range || attack.notes ? <T kind="muted">{[attack.range, attack.notes].filter(Boolean).join(' · ')}</T> : null}
      </View>
      {attack.bonus ? <T style={{ fontWeight: '800', color: c.accent }}>{attack.bonus}</T> : null}
      {attack.damage ? <T>{attack.damage}</T> : null}
    </Pressable>
  );
}

function AttackForm({ ctx, initial, onDone }: { ctx: SheetContext; initial?: Attack; onDone: (attack?: Attack) => void }) {
  const { ch, t, save } = ctx;
  const [d, setD] = useState<Attack>(() => initial ?? { id: newId(), name: '', bonus: '', damage: '', range: '', notes: '' });
  const set = (patch: Partial<Attack>) => setD({ ...d, ...patch });

  return (
    <View style={{ gap: Space.sm }}>
      <Field label={t('attacks.name')} value={d.name} onChangeText={(name) => set({ name })} autoFocus={!initial} />
      <Field label={t('attacks.bonus')} placeholder={t('attacks.bonusPlaceholder')} value={d.bonus} onChangeText={(bonus) => set({ bonus })} />
      <Field label={t('attacks.damage')} placeholder={t('attacks.damagePlaceholder')} value={d.damage} onChangeText={(damage) => set({ damage })} />
      <Field label={t('attacks.range')} value={d.range} onChangeText={(range) => set({ range })} />
      <Field label={t('attacks.notes')} value={d.notes} onChangeText={(notes) => set({ notes })} />
      <Row>
        <Button
          label={initial ? t('common.save') : t('common.add')}
          disabled={!d.name.trim()}
          onPress={() => onDone({ ...d, name: d.name.trim(), bonus: d.bonus.trim(), damage: d.damage.trim(), range: d.range.trim(), notes: d.notes.trim() })}
        />
        <Button kind="secondary" label={t('common.cancel')} onPress={() => onDone()} />
        {initial ? (
          <Button
            kind="secondary"
            label={t('common.delete')}
            onPress={() => {
              save({ ...ch, attacks: ch.attacks.filter((a) => a.id !== initial.id) });
              onDone();
            }}
          />
        ) : null}
      </Row>
    </View>
  );
}
