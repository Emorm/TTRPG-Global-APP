import { endEffect, featureEffect, isActive, setFeatureUsed, startEffect, type Feature } from '@/rules';
import { Button, Row, T } from '@/ui/kit';
import { Space, useColors } from '@/ui/theme';

import type { SheetContext } from './context';

/**
 * Turn on or end a feature's effect (Rage, Bladesong, Pact of the Blade). Turning it on spends a use
 * when the feature has uses. Renders nothing for features without an effect.
 */
export function EffectToggle({ ctx, feature, compact }: { ctx: SheetContext; feature: Feature; compact?: boolean }) {
  const { ch, t, save } = ctx;
  const c = useColors();
  const effect = featureEffect(ch, feature);
  if (!effect) return null;
  const uses = feature.uses;
  const on = isActive(ch, effect.id);
  const noUses = !!uses && uses.used >= uses.max;
  const toggle = () => {
    if (on) return save(endEffect(ch, effect.id));
    const spent = uses ? setFeatureUsed(ch, feature.id, uses.used + 1) : ch;
    save(startEffect(spent, effect));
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
