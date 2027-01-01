import { useLibrary } from '@/builder/useLibrary';
import { effectKey, endEffect, featureCost, featureEffect, isActive, setFeatureUsed, spendFeature, startEffect, usesLeft, type Feature } from '@/rules';
import { rageBlocked, rageUnlimited } from '@/rules/barbarian';
import { bladesongBlocked } from '@/rules/wizardSchools';
import { confirmThen } from '@/ui/alert';
import { Button, Row, T } from '@/ui/kit';
import { Space, useColors } from '@/ui/theme';

import type { SheetContext } from './context';
import { GorgingControl } from './GorgingControl';

/**
 * Turn on or end a feature's effect (Rage, Bladesong, Pact of the Blade). Turning it on spends a use
 * when the feature has uses. Renders nothing for features without an effect.
 */
export function EffectToggle({ ctx, feature, compact }: { ctx: SheetContext; feature: Feature; compact?: boolean }) {
  const { ch, t, save, report } = ctx;
  const c = useColors();
  const lib = useLibrary();
  const effect = featureEffect(ch, feature);
  if (!effect) return null;
  // Naga Gorging has stages, not on/off.
  if (effectKey(feature.name) === 'gorging') return compact ? null : <GorgingControl ctx={ctx} feature={feature} />;
  // 2014 Rage at level 20 is unlimited: no use to spend.
  const uses = rageUnlimited(ch, feature) ? undefined : feature.uses;
  const on = isActive(ch, effect.id);
  // A feature that spends another's points to switch on (Superior Defense: 3 Focus Points).
  const cost = uses ? undefined : featureCost(ch, feature);
  const paid = cost && !cost.optional ? cost : undefined;
  const noUses = (!!uses && uses.used >= uses.max) || (!!paid && usesLeft(paid.owner) < paid.amount);
  // Ending an effect, or starting one that spends a use, asks first (a stray tap while scrolling costs nothing).
  const toggle = () => {
    if (on) return confirmThen(t('effects.endTitle'), t('effects.endAsk', { name: feature.name }), t('effects.end'), t('common.cancel'), () => save(endEffect(ch, effect.id)), false);
    if (bladesongBlocked(ch, lib, feature.name)) return report([t('effects.noArmor', { name: feature.name })]);
    if (rageBlocked(ch, feature)) return report([t('barbarian.heavyArmor', { name: feature.name })]);
    const start = () => save(startEffect(uses ? setFeatureUsed(ch, feature.id, uses.used + 1) : ch, effect));
    if (uses) return confirmThen(t('turn.useTitle'), t('turn.useAsk', { name: feature.name, left: uses.max - uses.used - 1 }), t('effects.turnOn'), t('common.cancel'), start, false);
    if (paid) {
      const startPaid = () => {
        const spent = spendFeature(ch, feature);
        if (spent) save(startEffect(spent, effect));
      };
      return confirmThen(t('turn.useTitle'), t('featureUse.spendsOther', { amount: paid.amount, name: paid.owner.name, left: usesLeft(paid.owner) - paid.amount }), t('effects.turnOn'), t('common.cancel'), startPaid, false);
    }
    start();
  };
  const button = (
    <Button
      kind={on ? 'secondary' : 'primary'}
      label={on ? t('effects.end') : t('effects.turnOn')}
      accessibilityLabel={`${on ? t('effects.end') : t('effects.turnOn')}: ${feature.name}`}
      disabled={!on && noUses}
      onPress={toggle}
      style={compact ? { minHeight: 36, paddingHorizontal: Space.sm } : undefined}
    />
  );
  if (compact) return button;
  return (
    <Row style={{ justifyContent: 'space-between', paddingHorizontal: Space.xs }}>
      <T kind="muted" style={on ? { color: c.success, fontWeight: '700' } : undefined}>
        {on ? t('effects.isOn') : noUses ? t('effects.noUses') : t('effects.isOff')}
      </T>
      {button}
    </Row>
  );
}
