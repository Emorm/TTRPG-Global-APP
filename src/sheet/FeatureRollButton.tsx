import { featureCost, featureEffect, featureRollExpression, halfHpCap, healDiceMaxed, heal, lockUses, refillOnUse, restLock, roll, rollMaxed, setTempHp, spendFeature, usesLeft, type Feature } from '@/rules';
import { confirmThen } from '@/ui/alert';
import { Button } from '@/ui/kit';
import { Space } from '@/ui/theme';

import type { SheetContext } from './context';
import { triggeredLines } from './FighterControls';

/**
 * Roll a feature's dice (Sneak Attack, Second Wind, Healing Hands). Healing and Temporary Hit Points
 * are applied to you, and a feature with uses spends one. Renders nothing for features without dice.
 */
export function FeatureRollButton({ ctx, feature }: { ctx: SheetContext; feature: Feature }) {
  const { ch, t, report, apply, rules, save } = ctx;
  // No dice: an effect offered on a hit (Stunning Strike), not a roll.
  if (!feature.roll?.dice) return null;
  const r = feature.roll;
  const expr = featureRollExpression(ch, r);
  const alsoExpr = r.also ? featureRollExpression(ch, r.also) : undefined;
  // What a roll spends: another feature's uses (Land's Aid → Wild Shape) or one of its own.
  // An optional cost (Deflect Attacks' redirect, Patient Defense) is paid with the Use button, not the roll.
  const anyCost = featureCost(ch, feature);
  // Greater Divine Intervention: the roll is the Long Rests Divine Intervention stays locked (the Wish cast paid the use).
  const lock = restLock(ch, feature);
  // A feature whose effect switch pays its cost (Symbiotic Entity, Starry Form) rolls for free while it lasts.
  const cost = anyCost?.optional || lock || featureEffect(ch, feature) ? undefined : anyCost;
  // A feature whose use is spent by switching its effect on (Holy Nimbus) rolls for free while it lasts.
  const payer = cost?.owner ?? (feature.uses && !featureEffect(ch, feature) ? feature : undefined);
  const amount = cost?.amount ?? 1;
  const spends = !!payer;
  const left = payer ? usesLeft(payer) : 0;
  // A feature with its own uses and a cost needs both (Hand of Ultimate Mercy).
  const noUses = spends && (left < amount || (!!cost && !!feature.uses && usesLeft(feature) < 1));
  // Supreme Healing: a Channel Divinity heal uses the highest number on each die.
  const maxed = r.kind === 'heal' && /d/.test(expr) && healDiceMaxed(ch, feature);
  const doRoll = (forOther = false, asDamage = false) => {
    let result;
    try {
      result = maxed && !asDamage ? rollMaxed(expr) : roll(expr);
    } catch {
      return report([t('features.rollBad', { dice: expr })]);
    }
    const dice = result.terms.filter((x) => x.term.kind === 'dice').flatMap((x) => x.rolls).join(', ');
    const kind = asDamage ? 'damage' : r.kind;
    const lines = [t(`features.rolled.${kind}`, { name: feature.name, total: result.total, label: (asDamage ? r.orDamage : r.label) ?? '' }).trim(), `${expr} · ${dice}`];
    if (maxed && !asDamage) lines.push(t('features.healMaxed'));
    // Second Wind names what it sets off (Tactical Shift, Rallying Cry).
    lines.push(...triggeredLines(ch, feature, t));
    // Uncanny Metabolism also gives all Focus Points back.
    const spent = refillOnUse(spends ? (spendFeature(ch, feature) ?? ch) : ch, feature);
    if (lock) {
      save(lockUses(ch, lock.owner.id, result.total));
      return report([...lines, t('features.restLocked', { name: lock.owner.name, count: result.total })]);
    }
    if (asDamage) {
      if (spends) save(spent);
      return report(lines);
    }
    // Two rolls with one use (Land's Aid): both are shown; the second goes to whoever you choose.
    if (r.also && alsoExpr) {
      let second;
      try {
        second = roll(alsoExpr);
      } catch {
        return report([t('features.rollBad', { dice: alsoExpr })]);
      }
      const dice2 = second.terms.filter((x) => x.term.kind === 'dice').flatMap((x) => x.rolls).join(', ');
      lines.push(t('features.rolledAlso', { total: second.total, label: r.also.label ?? '' }).trim(), `${alsoExpr} · ${dice2}`);
      // Healing or Temporary Hit Points for you, damage to others (Blazing Endurance, Fungal Infestation): the first is applied.
      if (r.kind === 'temp' && !forOther) return apply(setTempHp(spent, result.total), lines);
      if (r.kind === 'heal' && !forOther) return apply(heal(spent, result.total, rules), lines);
      if (spends) save(spent);
      return report(lines);
    }
    // Preserve Life: no creature goes above half its Hit Point maximum; the pool is shared out.
    const cap = r.kind === 'heal' ? halfHpCap(ch, feature, result.total) : undefined;
    if ((r.kind === 'heal' || r.kind === 'temp') && forOther) {
      if (spends) save(spent);
      return report([...lines, t(r.kind === 'temp' ? 'features.tempOther' : 'features.healOther'), ...(cap !== undefined ? [t('features.halfCapOther')] : [])]);
    }
    if (cap !== undefined) return apply(heal(spent, cap, rules), [t('features.rolled.other', { name: feature.name, total: result.total }), ...lines.slice(1), t('features.halfCap', { amount: cap, rest: result.total - cap })]);
    if (r.kind === 'heal') return apply(heal(spent, result.total, rules), lines);
    if (r.kind === 'temp') return apply(setTempHp(spent, result.total), lines);
    // Damage and other rolls still pay their cost (Land's Aid spends a Wild Shape use).
    if (spends) save(spent);
    report(lines);
  };
  // Spending a use asks first, so a stray tap while scrolling costs nothing.
  const onPress = (forOther = false, asDamage = false) =>
    spends
      ? confirmThen(
          t('turn.useTitle'),
          cost ? t('featureUse.spendsOther', { amount, name: payer!.name, left: left - amount }) : t('turn.useAsk', { name: feature.name, left: left - 1 }),
          t('turn.use'),
          t('common.cancel'),
          () => doRoll(forOther, asDamage),
          false,
        )
      : doRoll(forOther, asDamage);
  const forSomeone = r.touch && (r.kind === 'heal' || r.kind === 'temp');
  // A heal that can hurt instead (Divine Spark): a damage button too.
  const damageButton = r.orDamage ? (
    <Button
      kind="secondary"
      label={`🎲 ${expr} · ${t('features.damageButton')}`}
      accessibilityLabel={t('features.rollAria', { name: feature.name, dice: expr })}
      disabled={noUses}
      onPress={() => onPress(false, true)}
      style={{ minHeight: 36, paddingHorizontal: Space.sm }}
    />
  ) : null;
  const button = (
    <Button
      kind="secondary"
      label={`🎲 ${maxed ? t('features.maxed', { dice: expr }) : expr}${alsoExpr ? ` + ${alsoExpr}` : ''}${forSomeone ? ` · ${t('features.healMe')}` : ''}`}
      accessibilityLabel={t('features.rollAria', { name: feature.name, dice: expr })}
      disabled={noUses}
      onPress={() => onPress()}
      style={{ minHeight: 36, paddingHorizontal: Space.sm }}
    />
  );
  if (!forSomeone)
    return damageButton ? (
      <>
        {button}
        {damageButton}
      </>
    ) : (
      button
    );
  // Healing by touch: yourself, or another creature (the result is only shown).
  return (
    <>
      {button}
      <Button
        kind="secondary"
        label={`🎲 ${expr} · ${t('features.healOtherButton')}`}
        accessibilityLabel={t('features.rollAria', { name: feature.name, dice: expr })}
        disabled={noUses}
        onPress={() => onPress(true)}
        style={{ minHeight: 36, paddingHorizontal: Space.sm }}
      />
      {damageButton}
    </>
  );
}
