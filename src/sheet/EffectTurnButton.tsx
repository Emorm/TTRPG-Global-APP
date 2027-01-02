/** Start-of-turn Temporary HP from an active effect (Heroism): one tap gives them again. */
import { setTempHp, type ActiveEffect } from '@/rules';
import { Button } from '@/ui/kit';
import type { SheetContext } from './context';

export function EffectTurnButton({ ctx, effect }: { ctx: SheetContext; effect: ActiveEffect }) {
  const n = effect.turnTempHp;
  if (!n) return null;
  const { ch, t } = ctx;
  return (
    <Button
      kind="secondary"
      label={t('effects.turnTemp', { n })}
      accessibilityLabel={t('effects.turnTempNamed', { n, name: effect.name })}
      onPress={() => {
        const res = setTempHp(ch, n);
        ctx.save(res.character);
        ctx.report([t(res.character.hp.temp > ch.hp.temp ? 'effects.turnTempGot' : 'effects.turnTempKept', { n: res.character.hp.temp, name: effect.name })]);
      }}
    />
  );
}
