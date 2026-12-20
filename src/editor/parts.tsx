/** Editors for the building blocks every content item shares: features, grants and choices. */
import { useState } from 'react';
import { View } from 'react-native';

import { loc } from '@/builder/labels';
import { CHOICE_KINDS, newChoice, newFeature, newOption, parseUses, splitList } from '@/content/packs';
import type { ChoiceDef, ChoiceKind, FeatCategory, FeatureDef, Grants, OptionDef } from '@/content/types';
import { useI18n } from '@/i18n';
import type { Library } from '@/rules/builder';
import { ABILITIES, ACTIVATIONS, ARMOR_TRAINING, CONDITIONS, DAMAGE_TYPES, SKILL_LIST, WEAPON_TRAINING, type Ability } from '@/rules/types';
import { Button, Chip, Field, Row, SwitchRow, T } from '@/ui/kit';
import { Space } from '@/ui/theme';

import { ChipPicker, Fold, NumberBox, SpellPicker, TextBox } from './fields';

const GRANT_FIELDS = [
  'skills',
  'expertise',
  'saves',
  'armor',
  'weapons',
  'tools',
  'languages',
  'spells',
  'speed',
  'darkvision',
  'resistances',
  'immunities',
  'conditionImmunities',
  'hpPerLevel',
  'senses',
] as const;
type GrantField = (typeof GRANT_FIELDS)[number];

const FEAT_CATEGORIES: FeatCategory[] = ['origin', 'general', 'fightingStyle', 'epicBoon'];

function hasValue(g: Grants | undefined, f: GrantField): boolean {
  const v = g?.[f];
  return Array.isArray(v) ? v.length > 0 : v !== undefined;
}

/** What a feature, option or feat gives automatically. Only fields in use are shown; "Add…" reveals more. */
export function GrantsEditor({ grants, onChange, lib }: { grants: Grants | undefined; onChange: (g: Grants | undefined) => void; lib: Library }) {
  const { t, language } = useI18n();
  const g = grants ?? {};
  const [shown, setShown] = useState<GrantField[]>(() => GRANT_FIELDS.filter((f) => hasValue(grants, f)));
  const [picking, setPicking] = useState(false);
  const set = <K extends keyof Grants>(k: K, v: Grants[K]) => onChange({ ...g, [k]: v });
  const hidden = GRANT_FIELDS.filter((f) => !shown.includes(f));

  const field = (f: GrantField) => {
    const label = t(`content.grants.${f}`);
    switch (f) {
      case 'skills':
      case 'expertise':
        return <ChipPicker label={label} values={SKILL_LIST} selected={g[f] ?? []} onChange={(v) => set(f, v)} labelOf={(s) => t(`skills.${s}`)} />;
      case 'saves':
        return <ChipPicker label={label} values={ABILITIES} selected={g.saves ?? []} onChange={(v) => set('saves', v)} labelOf={(a) => t(`abilities.${a}`)} />;
      case 'armor':
        return <ChipPicker label={label} values={ARMOR_TRAINING} selected={g.armor ?? []} onChange={(v) => set('armor', v)} labelOf={(a) => t(`training.${a}`)} />;
      case 'weapons':
        return <ChipPicker label={label} values={WEAPON_TRAINING} selected={g.weapons ?? []} onChange={(v) => set('weapons', v)} labelOf={(a) => t(`training.${a}`)} />;
      case 'tools':
      case 'languages':
      case 'senses':
        return <TextBox label={label} value={(g[f] ?? []).join(', ')} onChange={(text) => set(f, splitList(text))} />;
      case 'speed':
      case 'darkvision':
      case 'hpPerLevel':
        return <NumberBox label={label} value={g[f]} onChange={(v) => set(f, v)} />;
      case 'resistances':
      case 'immunities':
        return <ChipPicker label={label} values={DAMAGE_TYPES} selected={g[f] ?? []} onChange={(v) => set(f, v)} labelOf={(d) => t(`damageTypes.${d}`)} />;
      case 'conditionImmunities':
        return <ChipPicker label={label} values={CONDITIONS} selected={g.conditionImmunities ?? []} onChange={(v) => set('conditionImmunities', v)} labelOf={(x) => t(`conditions.${x}.name`)} />;
      case 'spells': {
        const spells = g.spells ?? [];
        return (
          <View style={{ gap: Space.xs }}>
            <T kind="label">{label}</T>
            <Row>
              {spells.map((s) => (
                <Chip key={s.id} label={`${lib.spells[s.id] ? loc(lib.spells[s.id], language) : s.id}  ✕`} selected onPress={() => set('spells', spells.filter((x) => x.id !== s.id))} />
              ))}
              <Button kind="secondary" label={`+ ${t('content.grants.addSpell')}`} onPress={() => setPicking(true)} />
            </Row>
            <SpellPicker visible={picking} onClose={() => setPicking(false)} lib={lib} exclude={spells.map((s) => s.id)} onPick={(id) => set('spells', [...spells, { id }])} />
          </View>
        );
      }
    }
  };

  return (
    <View style={{ gap: Space.md }}>
      <T kind="label">{t('content.grants.title')}</T>
      {shown.map((f) => (
        <View key={f}>{field(f)}</View>
      ))}
      {hidden.length ? (
        <View style={{ gap: Space.xs }}>
          <T kind="muted">{t('content.grants.add')}</T>
          <Row>
            {hidden.map((f) => (
              <Chip key={f} label={`+ ${t(`content.grants.${f}`)}`} selected={false} onPress={() => setShown([...shown, f])} />
            ))}
          </Row>
        </View>
      ) : null}
    </View>
  );
}

/** One option of an 'option' choice: name, text, grants. Nested choices and features are JSON-only. */
function OptionEditor({ option, onChange, onRemove, lib }: { option: OptionDef; onChange: (o: OptionDef) => void; onRemove: () => void; lib: Library }) {
  const { t } = useI18n();
  return (
    <Fold title={option.name || option.id} initiallyOpen={!option.name}>
      <TextBox label={t('content.fields.name')} value={option.name} onChange={(name) => onChange({ ...option, name })} />
      <TextBox label={t('content.fields.text')} value={option.text} onChange={(text) => onChange({ ...option, text })} multiline />
      <GrantsEditor grants={option.grants} onChange={(grants) => onChange({ ...option, grants })} lib={lib} />
      {option.choices?.length || option.features?.length ? <T kind="muted">{t('content.choice.optionNested')}</T> : null}
      <Button kind="danger" label={t('content.fields.remove')} onPress={onRemove} />
    </Fold>
  );
}

function ChoiceEditor({ choice, onChange, onRemove, lib }: { choice: ChoiceDef; onChange: (c: ChoiceDef) => void; onRemove: () => void; lib: Library }) {
  const { t, language } = useI18n();
  const set = (patch: Partial<ChoiceDef>) => onChange({ ...choice, ...patch });
  const lists = Object.values(lib.classes).filter((c) => c.spellcasting);
  const kindLabel = t(`builder.kinds.${choice.kind}`);
  return (
    <Fold title={choice.label || `${choice.count} × ${kindLabel}`} detail={kindLabel} initiallyOpen={!choice.label && !choice.from?.length && !choice.options?.length}>
      <ChipPicker
        label={t('content.choice.kind')}
        values={CHOICE_KINDS}
        selected={[choice.kind]}
        single
        onChange={([kind]) => onChange({ id: choice.id, kind: kind as ChoiceKind, count: choice.count, label: choice.label, ...(kind === 'option' ? { options: choice.options ?? [] } : {}) })}
        labelOf={(k) => t(`builder.kinds.${k}`)}
      />
      <NumberBox label={t('content.choice.count')} value={choice.count} onChange={(v) => set({ count: Math.max(1, v ?? 1) })} />
      <TextBox label={t('content.choice.label')} value={choice.label} onChange={(label) => set({ label: label || undefined })} />
      {choice.kind === 'skill' || choice.kind === 'expertise' ? (
        <ChipPicker label={t('content.choice.fromSkills')} values={SKILL_LIST} selected={(choice.from ?? []) as typeof SKILL_LIST} onChange={(from) => set({ from })} labelOf={(s) => t(`skills.${s}`)} />
      ) : null}
      {['tool', 'skillOrTool', 'language', 'weaponMastery', 'damageType'].includes(choice.kind) ? (
        <TextBox label={t('content.choice.from')} value={(choice.from ?? []).join(', ')} onChange={(text) => set({ from: splitList(text) })} />
      ) : null}
      {choice.kind === 'cantrip' || choice.kind === 'spell' ? (
        <ChipPicker
          label={t('content.choice.spellList')}
          values={['', ...lists.map((c) => c.id)]}
          selected={[choice.spellList ?? '']}
          single
          onChange={([list]) => set({ spellList: list || undefined })}
          labelOf={(id) => (id ? loc(lib.classes[id], language) : t('content.choice.anyList'))}
        />
      ) : null}
      {choice.kind === 'spell' ? (
        <NumberBox label={t('content.choice.maxSpellLevel')} value={typeof choice.maxSpellLevel === 'number' ? choice.maxSpellLevel : undefined} onChange={(v) => set({ maxSpellLevel: v === undefined ? undefined : Math.min(9, Math.max(1, v)) })} />
      ) : null}
      {choice.kind === 'feat' ? (
        <ChipPicker
          label={t('content.choice.featCategories')}
          values={FEAT_CATEGORIES}
          selected={choice.featCategories ?? []}
          onChange={(featCategories) => set({ featCategories })}
          labelOf={(k) => t(`content.fields.categories.${k}`)}
        />
      ) : null}
      {choice.kind === 'ability' ? (
        <>
          <ChipPicker label={t('content.choice.fromAbilities')} values={ABILITIES} selected={(choice.from ?? []) as Ability[]} onChange={(from) => set({ from })} labelOf={(a) => t(`abilities.${a}`)} />
          <NumberBox label={t('content.choice.amount')} value={choice.amount ?? 1} onChange={(amount) => set({ amount })} />
          <NumberBox label={t('content.choice.max')} value={choice.max ?? 20} onChange={(max) => set({ max })} />
        </>
      ) : null}
      {choice.kind === 'option' ? (
        <View style={{ gap: Space.sm }}>
          <T kind="label">{t('content.choice.options')}</T>
          {(choice.options ?? []).map((o, i) => (
            <OptionEditor
              key={o.id}
              option={o}
              lib={lib}
              onChange={(next) => set({ options: (choice.options ?? []).map((x, j) => (j === i ? next : x)) })}
              onRemove={() => set({ options: (choice.options ?? []).filter((_, j) => j !== i) })}
            />
          ))}
          <Button kind="secondary" label={`+ ${t('content.choice.addOption')}`} onPress={() => set({ options: [...(choice.options ?? []), newOption('', choice.options ?? [])] })} />
        </View>
      ) : null}
      <Button kind="danger" label={t('content.fields.remove')} onPress={onRemove} />
    </Fold>
  );
}

export function ChoicesEditor({ choices, onChange, lib }: { choices: ChoiceDef[] | undefined; onChange: (c: ChoiceDef[]) => void; lib: Library }) {
  const { t } = useI18n();
  const list = choices ?? [];
  return (
    <View style={{ gap: Space.sm }}>
      <T kind="label">{t('content.choice.title')}</T>
      {list.map((c, i) => (
        <ChoiceEditor key={c.id} choice={c} lib={lib} onChange={(next) => onChange(list.map((x, j) => (j === i ? next : x)))} onRemove={() => onChange(list.filter((_, j) => j !== i))} />
      ))}
      <Button kind="secondary" label={`+ ${t('content.choice.add')}`} onPress={() => onChange([...list, newChoice('skill', list)])} />
    </View>
  );
}

function FeatureEditor({ feature, onChange, onRemove, onMoveUp, lib, showLevel }: { feature: FeatureDef; onChange: (f: FeatureDef) => void; onRemove: () => void; onMoveUp?: () => void; lib: Library; showLevel: boolean }) {
  const { t } = useI18n();
  const set = (patch: Partial<FeatureDef>) => onChange({ ...feature, ...patch });
  const usesText = feature.uses ? String(feature.uses.count) : '';
  return (
    <Fold title={feature.name || feature.id} detail={showLevel ? t('common.level', { level: feature.level }) : undefined} initiallyOpen={!feature.text}>
      <TextBox label={t('content.fields.name')} value={feature.name} onChange={(name) => set({ name })} />
      {showLevel ? <NumberBox label={t('content.fields.level')} value={feature.level} onChange={(v) => set({ level: Math.min(20, Math.max(1, v ?? 1)) })} /> : null}
      <TextBox label={t('content.fields.text')} value={feature.text} onChange={(text) => set({ text })} multiline />
      <ChipPicker
        label={t('content.fields.activation')}
        values={['', ...ACTIVATIONS]}
        selected={[feature.activation ?? '']}
        single
        onChange={([a]) => set({ activation: (a || undefined) as FeatureDef['activation'] })}
        labelOf={(a) => (a ? t(`activations.${a}`) : t('common.none'))}
      />
      <TextBox
        label={t('content.fields.uses')}
        value={usesText}
        hint={t('content.fields.usesHint')}
        onChange={(text) => {
          const count = parseUses(text);
          set({ uses: count === undefined ? undefined : { count, recharge: feature.uses?.recharge ?? 'long' } });
        }}
      />
      {feature.uses ? (
        <ChipPicker
          label={t('content.fields.recharge')}
          values={['short', 'long'] as const}
          selected={[feature.uses.recharge]}
          single
          onChange={([recharge]) => set({ uses: { count: feature.uses!.count, recharge } })}
          labelOf={(r) => t(r === 'short' ? 'features.rechargeShort' : 'features.rechargeLong')}
        />
      ) : null}
      <SwitchRow label={t('content.fields.hidden')} value={!!feature.hidden} onChange={(hidden) => set({ hidden: hidden || undefined })} />
      <TextBox label={t('content.fields.nameTr')} value={feature.tr?.name} onChange={(name) => set({ tr: { ...feature.tr, name: name || undefined } })} />
      <TextBox label={t('content.fields.textTr')} value={feature.tr?.text} onChange={(text) => set({ tr: { ...feature.tr, text: text || undefined } })} multiline />
      <GrantsEditor grants={feature.grants} onChange={(grants) => set({ grants })} lib={lib} />
      <ChoicesEditor choices={feature.choices} onChange={(choices) => set({ choices })} lib={lib} />
      <Row>
        {onMoveUp ? <Button kind="secondary" label={`↑ ${t('content.fields.moveUp')}`} onPress={onMoveUp} /> : null}
        <Button kind="danger" label={t('content.fields.remove')} onPress={onRemove} />
      </Row>
    </Fold>
  );
}

/** The features (or species traits) of an item. `showLevel` for subclasses and species traits that unlock later. */
export function FeaturesEditor({ features, onChange, lib, showLevel = true, defaultLevel = 1, title }: { features: FeatureDef[]; onChange: (f: FeatureDef[]) => void; lib: Library; showLevel?: boolean; defaultLevel?: number; title: string }) {
  const { t } = useI18n();
  const add = (name: string) => onChange([...features, newFeature(name, defaultLevel, features)]);
  return (
    <View style={{ gap: Space.sm }}>
      <T kind="label">{title}</T>
      {features.map((f, i) => (
        <FeatureEditor
          key={f.id}
          feature={f}
          lib={lib}
          showLevel={showLevel}
          onChange={(next) => onChange(features.map((x, j) => (j === i ? next : x)))}
          onRemove={() => onChange(features.filter((_, j) => j !== i))}
          onMoveUp={i > 0 ? () => onChange([...features.slice(0, i - 1), f, features[i - 1], ...features.slice(i + 1)]) : undefined}
        />
      ))}
      <AddByName label={t('content.fields.addFeature')} onAdd={add} />
    </View>
  );
}

/**
 * A name field with an Add button next to it. The field is uncontrolled (re-renders never fight
 * fast typing) and starts over after each add. `allowEmpty`: Add works with no name.
 */
export function AddByName({ label, onAdd, allowEmpty }: { label: string; onAdd: (name: string) => void; allowEmpty?: boolean }) {
  const { t } = useI18n();
  const [text, setText] = useState('');
  const [round, setRound] = useState(0);
  const add = () => {
    if (!allowEmpty && !text.trim()) return;
    onAdd(text.trim());
    setText('');
    setRound((r) => r + 1);
  };
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: Space.sm }}>
      <View style={{ flex: 1 }}>
        <Field key={round} label={label} defaultValue="" onChangeText={setText} onSubmitEditing={add} returnKeyType="done" />
      </View>
      <Button label={t('common.add')} onPress={add} disabled={!allowEmpty && !text.trim()} />
    </View>
  );
}
