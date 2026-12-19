/** Top of the sheet: summary, quick stats, Hit Points with death saves, and the six abilities. */
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import {
  ABILITIES,
  abilityCheck,
  abilityModifier,
  currentSpeed,
  deathSave,
  exhaustionD20Penalty,
  formatModifier,
  heal,
  initiativeBonus,
  isDead,
  isDying,
  passivePerception,
  proficiencyBonus,
  rollD20,
  setTempHp,
  spellAttackBonus,
  spellSaveDC,
  takeDamage,
} from '@/rules';
import { titleCase } from '@/ui/format';
import { Button, Card, Chip, Field, Pips, Row, StatTile, T } from '@/ui/kit';
import { Radius, Space, useColors } from '@/ui/theme';

import { rollTest, type SheetContext } from './context';

export function SummaryRow({ ctx }: { ctx: SheetContext }) {
  const { ch, t, save } = ctx;
  return (
    <Row style={{ justifyContent: 'space-between' }}>
      <T kind="muted" style={{ flexShrink: 1 }}>
        {t('characters.summary', { species: titleCase(ch.species), className: titleCase(ch.className), level: ch.level })}
        {ch.subclass ? ` · ${ch.subclass}` : ''}
      </T>
      <Row>
        <Chip
          label={`★ ${t('sheet.inspiration')}`}
          selected={ch.heroicInspiration}
          onPress={() => save({ ...ch, heroicInspiration: !ch.heroicInspiration })}
        />
        <Button kind="secondary" label={t('common.edit')} onPress={() => router.push(`/character/${ch.id}/edit`)} />
        <Button kind="secondary" label={t('print.button')} onPress={() => router.push(`/character/${ch.id}/print`)} />
      </Row>
    </Row>
  );
}

export function QuickStats({ ctx }: { ctx: SheetContext }) {
  const { ch, t, report } = ctx;
  const dc = spellSaveDC(ch);
  const atk = spellAttackBonus(ch);
  return (
    <Row style={{ gap: Space.sm }}>
      <StatTile label={t('sheet.armorClass')} value={String(ch.armorClass)} />
      <StatTile
        label={t('sheet.initiative')}
        value={formatModifier(initiativeBonus(ch))}
        onPress={() => {
          // Initiative is a DEX check: Exhaustion applies; Invisible gives Advantage (2024).
          const r = rollD20(initiativeBonus(ch) + exhaustionD20Penalty(ch.exhaustion), ch.conditions.includes('invisible') ? 'advantage' : 'normal');
          report([t('sheet.rollResult', { label: t('sheet.initiative'), total: r.total })]);
        }}
      />
      <StatTile label={t('sheet.speed')} value={t('sheet.speedValue', { speed: currentSpeed(ch) })} />
      <StatTile label={t('sheet.proficiency')} value={formatModifier(proficiencyBonus(ch.level))} />
      <StatTile label={t('sheet.passivePerception')} value={String(passivePerception(ch))} />
      {dc !== undefined ? <StatTile label={t('sheet.spellSaveDC')} value={String(dc)} /> : null}
      {atk !== undefined ? <StatTile label={t('sheet.spellAttack')} value={formatModifier(atk)} /> : null}
    </Row>
  );
}

export function HitPoints({ ctx }: { ctx: SheetContext }) {
  const { ch, rules, t, apply } = ctx;
  const c = useColors();
  const [amount, setAmount] = useState('');
  const amt = Math.max(0, parseInt(amount, 10) || 0);
  const dead = isDead(ch);
  const atZero = ch.hp.current === 0;

  const act = (fn: () => void) => {
    fn();
    setAmount('');
  };

  return (
    <Card title={t('sheet.hitPoints')}>
      <Row style={{ justifyContent: 'space-between' }}>
        <T kind="big" style={{ fontSize: 40, lineHeight: 46, color: atZero ? c.danger : c.text }}>
          {ch.hp.current} / {ch.hp.max}
        </T>
        {ch.hp.temp > 0 ? (
          <T kind="big" style={{ color: c.accent }}>
            +{ch.hp.temp} {t('sheet.temp')}
          </T>
        ) : null}
      </Row>
      {dead ? <T style={{ color: c.danger, fontWeight: '800' }}>{t('sheet.dead')}</T> : null}
      {atZero && !dead ? <DeathSaves ctx={ctx} /> : null}
      <Field label={t('sheet.amount')} keyboardType="number-pad" value={amount} onChangeText={setAmount} placeholder="0" />
      <Row>
        <Button kind="danger" label={t('sheet.damage')} disabled={!amt || dead} onPress={() => act(() => apply(takeDamage(ch, amt)))} />
        {atZero && !dead ? (
          <Button kind="danger" label={t('sheet.critical')} disabled={!amt} onPress={() => act(() => apply(takeDamage(ch, amt, true)))} />
        ) : null}
        <Button label={t('sheet.heal')} disabled={!amt || dead} onPress={() => act(() => apply(heal(ch, amt, rules)))} />
        <Button kind="secondary" label={t('sheet.temp')} disabled={!amt || dead} onPress={() => act(() => apply(setTempHp(ch, amt)))} />
      </Row>
    </Card>
  );
}

function DeathSaves({ ctx }: { ctx: SheetContext }) {
  const { ch, rules, t, apply } = ctx;
  const c = useColors();
  const stable = ch.deathSaves.successes >= 3;
  return (
    <View style={{ backgroundColor: c.surfaceAlt, borderRadius: Radius.md, padding: Space.md, gap: Space.sm }}>
      <T kind="label">{t('deathSaves.title')}</T>
      <Row style={{ justifyContent: 'space-between' }}>
        <T>{t('deathSaves.successes')}</T>
        <Pips filled={ch.deathSaves.successes} total={3} color={c.success} />
      </Row>
      <Row style={{ justifyContent: 'space-between' }}>
        <T>{t('deathSaves.failures')}</T>
        <Pips filled={ch.deathSaves.failures} total={3} color={c.danger} />
      </Row>
      {stable ? (
        <T style={{ color: c.success, fontWeight: '700' }}>{t('deathSaves.stable')}</T>
      ) : (
        <Button
          label={t('deathSaves.roll')}
          disabled={!isDying(ch)}
          onPress={() => {
            const natural = rollD20(0).total;
            apply(deathSave(ch, natural, rules), [`d20: ${natural}`]);
          }}
        />
      )}
    </View>
  );
}

export function Abilities({ ctx }: { ctx: SheetContext }) {
  const { ch, t, report } = ctx;
  const c = useColors();
  return (
    <Card>
      <Row style={{ justifyContent: 'space-between' }}>
        {ABILITIES.map((a) => (
          <Pressable
            key={a}
            accessibilityRole="button"
            accessibilityLabel={`${t(`abilityNames.${a}`)} ${ch.abilities[a]}, ${formatModifier(abilityModifier(ch.abilities[a]))}`}
            onPress={() => report(rollTest(t, t(`abilityNames.${a}`), abilityCheck(ch, a)))}
            style={({ pressed }) => ({
              alignItems: 'center',
              minWidth: 48,
              minHeight: 44,
              paddingVertical: Space.sm,
              borderRadius: Radius.md,
              backgroundColor: pressed ? c.surfaceAlt : 'transparent',
            })}>
            <T kind="label">{t(`abilities.${a}`)}</T>
            <T kind="big">{formatModifier(abilityModifier(ch.abilities[a]))}</T>
            <T kind="muted">{ch.abilities[a]}</T>
          </Pressable>
        ))}
      </Row>
    </Card>
  );
}
