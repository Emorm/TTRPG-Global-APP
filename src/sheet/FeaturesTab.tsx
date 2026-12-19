import { useEffect, useRef, useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';

import { newId, setFeatureUsed, type Feature, type Recharge } from '@/rules';
import { Button, Card, Chip, Field, NumberField, PipButtons, Row, T } from '@/ui/kit';
import { Radius, Space, useColors } from '@/ui/theme';

import type { SheetContext } from './context';

export function FeaturesTab({ ctx }: { ctx: SheetContext }) {
  const { ch, t, save } = ctx;
  const [adding, setAdding] = useState(false);

  return (
    <>
      {adding ? (
        <FeatureForm
          ctx={ctx}
          onDone={(feature) => {
            if (feature) save({ ...ch, features: [...ch.features, feature] });
            setAdding(false);
          }}
        />
      ) : (
        <Button label={`+ ${t('features.add')}`} onPress={() => setAdding(true)} />
      )}
      <Card>
        {ch.features.length === 0 ? <T kind="muted">{t('features.none')}</T> : null}
        {ch.features.map((f) => (
          <FeatureRow key={f.id} ctx={ctx} feature={f} />
        ))}
      </Card>
    </>
  );
}

function FeatureRow({ ctx, feature }: { ctx: SheetContext; feature: Feature }) {
  const { ch, t, save } = ctx;
  const c = useColors();
  const [open, setOpen] = useState(false);
  const uses = feature.uses;

  return (
    <View style={{ borderRadius: Radius.md, backgroundColor: open ? c.surfaceAlt : 'transparent', padding: Space.xs, gap: Space.xs }}>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} onPress={() => setOpen(!open)} style={{ minHeight: 44, justifyContent: 'center', paddingHorizontal: Space.xs }}>
        <T style={{ fontWeight: '700' }}>{feature.name}</T>
        {feature.source ? <T kind="muted">{feature.source}</T> : null}
      </Pressable>
      {uses ? (
        <Row style={{ justifyContent: 'space-between', paddingHorizontal: Space.xs }}>
          <T kind="muted">{t('features.recharges', { rest: uses.recharge === 'short' ? t('features.rechargeShort') : t('features.rechargeLong') })}</T>
          <PipButtons label={feature.name} total={uses.max} available={uses.max - uses.used} onChange={(available) => save(setFeatureUsed(ch, feature.id, uses.max - available))} />
        </Row>
      ) : null}
      {open ? (
        <View style={{ gap: Space.sm, paddingHorizontal: Space.xs }}>
          {feature.description ? <T>{feature.description}</T> : null}
          <Button kind="secondary" label={t('common.delete')} onPress={() => save({ ...ch, features: ch.features.filter((f) => f.id !== feature.id) })} />
        </View>
      ) : null}
    </View>
  );
}

function FeatureForm({ ctx, onDone }: { ctx: SheetContext; onDone: (feature?: Feature) => void }) {
  const { t } = ctx;
  const [name, setName] = useState('');
  const [source, setSource] = useState('');
  const [description, setDescription] = useState('');
  const [max, setMax] = useState<number | undefined>(undefined);
  const [recharge, setRecharge] = useState<Recharge>('long');

  return (
    <Card title={t('features.add')}>
      <Field label={t('features.name')} value={name} onChangeText={setName} autoFocus />
      <Field label={t('features.source')} placeholder={t('features.sourcePlaceholder')} value={source} onChangeText={setSource} />
      <Field
        label={t('features.description')}
        value={description}
        onChangeText={setDescription}
        multiline
        style={{ minHeight: 100, textAlignVertical: 'top', paddingTop: Space.sm }}
      />
      <NumberField label={t('features.uses')} value={max} onChange={setMax} />
      {max ? (
        <Row>
          <Chip label={t('features.rechargeShort')} selected={recharge === 'short'} onPress={() => setRecharge('short')} />
          <Chip label={t('features.rechargeLong')} selected={recharge === 'long'} onPress={() => setRecharge('long')} />
        </Row>
      ) : null}
      <Row>
        <Button
          label={t('common.add')}
          disabled={!name.trim()}
          onPress={() =>
            onDone({
              id: newId(),
              name: name.trim(),
              source: source.trim(),
              description: description.trim(),
              uses: max ? { max: Math.min(max, 20), used: 0, recharge } : undefined,
            })
          }
        />
        <Button kind="secondary" label={t('common.cancel')} onPress={() => onDone()} />
      </Row>
    </Card>
  );
}

export function NotesTab({ ctx }: { ctx: SheetContext }) {
  const { ch, t, save } = ctx;
  const c = useColors();
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const pending = useRef<string | undefined>(undefined);
  const latest = useRef({ ch, save });
  useEffect(() => {
    latest.current = { ch, save };
  });

  const flush = () => {
    clearTimeout(timer.current);
    if (pending.current === undefined) return;
    const notes = pending.current;
    pending.current = undefined;
    latest.current.save({ ...latest.current.ch, notes });
  };

  // Save shortly after typing stops, and when leaving the tab or screen, so nothing is lost.
  useEffect(() => flush, []);

  return (
    <Card title={t('sheet.tabNotes')}>
      <TextInput
        accessibilityLabel={t('sheet.tabNotes')}
        multiline
        defaultValue={ch.notes}
        placeholder={t('sheet.notesPlaceholder')}
        placeholderTextColor={c.muted}
        onChangeText={(notes) => {
          pending.current = notes;
          clearTimeout(timer.current);
          timer.current = setTimeout(flush, 500);
        }}
        style={{ minHeight: 240, textAlignVertical: 'top', fontSize: 16, lineHeight: 22, color: c.text, backgroundColor: c.surfaceAlt, borderRadius: Radius.md, padding: Space.md }}
      />
    </Card>
  );
}
