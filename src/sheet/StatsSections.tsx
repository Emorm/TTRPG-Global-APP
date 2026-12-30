/** Abilities, Saves & Senses; Speed & Defenses; Proficiencies & Training. */
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { TermText, useExplain } from '@/ui/Terms';

import {
  activeMods,
  ARMOR_TRAINING,
  CONDITIONS,
  modValue,
  currentSpeed,
  DAMAGE_TYPES,
  exhaustionSpeedPenalty,
  formatModifier,
  passiveScore,
  proficiencyBonus,
  WEAPON_TRAINING,
  type Condition,
  type DamageType,
  type Defenses,
  type SourcedModifier,
} from '@/rules';
import { Button, Card, Chip, CommitField, Row, SwitchRow, T } from '@/ui/kit';

import type { SheetContext } from './context';
import { Abilities, QuickStats } from './Overview';
import { SavingThrows } from './SkillsTab';

export function AbilitiesSection({ ctx }: { ctx: SheetContext }) {
  const { ch, t } = ctx;
  const explain = useExplain();
  const passive = (skill: 'perception' | 'insight' | 'investigation', label: string) => {
    const score = passiveScore(ch, skill);
    return (
      <Line
        label={label}
        value={String(score)}
        onPress={() => explain({ title: label, text: t('glossary.passiveText', { skill: t(`skills.${skill}`), score, bonus: formatModifier(score - 10) }) })}
      />
    );
  };
  return (
    <>
      <Abilities ctx={ctx} />
      <SavingThrows ctx={ctx} />
      <Card title={t('layout.senses')}>
        {passive('perception', t('sheet.passivePerception'))}
        {passive('insight', t('layout.passiveInsight'))}
        {passive('investigation', t('layout.passiveInvestigation'))}
        {ch.senses ? <TermText kind="muted" text={ch.senses} /> : null}
      </Card>
      <QuickStats ctx={ctx} />
      <BonusesCard ctx={ctx} />
    </>
  );
}

/** Every bonus from features, feats, items and active effects, so the numbers can be checked. */
function BonusesCard({ ctx }: { ctx: SheetContext }) {
  const { ch, t } = ctx;
  const mods = activeMods(ch);
  if (!mods.length) return null;
  const what = (m: SourcedModifier) => {
    const parts: string[] = [t(`bonuses.targets.${m.target}`)];
    if (m.skill) parts.push(t(`skills.${m.skill}`));
    else if (m.ability) parts.push((Array.isArray(m.ability) ? m.ability : [m.ability]).map((a) => t(`abilityNames.${a}`)).join(', '));
    if (m.weapons) parts.push(m.weapons.join(', '));
    else if (m.weapon && m.weapon !== 'any') parts.push(t(`bonuses.weapon.${m.weapon}`));
    if (m.when) parts.push(t(`bonuses.when.${m.when}`));
    return parts.join(' · ');
  };
  const value = (m: SourcedModifier) => {
    const v = modValue(ch, m);
    if (m.advantage && v === 0) return t('bonuses.advantage');
    if (m.minD20 && v === 0) return t('bonuses.minD20', { min: m.minD20 });
    return typeof v === 'number' ? formatModifier(v) : `+${v}`;
  };
  return (
    <Card title={t('bonuses.title')}>
      {mods.map((m, i) => (
        <Row key={i} style={{ justifyContent: 'space-between', flexWrap: 'nowrap', gap: 8 }}>
          <View style={{ flexShrink: 1 }}>
            <T style={{ fontWeight: '600' }}>{m.label}</T>
            <T kind="muted">{what(m)}</T>
          </View>
          <T kind="big" style={{ fontSize: 18 }}>
            {value(m)}
          </T>
        </Row>
      ))}
    </Card>
  );
}

function Line({ label, value, onPress }: { label: string; value: string; onPress?: () => void }) {
  const row = (
    <Row style={{ justifyContent: 'space-between', flexWrap: 'nowrap' }}>
      <T style={{ flexShrink: 1 }}>{label}</T>
      <T kind="big" style={{ fontSize: 20 }}>
        {value}
      </T>
    </Row>
  );
  return onPress ? (
    <Pressable accessibilityRole="button" accessibilityHint={label} onPress={onPress} style={{ minHeight: 44, justifyContent: 'center' }}>
      {row}
    </Pressable>
  ) : (
    row
  );
}

type DamageKey = 'resistances' | 'immunities' | 'vulnerabilities';
const DAMAGE_KEYS: DamageKey[] = ['resistances', 'immunities', 'vulnerabilities'];
const DAMAGE_RULE = { resistances: 'resistance', immunities: 'immunity', vulnerabilities: 'vulnerability' } as const;

export function DefensesSection({ ctx }: { ctx: SheetContext }) {
  const explain = useExplain();
  const { ch, t, save } = ctx;
  const [editing, setEditing] = useState(false);
  const d = ch.defenses;
  const setDefenses = (next: Partial<Defenses>) => save({ ...ch, defenses: { ...d, ...next } });
  const flip = <X,>(list: X[], x: X) => (list.includes(x) ? list.filter((y) => y !== x) : [...list, x]);
  const speedPenalty = exhaustionSpeedPenalty(ch.exhaustion);

  return (
    <>
      <Card title={t('sheet.speed')}>
        <Line label={t('sheet.speed')} value={t('sheet.speedValue', { speed: currentSpeed(ch) })} onPress={() => explain({ title: t('sheet.speed'), text: t('glossary.speedText') })} />
        {speedPenalty ? <T kind="muted">{`${t('sheet.exhaustion')}: ${t('sheet.speedValue', { speed: speedPenalty })}`}</T> : null}
      </Card>

      <Card title={t('defenses.title')}>
        {DAMAGE_KEYS.map((k) => (
          <DefenseList
            key={k}
            label={t(`defenses.${k}`)}
            editing={editing}
            all={DAMAGE_TYPES}
            chosen={d[k]}
            name={(x: DamageType) => t(`damageTypes.${x}`)}
            onExplain={(x) => explain({ title: `${t(`defenses.${k}`)}: ${t(`damageTypes.${x}`)}`, text: t(`glossary.${DAMAGE_RULE[k]}.text`) })}
            onToggle={(x) => setDefenses({ [k]: flip(d[k], x) })}
            none={t('layout.none')}
          />
        ))}
        <DefenseList
          label={t('defenses.conditionImmunities')}
          editing={editing}
          all={CONDITIONS}
          chosen={d.conditionImmunities}
          name={(x: Condition) => t(`conditions.${x}.name`)}
          onExplain={(x) => explain(`condition-${x}`)}
          onToggle={(x) => setDefenses({ conditionImmunities: flip(d.conditionImmunities, x) })}
          none={t('layout.none')}
        />
        {editing ? (
          <SwitchRow label={t('defenses.exhaustionImmune')} value={!!d.exhaustionImmune} onChange={(v) => setDefenses({ exhaustionImmune: v || undefined })} />
        ) : d.exhaustionImmune ? (
          <TermText text={t('defenses.exhaustionImmune')} />
        ) : null}
        <Button kind="secondary" label={editing ? t('layout.done') : t('layout.edit')} onPress={() => setEditing(!editing)} />
      </Card>

      <Card>
        <CommitField label={t('training.senses')} placeholder={t('training.sensesPlaceholder')} value={ch.senses} multiline onCommit={(senses) => save({ ...ch, senses })} />
      </Card>
    </>
  );
}

function DefenseList<X extends string>({
  label,
  editing,
  all,
  chosen,
  name,
  onToggle,
  onExplain,
  none,
}: {
  label: string;
  editing: boolean;
  all: readonly X[];
  chosen: X[];
  name: (x: X) => string;
  onToggle: (x: X) => void;
  /** Tap a listed value to read what it means. */
  onExplain?: (x: X) => void;
  none: string;
}) {
  return (
    <>
      <T kind="label">{label}</T>
      {editing ? (
        <Row>
          {all.map((x) => (
            <Chip key={x} label={name(x)} selected={chosen.includes(x)} onPress={() => onToggle(x)} />
          ))}
        </Row>
      ) : chosen.length ? (
        <Row>
          {chosen.map((x) => (
            <Chip key={x} label={name(x)} onPress={() => onExplain?.(x)} />
          ))}
        </Row>
      ) : (
        <T kind="muted">{none}</T>
      )}
    </>
  );
}

export function TrainingSection({ ctx }: { ctx: SheetContext }) {
  const { ch, t } = ctx;
  const explain = useExplain();
  const tr = ch.training;
  const none = t('layout.none');
  const armor = ARMOR_TRAINING.filter((a) => tr.armor.includes(a)).map((a) => t(`training.${a}`));
  const weapons = [...WEAPON_TRAINING.filter((w) => tr.weapons.includes(w)).map((w) => t(`training.${w}`)), tr.otherWeapons].filter(Boolean);
  // Tap a row: armor explains armor training, weapons show your attacks, tools open their checks.
  const rows: [string, string, (() => void) | undefined][] = [
    [t('training.armor'), armor.join(', '), () => explain({ title: t('print.ref.armorTrainingName'), text: t('print.ref.armorTraining') })],
    [t('training.weapons'), weapons.join(', '), ctx.goTo ? () => ctx.goTo?.('actions') : undefined],
    [t('training.tools'), tr.tools, ctx.goTo ? () => ctx.goTo?.('skills') : undefined],
    [t('training.languages'), tr.languages, () => explain({ title: t('training.languages'), text: t('glossary.languagesText') })],
  ];

  return (
    <Card title={t('layout.trainingLong')}>
      <Line label={t('sheet.proficiency')} value={formatModifier(proficiencyBonus(ch.level))} onPress={() => explain('proficiency')} />
      {rows.map(([label, value, onPress]) => (
        <Pressable key={label} accessibilityRole="button" disabled={!onPress} onPress={onPress} style={{ gap: 2, minHeight: 44, justifyContent: 'center' }}>
          <T kind="label">{`${label}${onPress ? ' ›' : ''}`}</T>
          <T kind={value ? 'body' : 'muted'}>{value || none}</T>
        </Pressable>
      ))}
      <Button kind="secondary" label={t('layout.edit')} onPress={() => router.push(`/character/${ch.id}/edit`)} />
    </Card>
  );
}
