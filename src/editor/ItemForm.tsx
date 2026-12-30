/** Form for one species, background, feat or subclass. Calls `onChange` with the whole new item. */
import { View } from 'react-native';

import { loc } from '@/builder/labels';
import { formatItemLines, parseItemLines, type EditableItem, type EditableKind } from '@/content/packs';
import type { BackgroundDef, FeatDef, ItemDef, ItemEffects, LoreDef, Size, SpeciesDef, SubclassDef } from '@/content/types';
import { FEAT_CATEGORIES, ITEM_CATEGORIES, ITEM_SLOTS, RARITIES } from '@/content/types';
import { useI18n } from '@/i18n';
import type { Library } from '@/rules/builder';
import { ABILITIES, DAMAGE_TYPES, SKILL_LIST, type Ability, type Skill } from '@/rules/types';
import { Card, SwitchRow, T } from '@/ui/kit';
import { Space } from '@/ui/theme';

import { ChipPicker, NumberBox, TextBox } from './fields';
import { ChoicesEditor, FeaturesEditor, GrantsEditor } from './parts';

const SIZES: Size[] = ['tiny', 'small', 'medium', 'large'];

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
        {kind !== 'feats' && kind !== 'items' && kind !== 'lore' ? <TextBox label={t('content.fields.summary')} value={common.summary} onChange={(summary) => onChange({ ...item, summary } as EditableItem)} /> : null}
        <TextBox label={t('content.fields.nameTr')} value={common.tr?.name} onChange={(name) => onChange({ ...item, tr: { ...common.tr, name: name || undefined } })} />
        {kind !== 'feats' && kind !== 'items' && kind !== 'lore' ? (
          <TextBox label={t('content.fields.summaryTr')} value={common.tr?.summary} onChange={(summary) => onChange({ ...item, tr: { ...common.tr, summary: summary || undefined } } as EditableItem)} />
        ) : null}
      </Card>
      {kind === 'species' ? <SpeciesFields item={item as SpeciesDef} onChange={onChange} lib={lib} /> : null}
      {kind === 'backgrounds' ? <BackgroundFields item={item as BackgroundDef} onChange={onChange} lib={lib} /> : null}
      {kind === 'feats' ? <FeatFields item={item as FeatDef} onChange={onChange} lib={lib} /> : null}
      {kind === 'subclasses' ? <SubclassFields item={item as SubclassDef} onChange={onChange} lib={lib} /> : null}
      {kind === 'items' ? <ItemFields item={item as ItemDef} onChange={onChange} /> : null}
      {kind === 'lore' ? <LoreFields item={item as LoreDef} onChange={onChange} /> : null}
    </>
  );
}

function LoreFields({ item, onChange }: { item: LoreDef; onChange: (x: LoreDef) => void }) {
  const { t } = useI18n();
  return (
    <Card>
      <TextBox label={t('content.fields.loreCategory')} hint={t('content.fields.loreCategoryHint')} value={item.category} onChange={(category) => onChange({ ...item, category: category || undefined })} />
      <TextBox label={t('content.fields.text')} value={item.text} onChange={(text) => onChange({ ...item, text })} multiline />
      <TextBox label={t('content.fields.textTr')} value={item.tr?.text} onChange={(text) => onChange({ ...item, tr: { ...item.tr, text: text || undefined } })} multiline />
      <TextBox label={t('content.fields.loreUrl')} hint={t('content.fields.loreUrlHint')} value={item.url} onChange={(url) => onChange({ ...item, url: url.trim() || undefined })} />
      <TextBox label={t('content.fields.loreUrlTr')} value={item.tr?.url} onChange={(url) => onChange({ ...item, tr: { ...item.tr, url: url.trim() || undefined } })} />
    </Card>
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

/** Catalogue item: category, rarity, attunement, worn slot and the effects the sheet counts. */
function ItemFields({ item, onChange }: { item: ItemDef; onChange: (x: ItemDef) => void }) {
  const { t } = useI18n();
  const eff = item.effects ?? {};
  const setEff = (patch: Partial<ItemEffects>) => onChange({ ...item, effects: { ...eff, ...patch } });
  const num = (label: string, key: 'bonus' | 'ac' | 'saves' | 'spellAttack' | 'spellDc' | 'speed') => (
    <NumberBox label={label} value={eff[key]} onChange={(v) => setEff({ [key]: v || undefined })} />
  );
  return (
    <>
      <Card>
        <ChipPicker label={t('content.fields.itemCategory')} values={ITEM_CATEGORIES} selected={[item.category]} single onChange={([category]) => onChange({ ...item, category })} labelOf={(k) => t(`items.categories.${k}`)} />
        <ChipPicker
          label={t('content.fields.rarity')}
          values={['none', ...RARITIES] as const}
          selected={[item.rarity ?? 'none']}
          single
          onChange={([r]) => onChange({ ...item, rarity: r === 'none' ? undefined : r })}
          labelOf={(k) => (k === 'none' ? t('content.fields.rarityNone') : t(`items.rarities.${k}`))}
        />
        <SwitchRow label={t('content.fields.attunement')} value={!!item.attunement} onChange={(on) => onChange({ ...item, attunement: on ? true : undefined })} />
        <ChipPicker
          label={t('content.fields.slot')}
          values={['none', ...ITEM_SLOTS] as const}
          selected={[item.slot ?? 'none']}
          single
          onChange={([s]) => onChange({ ...item, slot: s === 'none' ? undefined : s })}
          labelOf={(k) => (k === 'none' ? t('content.fields.slotNone') : t(`items.slots.${k}`))}
        />
        <NumberBox label={t('content.fields.cost')} value={item.cost} onChange={(cost) => onChange({ ...item, cost })} />
        <NumberBox label={t('content.fields.weight')} value={item.weight} onChange={(weight) => onChange({ ...item, weight })} />
        <TextBox label={t('content.fields.text')} value={item.text} multiline onChange={(text) => onChange({ ...item, text })} />
        <TextBox label={t('content.fields.textTr')} value={item.tr?.text} multiline onChange={(text) => onChange({ ...item, tr: { ...item.tr, text: text || undefined } })} />
      </Card>
      <Card title={t('content.fields.effects')}>
        {num(t('content.fields.bonus'), 'bonus')}
        {num(t('content.fields.acBonus'), 'ac')}
        {num(t('content.fields.saveBonus'), 'saves')}
        {num(t('content.fields.spellAttack'), 'spellAttack')}
        {num(t('content.fields.spellDc'), 'spellDc')}
        {num(t('content.fields.speedBonus'), 'speed')}
        <ChipPicker label={t('defenses.resistances')} values={DAMAGE_TYPES} selected={eff.resistances ?? []} onChange={(resistances) => setEff({ resistances: resistances.length ? resistances : undefined })} labelOf={(k) => t(`damageTypes.${k}`)} />
        <ChipPicker label={t('defenses.immunities')} values={DAMAGE_TYPES} selected={eff.immunities ?? []} onChange={(immunities) => setEff({ immunities: immunities.length ? immunities : undefined })} labelOf={(k) => t(`damageTypes.${k}`)} />
        <T kind="muted">{t('content.fields.itemStatsHint')}</T>
      </Card>
    </>
  );
}
