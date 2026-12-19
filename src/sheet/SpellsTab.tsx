import { useState } from 'react';
import { Pressable, View } from 'react-native';

import {
  castOptions,
  newId,
  pactSlots,
  pactSlotsAvailable,
  setPactSlotsUsed,
  setSlotsUsed,
  slotsAvailable,
  spellSlots,
  spendSlot,
  type Spell,
} from '@/rules';
import { Button, Card, Chip, Field, PipButtons, Row, SwitchRow, T } from '@/ui/kit';
import { Radius, Space, useColors } from '@/ui/theme';

import type { SheetContext } from './context';

const LEVELS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

export function SpellsTab({ ctx }: { ctx: SheetContext }) {
  const { ch, t, save } = ctx;
  const slots = spellSlots(ch);
  const pact = pactSlots(ch);
  const [adding, setAdding] = useState(false);
  const levels = LEVELS.filter((l) => ch.spells.some((s) => s.level === l));
  const preparedCount = ch.spells.filter((s) => s.level > 0 && s.prepared && !s.alwaysPrepared).length;

  return (
    <>
      {slots.length > 0 || pact.count > 0 ? (
        <Card title={t('spells.slots')}>
          {slots.map((max, i) => (
            <Row key={i} style={{ justifyContent: 'space-between' }}>
              <T>{t('spells.levelN', { level: i + 1 })}</T>
              <PipButtons
                label={t('spells.levelN', { level: i + 1 })}
                total={max}
                available={slotsAvailable(ch, i + 1)}
                onChange={(available) => save(setSlotsUsed(ch, i + 1, max - available))}
              />
            </Row>
          ))}
          {pact.count > 0 ? (
            <Row style={{ justifyContent: 'space-between' }}>
              <T>{t('spells.pactSlots', { level: pact.level })}</T>
              <PipButtons
                label={t('spells.pactSlots', { level: pact.level })}
                total={pact.count}
                available={pactSlotsAvailable(ch)}
                onChange={(available) => save(setPactSlotsUsed(ch, pact.count - available))}
              />
            </Row>
          ) : null}
        </Card>
      ) : null}

      {adding ? (
        <SpellForm
          ctx={ctx}
          onDone={(spell) => {
            if (spell) save({ ...ch, spells: [...ch.spells, spell] });
            setAdding(false);
          }}
        />
      ) : (
        <Button label={`+ ${t('spells.addSpell')}`} onPress={() => setAdding(true)} />
      )}

      {ch.spells.length === 0 ? <T kind="muted">{t('spells.noSpells')}</T> : <T kind="muted">{t('spells.preparedCount', { count: preparedCount })}</T>}

      {levels.map((level) => (
        <Card key={level} title={level === 0 ? t('spells.cantrips') : t('spells.levelN', { level })}>
          {ch.spells
            .filter((s) => s.level === level)
            .sort((a, b) => a.name.localeCompare(b.name))
            .map((spell) => (
              <SpellRow key={spell.id} ctx={ctx} spell={spell} />
            ))}
        </Card>
      ))}
    </>
  );
}

function SpellRow({ ctx, spell }: { ctx: SheetContext; spell: Spell }) {
  const { ch, t, save, report } = ctx;
  const c = useColors();
  const [open, setOpen] = useState(false);
  const options = castOptions(ch, spell.level);
  const tags = [spell.concentration ? 'C' : '', spell.ritual ? 'R' : ''].filter(Boolean).join(' ');

  const updateSpell = (patch: Partial<Spell>) =>
    save({ ...ch, spells: ch.spells.map((s) => (s.id === spell.id ? { ...s, ...patch } : s)) });

  return (
    <View style={{ borderRadius: Radius.md, backgroundColor: open ? c.surfaceAlt : 'transparent' }}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen(!open)}
        style={{ flexDirection: 'row', alignItems: 'center', gap: Space.sm, minHeight: 44, paddingHorizontal: Space.sm }}>
        {spell.level > 0 ? (
          <T style={{ color: spell.prepared || spell.alwaysPrepared ? c.accent : c.muted, width: 20 }}>{spell.prepared || spell.alwaysPrepared ? '●' : '○'}</T>
        ) : null}
        <T style={{ flex: 1, fontWeight: '600' }}>{spell.name}</T>
        {tags ? <T kind="muted">{tags}</T> : null}
      </Pressable>
      {open ? (
        <View style={{ padding: Space.sm, gap: Space.sm }}>
          {spell.notes ? <T kind="muted">{spell.notes}</T> : null}
          {spell.level === 0 ? (
            <Button label={t('spells.cast')} onPress={() => report([t('spells.castCantrip', { name: spell.name })])} />
          ) : options.length === 0 ? (
            <T style={{ color: c.danger }}>{t('spells.noSlotsLeft')}</T>
          ) : (
            <Row>
              {options.map((o) => (
                <Button
                  key={`${o.kind}-${o.level}`}
                  label={`${t('spells.cast')}: ${o.kind === 'pact' ? t('spells.castPact', { level: o.level }) : t('spells.castAt', { level: o.level })}`}
                  onPress={() => {
                    const next = spendSlot(ch, o);
                    if (next) {
                      save(next);
                      report([t('spells.castMessage', { name: spell.name, level: o.level })]);
                    }
                  }}
                />
              ))}
            </Row>
          )}
          {spell.level > 0 && !spell.alwaysPrepared ? (
            <SwitchRow label={t('spells.prepared')} value={spell.prepared} onChange={(prepared) => updateSpell({ prepared })} />
          ) : null}
          <Button
            kind="secondary"
            label={t('common.delete')}
            onPress={() => save({ ...ch, spells: ch.spells.filter((s) => s.id !== spell.id) })}
          />
        </View>
      ) : null}
    </View>
  );
}

function SpellForm({ ctx, onDone }: { ctx: SheetContext; onDone: (spell?: Spell) => void }) {
  const { t } = ctx;
  const [name, setName] = useState('');
  const [level, setLevel] = useState(1);
  const [concentration, setConcentration] = useState(false);
  const [ritual, setRitual] = useState(false);
  const [notes, setNotes] = useState('');

  return (
    <Card title={t('spells.addSpell')}>
      <Field label={t('spells.name')} value={name} onChangeText={setName} autoFocus />
      <T kind="label">{t('spells.spellLevel')}</T>
      <Row>
        {LEVELS.map((l) => (
          <Chip key={l} label={l === 0 ? t('spells.cantrips') : String(l)} selected={level === l} onPress={() => setLevel(l)} />
        ))}
      </Row>
      <SwitchRow label={t('spells.concentration')} value={concentration} onChange={setConcentration} />
      <SwitchRow label={t('spells.ritual')} value={ritual} onChange={setRitual} />
      <Field label={t('spells.notes')} value={notes} onChangeText={setNotes} multiline style={{ minHeight: 80, textAlignVertical: 'top', paddingTop: Space.sm }} />
      <Row>
        <Button
          label={t('common.add')}
          disabled={!name.trim()}
          onPress={() => onDone({ id: newId(), name: name.trim(), level, prepared: true, concentration, ritual, notes: notes.trim() })}
        />
        <Button kind="secondary" label={t('common.cancel')} onPress={() => onDone()} />
      </Row>
    </Card>
  );
}
