import { useEffect, useRef, useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';

import { ACTIVATIONS, newId, ORIGINS, setFeatureUsed, type Activation, type Feature, type Origin, type Recharge } from '@/rules';
import { Button, Card, Chip, Field, NumberField, PipButtons, Row, T } from '@/ui/kit';
import { Radius, Space, useColors } from '@/ui/theme';

import type { SheetContext } from './context';

export function FeaturesTab({ ctx }: { ctx: SheetContext }) {
  const { ch, t, save } = ctx;
  const [adding, setAdding] = useState(false);
  const [only, setOnly] = useState<Origin | 'all'>('all');
  // Filter by where a feature comes from: only sources the character actually has.
  const origins = ORIGINS.filter((o) => ch.features.some((f) => f.origin === o));
  const shown = only === 'all' ? ch.features : ch.features.filter((f) => f.origin === only);

  return (
    <>
      {origins.length > 0 ? (
        <Row>
          <Chip label={t('layout.all')} selected={only === 'all'} onPress={() => setOnly('all')} />
          {origins.map((o) => (
            <Chip key={o} label={t(`origins.${o}`)} selected={only === o} onPress={() => setOnly(o)} />
          ))}
        </Row>
      ) : null}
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
        {ch.features.length > 0 && shown.length === 0 ? <T kind="muted">{t('layout.noFeaturesHere')}</T> : null}
        {shown.map((f) => (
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
  const [editing, setEditing] = useState(false);
  const uses = feature.uses;
  const meta = [feature.source, feature.level ? t('common.level', { level: feature.level }) : '', feature.origin ? t(`origins.${feature.origin}`) : '', feature.activation ? t(`activations.${feature.activation}`) : '']
    .filter(Boolean)
    .join(' · ');

  if (editing) {
    return (
      <FeatureForm
        ctx={ctx}
        initial={feature}
        onDone={(next) => {
          if (next) save({ ...ch, features: ch.features.map((f) => (f.id === feature.id ? next : f)) });
          setEditing(false);
        }}
      />
    );
  }

  return (
    <View style={{ borderRadius: Radius.md, backgroundColor: open ? c.surfaceAlt : 'transparent', padding: Space.xs, gap: Space.xs }}>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} onPress={() => setOpen(!open)} style={{ minHeight: 44, justifyContent: 'center', paddingHorizontal: Space.xs }}>
        <T style={{ fontWeight: '700' }}>{feature.name}</T>
        {meta ? <T kind="muted">{meta}</T> : null}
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
          <Row>
            <Button kind="secondary" label={t('common.edit')} onPress={() => setEditing(true)} />
            <Button kind="secondary" label={t('common.delete')} onPress={() => save({ ...ch, features: ch.features.filter((f) => f.id !== feature.id) })} />
          </Row>
        </View>
      ) : null}
    </View>
  );
}

function FeatureForm({ ctx, initial, onDone }: { ctx: SheetContext; initial?: Feature; onDone: (feature?: Feature) => void }) {
  const { t } = ctx;
  const [name, setName] = useState(initial?.name ?? '');
  const [source, setSource] = useState(initial?.source ?? '');
  const [description, setDescription] = useState(initial?.description ?? '');
  const [max, setMax] = useState<number | undefined>(initial?.uses?.max);
  const [recharge, setRecharge] = useState<Recharge>(initial?.uses?.recharge ?? 'long');
  const [level, setLevel] = useState<number | undefined>(initial?.level);
  const [origin, setOrigin] = useState<Origin | undefined>(initial?.origin);
  const [activation, setActivation] = useState<Activation | undefined>(initial?.activation);

  return (
    <Card title={initial ? t('features.edit') : t('features.add')}>
      <Field label={t('features.name')} value={name} onChangeText={setName} autoFocus={!initial} />
      <Field label={t('features.source')} placeholder={t('features.sourcePlaceholder')} value={source} onChangeText={setSource} />
      <NumberField label={t('features.level')} value={level} onChange={setLevel} />
      <T kind="label">{t('features.from')}</T>
      <Row>
        {ORIGINS.map((o) => (
          <Chip key={o} label={t(`origins.${o}`)} selected={origin === o} onPress={() => setOrigin(origin === o ? undefined : o)} />
        ))}
      </Row>
      <T kind="label">{t('features.useItAs')}</T>
      <Row>
        {ACTIVATIONS.map((a) => (
          <Chip key={a} label={t(`activations.${a}`)} selected={activation === a} onPress={() => setActivation(activation === a ? undefined : a)} />
        ))}
      </Row>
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
          label={initial ? t('common.save') : t('common.add')}
          disabled={!name.trim()}
          onPress={() => {
            const uses = max ? Math.min(max, 20) : undefined;
            onDone({
              id: initial?.id ?? newId(),
              name: name.trim(),
              source: source.trim(),
              description: description.trim(),
              uses: uses ? { max: uses, used: Math.min(initial?.uses?.used ?? 0, uses), recharge } : undefined,
              level: level || undefined,
              origin,
              activation,
            });
          }}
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
