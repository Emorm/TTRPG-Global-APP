import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';

import { ACTIVATIONS, FEATURE_SORTS, FEATURE_USES, filterFeatures, magicItemsInUse, newId, proficiencyBonus, ORIGINS, setFeatureUsed, showsAsPool, type Activation, type Feature, type FeatureSort, type FeatureUse, type Origin, type Recharge } from '@/rules';
import { Button, Card, Chip, Field, NumberField, PipButtons, Row, T } from '@/ui/kit';
import { RulesText } from '@/ui/RulesText';
import { TermText, useExplain } from '@/ui/Terms';
import { router } from 'expo-router';
import { compendiumHref, featureOrigin } from '@/builder/compendiumLink';
import { Radius, Space, useColors } from '@/ui/theme';

import { ChoiceCard } from '@/builder/ChoiceCard';
import { loc, locText, rulesText } from '@/builder/labels';
import { useLibrary } from '@/builder/useLibrary';
import type { FeatDef } from '@/content/types';
import { useI18n } from '@/i18n';
import { applyBuild, editBuiltFeature, editedFeature, isBuilt, plainUsesCount, removedItems, removeFeature, resetChange, resetFeature, resolve, setChoice, sheetChoices } from '@/rules/builder';

import { Hint } from '@/ui/Hint';

import { confirmThen } from '@/ui/alert';
import type { SheetContext } from './context';
import { FeatureControls } from './FeatureControls';
import { FeatPicker } from './FeatPicker';
import { ItemRow } from './InventoryTab';

export function FeaturesTab({ ctx }: { ctx: SheetContext }) {
  const { ch, t, save, report } = ctx;
  const { language } = useI18n();
  const lib = useLibrary();
  const explain = useExplain();
  const [adding, setAdding] = useState<'list' | 'custom' | false>(false);
  const [only, setOnly] = useState<Origin | 'all'>('all');
  const [use, setUse] = useState<FeatureUse>();
  const [text, setText] = useState('');
  const [sort, setSort] = useState<FeatureSort>('gained');
  const build = ch.build;
  const bonus = build?.bonusFeats ?? [];
  const res = useMemo(() => (build ? resolve(build, lib) : undefined), [build, lib]);
  const changeable = res ? sheetChoices(res) : [];
  const [changing, setChanging] = useState<string>();

  /** A feat from the list: through the build when there is one (its bonuses and choices apply), else as a plain feature. */
  const addFeat = (f: FeatDef) => {
    if (build) {
      if (bonus.includes(f.id) && !f.repeatable) return report([t('features.alreadyHave', { name: f.name })]);
      save(applyBuild(ch, { ...build, bonusFeats: [...bonus, f.id] }, lib));
    } else {
      // A count written as PB or an ability modifier is worked out for this character.
      const max = f.uses ? plainUsesCount(f.uses.count, { level: ch.level, pb: proficiencyBonus(ch.level), abilities: ch.abilities }) : 0;
      save({ ...ch, features: [...ch.features, { id: newId(), name: f.name, source: t('origins.feat'), description: f.text, origin: 'feat', activation: f.activation, uses: max && f.uses ? { max, used: 0, recharge: f.uses.recharge } : undefined }] });
    }
    report([t('features.added', { name: f.name })]);
  };
  const removeFeat = (id: string) => {
    if (!build) return;
    const choices = Object.fromEntries(Object.entries(build.choices).filter(([k]) => !k.startsWith(`extra/feat=${id}/`)));
    save(applyBuild(ch, { ...build, choices, bonusFeats: bonus.filter((x) => x !== id) }, lib));
  };
  // Filter by where a feature comes from: only sources the character actually has.
  const origins = ORIGINS.filter((o) => ch.features.some((f) => f.origin === o));
  const magic = magicItemsInUse(ch, lib);
  const shown = filterFeatures(ch.features, { origin: only === 'all' ? undefined : only, use, text, sort }, language);
  // Only the ways of use some feature actually has.
  const uses = FEATURE_USES.filter((u) => ch.features.some((f) => (u === 'limited' ? !!f.uses?.max : f.activation === u)));
  const narrowed = only !== 'all' || !!use || !!text.trim();

  return (
    <>
      <Hint text="hints.features" />
      {origins.length > 0 ? (
        <Row>
          <Chip label={t('layout.all')} selected={only === 'all'} onPress={() => setOnly('all')} />
          {origins.map((o) => (
            <Chip key={o} label={t(`origins.${o}`)} selected={only === o} onPress={() => setOnly(o)} />
          ))}
        </Row>
      ) : null}
      {ch.features.length > 4 ? (
        <>
          <Field label={t('features.search')} placeholder={t('features.searchPlaceholder')} value={text} onChangeText={setText} />
          <Row>
            <Chip label={t('features.anyUse')} selected={!use} onPress={() => setUse(undefined)} />
            {uses.map((u) => (
              <Chip key={u} label={u === 'limited' ? t('features.limited') : t(`activations.${u}`)} selected={use === u} onPress={() => setUse(use === u ? undefined : u)} />
            ))}
          </Row>
          <Row>
            {FEATURE_SORTS.map((s) => (
              <Chip key={s} label={t(`features.sort.${s}`)} selected={sort === s} onPress={() => setSort(s)} />
            ))}
          </Row>
        </>
      ) : null}
      {adding === 'list' ? (
        <FeatPicker
          ch={ch}
          lib={lib}
          onDone={(f) => {
            if (f) addFeat(f);
            setAdding(false);
          }}
        />
      ) : adding === 'custom' ? (
        <FeatureForm
          ctx={ctx}
          onDone={(feature) => {
            if (feature) save({ ...ch, features: [...ch.features, feature] });
            setAdding(false);
          }}
        />
      ) : (
        <Row>
          <Button label={`+ ${t('features.fromList')}`} onPress={() => setAdding('list')} />
          <Button kind="secondary" label={`+ ${t('features.custom')}`} onPress={() => setAdding('custom')} />
        </Row>
      )}
      {build && changeable.length ? (
        <Card title={t('features.changeable')}>
          <T kind="muted">{t('features.changeableHint')}</T>
          {changeable.map((choice) =>
            changing === choice.key ? (
              <View key={choice.key} style={{ gap: Space.sm }}>
                <ChoiceCard choice={choice} lib={lib} onChange={(key, picks) => save(applyBuild(ch, setChoice(build, key, picks), lib))} />
                <Button kind="secondary" label={t('common.done')} onPress={() => setChanging(undefined)} />
              </View>
            ) : (
              <Row key={choice.key} style={{ justifyContent: 'space-between', flexWrap: 'nowrap' }}>
                <View style={{ flex: 1 }}>
                  <T style={{ fontWeight: '700' }}>{choice.owner}</T>
                  {choice.picks.length ? (
                    <Row>
                      {choice.picks.map((p) => {
                        const o = choice.def.options?.find((x) => x.id === p);
                        const item = lib.items[p];
                        const name = o ? loc(o, language) : (item?.name ?? p);
                        const text = o ? locText(o, language) : item ? locText(item, language) : '';
                        return <Chip key={p} label={name} onPress={() => (text ? explain({ title: name, text }) : undefined)} />;
                      })}
                    </Row>
                  ) : (
                    <T kind="muted">—</T>
                  )}
                </View>
                <Button kind="secondary" label={t('features.change')} onPress={() => setChanging(choice.key)} />
              </Row>
            ),
          )}
        </Card>
      ) : null}
      {build && bonus.length ? (
        <Card title={t('features.bonusFeats')}>
          {bonus.map((id) => {
            const feat = lib.feats[id];
            const choices = res?.choices.filter((x) => x.key.startsWith(`extra/feat=${id}/`)) ?? [];
            return (
              <View key={id} style={{ gap: Space.sm }}>
                <Row style={{ justifyContent: 'space-between', flexWrap: 'nowrap' }}>
                  <Pressable accessibilityRole="button" style={{ flexShrink: 1, minHeight: 44, justifyContent: 'center' }} onPress={() => feat && explain({ title: loc(feat, language), text: locText(feat, language) })}>
                    <T style={{ fontWeight: '700' }}>{feat ? `${loc(feat, language)} ›` : id}</T>
                  </Pressable>
                  <Button kind="secondary" label={t('common.delete')} onPress={() => confirmThen(t('explain.deleteTitle'), t('explain.deleteAsk', { name: feat ? loc(feat, language) : id }), t('common.delete'), t('common.cancel'), () => removeFeat(id))} />
                </Row>
                {choices.map((choice) => (
                  <ChoiceCard key={choice.key} choice={choice} lib={lib} onChange={(key, picks) => save(applyBuild(ch, setChoice(build, key, picks), lib))} />
                ))}
              </View>
            );
          })}
        </Card>
      ) : null}
      <Card>
        {ch.features.length === 0 ? <T kind="muted">{t('features.none')}</T> : null}
        {ch.features.length > 0 && shown.length === 0 ? <T kind="muted">{t(use || text.trim() ? 'features.noMatch' : 'layout.noFeaturesHere')}</T> : null}
        {narrowed && shown.length > 0 ? <T kind="muted">{t('features.shownCount', { shown: shown.length, count: ch.features.length })}</T> : null}
        {shown.map((f) => (
          <FeatureRow key={f.id} ctx={ctx} feature={f} />
        ))}
      </Card>
      {only === 'all' && !use && !text.trim() && magic.length ? (
        <Card title={t('features.items')}>
          <T kind="muted">{t('features.itemsHint')}</T>
          {magic.map((r) => (
            <ItemRow key={r.item.id} ctx={ctx} item={r.item} lib={lib} />
          ))}
        </Card>
      ) : null}
      <RemovedFeatures ctx={ctx} />
    </>
  );
}

/** Builder features the player removed, each with Restore (they stay gone through rebuilds until then). */
function RemovedFeatures({ ctx }: { ctx: SheetContext }) {
  const { ch, t, save, report } = ctx;
  const lib = useLibrary();
  const removed = useMemo(() => removedItems(ch, lib).features, [ch, lib]);
  const explain = useExplain();
  if (!removed.length) return null;
  return (
    <Card title={t('history.removedFeatures', { count: removed.length })}>
      {removed.map((f) => (
        <Row key={f.id} style={{ justifyContent: 'space-between' }}>
          <Pressable accessibilityRole="button" style={{ flex: 1, minHeight: 44, justifyContent: 'center' }} onPress={() => explain({ title: f.name, text: rulesText(f.description, ctx.language, t) })}>
            <T>{`${f.name} ›`}</T>
          </Pressable>
          <Button
            kind="secondary"
            label={t('history.restore')}
            onPress={() => {
              save(resetChange(ch, { kind: 'feature', id: f.id, name: f.name, removed: true }, lib));
              report([t('history.restored', { name: f.name })]);
            }}
          />
        </Row>
      ))}
    </Card>
  );
}

function FeatureRow({ ctx, feature }: { ctx: SheetContext; feature: Feature }) {
  const { ch, t, save, report, expert } = ctx;
  const c = useColors();
  const lib = useLibrary();
  // Builder features change only with Expert editing; edits and removals are kept as edits (Reset, Restore).
  const built = !!ch.build && isBuilt(feature.id);
  const edited = built && editedFeature(ch, feature.id);
  const canEdit = !built || expert;
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const uses = feature.uses;
  const from = featureOrigin(feature, ch.build, lib);
  const meta = [edited ? `✎ ${t('history.edited')}` : '', feature.source, feature.level ? t('common.level', { level: feature.level }) : '', feature.origin ? t(`origins.${feature.origin}`) : '', feature.activation ? t(`activations.${feature.activation}`) : '']
    .filter(Boolean)
    .join(' · ');

  if (editing) {
    return (
      <FeatureForm
        ctx={ctx}
        initial={feature}
        onDone={(next) => {
          if (next) save(built ? editBuiltFeature(ch, next, lib) : { ...ch, features: ch.features.map((f) => (f.id === feature.id ? next : f)) });
          setEditing(false);
        }}
      />
    );
  }

  return (
    <View style={{ borderRadius: Radius.md, backgroundColor: open ? c.surfaceAlt : 'transparent', padding: Space.xs, gap: Space.xs }}>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} onPress={() => setOpen(!open)} style={{ minHeight: 44, justifyContent: 'center', paddingHorizontal: Space.xs }}>
        <T style={{ fontWeight: '700', color: c.hlSpell }}>{feature.name}</T>
        {meta ? <T kind="muted">{meta}</T> : null}
      </Pressable>
      <View style={{ paddingHorizontal: Space.xs }}>
        <FeatureControls ctx={ctx} feature={feature} pips />
      </View>
      {uses && !showsAsPool(feature) ? (
        <Row style={{ justifyContent: 'space-between', paddingHorizontal: Space.xs }}>
          <TermText kind="muted" text={t('features.recharges', { rest: uses.recharge === 'short' ? t('features.rechargeShort') : t('features.rechargeLong') })} />
          <PipButtons label={feature.name} total={uses.max} available={uses.max - uses.used} onChange={(available) => save(setFeatureUsed(ch, feature.id, uses.max - available))} />
        </Row>
      ) : null}
      {open ? (
        <View style={{ gap: Space.sm, paddingHorizontal: Space.xs }}>
          {feature.description ? <RulesText text={rulesText(feature.description, ctx.language, t)} /> : null}
          {from ? <Button kind="secondary" label={t('features.openSource', { source: feature.source })} onPress={() => router.push(compendiumHref(from.kind, from.id))} /> : null}
          {canEdit ? (
            <Row>
              <Button kind="secondary" label={t('common.edit')} onPress={() => setEditing(true)} />
              {edited ? <Button kind="secondary" label={t('history.reset')} onPress={() => save(resetFeature(ch, feature.id, lib))} /> : null}
              <Button
                kind="secondary"
                label={built ? t('history.remove') : t('common.delete')}
                onPress={() =>
                  confirmThen(
                    t(built ? 'explain.removeTitle' : 'explain.deleteTitle'),
                    t(built ? 'explain.removeAsk' : 'explain.deleteAsk', { name: feature.name }),
                    built ? t('history.remove') : t('common.delete'),
                    t('common.cancel'),
                    () => {
                      save(removeFeature(ch, feature.id, lib));
                      report([t(built ? 'history.removedBuilt' : 'history.deleted', { name: feature.name })]);
                    },
                  )
                }
              />
            </Row>
          ) : (
            <T kind="muted">{t('history.builtLocked')}</T>
          )}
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
            const uses = max ? Math.min(max, 999) : undefined;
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
    setTyping(false);
    latest.current.save({ ...latest.current.ch, notes });
  };

  // Notes changed from outside (Undo, Redo, a restore): show them. The box is uncontrolled, so it is
  // made again; not while typing, when the next save brings the notes in line anyway.
  const [own, setOwn] = useState(ch.notes);
  const [typing, setTyping] = useState(false);
  const [boxKey, setBoxKey] = useState(0);
  const [seen, setSeen] = useState(ch.notes);
  if (ch.notes !== seen) {
    setSeen(ch.notes);
    if (ch.notes !== own && !typing) {
      setOwn(ch.notes);
      setBoxKey((k) => k + 1);
    }
  }

  // Save shortly after typing stops, and when leaving the tab or screen, so nothing is lost.
  useEffect(() => flush, []);

  return (
    <Card title={t('sheet.tabNotes')}>
      <TextInput
        key={boxKey}
        accessibilityLabel={t('sheet.tabNotes')}
        multiline
        defaultValue={ch.notes}
        placeholder={t('sheet.notesPlaceholder')}
        placeholderTextColor={c.muted}
        onChangeText={(notes) => {
          pending.current = notes;
          setOwn(notes);
          setTyping(true);
          clearTimeout(timer.current);
          timer.current = setTimeout(flush, 500);
        }}
        style={{ minHeight: 240, textAlignVertical: 'top', fontSize: 16, lineHeight: 22, color: c.text, backgroundColor: c.surfaceAlt, borderRadius: Radius.md, padding: Space.md }}
      />
    </Card>
  );
}
