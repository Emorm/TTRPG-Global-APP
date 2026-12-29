import { featureRollExpression, heal, roll, setFeatureUsed, setTempHp, type Feature } from '@/rules';
import { confirmThen } from '@/ui/alert';
import { Button } from '@/ui/kit';
import { Space } from '@/ui/theme';

import type { SheetContext } from './context';

/**
 * Roll a feature's dice (Sneak Attack, Second Wind, Healing Hands). Healing and Temporary Hit Points
 * are applied to you, and a feature with uses spends one. Renders nothing for features without dice.
 */
export function FeatureRollButton({ ctx, feature }: { ctx: SheetContext; feature: Feature }) {
  const { ch, t, report, apply, rules } = ctx;
  if (!feature.roll) return null;
  const r = feature.roll;
  const expr = featureRollExpression(ch, r);
  const uses = feature.uses;
  const spends = !!uses;
  const noUses = spends && uses!.used >= uses!.max;
  const doRoll = () => {
    let result;
    try {
      result = roll(expr);
    } catch {
      return report([t('features.rollBad', { dice: expr })]);
    }
    const dice = result.terms.filter((x) => x.term.kind === 'dice').flatMap((x) => x.rolls).join(', ');
    const lines = [t(`features.rolled.${r.kind}`, { name: feature.name, total: result.total, label: r.label ?? '' }).trim(), `${expr} · ${dice}`];
    const spent = spends ? setFeatureUsed(ch, feature.id, uses!.used + 1) : ch;
    if (r.kind === 'heal') return apply(heal(spent, result.total, rules), lines);
    if (r.kind === 'temp') return apply(setTempHp(spent, result.total), lines);
    report(lines);
  };
  // Spending a use asks first, so a stray tap while scrolling costs nothing.
  const onPress = () =>
    spends ? confirmThen(t('turn.useTitle'), t('turn.useAsk', { name: feature.name, left: uses!.max - uses!.used - 1 }), t('turn.use'), t('common.cancel'), doRoll, false) : doRoll();
  return (
    <Button
      kind="secondary"
      label={`🎲 ${expr}`}
      accessibilityLabel={t('features.rollAria', { name: feature.name, dice: expr })}
      disabled={noUses}
      onPress={onPress}
      style={{ minHeight: 36, paddingHorizontal: Space.sm }}
    />
  );
}
