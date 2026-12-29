/** Abilities, Saves & Senses; Speed & Defenses; Proficiencies & Training. */
import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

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
  return (
    <>
      <Abilities ctx={ctx} />
      <SavingThrows ctx={ctx} />
      <Card title={t('layout.senses')}>
        <Line label={t('sheet.passivePerception')} value={String(passiveScore(ch, 'perception'))} />
        <Line label={t('layout.passiveInsight')} value={String(passiveScore(ch, 'insight'))} />
        <Line label={t('layout.passiveInvestigation')} value={String(passiveScore(ch, 'investigation'))} />
        {ch.senses ? <T kind="muted">{ch.senses}</T> : null}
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

function Line({ label, value }: { label: string; value: string }) {
  return (
    <Row style={{ justifyContent: 'space-between', flexWrap: 'nowrap' }}>
      <T style={{ flexShrink: 1 }}>{label}</T>
      <T kind="big" style={{ fontSize: 20 }}>
        {value}
      </T>
    </Row>
  );
}

type DamageKey = 'resistances' | 'immunities' | 'vulnerabilities';
const DAMAGE_KEYS: DamageKey[] = ['resistances', 'immunities', 'vulnerabilities'];

export function DefensesSection({ ctx }: { ctx: SheetContext }) {
  const { ch, t, save } = ctx;
  const [editing, setEditing] = useState(false);
  const d = ch.defenses;
  const setDefenses = (next: Partial<Defenses>) => save({ ...ch, defenses: { ...d, ...next } });
  const flip = <X,>(list: X[], x: X) => (list.includes(x) ? list.filter((y) => y !== x) : [...list, x]);
  const speedPenalty = exhaustionSpeedPenalty(ch.exhaustion);

  return (
    <>
      <Card title={t('sheet.speed')}>
        <Line label={t('sheet.speed')} value={t('sheet.speedValue', { speed: currentSpeed(ch) })} />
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
          onToggle={(x) => setDefenses({ conditionImmunities: flip(d.conditionImmunities, x) })}
          none={t('layout.none')}
        />
        {editing ? (
          <SwitchRow label={t('defenses.exhaustionImmune')} value={!!d.exhaustionImmune} onChange={(v) => setDefenses({ exhaustionImmune: v || undefined })} />
        ) : d.exhaustionImmune ? (
          <T>{t('defenses.exhaustionImmune')}</T>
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
  none,
}: {
  label: string;
  editing: boolean;
  all: readonly X[];
  chosen: X[];
  name: (x: X) => string;
  onToggle: (x: X) => void;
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
      ) : (
        <T kind={chosen.length ? 'body' : 'muted'}>{chosen.length ? chosen.map(name).join(', ') : none}</T>
      )}
    </>
  );
}

export function TrainingSection({ ctx }: { ctx: SheetContext }) {
  const { ch, t } = ctx;
  const tr = ch.training;
  const none = t('layout.none');
  const armor = ARMOR_TRAINING.filter((a) => tr.armor.includes(a)).map((a) => t(`training.${a}`));
  const weapons = [...WEAPON_TRAINING.filter((w) => tr.weapons.includes(w)).map((w) => t(`training.${w}`)), tr.otherWeapons].filter(Boolean);
  const rows: [string, string][] = [
    [t('training.armor'), armor.join(', ')],
    [t('training.weapons'), weapons.join(', ')],
    [t('training.tools'), tr.tools],
    [t('training.languages'), tr.languages],
  ];

  return (
    <Card title={t('layout.trainingLong')}>
      <Line label={t('sheet.proficiency')} value={formatModifier(proficiencyBonus(ch.level))} />
      {rows.map(([label, value]) => (
        <Row key={label} style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 2 }}>
          <T kind="label">{label}</T>
          <T kind={value ? 'body' : 'muted'}>{value || none}</T>
        </Row>
      ))}
      <Button kind="secondary" label={t('layout.edit')} onPress={() => router.push(`/character/${ch.id}/edit`)} />
    </Card>
  );
}
