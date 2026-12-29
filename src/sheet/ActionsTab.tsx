import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { ACTIVATIONS, attackOutcome, attackTest, currentSpeed, damageRoll, newId, rollAttackDamage, suggestedCompanions, turnPlan, WEAPON_ATTACK_PREFIX, wildShapeLimits, type Attack, type D20Mode, type TurnItem, type TurnNotes } from '@/rules';
import { Button, Card, CommitField, Field, Row, Stepper, T } from '@/ui/kit';
import { Hint } from '@/ui/Hint';
import { Radius, Space, useColors } from '@/ui/theme';

import { rollTest, type SheetContext } from './context';
import { EffectToggle } from './EffectToggle';
import { FeatureRollButton } from './FeatureRollButton';

const TURN_KEYS: (keyof TurnNotes)[] = ['action', 'bonus', 'reaction', 'move'];

/** Like the Actions tab of an online sheet: attacks first, then features grouped by how they are used. */
export function ActionsTab({ ctx }: { ctx: SheetContext }) {
  const { ch, t, save } = ctx;
  const [adding, setAdding] = useState(false);
  const grouped = ACTIVATIONS.filter((a) => a !== 'always')
    .map((a) => ({ a, features: ch.features.filter((f) => f.activation === a) }))
    .filter((g) => g.features.length > 0);

  const shapes = !!wildShapeLimits(ch) || ch.spells.some((s) => /polymorph/.test(s.spellId ?? s.id));
  const companions = ch.companions ?? [];
  const showCompanions = companions.length > 0 || suggestedCompanions(ch).length > 0;

  return (
    <>
      <Hint text="hints.actions" />
      {shapes ? <Button label={`🐾 ${t('wildShape.open')}`} onPress={() => router.push(`/character/${ch.id}/wildshape`)} /> : null}
      {showCompanions ? (
        <Button
          kind="secondary"
          label={`🦉 ${t('companions.open')}${companions.length ? ` · ${companions.map((x) => `${x.name} ${x.hp.current}/${x.hp.max}`).join(', ')}` : ''}`}
          onPress={() => router.push(`/character/${ch.id}/companions`)}
        />
      ) : null}
      <TurnCard ctx={ctx} />
      <TargetCard ctx={ctx} />
      <Card title={t('attacks.title')}>
        {ch.attacks.length === 0 && !adding ? <T kind="muted">{t('attacks.none')}</T> : null}
        {ch.attacks.map((a) => (
          <AttackRow key={a.id} ctx={ctx} attack={a} />
        ))}
        {adding ? (
          <AttackForm
            ctx={ctx}
            onDone={(attack) => {
              if (attack) save({ ...ch, attacks: [...ch.attacks, attack] });
              setAdding(false);
            }}
          />
        ) : (
          <>
            {ch.attacks.length ? <T kind="muted">{t('attacks.tapHint')}</T> : null}
            <T kind="muted">{t('attacks.fromWeapons')}</T>
            <Button kind="secondary" label={`+ ${t('attacks.add')}`} onPress={() => setAdding(true)} />
          </>
        )}
      </Card>

      <Card title={t('sheet.actionsByType')}>
        {grouped.length === 0 ? <T kind="muted">{t('sheet.noActionFeatures')}</T> : null}
        {grouped.map(({ a, features }) => (
          <View key={a} style={{ gap: Space.xs }}>
            <T kind="label">{t(`activations.${a}`)}</T>
            {features.map((f) => (
              <Row key={f.id} style={{ flexWrap: 'nowrap', justifyContent: 'space-between' }}>
                <T style={{ flex: 1 }}>
                  {f.name}
                  {f.uses ? ` (${f.uses.max - f.uses.used}/${f.uses.max})` : ''}
                </T>
                <FeatureRollButton ctx={ctx} feature={f} />
                <EffectToggle ctx={ctx} feature={f} compact />
              </Row>
            ))}
          </View>
        ))}
      </Card>

    </>
  );
}

/**
 * My turn at a glance: what you can do with your Action, Bonus Action and Reaction (attacks,
 * features with that activation and ready spells) and how far you can move, each with your notes.
 */
function TurnCard({ ctx }: { ctx: SheetContext }) {
  const { ch, t, save } = ctx;
  const c = useColors();
  const plan = turnPlan(ch, currentSpeed(ch));
  const items = (k: keyof TurnNotes): TurnItem[] => (k === 'move' ? [] : plan[k]);
  const label = (x: TurnItem) => (x.kind === 'basic' ? t(`turn.basic.${x.name as 'opportunityAttack'}`) : x.name);
  return (
    <Card title={t('turn.title')}>
      {TURN_KEYS.map((k) => (
        <View key={k} style={{ gap: Space.xs }}>
          <T kind="label">{`${t(`turn.${k}`)} · ${t(`turn.${k}Hint`)}`}</T>
          {k === 'move' ? <T style={{ fontWeight: '700' }}>{t('sheet.speedValue', { speed: plan.speed })}</T> : null}
          {items(k).length ? (
            <Row style={{ gap: Space.xs }}>
              {items(k).map((x, i) => (
                <View key={`${x.kind}-${x.id ?? x.name}-${i}`} style={{ borderRadius: Radius.md, borderWidth: 1, borderColor: x.kind === 'spell' ? c.accent : c.border, paddingHorizontal: Space.sm, paddingVertical: 4 }}>
                  <T style={{ fontSize: 13 }}>
                    {x.kind === 'spell' ? '✦ ' : ''}
                    {label(x)}
                    {x.detail ? <T kind="muted" style={{ fontSize: 12 }}>{` ${x.kind === 'spell' ? t('turn.spellLevel', { level: x.detail }) : x.detail}`}</T> : null}
                  </T>
                </View>
              ))}
            </Row>
          ) : null}
          <CommitField label={t('turn.notes')} value={ch.turnNotes[k]} multiline onCommit={(text) => save({ ...ch, turnNotes: { ...ch.turnNotes, [k]: text } })} />
        </View>
      ))}
    </Card>
  );
}

/** What you are attacking: a name and its AC, so attack rolls say hit or miss. */
function TargetCard({ ctx }: { ctx: SheetContext }) {
  const { ch, t, save } = ctx;
  const target = ch.target;
  if (!target) {
    return <Button kind="secondary" label={`🎯 ${t('attacks.target.set')}`} onPress={() => save({ ...ch, target: { name: '', ac: 12 } })} />;
  }
  return (
    <Card title={`🎯 ${t('attacks.target.title')}`}>
      <CommitField label={t('attacks.target.name')} value={target.name} onCommit={(name) => save({ ...ch, target: { ...target, name } })} />
      <Stepper label={t('attacks.target.ac')} value={target.ac ?? 10} min={1} max={40} onChange={(ac) => save({ ...ch, target: { ...target, ac } })} />
      <Button kind="secondary" label={t('attacks.target.clear')} onPress={() => save({ ...ch, target: undefined })} />
    </Card>
  );
}

function AttackRow({ ctx, attack }: { ctx: SheetContext; attack: Attack }) {
  const { ch, t, save, report } = ctx;
  const c = useColors();
  const [editing, setEditing] = useState(false);
  const [open, setOpen] = useState(false);

  if (editing) {
    return (
      <AttackForm
        ctx={ctx}
        initial={attack}
        onDone={(next) => {
          if (next) save({ ...ch, attacks: ch.attacks.map((a) => (a.id === attack.id ? next : a)) });
          setEditing(false);
        }}
      />
    );
  }
  const test = attackTest(ch, attack);
  const dmg = damageRoll(attack.damage);
  const fromWeapon = attack.id.startsWith(WEAPON_ATTACK_PREFIX);

  const rollHit = (mode?: D20Mode) => {
    if (!test) return;
    let natural: number | undefined;
    let total = 0;
    const lines = rollTest(t, t('attacks.rollHit', { name: attack.name }), mode ? { ...test, mode, reasons: [] } : test, (n, sum) => {
      natural = n;
      total = sum;
    });
    const target = ch.target;
    if (target?.ac) {
      const out = attackOutcome(total, natural, target.ac);
      lines.push(t(`attacks.target.${out}`, { name: target.name || t('attacks.target.it'), ac: target.ac }));
    } else if (natural === 20) lines.push(t('attacks.crit'));
    else if (natural === 1) lines.push(t('attacks.natOne'));
    report(lines);
  };
  const rollDamage = (crit: boolean) => {
    const r = rollAttackDamage(attack, crit);
    if (!r) return;
    const lines = [t('attacks.damageResult', { name: attack.name, total: r.total, type: r.type }), `${t('attacks.damageDetail', { dice: r.dice.join(', ') })} · ${r.expression}`];
    if (r.raised) lines.push(t(attack.rolls?.rerollLow ? 'attacks.gwfReroll' : 'attacks.gwfRaised'));
    if (r.other !== undefined) lines.push(t('attacks.savage', { other: r.other }));
    report(lines);
  };

  return (
    <View style={{ borderRadius: Radius.md, backgroundColor: c.surfaceAlt, padding: Space.xs, gap: Space.xs }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: Space.xs, minHeight: 48 }}>
        <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} onPress={() => setOpen(!open)} style={{ flex: 1, minHeight: 44, justifyContent: 'center', paddingHorizontal: Space.xs }}>
          <T style={{ fontWeight: '700' }}>{attack.name}</T>
          {attack.range || attack.notes ? <T kind="muted">{[attack.range, attack.notes].filter(Boolean).join(' · ')}</T> : null}
        </Pressable>
        {attack.bonus ? (
          test ? (
            <Button label={attack.bonus} accessibilityLabel={t('attacks.rollHitAria', { name: attack.name })} onPress={() => rollHit()} style={{ minHeight: 40, paddingHorizontal: Space.sm }} />
          ) : (
            <T style={{ fontWeight: '800', color: c.accent }}>{attack.bonus}</T>
          )
        ) : null}
        {attack.damage ? (
          dmg ? (
            <Button kind="secondary" label={attack.damage} accessibilityLabel={t('attacks.rollDamageAria', { name: attack.name })} onPress={() => rollDamage(false)} style={{ minHeight: 40, paddingHorizontal: Space.sm, maxWidth: 150 }} />
          ) : (
            <T>{attack.damage}</T>
          )
        ) : null}
      </View>
      {open ? (
        <View style={{ gap: Space.sm, paddingHorizontal: Space.xs, paddingBottom: Space.xs }}>
          <Row>
            {test ? <Button kind="secondary" label={t('attacks.advantage')} onPress={() => rollHit('advantage')} /> : null}
            {test ? <Button kind="secondary" label={t('attacks.disadvantage')} onPress={() => rollHit('disadvantage')} /> : null}
            {dmg ? <Button kind="secondary" label={t('attacks.critDamage')} onPress={() => rollDamage(true)} /> : null}
          </Row>
          {fromWeapon ? (
            <T kind="muted">{t('attacks.weaponRow')}</T>
          ) : (
            <Row>
              <Button kind="secondary" label={t('common.edit')} onPress={() => setEditing(true)} />
              <Button kind="secondary" label={t('common.delete')} onPress={() => save({ ...ch, attacks: ch.attacks.filter((a) => a.id !== attack.id) })} />
            </Row>
          )}
        </View>
      ) : null}
    </View>
  );
}

function AttackForm({ ctx, initial, onDone }: { ctx: SheetContext; initial?: Attack; onDone: (attack?: Attack) => void }) {
  const { ch, t, save } = ctx;
  const [d, setD] = useState<Attack>(() => initial ?? { id: newId(), name: '', bonus: '', damage: '', range: '', notes: '' });
  const set = (patch: Partial<Attack>) => setD({ ...d, ...patch });

  return (
    <View style={{ gap: Space.sm }}>
      <Field label={t('attacks.name')} value={d.name} onChangeText={(name) => set({ name })} autoFocus={!initial} />
      <Field label={t('attacks.bonus')} placeholder={t('attacks.bonusPlaceholder')} value={d.bonus} onChangeText={(bonus) => set({ bonus })} />
      <Field label={t('attacks.damage')} placeholder={t('attacks.damagePlaceholder')} value={d.damage} onChangeText={(damage) => set({ damage })} />
      <Field label={t('attacks.range')} value={d.range} onChangeText={(range) => set({ range })} />
      <Field label={t('attacks.notes')} value={d.notes} onChangeText={(notes) => set({ notes })} />
      <Row>
        <Button
          label={initial ? t('common.save') : t('common.add')}
          disabled={!d.name.trim()}
          onPress={() => onDone({ ...d, name: d.name.trim(), bonus: d.bonus.trim(), damage: d.damage.trim(), range: d.range.trim(), notes: d.notes.trim() })}
        />
        <Button kind="secondary" label={t('common.cancel')} onPress={() => onDone()} />
        {initial ? (
          <Button
            kind="secondary"
            label={t('common.delete')}
            onPress={() => {
              save({ ...ch, attacks: ch.attacks.filter((a) => a.id !== initial.id) });
              onDone();
            }}
          />
        ) : null}
      </Row>
    </View>
  );
}
