/** Form for one species, background, feat or subclass. Calls `onChange` with the whole new item. */
import { View } from 'react-native';

import { loc } from '@/builder/labels';
import { formatItemLines, parseItemLines, type EditableItem, type EditableKind } from '@/content/packs';
import type { BackgroundDef, FeatCategory, FeatDef, Size, SpeciesDef, SubclassDef } from '@/content/types';
import { useI18n } from '@/i18n';
import type { Library } from '@/rules/builder';
import { ABILITIES, SKILL_LIST, type Ability, type Skill } from '@/rules/types';
import { Card, SwitchRow, T } from '@/ui/kit';
import { Space } from '@/ui/theme';

import { ChipPicker, NumberBox, TextBox } from './fields';
import { ChoicesEditor, FeaturesEditor, GrantsEditor } from './parts';

const SIZES: Size[] = ['tiny', 'small', 'medium', 'large'];
const FEAT_CATEGORIES: FeatCategory[] = ['origin', 'general', 'fightingStyle', 'epicBoon'];

export function ItemForm({ kind, item, onChange, lib }: { kind: EditableKind; item: EditableItem; onChange: (item: EditableItem) => void; lib: Library }) {
  const { t } = useI18n();
  const common = item as EditableItem & { summary?: string; tr?: { name?: string; text?: string; summary?: string } };
  return (
    <>
      <Card>
        <TextBox label={t('content.fields.name')} value={item.name} onChange={(name) => onChange({ ...item, name })} />
        <View style={{ gap: Space.xs }}>
          <T kind="label">{t('content.fields.id')}</T>
          <T>{item.id}</T>
          <T kind="muted">{t('content.fields.idHint')}</T>
        </View>
        {kind !== 'feats' ? <TextBox label={t('content.fields.summary')} value={common.summary} onChange={(summary) => onChange({ ...item, summary } as EditableItem)} /> : null}
        <TextBox label={t('content.fields.nameTr')} value={common.tr?.name} onChange={(name) => onChange({ ...item, tr: { ...common.tr, name: name || undefined } })} />
        {kind !== 'feats' ? (
          <TextBox label={t('content.fields.summaryTr')} value={common.tr?.summary} onChange={(summary) => onChange({ ...item, tr: { ...common.tr, summary: summary || undefined } } as EditableItem)} />
        ) : null}
      </Card>
      {kind === 'species' ? <SpeciesFields item={item as SpeciesDef} onChange={onChange} lib={lib} /> : null}
      {kind === 'backgrounds' ? <BackgroundFields item={item as BackgroundDef} onChange={onChange} lib={lib} /> : null}
      {kind === 'feats' ? <FeatFields item={item as FeatDef} onChange={onChange} lib={lib} /> : null}
      {kind === 'subclasses' ? <SubclassFields item={item as SubclassDef} onChange={onChange} lib={lib} /> : null}
    </>
  );
}

function SpeciesFields({ item, onChange, lib }: { item: SpeciesDef; onChange: (x: SpeciesDef) => void; lib: Library }) {
  const { t } = useI18n();
  return (
    <>
      <Card>
        <TextBox label={t('content.fields.creatureType')} value={item.creatureType} onChange={(creatureType) => onChange({ ...item, creatureType })} />
        <ChipPicker label={t('content.fields.sizes')} values={SIZES} selected={item.sizes} onChange={(sizes) => onChange({ ...item, sizes })} labelOf={(s) => t(`builder.sizes.${s}`)} />
        <NumberBox label={t('content.fields.speed')} value={item.speed} onChange={(speed) => onChange({ ...item, speed: speed ?? 0 })} />
      </Card>
      <Card>
        <FeaturesEditor title={t('content.fields.traits')} features={item.features} onChange={(features) => onChange({ ...item, features })} lib={lib} />
      </Card>
    </>
  );
}

function BackgroundFields({ item, onChange, lib }: { item: BackgroundDef; onChange: (x: BackgroundDef) => void; lib: Library }) {
  const { t, language } = useI18n();
  const originFeats = Object.values(lib.feats).filter((f) => f.category === 'origin');
  return (
    <>
      <Card>
        <ChipPicker
          label={t('content.fields.abilities')}
          hint={t('content.fields.abilitiesHint')}
          values={ABILITIES}
          selected={item.abilities}
          onChange={(next) => onChange({ ...item, abilities: next.slice(-3) as [Ability, Ability, Ability] })}
          labelOf={(a) => t(`abilities.${a}`)}
        />
        <ChipPicker
          label={t('content.fields.skills')}
          hint={t('content.fields.skillsHint')}
          values={SKILL_LIST}
          selected={item.skills}
          onChange={(next) => onChange({ ...item, skills: next.slice(-2) as [Skill, Skill] })}
          labelOf={(s) => t(`skills.${s}`)}
        />
        <ChipPicker
          label={t('content.fields.feat')}
          values={originFeats.map((f) => f.id)}
          selected={[item.feat]}
          single
          onChange={([feat]) => onChange({ ...item, feat })}
          labelOf={(id) => loc(lib.feats[id], language)}
        />
        {typeof item.tool === 'string' ? (
          <TextBox label={t('content.fields.tool')} hint={t('content.fields.toolHint')} value={item.tool} onChange={(tool) => onChange({ ...item, tool })} />
        ) : (
          <T kind="muted">{t('content.fields.toolIsChoice')}</T>
        )}
      </Card>
      <Card>
        <TextBox
          label={t('content.fields.items')}
          value={formatItemLines(item.equipment.items)}
          multiline
          onChange={(text) => onChange({ ...item, equipment: { ...item.equipment, items: parseItemLines(text) } })}
        />
        <NumberBox label={t('content.fields.gold')} value={item.equipment.gold} onChange={(gold) => onChange({ ...item, equipment: { ...item.equipment, gold: gold ?? 0 } })} />
        <NumberBox label={t('content.fields.goldInstead')} value={item.equipment.goldInstead} onChange={(goldInstead) => onChange({ ...item, equipment: { ...item.equipment, goldInstead: goldInstead ?? 0 } })} />
      </Card>
    </>
  );
}

function FeatFields({ item, onChange, lib }: { item: FeatDef; onChange: (x: FeatDef) => void; lib: Library }) {
  const { t } = useI18n();
  const pre = item.prerequisite ?? {};
  return (
    <>
      <Card>
        <ChipPicker label={t('content.fields.category')} values={FEAT_CATEGORIES} selected={[item.category]} single onChange={([category]) => onChange({ ...item, category })} labelOf={(k) => t(`content.fields.categories.${k}`)} />
        <TextBox label={t('content.fields.text')} value={item.text} multiline onChange={(text) => onChange({ ...item, text })} />
        <TextBox label={t('content.fields.textTr')} value={item.tr?.text} multiline onChange={(text) => onChange({ ...item, tr: { ...item.tr, text: text || undefined } })} />
        <SwitchRow label={t('content.fields.repeatable')} value={!!item.repeatable} onChange={(repeatable) => onChange({ ...item, repeatable: repeatable || undefined })} />
        <NumberBox label={t('content.fields.prereqLevel')} value={pre.level} onChange={(level) => onChange({ ...item, prerequisite: { ...pre, level } })} />
        <SwitchRow label={t('content.fields.prereqCasting')} value={!!pre.spellcasting} onChange={(spellcasting) => onChange({ ...item, prerequisite: { ...pre, spellcasting: spellcasting || undefined } })} />
      </Card>
      <Card>
        <GrantsEditor grants={item.grants} onChange={(grants) => onChange({ ...item, grants })} lib={lib} />
      </Card>
      <Card>
        <ChoicesEditor choices={item.choices} onChange={(choices) => onChange({ ...item, choices })} lib={lib} />
      </Card>
    </>
  );
}

function SubclassFields({ item, onChange, lib }: { item: SubclassDef; onChange: (x: SubclassDef) => void; lib: Library }) {
  const { t, language } = useI18n();
  const classes = Object.values(lib.classes);
  const cls = lib.classes[item.classId];
  return (
    <>
      <Card>
        <ChipPicker label={t('content.fields.cls')} values={classes.map((c) => c.id)} selected={[item.classId]} single onChange={([classId]) => onChange({ ...item, classId })} labelOf={(id) => loc(lib.classes[id], language)} />
      </Card>
      <Card>
        <FeaturesEditor title={t('content.fields.features')} features={item.features} defaultLevel={cls?.subclassLevel ?? 3} onChange={(features) => onChange({ ...item, features })} lib={lib} />
      </Card>
    </>
  );
}
