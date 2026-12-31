/** Quick stats, Hit Points with death saves, and the six abilities. */
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import {
  deathSaveMods,
  ABILITIES,
  abilityCheck,
  adjustDamage,
  liveDefenses,
  afterReactions,
  damageReactions,
  DAMAGE_TYPES,
  abilityModifier,
  currentSpeed,
  deathSave,
  formatModifier,
  heal,
  isDead,
  isDying,
  pbOf,
  naturalD20,
  rollD20,
  setTempHp,
  spellAttackBonus,
  spellSaveDC,
  takeDamage,
  type DamageType,
  otherSpeeds,
} from '@/rules';
import { Button, Card, Chip, Field, Panel, Pips, Row, StatTile, T } from '@/ui/kit';
import { useExplain } from '@/ui/Terms';
import { SpellNumberBreakdown } from './SpellsTab';
import { Radius, Space, useColors } from '@/ui/theme';

import { d20Detail, rollTest, type SheetContext } from './context';

/** Speed, Proficiency and spellcasting numbers. AC and Initiative are in the header. */
export function QuickStats({ ctx }: { ctx: SheetContext }) {
  const { ch, t } = ctx;
  const dc = spellSaveDC(ch);
  const atk = spellAttackBonus(ch);
  const others = otherSpeeds(ch);
  const explain = useExplain();
  const [spellNumber, setSpellNumber] = useState<'dc' | 'attack'>();
  const hint = t('explain.tapToSee');
  return (
    <View style={{ gap: Space.xs }}>
      <Row style={{ gap: Space.sm }}>
        <StatTile label={t('sheet.speed')} value={t('sheet.speedValue', { speed: currentSpeed(ch) })} accessibilityHint={hint} onPress={() => explain({ title: t('sheet.speed'), text: t('glossary.speedText') })} />
        <StatTile label={t('sheet.proficiency')} value={formatModifier(pbOf(ch))} accessibilityHint={hint} onPress={() => explain('proficiency')} />
        {dc !== undefined ? <StatTile label={t('sheet.spellSaveDC')} value={String(dc)} accessibilityHint={hint} onPress={() => setSpellNumber('dc')} /> : null}
        {atk !== undefined ? <StatTile label={t('sheet.spellAttack')} value={formatModifier(atk)} accessibilityHint={hint} onPress={() => setSpellNumber('attack')} /> : null}
      </Row>
      {others.length ? (
        <Pressable accessibilityRole="button" onPress={() => explain({ title: t('glossary.otherSpeedsTitle'), text: t('glossary.otherSpeedsText') })} style={{ minHeight: 32, justifyContent: 'center' }}>
          <T kind="muted">{`${others.map((s) => t(s.hover ? 'sheet.otherSpeedHover' : 'sheet.otherSpeed', { kind: t(`sheet.speedKinds.${s.kind}`), feet: s.feet })).join(' · ')} ›`}</T>
        </Pressable>
      ) : null}
      <Panel visible={!!spellNumber} title={spellNumber === 'dc' ? t('sheet.spellSaveDC') : t('sheet.spellAttack')} onClose={() => setSpellNumber(undefined)}>
        {spellNumber ? <SpellNumberBreakdown ctx={ctx} which={spellNumber} /> : null}
      </Panel>
    </View>
  );
}

export function HitPoints({ ctx }: { ctx: SheetContext }) {
  const { ch, rules, t, apply } = ctx;
  const c = useColors();
  const [amount, setAmount] = useState('');
  const [type, setType] = useState<DamageType | undefined>(undefined);
  const amt = Math.max(0, parseInt(amount, 10) || 0);
  const dead = isDead(ch);
  const atZero = ch.hp.current === 0;
  // Every damage type; the ones with a defense say so (Resistance halves, Immunity stops, Vulnerability doubles).
  const d = liveDefenses(ch);
  const mark = (x: DamageType) => (d.immunities.includes(x) ? ` · ${t('defenses.immuneShort')}` : d.resistances.includes(x) ? ` · ${t('defenses.resistShort')}` : d.vulnerabilities.includes(x) ? ` · ${t('defenses.vulnerableShort')}` : '');
  // Uncanny Dodge, Slow Fall…: switches that cut the damage before it is taken.
  const reactions = damageReactions(ch);
  const [using, setUsing] = useState<string[]>([]);
  const dmg = afterReactions(adjustDamage(amt, type, d), reactions.filter((r) => using.includes(r.id)));

  const act = (fn: () => void) => {
    fn();
    setAmount('');
    setType(undefined);
    setUsing([]);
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
      {amt ? (
        <>
          <T kind="label">{t('defenses.damageType')}</T>
          <Row>
            <Chip label={t('defenses.untyped')} selected={type === undefined} onPress={() => setType(undefined)} />
            {DAMAGE_TYPES.map((x) => (
              <Chip key={x} label={`${t(`damageTypes.${x}`)}${mark(x)}`} selected={type === x} onPress={() => setType(x)} />
            ))}
          </Row>
          {reactions.length ? (
            <Row>
              {reactions.map((r) => (
                <Chip
                  key={r.id}
                  label={`⤵ ${r.name} (${r.kind === 'halve' ? '½' : `−${r.amount}`})`}
                  selected={using.includes(r.id)}
                  onPress={() => setUsing(using.includes(r.id) ? using.filter((x) => x !== r.id) : [...using, r.id])}
                />
              ))}
            </Row>
          ) : null}
          {amt && dmg !== amt ? <T kind="muted">{t('defenses.adjusted', { amount: dmg })}</T> : null}
        </>
      ) : null}
      <Row>
        <Button kind="danger" label={t('sheet.damage')} disabled={!amt || dead} onPress={() => act(() => apply(takeDamage(ch, dmg)))} />
        {atZero && !dead ? (
          <Button kind="danger" label={t('sheet.critical')} disabled={!amt} onPress={() => act(() => apply(takeDamage(ch, dmg, true)))} />
        ) : null}
        <Button label={t('sheet.heal')} disabled={!amt || dead} onPress={() => act(() => apply(heal(ch, amt, rules)))} />
        <Button kind="secondary" label={t('sheet.temp')} disabled={!amt || dead} onPress={() => act(() => apply(setTempHp(ch, amt)))} />
      </Row>
    </Card>
  );
}

export function DeathSaves({ ctx }: { ctx: SheetContext }) {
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
            // Advantage from features (Durable), bonuses to saves (Bless) and Exhaustion.
            const mods = deathSaveMods(ch);
            const adv = mods.advantage;
            const r = rollD20(mods.flat, adv ? 'advantage' : 'normal', undefined, mods.dice);
            const natural = naturalD20(r) ?? r.total;
            const head = natural === 20 || natural === 1 ? t('sheet.rollResultNatural', { label: t('deathSaves.title'), total: r.total, natural }) : t('sheet.rollResult', { label: t('deathSaves.title'), total: r.total });
            const min = ch.itemEffects?.deathSaveMin;
            const raised = min && natural < min ? [t('deathSaves.countsAs', { natural, min })] : [];
            apply(deathSave(ch, natural, rules, r.total), [head, d20Detail(t, r, adv ? 'advantage' : 'normal', mods.flat), ...raised]);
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
