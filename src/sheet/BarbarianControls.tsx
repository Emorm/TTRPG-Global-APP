import { View } from 'react-native';

import {
  ABILITIES,
  applyRelentlessRage,
  attackTest,
  canRelentlessRage,
  consumingRage,
  fanaticalFocusBonus,
  fanaticalFocusReady,
  featureRollExpression,
  isRageEffect,
  isRaging,
  isWildSurge,
  markFanaticalFocus,
  rageChoices,
  rageDamageBonus,
  barbarianLevel,
  rageEffect,
  rageNeedsExtending,
  rageOption,
  rageUnlimited,
  ragingElementsRoll,
  regainAllWithRage,
  regainsAllWithRage,
  relentlessRageDc,
  retaliationDamage,
  retaliationRow,
  roll,
  rollAttackDamage,
  rollDie,
  savingThrow,
  setRageOption,
  stormAuraRoll,
  wildSurgeLine,
  wildSurgeRolls,
  type BarbarianRoll,
  type ElementKind,
  type Feature,
} from '@/rules';
import type { TKey } from '@/i18n/translate';
import { Button, Chip, Row, T } from '@/ui/kit';
import { Space } from '@/ui/theme';

import { rollTest, type SheetContext } from './context';

const small = { minHeight: 36, paddingHorizontal: Space.sm };

/**
 * Barbarian buttons a plain Use can't do: the current Rage (its choices, extending it, 2014 level 20),
 * Relentless Rage's CON save, Fanatical Focus's reroll, the aura and element rolls with their DCs,
 * Retaliation, damage dealt back when hit, Consuming Rage's Hit Dice, Spirit Shield with Vengeful
 * Ancestors, Banshee's Wail's full regain and the Wild Surge table. Renders nothing for other features.
 */
export function BarbarianControls({ ctx, feature }: { ctx: SheetContext; feature: Feature }) {
  const { ch, t, save, report } = ctx;
  const raging = isRaging(ch);

  /** Lines for a roll with its save or attack and the extra effects. */
  const rollLines = (name: string, r: BarbarianRoll): string[] => {
    const lines: string[] = [];
    const res = /\d*d\d+/.test(r.dice) ? roll(r.dice) : undefined;
    const total = res?.total ?? Number(r.dice);
    const rolls = res ? res.terms.flatMap((x) => x.rolls).join(', ') : r.dice;
    if (r.kind === 'temp') lines.push(t('barbarian.auraTemp', { name, total }));
    else if (r.kind === 'penalty') lines.push(t('barbarian.auraPenalty', { name, total, dice: r.dice, rolls }));
    else lines.push(t('barbarian.auraDamage', { name, total, type: r.type, dice: r.dice, rolls }));
    if (r.attack !== undefined) lines.push(t('barbarian.spellAttack', { bonus: r.attack }));
    if (r.dc && r.save) lines.push(t('barbarian.saveLine', { ability: t(`abilities.${r.save}`), dc: r.dc, half: r.half ? t('barbarian.halfOnSave') : '' }));
    for (const k of r.more ?? []) lines.push(t(`barbarian.more.${k}` as TKey));
    return lines;
  };

  // The Rage while it is on: its choices, and extending it each turn.
  const rage = rageEffect(ch);
  if (/^rage$/i.test(feature.name)) {
    const unlimited = rageUnlimited(ch, feature);
    const mine = rage?.id === `feature:${feature.id}` ? rage : undefined;
    if (!mine) return unlimited ? <T kind="muted">{t('barbarian.unlimited')}</T> : null;
    const choices = rageChoices(ch);
    return (
      <View style={{ gap: Space.xs }}>
        {unlimited ? <T kind="muted">{t('barbarian.unlimited')}</T> : null}
        {rageNeedsExtending(ch) ? (
          <Row style={{ justifyContent: 'space-between' }}>
            <T kind="muted" style={{ flex: 1 }}>{t('barbarian.extendHint')}</T>
            <Button kind="secondary" label={t('barbarian.extend')} onPress={() => report([t('barbarian.extended', { name: feature.name })])} style={small} />
          </Row>
        ) : null}
        {choices.length ? <T kind="label">{t('barbarian.thisRage')}</T> : null}
        {choices.map(({ group, options }) => {
          const picked = rageOption(mine, group);
          return (
            <Row key={group} style={{ flexWrap: 'wrap' }}>
              <T kind="muted">{t(`barbarian.group.${group}`)}</T>
              {options.map((o) => (
                <Chip
                  key={o}
                  label={t(`barbarian.option.${o as 'bear'}`)}
                  selected={picked === o}
                  onPress={() => {
                    const next = picked === o ? undefined : o;
                    save(setRageOption(ch, group, next));
                    report([next ? t('barbarian.picked', { group: t(`barbarian.group.${group}`), option: t(`barbarian.option.${next as 'bear'}`) }) : t('barbarian.cleared', { group: t(`barbarian.group.${group}`) })]);
                  }}
                />
              ))}
            </Row>
          );
        })}
      </View>
    );
  }

  // Relentless Rage: the CON save at 0 Hit Points, DC 10 and +5 each use until a rest.
  if (feature.name === 'Relentless Rage') {
    const dc = relentlessRageDc(ch);
    const ready = canRelentlessRage(ch);
    const go = () => {
      let total = 0;
      const lines = rollTest(t, t('barbarian.relentlessSave'), savingThrow(ch, 'con'), (_n, sum) => {
        total = sum;
      });
      const r = applyRelentlessRage(ch, total);
      save(r.character);
      const down = r.character.effects?.some(isRageEffect) ? 'barbarian.relentlessDownStays' : 'barbarian.relentlessDown';
      report([...lines, r.success ? t('barbarian.relentlessUp', { name: feature.name, hp: r.hp }) : t(down, { name: feature.name, dc: r.dc })]);
    };
    return (
      <View style={{ gap: Space.xs }}>
        <T kind="muted">{t('barbarian.relentlessDc', { dc })}</T>
        {ready ? null : <T kind="muted">{t('barbarian.relentlessWhen')}</T>}
        <Row style={{ justifyContent: 'flex-end' }}>
          <Button label={t('barbarian.relentlessRoll', { dc })} disabled={!ready} onPress={go} />
        </Row>
      </View>
    );
  }

  // Fanatical Focus: once per Rage, reroll a failed save (+ the Rage Damage bonus in 2024).
  if (feature.name === 'Fanatical Focus') {
    const bonus = fanaticalFocusBonus(ch);
    const ready = fanaticalFocusReady(ch);
    return (
      <View style={{ gap: Space.xs }}>
        <T kind="muted">{!raging ? t('barbarian.focusNeedsRage') : ready ? t('barbarian.focusBonus', { bonus }) : t('barbarian.focusUsed')}</T>
        <Row style={{ flexWrap: 'wrap', justifyContent: 'flex-end' }}>
          {ABILITIES.map((a) => (
            <Button
              key={a}
              kind="secondary"
              label={t(`abilities.${a}`)}
              disabled={!ready}
              style={small}
              onPress={() => {
                const test = savingThrow(ch, a);
                const lines = rollTest(t, t('barbarian.focusRoll'), { ...test, modifier: test.modifier + bonus }, () => undefined);
                save(markFanaticalFocus(ch));
                report(lines);
              }}
            />
          ))}
        </Row>
      </View>
    );
  }

  // Storm Aura: the aura's roll with its numbers.
  if (feature.name === 'Storm Aura') {
    const r = stormAuraRoll(ch);
    return (
      <Row style={{ justifyContent: 'flex-end' }}>
        {r ? null : <T kind="muted" style={{ flex: 1 }}>{t('barbarian.auraPick')}</T>}
        <Button kind="secondary" label={t('barbarian.auraRoll', { dice: r?.dice ?? '—' })} disabled={!r} onPress={() => r && report(rollLines(feature.name, r))} />
      </Row>
    );
  }

  // Raging Elements (Path of the Elements): one button per element, Elemental Overload included.
  if (feature.name === 'Raging Elements') {
    const kinds: ElementKind[] = ['icefury', 'lavaBurst', 'lightningBolt'];
    return (
      <Row style={{ flexWrap: 'wrap', justifyContent: 'flex-end' }}>
        {kinds.map((k) => {
          const r = ragingElementsRoll(ch, k);
          return <Button key={k} kind="secondary" style={small} label={`${t(`barbarian.element.${k}`)} ${r.dice}`} onPress={() => report(rollLines(t(`barbarian.element.${k}`), r))} />;
        })}
      </Row>
    );
  }

  // Retaliation: a melee attack with the Reaction, rolled from the best melee row.
  if (feature.name === 'Retaliation') {
    const row = retaliationRow(ch);
    const go = () => {
      if (!row) return report([t('barbarian.retaliateNone')]);
      const test = attackTest(ch, row);
      const lines = test ? rollTest(t, t('barbarian.retaliateHit'), test, () => undefined) : [];
      const d = rollAttackDamage(row);
      if (d) lines.push(t('barbarian.retaliateDamage', { name: row.name, total: d.total, type: d.type, expression: d.expression }));
      report(lines);
    };
    return (
      <Row style={{ justifyContent: 'flex-end' }}>
        <Button kind="secondary" label={row ? t('barbarian.retaliate', { name: row.name }) : t('barbarian.retaliateNone')} disabled={!row} onPress={go} />
      </Row>
    );
  }

  // Damage back to an attacker (Unlight's Radiant Rage, Spiked Retribution).
  if (feature.name === 'Radiant Rage' || feature.name === 'Spiked Retribution') {
    const back = retaliationDamage(ch, feature);
    if (!back && !/Rage Damage bonus|3 Piercing/.test(feature.description ?? '')) return null;
    return (
      <Row style={{ justifyContent: 'flex-end' }}>
        {back ? null : <T kind="muted" style={{ flex: 1 }}>{t('barbarian.needsRage')}</T>}
        <Button
          kind="secondary"
          label={t('barbarian.hitBack', { amount: back?.amount ?? 0, type: back?.type ?? '' })}
          disabled={!back}
          onPress={() => back && report([t('barbarian.hitBackDone', { name: feature.name, amount: back.amount, type: back.type })])}
        />
      </Row>
    );
  }

  // Consuming Rage: Hit Dice spent as Radiant damage, up to the Rage Damage bonus.
  if (feature.name === 'Consuming Rage') {
    const count = rageDamageBonus(barbarianLevel(ch) || ch.level);
    const go = () => {
      const r = consumingRage(ch);
      if (!r) return report([t('barbarian.noHitDice')]);
      save(r.character);
      report([t('barbarian.consumed', { name: feature.name, count: r.rolls.length, total: r.total, rolls: r.rolls.join(', ') })]);
    };
    return (
      <Row style={{ justifyContent: 'flex-end' }}>
        {raging ? null : <T kind="muted" style={{ flex: 1 }}>{t('barbarian.needsRage')}</T>}
        <Button kind="secondary" label={t('barbarian.consume', { count })} disabled={!raging} onPress={go} />
      </Row>
    );
  }

  // Vengeful Ancestors: Spirit Shield's roll, dealt back as Force damage.
  if (feature.name === 'Vengeful Ancestors') {
    const shield = ch.features.find((f) => f.name === 'Spirit Shield' && f.roll);
    if (!shield?.roll) return null;
    const dice = featureRollExpression(ch, shield.roll);
    return (
      <Row style={{ justifyContent: 'flex-end' }}>
        <Button kind="secondary" label={t('barbarian.shield', { dice })} disabled={!raging} onPress={() => report([t('barbarian.shielded', { name: feature.name, total: roll(dice).total })])} />
      </Row>
    );
  }

  // Banshee's Wail: a Rage use brings every use back.
  if (regainsAllWithRage(feature)) {
    return (
      <Row style={{ justifyContent: 'flex-end' }}>
        <Button
          kind="secondary"
          label={t('barbarian.regainAll')}
          disabled={!feature.uses?.used}
          onPress={() => {
            const next = regainAllWithRage(ch, feature.id);
            if (!next) return report([t('featureUse.noneLeft', { name: 'Rage' })]);
            save(next);
            report([t('barbarian.regainedAll', { name: feature.name })]);
          }}
        />
      </Row>
    );
  }

  // Wild Surge: roll on the table (twice with Controlled Surge).
  if (isWildSurge(feature)) {
    const surge = () => {
      const rolls = Array.from({ length: wildSurgeRolls(ch) }, () => rollDie(8));
      const lines = rolls.map((n) => t('barbarian.surge', { roll: n, text: wildSurgeLine(feature, n) ?? '' }));
      report(rolls.length > 1 ? [...lines, t('barbarian.surgePick')] : lines);
    };
    return (
      <Row style={{ justifyContent: 'flex-end' }}>
        <Button kind="secondary" label={t('barbarian.surgeRoll')} onPress={surge} />
      </Row>
    );
  }
  return null;
}
