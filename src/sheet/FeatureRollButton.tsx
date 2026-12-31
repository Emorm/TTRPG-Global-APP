import { featureCost, featureRollExpression, heal, roll, setTempHp, spendFeature, usesLeft, type Feature } from '@/rules';
import { confirmThen } from '@/ui/alert';
import { Button } from '@/ui/kit';
import { Space } from '@/ui/theme';

import type { SheetContext } from './context';

/**
 * Roll a feature's dice (Sneak Attack, Second Wind, Healing Hands). Healing and Temporary Hit Points
 * are applied to you, and a feature with uses spends one. Renders nothing for features without dice.
 */
export function FeatureRollButton({ ctx, feature }: { ctx: SheetContext; feature: Feature }) {
  const { ch, t, report, apply, rules, save } = ctx;
  if (!feature.roll) return null;
  const r = feature.roll;
  const expr = featureRollExpression(ch, r);
  const alsoExpr = r.also ? featureRollExpression(ch, r.also) : undefined;
  // What a roll spends: another feature's uses (Land's Aid → Wild Shape) or one of its own.
  const cost = featureCost(ch, feature);
  const payer = cost?.owner ?? (feature.uses ? feature : undefined);
  const amount = cost?.amount ?? 1;
  const spends = !!payer;
  const left = payer ? usesLeft(payer) : 0;
  const noUses = spends && left < amount;
  const doRoll = () => {
    let result;
    try {
      result = roll(expr);
    } catch {
      return report([t('features.rollBad', { dice: expr })]);
    }
    const dice = result.terms.filter((x) => x.term.kind === 'dice').flatMap((x) => x.rolls).join(', ');
    const lines = [t(`features.rolled.${r.kind}`, { name: feature.name, total: result.total, label: r.label ?? '' }).trim(), `${expr} · ${dice}`];
    const spent = spends ? (spendFeature(ch, feature) ?? ch) : ch;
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
      if (spends) save(spent);
      return report(lines);
    }
    if (r.kind === 'heal') return apply(heal(spent, result.total, rules), lines);
    if (r.kind === 'temp') return apply(setTempHp(spent, result.total), lines);
    // Damage and other rolls still pay their cost (Land's Aid spends a Wild Shape use).
    if (spends) save(spent);
    report(lines);
  };
  // Spending a use asks first, so a stray tap while scrolling costs nothing.
  const onPress = () =>
    spends
      ? confirmThen(
          t('turn.useTitle'),
          cost ? t('featureUse.spendsOther', { amount, name: payer!.name, left: left - amount }) : t('turn.useAsk', { name: feature.name, left: left - 1 }),
          t('turn.use'),
          t('common.cancel'),
          doRoll,
          false,
        )
      : doRoll();
  return (
    <Button
      kind="secondary"
      label={`🎲 ${expr}${alsoExpr ? ` + ${alsoExpr}` : ''}`}
      accessibilityLabel={t('features.rollAria', { name: feature.name, dice: expr })}
      disabled={noUses}
      onPress={onPress}
      style={{ minHeight: 36, paddingHorizontal: Space.sm }}
    />
  );
}
