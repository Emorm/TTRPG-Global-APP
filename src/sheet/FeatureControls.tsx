import { useState } from 'react';
import { View } from 'react-native';

import { applyRefill, isFontOfInspiration, castOptions, featureRollExpression, perSlotLevel, regainOwner, regainWithFeature, roll, costAmount, costMax, CURE_COST, cureWithLayOnHands, featureCost, featureEffect, featureSaveDc, flurryStrikes, initiativeRefill, initiativeRefillRule, layOnHandsCures, restoreWithSlot, isPactRite, restoreOptions, restoresWithPactSlot, refillOnUse, isDruidConversion, slotCost, poolPerUse, poolTempPerDie, slotRestoreLevel, type LayOnHandsCure, spendSlotFor, gorgingFeatureProblem, heal, rollPoolDice, setFeatureUsed, showsAsPool, spendFeature, spendFeatureWithSlot, spendPool, usesLeft, type Feature, sorcererOwnsUse, speciesOwnsUse } from '@/rules';
import { confirmThen } from '@/ui/alert';
import { Button, Row, Stepper, T } from '@/ui/kit';
import { Space } from '@/ui/theme';

import type { SheetContext } from './context';
import { DivineControls } from './DivineControls';
import { DruidControls } from './DruidControls';
import { WarlockControls } from './WarlockControls';
import { FighterControls, triggeredLines } from './FighterControls';
import { RangerControls } from './RangerControls';
import { BarbarianControls } from './BarbarianControls';
import { RogueControls } from './RogueControls';
import { SorcererControls } from './SorcererControls';
import { SpeciesControls } from './SpeciesControls';
import { FeatControls } from './FeatControls';
import { BardControls, bardOwnsUse } from './BardControls';
import { ClassLineControls } from './ClassLineControls';
import { MartialControls } from './MartialControls';
import { EffectToggle } from './EffectToggle';
import { FeatureRollButton } from './FeatureRollButton';
import { isPactOfTheBlade, PactWeaponControl } from './PactWeapon';

/**
 * Everything you can do with a feature, like a spell's Cast button: what it spends and what is left,
 * a Use button, its dice, its effect switch, and for pools (Lay on Hands) spending a chosen number
 * of points, or healing yourself with them. The Features tab and "My turn at a glance" both show it.
 */
export function FeatureControls({ ctx, feature, pips = false }: { ctx: SheetContext; feature: Feature; pips?: boolean }) {
  const { ch, t, save, report, apply, rules } = ctx;
  const [amount, setAmount] = useState(1);
  const uses = feature.uses;
  const cost = featureCost(ch, feature);
  const pool = showsAsPool(feature);
  const left = usesLeft(feature);
  const costLeft = cost ? usesLeft(cost.owner) : 0;

  // A feature that spends another's uses, or its own one at a time, without dice: a plain Use button.
  // Not when the cost pays for a spell cast from the Spells tab (Shadow Arts: Darkness for 1 Focus Point).
  // Nor when it pays to switch an effect on (Superior Defense): the effect switch spends it.
  const paysForSpell = !uses && (ch.spells.some((s) => s.cast?.featureId === feature.id) || (!!cost && !cost.optional && !!featureEffect(ch, feature)));
  // A feature with its own uses and an effect (Holy Nimbus, Rage): the effect switch spends the use.
  const effectSpends = !!uses && !cost && !!featureEffect(ch, feature);
  // Wild Resurgence and Nature Magician trade uses and slots with buttons of their own (DruidControls).
  // Persistent Rage's use is spent by its Initiative button (all Rage uses back).
  const plainUse = !feature.roll && !pool && !paysForSpell && !effectSpends && !isDruidConversion(feature) && !isPactRite(feature) && !initiativeRefillRule(feature)?.once && !bardOwnsUse(feature) && !sorcererOwnsUse(feature) && !speciesOwnsUse(ch, feature) && (cost || (uses && !pips));
  // Naga features that need a bigger Gorging stage (Swallow only while Huge).
  const tooSmall = gorgingFeatureProblem(ch, feature);
  // "Spend 1 to 5 Sorcery Points": the player picks how many.
  const [pick, setPick] = useState(cost?.amount ?? 1);
  const pay = cost ? costAmount(cost, pick) : 1;
  const use = () => {
    const what = cost ? t('featureUse.spendsOther', { amount: pay, name: cost.owner.name, left: costLeft - pay }) : t('turn.useAsk', { name: feature.name, left: left - 1 });
    confirmThen(t('turn.useTitle'), what, t('turn.use'), t('common.cancel'), () => {
      const paid = spendFeature(ch, feature, pay);
      if (!paid) return report([t('featureUse.noneLeft', { name: cost?.owner.name ?? feature.name })]);
      // Psionic Recovery gives a die back; Action Surge names what it sets off (Arcane Charge).
      const next = refillOnUse(paid, feature);
      save(next);
      report([cost ? t('featureUse.usedOther', { name: feature.name, owner: cost.owner.name, left: costLeft - pay }) : t('turn.used', { name: feature.name, left: left - 1 }), ...(strikes ? [t('features.flurryStrikes', { count: strikes })] : []), ...triggeredLines(ch, feature, t)]);
    }, false);
  };

  // Paid with a spell slot (Song of Defense: five times the slot level).
  // Paid with a slot on the attack row instead (2014 Divine Smite): no button of its own here.
  // Font of Inspiration's slot buys a Bardic Inspiration use back (BardControls), not a use of its own.
  const slotMin = cost || feature.roll?.onHit?.slot || isFontOfInspiration(feature) ? undefined : slotCost(feature);
  // The slot's level counts (Ascending Volley: one extra bolt per level): the player picks the level.
  const scaled = !!slotMin && perSlotLevel(feature);
  const slotLevels = slotMin ? castOptions(ch, slotMin).map((o) => o.level) : [];
  const [slotPick, setSlotPick] = useState(slotMin ?? 1);
  const slotWant = scaled ? Math.max(slotMin ?? 1, Math.min(slotPick, Math.max(slotMin ?? 1, ...slotLevels))) : slotMin;
  const useWithSlot = () => {
    const r = slotWant ? spendSlotFor(ch, slotWant) : undefined;
    if (!r) return report([t('featureUse.noSlot', { name: feature.name })]);
    const lines = [t('featureUse.usedSlotLevel', { name: feature.name, level: r.level })];
    // One roll per slot level (each extra bolt hits or misses on its own attack roll).
    if (scaled && feature.roll?.dice) {
      const expr = featureRollExpression(ch, feature.roll);
      try {
        const totals = Array.from({ length: r.level }, () => roll(expr).total);
        lines.push(t('featureUse.perSlotRolls', { count: r.level, dice: expr, rolls: totals.join(', ') }));
        // Healing per slot level (Combat Wild Shape: 1d8 for each level of the slot): you regain the total.
        if (feature.roll.kind === 'heal') return apply(heal(r.character, totals.reduce((a, b) => a + b, 0), rules), lines);
      } catch {
        lines.push(t('features.rollBad', { dice: expr }));
      }
    }
    save(r.character);
    report(lines);
  };

  // A use given back by spending another feature's use (Dispelling Recovery: a Channel Divinity use).
  const regainBy = regainOwner(ch, feature);
  const regain = () => {
    const next = regainWithFeature(ch, feature);
    if (!next || !regainBy) return report([t('featureUse.noneLeft', { name: regainBy?.name ?? feature.name })]);
    save(next);
    report([t('featureUse.regained', { name: feature.name, owner: regainBy.name, left: usesLeft(regainBy) - 1 })]);
  };

  // Patient Defense without Focus (a free Disengage), or Wild Companion paid with a spell slot.
  const useFree = () => report([t('featureUse.usedFree', { name: feature.name })]);
  const slotOk = !!cost?.orSlot && castOptions(ch, cost.orSlot).length > 0;
  const useSlot = () => {
    const next = spendFeatureWithSlot(ch, feature);
    if (!next) return report([t('featureUse.noSlot', { name: feature.name })]);
    save(next);
    report([t('featureUse.usedSlot', { name: feature.name })]);
  };

  // Capstones whose use comes back by expending a spell slot (Holy Nimbus: a level 5 slot).
  const restoreLevel = slotRestoreLevel(feature);
  const restoreOk = !!restoreLevel && !!uses && uses.used > 0 && restoreOptions(ch, feature).length > 0;
  const restore = () => {
    const r = restoreWithSlot(ch, feature);
    if (!r) return report([t('featureUse.noRestore', { name: feature.name, level: restoreLevel ?? 1 })]);
    save(r.character);
    report([t('featureUse.restored', { name: feature.name, level: r.level })]);
  };

  // Lay on Hands: 5 points end Poisoned (and Restoring Touch's conditions); on you it comes off the sheet.
  const cures = layOnHandsCures(ch, feature);
  const cureName = (x: LayOnHandsCure) => (x === 'disease' ? t('featureUse.disease') : t(`conditions.${x}.name`));
  const cure = (x: LayOnHandsCure) =>
    confirmThen(t('turn.useTitle'), t('featureUse.cureAsk', { cost: CURE_COST, name: feature.name, condition: cureName(x) }), t('turn.use'), t('common.cancel'), () => {
      const r = cureWithLayOnHands(ch, feature.id, x, true);
      if (!r) return report([t('featureUse.noneLeft', { name: feature.name })]);
      save(r.character);
      report([t(r.removed ? 'featureUse.curedSelf' : 'featureUse.cured', { name: feature.name, cost: CURE_COST, condition: cureName(x), left: left - CURE_COST })]);
    }, false);

  // Perfect Focus: after rolling Initiative at the table, top the Focus Points up (the header's roll does it by itself).
  const refill = initiativeRefill(ch, feature, true);
  const useRefill = () => {
    if (!refill) return;
    save(applyRefill(ch, refill));
    report([t('features.initiativeRefill', { name: feature.name, owner: refill.owner.name, from: refill.from, to: refill.to })]);
  };
  // Flurry of Blows: two Unarmed Strikes, three from Monk level 10.
  const strikes = flurryStrikes(ch, feature);

  // Balm of the Summer Court: at most half the Druid level of dice at once.
  const perUse = pool ? poolPerUse(ch, feature) : undefined;
  const most = Math.max(1, Math.min(left, perUse ?? left));
  const n = Math.max(1, Math.min(amount, most));
  const spend = (healSelf: boolean) => {
    const done = spendPool(ch, feature.id, n, healSelf);
    if (!done || done.spent === 0) return report([t(healSelf ? 'featureUse.fullHp' : 'featureUse.noneLeft', { name: feature.name })]);
    const line = t(healSelf ? 'featureUse.poolHealed' : 'featureUse.poolSpent', { name: feature.name, amount: done.spent, left: left - done.spent });
    if (healSelf) apply(heal(done.character, done.spent, rules), [line]);
    else {
      save(done.character);
      report([line]);
    }
  };

  // A dice pool (Healing Light): spend n dice and roll them, healing yourself or reporting the total.
  const rollDice = (healSelf: boolean) => {
    const r = rollPoolDice(ch, feature, n);
    if (!r) return report([t('featureUse.noneLeft', { name: feature.name })]);
    const line = t('featureUse.diceRolled', { name: feature.name, total: r.total, dice: `${r.expression} · ${r.dice.join(', ')}`, left: left - n });
    // Balm of the Summer Court: 1 Temporary Hit Point per die spent as well.
    const lines = poolTempPerDie(feature) ? [line, t('featureUse.tempPerDie', { count: n })] : [line];
    if (healSelf) apply(heal(r.character, r.total, rules), lines);
    else {
      save(r.character);
      report(lines);
    }
  };
  const dicePool = uses?.pool === 'dice' && !!feature.roll;
  // The save DC its text describes, worked out (Dragonhide Belt included).
  const dc = featureSaveDc(ch, feature);
  const dcHow = dc
    ? dc.parts
        .map((p) => (p.kind === 'base' ? '8' : p.kind === 'pb' ? `${t('sheet.proficiency')} ${p.value}` : p.kind === 'ability' ? `${t(`abilities.${p.ability!}`)} ${p.value}` : p.kind === 'spell' ? `${t('featureUse.saveDcSpell')} ${p.value}` : `${p.label} ${p.value}`))
        .join(' + ') + (dc.choice ? ` (${t('featureUse.saveDcChoice')})` : '')
    : '';

  return (
    <View style={{ gap: Space.xs }}>
      {dc ? <T kind="muted">{t('featureUse.saveDc', { dc: dc.dc, how: dcHow })}</T> : null}
      {isPactOfTheBlade(feature.name) ? <PactWeaponControl ctx={ctx} /> : null}
      {strikes ? <T kind="muted">{t('features.flurryStrikes', { count: strikes })}</T> : null}
      {cost ? <T kind="muted">{t('featureUse.costLine', { amount: cost.amount, name: cost.owner.name, left: costLeft, max: cost.owner.uses?.max ?? 0 })}</T> : null}
      {pool && uses ? (
        <View style={{ gap: Space.xs }}>
          <Stepper label={t('featureUse.poolLeft', { max: uses.max })} value={left} min={0} max={uses.max} onChange={(v) => save(setFeatureUsed(ch, feature.id, uses.max - v))} />
          {left > 0 ? (
            <>
              <Stepper label={t('featureUse.amount')} value={n} min={1} max={most} onChange={setAmount} />
              {dicePool ? (
                <Row>
                  {feature.roll!.kind === 'heal' ? <Button label={t('featureUse.rollHealSelf', { count: n })} onPress={() => rollDice(true)} /> : null}
                  <Button kind={feature.roll!.kind === 'heal' ? 'secondary' : 'primary'} label={t('featureUse.rollDice', { count: n })} onPress={() => rollDice(false)} />
                </Row>
              ) : (
                <Row>
                  {uses.pool === 'heal' ? <Button label={t('featureUse.healSelf', { amount: n })} onPress={() => spend(true)} /> : null}
                  <Button kind={uses.pool === 'heal' ? 'secondary' : 'primary'} label={t('featureUse.spend', { amount: n })} onPress={() => confirmThen(t('turn.useTitle'), t('featureUse.spendAsk', { amount: n, name: feature.name }), t('turn.use'), t('common.cancel'), () => spend(false), false)} />
                </Row>
              )}
              {uses.pool === 'heal' ? <T kind="muted">{t('featureUse.healHint')}</T> : null}
              {cures.length && left >= CURE_COST ? (
                <>
                  <T kind="muted">{t('featureUse.cureTitle', { cost: CURE_COST })}</T>
                  <Row style={{ flexWrap: 'wrap' }}>
                    {cures.map((x) => (
                      <Button key={x} kind="secondary" label={cureName(x)} onPress={() => cure(x)} style={{ minHeight: 36, paddingHorizontal: Space.sm }} />
                    ))}
                  </Row>
                </>
              ) : null}
            </>
          ) : null}
        </View>
      ) : null}
      {cost && cost.upTo !== undefined && costMax(cost) > cost.amount ? (
        <Stepper label={t('featureUse.amountOf', { name: cost.owner.name })} value={pay} min={cost.amount} max={costMax(cost)} onChange={setPick} />
      ) : null}
      {scaled && slotLevels.length > 0 ? (
        <Stepper label={t('featureUse.slotLevel')} value={slotWant ?? 1} min={slotMin ?? 1} max={Math.max(...slotLevels)} onChange={setSlotPick} />
      ) : null}
      <Row style={{ justifyContent: 'flex-end' }}>
        <EffectToggle ctx={ctx} feature={feature} />
        {/* Healing rolled per slot level (Combat Wild Shape) comes with the slot button only. */}
        {dicePool || (scaled && feature.roll?.kind === 'heal') || bardOwnsUse(feature) ? null : <FeatureRollButton ctx={ctx} feature={feature} />}
        {cost?.optional ? <Button kind="secondary" label={t('featureUse.useFree')} onPress={useFree} /> : null}
        {slotMin ? <Button label={t('featureUse.useSlotLevel', { level: slotWant ?? slotMin })} disabled={slotLevels.length === 0} onPress={useWithSlot} /> : null}
        {regainBy ? <Button kind="secondary" label={t('featureUse.regainWith', { name: regainBy.name })} disabled={!uses || uses.used === 0 || usesLeft(regainBy) < 1} onPress={regain} /> : null}
        {cost?.orSlot ? <Button kind="secondary" label={t('featureUse.useSlot')} disabled={!slotOk} onPress={useSlot} /> : null}
        {restoreLevel ? <Button kind="secondary" label={restoresWithPactSlot(feature) ? t('featureUse.restorePact') : t('featureUse.restoreSlot', { level: restoreLevel })} disabled={!restoreOk} onPress={restore} /> : null}
        {initiativeRefillRule(feature) ? (
          <Button kind="secondary" label={t('features.initiativeRefillButton')} disabled={!refill} onPress={useRefill} />
        ) : null}
        {plainUse ? <Button label={cost?.optional || cost?.orSlot ? t('featureUse.usePaid', { name: cost.owner.name }) : t('turn.use')} disabled={!!tooSmall || (cost ? costLeft < pay : left <= 0)} onPress={use} /> : null}
      </Row>
      <DivineControls ctx={ctx} feature={feature} />
      <DruidControls ctx={ctx} feature={feature} />
      <WarlockControls ctx={ctx} feature={feature} />
      <FighterControls ctx={ctx} feature={feature} />
      <RangerControls ctx={ctx} feature={feature} />
      <BarbarianControls ctx={ctx} feature={feature} />
      <RogueControls ctx={ctx} feature={feature} />
      <BardControls ctx={ctx} feature={feature} />
      <SorcererControls ctx={ctx} feature={feature} />
      <SpeciesControls ctx={ctx} feature={feature} />
      <FeatControls ctx={ctx} feature={feature} />
      <ClassLineControls ctx={ctx} feature={feature} />
      <MartialControls ctx={ctx} feature={feature} />
      {tooSmall ? <T style={{ fontWeight: '700' }}>{t(`gorging.needs.${tooSmall}`)}</T> : null}
      {feature.roll?.onHit ? <T kind="muted">{t('featureUse.onHitHint')}</T> : null}
    </View>
  );
}
