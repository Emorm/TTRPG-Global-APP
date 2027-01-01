import type { TKey } from '@/i18n';
import { abilityCheck, primalCompanion, rangerReport, skillCheck, type Feature } from '@/rules';
import { Button, Row } from '@/ui/kit';
import { Space } from '@/ui/theme';

import { rollTest, type SheetContext } from './context';

/**
 * Ranger buttons for features a plain Use can't do: reactions and options without uses (Shadowy Dodge,
 * Reflexive Hunter, Giant Killer, Evasion…) tell their rule with your numbers; Vanish rolls Stealth and
 * Relentless Slayer a Wisdom check; Beast Master's Command gives your Primal Companion's Strike.
 * Renders nothing for other features.
 */
export function RangerControls({ ctx, feature }: { ctx: SheetContext; feature: Feature }) {
  const { ch, t, report } = ctx;
  const r = rangerReport(ch, feature);
  if (!r) return null;
  const use = () => {
    const params: Record<string, string | number> = { name: feature.name, ...r.params };
    if (r.companion) {
      const comp = (ch.companions ?? []).find((x) => x.kind === 'primal');
      const strike = comp ? primalCompanion(ch, comp.primalForm ?? 'land').actions?.[0] : undefined;
      if (!comp || !strike) {
        report([t('ranger.report.noCompanion', { name: feature.name })]);
        return;
      }
      Object.assign(params, { beast: comp.name, bonus: strike.toHit !== undefined ? `${strike.toHit >= 0 ? '+' : ''}${strike.toHit}` : '', damage: strike.damage ?? '' });
    }
    const lines: string[] = [t(`ranger.report.${r.key}` as TKey, params)];
    if (r.test?.skill) lines.push(...rollTest(t, t(`skills.${r.test.skill}`), skillCheck(ch, r.test.skill)));
    if (r.test?.ability) lines.push(...rollTest(t, t(`abilityNames.${r.test.ability}`), abilityCheck(ch, r.test.ability)));
    report(lines);
  };
  return (
    <Row style={{ justifyContent: 'flex-end' }}>
      <Button kind="secondary" label={t(feature.activation === 'reaction' ? 'ranger.useReaction' : 'ranger.use')} onPress={use} style={{ minHeight: 36, paddingHorizontal: Space.sm }} />
    </Row>
  );
}
