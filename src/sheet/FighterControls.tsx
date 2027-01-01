import { gainHeroicInspiration, givesHeroicInspiration, triggeredBy, type Character, type Feature } from '@/rules';
import { Button, Row, T } from '@/ui/kit';
import { Space } from '@/ui/theme';

import type { SheetContext } from './context';

/**
 * Lines naming the features a use sets off ("Also: Tactical Shift" on Second Wind, "Arcane Charge"
 * on Action Surge), for the report after a feature is used.
 */
export function triggeredLines(ch: Character, feature: Feature, t: SheetContext['t']): string[] {
  const also = triggeredBy(ch, feature);
  return also.length ? [t('fighter.alsoTriggers', { names: also.map((x) => x.name).join(', ') })] : [];
}

/**
 * Fighter buttons a plain Use can't do: Heroic Warrior (Champion 10) takes Heroic Inspiration at the
 * start of your turn when you lack it. Renders nothing for other features.
 */
export function FighterControls({ ctx, feature }: { ctx: SheetContext; feature: Feature }) {
  const { ch, t, save, report } = ctx;
  if (!givesHeroicInspiration(feature)) return null;
  return (
    <Row style={{ justifyContent: 'flex-end' }}>
      {ch.heroicInspiration ? <T kind="muted">{t('fighter.haveInspiration')}</T> : null}
      <Button
        kind="secondary"
        label={t('fighter.gainInspiration')}
        disabled={ch.heroicInspiration}
        onPress={() => {
          save(gainHeroicInspiration(ch));
          report([t('fighter.gainedInspiration', { name: feature.name })]);
        }}
        style={{ minHeight: 36, paddingHorizontal: Space.sm }}
      />
    </Row>
  );
}
