import { useState } from 'react';
import { Pressable, View } from 'react-native';

import {
  abilityModifier,
  castOptions,
  formatModifier,
  newId,
  ORIGINS,
  pactSlots,
  pactSlotsAvailable,
  setPactSlotsUsed,
  setSlotsUsed,
  slotsAvailable,
  spellAttackBonus,
  spellcastingAbility,
  spellSaveDC,
  spellSlots,
  spendSlot,
  type Spell,
} from '@/rules';
import { Button, Card, Chip, Field, PipButtons, Row, StatTile, SwitchRow, T } from '@/ui/kit';
import { Radius, Space, useColors } from '@/ui/theme';

import type { SheetContext } from './context';

const LEVELS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

export function SpellsTab({ ctx }: { ctx: SheetContext }) {
  const { ch, t, save } = ctx;
  const slots = spellSlots(ch);
  const pact = pactSlots(ch);
  const [adding, setAdding] = useState(false);
  const [only, setOnly] = useState<number | 'all'>('all');
  const levels = LEVELS.filter((l) => ch.spells.some((s) => s.level === l));
  const shown = only === 'all' ? levels : [only];
  const preparedCount = ch.spells.filter((s) => s.level > 0 && s.prepared && !s.alwaysPrepared).length;
  const ability = spellcastingAbility(ch);
  const dc = spellSaveDC(ch);
  const attack = spellAttackBonus(ch);
  const levelName = (l: number) => (l === 0 ? t('spells.cantrips') : t('spells.levelN', { level: l }));

  return (
    <>
      {ability && dc !== undefined && attack !== undefined ? (
        <Row style={{ gap: Space.sm }}>
          <StatTile label={t(`abilityNames.${ability}`)} value={formatModifier(abilityModifier(ch.abilities[ability]))} />
          <StatTile label={t('sheet.spellAttack')} value={formatModifier(attack)} />
          <StatTile label={t('sheet.spellSaveDC')} value={String(dc)} />
        </Row>
      ) : null}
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

      {levels.length > 1 ? (
        <Row>
          <Chip label={t('layout.all')} selected={only === 'all'} onPress={() => setOnly('all')} />
          {levels.map((l) => (
            <Chip key={l} label={l === 0 ? t('spells.cantrips') : String(l)} selected={only === l} onPress={() => setOnly(l)} />
          ))}
        </Row>
      ) : null}

      {only !== 'all' && !levels.includes(only) ? <T kind="muted">{t('layout.noSpellsAtLevel')}</T> : null}
      {shown.filter((l) => levels.includes(l)).map((level) => (
        <Card key={level} title={levelName(level)}>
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

function SpellForm({ ctx, initial, onDone }: { ctx: SheetContext; initial?: Spell; onDone: (spell?: Spell) => void }) {
  const { t } = ctx;
  const [d, setD] = useState<Spell>(() => initial ?? { id: newId(), name: '', level: 1, prepared: true, notes: '', components: { v: true, s: true, m: false } });
  const set = (patch: Partial<Spell>) => setD({ ...d, ...patch });
  const comp = d.components ?? { v: false, s: false, m: false };
  const text = (k: 'castingTime' | 'range' | 'duration' | 'attackOrSave' | 'effect' | 'upcast', label: string, placeholder?: string) => (
    <Field label={label} placeholder={placeholder} value={d[k] ?? ''} onChangeText={(v) => set({ [k]: v })} />
  );

  return (
    <Card title={initial ? t('spells.editSpell') : t('spells.addSpell')}>
      <Field label={t('spells.name')} value={d.name} onChangeText={(name) => set({ name })} autoFocus={!initial} />
      <T kind="label">{t('spells.spellLevel')}</T>
      <Row>
        {LEVELS.map((l) => (
          <Chip key={l} label={l === 0 ? t('spells.cantrips') : String(l)} selected={d.level === l} onPress={() => set({ level: l })} />
        ))}
      </Row>
      <T kind="label">{t('spells.from')}</T>
      <Row>
        {ORIGINS.map((o) => (
          <Chip key={o} label={t(`origins.${o}`)} selected={d.origin === o} onPress={() => set({ origin: d.origin === o ? undefined : o })} />
        ))}
      </Row>
      {text('castingTime', t('spells.castingTime'))}
      {text('range', t('spells.range'))}
      {text('duration', t('spells.duration'))}
      <T kind="label">{t('spells.components')}</T>
      <Row>
        {(['v', 's', 'm'] as const).map((k) => (
          <Chip key={k} label={k.toUpperCase()} selected={comp[k]} onPress={() => set({ components: { ...comp, [k]: !comp[k] } })} />
        ))}
      </Row>
      {text('attackOrSave', t('spells.attackOrSave'), t('spells.attackOrSavePlaceholder'))}
      {text('effect', t('spells.effect'), t('spells.effectPlaceholder'))}
      {text('upcast', t('spells.upcast'))}
      <SwitchRow label={t('spells.concentration')} value={!!d.concentration} onChange={(concentration) => set({ concentration })} />
      <SwitchRow label={t('spells.ritual')} value={!!d.ritual} onChange={(ritual) => set({ ritual })} />
      {d.level > 0 ? <SwitchRow label={t('spells.alwaysPrepared')} value={!!d.alwaysPrepared} onChange={(alwaysPrepared) => set({ alwaysPrepared })} /> : null}
      <Field label={t('spells.notes')} value={d.notes} onChangeText={(notes) => set({ notes })} multiline style={{ minHeight: 80, textAlignVertical: 'top', paddingTop: Space.sm }} />
      <Row>
        <Button
          label={initial ? t('common.save') : t('common.add')}
          disabled={!d.name.trim()}
          onPress={() => {
            const clean = (v: string | undefined) => v?.trim() || undefined;
            onDone({
              ...d,
              name: d.name.trim(),
              notes: d.notes.trim(),
              castingTime: clean(d.castingTime),
              range: clean(d.range),
              duration: clean(d.duration),
              attackOrSave: clean(d.attackOrSave),
              effect: clean(d.effect),
              upcast: clean(d.upcast),
            });
          }}
        />
        <Button kind="secondary" label={t('common.cancel')} onPress={() => onDone()} />
      </Row>
    </Card>
  );
}
